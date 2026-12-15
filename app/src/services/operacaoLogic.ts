// Onda §75 — lógica pura da operação do dia a dia do cliente
// (auditoria §74: A13–A17). Coleção única `operacao_registros` tipada
// (ver types/domain.ts): aqui vivem a leitura segura dos campos de
// `dados`, os alertas de vencimento (padrão A3/A6 da §74: derivados a
// cada render, sem botão dispensar — somem quando o registro muda), o
// cálculo do mock recall e a conferência de rastreabilidade do lote.
//
// Base normativa (conferida na frente B da §75, fonte oficial):
// - RDC ANVISA 655/2022: recolhimento de alimentos — plano de
//   recolhimento em POP, registros que permitam identificar lote,
//   distribuição e recolhimento simulado periódico.
// - RIISPOA (Decreto 9.013/2017): rastreabilidade e autocontrole nos
//   estabelecimentos de produtos de origem animal.
// Nenhum limite/prazo numérico é afirmado aqui além das janelas de
// alerta internas do sistema (30 dias; 60 p/ certificado de fornecedor,
// cuja renovação depende de terceiro), que são regra de gestão da RT,
// não exigência legal.

import type { OperacaoRegistro, OperacaoTipo } from '../types/domain';
import { validarRegistroDiario } from './registrosLogic';

// ---------------------------------------------------------------------------
// Leitura segura de `dados`
// ---------------------------------------------------------------------------

export function dadoTexto(
  dados: Record<string, unknown>,
  chave: string
): string | null {
  const v = dados[chave];
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

export function dadoNumero(
  dados: Record<string, unknown>,
  chave: string
): number | null {
  const v = dados[chave];
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    const n = Number(v.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function dadoBooleano(
  dados: Record<string, unknown>,
  chave: string
): boolean {
  return dados[chave] === true;
}

/** Dias entre hoje (YYYY-MM-DD) e a data; negativo = vencido. */
export function diasAte(dataISO: string, hojeISO: string): number | null {
  const a = Date.parse(`${dataISO}T00:00:00Z`);
  const b = Date.parse(`${hojeISO}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((a - b) / 86_400_000);
}

/** Data de calendário real em YYYY-MM-DD (2026-02-30 não passa: o
 *  Date.parse rolaria para 02/03 e o alerta sairia na data errada). */
export function dataValidaISO(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const ms = Date.parse(`${data}T00:00:00Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === data;
}

// ---------------------------------------------------------------------------
// Alertas de vencimento operacional (Início)
// ---------------------------------------------------------------------------

export interface AlertaOperacao {
  registroId: string;
  estabId: string | null;
  tipo: OperacaoTipo;
  titulo: string;
  /** O que está vencendo, em linguagem da RT. */
  item: string;
  data: string; // YYYY-MM-DD
  estado: 'vencido' | 'vencendo';
  dias: number; // negativo = dias de atraso
}

const JANELA_ALERTA_DIAS = 30;

/**
 * Certificado de fornecedor homologado: janela de 60 dias (o dobro da
 * geral). A renovação depende de terceiro (fornecedor/órgão emissor),
 * então cobrar com 30 dias costuma ser tarde. Regra interna de gestão
 * da RT — nenhum prazo legal de renovação é afirmado aqui.
 */
export const JANELA_ALERTA_CERTIFICADO_FORNECEDOR_DIAS = 60;

export type EstadoCertificadoFornecedor =
  | 'vencido'
  | 'vencendo'
  | 'em-dia'
  | 'sem-validade'
  | 'suspenso'
  | 'inativo';

export interface AvaliacaoCertificadoFornecedor {
  estado: EstadoCertificadoFornecedor;
  /** Validade que governa o alerta (a mais próxima registrada). */
  data: string | null; // YYYY-MM-DD
  /** Dias até a validade; negativo = vencido. Null sem validade. */
  dias: number | null;
  /** Rótulo do alerta, com o certificado identificado quando houver. */
  item: string;
  /** Leitura honesta + próximo passo; nunca "homologado" automático. */
  leitura: string;
}

function normalizarStatus(status: string | null): string {
  return (status ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** "Certificado do fornecedor: Registro SISBI nº 123 (emissor: SIM)". */
export function rotuloCertificadoFornecedor(
  dados: Record<string, unknown>
): string {
  const documento = dadoTexto(dados, 'documento');
  const numero = dadoTexto(dados, 'certificadoNumero');
  const emissor = dadoTexto(dados, 'certificadoEmissor');
  let rotulo = 'Certificado do fornecedor';
  if (documento) rotulo += `: ${documento}`;
  if (numero) rotulo += `${documento ? ' ' : ': '}nº ${numero}`;
  if (emissor) rotulo += ` (emissor: ${emissor})`;
  return rotulo;
}

/**
 * Avalia o certificado/documento de homologação de um fornecedor.
 * A validade mora em `vencimento` do registro (campo do formulário);
 * `dados.certificadoValidade`, se um dia gravado por outra via, também
 * conta — valendo sempre a data mais próxima, para o alerta nunca
 * atrasar por divergência entre os dois campos.
 * Fornecedor suspenso/inativo não gera alerta de vencimento: ele já
 * está fora da homologação, alertar a validade seria ruído.
 * Sem validade registrada não há data para alertar — o estado
 * 'sem-validade' sinaliza no cadastro, sem inventar prazo.
 */
export function avaliarCertificadoFornecedor(
  registro: OperacaoRegistro,
  hojeISO: string
): AvaliacaoCertificadoFornecedor {
  const item = rotuloCertificadoFornecedor(registro.dados);
  const datas = [registro.vencimento, dadoTexto(registro.dados, 'certificadoValidade')]
    .filter((d): d is string => !!d && dataValidaISO(d))
    .sort();
  const data = datas[0] ?? null;
  const dias = data ? diasAte(data, hojeISO) : null;

  if (!registro.ativo) {
    return { estado: 'inativo', data, dias, item, leitura: 'Fornecedor inativo — sem alerta de certificado.' };
  }
  if (normalizarStatus(dadoTexto(registro.dados, 'status')).includes('suspens')) {
    return {
      estado: 'suspenso', data, dias, item,
      leitura: 'Fornecedor suspenso — regularizar a homologação antes de voltar a receber dele; o vencimento do certificado não alerta enquanto suspenso.',
    };
  }
  if (!data || dias === null) {
    return {
      estado: 'sem-validade', data: null, dias: null, item,
      leitura: 'Sem validade do certificado registrada — sem data não há alerta de vencimento. Registre a validade do certificado/documento de homologação.',
    };
  }
  if (dias < 0) {
    return {
      estado: 'vencido', data, dias, item,
      leitura: `Certificado vencido há ${Math.abs(dias)} dia(s) — cobrar o certificado renovado do fornecedor e reavaliar a homologação antes de novo recebimento, conforme o POP do cliente.`,
    };
  }
  if (dias <= JANELA_ALERTA_CERTIFICADO_FORNECEDOR_DIAS) {
    return {
      estado: 'vencendo', data, dias, item,
      leitura: dias === 0
        ? 'Certificado vence hoje — cobrar a renovação do fornecedor hoje.'
        : `Certificado vence em ${dias} dia(s) — solicitar a renovação ao fornecedor agora (a emissão depende dele/do órgão emissor).`,
    };
  }
  return {
    estado: 'em-dia', data, dias, item,
    leitura: `Certificado em dia — vence em ${dias} dia(s); o alerta abre ${JANELA_ALERTA_CERTIFICADO_FORNECEDOR_DIAS} dias antes.`,
  };
}

/** Campos de validade por tipo: [chave em dados | 'vencimento', rótulo].
 *  Fornecedor fica fora: certificado tem janela/rótulo próprios (acima). */
const VALIDADES: Partial<
  Record<OperacaoTipo, Array<[string, string]>>
> = {
  manipulador: [
    ['asoValidade', 'ASO'],
    ['capacitacaoValidade', 'Capacitação de manipulador'],
  ],
  instrumento: [['vencimento', 'Calibração']],
  'isca-pragas': [['proximaInspecao', 'Inspeção de isca/armadilha']],
  lote: [['validade', 'Validade do lote']],
};

/**
 * Alertas derivados dos registros ativos: vencido ou vencendo em até
 * 30 dias — certificado de fornecedor, até 60 dias (ver acima), com o
 * certificado identificado no rótulo e sem alertar fornecedor suspenso.
 * Mock recall e contrato recorrente não geram alerta de vencimento
 * aqui (mock recall tem periodicidade própria, ver abaixo).
 */
export function alertasOperacao(
  registros: OperacaoRegistro[],
  hojeISO: string
): AlertaOperacao[] {
  const alertas: AlertaOperacao[] = [];
  for (const r of registros) {
    if (!r.ativo) continue;
    if (r.tipo === 'fornecedor') {
      const cert = avaliarCertificadoFornecedor(r, hojeISO);
      if ((cert.estado === 'vencido' || cert.estado === 'vencendo') && cert.data && cert.dias !== null) {
        alertas.push({
          registroId: r.id,
          estabId: r.estabId,
          tipo: r.tipo,
          titulo: r.titulo,
          item: cert.item,
          data: cert.data,
          estado: cert.estado,
          dias: cert.dias,
        });
      }
      continue;
    }
    const campos = VALIDADES[r.tipo];
    if (!campos) continue;
    for (const [chave, rotulo] of campos) {
      const data =
        chave === 'vencimento' ? r.vencimento : dadoTexto(r.dados, chave);
      if (!data) continue;
      const dias = diasAte(data, hojeISO);
      if (dias === null || dias > JANELA_ALERTA_DIAS) continue;
      alertas.push({
        registroId: r.id,
        estabId: r.estabId,
        tipo: r.tipo,
        titulo: r.titulo,
        item: rotulo,
        data,
        estado: dias < 0 ? 'vencido' : 'vencendo',
        dias,
      });
    }
  }
  return alertas.sort((a, b) => a.dias - b.dias);
}

/**
 * §80 — periodicidade do mock recall: anual (12 meses), decisão da
 * Marci. Conferido em fonte oficial 2026-12-11 (normas-80.md):
 * RDC 655/2022 art. 4º exige Plano de Recolhimento em POP com
 * monitoramento periódico e RIISPOA arts. 73-XV/75 programa de
 * recolhimento + rastreabilidade — nenhuma fixa simulado anual.
 * Anual = padrão interno do sistema/POP, rotulado assim; certificação
 * privada/contrato do cliente pode exigir outra régua.
 */
export const PERIODICIDADE_MOCK_RECALL_MESES = 12;
export const PERIODICIDADE_MOCK_RECALL_ROTULO =
  'Mock recall anual (12 meses) — padrão do sistema/POP da RT';

/**
 * Mock recall vencido: último simulado há mais de `periodicidadeMeses`
 * (padrão anual §80). Só alerta para cliente que já teve ao menos um
 * simulado registrado; cliente sem nenhum aparece na página de
 * Operação, não como alarme.
 */
export function alertasMockRecall(
  registros: OperacaoRegistro[],
  hojeISO: string,
  periodicidadeMeses = PERIODICIDADE_MOCK_RECALL_MESES
): AlertaOperacao[] {
  const ultimoPorCliente = new Map<string, OperacaoRegistro>();
  for (const r of registros) {
    if (r.tipo !== 'mock-recall' || !r.ativo || !r.estabId) continue;
    const atual = ultimoPorCliente.get(r.estabId);
    const dataR = dadoTexto(r.dados, 'data') ?? r.criadoEm.slice(0, 10);
    const dataAtual = atual
      ? (dadoTexto(atual.dados, 'data') ?? atual.criadoEm.slice(0, 10))
      : '';
    if (!atual || dataR > dataAtual) ultimoPorCliente.set(r.estabId, r);
  }
  const alertas: AlertaOperacao[] = [];
  for (const r of ultimoPorCliente.values()) {
    const data = dadoTexto(r.dados, 'data') ?? r.criadoEm.slice(0, 10);
    const dias = diasAte(data, hojeISO);
    if (dias === null) continue;
    const limiteDias = periodicidadeMeses * 30;
    if (-dias <= limiteDias) continue;
    alertas.push({
      registroId: r.id,
      estabId: r.estabId,
      tipo: 'mock-recall',
      titulo: r.titulo,
      item: 'Mock recall (recolhimento simulado)',
      data,
      estado: 'vencido',
      dias: dias + limiteDias,
    });
  }
  return alertas.sort((a, b) => a.dias - b.dias);
}

// ---------------------------------------------------------------------------
// Mock recall — cálculo do simulado
// ---------------------------------------------------------------------------

export interface ResultadoMockRecall {
  quantidadeTotal: number;
  quantidadeRecuperada: number;
  /** % recuperado (0–100, 1 casa). */
  pctRecuperado: number;
  /** Tempo do simulado em minutos (início→fim), null se não informado. */
  tempoMinutos: number | null;
  /** Todos os destinos do lote foram identificados? */
  destinosIdentificados: boolean | null;
  /** Leitura honesta: nunca "aprovado" automático — a RT conclui. */
  leitura: string;
}

export function calcularMockRecall(dados: Record<string, unknown>): ResultadoMockRecall {
  const total = dadoNumero(dados, 'quantidadeTotal') ?? 0;
  const recuperada = dadoNumero(dados, 'quantidadeRecuperada') ?? 0;
  const pct =
    total > 0 ? Math.round((recuperada / total) * 1000) / 10 : 0;
  const inicio = dadoTexto(dados, 'horaInicio');
  const fim = dadoTexto(dados, 'horaFim');
  let tempoMinutos: number | null = null;
  if (inicio && fim) {
    const [hi, mi] = inicio.split(':').map(Number);
    const [hf, mf] = fim.split(':').map(Number);
    if ([hi, mi, hf, mf].every((n) => Number.isFinite(n))) {
      const diff = hf * 60 + mf - (hi * 60 + mi);
      tempoMinutos = diff >= 0 ? diff : null;
    }
  }
  const destinos =
    typeof dados['destinosIdentificados'] === 'boolean'
      ? (dados['destinosIdentificados'] as boolean)
      : null;
  const leitura =
    total <= 0
      ? 'Informe a quantidade total do lote para calcular o % recuperado.'
      : pct >= 100
        ? '100% do lote localizado no simulado — registrar evidências e concluir no relatório.'
        : `${pct.toLocaleString('pt-BR')}% localizado — o restante precisa de destino comprovado (venda/consumo/descarte) ou o plano de recolhimento deve ser revisto.`;
  return {
    quantidadeTotal: total,
    quantidadeRecuperada: recuperada,
    pctRecuperado: pct,
    tempoMinutos,
    destinosIdentificados: destinos,
    leitura,
  };
}

// ---------------------------------------------------------------------------
// Lote — conferência de rastreabilidade (um passo atrás, um passo à frente)
// ---------------------------------------------------------------------------

export interface ConferenciaLote {
  completo: boolean;
  faltando: string[];
}

/**
 * O que um lote precisa ter para o recolhimento funcionar (RDC
 * 655/2022 + RIISPOA): produto, código do lote, origem (fornecedor +
 * lote de origem quando reembalagem), datas, quantidade e destinos.
 * Não inventa dado: lista o que falta.
 */
export function conferirLote(dados: Record<string, unknown>): ConferenciaLote {
  const faltando: string[] = [];
  if (!dadoTexto(dados, 'produto')) faltando.push('produto');
  if (!dadoTexto(dados, 'codigoLote')) faltando.push('código do lote');
  if (!dadoTexto(dados, 'fornecedorNome') && !dadoTexto(dados, 'origem'))
    faltando.push('origem/fornecedor (um passo atrás)');
  if (!dadoTexto(dados, 'dataProducao')) faltando.push('data de produção/reembalagem');
  if (!dadoTexto(dados, 'validade')) faltando.push('validade');
  if (dadoNumero(dados, 'quantidade') === null) faltando.push('quantidade');
  if (!dadoTexto(dados, 'destinos'))
    faltando.push('destinos/clientes (um passo à frente)');
  return { completo: faltando.length === 0, faltando };
}

/** Validação mínima de entrada por tipo (título sempre; resto é alerta, não trava). */
export function validarOperacaoInput(input: {
  titulo: string;
  tipo: OperacaoTipo;
  dados: Record<string, unknown>;
  vencimento?: string | null;
}): string | null {
  if (!input.titulo.trim()) return 'Informe um título/nome para o registro.';
  // LGPD: CPF nunca nesta coleção (manipulador é metadado, não cadastro civil).
  for (const chave of Object.keys(input.dados)) {
    if (/cpf/i.test(chave)) {
      return 'CPF não é gravado na operação (LGPD) — guarde só nome, função e validades.';
    }
  }
  if (input.tipo === 'lote' && !dadoTexto(input.dados, 'codigoLote')) {
    return 'Lote precisa do código do lote (é a chave da rastreabilidade).';
  }
  // Fornecedor: validade do certificado malformada nunca alertaria
  // (diasAte = null) — trava na entrada. Sem validade NÃO trava
  // (resto é alerta): o cadastro sinaliza 'sem-validade'.
  if (input.tipo === 'fornecedor') {
    const validadeDados = dadoTexto(input.dados, 'certificadoValidade');
    for (const data of [input.vencimento, validadeDados]) {
      if (data && !dataValidaISO(data)) {
        return 'Validade do certificado do fornecedor precisa ser uma data válida (AAAA-MM-DD) para o alerta de vencimento funcionar.';
      }
    }
  }
  // §87: dose nunca (prescrição é do MV responsável); auto precisa do
  // órgão (prazo/rito são dele); antimicrobiano precisa do lote.
  for (const chave of Object.keys(input.dados)) {
    if (/dose|dosagem|posologia/i.test(chave)) {
      return 'Dose não é registrada nem sugerida pelo sistema — registre produto, lote, datas e carência da bula/receita.';
    }
  }
  if (input.tipo === 'auto-infracao' && !dadoTexto(input.dados, 'orgao')) {
    return 'Auto de infração precisa do órgão autuante (o prazo e o rito são os dele).';
  }
  if (input.tipo === 'antimicrobiano-lote' && !dadoTexto(input.dados, 'codigoLote')) {
    return 'Antimicrobiano precisa do código do lote tratado.';
  }
  // §89: APPCC/amostragem nascem ligados a um produto.
  if ((input.tipo === 'estudo-appcc' || input.tipo === 'plano-amostragem') && !dadoTexto(input.dados, 'produtoNome')) {
    return 'Informe o produto do estudo/plano.';
  }
  // §76: equipamento/lançamentos diários/decisão de NC têm validação
  // própria (data + responsável, decisão do recebimento, limite…).
  return validarRegistroDiario(input);
}
