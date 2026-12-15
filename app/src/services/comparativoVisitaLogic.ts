// Comparativo com a visita anterior (mesmo estabelecimento).
//
// Regras honestas:
// - A referência é a visita CONCLUÍDA imediatamente anterior do mesmo
//   cliente (rascunho não é referência; visita futura/de outro cliente
//   nunca entra). A visita atual pode estar em rascunho — o comparativo
//   serve justamente enquanto ela é preenchida.
// - O % de conformidade dos dois lados é RECALCULADO dos itens com
//   N/A (e NE) fora do denominador — só C+NC julgados contam
//   (resumoAvaliacaoChecklist). O `pct` gravado não é usado: pode ser
//   legado de outra regra. Sem item julgado C/NC de um dos lados, o
//   delta é null e o texto diz isso, sem inventar 0%/100%.
// - Itens casam por setor+descrição normalizados (ids são gerados a
//   cada visita; o sufixo " [fonte]" do template é ignorado no
//   casamento). Item que não casa aparece como novo/removido — nunca
//   é forçado numa transição.
// - NC->NA não é "melhorou" e C->NA não é "piorou": virar N/A sai do
//   denominador e é listado à parte, p/ não inflar a evolução.

import type { Visita, VisitaItem, VisitaItemSituacao } from '../types/domain';
import { formatDateBR } from '../utils/date';
import { contarNcs } from '../utils/visitaRules';
import {
  resumoAvaliacaoChecklist,
  type ResumoAvaliacaoChecklist,
} from './checklistSegmento';

export interface TransicaoItemChecklist {
  setor: string;
  descricao: string;
  de: VisitaItemSituacao;
  para: VisitaItemSituacao;
}

export interface ItemSemParChecklist {
  setor: string;
  descricao: string;
  situacao: VisitaItemSituacao;
}

export interface ComparativoVisitaAnterior {
  anteriorId: string;
  anteriorData: string; // YYYY-MM-DD
  anteriorTipo: string;
  /** Dias entre as visitas; null se alguma data não parseia. */
  diasEntre: number | null;
  atual: ResumoAvaliacaoChecklist;
  anterior: ResumoAvaliacaoChecklist;
  /** Diferença em pontos percentuais (1 casa); null sem % comparável. */
  deltaPctConformidade: number | null;
  ncsRegistradasAtual: number;
  ncsRegistradasAnterior: number;
  deltaNcsRegistradas: number;
  /** NC -> C. */
  melhoraram: TransicaoItemChecklist[];
  /** C -> NC. */
  pioraram: TransicaoItemChecklist[];
  /** NC -> NC (o problema continuou). */
  reincidentes: TransicaoItemChecklist[];
  /** C -> C. */
  mantidosConformes: TransicaoItemChecklist[];
  /** C/NC/NE -> NA (saíram do denominador; não conta como melhora). */
  viraramNaoSeAplica: TransicaoItemChecklist[];
  /** NA -> C/NC/NE (voltaram a ser julgáveis). */
  sairamNaoSeAplica: TransicaoItemChecklist[];
  /** Itens só na visita atual / só na anterior (sem par pelo texto). */
  novos: ItemSemParChecklist[];
  removidos: ItemSemParChecklist[];
  /** Linha pronta p/ tela/pacote, com denominador e N/A explícitos. */
  textoResumo: string;
}

type VisitaComparavel = Pick<
  Visita,
  'id' | 'estabId' | 'data' | 'tipo' | 'status' | 'itens' | 'ncs' | 'criadoEm'
>;

function chaveOrdem(visita: VisitaComparavel): string {
  return `${visita.data}|${visita.criadoEm ?? ''}|${visita.id}`;
}

/**
 * Visita concluída imediatamente anterior à atual, do mesmo cliente.
 * Mesmo dia desempata por criadoEm/id. Null quando não há anterior
 * concluída (primeira visita, ou só rascunhos antes).
 */
export function encontrarVisitaAnterior(
  atual: VisitaComparavel,
  visitas: ReadonlyArray<VisitaComparavel>
): VisitaComparavel | null {
  const chaveAtual = chaveOrdem(atual);
  let anterior: VisitaComparavel | null = null;
  for (const candidata of visitas) {
    if (candidata.id === atual.id) continue;
    if (candidata.estabId !== atual.estabId) continue;
    if (candidata.status !== 'Concluída') continue;
    if (chaveOrdem(candidata) >= chaveAtual) continue;
    if (!anterior || chaveOrdem(candidata) > chaveOrdem(anterior)) {
      anterior = candidata;
    }
  }
  return anterior;
}

function normalizarChaveItem(item: Pick<VisitaItem, 'setor' | 'descricao'>): string {
  const descricao = item.descricao.replace(/\s*\[[^\]]*\]\s*$/, '');
  return `${item.setor} ${descricao}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function diasEntre(dataAnterior: string, dataAtual: string): number | null {
  const anterior = Date.parse(`${dataAnterior}T00:00:00Z`);
  const atual = Date.parse(`${dataAtual}T00:00:00Z`);
  if (Number.isNaN(anterior) || Number.isNaN(atual)) return null;
  return Math.round((atual - anterior) / 86_400_000);
}

function formatarPct(pct: number): string {
  return `${pct.toFixed(1).replace('.', ',')}%`;
}

function formatarDeltaPp(delta: number): string {
  const sinal = delta > 0 ? '+' : delta < 0 ? '−' : '';
  return `${sinal}${Math.abs(delta).toFixed(1).replace('.', ',')} p.p.`;
}

function formatarDeltaInteiro(delta: number): string {
  return delta > 0 ? `+${delta}` : delta < 0 ? `−${Math.abs(delta)}` : '0';
}

/**
 * Compara a visita atual com a anterior concluída do mesmo cliente.
 * Null quando não há visita anterior concluída — quem exibe não deve
 * inventar comparativo com rascunho nem com visita de outro cliente.
 */
export function compararComVisitaAnterior(
  atual: VisitaComparavel,
  visitas: ReadonlyArray<VisitaComparavel>
): ComparativoVisitaAnterior | null {
  const anterior = encontrarVisitaAnterior(atual, visitas);
  if (!anterior) return null;

  const resumoAtual = resumoAvaliacaoChecklist(atual.itens);
  const resumoAnterior = resumoAvaliacaoChecklist(anterior.itens);
  const deltaPctConformidade =
    resumoAtual.pctConformidade !== null && resumoAnterior.pctConformidade !== null
      ? Math.round((resumoAtual.pctConformidade - resumoAnterior.pctConformidade) * 10) / 10
      : null;

  const ncsRegistradasAtual = contarNcs(atual);
  const ncsRegistradasAnterior = contarNcs(anterior);
  const deltaNcsRegistradas = ncsRegistradasAtual - ncsRegistradasAnterior;

  // Casamento item a item por setor+descrição; duplicados consomem a
  // fila na ordem em que aparecem.
  const filaAnterior = new Map<string, VisitaItem[]>();
  for (const item of anterior.itens) {
    const chave = normalizarChaveItem(item);
    const fila = filaAnterior.get(chave) ?? [];
    fila.push(item);
    filaAnterior.set(chave, fila);
  }

  const melhoraram: TransicaoItemChecklist[] = [];
  const pioraram: TransicaoItemChecklist[] = [];
  const reincidentes: TransicaoItemChecklist[] = [];
  const mantidosConformes: TransicaoItemChecklist[] = [];
  const viraramNaoSeAplica: TransicaoItemChecklist[] = [];
  const sairamNaoSeAplica: TransicaoItemChecklist[] = [];
  const novos: ItemSemParChecklist[] = [];

  for (const item of atual.itens) {
    const par = filaAnterior.get(normalizarChaveItem(item))?.shift();
    if (!par) {
      novos.push({ setor: item.setor, descricao: item.descricao, situacao: item.situacao });
      continue;
    }
    const transicao: TransicaoItemChecklist = {
      setor: item.setor,
      descricao: item.descricao,
      de: par.situacao,
      para: item.situacao,
    };
    if (par.situacao === 'NC' && item.situacao === 'C') melhoraram.push(transicao);
    else if (par.situacao === 'C' && item.situacao === 'NC') pioraram.push(transicao);
    else if (par.situacao === 'NC' && item.situacao === 'NC') reincidentes.push(transicao);
    else if (par.situacao === 'C' && item.situacao === 'C') mantidosConformes.push(transicao);
    else if (par.situacao !== 'NA' && item.situacao === 'NA') viraramNaoSeAplica.push(transicao);
    else if (par.situacao === 'NA' && item.situacao !== 'NA') sairamNaoSeAplica.push(transicao);
    // Demais transições (envolvendo NE, NA->NA) não são evolução nem
    // regressão: ficam só nas contagens dos resumos.
  }

  const removidos: ItemSemParChecklist[] = [];
  for (const fila of filaAnterior.values()) {
    for (const item of fila) {
      removidos.push({ setor: item.setor, descricao: item.descricao, situacao: item.situacao });
    }
  }

  const dias = diasEntre(anterior.data, atual.data);
  const parteConformidade =
    deltaPctConformidade !== null &&
    resumoAtual.pctConformidade !== null &&
    resumoAnterior.pctConformidade !== null
      ? `conformidade ${formatarPct(resumoAnterior.pctConformidade)} → ` +
        `${formatarPct(resumoAtual.pctConformidade)} (${formatarDeltaPp(deltaPctConformidade)}; ` +
        `julgados C/NC ${resumoAnterior.julgados} → ${resumoAtual.julgados}, ` +
        `N/A fora do denominador ${resumoAnterior.naoSeAplica} → ${resumoAtual.naoSeAplica})`
      : `sem % de conformidade comparável (julgados C/NC ${resumoAnterior.julgados} → ` +
        `${resumoAtual.julgados}; N/A fora do denominador ` +
        `${resumoAnterior.naoSeAplica} → ${resumoAtual.naoSeAplica})`;

  const textoResumo =
    `Comparativo com a visita anterior concluída (${formatDateBR(anterior.data)}` +
    `${dias !== null ? `, ${dias} dia(s) antes` : ''}): ${parteConformidade} · ` +
    `NCs registradas ${ncsRegistradasAnterior} → ${ncsRegistradasAtual} ` +
    `(${formatarDeltaInteiro(deltaNcsRegistradas)}) · ` +
    `melhoraram ${melhoraram.length} · pioraram ${pioraram.length} · ` +
    `reincidentes ${reincidentes.length}` +
    (novos.length > 0 || removidos.length > 0
      ? ` · itens novos ${novos.length} · removidos ${removidos.length}`
      : '') +
    '.';

  return {
    anteriorId: anterior.id,
    anteriorData: anterior.data,
    anteriorTipo: anterior.tipo,
    diasEntre: dias,
    atual: resumoAtual,
    anterior: resumoAnterior,
    deltaPctConformidade,
    ncsRegistradasAtual,
    ncsRegistradasAnterior,
    deltaNcsRegistradas,
    melhoraram,
    pioraram,
    reincidentes,
    mantidosConformes,
    viraramNaoSeAplica,
    sairamNaoSeAplica,
    novos,
    removidos,
    textoResumo,
  };
}
