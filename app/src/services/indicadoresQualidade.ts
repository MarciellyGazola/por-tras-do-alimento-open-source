// Base ampliada — Implementação B (§58): indicadores de qualidade
// calculados SÓ de dados que o sistema já tem (frente 3 §(d) P3.1–P3.4;
// frente 1 §(e): o material da pós NÃO traz KPIs gerenciais com
// fórmula — estes 4 são PROPOSTA da frente, calculados aqui sem modelo
// novo). Lógica pura, sem acesso a banco: cada função recebe os arrays
// já carregados e devolve contagens/percentuais. Nada aqui muda cálculo,
// preço, fórmula ou texto de norma existente.
//
// Regras de cada indicador (documentadas porque os dados-base têm
// limites que o número sozinho não mostra):
// (a) Não conformidades — `VisitaNc` não tem status de fechamento, então
//     cada NC registrada numa visita conta como ABERTA, EXCETO quando a
//     NC tem `casoId` e o caso tem verificação eficaz com `verificadoEm`
//     na data da visita ou depois (onda §59: fechamento DERIVADO —
//     `resumoNaoConformidades` com `casos` + `verificacoes`); NC sem
//     `casoId` mantém o comportamento antigo (aberta). O fechamento
//     também é medido pelas exigências com status 'encerrada'. Exigência
//     aberta é qualquer status diferente de 'encerrada'.
// (b) PACs por status — contagem + percentual por status
//     (vigente/em_revisao/desatualizado), do campo `status` de `pacs`.
// (c) Tempo médio de resposta — da data de recebimento da exigência
//     (`dataRecebimento`) até o envio da resposta (`enviadoEm`, só
//     respostas com status 'enviado'). Sem data de recebimento ou sem
//     resposta enviada, a exigência não entra no cálculo. Pares com
//     envio anterior ao recebimento (dado inconsistente) são excluídos.
// (d) Treinamentos vencidos — itens `capacitacao_manipuladores` e
//     `aso_manipuladores` do checklist com `validade` anterior à data
//     de referência e status diferente de 'n.a.'.

import type {
  Art,
  Caso,
  ChecklistItem,
  Exigencia,
  Pac,
  Resposta,
  TipoDesvio,
  VerificacaoEficacia,
  Visita,
} from '../types/domain';
import { toISODateLocal } from '../utils/date';
import {
  diasAtePrazo,
  prazoVerificacaoNc,
  statusEficaciaNc,
  verificacoesDoCaso,
} from './similaridadeRnc';
import { ncFechadaPlano, statusEfetivoPlano } from './planoAcaoLogic';

/** Período fechado, em datas YYYY-MM-DD (início e fim inclusivos). */
export interface PeriodoIndicadores {
  inicio: string;
  fim: string;
}

export interface NaoConformidadesPorCliente {
  abertas: number;
  fechadas: number;
}

export interface ResumoNaoConformidades {
  abertas: number;
  fechadas: number;
  porCliente: Record<string, NaoConformidadesPorCliente>;
}

export interface ResumoPacsPorStatus {
  total: number;
  vigente: number;
  emRevisao: number;
  desatualizado: number;
  /** Percentual inteiro (0–100); null quando não há PACs. */
  pctVigente: number | null;
  pctEmRevisao: number | null;
  pctDesatualizado: number | null;
}

export interface TempoMedioRespostaPorCliente {
  pares: number;
  /** Média em dias, com 1 casa decimal; null sem pares. */
  mediaDias: number | null;
}

export interface TempoMedioResposta {
  pares: number;
  mediaDias: number | null;
  porCliente: Record<string, TempoMedioRespostaPorCliente>;
}

export interface TreinamentoVencido {
  key: string;
  validade: string; // YYYY-MM-DD
  diasVencido: number;
}

export interface TreinamentosVencidosPorCliente {
  estabId: string;
  vencidos: TreinamentoVencido[];
}

/** Itens do checklist que são treinamentos/saúde com validade. */
export const CHAVES_TREINAMENTO_VENCIMENTO = [
  'capacitacao_manipuladores',
  'aso_manipuladores',
] as const;

function dataNoPeriodo(data: string | null, periodo?: PeriodoIndicadores): boolean {
  if (!periodo) return true;
  if (!data) return false;
  return data >= periodo.inicio && data <= periodo.fim;
}

/** Data YYYY-MM-DD de uma exigência para o filtro de período: a data de
 *  recebimento quando existe, senão a data de criação. */
function dataExigencia(exigencia: Exigencia): string | null {
  if (exigencia.dataRecebimento) return exigencia.dataRecebimento;
  return exigencia.criadoEm ? exigencia.criadoEm.slice(0, 10) : null;
}

/** Diferença em dias entre duas datas YYYY-MM-DD (fim − início). */
function diferencaDias(inicio: string, fim: string): number {
  const a = Date.parse(`${inicio}T00:00:00.000Z`);
  const b = Date.parse(`${fim}T00:00:00.000Z`);
  return Math.round((b - a) / 86_400_000);
}

function media1Casa(valores: number[]): number | null {
  if (valores.length === 0) return null;
  const media = valores.reduce((s, v) => s + v, 0) / valores.length;
  return Math.round(media * 10) / 10;
}

function percentual(parte: number, total: number): number | null {
  if (total === 0) return null;
  return Math.round((parte / total) * 100);
}

/**
 * (a) Não conformidades abertas/fechadas por cliente e por período.
 * Abertas = NCs registradas nas visitas do período + exigências não
 * encerradas recebidas no período. Fechadas = exigências encerradas
 * recebidas no período (não há data de encerramento no dado — ver o
 * cabeçalho) + NCs com `casoId` cujo caso tem verificação eficaz com
 * `verificadoEm` na data da visita ou depois (só quando `casos` e
 * `verificacoes` são passados — sem eles, toda NC de visita conta
 * como aberta, comportamento anterior preservado).
 */
export function resumoNaoConformidades(
  visitas: Visita[],
  exigencias: Exigencia[],
  periodo?: PeriodoIndicadores,
  casos?: Caso[],
  verificacoes?: VerificacaoEficacia[]
): ResumoNaoConformidades {
  const porCliente: Record<string, NaoConformidadesPorCliente> = {};
  const somar = (estabId: string, abertas: number, fechadas: number) => {
    const atual = porCliente[estabId] ?? { abertas: 0, fechadas: 0 };
    atual.abertas += abertas;
    atual.fechadas += fechadas;
    porCliente[estabId] = atual;
  };

  let abertas = 0;
  let fechadas = 0;

  // Onda §59: uma NC conta como fechada quando o caso vinculado tem
  // verificação eficaz registrada na data da visita ou depois (a
  // verificação só pode ter acontecido depois do registro da NC; o
  // mesmo dia conta). Sem casos/verificações, mantém o comportamento
  // antigo: toda NC conta como aberta.
  const ncFechada = (visita: Visita, nc: Visita['ncs'][number]): boolean => {
    // Onda 3: verificada eficaz no ciclo do plano fecha mesmo sem caso.
    if (ncFechadaPlano(nc, visita.data, verificacoes)) return true;
    const ncCasoId = nc.casoId;
    if (!ncCasoId || !casos || !verificacoes) return false;
    if (!casos.some((c) => c.id === ncCasoId)) return false;
    return verificacoes.some(
      (v) =>
        v.casoId === ncCasoId &&
        v.resultado === 'eficaz' &&
        v.verificadoEm >= visita.data
    );
  };

  for (const visita of visitas) {
    if (!dataNoPeriodo(visita.data, periodo)) continue;
    if (visita.ncs.length === 0) continue;
    let abertasVisita = 0;
    let fechadasVisita = 0;
    for (const nc of visita.ncs) {
      if (ncFechada(visita, nc)) fechadasVisita += 1;
      else abertasVisita += 1;
    }
    abertas += abertasVisita;
    fechadas += fechadasVisita;
    somar(visita.estabId, abertasVisita, fechadasVisita);
  }

  for (const exigencia of exigencias) {
    if (!dataNoPeriodo(dataExigencia(exigencia), periodo)) continue;
    if (exigencia.status === 'encerrada') {
      fechadas += 1;
      somar(exigencia.estabId, 0, 1);
    } else {
      abertas += 1;
      somar(exigencia.estabId, 1, 0);
    }
  }

  return { abertas, fechadas, porCliente };
}

/**
 * (b) % de PACs por status (vigente/em revisão/desatualizado). Com
 * `estabId`, filtra um estabelecimento; sem ele, agrega todos.
 */
export function resumoPacsPorStatus(
  pacs: Pac[],
  estabId?: string
): ResumoPacsPorStatus {
  const filtrados = estabId ? pacs.filter((p) => p.estabId === estabId) : pacs;
  const vigente = filtrados.filter((p) => p.status === 'vigente').length;
  const emRevisao = filtrados.filter((p) => p.status === 'em_revisao').length;
  const desatualizado = filtrados.filter(
    (p) => p.status === 'desatualizado'
  ).length;
  const total = filtrados.length;
  return {
    total,
    vigente,
    emRevisao,
    desatualizado,
    pctVigente: percentual(vigente, total),
    pctEmRevisao: percentual(emRevisao, total),
    pctDesatualizado: percentual(desatualizado, total),
  };
}

/**
 * (c) Tempo médio de resposta a exigências (dataRecebimento →
 * enviadoEm da primeira resposta enviada). Só entram exigências com
 * data de recebimento e ao menos uma resposta 'enviado' com data de
 * envio; pares com envio anterior ao recebimento são excluídos.
 */
export function tempoMedioRespostaExigencias(
  exigencias: Exigencia[],
  respostas: Resposta[]
): TempoMedioResposta {
  const porExigencia = new Map<string, number[]>();
  for (const resposta of respostas) {
    if (resposta.status !== 'enviado' || !resposta.enviadoEm) continue;
    const lista = porExigencia.get(resposta.exigenciaId) ?? [];
    lista.push(Date.parse(resposta.enviadoEm));
    porExigencia.set(resposta.exigenciaId, lista);
  }

  const diasPorCliente: Record<string, number[]> = {};
  const todosDias: number[] = [];

  for (const exigencia of exigencias) {
    if (!exigencia.dataRecebimento) continue;
    const envios = porExigencia.get(exigencia.id);
    if (!envios || envios.length === 0) continue;
    const primeiroEnvio = Math.min(...envios);
    const dias = diferencaDias(
      exigencia.dataRecebimento,
      new Date(primeiroEnvio).toISOString().slice(0, 10)
    );
    if (dias < 0) continue;
    todosDias.push(dias);
    const lista = diasPorCliente[exigencia.estabId] ?? [];
    lista.push(dias);
    diasPorCliente[exigencia.estabId] = lista;
  }

  const porCliente: Record<string, TempoMedioRespostaPorCliente> = {};
  for (const [estabId, dias] of Object.entries(diasPorCliente)) {
    porCliente[estabId] = { pares: dias.length, mediaDias: media1Casa(dias) };
  }

  return {
    pares: todosDias.length,
    mediaDias: media1Casa(todosDias),
    porCliente,
  };
}

/**
 * (d) Treinamentos vencidos por cliente: capacitação de manipuladores
 * e ASO com validade anterior à data de referência (hoje, por padrão)
 * e status diferente de 'n.a.'. Só clientes com ao menos um item
 * vencido aparecem, ordenados por estabId.
 */
export function treinamentosVencidosPorCliente(
  checklist: ChecklistItem[],
  referencia?: string | Date
): TreinamentosVencidosPorCliente[] {
  const ref =
    referencia instanceof Date
      ? toISODateLocal(referencia)
      : (referencia ?? toISODateLocal(new Date()));
  const porCliente = new Map<string, TreinamentoVencido[]>();

  for (const item of checklist) {
    if (
      !(CHAVES_TREINAMENTO_VENCIMENTO as readonly string[]).includes(item.key)
    ) {
      continue;
    }
    if (item.status === 'n.a.') continue;
    if (!item.validade || item.validade >= ref) continue;
    const lista = porCliente.get(item.estabId) ?? [];
    lista.push({
      key: item.key,
      validade: item.validade,
      diasVencido: diferencaDias(item.validade, ref),
    });
    porCliente.set(item.estabId, lista);
  }

  return [...porCliente.entries()]
    .map(([estabId, vencidos]) => ({
      estabId,
      vencidos: vencidos.sort((a, b) => a.key.localeCompare(b.key)),
    }))
    .sort((a, b) => a.estabId.localeCompare(b.estabId));
}

// ============================================================================
// ONDA §59 — RNC inteligente: reincidência, tempo de verificação,
// lições aprendidas e alertas de verificação de eficácia.
// Lógica pura, mesmo padrão do restante do arquivo.
// ============================================================================

export interface TaxaReincidenciaDesvio {
  /** Casos no escopo (com o filtro de tipo, quando dado). */
  total: number;
  /** Casos com ao menos uma verificação concluída (denominador). */
  comVerificacao: number;
  /** Casos com ao menos uma verificação 'reincidiu'. */
  reincidencias: number;
  /** Percentual 0–100 com 1 casa; null sem denominador. */
  taxa: number | null;
}

/**
 * Taxa de reincidência por tipo de desvio: casos com ao menos um
 * 'reincidiu' ÷ casos com ao menos uma verificação concluída. Sem
 * tipo, agrega todos os casos. Null quando nenhum caso tem verificação.
 */
export function taxaReincidenciaDesvio(
  casos: Caso[],
  verificacoes: VerificacaoEficacia[],
  tipoDesvio?: TipoDesvio
): TaxaReincidenciaDesvio {
  const escopo =
    tipoDesvio === undefined
      ? casos
      : casos.filter((c) => (c.tipoDesvio ?? null) === tipoDesvio);
  let comVerificacao = 0;
  let reincidencias = 0;
  for (const caso of escopo) {
    const doCaso = verificacoesDoCaso(caso.id, verificacoes);
    if (doCaso.length === 0) continue;
    comVerificacao += 1;
    if (doCaso.some((v) => v.resultado === 'reincidiu')) reincidencias += 1;
  }
  return {
    total: escopo.length,
    comVerificacao,
    reincidencias,
    taxa:
      comVerificacao === 0
        ? null
        : Math.round((reincidencias / comVerificacao) * 1000) / 10,
  };
}

export interface TempoMedioVerificacaoEficacia {
  pares: number;
  /** Média em dias, com 1 casa decimal; null sem pares. */
  mediaDias: number | null;
}

/**
 * Tempo médio até a eficácia: da data da solução até a primeira
 * verificação 'eficaz' do caso. NÃO há data de solução guardada no
 * dado — a base usada é a data de `atualizadoEm` do caso (proxy
 * documentado: em geral o registro/ajuste da solução; quando a onda
 * guardar a data da solução, trocar a base). Pares com verificação
 * anterior à base (dado inconsistente) são excluídos.
 */
export function tempoMedioVerificacaoEficacia(
  casos: Caso[],
  verificacoes: VerificacaoEficacia[]
): TempoMedioVerificacaoEficacia {
  const dias: number[] = [];
  for (const caso of casos) {
    const doCaso = verificacoesDoCaso(caso.id, verificacoes);
    const eficazes = doCaso
      .filter((v) => v.resultado === 'eficaz')
      .map((v) => v.verificadoEm)
      .sort();
    if (eficazes.length === 0) continue;
    const base = caso.atualizadoEm ? caso.atualizadoEm.slice(0, 10) : null;
    if (!base) continue;
    const delta = diferencaDias(base, eficazes[0]);
    if (delta < 0) continue;
    dias.push(delta);
  }
  return { pares: dias.length, mediaDias: media1Casa(dias) };
}

export interface DesvioFrequente {
  tipoDesvio: TipoDesvio | null;
  total: number;
  reincidencias: number;
}

export interface AcaoQueFuncionou {
  casoId: string;
  problema: string;
  solucao: string | null;
  eficazes: number;
}

export interface DesvioReincidente {
  casoId: string;
  problema: string;
  solucao: string | null;
  reincidencias: number;
}

export interface LicoesPorSetor {
  total: number;
  reincidencias: number;
  eficazes: number;
}

export interface LicoesAprendidas {
  desviosMaisFrequentes: DesvioFrequente[];
  acoesQueFuncionaram: AcaoQueFuncionou[];
  oQueReincidiu: DesvioReincidente[];
  porSetor: Record<string, LicoesPorSetor>;
  /** Casos dentro do escopo (cliente/período, quando dados). */
  casosConsiderados: number;
  /** NCs do escopo sem caso vinculado — ficaram FORA das lições. */
  ncsSemCaso: number;
  /** Verificações consideradas na base do cálculo. */
  baseVerificacoes: number;
}

function casoNoPeriodo(caso: Caso, periodo?: PeriodoIndicadores): boolean {
  if (!periodo) return true;
  const data = caso.criadoEm ? caso.criadoEm.slice(0, 10) : null;
  return dataNoPeriodo(data, periodo);
}

function verificacaoNoPeriodo(
  v: VerificacaoEficacia,
  periodo?: PeriodoIndicadores
): boolean {
  if (!periodo) return true;
  return dataNoPeriodo(v.verificadoEm, periodo);
}

/**
 * Lições aprendidas — agregação pura sobre casos + verificações.
 * Definições: frequência = contagem por tipoDesvio (null = "sem
 * classificação"); "funcionou" = ≥1 eficaz e 0 reincidiu; "reincidiu"
 * = ≥1 reincidiu. Com `visitas` + `estabId`, o escopo é os casoIds
 * distintos nas NCs daquele cliente no período; `ncsSemCaso` conta
 * as NCs do escopo sem caso vinculado (ficaram de fora — a UI deve
 * declarar esse número). Sem visitas/estabId, o escopo é global e o
 * período filtra casos por criadoEm e verificações por verificadoEm.
 */
export function licoesAprendidas(
  casos: Caso[],
  verificacoes: VerificacaoEficacia[],
  visitas?: Visita[],
  estabId?: string,
  periodo?: PeriodoIndicadores
): LicoesAprendidas {
  let escopo: Caso[];
  let ncsSemCaso = 0;

  if (visitas && estabId) {
    const casoIds = new Set<string>();
    for (const visita of visitas) {
      if (visita.estabId !== estabId) continue;
      if (!dataNoPeriodo(visita.data, periodo)) continue;
      for (const nc of visita.ncs) {
        if (nc.casoId) casoIds.add(nc.casoId);
        else ncsSemCaso += 1;
      }
    }
    escopo = casos.filter((c) => casoIds.has(c.id));
  } else {
    escopo = casos.filter((c) => casoNoPeriodo(c, periodo));
  }

  const verifs = verificacoes.filter((v) => verificacaoNoPeriodo(v, periodo));
  const porCaso = new Map<string, VerificacaoEficacia[]>();
  for (const caso of escopo) {
    porCaso.set(caso.id, verificacoesDoCaso(caso.id, verifs));
  }
  const eficazesDe = (casoId: string): number =>
    (porCaso.get(casoId) ?? []).filter((v) => v.resultado === 'eficaz').length;
  const reincidenciasDe = (casoId: string): number =>
    (porCaso.get(casoId) ?? []).filter((v) => v.resultado === 'reincidiu').length;

  const porTipo = new Map<TipoDesvio | null, DesvioFrequente>();
  const porSetor: Record<string, LicoesPorSetor> = {};
  const funcionaram: AcaoQueFuncionou[] = [];
  const reincidiram: DesvioReincidente[] = [];

  for (const caso of escopo) {
    const tipo = caso.tipoDesvio ?? null;
    const atual = porTipo.get(tipo) ?? { tipoDesvio: tipo, total: 0, reincidencias: 0 };
    atual.total += 1;
    if (reincidenciasDe(caso.id) > 0) atual.reincidencias += 1;
    porTipo.set(tipo, atual);

    const setor = caso.setor?.trim() ? caso.setor : 'Sem setor';
    const setorAtual = porSetor[setor] ?? { total: 0, reincidencias: 0, eficazes: 0 };
    setorAtual.total += 1;
    if (reincidenciasDe(caso.id) > 0) setorAtual.reincidencias += 1;
    if (eficazesDe(caso.id) > 0 && reincidenciasDe(caso.id) === 0) {
      setorAtual.eficazes += 1;
    }
    porSetor[setor] = setorAtual;

    if (eficazesDe(caso.id) > 0 && reincidenciasDe(caso.id) === 0) {
      funcionaram.push({
        casoId: caso.id,
        problema: caso.problema,
        solucao: caso.solucao ?? null,
        eficazes: eficazesDe(caso.id),
      });
    }
    if (reincidenciasDe(caso.id) > 0) {
      reincidiram.push({
        casoId: caso.id,
        problema: caso.problema,
        solucao: caso.solucao ?? null,
        reincidencias: reincidenciasDe(caso.id),
      });
    }
  }

  return {
    desviosMaisFrequentes: [...porTipo.values()].sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      return b.reincidencias - a.reincidencias;
    }),
    acoesQueFuncionaram: funcionaram.sort((a, b) => b.eficazes - a.eficazes),
    oQueReincidiu: reincidiram.sort((a, b) => b.reincidencias - a.reincidencias),
    porSetor,
    casosConsiderados: escopo.length,
    ncsSemCaso,
    baseVerificacoes: escopo.reduce(
      (s, c) => s + (porCaso.get(c.id) ?? []).length,
      0
    ),
  };
}

export interface AlertaVerificacaoEficacia {
  visitaId: string;
  visitaData: string;
  estabId: string;
  ncId: string;
  descricao: string;
  setor: string;
  casoId: string | null;
  prazoVerificacao: string;
  /** Negativo = vencido há N dias; 0..3 = vencendo. */
  diasRestantes: number;
  estado: 'vencida' | 'vencendo';
}

/**
 * Alertas de verificação de eficácia: NCs com caso vinculado cuja
 * verificação está vencida ou vence em até 3 dias. Vencidas primeiro
 * (mais atrasada antes), depois as vencendo (mais próxima antes).
 * NC sem caso vinculado não entra (não há verificação a cobrar).
 * Nada é fechado ou marcado ineficaz aqui — só listado.
 */
export function alertasVerificacaoEficacia(
  visitas: Visita[],
  verificacoes: VerificacaoEficacia[],
  hoje?: string | Date
): AlertaVerificacaoEficacia[] {
  const hojeIso =
    hoje instanceof Date ? toISODateLocal(hoje) : (hoje ?? toISODateLocal(new Date()));
  const alertas: AlertaVerificacaoEficacia[] = [];

  for (const visita of visitas) {
    for (const nc of visita.ncs) {
      // Onda 3: aguardando verificação no ciclo do plano alerta mesmo
      // sem caso técnico; com caso, vale a cobrança §59 de antes.
      // Verificada eficaz (ciclo ou caso) nunca alerta.
      if (ncFechadaPlano(nc, visita.data, verificacoes)) continue;
      const aguardando = statusEfetivoPlano(nc, visita.data, verificacoes) === 'aguardando-verificacao';
      if (!nc.casoId && !aguardando) continue;
      const status = statusEficaciaNc(nc, visita.data, verificacoes, hojeIso);
      if (!aguardando && status !== 'pendente' && status !== 'pendente_atrasada') continue;
      const prazo = prazoVerificacaoNc(nc, visita.data);
      if (!prazo) continue;
      const diasRestantes = diasAtePrazo(prazo, hojeIso);
      if (diasRestantes > 3) continue;
      alertas.push({
        visitaId: visita.id,
        visitaData: visita.data,
        estabId: visita.estabId,
        ncId: nc.id,
        descricao: nc.descricao,
        setor: nc.setor,
        casoId: nc.casoId ?? null,
        prazoVerificacao: prazo,
        diasRestantes,
        estado: diasRestantes < 0 ? 'vencida' : 'vencendo',
      });
    }
  }

  return alertas.sort((a, b) => {
    if (a.estado !== b.estado) return a.estado === 'vencida' ? -1 : 1;
    return a.diasRestantes - b.diasRestantes;
  });
}

// =====================================================================
// Onda §74 (achados A3/A6) — prazos que não alertavam em lugar nenhum:
// (1) prazo da ação corretiva da NC vencido/vencendo — só a verificação
//     de eficácia posterior alertava; plano de ação estourado ficava
//     invisível até a fiscalização cobrar.
// (2) ART vencendo/vencida — atuar com ART vencida é atuar sem
//     cobertura de responsabilidade técnica.
// Alertas derivados dos dados (sem "dispensar"): somem quando o
// registro muda de estado (NC verificada eficaz, ART renovada/baixada).
// =====================================================================

export interface AlertaPrazoNc {
  visitaId: string;
  visitaData: string;
  estabId: string;
  ncId: string;
  descricao: string;
  setor: string;
  prazo: string;
  /** Negativo = vencido há N dias; 0..7 = vencendo. */
  diasRestantes: number;
  estado: 'vencido' | 'vencendo';
}

/**
 * NCs abertas (não fechadas por verificação eficaz) com prazo de ação
 * corretiva vencido ou vencendo em até 7 dias. NC sem prazo não entra
 * (não há o que cobrar por data). Vencidos primeiro, mais atrasado antes.
 */
export function alertasPrazoAcaoCorretiva(
  visitas: Visita[],
  verificacoes: VerificacaoEficacia[],
  hoje?: string | Date
): AlertaPrazoNc[] {
  const hojeIso =
    hoje instanceof Date ? toISODateLocal(hoje) : (hoje ?? toISODateLocal(new Date()));
  const alertas: AlertaPrazoNc[] = [];
  for (const visita of visitas) {
    for (const nc of visita.ncs) {
      if (!nc.prazo) continue;
      // Fechada de verdade = verificação eficaz registrada (§59/onda 3).
      if (statusEficaciaNc(nc, visita.data, verificacoes, hojeIso) === 'eficaz') continue;
      const plano = statusEfetivoPlano(nc, visita.data, verificacoes);
      // Evidência já entregue: quem cobra agora é a verificação, não o prazo da ação.
      if (plano === 'verificada-eficaz' || plano === 'aguardando-verificacao') continue;
      const diasRestantes = diasAtePrazo(nc.prazo, hojeIso);
      if (diasRestantes > 7) continue;
      alertas.push({
        visitaId: visita.id,
        visitaData: visita.data,
        estabId: visita.estabId,
        ncId: nc.id,
        descricao: nc.descricao,
        setor: nc.setor,
        prazo: nc.prazo,
        diasRestantes,
        estado: diasRestantes < 0 ? 'vencido' : 'vencendo',
      });
    }
  }
  return alertas.sort((a, b) => {
    if (a.estado !== b.estado) return a.estado === 'vencido' ? -1 : 1;
    return a.diasRestantes - b.diasRestantes;
  });
}

export interface AlertaArt {
  artId: string;
  estabId: string | null;
  numero: string | null;
  atividade: string;
  dataValidade: string;
  /** Negativo = vencida há N dias; 0..60 = vencendo. */
  diasRestantes: number;
  estado: 'vencida' | 'vencendo';
}

/**
 * ARTs vigentes (não baixadas/canceladas) vencidas ou vencendo em até
 * 60 dias — janela p/ renovar sem atuar descoberto. ART sem validade
 * (rascunho) não entra. Vencidas primeiro, mais atrasada antes.
 */
export function alertasArtVencendo(
  arts: Art[],
  hoje?: string | Date
): AlertaArt[] {
  const hojeIso =
    hoje instanceof Date ? toISODateLocal(hoje) : (hoje ?? toISODateLocal(new Date()));
  const alertas: AlertaArt[] = [];
  for (const art of arts) {
    if (!art.dataValidade) continue;
    if (art.status === 'baixada' || art.status === 'cancelada') continue;
    const diasRestantes = diasAtePrazo(art.dataValidade, hojeIso);
    if (diasRestantes > 60) continue;
    alertas.push({
      artId: art.id,
      estabId: art.estabId,
      numero: art.numero,
      atividade: art.atividade,
      dataValidade: art.dataValidade,
      diasRestantes,
      estado: diasRestantes < 0 ? 'vencida' : 'vencendo',
    });
  }
  return alertas.sort((a, b) => {
    if (a.estado !== b.estado) return a.estado === 'vencida' ? -1 : 1;
    return a.diasRestantes - b.diasRestantes;
  });
}
