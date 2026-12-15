// Onda §76 frente A — registros diários estruturados F01/F04/F05
// (+ F18/F19/F20/F21 enxutos), índice mestre de formulários F01–F22.
//
// Persistência: estende a coleção tipada `operacao_registros` da §75
// (migração 037 amplia o CHECK de tipos e cria índice de expressão
// sobre a data do lançamento). Justificativa: clientes pequenos da RT
// geram poucos milhares de lançamentos/ano; reusar CRUD, paginação,
// backup e demo da §75 vale mais que uma tabela nova agora. Se o
// volume crescer (portal do cliente lançando direto), migrar os
// tipos registro-* para tabela própria com a mesma forma de `dados`.
//
// Regras permanentes aplicadas aqui:
// - §62: sem limite confirmado (número + fonte + confirmação da RT)
//   NUNCA é "Conforme" — é "Sem limite confirmado".
// - §63: fora do limite / recusa vira NC PROPOSTA derivada (fila de
//   confirmação); nenhum registro de NC nasce sem o toque da RT.
// - Nada inventado: preset de limite só onde norma vigente fixa o
//   número, com fonte e escopo escritos; o resto é [confirmar].
// - O lançamento guarda SNAPSHOT do limite/fonte/avaliação do momento
//   (auditoria: mudar o limite do equipamento não reescreve o passado).

import type { OperacaoRegistro, OperacaoRegistroInput, OperacaoTipo } from '../types/domain';
import { formatDateBR } from '../utils/date';
import { celulaCsvSegura } from './segurancaLogic';

export const TIPOS_REGISTRO_DIARIO: OperacaoTipo[] = [
  'registro-temperatura',
  'registro-recebimento',
  'registro-higienizacao',
  'registro-estoque',
  'registro-expedicao',
  'registro-maos',
  'registro-potabilidade',
];

export const FORMULARIO_CODIGO: Partial<Record<OperacaoTipo, string>> = {
  'registro-temperatura': 'F01',
  'registro-recebimento': 'F04',
  'registro-higienizacao': 'F05',
  'registro-estoque': 'F18',
  'registro-expedicao': 'F19',
  'registro-maos': 'F20',
  'registro-potabilidade': 'F21',
};

function texto(dados: Record<string, unknown>, chave: string): string | null {
  const v = dados[chave];
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function numero(dados: Record<string, unknown>, chave: string): number | null {
  const v = dados[chave];
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    const n = Number(v.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function formatarTemp(valor: number | null): string {
  if (valor === null) return '—';
  return `${valor.toFixed(1).replace('.', ',')} °C`;
}

// ---------------------------------------------------------------------------
// F01 — limite do equipamento e avaliação (§62)
// ---------------------------------------------------------------------------

export interface LimiteEquipamento {
  limiteMin: number | null;
  limiteMax: number | null;
  /** true quando a norma diz "superior a" (mínimo exclusivo). */
  limiteMinExclusivo: boolean;
  /** true quando a norma diz "inferior a" (máximo exclusivo). */
  limiteMaxExclusivo: boolean;
  fonteLimite: string | null;
  limiteConfirmado: boolean;
}

export function lerLimite(dados: Record<string, unknown>): LimiteEquipamento {
  return {
    limiteMin: numero(dados, 'limiteMin'),
    limiteMax: numero(dados, 'limiteMax'),
    limiteMinExclusivo: dados['limiteMinExclusivo'] === true,
    limiteMaxExclusivo: dados['limiteMaxExclusivo'] === true,
    fonteLimite: texto(dados, 'fonteLimite'),
    limiteConfirmado: dados['limiteConfirmado'] === true,
  };
}

/** Fonte utilizável: preenchida e sem marca de pendência. */
export function fonteConfirmavel(fonte: string | null): boolean {
  if (!fonte) return false;
  const f = fonte.toLowerCase();
  return !f.includes('[confirmar]') && !f.includes('a conferir');
}

/**
 * Limite pronto para julgar conformidade: ao menos um lado numérico,
 * faixa coerente, fonte real e confirmação explícita da RT (§62).
 */
export function limitePronto(limite: LimiteEquipamento): boolean {
  if (limite.limiteMin === null && limite.limiteMax === null) return false;
  if (
    limite.limiteMin !== null &&
    limite.limiteMax !== null &&
    limite.limiteMin > limite.limiteMax
  )
    return false;
  return fonteConfirmavel(limite.fonteLimite) && limite.limiteConfirmado;
}

export type AvaliacaoTemperatura = 'conforme' | 'nao-conforme' | 'sem-limite-confirmado';

export const AVALIACAO_LABEL: Record<AvaliacaoTemperatura, string> = {
  conforme: 'Conforme',
  'nao-conforme': 'Não conforme',
  'sem-limite-confirmado': 'Sem limite confirmado',
};

export function avaliarTemperatura(
  valor: number,
  limite: LimiteEquipamento
): AvaliacaoTemperatura {
  if (!Number.isFinite(valor) || !limitePronto(limite)) return 'sem-limite-confirmado';
  if (limite.limiteMin !== null) {
    const fora = limite.limiteMinExclusivo
      ? valor <= limite.limiteMin
      : valor < limite.limiteMin;
    if (fora) return 'nao-conforme';
  }
  if (limite.limiteMax !== null) {
    const fora = limite.limiteMaxExclusivo
      ? valor >= limite.limiteMax
      : valor > limite.limiteMax;
    if (fora) return 'nao-conforme';
  }
  return 'conforme';
}

export function rotuloLimite(limite: LimiteEquipamento): string {
  const partes: string[] = [];
  if (limite.limiteMin !== null)
    partes.push(`${limite.limiteMinExclusivo ? '>' : '≥'} ${formatarTemp(limite.limiteMin)}`);
  if (limite.limiteMax !== null)
    partes.push(`${limite.limiteMaxExclusivo ? '<' : '≤'} ${formatarTemp(limite.limiteMax)}`);
  if (partes.length === 0) return 'Limite [confirmar]';
  return partes.join(' e ');
}

export interface PresetLimite {
  id: string;
  rotulo: string;
  limite: LimiteEquipamento;
  /** §80: escopo da norma — preset só afirma dentro dele. */
  escopo: string;
  /** Onde o preset NÃO vale como conformidade (vale POP/rótulo/norma do segmento). */
  foraDoEscopo: string;
}

// Conferido em fonte oficial 2026-12-11 (normas-80.md): RDC 216/2004
// item 1.2 (red. RDC 52/2014) + definição 2.17; no RS complementa a
// Portaria SES 799/2023. A RDC não nomeia MAPA/SIM/SIE/SIF — a
// fronteira vem do RIISPOA (POA industrial) e da exclusão expressa
// da SES 799/2023 (indústrias, açougues, fiambrerias, peixarias,
// varejo sem manipulação).
export const ESCOPO_RDC216 =
  'Serviços de alimentação (RDC ANVISA 216/2004, item 1.2): alimento preparado para consumo — restaurantes, padarias, cozinhas industriais/institucionais, UAN. No RS, junto à Portaria SES 799/2023.';
export const FORA_ESCOPO_RDC216 =
  'POA sob inspeção oficial (SIM/SIE/SIF/SUSAF), indústria, entreposto e reembalagem (ex.: pescado): vale RIISPOA + autocontrole/POP/rótulo — o preset RDC 216 não afirma conformidade aí. Estabelecimento misto: aplicar por atividade/área.';

/**
 * Presets SÓ onde norma vigente fixa número, com escopo honesto:
 * RDC ANVISA 216/2004 (serviços de alimentação), itens 4.8.15/4.8.16
 * — alimento preparado: quente superior a 60 °C (máx. 6 h),
 * refrigerado inferior a 5 °C, congelado igual ou inferior a −18 °C.
 * Fora desse escopo (indústria POA/RIISPOA, produto industrializado)
 * vale o rótulo do fabricante/POP do cliente: o preset preenche, mas
 * nasce NÃO confirmado — a RT confirma a aplicabilidade (§62).
 */
export const PRESETS_LIMITE: PresetLimite[] = [
  {
    id: 'congelado-rdc216',
    rotulo: 'Congelado ≤ −18 °C (RDC 216/2004)',
    limite: {
      limiteMin: null,
      limiteMax: -18,
      limiteMinExclusivo: false,
      limiteMaxExclusivo: false,
      fonteLimite:
        'RDC ANVISA 216/2004, item 4.8.16 — alimento preparado congelado a −18 °C ou menos [confirmar aplicabilidade ao equipamento/produto]',
      limiteConfirmado: false,
    },
    escopo: ESCOPO_RDC216,
    foraDoEscopo: FORA_ESCOPO_RDC216,
  },
  {
    id: 'refrigerado-rdc216',
    rotulo: 'Refrigerado < 5 °C (RDC 216/2004)',
    limite: {
      limiteMin: null,
      limiteMax: 5,
      limiteMinExclusivo: false,
      limiteMaxExclusivo: true,
      fonteLimite:
        'RDC ANVISA 216/2004, item 4.8.16 — alimento preparado sob refrigeração inferior a 5 °C [confirmar aplicabilidade ao equipamento/produto]',
      limiteConfirmado: false,
    },
    escopo: ESCOPO_RDC216,
    foraDoEscopo: FORA_ESCOPO_RDC216,
  },
  {
    id: 'quente-rdc216',
    rotulo: 'Conservação a quente > 60 °C (RDC 216/2004)',
    limite: {
      limiteMin: 60,
      limiteMax: null,
      limiteMinExclusivo: true,
      limiteMaxExclusivo: false,
      fonteLimite:
        'RDC ANVISA 216/2004, item 4.8.15 — conservação a quente superior a 60 °C por no máximo 6 horas [confirmar aplicabilidade ao equipamento/produto]',
      limiteConfirmado: false,
    },
    escopo: ESCOPO_RDC216,
    foraDoEscopo: FORA_ESCOPO_RDC216,
  },
];

/**
 * Monta os `dados` do lançamento F01 com snapshot de limite/fonte e a
 * avaliação do momento. Editar o valor depois recalcula contra o
 * MESMO snapshot (ver recalcularAvaliacao), nunca contra o limite
 * atual do equipamento.
 */
export function montarDadosTemperatura(args: {
  equipamento: OperacaoRegistro;
  data: string;
  hora: string;
  valor: number;
  responsavel: string;
  acaoCorretiva?: string;
  observacao?: string;
}): Record<string, unknown> {
  const limite = lerLimite(args.equipamento.dados);
  return {
    formulario: 'F01',
    equipamentoId: args.equipamento.id,
    equipamentoNome: args.equipamento.titulo,
    setor: texto(args.equipamento.dados, 'setor'),
    data: args.data,
    hora: args.hora,
    valor: args.valor,
    responsavel: args.responsavel.trim(),
    limiteMin: limite.limiteMin,
    limiteMax: limite.limiteMax,
    limiteMinExclusivo: limite.limiteMinExclusivo,
    limiteMaxExclusivo: limite.limiteMaxExclusivo,
    fonteLimite: limite.fonteLimite,
    limiteConfirmado: limite.limiteConfirmado,
    avaliacao: avaliarTemperatura(args.valor, limite),
    acaoCorretiva: args.acaoCorretiva?.trim() || null,
    observacao: args.observacao?.trim() || null,
  };
}

/** Recalcula a avaliação de um lançamento editado, pelo snapshot. */
export function recalcularAvaliacao(dados: Record<string, unknown>): AvaliacaoTemperatura {
  const valor = numero(dados, 'valor');
  if (valor === null) return 'sem-limite-confirmado';
  return avaliarTemperatura(valor, lerLimite(dados));
}

// ---------------------------------------------------------------------------
// §80 — F01 padrão 2×/dia (entrada e saída), decisão da Marci 11/12/2026
// ---------------------------------------------------------------------------

/** Padrão interno §80: RDC 216/SES 799 exigem monitoramento regular
 * e registro, sem fixar 2×/dia — frequência é do POP (4.11.2). */
export const FREQUENCIA_F01_PADRAO = 2;
export const HORARIO_ENTRADA_PADRAO = '08:00';
export const HORARIO_SAIDA_PADRAO = '17:00';

export interface AgendaF01 {
  frequenciaDia: number;
  horarioEntrada: string;
  horarioSaida: string;
}

/**
 * Agenda do equipamento: frequenciaDia/horários gravados mandam;
 * ausentes caem no padrão §80 (2×/dia, entrada/saída configuráveis).
 */
export function lerAgendaF01(dados: Record<string, unknown>): AgendaF01 {
  const freq = numero(dados, 'frequenciaDia');
  return {
    frequenciaDia: freq !== null && freq > 0 ? Math.round(freq) : FREQUENCIA_F01_PADRAO,
    horarioEntrada: texto(dados, 'horarioEntrada') ?? HORARIO_ENTRADA_PADRAO,
    horarioSaida: texto(dados, 'horarioSaida') ?? HORARIO_SAIDA_PADRAO,
  };
}

/** Rótulos dos momentos esperados do dia (entrada/saída quando 2×). */
export function momentosEsperadosF01(agenda: AgendaF01): string[] {
  if (agenda.frequenciaDia === 2)
    return [`entrada (${agenda.horarioEntrada})`, `saída (${agenda.horarioSaida})`];
  if (agenda.frequenciaDia === 1) return [`entrada (${agenda.horarioEntrada})`];
  return Array.from({ length: agenda.frequenciaDia }, (_, i) => `registro ${i + 1}`);
}

// ---------------------------------------------------------------------------
// NC proposta (§63): derivada, nunca automática
// ---------------------------------------------------------------------------

export interface PropostaNcPendente {
  origemId: string;
  estabId: string | null;
  formulario: string;
  titulo: string;
  descricao: string;
  data: string;
}

/** O lançamento pede proposta de NC? (fora do limite / recusa / reprovação) */
export function precisaPropostaNc(registro: OperacaoRegistro): boolean {
  if (!registro.ativo) return false;
  const d = registro.dados;
  switch (registro.tipo) {
    case 'registro-temperatura':
      return texto(d, 'avaliacao') === 'nao-conforme';
    case 'registro-recebimento':
      return texto(d, 'decisao') === 'recusado' || texto(d, 'decisao') === 'aceito-com-restricao';
    case 'registro-higienizacao':
    case 'registro-maos':
    case 'registro-potabilidade':
      return texto(d, 'verificacao') === 'nao-conforme' || texto(d, 'resultado') === 'nao-conforme';
    case 'registro-expedicao':
      return texto(d, 'decisao') === 'retido';
    default:
      return false;
  }
}

function descreverProposta(registro: OperacaoRegistro): string {
  const d = registro.dados;
  const data = texto(d, 'data');
  const quando = data ? formatDateBR(data) : '';
  switch (registro.tipo) {
    case 'registro-temperatura':
      return `F01 — ${texto(d, 'equipamentoNome') ?? registro.titulo}: ${formatarTemp(numero(d, 'valor'))} fora do limite (${rotuloLimite(lerLimite(d))}) em ${quando}${texto(d, 'hora') ? ` às ${texto(d, 'hora')}` : ''}.`;
    case 'registro-recebimento':
      return `F04 — Recebimento ${texto(d, 'decisao') === 'recusado' ? 'RECUSADO' : 'aceito com restrição'}: ${texto(d, 'produto') ?? registro.titulo} de ${texto(d, 'fornecedorNome') ?? 'fornecedor não informado'} em ${quando}.`;
    case 'registro-higienizacao':
      return `F05 — Higienização reprovada na verificação: ${texto(d, 'areaEquipamento') ?? registro.titulo} em ${quando}.`;
    case 'registro-maos':
      return `F20 — Higienização das mãos não conforme (${texto(d, 'setor') ?? 'setor não informado'}) em ${quando}.`;
    case 'registro-potabilidade':
      return `F21 — Potabilidade não conforme no ponto ${texto(d, 'ponto') ?? registro.titulo} em ${quando}.`;
    case 'registro-expedicao':
      return `F19 — Expedição retida: ${texto(d, 'produto') ?? registro.titulo} em ${quando}.`;
    default:
      return registro.titulo;
  }
}

/**
 * Fila de confirmação: propostas derivadas dos lançamentos que ainda
 * não têm decisão da RT (registro `proposta-nc` com o mesmo
 * origemRegistroId, confirmada OU descartada, tira da fila).
 */
export function filaPropostasNc(registros: OperacaoRegistro[]): PropostaNcPendente[] {
  const decididas = new Set(
    registros
      .filter((r) => r.tipo === 'proposta-nc' && r.ativo)
      .map((r) => texto(r.dados, 'origemRegistroId'))
      .filter((v): v is string => Boolean(v))
  );
  return registros
    .filter((r) => precisaPropostaNc(r) && !decididas.has(r.id))
    .map((r) => ({
      origemId: r.id,
      estabId: r.estabId,
      formulario: FORMULARIO_CODIGO[r.tipo] ?? '',
      titulo: r.titulo,
      descricao: descreverProposta(r),
      data: texto(r.dados, 'data') ?? r.criadoEm.slice(0, 10),
    }))
    .sort((a, b) => b.data.localeCompare(a.data));
}

/**
 * §80 — destino da NC confirmada depende do papel (decisão da Marci):
 * fiscal/inspeção oficial → RNC formal; visita/assessoria privada →
 * aviso/conversa (registro leve). Padrão: assessoria (a RT privada não
 * é agente fiscal); troca manual na fila. Base conferida 2026-12-11
 * (normas-80.md): só papel oficial gera auto/notificação com prazo
 * legal (Lei 6.437/1977; RIISPOA/Lei 14.515/2022 regularização);
 * RT privada = registro interno/contratual (CFMV 1.177/2017), nunca
 * rotulado auto/termo de intimação.
 */
export type ContextoNc = 'fiscal' | 'assessoria';
export type DestinoNc = 'rnc-formal' | 'aviso-assessoria';

export const CONTEXTO_NC_LABEL: Record<ContextoNc, string> = {
  fiscal: 'Fiscal / inspeção oficial',
  assessoria: 'Visita / assessoria (RT privada)',
};
export const DESTINO_NC_LABEL: Record<DestinoNc, string> = {
  'rnc-formal': 'RNC formal',
  'aviso-assessoria': 'Aviso / conversa (registro leve)',
};

export function destinoPadraoNc(contexto: ContextoNc): DestinoNc {
  return contexto === 'fiscal' ? 'rnc-formal' : 'aviso-assessoria';
}

/** Input do registro de decisão — só nasce do toque da RT (§63). */
export function montarDecisaoPropostaNc(
  proposta: PropostaNcPendente,
  status: 'confirmada' | 'descartada',
  decididoPor: string,
  dataISO: string,
  acaoCorretiva?: string,
  contexto: ContextoNc = 'assessoria',
  destino?: DestinoNc
): OperacaoRegistroInput {
  const destinoFinal: DestinoNc | null =
    status === 'confirmada' ? (destino ?? destinoPadraoNc(contexto)) : null;
  return {
    estabId: proposta.estabId,
    tipo: 'proposta-nc',
    titulo:
      status === 'confirmada'
        ? `${DESTINO_NC_LABEL[destinoFinal as DestinoNc]} — ${proposta.formulario} ${formatDateBR(proposta.data)}`
        : `NC descartada — ${proposta.formulario} ${formatDateBR(proposta.data)}`,
    dados: {
      origemRegistroId: proposta.origemId,
      formulario: proposta.formulario,
      status,
      contexto,
      destino: destinoFinal,
      descricao: proposta.descricao,
      dataOrigem: proposta.data,
      decididoEm: dataISO,
      decididoPor: decididoPor.trim() || 'RT',
      acaoCorretiva: acaoCorretiva?.trim() || null,
    },
    vencimento: null,
    ativo: true,
  };
}

// ---------------------------------------------------------------------------
// Dia, faixa de 7 dias e alertas derivados (Início)
// ---------------------------------------------------------------------------

export function registrosDoDia(
  registros: OperacaoRegistro[],
  tipo: OperacaoTipo,
  dataISO: string,
  estabId?: string
): OperacaoRegistro[] {
  return registros
    .filter(
      (r) =>
        r.ativo &&
        r.tipo === tipo &&
        texto(r.dados, 'data') === dataISO &&
        (!estabId || r.estabId === estabId)
    )
    .sort((a, b) => (texto(a.dados, 'hora') ?? '').localeCompare(texto(b.dados, 'hora') ?? ''));
}

export interface EquipamentoSemRegistro {
  equipamentoId: string;
  estabId: string | null;
  titulo: string;
  /** Último dia com lançamento F01; null = nunca registrou. */
  ultimoRegistro: string | null;
  frequenciaDia: number;
  registrosHoje: number;
  /** §80: lançamentos de ontem × meta (entrada/saída). */
  registrosOntem: number;
  faltantesOntem: number;
  agenda: AgendaF01;
}

function somarDias(dataISO: string, dias: number): string {
  const d = new Date(`${dataISO}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/**
 * Equipamentos ativos sem lançamento F01 em dia já fechado (ontem ou
 * antes) — alerta derivado, sem botão dispensar: some quando o
 * lançamento entra. Equipamento cadastrado hoje não alerta (ainda
 * não fechou um dia). Frequência/dia é meta de gestão da RT no POP,
 * não exigência legal afirmada aqui.
 */
export function equipamentosSemRegistro(
  registros: OperacaoRegistro[],
  hojeISO: string
): EquipamentoSemRegistro[] {
  const ontem = somarDias(hojeISO, -1);
  const lancamentos = registros.filter((r) => r.ativo && r.tipo === 'registro-temperatura');
  const resultado: EquipamentoSemRegistro[] = [];
  for (const equip of registros) {
    if (!equip.ativo || equip.tipo !== 'equipamento') continue;
    if (equip.criadoEm.slice(0, 10) > ontem) continue;
    const doEquip = lancamentos.filter((r) => texto(r.dados, 'equipamentoId') === equip.id);
    const datas = doEquip
      .map((r) => texto(r.dados, 'data'))
      .filter((v): v is string => Boolean(v))
      .sort();
    const ultimo = datas.length > 0 ? datas[datas.length - 1] : null;
    const agenda = lerAgendaF01(equip.dados);
    const registrosOntem = doEquip.filter((r) => texto(r.dados, 'data') === ontem).length;
    // §80: dia fechado incompleto (menos que a meta entrada/saída) alerta,
    // mesmo havendo 1 lançamento — o padrão é 2×/dia.
    if (registrosOntem >= agenda.frequenciaDia) continue;
    if (ultimo !== null && ultimo > ontem && registrosOntem >= agenda.frequenciaDia) continue;
    resultado.push({
      equipamentoId: equip.id,
      estabId: equip.estabId,
      titulo: equip.titulo,
      ultimoRegistro: ultimo,
      frequenciaDia: agenda.frequenciaDia,
      registrosHoje: doEquip.filter((r) => texto(r.dados, 'data') === hojeISO).length,
      registrosOntem,
      faltantesOntem: Math.max(0, agenda.frequenciaDia - registrosOntem),
      agenda,
    });
  }
  return resultado.sort((a, b) => (a.ultimoRegistro ?? '').localeCompare(b.ultimoRegistro ?? ''));
}

// ---------------------------------------------------------------------------
// Exportação do mês (CSV pt-BR / visão imprimível)
// ---------------------------------------------------------------------------

export interface ColunaFormulario {
  chave: string;
  rotulo: string;
  formatar?: (registro: OperacaoRegistro) => string;
}

const colData: ColunaFormulario = {
  chave: 'data',
  rotulo: 'Data',
  formatar: (r) => {
    const d = texto(r.dados, 'data');
    return d ? formatDateBR(d) : '';
  },
};
const colHora: ColunaFormulario = { chave: 'hora', rotulo: 'Hora' };
const colResponsavel: ColunaFormulario = { chave: 'responsavel', rotulo: 'Responsável' };
const colObs: ColunaFormulario = { chave: 'observacao', rotulo: 'Observação' };

export const COLUNAS_FORMULARIO: Partial<Record<OperacaoTipo, ColunaFormulario[]>> = {
  'registro-temperatura': [
    colData,
    colHora,
    { chave: 'equipamentoNome', rotulo: 'Equipamento' },
    { chave: 'setor', rotulo: 'Setor' },
    {
      chave: 'valor',
      rotulo: 'Temperatura (°C)',
      formatar: (r) => {
        const v = numero(r.dados, 'valor');
        return v === null ? '' : v.toFixed(1).replace('.', ',');
      },
    },
    {
      chave: 'limite',
      rotulo: 'Limite',
      formatar: (r) => rotuloLimite(lerLimite(r.dados)),
    },
    { chave: 'fonteLimite', rotulo: 'Fonte do limite' },
    {
      chave: 'avaliacao',
      rotulo: 'Avaliação',
      formatar: (r) => {
        const a = texto(r.dados, 'avaliacao') as AvaliacaoTemperatura | null;
        return a && a in AVALIACAO_LABEL ? AVALIACAO_LABEL[a] : 'Sem limite confirmado';
      },
    },
    colResponsavel,
    { chave: 'acaoCorretiva', rotulo: 'Ação corretiva' },
    colObs,
  ],
  'registro-recebimento': [
    colData,
    colHora,
    { chave: 'fornecedorNome', rotulo: 'Fornecedor' },
    { chave: 'produto', rotulo: 'Produto' },
    { chave: 'lote', rotulo: 'Lote' },
    {
      chave: 'validade',
      rotulo: 'Validade',
      formatar: (r) => {
        const v = texto(r.dados, 'validade');
        return v ? formatDateBR(v) : '';
      },
    },
    {
      chave: 'temperaturaChegada',
      rotulo: 'Temp. chegada (°C)',
      formatar: (r) => {
        const v = numero(r.dados, 'temperaturaChegada');
        return v === null ? '' : v.toFixed(1).replace('.', ',');
      },
    },
    { chave: 'condicoesTransporte', rotulo: 'Condições/transporte' },
    {
      chave: 'decisao',
      rotulo: 'Decisão',
      formatar: (r) =>
        ({
          aceito: 'Aceito',
          'aceito-com-restricao': 'Aceito com restrição',
          recusado: 'Recusado',
        })[texto(r.dados, 'decisao') ?? ''] ?? '',
    },
    colResponsavel,
    colObs,
  ],
  'registro-higienizacao': [
    colData,
    colHora,
    { chave: 'areaEquipamento', rotulo: 'Área/equipamento' },
    { chave: 'produtoSaneante', rotulo: 'Produto/saneante' },
    { chave: 'concentracao', rotulo: 'Concentração/diluição' },
    colResponsavel,
    {
      chave: 'verificacao',
      rotulo: 'Verificação',
      formatar: (r) =>
        ({
          conforme: 'Conforme',
          'nao-conforme': 'Não conforme',
          'nao-verificado': 'Não verificado',
        })[texto(r.dados, 'verificacao') ?? ''] ?? '',
    },
    { chave: 'verificadoPor', rotulo: 'Verificado por' },
    colObs,
  ],
  'registro-estoque': [
    colData,
    { chave: 'produto', rotulo: 'Produto' },
    { chave: 'quantidade', rotulo: 'Quantidade' },
    { chave: 'unidade', rotulo: 'Unidade' },
    { chave: 'local', rotulo: 'Local' },
    {
      chave: 'validade',
      rotulo: 'Validade',
      formatar: (r) => {
        const v = texto(r.dados, 'validade');
        return v ? formatDateBR(v) : '';
      },
    },
    colResponsavel,
    colObs,
  ],
  'registro-expedicao': [
    colData,
    colHora,
    { chave: 'produto', rotulo: 'Produto' },
    { chave: 'lote', rotulo: 'Lote' },
    { chave: 'destino', rotulo: 'Destino' },
    {
      chave: 'temperaturaSaida',
      rotulo: 'Temp. saída (°C)',
      formatar: (r) => {
        const v = numero(r.dados, 'temperaturaSaida');
        return v === null ? '' : v.toFixed(1).replace('.', ',');
      },
    },
    {
      chave: 'decisao',
      rotulo: 'Decisão',
      formatar: (r) =>
        ({ liberado: 'Liberado', retido: 'Retido' })[texto(r.dados, 'decisao') ?? ''] ?? '',
    },
    colResponsavel,
    colObs,
  ],
  'registro-maos': [
    colData,
    colHora,
    { chave: 'setor', rotulo: 'Setor' },
    colResponsavel,
    {
      chave: 'verificacao',
      rotulo: 'Verificação',
      formatar: (r) =>
        ({
          conforme: 'Conforme',
          'nao-conforme': 'Não conforme',
          'nao-verificado': 'Não verificado',
        })[texto(r.dados, 'verificacao') ?? ''] ?? '',
    },
    { chave: 'verificadoPor', rotulo: 'Verificado por' },
    colObs,
  ],
  'registro-potabilidade': [
    colData,
    { chave: 'ponto', rotulo: 'Ponto de coleta' },
    {
      chave: 'resultado',
      rotulo: 'Resultado',
      formatar: (r) =>
        ({
          conforme: 'Conforme',
          'nao-conforme': 'Não conforme',
          aguardando: 'Aguardando laudo',
        })[texto(r.dados, 'resultado') ?? ''] ?? '',
    },
    { chave: 'laudoRef', rotulo: 'Laudo/referência' },
    colResponsavel,
    colObs,
  ],
};

export function registrosDoMes(
  registros: OperacaoRegistro[],
  tipo: OperacaoTipo,
  mesISO: string, // YYYY-MM
  estabId?: string
): OperacaoRegistro[] {
  return registros
    .filter(
      (r) =>
        r.ativo &&
        r.tipo === tipo &&
        (texto(r.dados, 'data') ?? '').startsWith(mesISO) &&
        (!estabId || r.estabId === estabId)
    )
    .sort((a, b) =>
      `${texto(a.dados, 'data') ?? ''} ${texto(a.dados, 'hora') ?? ''}`.localeCompare(
        `${texto(b.dados, 'data') ?? ''} ${texto(b.dados, 'hora') ?? ''}`
      )
    );
}

function celulaCsv(valor: string): string {
  return celulaCsvSegura(valor); // §83: + anti CSV-injection
}

/** CSV pt-BR (BOM, `;`, decimal vírgula) — mesmo padrão do Financeiro §75. */
export function gerarCsvFormulario(
  registros: OperacaoRegistro[],
  tipo: OperacaoTipo,
  mesISO: string,
  estabId?: string
): string {
  const colunas = COLUNAS_FORMULARIO[tipo] ?? [colData, colResponsavel, colObs];
  const linhas = registrosDoMes(registros, tipo, mesISO, estabId).map((r) =>
    colunas
      .map((c) => celulaCsv(c.formatar ? c.formatar(r) : (texto(r.dados, c.chave) ?? '')))
      .join(';')
  );
  return '\uFEFF' + [colunas.map((c) => celulaCsv(c.rotulo)).join(';'), ...linhas].join('\r\n');
}

// ---------------------------------------------------------------------------
// Validação de entrada (chamada por validarOperacaoInput da §75)
// ---------------------------------------------------------------------------

const DECISOES_RECEBIMENTO = ['aceito', 'aceito-com-restricao', 'recusado'];

export function validarRegistroDiario(input: {
  tipo: OperacaoTipo;
  dados: Record<string, unknown>;
}): string | null {
  const d = input.dados;
  if (TIPOS_REGISTRO_DIARIO.includes(input.tipo)) {
    const data = texto(d, 'data');
    if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data))
      return 'Registro diário precisa da data do lançamento.';
    if (!texto(d, 'responsavel'))
      return 'Informe quem registrou (responsável pelo preenchimento).';
  }
  switch (input.tipo) {
    case 'equipamento': {
      if (!texto(d, 'tipoEquipamento')) return 'Informe o tipo do equipamento.';
      const limite = lerLimite(d);
      if (
        limite.limiteMin !== null &&
        limite.limiteMax !== null &&
        limite.limiteMin > limite.limiteMax
      )
        return 'Limite mínimo maior que o máximo — confira a faixa.';
      if (limite.limiteConfirmado && !limitePronto(limite))
        return 'Para confirmar o limite, informe o valor e a fonte (sem [confirmar]).';
      for (const chave of ['horarioEntrada', 'horarioSaida']) {
        const h = texto(d, chave);
        if (h && !/^([01]\d|2[0-3]):[0-5]\d$/.test(h))
          return 'Horário de entrada/saída do F01 deve ser HH:MM.';
      }
      return null;
    }
    case 'registro-temperatura':
      if (!texto(d, 'equipamentoId')) return 'Selecione o equipamento do lançamento F01.';
      if (numero(d, 'valor') === null) return 'Informe a temperatura medida (°C).';
      return null;
    case 'registro-recebimento':
      if (!texto(d, 'produto')) return 'Informe o produto recebido (F04).';
      if (!DECISOES_RECEBIMENTO.includes(texto(d, 'decisao') ?? ''))
        return 'Informe a decisão do recebimento: aceito, aceito com restrição ou recusado.';
      return null;
    case 'registro-higienizacao':
      if (!texto(d, 'areaEquipamento')) return 'Informe a área/equipamento higienizado (F05).';
      return null;
    case 'proposta-nc': {
      if (!texto(d, 'origemRegistroId')) return 'Decisão de NC precisa do lançamento de origem.';
      if (!['confirmada', 'descartada'].includes(texto(d, 'status') ?? ''))
        return 'Status da decisão deve ser confirmada ou descartada.';
      const contexto = texto(d, 'contexto');
      if (contexto && !['fiscal', 'assessoria'].includes(contexto))
        return 'Contexto da NC deve ser fiscal ou assessoria.';
      const destino = texto(d, 'destino');
      if (destino && !['rnc-formal', 'aviso-assessoria'].includes(destino))
        return 'Destino da NC deve ser RNC formal ou aviso/assessoria.';
      return null;
    }
    default:
      return null;
  }
}
