// ============================================================================
// Interação das planilhas como aplicativo — lógica pura e determinística
// (sem acesso a banco, sem DOM). Onda "planilhas como aplicativo"
// (trabalhador 2: checklist + temperaturas); DECISOES-ONDA2 §39 (Onda 3D).
//
// O QUE ESTE ARQUIVO FAZ: as contas por trás da interação nova — faixa
// de dias clicável, progresso do checklist e do dia de temperaturas,
// edição inline do valor medido e resumos copiáveis. Os componentes só
// desenham o que estas funções devolvem.
//
// REGRAS (iguais às das planilhas .xlsx em planilhaLogic.ts):
//   - Nenhum valor é inventado: tudo vem dos dados recebidos. Sem
//     referência cadastrada, o progresso do dia não tem denominador
//     (pct null) — nunca se inventa ponto de referência.
//   - Nenhuma regra de negócio muda: a conformidade da temperatura é
//     a mesma de visitaRules.ts (`evaluateTemperatureConformity` /
//     `getVisitaTempStatus`) — aqui só se reaproveita, nunca se
//     recalcula com regra própria. Temperatura continua um único
//     valor medido por ponto (CONTRATO §3 regra 2).
//   - O "tem" do checklist continua distinguindo automático ×
//     confirmado pela RT (CONTRATO §3 regra 1); aqui só se conta.
//   - Datas no formato DD/MM/AAAA (CONTRATO §4). Nenhum dado real de
//     cliente nos testes — só estabelecimentos fictícios.
// ============================================================================

import type {
  ChecklistItem,
  ChecklistStatus,
  TempReferenciaLocal,
  Visita,
  VisitaTemp,
} from '../types/domain';
import { addDaysToISO, formatDateBR, toISODateLocal } from '../utils/date';
import {
  evaluateTemperatureConformity,
  formatTemperatureBR,
  formatTempStatusLabel,
  getVisitaTempStatus,
} from '../utils/visitaRules';

// ---------------------------------------------------------------------------
// Faixa de dias clicável (7 dias, com marcador "HOJE")
// ---------------------------------------------------------------------------

export interface DiaFaixa {
  /** Data no formato AAAA-MM-DD. */
  iso: string;
  /** Dia do mês (1–31). */
  dia: number;
  /** Dia da semana curto: dom, seg, ter, qua, qui, sex, sáb. */
  diaSemana: string;
  /** Rótulo DD/MM para exibir no botão. */
  rotulo: string;
  /** Verdadeiro só no dia de hoje. */
  ehHoje: boolean;
}

const DIAS_SEMANA_CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const;

/**
 * Gera a faixa de dias clicável: por padrão 3 dias antes de hoje até
 * 3 dias depois (7 dias no total), sempre com hoje no meio e marcado.
 * `hoje` injetável nos testes para o resultado ser determinístico.
 */
export function gerarFaixaDias(
  hoje: Date = new Date(),
  diasAntes: number = 3,
  diasDepois: number = 3,
): DiaFaixa[] {
  const hojeISO = toISODateLocal(hoje);
  const dias: DiaFaixa[] = [];
  for (let offset = -diasAntes; offset <= diasDepois; offset += 1) {
    const iso = addDaysToISO(hoje, offset);
    const [ano, mes, dia] = iso.split('-').map(Number);
    const data = new Date(ano, mes - 1, dia);
    dias.push({
      iso,
      dia,
      diaSemana: DIAS_SEMANA_CURTO[data.getDay()],
      rotulo: formatDateBR(iso),
      ehHoje: iso === hojeISO,
    });
  }
  return dias;
}

// ---------------------------------------------------------------------------
// Progresso do checklist ("x de y com tem")
// ---------------------------------------------------------------------------

export interface ProgressoChecklist {
  tem: number;
  aplicaveis: number;
  /** Percentual inteiro (0–100); 0 quando não há item aplicável. */
  pct: number;
  /** Rótulo para a barra: "7 de 18 com tem". */
  rotulo: string;
}

/**
 * Conta o progresso do checklist a partir dos status. Itens "n.a."
 * não entram no denominador (mesma regra do painel e da planilha).
 */
export function calcularProgressoChecklist(
  itens: ReadonlyArray<Pick<ChecklistItem, 'status'>>,
): ProgressoChecklist {
  let tem = 0;
  let na = 0;
  for (const item of itens) {
    if (item.status === 'tem') tem += 1;
    else if (item.status === 'n.a.') na += 1;
  }
  const aplicaveis = itens.length - na;
  const pct = aplicaveis > 0 ? Math.round((tem / aplicaveis) * 100) : 0;
  // Auditoria de UX (A2/C5): o progresso é "X de Y aplicáveis" — o
  // percentual sozinho não diz de quê (3 de 17 = 18%, não 3 de 18).
  return { tem, aplicaveis, pct, rotulo: `${tem} de ${aplicaveis} aplicáveis` };
}

// ---------------------------------------------------------------------------
// Progresso do dia de temperaturas
// ---------------------------------------------------------------------------

export interface ProgressoTemperaturasDia {
  /** Pontos distintos com medição no dia. */
  medidos: number;
  /** Pontos de referência cadastrados (0 = sem referência cadastrada). */
  totalPontos: number;
  /** Percentual inteiro; null sem referência cadastrada. */
  pct: number | null;
  conformes: number;
  naoConformes: number;
  aConferir: number;
  /** Total de medições no dia (um ponto pode ter mais de uma). */
  totalMedicoes: number;
  /** Rótulo para a barra. */
  rotulo: string;
}

/**
 * Progresso do dia: quantos pontos de referência já têm medição
 * registrada naquela data, sobre quantos pontos existem. Sem
 * referência cadastrada não há denominador — o rótulo mostra só a
 * contagem de medições, sem inventar ponto.
 */
export function progressoTemperaturasDia(
  visitas: ReadonlyArray<Pick<Visita, 'data' | 'temps'>>,
  dataISO: string,
  referencias: ReadonlyArray<Pick<TempReferenciaLocal, 'local'>> = [],
): ProgressoTemperaturasDia {
  const locaisMedidos = new Set<string>();
  let conformes = 0;
  let naoConformes = 0;
  let aConferir = 0;
  let totalMedicoes = 0;
  for (const visita of visitas) {
    if (visita.data !== dataISO) continue;
    for (const temp of visita.temps) {
      totalMedicoes += 1;
      locaisMedidos.add(temp.local.trim().toLowerCase());
      const status = getVisitaTempStatus(temp);
      if (status === 'conforme') conformes += 1;
      else if (status === 'nao_conforme') naoConformes += 1;
      else aConferir += 1;
    }
  }
  const medidos = locaisMedidos.size;
  const totalPontos = referencias.length;
  const pct = totalPontos > 0 ? Math.round((medidos / totalPontos) * 100) : null;
  const rotulo =
    totalPontos > 0
      ? `${medidos} de ${totalPontos} pontos medidos`
      : totalMedicoes === 0
        ? 'Nenhuma medição neste dia'
        : `${totalMedicoes} ${totalMedicoes === 1 ? 'medição' : 'medições'} neste dia`;
  return { medidos, totalPontos, pct, conformes, naoConformes, aConferir, totalMedicoes, rotulo };
}

// ---------------------------------------------------------------------------
// Edição inline do valor medido
// ---------------------------------------------------------------------------

/**
 * Devolve as medições com o valor do id trocado e a conformidade
 * recalculada pela MESMA regra do cadastro (`evaluateTemperatureConformity`,
 * com o limite/norma/confirmação já gravados na medição). Id
 * desconhecido ou valor inválido: devolve a lista original, sem
 * alterar nada.
 */
export function editarValorMedido(
  temps: ReadonlyArray<VisitaTemp>,
  id: string,
  novoValor: number,
): VisitaTemp[] {
  if (!Number.isFinite(novoValor)) return [...temps];
  let alterou = false;
  const next = temps.map((temp) => {
    if (temp.id !== id) return temp;
    alterou = true;
    return {
      ...temp,
      valorMedido: novoValor,
      conforme: evaluateTemperatureConformity(
        novoValor,
        temp.limiteRef,
        temp.operador,
        temp.normaOrigem,
        temp.confirmada,
      ),
    };
  });
  return alterou ? next : [...temps];
}

// ---------------------------------------------------------------------------
// Resumos copiáveis
// ---------------------------------------------------------------------------

/**
 * Resumo em texto do dia de temperaturas, pronto para copiar (ex.:
 * colar no WhatsApp da RT). Só usa os dados recebidos; sem medição
 * no dia, diz isso — nunca inventa linha.
 */
export function resumoCopiavelTemperaturasDia(
  visitas: ReadonlyArray<Pick<Visita, 'data' | 'temps'>>,
  dataISO: string,
  nomeCliente?: string,
): string {
  const linhas: string[] = [
    `Temperaturas — ${formatDateBR(dataISO)}${nomeCliente ? ` — ${nomeCliente}` : ''}`,
  ];
  let total = 0;
  let conformes = 0;
  let naoConformes = 0;
  let aConferir = 0;
  for (const visita of visitas) {
    if (visita.data !== dataISO) continue;
    for (const temp of visita.temps) {
      total += 1;
      const status = getVisitaTempStatus(temp);
      if (status === 'conforme') conformes += 1;
      else if (status === 'nao_conforme') naoConformes += 1;
      else aConferir += 1;
      linhas.push(
        `• ${temp.local}: ${formatTemperatureBR(temp.valorMedido)} — ${formatTempStatusLabel(status)}`,
      );
    }
  }
  if (total === 0) {
    linhas.push('Nenhuma medição registrada neste dia.');
  } else {
    linhas.push(
      `Total: ${total} ${total === 1 ? 'medição' : 'medições'} (${conformes} conforme${conformes === 1 ? '' : 's'}, ${naoConformes} fora do limite, ${aConferir} a conferir).`,
    );
  }
  return linhas.join('\n');
}

/**
 * Resumo em texto do checklist, pronto para copiar. `faltando` são
 * os títulos dos itens com status "falta", na ordem do CAT_DOCS.
 */
export function resumoCopiavelChecklist(
  nomeCliente: string,
  progresso: ProgressoChecklist,
  faltando: string[],
): string {
  const linhas: string[] = [
    `Checklist documental — ${nomeCliente}`,
    `${progresso.rotulo} (${progresso.pct}%).`,
  ];
  if (faltando.length === 0) {
    linhas.push('Nenhum documento faltando.');
  } else {
    linhas.push(`Faltam (${faltando.length}):`);
    for (const titulo of faltando) linhas.push(`• ${titulo}`);
  }
  return linhas.join('\n');
}

/** Tipo do filtro segmentado do checklist (o mesmo do painel). */
export type FiltroChecklist = 'todos' | ChecklistStatus;
