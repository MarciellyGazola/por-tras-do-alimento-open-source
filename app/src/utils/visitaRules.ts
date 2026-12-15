import {
  PLANO_ACAO_STATUS_LABEL,
  type TempOperador,
  TempReferenciaLocal,
  Visita,
  VisitaItem,
  VisitaNc,
  VisitaTemp,
} from '../types/domain';
import { formatDateBR } from './date';
import {
  aplicar5w2hAutomatico,
  linhas5w2h,
  normalizarPlano5w2h,
  type Contexto5w2h,
} from '../services/nc5w2hAssinaturaLogic';

export const VISITA_SETORES_PADRAO = [
  'Recebimento',
  'Armazenamento e Câmaras Frias',
  'Manipulação e Produção',
  'Higienização e Controle de Pragas',
  'Embalagem e Rotulagem',
  'Expedição e Transporte',
  'Vestiários, Sanitários e Manipuladores',
] as const;

export const NORMA_A_CONFERIR_LABEL = 'A conferir pela Marci';

/**
 * Onda §62 (§61d): medição sem limite/norma confirmados pela Marci
 * NUNCA é "Conforme" — o rótulo na UI diz o porquê, em vez do antigo
 * "limite a definir". Nenhum limite/norma é inventado aqui.
 */
export const TEMP_A_CONFERIR_LABEL = 'A conferir — limite/norma não confirmados';

export type TempConformityStatus = 'conforme' | 'nao_conforme' | 'a_conferir';

/**
 * Initial temperature location list (Contract Rule 3.7):
 * Reference limits (`limiteRef`) and origin standards (`normaOrigem`) start EMPTY
 * and `confirmada` starts `false` so Marci explicitly defines and confirms each value
 * before conformity is judged.
 */
export const TEMP_REFERENCIAS_PADRAO: readonly TempReferenciaLocal[] = [
  {
    id: 'ref-camara-resfriados',
    local: 'Câmara fria — Resfriados em geral',
    operador: '<=',
    limiteRef: null,
    normaOrigem: null,
    confirmada: false,
  },
  {
    id: 'ref-camara-pescados',
    local: 'Câmara fria — Pescados frescos',
    operador: '<=',
    limiteRef: null,
    normaOrigem: null,
    confirmada: false,
  },
  {
    id: 'ref-camara-congelados',
    local: 'Câmara / Freezer — Congelados',
    operador: '<=',
    limiteRef: null,
    normaOrigem: null,
    confirmada: false,
  },
  {
    id: 'ref-sala-manipulacao',
    local: 'Sala de manipulação climatizada',
    operador: '<=',
    limiteRef: null,
    normaOrigem: null,
    confirmada: false,
  },
  {
    id: 'ref-balcao-frio',
    local: 'Balcão expositor refrigerado',
    operador: '<=',
    limiteRef: null,
    normaOrigem: null,
    confirmada: false,
  },
  {
    id: 'ref-balcao-quente',
    local: 'Balcão térmico / Conservação a quente',
    operador: '>=',
    limiteRef: null,
    normaOrigem: null,
    confirmada: false,
  },
  {
    id: 'ref-transporte-resfriado',
    local: 'Veículo de transporte refrigerado',
    operador: '<=',
    limiteRef: null,
    normaOrigem: null,
    confirmada: false,
  },
] as const;

const LEGACY_TEMP_REFS_KEYS = [
  'pta_temp_referencias_v2',
  'pta_temp_referencias_v1',
] as const;

/**
 * Checks whether the limit and origin standard text are both filled and free of "a conferir".
 */
export function hasCompleteTempRefValues(
  limiteRef: number | null | undefined,
  normaOrigem: string | null | undefined
): boolean {
  if (typeof limiteRef !== 'number' || !Number.isFinite(limiteRef)) {
    return false;
  }
  const normalizedNorma = (normaOrigem ?? '').trim().toLowerCase();
  if (!normalizedNorma) {
    return false;
  }
  if (normalizedNorma.includes('a conferir')) {
    return false;
  }
  return true;
}

/**
 * Returns true ONLY when Marci has explicitly filled a numeric limit, a real origin standard
 * (not empty and not marked "a conferir"), AND checked `confirmada === true`.
 */
export function isTempRefConfirmed(
  limiteRef: number | null | undefined,
  normaOrigem: string | null | undefined,
  confirmada: boolean | null | undefined
): boolean {
  if (confirmada !== true) {
    return false;
  }
  return hasCompleteTempRefValues(limiteRef, normaOrigem);
}

export function isTempRefPendingReview(
  limiteRef: number | null | undefined,
  normaOrigem: string | null | undefined,
  confirmada: boolean | null | undefined
): boolean {
  return !isTempRefConfirmed(limiteRef, normaOrigem, confirmada);
}

/**
 * Pure migration normalizer: converts legacy browser localStorage entries into
 * Supabase-ready records. NEVER confirms any value — every migrated record is forced
 * to `confirmada: false` so it appears as "A conferir" until Marci explicitly confirms it.
 */
export function prepareLocalReferenciasForMigration(
  rawLegacyItems: unknown,
  existingDbRefs: ReadonlyArray<Pick<TempReferenciaLocal, 'id'>> = []
): TempReferenciaLocal[] {
  if (!Array.isArray(rawLegacyItems)) {
    return [];
  }
  const existingIds = new Set(existingDbRefs.map((r) => r.id));
  const seen = new Set<string>();
  const migrated: TempReferenciaLocal[] = [];

  for (const item of rawLegacyItems) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const local = typeof rec.local === 'string' ? rec.local.trim() : '';
    if (!id || !local || existingIds.has(id) || seen.has(id)) continue;

    const operador: TempOperador = rec.operador === '>=' ? '>=' : '<=';
    const rawLimit = rec.limiteRef ?? rec.limite_ref;
    const parsedLimit =
      typeof rawLimit === 'number' && Number.isFinite(rawLimit)
        ? rawLimit
        : typeof rawLimit === 'string' && rawLimit.trim() !== ''
          ? parseNumericValue(rawLimit)
          : null;

    const rawNorma = rec.normaOrigem ?? rec.norma_origem;
    const normaStr = typeof rawNorma === 'string' ? rawNorma.trim() : '';

    seen.add(id);
    migrated.push({
      id,
      local,
      operador,
      limiteRef: parsedLimit,
      normaOrigem: normaStr || null,
      // CRITICAL: Never migrate any browser value as active/confirmed!
      confirmada: false,
    });
  }

  return migrated;
}

/**
 * Reads any legacy temperature references left in browser localStorage (one-time migration only).
 */
export function readLegacyBrowserTempReferencias(): unknown[] {
  if (typeof localStorage === 'undefined') return [];
  const collected: unknown[] = [];
  const seenIds = new Set<string>();

  for (const key of LEGACY_TEMP_REFS_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      for (const item of parsed) {
        if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
          const id = (item as { id: string }).id;
          if (!seenIds.has(id)) {
            seenIds.add(id);
            collected.push(item);
          }
        }
      }
    } catch {
      // Ignore malformed legacy storage
    }
  }
  return collected;
}

/**
 * Removes legacy browser localStorage keys after successful migration to Supabase.
 */
export function clearLegacyBrowserTempReferencias(): void {
  if (typeof localStorage === 'undefined') return;
  for (const key of LEGACY_TEMP_REFS_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }
}

export const VISITA_ITENS_TEMPLATE: ReadonlyArray<Omit<VisitaItem, 'id' | 'situacao' | 'obs'>> = [
  {
    setor: 'Recebimento',
    descricao: 'Conferência de temperatura, integridade das embalagens e validade no recebimento',
  },
  {
    setor: 'Armazenamento e Câmaras Frias',
    descricao: 'Organização PVPS (primeiro que vence, primeiro que sai), afastamento de pisos e paredes',
  },
  {
    setor: 'Armazenamento e Câmaras Frias',
    descricao: 'Registros diários de temperatura em planilhas atualizadas e termômetros calibrados',
  },
  {
    setor: 'Manipulação e Produção',
    descricao: 'Separação de fluxo entre área suja e área limpa evitando contaminação cruzada',
  },
  {
    setor: 'Higienização e Controle de Pragas',
    descricao: 'Limpeza de superfícies, equipamentos e utensílios conforme POPs vigentes',
  },
  {
    setor: 'Higienização e Controle de Pragas',
    descricao: 'Telas milimetradas íntegras, ralos sifonados e ausência de sinais de vetores/pragas',
  },
  {
    setor: 'Embalagem e Rotulagem',
    descricao: 'Identificação de lote, data de fabricação, validade e conservação nas embalagens',
  },
  {
    setor: 'Vestiários, Sanitários e Manipuladores',
    descricao: 'Uniformes limpos, toucas, higiene das mãos, ausência de adornos e ASOs em dia',
  },
];

/**
 * Parses decimal numbers accepting both Brazilian comma and dot (e.g. "-18,5" or "4.2").
 */
export function parseNumericValue(input: string): number | null {
  const cleaned = input.trim().replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function formatTemperatureBR(value: number): string {
  return `${value.toFixed(1).replace('.', ',')} °C`;
}

export function formatTempReference(
  operador: TempOperador,
  limiteRef: number | null | undefined
): string {
  if (typeof limiteRef !== 'number' || !Number.isFinite(limiteRef)) {
    return TEMP_A_CONFERIR_LABEL;
  }
  const symbol = operador === '<=' ? '≤' : '≥';
  return `${symbol} ${limiteRef.toFixed(1).replace('.', ',')} °C`;
}

/**
 * Evaluates conformity of a single measured temperature value against its local reference limit.
 * Returns `null` ("A conferir") unless limit, origin standard, AND `confirmada === true` are all set.
 */
export function evaluateTemperatureConformity(
  valorMedido: number,
  limiteRef: number | null | undefined,
  operador: TempOperador,
  normaOrigem: string | null | undefined,
  confirmada: boolean | null | undefined
): boolean | null {
  if (!isTempRefConfirmed(limiteRef, normaOrigem, confirmada)) {
    return null;
  }
  if (operador === '<=') {
    return valorMedido <= (limiteRef as number);
  }
  return valorMedido >= (limiteRef as number);
}

/**
 * Single source of truth for displaying temperature status on screen and in PDF:
 * Respects the conformity status recorded at the moment of the visit WITHOUT recalculating
 * already-saved visits against current limits or references.
 * Always returns `'a_conferir'` when explicitly unconfirmed (`confirmada === false`),
 * when no conformity boolean was recorded (`conforme === null`), or when marked "a conferir".
 */
export function getVisitaTempStatus(
  temp: Pick<
    VisitaTemp,
    'valorMedido' | 'operador' | 'limiteRef' | 'normaOrigem' | 'confirmada' | 'conforme'
  >
): TempConformityStatus {
  // Explicitly unconfirmed -> ALWAYS "A conferir"
  if (temp.confirmada === false) {
    return 'a_conferir';
  }
  if (temp.conforme === null || temp.conforme === undefined) {
    return 'a_conferir';
  }
  const normalizedNorma = (temp.normaOrigem ?? '').trim().toLowerCase();
  if (normalizedNorma.includes('a conferir')) {
    return 'a_conferir';
  }
  // Preserve the status recorded at the moment of the visit (never recalculate old visits)
  return temp.conforme ? 'conforme' : 'nao_conforme';
}

/**
 * Há referência para avaliar esta medição? (auditoria de UX, A8):
 * limite numérico, norma de origem ou referência confirmada. Sem
 * nenhum dos três, a medição não é "pendência" — é "sem referência
 * para avaliar" (nenhum limite usual existe no seed/referências para
 * pré-preencher; inventar norma está fora de questão).
 */
export function temReferenciaParaAvaliar(
  temp: Pick<VisitaTemp, 'limiteRef' | 'normaOrigem' | 'confirmada'>
): boolean {
  if (temp.limiteRef !== null && temp.limiteRef !== undefined) return true;
  if ((temp.normaOrigem ?? '').trim().length > 0) return true;
  return temp.confirmada === true;
}

export function formatTempStatusLabel(status: TempConformityStatus): string {
  if (status === 'conforme') return 'Conforme';
  if (status === 'nao_conforme') return 'Não conforme';
  return 'A conferir';
}

/**
 * Checks whether the same visit already contains a temperature measurement
 * with the same point/location (trimmed, case-insensitive) and same measured value.
 */
export function hasDuplicateTempMeasurement(
  temps: ReadonlyArray<Pick<VisitaTemp, 'local' | 'valorMedido'>>,
  local: string,
  valorMedido: number
): boolean {
  const normalizedLocal = local.trim().toLowerCase();
  if (!normalizedLocal || !Number.isFinite(valorMedido)) {
    return false;
  }
  return temps.some(
    (item) =>
      item.local.trim().toLowerCase() === normalizedLocal &&
      Math.abs(item.valorMedido - valorMedido) < 1e-6
  );
}

export interface VisitaNcReportEntry {
  origem: 'boas_praticas' | 'temperatura' | 'plano_acao';
  setor: string;
  item: string;
  observacao: string;
  planoAcao: string;
}

function formatNcActionPlanText(
  nc: Pick<
    VisitaNc,
    | 'acaoCorretiva'
    | 'prazo'
    | 'responsavel'
    | 'planoStatus'
    | 'evidenciaPlano'
    | 'evidenciaEm'
    | 'verificadoEm'
    | 'verificadoPor'
    | 'plano5w2h'
  >
): string {
  const parts: string[] = [];
  if (nc.acaoCorretiva?.trim()) {
    parts.push(nc.acaoCorretiva.trim());
  }
  if (nc.prazo) {
    parts.push(`Prazo: ${formatDateBR(nc.prazo)}`);
  }
  if (nc.responsavel?.trim()) {
    parts.push(`Resp.: ${nc.responsavel.trim()}`);
  }
  // Onda 3 — ciclo do plano no relatório: status/evidência/verificado
  // só quando registrados (legado sem ciclo não ganha texto inventado).
  if (nc.planoStatus) {
    parts.push(`Status do plano: ${PLANO_ACAO_STATUS_LABEL[nc.planoStatus]}`);
  }
  if (nc.evidenciaPlano?.trim()) {
    parts.push(
      `Evidência: ${nc.evidenciaPlano.trim()}` +
        (nc.evidenciaEm ? ` (${formatDateBR(nc.evidenciaEm)})` : '')
    );
  }
  if (nc.verificadoEm || nc.verificadoPor?.trim()) {
    parts.push(
      'Verificado' +
        (nc.verificadoEm ? ` em ${formatDateBR(nc.verificadoEm)}` : '') +
        (nc.verificadoPor?.trim() ? ` por ${nc.verificadoPor.trim()}` : '')
    );
  }
  // NC 5W2H: o plano estruturado sai no relatório (PDF) junto do
  // ciclo — pendência aparece como "a definir"/"a estimar", nunca
  // some nem vira valor inventado. NC legada sem plano não ganha texto.
  const linhas = linhas5w2h(nc.plano5w2h);
  if (linhas.length > 0) {
    parts.push(`Plano 5W2H:\n${linhas.join('\n')}`);
  }
  return parts.join('\n');
}

function normalizarDescricaoNc(descricao: string): string {
  return descricao.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Casa itens de checklist marcados NC com as NCs explícitas, um para
 * um: primeiro pelo vínculo `itemId` (onda §62), depois — legado, NC
 * sem `itemId` — pela descrição normalizada idêntica. Cada NC casa
 * com no máximo um item. Devolve itemId → NC casada.
 */
function casarItensNcComNcs(
  itens: ReadonlyArray<VisitaItem>,
  ncs: ReadonlyArray<VisitaNc>
): Map<string, VisitaNc> {
  const itensNc = itens.filter((item) => item.situacao === 'NC');
  const casadas = new Map<string, VisitaNc>();
  const usadas = new Set<string>();

  for (const item of itensNc) {
    const nc = ncs.find((n) => !usadas.has(n.id) && n.itemId === item.id);
    if (nc) {
      casadas.set(item.id, nc);
      usadas.add(nc.id);
    }
  }
  for (const item of itensNc) {
    if (casadas.has(item.id)) continue;
    const key = normalizarDescricaoNc(item.descricao);
    if (!key) continue;
    const nc = ncs.find(
      (n) =>
        !usadas.has(n.id) &&
        !n.itemId &&
        normalizarDescricaoNc(n.descricao) === key
    );
    if (nc) {
      casadas.set(item.id, nc);
      usadas.add(nc.id);
    }
  }
  return casadas;
}

/**
 * Onda §62 — unidade ÚNICA de contagem, "NC registrada" (mata o bug
 * 2×1×1 do §61g): cada NC explícita de `ncs` conta 1; item de
 * checklist marcado NC conta 1 SOMENTE se não houver NC vinculada a
 * ele (por `itemId` ou, legado, descrição normalizada idêntica).
 * Medição de temperatura fora do limite NÃO entra nesta conta — é
 * outra unidade, exibida à parte (ver `contarMedicoesForaDoLimite`).
 * Cabeçalho do modal, seção de NCs, cartão da visita e "Resumo
 * técnico" do PDF usam todos esta função.
 */
export function contarNcs(visita: Pick<Visita, 'itens' | 'ncs'>): number {
  const casadas = casarItensNcComNcs(visita.itens, visita.ncs);
  const itensNcSemVinculo = visita.itens.filter(
    (item) => item.situacao === 'NC' && !casadas.has(item.id)
  ).length;
  return visita.ncs.length + itensNcSemVinculo;
}

/** Medições de temperatura fora do limite confirmado (unidade à parte). */
export function contarMedicoesForaDoLimite(
  temps: ReadonlyArray<VisitaTemp>
): number {
  return temps.filter((temp) => getVisitaTempStatus(temp) === 'nao_conforme')
    .length;
}

/**
 * Onda §62 — NC digitada uma vez só: cada item marcado NC sem NC
 * vinculada ganha um rascunho de NC já preenchido (descrição e setor
 * do item, `itemId` vinculado, criticidade média, NC simples).
 * Idempotente: rodar de novo não duplica. Devolve a MESMA referência
 * quando nada muda (para não marcar o formulário como alterado só
 * por materializar rascunhos legados ao abrir para editar).
 */
export function sincronizarNcsDoChecklist(
  itens: ReadonlyArray<VisitaItem>,
  ncs: VisitaNc[],
  makeId: () => string,
  // NC 5W2H automática: contexto p/ gerar o plano do rascunho
  // (data da visita → `quando` sugerido; cliente → `onde`).
  contexto5w2h: Contexto5w2h = {}
): VisitaNc[] {
  const casadas = casarItensNcComNcs(itens, ncs);
  const rascunhos: VisitaNc[] = [];
  for (const item of itens) {
    if (item.situacao !== 'NC' || casadas.has(item.id)) continue;
    rascunhos.push(
      aplicar5w2hAutomatico(
        {
          id: makeId(),
          setor: item.setor,
          descricao: item.descricao,
          acaoCorretiva: '',
          prazo: null,
          responsavel: null,
          casoId: null,
          criticidade: 'media',
          causaRaiz: null,
          porques: [],
          evidenciaCausaRaiz: null,
          prazoVerificacao: null,
          origemAcao: null,
          causaRaizParcial: false,
          itemId: item.id,
          exigeRnc: false,
          planoStatus: 'aberta',
          evidenciaPlano: null,
          evidenciaAnexoId: null,
          evidenciaEm: null,
          verificadoEm: null,
          verificadoPor: null,
          verificacaoObs: null,
          historicoPlano: [],
          plano5w2h: null,
        },
        contexto5w2h
      )
    );
  }
  return rascunhos.length === 0 ? ncs : [...ncs, ...rascunhos];
}

/**
 * Rascunho de NC ainda intocado (sem ação/prazo/responsável/caso/
 * causa, NC simples, descrição/setor ainda os do item): ao desmarcar
 * o item do checklist, só ele pode sumir — NC já trabalhada fica.
 */
export function ncEhRascunhoIntocado(nc: VisitaNc, item: VisitaItem): boolean {
  // NC 5W2H automática: rascunho só com o plano gerado (ação/prazo
  // iguais aos espelhos, sem como/custo, origem automática) continua
  // intocado; qualquer edição manual (origem 'manual' ou campo
  // divergente) torna a NC trabalhada. Legado sem plano: regra antiga.
  const plano = normalizarPlano5w2h(nc.plano5w2h);
  const camposIntocados = plano
    ? plano.origem === 'automatico' &&
      !plano.como &&
      plano.quantoCusta === null &&
      nc.acaoCorretiva.trim() === (plano.oQue ?? '') &&
      (nc.prazo ?? null) === plano.quando &&
      (nc.responsavel?.trim() || null) === plano.quem
    : !nc.acaoCorretiva.trim() && !nc.prazo && !nc.responsavel?.trim();
  return (
    nc.itemId === item.id &&
    nc.descricao === item.descricao &&
    nc.setor === item.setor &&
    camposIntocados &&
    !nc.casoId &&
    !nc.causaRaiz?.trim() &&
    (nc.porques ?? []).length === 0 &&
    !nc.evidenciaCausaRaiz?.trim() &&
    !nc.prazoVerificacao &&
    !nc.origemAcao?.trim() &&
    nc.exigeRnc !== true &&
    // Onda 3: ciclo mexido (status além de aberta, evidência ou
    // verificação) = NC trabalhada, nunca some ao desmarcar o item.
    (!nc.planoStatus || nc.planoStatus === 'aberta') &&
    !nc.evidenciaPlano?.trim() &&
    !nc.evidenciaAnexoId &&
    !nc.verificadoEm &&
    (nc.historicoPlano ?? []).length === 0
  );
}

/** Remove o rascunho intocado do item (desmarcar NC no checklist). */
export function removerRascunhoIntocadoDoItem(
  ncs: VisitaNc[],
  item: VisitaItem
): VisitaNc[] {
  const restantes = ncs.filter((nc) => !ncEhRascunhoIntocado(nc, item));
  return restantes.length === ncs.length ? ncs : restantes;
}

/**
 * Onda §62 — checklist em lote: marca SOMENTE os itens não avaliados
 * (NE) como Conforme ou N.A.; itens já avaliados (C/NC/NA) não são
 * tocados. Devolve a mesma referência se não havia NE.
 */
export function marcarNaoAvaliadosComo(
  itens: VisitaItem[],
  destino: 'C' | 'NA'
): VisitaItem[] {
  if (!itens.some((item) => item.situacao === 'NE')) return itens;
  return itens.map((item) =>
    item.situacao === 'NE' ? { ...item, situacao: destino } : item
  );
}

/** Exceções destacadas do checklist: itens NC × itens não avaliados. */
export function contarExcecoesChecklist(
  itens: ReadonlyArray<VisitaItem>
): { excecoes: number; naoAvaliados: number } {
  return {
    excecoes: itens.filter((item) => item.situacao === 'NC').length,
    naoAvaliados: itens.filter((item) => item.situacao === 'NE').length,
  };
}

/**
 * Builds the unified list of non-conformities for Section 3 of the PDF
 * ("Não conformidades e plano de ação"), combining:
 * 1. BPF items marked "Não conforme" (`situacao === 'NC'`)
 * 2. Temperature measurements recorded outside a confirmed limit (`nao_conforme`)
 * 3. Explicit non-conformities registered in `visita.ncs`
 * Onda §62: itens NC fundem com a NC explícita primeiro pelo vínculo
 * `itemId`, depois (legado) pela descrição normalizada idêntica — a
 * mesma regra de `contarNcs`, então a lista (sem as temperaturas, que
 * são outra unidade) tem exatamente `contarNcs` entradas. O contador
 * do "Resumo técnico" usa `contarNcs`, não o tamanho desta lista.
 */
export function buildVisitaNcReportEntries(
  visita: Pick<Visita, 'itens' | 'temps' | 'ncs'>
): VisitaNcReportEntry[] {
  const entries: VisitaNcReportEntry[] = [];
  const casadas = casarItensNcComNcs(visita.itens, visita.ncs);
  const usedNcIds = new Set([...casadas.values()].map((nc) => nc.id));

  for (const item of visita.itens) {
    if (item.situacao !== 'NC') continue;
    const matchedNc = casadas.get(item.id);
    entries.push({
      origem: 'boas_praticas',
      setor: item.setor || 'Boas Práticas',
      item: item.descricao,
      observacao: item.obs?.trim() || '—',
      planoAcao: matchedNc ? formatNcActionPlanText(matchedNc) : '',
    });
  }

  for (const temp of visita.temps) {
    if (getVisitaTempStatus(temp) !== 'nao_conforme') continue;
    const refText = formatTempReference(temp.operador, temp.limiteRef);
    const obsParts = [temp.normaOrigem?.trim(), temp.obs?.trim()].filter(Boolean);
    entries.push({
      origem: 'temperatura',
      setor: 'Controle de Temperatura',
      item: `${temp.local} — medido ${formatTemperatureBR(temp.valorMedido)} (limite ${refText})`,
      observacao: obsParts.join(' · ') || 'Medição fora do limite confirmado',
      planoAcao: '',
    });
  }

  for (const nc of visita.ncs) {
    if (usedNcIds.has(nc.id)) continue;
    entries.push({
      origem: 'plano_acao',
      setor: nc.setor || 'Geral',
      item: nc.descricao,
      observacao: '—',
      planoAcao: formatNcActionPlanText(nc),
    });
  }

  return entries;
}

/**
 * Builds the date/type/(status) row for the client-facing PDF header table.
 * Never exposes "Rascunho" in the PDF; displays status ONLY when status === 'Concluída'.
 */
export function buildVisitaPdfHeaderDateRow(
  visita: Pick<Visita, 'data' | 'tipo' | 'status'>
): [string, string] {
  const dateText = formatDateBR(visita.data);
  if (visita.status === 'Concluída') {
    return ['Data / Tipo / Status', `${dateText}  ·  ${visita.tipo}  ·  ${visita.status}`];
  }
  return ['Data / Tipo', `${dateText}  ·  ${visita.tipo}`];
}

/**
 * Computes visit non-conformity count (`nc`) and conformity percentage (`pct`, 0..100).
 */
export function calculateVisitaMetrics(
  itens: VisitaItem[],
  ncs: VisitaNc[]
): { nc: number; pct: number; conformes: number; aplicaveis: number } {
  let conformes = 0;
  let naoConformesItens = 0;

  for (const item of itens) {
    if (item.situacao === 'C') conformes += 1;
    else if (item.situacao === 'NC') naoConformesItens += 1;
  }

  const aplicaveis = conformes + naoConformesItens;
  const pct = aplicaveis > 0 ? Math.round((conformes / aplicaveis) * 1000) / 10 : 0;
  // Onda §62: unidade única "NC registrada" — sem o antigo Math.max,
  // que escondia NCs quando item reprovado e NC digitada divergiam.
  const nc = contarNcs({ itens, ncs });

  return { nc, pct, conformes, aplicaveis };
}

/**
 * Generic missing-table detector for Supabase/Postgres (42P01, PGRST205, or exact relation message
 * when no other explicit error code is present). Never triggers on RLS (42501), auth (PGRST301),
 * FK (23503), or generic network errors.
 */
export function isMissingTableErrorFor(
  tableName: string,
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? '').trim().toUpperCase();
  if (code === '42P01' || code === 'PGRST205') {
    return true;
  }
  if (code) {
    return false;
  }
  const msg = (error.message ?? '').toLowerCase();
  const t = tableName.toLowerCase();
  return (
    msg.includes(`relation "public.${t}" does not exist`) ||
    msg.includes(`relation "${t}" does not exist`) ||
    msg.includes(`could not find the table 'public.${t}'`)
  );
}

export function isMissingVisitasTableError(
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  return isMissingTableErrorFor('visitas', error);
}

export function isMissingReferenciasTableError(
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  return isMissingTableErrorFor('referencias_temperatura', error);
}

/**
 * Pure resolution helper for loading `referencias_temperatura`:
 * When the table is missing, returns `referenciasTableMissing: true` with safe unconfirmed
 * fallback locations so the UI stays functional without throwing.
 */
export function resolveReferenciasLoadResult(
  rows: TempReferenciaLocal[] | null,
  error: { code?: string | null; message?: string | null } | null | undefined
): {
  referencias: TempReferenciaLocal[];
  referenciasTableMissing: boolean;
} {
  if (error) {
    if (isMissingReferenciasTableError(error)) {
      return {
        referencias: TEMP_REFERENCIAS_PADRAO.map((item) => ({ ...item })),
        referenciasTableMissing: true,
      };
    }
    throw new Error(
      `Erro ao carregar referências de temperatura: ${error.message || 'falha inesperada'}`
    );
  }
  return {
    referencias: rows ?? [],
    referenciasTableMissing: false,
  };
}
