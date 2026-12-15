import {
  ESTAB_SITUACOES,
  ARREDONDAMENTOS_PRODUTO,
  FONTES_NUTRICIONAIS,
  INSUMO_CATEGORIAS,
  INSUMO_UNIDADES,
  PRODUTO_STATUSES,
  PRODUTO_PADRAO_CATEGORIAS,
  PRODUTO_PADRAO_FONTES_TIPO,
  SUBTIPOS_LINGUICA,
  TIPOS_ESPECIAIS_LINGUICA,
  TIPOS_PRODUTO,
  VISITA_STATUSES,
  PLANO_ACAO_STATUS,
  type Agenda,
  type AgendaRow,
  type AssistenteAcao,
  type AssistenteAcaoRow,
  type AssistenteAcaoTipo,
  type AssistenteRecebido,
  type AssistenteRecebidoRow,
  type AssistenteRecebidoStatus,
  type Alergenico,
  type Anexo,
  type AnexoRow,
  type BackupPayload,
  type ChecklistItem,
  type ChecklistRow,
  type ChecklistSetor,
  type ChecklistSetorRow,
  type ChecklistStatus,
  ART_MOTIVOS_BAIXA,
  ART_STATUSES,
  ART_TAXA_STATUSES,
  ART_TIPOS,
  type Art,
  type ArtMotivoBaixa,
  type ArtRow,
  type ArtStatus,
  type ArtTaxaStatus,
  type ArtTipo,
  type ArredondamentoProduto,
  type Caso,
  type CasoRow,
  type CasoStatus,
  type Criticidade,
  CRITICIDADES,
  type Doc,
  type DocRow,
  type DocStatus,
  type Estab,
  type EstabCnpjConflict,
  type EstabRow,
  type EstabSituacao,
  type Exigencia,
  type ExigenciaOrigem,
  type ExigenciaRow,
  type Financeiro,
  type FinanceiroRow,
  type FinanceiroTipo,
  type FonteLeitura,
  type FonteNutricional,
  type Insumo,
  type InsumoCategoria,
  type InsumoInput,
  type InsumoRow,
  type InsumoUnidade,
  type Modelo,
  type ModeloRow,
  type MonitorNorma,
  type Auditoria,
  type AuditoriaRow,
  type AuditoriaStatus,
  type AuditoriaTipo,
  type OperacaoRegistro,
  type OperacaoRegistroRow,
  type OperacaoTipo,
  type MonitorNormaRow,
  type MonitorStatus,
  type NutricaoPor100g,
  type OrigemTem,
  type Pac,
  type PacRow,
  type PacStatus,
  type Perigo,
  type PerigoArea,
  PERIGO_AREAS,
  type PerigoCategoria,
  PERIGO_CATEGORIAS,
  type PerigoFonteOficial,
  type PerigoLimite,
  type PerigoReferenciaCientifica,
  type PerigoRow,
  type PortfolioItem,
  type PortfolioItemRow,
  type Preco,
  type PrecoRow,
  type PrecoTipo,
  type Produto,
  type ProdutoInput,
  type ProdutoInsumo,
  type ProdutoInsumoInput,
  type ProdutoInsumoRow,
  type ProdutoPadrao,
  type ProdutoPadraoCategoria,
  type ProdutoPadraoFonteTipo,
  type ProdutoPadraoRow,
  type ProdutoPadraoSubtipo,
  type ProdutoRow,
  type ProdutoStatus,
  type SubtipoLinguica,
  type TipoDesvio,
  TIPOS_DESVIO,
  type TipoEspecialLinguica,
  type TipoProduto,
  type ReferenciaTemperaturaRow,
  type Resposta,
  type RespostaRow,
  type RevisaoClassificacao,
  type RevisaoClassificacaoRow,
  type Rotina,
  type RotinaRow,
  type Rotulo,
  type RotuloRow,
  type RotuloStatus,
  ROTULO_STATUSES,
  type TempOperador,
  type TempReferenciaLocal,
  type Tempo,
  type TempoRow,
  type Treinamento,
  type TreinamentoLicao,
  type TreinamentoProgresso,
  type StatusFonte,
  type Verificacao,
  type VerificacaoEficacia,
  type VerificacaoEficaciaResultado,
  type VerificacaoEficaciaRow,
  type VerificacaoResultado,
  type VerificacaoRow,
  type Versao,
  type VersaoRow,
  type Visita,
  type VisitaItem,
  type VisitaNc,
  type VisitaRow,
  type VisitaStatus,
  type VisitaTemp,
} from '../types/domain';
import { onlyDigits } from '../utils/cnpj';
import { parseDateBRToISO } from '../utils/date';
import { pluralizar } from '../utils/pluralizar';
import { isValidExigenciaStatus, isValidRespostaStatus } from '../utils/exigencias';
import { evaluateTemperatureConformity } from '../utils/visitaRules';
import {
  normalizarAssinaturaVisita,
  normalizarPlano5w2h,
} from './nc5w2hAssinaturaLogic';

const VALID_SITUACOES = new Set<string>(ESTAB_SITUACOES);
const VALID_CHECKLIST_STATUS = new Set<string>(['tem', 'falta', 'n.a.', 'a_conferir']);
// Classificação de conteúdo do checklist (migração 011 — CONTRATO §3
// regra 1; PLANO-ONDA3 §4; DECISOES-ONDA2 §29, Q7/Q8).
const VALID_ORIGEM_TEM = new Set<string>(['automatico', 'confirmado_rt']);
const VALID_FONTE_LEITURA = new Set<string>(['local', 'gemini']);
const VALID_REVISAO_STATUS = new Set<string>(['pendente', 'aceito', 'rejeitado']);
const VALID_CHECKLIST_SETOR_STATUS = new Set<string>(['a_conferir', 'confirmado']);

function normalizeOrigemTem(val: unknown): OrigemTem | null {
  if (typeof val === 'string' && VALID_ORIGEM_TEM.has(val.trim())) {
    return val.trim() as OrigemTem;
  }
  return null;
}

function normalizeFonteLeitura(val: unknown): FonteLeitura {
  if (typeof val === 'string' && VALID_FONTE_LEITURA.has(val.trim())) {
    return val.trim() as FonteLeitura;
  }
  return 'local';
}
const VALID_VISITA_STATUS = new Set<string>(VISITA_STATUSES);
const VALID_EXIGENCIAS_ORIGENS = new Set<string>([
  'SIM',
  'SUSAF',
  'Vigilância Sanitária',
  'MAPA',
  'Outro',
]);

function asNullableString(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const str = String(val).trim();
  return str.length > 0 ? str : null;
}

function asIsoTimestamp(val: unknown, fallback: string): string {
  if (typeof val === 'string' && val.trim()) {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return fallback;
}

function normalizeSituacao(val: unknown): EstabSituacao {
  if (typeof val === 'string' && VALID_SITUACOES.has(val.trim())) {
    return val.trim() as EstabSituacao;
  }
  return 'Em diagnóstico';
}

function normalizeVisitaStatus(val: unknown): VisitaStatus {
  if (typeof val === 'string' && VALID_VISITA_STATUS.has(val.trim())) {
    return val.trim() as VisitaStatus;
  }
  return 'Rascunho';
}

function normalizeDateOnly(val: unknown): string | null {
  if (typeof val !== 'string' || !val.trim()) return null;
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) return trimmed.slice(0, 10);
  const parsed = parseDateBRToISO(trimmed);
  return parsed.iso;
}

// ============================================================================
// EXPLICIT MAPPERS: Supabase SQL (snake_case) <-> App / Contract / v17 (camelCase)
// ============================================================================

export function mapEstabRowToApp(row: EstabRow): Estab {
  return {
    id: row.id,
    nome: row.nome,
    razao: row.razao ?? null,
    cnpj: row.cnpj ?? null,
    segmento: row.segmento ?? null,
    cidade: row.cidade ?? null,
    endereco: row.endereco ?? null,
    responsavel: row.responsavel ?? null,
    contato: row.contato ?? null,
    situacao: normalizeSituacao(row.situacao),
    arquivado: Boolean(row.arquivado),
    arquivadoEm: row.arquivado ? (row.arquivado_em ?? null) : null,
    obs: row.obs ?? null,
    // §76 (A7): colunas da migração 039; linha antiga lê null.
    alvaraNumero: row.alvara_numero ?? null,
    alvaraValidade: normalizeDateOnly(row.alvara_validade),
    inspecaoTipo: row.inspecao_tipo ?? null,
    inspecaoNumero: row.inspecao_numero ?? null,
    cnaePrincipal: row.cnae_principal ?? null,
    responsavelLegal: row.responsavel_legal ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapEstabAppToRow(estab: Estab): EstabRow {
  return {
    id: estab.id,
    nome: estab.nome.trim(),
    razao: asNullableString(estab.razao),
    cnpj: asNullableString(estab.cnpj),
    segmento: asNullableString(estab.segmento),
    cidade: asNullableString(estab.cidade),
    endereco: asNullableString(estab.endereco),
    responsavel: asNullableString(estab.responsavel),
    contato: asNullableString(estab.contato),
    situacao: normalizeSituacao(estab.situacao),
    arquivado: Boolean(estab.arquivado),
    arquivado_em: estab.arquivado ? (estab.arquivadoEm ?? new Date().toISOString()) : null,
    obs: asNullableString(estab.obs),
    alvara_numero: asNullableString(estab.alvaraNumero),
    alvara_validade: estab.alvaraValidade ?? null,
    inspecao_tipo: asNullableString(estab.inspecaoTipo),
    inspecao_numero: asNullableString(estab.inspecaoNumero),
    cnae_principal: asNullableString(estab.cnaePrincipal),
    responsavel_legal: asNullableString(estab.responsavelLegal),
    criado_em: estab.criadoEm,
    atualizado_em: estab.atualizadoEm,
  };
}

export function mapAnexoRowToApp(row: AnexoRow): Anexo {
  return {
    id: row.id,
    estabId: row.estab_id,
    visitaId: row.visita_id ?? null,
    pasta: row.pasta,
    nome: row.nome,
    tipo: row.tipo ?? null,
    tamanho: Number(row.tamanho ?? 0),
    assetId: row.asset_id,
    url: row.url ?? null,
    validade: normalizeDateOnly(row.validade),
    obs: row.obs ?? null,
    enviadoEm: row.enviado_em,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapAnexoAppToRow(anexo: Anexo): AnexoRow {
  return {
    id: anexo.id,
    estab_id: anexo.estabId,
    visita_id: asNullableString(anexo.visitaId),
    pasta: anexo.pasta,
    nome: anexo.nome.trim(),
    tipo: asNullableString(anexo.tipo),
    tamanho: Math.max(0, Math.round(Number(anexo.tamanho ?? 0))),
    asset_id: anexo.assetId,
    url: asNullableString(anexo.url),
    validade: normalizeDateOnly(anexo.validade),
    obs: asNullableString(anexo.obs),
    enviado_em: anexo.enviadoEm,
    criado_em: anexo.criadoEm,
    atualizado_em: anexo.atualizadoEm,
  };
}

export function mapChecklistRowToApp(row: ChecklistRow): ChecklistItem {
  return {
    id: row.id,
    estabId: row.estab_id,
    key: row.key,
    status: VALID_CHECKLIST_STATUS.has(row.status)
      ? (row.status as ChecklistStatus)
      : 'a_conferir',
    anexoId: row.anexo_id ?? null,
    validade: normalizeDateOnly(row.validade),
    // Auditoria do "tem" (migração 011 — CONTRATO §3 regra 1): null
    // quando a coluna ainda não existe no banco (migração não aplicada)
    // ou o item não está 'tem'.
    origemTem: normalizeOrigemTem(
      (row as { origem_tem?: unknown }).origem_tem
    ),
    temEm: asNullableString((row as { tem_em?: unknown }).tem_em),
    temArquivoId: asNullableString(
      (row as { tem_arquivo_id?: unknown }).tem_arquivo_id
    ),
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapChecklistAppToRow(item: ChecklistItem): ChecklistRow {
  return {
    id: item.id,
    estab_id: item.estabId,
    key: item.key,
    status: VALID_CHECKLIST_STATUS.has(item.status) ? item.status : 'a_conferir',
    anexo_id: asNullableString(item.anexoId),
    validade: normalizeDateOnly(item.validade),
    origem_tem: normalizeOrigemTem(item.origemTem),
    tem_em: asNullableString(item.temEm),
    tem_arquivo_id: asNullableString(item.temArquivoId),
    criado_em: item.criadoEm,
    atualizado_em: item.atualizadoEm,
  };
}

// ============================================================================
// CLASSIFICAÇÃO DE CONTEÚDO DO CHECKLIST (migração 011)
// Fila de "a revisar" (`revisao_classificacao`) + extras por ramo
// (`checklist_setor`) — CONTRATO §3 regra 1; PLANO-ONDA3 §4;
// DECISOES-ONDA2 §29 (Q7: limiar ≥ 0,90; Q8: ASO nunca automática).
// ============================================================================

export function mapRevisaoClassificacaoRowToApp(
  row: RevisaoClassificacaoRow
): RevisaoClassificacao {
  return {
    id: row.id,
    estabId: row.estab_id,
    anexoId: row.anexo_id ?? null,
    classificacaoSugerida: row.classificacao_sugerida ?? null,
    confianca: normalizeNullableNumeric(row.confianca),
    trechoLido: row.trecho_lido ?? null,
    motivo: row.motivo,
    fonteLeitura: normalizeFonteLeitura(row.fonte_leitura),
    status: VALID_REVISAO_STATUS.has(row.status)
      ? (row.status as RevisaoClassificacao['status'])
      : 'pendente',
    decididoPor: row.decidido_por ?? null,
    decididoEm: row.decidido_em ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapRevisaoClassificacaoAppToRow(
  item: RevisaoClassificacao
): RevisaoClassificacaoRow {
  return {
    id: item.id,
    estab_id: item.estabId,
    anexo_id: asNullableString(item.anexoId),
    classificacao_sugerida: asNullableString(item.classificacaoSugerida),
    confianca: item.confianca,
    trecho_lido: asNullableString(item.trechoLido),
    motivo: item.motivo,
    fonte_leitura: normalizeFonteLeitura(item.fonteLeitura),
    status: VALID_REVISAO_STATUS.has(item.status) ? item.status : 'pendente',
    decidido_por: asNullableString(item.decididoPor),
    decidido_em: asNullableString(item.decididoEm),
    criado_em: item.criadoEm,
    atualizado_em: item.atualizadoEm,
  };
}

export function mapChecklistSetorRowToApp(row: ChecklistSetorRow): ChecklistSetor {
  return {
    id: row.id,
    segmento: row.segmento,
    checklistKey: row.checklist_key,
    normaSlug: row.norma_slug ?? null,
    status: VALID_CHECKLIST_SETOR_STATUS.has(row.status)
      ? (row.status as ChecklistSetor['status'])
      : 'a_conferir',
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapChecklistSetorAppToRow(item: ChecklistSetor): ChecklistSetorRow {
  return {
    id: item.id,
    segmento: item.segmento,
    checklist_key: item.checklistKey,
    norma_slug: asNullableString(item.normaSlug),
    status: VALID_CHECKLIST_SETOR_STATUS.has(item.status)
      ? item.status
      : 'a_conferir',
    criado_em: item.criadoEm,
    atualizado_em: item.atualizadoEm,
  };
}

export function mapVisitaRowToApp(row: VisitaRow): Visita {
  return {
    id: row.id,
    estabId: row.estab_id,
    data: normalizeDateOnly(row.data) ?? new Date().toISOString().slice(0, 10),
    tipo: row.tipo || 'Rotina',
    status: normalizeVisitaStatus(row.status),
    itens: Array.isArray(row.itens) ? row.itens : [],
    nc: Number(row.nc ?? 0),
    ncs: Array.isArray(row.ncs) ? row.ncs.map((nc) => normalizarNc(nc)) : [],
    temps: Array.isArray(row.temps) ? row.temps : [],
    setores: Array.isArray(row.setores) ? row.setores : [],
    obs: row.obs ?? null,
    pct: Number(row.pct ?? 0),
    // Assinatura/recusa (migração 059): linha antiga sem a coluna →
    // null (não registrado), nunca presumir assinatura.
    assinatura: normalizarAssinaturaVisita(row.assinatura),
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapVisitaAppToRow(visita: Visita): VisitaRow {
  const assinatura = normalizarAssinaturaVisita(visita.assinatura);
  return {
    id: visita.id,
    estab_id: visita.estabId,
    data: normalizeDateOnly(visita.data) ?? new Date().toISOString().slice(0, 10),
    tipo: visita.tipo.trim() || 'Rotina',
    status: normalizeVisitaStatus(visita.status),
    itens: Array.isArray(visita.itens) ? visita.itens : [],
    nc: Math.max(0, Math.round(Number(visita.nc ?? 0))),
    ncs: Array.isArray(visita.ncs)
      ? visita.ncs.map((nc) => normalizarNc(nc))
      : [],
    temps: Array.isArray(visita.temps) ? visita.temps : [],
    setores: Array.isArray(visita.setores) ? visita.setores : [],
    obs: asNullableString(visita.obs),
    pct: Math.min(100, Math.max(0, Number(visita.pct ?? 0))),
    // Só inclui a chave quando há registro: sem assinatura, o
    // insert/update continua válido antes da migração 059; com
    // registro e sem a coluna, o repository falha com erro claro
    // (nunca descarta ciência/recusa em silêncio).
    ...(assinatura ? { assinatura } : {}),
    criado_em: visita.criadoEm,
    atualizado_em: visita.atualizadoEm,
  };
}

function normalizeNullableNumeric(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function mapReferenciaTemperaturaRowToApp(
  row: ReferenciaTemperaturaRow
): TempReferenciaLocal {
  const operador: TempOperador = row.operador === '>=' ? '>=' : '<=';
  return {
    id: row.id,
    local: row.local,
    operador,
    limiteRef: normalizeNullableNumeric(row.limite_ref),
    normaOrigem: asNullableString(row.norma_origem),
    confirmada: Boolean(row.confirmada),
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapReferenciaTemperaturaAppToRow(
  ref: TempReferenciaLocal
): ReferenciaTemperaturaRow {
  const now = new Date().toISOString();
  const operador: TempOperador = ref.operador === '>=' ? '>=' : '<=';
  const limiteRef = normalizeNullableNumeric(ref.limiteRef);
  const normaOrigem = asNullableString(ref.normaOrigem);
  const canConfirm =
    Boolean(ref.confirmada) &&
    limiteRef !== null &&
    Boolean(normaOrigem) &&
    !normaOrigem!.toLowerCase().includes('a conferir');

  return {
    id: ref.id,
    local: ref.local.trim(),
    operador,
    limite_ref: limiteRef,
    norma_origem: normaOrigem,
    confirmada: canConfirm,
    criado_em: ref.criadoEm ?? now,
    atualizado_em: ref.atualizadoEm ?? now,
  };
}

// ============================================================================
// EXIGÊNCIAS / RESPOSTAS (módulo SIM — Onda 2)
// ============================================================================

function normalizeOrigem(val: unknown): ExigenciaOrigem {
  if (typeof val === 'string' && VALID_EXIGENCIAS_ORIGENS.has(val.trim())) {
    return val.trim() as ExigenciaOrigem;
  }
  return 'SIM';
}

export function mapExigenciaRowToApp(row: ExigenciaRow): Exigencia {
  return {
    id: row.id,
    estabId: row.estab_id,
    origem: normalizeOrigem(row.origem),
    numero: row.numero ?? null,
    titulo: row.titulo ?? null,
    arquivoNome: row.arquivo_nome ?? null,
    arquivoAssetId: row.arquivo_asset_id ?? null,
    arquivoUrl: row.arquivo_url ?? null,
    textoExtraido: row.texto_extraido ?? null,
    classificacao: row.classificacao ?? null,
    prazo: normalizeDateOnly(row.prazo),
    dataRecebimento: normalizeDateOnly(row.data_recebimento),
    status: isValidExigenciaStatus(row.status) ? row.status : 'recebida',
    obs: row.obs ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapExigenciaAppToRow(exigencia: Exigencia): ExigenciaRow {
  return {
    id: exigencia.id,
    estab_id: exigencia.estabId,
    origem: normalizeOrigem(exigencia.origem),
    numero: asNullableString(exigencia.numero),
    titulo: asNullableString(exigencia.titulo),
    arquivo_nome: asNullableString(exigencia.arquivoNome),
    arquivo_asset_id: asNullableString(exigencia.arquivoAssetId),
    arquivo_url: asNullableString(exigencia.arquivoUrl),
    texto_extraido: asNullableString(exigencia.textoExtraido),
    classificacao: asNullableString(exigencia.classificacao),
    prazo: normalizeDateOnly(exigencia.prazo),
    data_recebimento: normalizeDateOnly(exigencia.dataRecebimento),
    status: isValidExigenciaStatus(exigencia.status) ? exigencia.status : 'recebida',
    obs: asNullableString(exigencia.obs),
    criado_em: exigencia.criadoEm,
    atualizado_em: exigencia.atualizadoEm,
  };
}

export function mapRespostaRowToApp(row: RespostaRow): Resposta {
  return {
    id: row.id,
    exigenciaId: row.exigencia_id,
    minuta: row.minuta,
    normasCitadas: row.normas_citadas ?? null,
    planoAcao: row.plano_acao ?? null,
    status: isValidRespostaStatus(row.status) ? row.status : 'rascunho',
    geradaPor: row.gerada_por ?? 'gemini',
    aprovadoPor: row.aprovado_por ?? null,
    aprovadoEm: row.aprovado_em ?? null,
    enviadoEm: row.enviado_em ?? null,
    obs: row.obs ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapRespostaAppToRow(resposta: Resposta): RespostaRow {
  return {
    id: resposta.id,
    exigencia_id: resposta.exigenciaId,
    minuta: resposta.minuta,
    normas_citadas: asNullableString(resposta.normasCitadas),
    plano_acao: asNullableString(resposta.planoAcao),
    status: isValidRespostaStatus(resposta.status) ? resposta.status : 'rascunho',
    gerada_por: resposta.geradaPor || 'gemini',
    aprovado_por: asNullableString(resposta.aprovadoPor),
    aprovado_em: resposta.aprovadoEm ?? null,
    enviado_em: resposta.enviadoEm ?? null,
    obs: asNullableString(resposta.obs),
    criado_em: resposta.criadoEm,
    atualizado_em: resposta.atualizadoEm,
  };
}

// ============================================================================
// FINANCEIRO / AGENDA / ROTINA / TEMPO (Onda 2A — CONTRATO §7)
// ============================================================================

const VALID_FINANCEIRO_TIPOS = new Set<string>(['receber', 'pagar']);

function asNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeFinanceiroTipo(val: unknown): FinanceiroTipo {
  if (typeof val === 'string' && VALID_FINANCEIRO_TIPOS.has(val.trim())) {
    return val.trim() as FinanceiroTipo;
  }
  return 'receber';
}

/**
 * Normaliza um horário HH:MM: trim, null quando vazio.
 * Aceita hora com 1 dígito ("9:30" -> "09:30"); qualquer outro formato vira null.
 */
function normalizeHora(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const hora = Number(match[1]);
  const minuto = Number(match[2]);
  if (hora < 0 || hora > 23 || minuto < 0 || minuto > 59) return null;
  return `${String(hora).padStart(2, '0')}:${match[2]}`;
}

export function mapFinanceiroRowToApp(row: FinanceiroRow): Financeiro {
  return {
    id: row.id,
    estabId: row.estab_id,
    tipo: normalizeFinanceiroTipo(row.tipo),
    descricao: row.descricao,
    valor: asNumber(row.valor),
    vencimento: normalizeDateOnly(row.vencimento),
    pago: Boolean(row.pago),
    pagoEm: normalizeDateOnly(row.pago_em),
    numero: row.numero ?? null,
    formaPagamento: row.forma_pagamento ?? null,
    cpfCnpjPagador: row.cpf_cnpj_pagador ?? null,
    origemContratoId: row.contrato_id ?? null,
    competencia: row.competencia ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapFinanceiroAppToRow(financeiro: Financeiro): FinanceiroRow {
  return {
    id: financeiro.id,
    estab_id: financeiro.estabId,
    tipo: normalizeFinanceiroTipo(financeiro.tipo),
    descricao: financeiro.descricao.trim(),
    valor: asNumber(financeiro.valor),
    vencimento: normalizeDateOnly(financeiro.vencimento),
    pago: Boolean(financeiro.pago),
    pago_em: normalizeDateOnly(financeiro.pagoEm),
    numero: asNullableString(financeiro.numero),
    forma_pagamento: asNullableString(financeiro.formaPagamento),
    cpf_cnpj_pagador: asNullableString(financeiro.cpfCnpjPagador),
    // §78: só envia as colunas da migração 040 quando há chave de
    // recorrente — lançamento manual não quebra em banco pré-040.
    ...(financeiro.origemContratoId
      ? { contrato_id: financeiro.origemContratoId }
      : {}),
    ...(financeiro.competencia ? { competencia: financeiro.competencia } : {}),
    criado_em: financeiro.criadoEm,
    atualizado_em: financeiro.atualizadoEm,
  };
}

export function mapAgendaRowToApp(row: AgendaRow): Agenda {
  return {
    id: row.id,
    titulo: row.titulo,
    dia: normalizeDateOnly(row.dia) ?? new Date().toISOString().slice(0, 10),
    inicio: normalizeHora(row.inicio),
    fim: normalizeHora(row.fim),
    area: row.area ?? null,
    obs: row.obs ?? null,
    feito: Boolean(row.feito),
    rotinaId: row.rotina_id ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapAgendaAppToRow(agenda: Agenda): AgendaRow {
  return {
    id: agenda.id,
    titulo: agenda.titulo.trim(),
    dia: normalizeDateOnly(agenda.dia) ?? new Date().toISOString().slice(0, 10),
    inicio: normalizeHora(agenda.inicio),
    fim: normalizeHora(agenda.fim),
    area: asNullableString(agenda.area),
    obs: asNullableString(agenda.obs),
    feito: Boolean(agenda.feito),
    rotina_id: asNullableString(agenda.rotinaId),
    criado_em: agenda.criadoEm,
    atualizado_em: agenda.atualizadoEm,
  };
}

export function mapRotinaRowToApp(row: RotinaRow): Rotina {
  return {
    id: row.id,
    titulo: row.titulo,
    inicio: normalizeHora(row.inicio),
    area: row.area ?? null,
    obs: row.obs ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapRotinaAppToRow(rotina: Rotina): RotinaRow {
  return {
    id: rotina.id,
    titulo: rotina.titulo.trim(),
    inicio: normalizeHora(rotina.inicio),
    area: asNullableString(rotina.area),
    obs: asNullableString(rotina.obs),
    criado_em: rotina.criadoEm,
    atualizado_em: rotina.atualizadoEm,
  };
}

export function mapTempoRowToApp(row: TempoRow): Tempo {
  return {
    id: row.id,
    estabId: row.estab_id,
    data: normalizeDateOnly(row.data) ?? new Date().toISOString().slice(0, 10),
    atividade: row.atividade,
    horas: asNumber(row.horas),
    km: asNumber(row.km),
    valor: asNumber(row.valor),
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapTempoAppToRow(tempo: Tempo): TempoRow {
  return {
    id: tempo.id,
    estab_id: tempo.estabId,
    data: normalizeDateOnly(tempo.data) ?? new Date().toISOString().slice(0, 10),
    atividade: tempo.atividade.trim(),
    horas: asNumber(tempo.horas),
    km: asNumber(tempo.km),
    valor: asNumber(tempo.valor),
    criado_em: tempo.criadoEm,
    atualizado_em: tempo.atualizadoEm,
  };
}

// ============================================================================
// MODELOS / DOCS / VERSÕES / CASOS / ARTS / PACS (Onda 2B — CONTRATO §7)
// Casos técnicos NUNCA registram nome de cliente (CONTRATO §3 regra 6):
// não há estabId em Caso nem em CasoRow.
// ============================================================================

const VALID_DOC_STATUSES = new Set<string>(['rascunho', 'final']);
const VALID_CASO_STATUSES = new Set<string>(['aberto', 'em_andamento', 'resolvido']);
const VALID_ART_STATUSES = new Set<string>(ART_STATUSES);
const VALID_ART_TIPOS = new Set<string>(ART_TIPOS);
const VALID_ART_TAXA_STATUSES = new Set<string>(ART_TAXA_STATUSES);
const VALID_ART_MOTIVOS_BAIXA = new Set<string>(ART_MOTIVOS_BAIXA);
const VALID_PAC_STATUSES = new Set<string>(['vigente', 'em_revisao', 'desatualizado']);

function normalizeDocStatus(val: unknown): DocStatus {
  if (typeof val === 'string' && VALID_DOC_STATUSES.has(val.trim())) {
    return val.trim() as DocStatus;
  }
  return 'rascunho';
}

function normalizeCasoStatus(val: unknown): CasoStatus {
  if (typeof val === 'string' && VALID_CASO_STATUSES.has(val.trim())) {
    return val.trim() as CasoStatus;
  }
  return 'aberto';
}

function normalizeArtStatus(val: unknown): ArtStatus {
  if (typeof val === 'string' && VALID_ART_STATUSES.has(val.trim())) {
    return val.trim() as ArtStatus;
  }
  return 'rascunho';
}

function normalizeArtTipo(val: unknown): ArtTipo {
  if (typeof val === 'string' && VALID_ART_TIPOS.has(val.trim())) {
    return val.trim() as ArtTipo;
  }
  return 'estabelecimento';
}

function normalizeArtTaxaStatus(val: unknown): ArtTaxaStatus | null {
  if (typeof val === 'string' && VALID_ART_TAXA_STATUSES.has(val.trim())) {
    return val.trim() as ArtTaxaStatus;
  }
  return null;
}

function normalizeArtMotivoBaixa(val: unknown): ArtMotivoBaixa | null {
  if (typeof val === 'string' && VALID_ART_MOTIVOS_BAIXA.has(val.trim())) {
    return val.trim() as ArtMotivoBaixa;
  }
  return null;
}

function normalizePacStatus(val: unknown): PacStatus {
  if (typeof val === 'string' && VALID_PAC_STATUSES.has(val.trim())) {
    return val.trim() as PacStatus;
  }
  return 'vigente';
}

export function mapModeloRowToApp(row: ModeloRow): Modelo {
  return {
    id: row.id,
    titulo: row.titulo,
    categoria: row.categoria ?? null,
    corpo: row.corpo ?? null,
    pastaPadrao: row.pasta_padrao ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapModeloAppToRow(modelo: Modelo): ModeloRow {
  return {
    id: modelo.id,
    titulo: modelo.titulo.trim(),
    categoria: asNullableString(modelo.categoria),
    corpo: asNullableString(modelo.corpo),
    pasta_padrao: asNullableString(modelo.pastaPadrao),
    criado_em: modelo.criadoEm,
    atualizado_em: modelo.atualizadoEm,
  };
}

export function mapDocRowToApp(row: DocRow): Doc {
  return {
    id: row.id,
    estabId: row.estab_id,
    modeloId: row.modelo_id ?? null,
    titulo: row.titulo,
    corpo: row.corpo ?? null,
    versao: Math.max(1, Math.round(asNumber(row.versao, 1))),
    status: normalizeDocStatus(row.status),
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapDocAppToRow(doc: Doc): DocRow {
  return {
    id: doc.id,
    estab_id: doc.estabId,
    modelo_id: asNullableString(doc.modeloId),
    titulo: doc.titulo.trim(),
    corpo: asNullableString(doc.corpo),
    versao: Math.max(1, Math.round(asNumber(doc.versao, 1))),
    status: normalizeDocStatus(doc.status),
    criado_em: doc.criadoEm,
    atualizado_em: doc.atualizadoEm,
  };
}

export function mapVersaoRowToApp(row: VersaoRow): Versao {
  return {
    id: row.id,
    docId: row.doc_id,
    versao: Math.max(1, Math.round(asNumber(row.versao, 1))),
    titulo: row.titulo ?? null,
    corpo: row.corpo ?? null,
    salvoEm: row.salvo_em,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapVersaoAppToRow(versao: Versao): VersaoRow {
  return {
    id: versao.id,
    doc_id: versao.docId,
    versao: Math.max(1, Math.round(asNumber(versao.versao, 1))),
    titulo: asNullableString(versao.titulo),
    corpo: asNullableString(versao.corpo),
    salvo_em: versao.salvoEm,
    criado_em: versao.criadoEm,
    atualizado_em: versao.atualizadoEm,
  };
}

export function mapCasoRowToApp(row: CasoRow): Caso {
  return normalizarCaso({
    id: row.id,
    problema: row.problema,
    setor: row.setor ?? null,
    solucao: row.solucao ?? null,
    status: normalizeCasoStatus(row.status),
    tipoDesvio: normalizeTipoDesvio(row.tipo_desvio),
    criticidade: normalizeCriticidade(row.criticidade),
    produto: row.produto ?? null,
    pacNumero: row.pac_numero ?? null,
    pacTitulo: row.pac_titulo ?? null,
    normaSlug: row.norma_slug ?? null,
    porques: normalizePorques(row.porques),
    causaRaiz: row.causa_raiz ?? null,
    prazoVerificacao: normalizeDateOnly(row.prazo_verificacao),
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  });
}

export function mapCasoAppToRow(caso: Caso): CasoRow {
  const norm = normalizarCaso(caso);
  return {
    id: norm.id,
    problema: norm.problema.trim(),
    setor: asNullableString(norm.setor),
    solucao: asNullableString(norm.solucao),
    status: normalizeCasoStatus(norm.status),
    tipo_desvio: norm.tipoDesvio ?? null,
    criticidade: norm.criticidade ?? null,
    produto: asNullableString(norm.produto),
    pac_numero: asNullableString(norm.pacNumero),
    pac_titulo: asNullableString(norm.pacTitulo),
    norma_slug: asNullableString(norm.normaSlug),
    porques: norm.porques ?? [],
    causa_raiz: asNullableString(norm.causaRaiz),
    prazo_verificacao: normalizeDateOnly(norm.prazoVerificacao),
    criado_em: norm.criadoEm,
    atualizado_em: norm.atualizadoEm,
  };
}

// Onda §59 — normalização dos campos novos do Caso (linhas antigas e
// seed demo não os têm): tipoDesvio/criticidade inválidos viram null,
// porques vira array de até 5 strings não vazias, resto null/[].
const VALID_TIPOS_DESVIO = new Set<string>(TIPOS_DESVIO);
const VALID_CRITICIDADES = new Set<string>(CRITICIDADES);

export function normalizeTipoDesvio(val: unknown): TipoDesvio | null {
  if (typeof val === 'string' && VALID_TIPOS_DESVIO.has(val.trim())) {
    return val.trim() as TipoDesvio;
  }
  return null;
}

export function normalizeCriticidade(val: unknown): Criticidade | null {
  if (typeof val === 'string' && VALID_CRITICIDADES.has(val.trim())) {
    return val.trim() as Criticidade;
  }
  return null;
}

export function normalizePorques(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((p): p is string => typeof p === 'string')
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .slice(0, 5);
}

export function normalizarCaso(caso: Caso): Caso {
  return {
    ...caso,
    tipoDesvio: normalizeTipoDesvio(caso.tipoDesvio),
    criticidade: normalizeCriticidade(caso.criticidade),
    produto: asNullableString(caso.produto),
    pacNumero: asNullableString(caso.pacNumero),
    pacTitulo: asNullableString(caso.pacTitulo),
    normaSlug: asNullableString(caso.normaSlug),
    porques: normalizePorques(caso.porques),
    causaRaiz: asNullableString(caso.causaRaiz),
    prazoVerificacao: normalizeDateOnly(caso.prazoVerificacao),
  };
}

// Onda §59 — normalização de uma NC do JSONB `visitas.ncs` (NCs
// antigas não têm os campos novos): casoId null, criticidade 'media',
// causaRaiz/porques/evidência/prazo null/[].
export function normalizarNc(nc: VisitaNc): VisitaNc {
  return {
    ...nc,
    casoId: typeof nc.casoId === 'string' && nc.casoId.trim() ? nc.casoId : null,
    criticidade: normalizeCriticidade(nc.criticidade) ?? 'media',
    causaRaiz: asNullableString(nc.causaRaiz),
    porques: normalizePorques(nc.porques),
    evidenciaCausaRaiz: asNullableString(nc.evidenciaCausaRaiz),
    prazoVerificacao: normalizeDateOnly(nc.prazoVerificacao),
    origemAcao: asNullableString(nc.origemAcao),
    causaRaizParcial: nc.causaRaizParcial === true,
    // Onda §62: vínculo com o item do checklist + NC simples × RNC
    // formal. Legado sem os campos → itemId null, exigeRnc false.
    itemId: typeof nc.itemId === 'string' && nc.itemId.trim() ? nc.itemId : null,
    exigeRnc: nc.exigeRnc === true,
    // Onda 3 — ciclo de evidência do plano de ação (JSONB): status
    // inválido/ausente vira null (a leitura deriva, planoAcaoLogic);
    // histórico só com transições válidas, teto de 50.
    planoStatus:
      typeof nc.planoStatus === 'string' &&
      (PLANO_ACAO_STATUS as readonly string[]).includes(nc.planoStatus)
        ? nc.planoStatus
        : null,
    evidenciaPlano: asNullableString(nc.evidenciaPlano),
    evidenciaAnexoId:
      typeof nc.evidenciaAnexoId === 'string' && nc.evidenciaAnexoId.trim()
        ? nc.evidenciaAnexoId
        : null,
    evidenciaEm: normalizeDateOnly(nc.evidenciaEm),
    verificadoEm: normalizeDateOnly(nc.verificadoEm),
    verificadoPor: asNullableString(nc.verificadoPor),
    verificacaoObs: asNullableString(nc.verificacaoObs),
    historicoPlano: Array.isArray(nc.historicoPlano)
      ? nc.historicoPlano
          .filter(
            (h) =>
              h &&
              typeof h.em === 'string' &&
              normalizeDateOnly(h.em) !== null &&
              (PLANO_ACAO_STATUS as readonly string[]).includes(h.para)
          )
          .map((h) => ({
            em: normalizeDateOnly(h.em) as string,
            de:
              h.de &&
              (PLANO_ACAO_STATUS as readonly string[]).includes(h.de)
                ? h.de
                : null,
            para: h.para,
            nota: asNullableString(h.nota),
          }))
          .slice(-50)
      : [],
    // NC 5W2H automática (JSONB): plano saneado; legado sem plano →
    // null (botão gera/completa; nada é gerado na leitura).
    plano5w2h: normalizarPlano5w2h(nc.plano5w2h),
  };
}

const VALID_VERIFICACAO_EFICACIA_RESULTADOS = new Set<string>([
  'eficaz',
  'ineficaz',
  'reincidiu',
]);

function normalizeVerificacaoEficaciaResultado(
  val: unknown
): VerificacaoEficaciaResultado {
  if (
    typeof val === 'string' &&
    VALID_VERIFICACAO_EFICACIA_RESULTADOS.has(val.trim())
  ) {
    return val.trim() as VerificacaoEficaciaResultado;
  }
  return 'ineficaz';
}

export function mapVerificacaoEficaciaRowToApp(
  row: VerificacaoEficaciaRow
): VerificacaoEficacia {
  return {
    id: row.id,
    casoId: row.caso_id,
    verificadoEm:
      normalizeDateOnly(row.verificado_em) ?? new Date().toISOString().slice(0, 10),
    resultado: normalizeVerificacaoEficaciaResultado(row.resultado),
    obs: row.obs ?? null,
    por: row.por ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapVerificacaoEficaciaAppToRow(
  v: VerificacaoEficacia
): VerificacaoEficaciaRow {
  return {
    id: v.id,
    caso_id: v.casoId,
    verificado_em:
      normalizeDateOnly(v.verificadoEm) ?? new Date().toISOString().slice(0, 10),
    resultado: normalizeVerificacaoEficaciaResultado(v.resultado),
    obs: asNullableString(v.obs),
    por: asNullableString(v.por),
    criado_em: v.criadoEm,
    atualizado_em: v.atualizadoEm,
  };
}

const VALID_PERIGO_CATEGORIAS = new Set<string>(PERIGO_CATEGORIAS);

function normalizePerigoCategoria(val: unknown): PerigoCategoria {
  if (typeof val === 'string' && VALID_PERIGO_CATEGORIAS.has(val.trim())) {
    return val.trim() as PerigoCategoria;
  }
  return 'biologico';
}

function normalizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((s): s is string => typeof s === 'string')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function normalizePerigoLimites(val: unknown): PerigoLimite[] {
  if (!Array.isArray(val)) return [];
  const texto = (v: unknown): string | null =>
    typeof v === 'string' && v.trim() ? v.trim() : null;
  return val
    .filter(
      (l): l is Record<string, unknown> =>
        typeof l === 'object' && l !== null && typeof (l as Record<string, unknown>).parametro === 'string' && typeof (l as Record<string, unknown>).limite === 'string'
    )
    .map((l) => ({
      parametro: (l.parametro as string).trim(),
      limite: (l.limite as string).trim(),
      unidade: texto(l.unidade),
      normaSlug: texto(l.normaSlug ?? l.norma_slug),
      norma: texto(l.norma),
      artigo: texto(l.artigo),
      fonteUrl: texto(l.fonteUrl ?? l.fonte_url),
      verificadoEm: texto(l.verificadoEm ?? l.verificado_em),
      genealogia: texto(l.genealogia),
    }))
    .filter((l) => l.parametro.length > 0 && l.limite.length > 0);
}

const VALID_PERIGO_AREAS = new Set<string>(PERIGO_AREAS);

export function normalizePerigoAreas(val: unknown): PerigoArea[] {
  return normalizeStringArray(val).filter((a): a is PerigoArea =>
    VALID_PERIGO_AREAS.has(a)
  );
}

function textoOuNull(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function anoOuNull(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 1500 && n <= 2200 ? n : null;
}

export function normalizePerigoReferencias(
  val: unknown
): PerigoReferenciaCientifica[] {
  if (!Array.isArray(val)) return [];
  const out: PerigoReferenciaCientifica[] = [];
  for (const item of val) {
    if (typeof item === 'string' && item.trim()) {
      out.push({
        autores: '',
        ano: null,
        titulo: item.trim(),
        fonte: '',
        url: '',
        achadoResumo: null,
      });
    } else if (typeof item === 'object' && item !== null) {
      const r = item as Record<string, unknown>;
      const titulo = textoOuNull(r.titulo);
      const url = textoOuNull(r.url ?? r.doi_ou_url ?? r.doiOuUrl);
      if (!titulo || !url) continue;
      out.push({
        autores: textoOuNull(r.autores) ?? '',
        ano: anoOuNull(r.ano),
        titulo,
        fonte: textoOuNull(r.fonte) ?? '',
        url,
        achadoResumo: textoOuNull(r.achadoResumo ?? r.achado_resumo),
      });
    }
  }
  return out;
}

export function normalizePerigoFontes(val: unknown): PerigoFonteOficial[] {
  if (!Array.isArray(val)) return [];
  const out: PerigoFonteOficial[] = [];
  for (const item of val) {
    if (typeof item === 'string' && item.trim()) {
      out.push({ titulo: item.trim(), orgao: null, ano: null, url: null, uso: null });
    } else if (typeof item === 'object' && item !== null) {
      const r = item as Record<string, unknown>;
      const titulo = textoOuNull(r.titulo);
      if (!titulo) continue;
      out.push({
        titulo,
        orgao: textoOuNull(r.orgao),
        ano: anoOuNull(r.ano),
        url: textoOuNull(r.url),
        uso: textoOuNull(r.uso),
      });
    }
  }
  return out;
}

/** Normaliza um perigo vindo de estado demo antigo (campos §64 ausentes). */
export function normalizarPerigo(p: Perigo): Perigo {
  return {
    ...p,
    categoria: normalizePerigoCategoria(p.categoria),
    setores: normalizeStringArray(p.setores),
    limitesLegais: normalizePerigoLimites(p.limitesLegais),
    parametrosLaudo: normalizePerigoLimites(p.parametrosLaudo),
    referenciasCientificas: normalizePerigoReferencias(p.referenciasCientificas),
    fontesOficiais: normalizePerigoFontes(p.fontesOficiais),
    areas: normalizePerigoAreas(p.areas),
    produtosPadraoIds: normalizeStringArray(p.produtosPadraoIds),
    pacTemas: normalizeStringArray(p.pacTemas),
    observacao: textoOuNull(p.observacao),
    qualidadeFraude: p.qualidadeFraude === true,
  };
}

export function mapPerigoRowToApp(row: PerigoRow): Perigo {
  return {
    id: row.id,
    nome: row.nome,
    categoria: normalizePerigoCategoria(row.categoria),
    ondeAparece: row.onde_aparece ?? null,
    setores: normalizeStringArray(row.setores),
    limitesLegais: normalizePerigoLimites(row.limites_legais),
    parametrosLaudo: normalizePerigoLimites(row.parametros_laudo),
    controles: row.controles ?? null,
    referenciasCientificas: normalizePerigoReferencias(
      row.referencias_cientificas
    ),
    fontesOficiais: normalizePerigoFontes(row.fontes_oficiais),
    areas: normalizePerigoAreas(row.areas),
    produtosPadraoIds: normalizeStringArray(row.produtos_padrao_ids),
    pacTemas: normalizeStringArray(row.pac_temas),
    observacao: textoOuNull(row.observacao),
    qualidadeFraude: row.qualidade_fraude === true,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapPerigoAppToRow(perigo: Perigo): PerigoRow {
  return {
    id: perigo.id,
    nome: perigo.nome.trim(),
    categoria: normalizePerigoCategoria(perigo.categoria),
    onde_aparece: asNullableString(perigo.ondeAparece),
    setores: normalizeStringArray(perigo.setores),
    limites_legais: normalizePerigoLimites(perigo.limitesLegais),
    parametros_laudo: normalizePerigoLimites(perigo.parametrosLaudo),
    controles: asNullableString(perigo.controles),
    referencias_cientificas: normalizePerigoReferencias(
      perigo.referenciasCientificas
    ),
    fontes_oficiais: normalizePerigoFontes(perigo.fontesOficiais),
    areas: normalizePerigoAreas(perigo.areas),
    produtos_padrao_ids: normalizeStringArray(perigo.produtosPadraoIds),
    pac_temas: normalizeStringArray(perigo.pacTemas),
    observacao: asNullableString(perigo.observacao),
    qualidade_fraude: perigo.qualidadeFraude === true,
    criado_em: perigo.criadoEm,
    atualizado_em: perigo.atualizadoEm,
  };
}

export function mapArtRowToApp(row: ArtRow): Art {
  return {
    id: row.id,
    estabId: row.estab_id ?? null,
    tomadorNome: row.tomador_nome ?? null,
    tomadorCpfCnpj: row.tomador_cpf_cnpj ?? null,
    numero: row.numero ?? null,
    tipoArt: normalizeArtTipo(row.tipo_art),
    subtipo: row.subtipo ?? null,
    artTitularNumero: row.art_titular_numero ?? null,
    ramoAtividade: row.ramo_atividade ?? null,
    atividade: row.atividade,
    dataInicio: normalizeDateOnly(row.data_inicio),
    dataEmissao: normalizeDateOnly(row.data_emissao),
    dataValidade: normalizeDateOnly(row.data_validade),
    dataHomologacao: normalizeDateOnly(row.data_homologacao),
    localAtuacao: row.local_atuacao ?? null,
    cargaHoraria: row.carga_horaria ?? null,
    remuneracao:
      row.remuneracao === null || row.remuneracao === undefined
        ? null
        : asNumber(row.remuneracao, 0),
    taxaValor:
      row.taxa_valor === null || row.taxa_valor === undefined
        ? null
        : asNumber(row.taxa_valor, 0),
    taxaStatus: normalizeArtTaxaStatus(row.taxa_status),
    taxaPagamentoEm: normalizeDateOnly(row.taxa_pagamento_em),
    status: normalizeArtStatus(row.status),
    motivoBaixa: normalizeArtMotivoBaixa(row.motivo_baixa),
    dataBaixa: normalizeDateOnly(row.data_baixa),
    renovacaoDeId: row.renovacao_de_id ?? null,
    anexoId: row.anexo_id ?? null,
    obs: row.obs ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapArtAppToRow(art: Art): ArtRow {
  return {
    id: art.id,
    estab_id: art.estabId,
    tomador_nome: asNullableString(art.tomadorNome),
    tomador_cpf_cnpj: asNullableString(art.tomadorCpfCnpj),
    numero: asNullableString(art.numero),
    tipo_art: normalizeArtTipo(art.tipoArt),
    subtipo: asNullableString(art.subtipo),
    art_titular_numero: asNullableString(art.artTitularNumero),
    ramo_atividade: asNullableString(art.ramoAtividade),
    atividade: art.atividade.trim(),
    data_inicio: normalizeDateOnly(art.dataInicio),
    data_emissao: normalizeDateOnly(art.dataEmissao),
    data_validade: normalizeDateOnly(art.dataValidade),
    data_homologacao: normalizeDateOnly(art.dataHomologacao),
    local_atuacao: asNullableString(art.localAtuacao),
    carga_horaria: asNullableString(art.cargaHoraria),
    remuneracao: art.remuneracao === null ? null : asNumber(art.remuneracao, 0),
    taxa_valor: art.taxaValor === null ? null : asNumber(art.taxaValor, 0),
    taxa_status: normalizeArtTaxaStatus(art.taxaStatus),
    taxa_pagamento_em: normalizeDateOnly(art.taxaPagamentoEm),
    status: normalizeArtStatus(art.status),
    motivo_baixa: normalizeArtMotivoBaixa(art.motivoBaixa),
    data_baixa: normalizeDateOnly(art.dataBaixa),
    renovacao_de_id: asNullableString(art.renovacaoDeId),
    anexo_id: asNullableString(art.anexoId),
    obs: asNullableString(art.obs),
    criado_em: art.criadoEm,
    atualizado_em: art.atualizadoEm,
  };
}

export function mapPacRowToApp(row: PacRow): Pac {
  return {
    id: row.id,
    estabId: row.estab_id,
    numero: row.numero,
    titulo: row.titulo,
    descricao: row.descricao ?? null,
    versao: row.versao ?? null,
    status: normalizePacStatus(row.status),
    dataRevisao: normalizeDateOnly(row.data_revisao),
    dataElaboracao: normalizeDateOnly(row.data_elaboracao),
    frequenciaMonitoramento: row.frequencia_monitoramento ?? null,
    frequenciaVerificacao: row.frequencia_verificacao ?? null,
    responsavelMonitoramento: row.responsavel_monitoramento ?? null,
    campoAplicacao: row.campo_aplicacao ?? null,
    prazoArquivamentoMeses:
      row.prazo_arquivamento_meses === null || row.prazo_arquivamento_meses === undefined
        ? 12
        : Math.max(0, Math.round(asNumber(row.prazo_arquivamento_meses, 12))),
    anexoId: row.anexo_id ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapPacAppToRow(pac: Pac): PacRow {
  return {
    id: pac.id,
    estab_id: pac.estabId,
    numero: pac.numero.trim(),
    titulo: pac.titulo.trim(),
    descricao: asNullableString(pac.descricao),
    versao: asNullableString(pac.versao),
    status: normalizePacStatus(pac.status),
    data_revisao: normalizeDateOnly(pac.dataRevisao),
    data_elaboracao: normalizeDateOnly(pac.dataElaboracao),
    frequencia_monitoramento: asNullableString(pac.frequenciaMonitoramento),
    frequencia_verificacao: asNullableString(pac.frequenciaVerificacao),
    responsavel_monitoramento: asNullableString(pac.responsavelMonitoramento),
    campo_aplicacao: asNullableString(pac.campoAplicacao),
    prazo_arquivamento_meses:
      pac.prazoArquivamentoMeses === null
        ? 12
        : Math.max(0, Math.round(asNumber(pac.prazoArquivamentoMeses, 12))),
    anexo_id: asNullableString(pac.anexoId),
    criado_em: pac.criadoEm,
    atualizado_em: pac.atualizadoEm,
  };
}

// ============================================================================
// BACKUP v17 IMPORT / EXPORT NORMALIZERS
// ============================================================================

export interface ParsedBackupV17 {
  estab: Estab[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  visitas: Visita[];
  legacyBlobAnexosCount: number;
  warnings: string[];
}

function normalizeRecordList(source: unknown): Record<string, unknown>[] {
  if (Array.isArray(source)) {
    return source.filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object')
    );
  }
  if (source && typeof source === 'object') {
    return Object.entries(source as Record<string, unknown>)
      .filter(([, val]) => Boolean(val && typeof val === 'object'))
      .map(([key, val]) => ({ id: key, ...(val as Record<string, unknown>) }));
  }
  return [];
}

// §78: versões de arquivo de backup que este app sabe ler. Qualquer
// outra é recusada inteira (nunca aplicada parcialmente em silêncio).
const VERSOES_BACKUP_CONHECIDAS = new Set(['2.0', 'v17', '17', '1.3', 'v1.3', '1.0']);

/**
 * §78 integridade de schema: confere `contagens` declaradas no
 * arquivo contra o tamanho real de cada coleção. Divergência,
 * coleção declarada ausente ou contagem inválida = arquivo
 * truncado/corrompido → lança erro e nada é aplicado.
 */
function conferirContagensBackup(
  root: Record<string, unknown>,
  dataContainer: Record<string, unknown>,
  ehBackupV2: boolean
): void {
  const contagens = root.contagens;
  if (contagens === undefined || contagens === null) {
    if (ehBackupV2) {
      throw new Error(
        'Backup v2 sem "contagens": integridade não conferível, arquivo recusado sem aplicar nada.'
      );
    }
    return;
  }
  if (typeof contagens !== 'object' || Array.isArray(contagens)) {
    throw new Error('Backup com "contagens" corrompidas: arquivo recusado sem aplicar nada.');
  }
  const extras =
    ehBackupV2 && root.colecoes && typeof root.colecoes === 'object' && !Array.isArray(root.colecoes)
      ? (root.colecoes as Record<string, unknown>)
      : {};
  for (const [nome, esperado] of Object.entries(contagens as Record<string, unknown>)) {
    if (typeof esperado !== 'number' || !Number.isInteger(esperado) || esperado < 0) {
      throw new Error(
        `Backup com contagem inválida para "${nome}": arquivo recusado sem aplicar nada.`
      );
    }
    const fonte = nome in dataContainer ? dataContainer[nome] : extras[nome];
    if (fonte === undefined || fonte === null) {
      throw new Error(
        `Backup declara ${esperado} registro(s) em "${nome}", mas a coleção está ausente: ` +
          'arquivo truncado/corrompido, recusado sem aplicar nada.'
      );
    }
    if (!Array.isArray(fonte)) {
      throw new Error(
        `Coleção "${nome}" do backup está corrompida (não é uma lista): arquivo recusado sem aplicar nada.`
      );
    }
    if (fonte.length !== esperado) {
      throw new Error(
        `Contagem divergente em "${nome}": arquivo declara ${esperado}, mas traz ${fonte.length} registro(s). ` +
          'Arquivo truncado/corrompido, recusado sem aplicar nada.'
      );
    }
  }
}

/**
 * Parses a v17 or v1.3 JSON backup into normalized camelCase domain records.
 * - Accepts containers: `colecoes`, `dados`, `data`, or root.
 * - Reads `estab`, `anexos`, `checklist` (and optional `visitas`).
 * - Preserves `situacao` verbatim from v17.
 * - Sets `arquivado = false` and `arquivadoEm = null` on import.
 * - Preserves `assetId` verbatim and NEVER attempts to download `/_blob/` URLs.
 */
export function parseBackupV17Json(rawJson: unknown): ParsedBackupV17 {
  if (!rawJson || typeof rawJson !== 'object') {
    throw new Error('Arquivo JSON inválido: estrutura raiz não reconhecida.');
  }

  const root = rawJson as Record<string, unknown>;

  // §78: versão desconhecida é recusada, nunca aplicada parcialmente
  // em silêncio. Sem `versao` = formato antigo da v17 (aceito);
  // '2.0' = backup completo deste app (core na raiz + extras em
  // `colecoes`); 'v17'/'1.3' = backups antigos conhecidos.
  const versaoBruta = root.versao;
  if (
    versaoBruta !== undefined &&
    versaoBruta !== null &&
    versaoBruta !== '' &&
    !VERSOES_BACKUP_CONHECIDAS.has(String(versaoBruta).trim())
  ) {
    throw new Error(
      `Versão de backup desconhecida ("${String(versaoBruta)}"): arquivo recusado sem aplicar nada. ` +
        'Importe um backup da v17 ou um backup completo v2.0 deste sistema.'
    );
  }
  const ehBackupV2 = String(versaoBruta ?? '').trim() === '2.0';

  // §78: no backup v2 as coleções core ficam na RAIZ e `colecoes`
  // guarda as extras — tratar `colecoes` como container (formato
  // v17) fazia o próprio backup v2 ser recusado como "nenhum
  // registro". Só usa container quando a raiz não tem core.
  const raizTemCore = ['estab', 'estabs', 'clientes', 'anexos', 'checklist', 'visitas'].some(
    (chave) => root[chave] !== undefined && root[chave] !== null
  );
  const dataContainer = raizTemCore
    ? root
    : root.colecoes && typeof root.colecoes === 'object'
      ? (root.colecoes as Record<string, unknown>)
      : root.dados && typeof root.dados === 'object'
        ? (root.dados as Record<string, unknown>)
        : root.data && typeof root.data === 'object'
          ? (root.data as Record<string, unknown>)
          : root;

  const now = new Date().toISOString();
  const warnings: string[] = [];

  // §78 integridade: se o arquivo declara `contagens` (backup v2),
  // cada contagem conferível tem que bater com o tamanho real da
  // coleção no arquivo — divergência = arquivo truncado/corrompido,
  // recusado inteiro em vez de importar o que sobrou.
  conferirContagensBackup(root, dataContainer, ehBackupV2);

  // §78 honestidade: esta importação só restaura as 4 coleções core.
  // Extras do v2 presentes no arquivo são declaradas, não fingidas
  // como restauradas nem descartadas em silêncio.
  if (ehBackupV2 && root.colecoes && typeof root.colecoes === 'object') {
    const extrasComDados = Object.entries(root.colecoes as Record<string, unknown>)
      .filter(([, itens]) => Array.isArray(itens) && itens.length > 0)
      .map(([nome, itens]) => `${nome} (${(itens as unknown[]).length})`);
    if (extrasComDados.length > 0) {
      warnings.push(
        `Backup completo v2: ${extrasComDados.length} coleção(ões) extra(s) NÃO são restauradas por esta importação ` +
          `(só clientes, anexos, checklist e visitas): ${extrasComDados.join(', ')}. ` +
          'Guarde o arquivo — as extras continuam nele para restauração completa.'
      );
    }
  }

  const rawEstabs = normalizeRecordList(
    dataContainer.estab ?? dataContainer.estabs ?? dataContainer.clientes
  );
  const rawAnexos = normalizeRecordList(dataContainer.anexos);
  const rawChecklist = normalizeRecordList(dataContainer.checklist);
  const rawVisitas = normalizeRecordList(dataContainer.visitas);

  // §78: registro que não é objeto era descartado em silêncio pela
  // normalização — agora é declarado nos avisos da pré-visualização.
  const listasBrutas: Array<[string, unknown, number]> = [
    ['clientes', dataContainer.estab ?? dataContainer.estabs ?? dataContainer.clientes, rawEstabs.length],
    ['anexos', dataContainer.anexos, rawAnexos.length],
    ['checklist', dataContainer.checklist, rawChecklist.length],
    ['visitas', dataContainer.visitas, rawVisitas.length],
  ];
  for (const [rotulo, bruto, aproveitados] of listasBrutas) {
    if (Array.isArray(bruto) && bruto.length > aproveitados) {
      warnings.push(
        `${bruto.length - aproveitados} registro(s) inválido(s) ignorado(s) em ${rotulo} (não eram objetos).`
      );
    }
  }

  if (
    rawEstabs.length === 0 &&
    rawAnexos.length === 0 &&
    rawChecklist.length === 0 &&
    rawVisitas.length === 0
  ) {
    throw new Error(
      'Nenhum registro encontrado em "estab", "anexos" ou "checklist" no arquivo selecionado.'
    );
  }

  const estab: Estab[] = rawEstabs
    .map((item, idx): Estab | null => {
      const id = asNullableString(item.id) ?? `estab-imp-${idx + 1}`;
      const nome = asNullableString(item.nome);
      if (!nome) {
        warnings.push(`Cliente sem nome ignorado (id: ${id}).`);
        return null;
      }

      // Preserve explicit boolean `arquivado` (backups from this app);
      // only default to arquivado=false & arquivadoEm=null when not explicitly boolean (e.g. v17 backups).
      const hasExplicitArquivado = typeof item.arquivado === 'boolean';
      const arquivado = hasExplicitArquivado ? (item.arquivado as boolean) : false;
      const rawArquivadoEm = asNullableString(item.arquivadoEm ?? item.arquivado_em);
      const arquivadoEm = arquivado
        ? rawArquivadoEm
          ? asIsoTimestamp(rawArquivadoEm, now)
          : null
        : null;

      return {
        id,
        nome,
        razao: asNullableString(item.razao),
        cnpj: asNullableString(item.cnpj),
        segmento: asNullableString(item.segmento),
        cidade: asNullableString(item.cidade),
        endereco: asNullableString(item.endereco),
        responsavel: asNullableString(item.responsavel),
        contato: asNullableString(item.contato),
        situacao: normalizeSituacao(item.situacao),
        arquivado,
        arquivadoEm,
        obs: asNullableString(item.obs),
        // §78: campos estruturados §76 (migração 039) iam no backup
        // mas o parser descartava — restore perdia alvará/inspeção/
        // CNAE/responsável legal em silêncio. Preserva quando o
        // arquivo traz (camelCase deste app ou snake_case); arquivo
        // antigo sem os campos continua sem inventar valor.
        ...('alvaraNumero' in item || 'alvara_numero' in item
          ? { alvaraNumero: asNullableString(item.alvaraNumero ?? item.alvara_numero) }
          : {}),
        ...('alvaraValidade' in item || 'alvara_validade' in item
          ? { alvaraValidade: normalizeDateOnly(item.alvaraValidade ?? item.alvara_validade) }
          : {}),
        ...('inspecaoTipo' in item || 'inspecao_tipo' in item
          ? { inspecaoTipo: asNullableString(item.inspecaoTipo ?? item.inspecao_tipo) }
          : {}),
        ...('inspecaoNumero' in item || 'inspecao_numero' in item
          ? { inspecaoNumero: asNullableString(item.inspecaoNumero ?? item.inspecao_numero) }
          : {}),
        ...('cnaePrincipal' in item || 'cnae_principal' in item
          ? { cnaePrincipal: asNullableString(item.cnaePrincipal ?? item.cnae_principal) }
          : {}),
        ...('responsavelLegal' in item || 'responsavel_legal' in item
          ? { responsavelLegal: asNullableString(item.responsavelLegal ?? item.responsavel_legal) }
          : {}),
        criadoEm: asIsoTimestamp(item.criadoEm ?? item.criado_em, now),
        atualizadoEm: asIsoTimestamp(item.atualizadoEm ?? item.atualizado_em, now),
      };
    })
    .filter((item): item is Estab => item !== null);

  let legacyBlobAnexosCount = 0;

  const anexos: Anexo[] = rawAnexos
    .map((item, idx) => {
      const id = asNullableString(item.id) ?? `anexo-imp-${idx + 1}`;
      const estabId = asNullableString(item.estabId ?? item.estab_id);
      const nome = asNullableString(item.nome);
      if (!estabId || !nome) {
        warnings.push(`Anexo incompleto ignorado (id: ${id}).`);
        return null;
      }

      const rawAssetId = asNullableString(item.assetId ?? item.asset_id) ?? id;
      const rawUrl = asNullableString(item.url);
      if (rawUrl && rawUrl.includes('/_blob/')) {
        legacyBlobAnexosCount += 1;
      }

      const criadoEm = asIsoTimestamp(item.criadoEm ?? item.criado_em, now);
      return {
        id,
        estabId,
        visitaId: asNullableString(item.visitaId ?? item.visita_id),
        pasta: asNullableString(item.pasta) ?? '9 · Outros',
        nome,
        tipo: asNullableString(item.tipo),
        tamanho: Math.max(0, Number(item.tamanho ?? 0) || 0),
        assetId: rawAssetId,
        url: rawUrl,
        validade: normalizeDateOnly(item.validade),
        obs: asNullableString(item.obs),
        enviadoEm: asIsoTimestamp(item.enviadoEm ?? item.enviado_em, criadoEm),
        criadoEm,
        atualizadoEm: asIsoTimestamp(item.atualizadoEm ?? item.atualizado_em, criadoEm),
      } satisfies Anexo;
    })
    .filter((item): item is Anexo => item !== null);

  const checklist: ChecklistItem[] = rawChecklist
    .map((item) => {
      const estabId = asNullableString(item.estabId ?? item.estab_id);
      const key = asNullableString(item.key);
      if (!estabId || !key) {
        warnings.push('Item de checklist incompleto ignorado (sem cliente ou sem chave).');
        return null;
      }

      const id = asNullableString(item.id) ?? `${estabId}__${key}`;
      const rawStatus = asNullableString(item.status) ?? 'a_conferir';
      const status: ChecklistStatus = VALID_CHECKLIST_STATUS.has(rawStatus)
        ? (rawStatus as ChecklistStatus)
        : 'a_conferir';

      return {
        id,
        estabId,
        key,
        status,
        anexoId: asNullableString(item.anexoId ?? item.anexo_id),
        validade: normalizeDateOnly(item.validade),
        // Auditoria do "tem" (migração 011): o backup da v17 não tem
        // esses campos — importar como null (sem origem registrada).
        origemTem: normalizeOrigemTem(item.origemTem ?? item.origem_tem),
        temEm: asNullableString(item.temEm ?? item.tem_em),
        temArquivoId: asNullableString(item.temArquivoId ?? item.tem_arquivo_id),
        criadoEm: asIsoTimestamp(item.criadoEm ?? item.criado_em, now),
        atualizadoEm: asIsoTimestamp(item.atualizadoEm ?? item.atualizado_em, now),
      } satisfies ChecklistItem;
    })
    .filter((item): item is ChecklistItem => item !== null);

  const visitas: Visita[] = rawVisitas
    .map((item, idx): Visita | null => {
      const estabId = asNullableString(item.estabId ?? item.estab_id);
      const data = normalizeDateOnly(item.data);
      if (!estabId || !data) {
        warnings.push('Visita incompleta ignorada (sem cliente ou sem data válida).');
        return null;
      }

      const id = asNullableString(item.id) ?? `visita-imp-${idx + 1}`;
      const rawTemps = Array.isArray(item.temps) ? (item.temps as Record<string, unknown>[]) : [];
      const temps: VisitaTemp[] = rawTemps
        .filter((t) => t && typeof t === 'object')
        .map((t, tIdx) => {
          const valorMedido = Number(t.valorMedido ?? t.valor ?? 0);
          const safeValor = Number.isFinite(valorMedido) ? valorMedido : 0;
          const limiteRef = normalizeNullableNumeric(t.limiteRef ?? t.limite);
          const operador: TempOperador = t.operador === '>=' ? '>=' : '<=';
          const normaOrigem = asNullableString(t.normaOrigem ?? t.norma);
          const confirmada = typeof t.confirmada === 'boolean' ? t.confirmada : false;
          return {
            id: asNullableString(t.id) ?? `temp-${tIdx + 1}`,
            local: asNullableString(t.local) ?? 'Ponto medido',
            valorMedido: safeValor,
            operador,
            limiteRef,
            normaOrigem,
            confirmada,
            conforme: evaluateTemperatureConformity(
              safeValor,
              limiteRef,
              operador,
              normaOrigem,
              confirmada
            ),
            obs: asNullableString(t.obs),
          };
        });

      return {
        id,
        estabId,
        data,
        tipo: asNullableString(item.tipo) ?? 'Rotina',
        status: normalizeVisitaStatus(item.status),
        itens: Array.isArray(item.itens) ? (item.itens as VisitaItem[]) : [],
        nc: Math.max(0, Number(item.nc ?? 0) || 0),
        ncs: Array.isArray(item.ncs) ? (item.ncs as VisitaNc[]) : [],
        temps,
        setores: Array.isArray(item.setores)
          ? (item.setores.filter((s): s is string => typeof s === 'string'))
          : [],
        obs: asNullableString(item.obs),
        pct: Math.min(100, Math.max(0, Number(item.pct ?? 0) || 0)),
        // Backup preserva assinatura/recusa registrada (saneada); sem
        // registro, a chave nem entra (formato legado intacto).
        ...(normalizarAssinaturaVisita(item.assinatura)
          ? { assinatura: normalizarAssinaturaVisita(item.assinatura) }
          : {}),
        criadoEm: asIsoTimestamp(item.criadoEm ?? item.criado_em, now),
        atualizadoEm: asIsoTimestamp(item.atualizadoEm ?? item.atualizado_em, now),
      } satisfies Visita;
    })
    .filter((item): item is Visita => item !== null);

  if (legacyBlobAnexosCount > 0) {
    warnings.push(
      `${pluralizar(legacyBlobAnexosCount, 'anexo', 'anexos')} ${legacyBlobAnexosCount === 1 ? 'referencia' : 'referenciam'} "/_blob/" da v17. Os registros serão importados preservando o assetId, e o envio dos arquivos físicos ao Storage deve ser feito manualmente.`
    );
  }

  return {
    estab,
    anexos,
    checklist,
    visitas,
    legacyBlobAnexosCount,
    warnings,
  };
}

export interface EstabCnpjConflictResolution {
  allowedEstabs: Estab[];
  conflicts: EstabCnpjConflict[];
  skippedEstabIds: Set<string>;
}

/**
 * Compares digits-only CNPJ of incoming clients against existing clients (and earlier incoming items).
 * If a CNPJ matches a client with a DIFFERENT `id`, skips that incoming client without throwing,
 * returning structured conflict details (name + CNPJ) so the UI can warn the operator.
 */
export function resolveEstabCnpjConflicts(
  existingEstabs: Estab[],
  incomingEstabs: Estab[]
): EstabCnpjConflictResolution {
  const cnpjOwnerByDigits = new Map<string, { id: string; nome: string }>();

  for (const existing of existingEstabs) {
    const digits = onlyDigits(existing.cnpj);
    if (digits) {
      cnpjOwnerByDigits.set(digits, { id: existing.id, nome: existing.nome });
    }
  }

  const allowedEstabs: Estab[] = [];
  const conflicts: EstabCnpjConflict[] = [];
  const skippedEstabIds = new Set<string>();

  for (const incoming of incomingEstabs) {
    const digits = onlyDigits(incoming.cnpj);
    if (digits) {
      const owner = cnpjOwnerByDigits.get(digits);
      if (owner && owner.id !== incoming.id) {
        conflicts.push({
          incomingId: incoming.id,
          incomingNome: incoming.nome,
          cnpj: incoming.cnpj ?? digits,
          existingId: owner.id,
          existingNome: owner.nome,
        });
        skippedEstabIds.add(incoming.id);
        continue;
      }
      if (!owner) {
        cnpjOwnerByDigits.set(digits, { id: incoming.id, nome: incoming.nome });
      }
    }

    allowedEstabs.push(incoming);
  }

  return {
    allowedEstabs,
    conflicts,
    skippedEstabIds,
  };
}

export interface MergeCollectionResult<T extends { id: string }> {
  merged: T[];
  importedCount: number;
  replacedCount: number;
  keptCount: number;
}

/**
 * Merges incoming backup records into existing records by `id`.
 * When `replaceExisting` is false (default), existing IDs are preserved untouched.
 * When `replaceExisting` is true, existing IDs are overwritten by incoming records.
 */
export function mergeRecordsById<T extends { id: string }>(
  existing: T[],
  incoming: T[],
  replaceExisting = false
): MergeCollectionResult<T> {
  const map = new Map(existing.map((item) => [item.id, item]));
  const seenIncoming = new Set<string>();
  let importedCount = 0;
  let replacedCount = 0;
  let keptCount = 0;

  for (const item of incoming) {
    const alreadyInExisting = map.has(item.id) && !seenIncoming.has(item.id);
    const alreadySeenInBatch = seenIncoming.has(item.id);

    if (alreadyInExisting) {
      if (replaceExisting) {
        map.set(item.id, item);
        replacedCount += 1;
      } else {
        keptCount += 1;
      }
    } else if (alreadySeenInBatch) {
      if (replaceExisting) {
        map.set(item.id, item);
      }
    } else {
      map.set(item.id, item);
      importedCount += 1;
    }

    seenIncoming.add(item.id);
  }

  return {
    merged: Array.from(map.values()),
    importedCount,
    replacedCount,
    keptCount,
  };
}

export function buildBackupExportJson(
  estab: Estab[],
  anexos: Anexo[],
  checklist: ChecklistItem[],
  visitas: Visita[] = [],
  colecoes: Record<string, unknown[]> = {}
): BackupPayload {
  // §74: v2 inclui TODAS as coleções do app, não só as 4 da v17.
  // Importação antiga continua lendo estab/anexos/checklist/visitas;
  // as coleções extras ficam no arquivo p/ restauração completa.
  const contagens: Record<string, number> = {
    estab: estab.length,
    anexos: anexos.length,
    checklist: checklist.length,
    visitas: visitas.length,
  };
  for (const [nome, itens] of Object.entries(colecoes)) {
    contagens[nome] = Array.isArray(itens) ? itens.length : 0;
  }
  return {
    versao: '2.0',
    origem: 'Por Trás do Alimento',
    exportadoEm: new Date().toISOString(),
    estab,
    anexos,
    checklist,
    visitas,
    colecoes,
    contagens,
  };
}

// ============================================================================
// §78 — Restore testável do backup v2 (consenso relay: backup só é
// backup com restore testado automatizado em ambiente isolado).
// `restaurarBackupV2Json` valida o schema inteiro ANTES de devolver
// qualquer coleção (tudo-ou-nada: arquivo faltando coleção,
// corrompido, com contagem divergente ou versão desconhecida lança
// erro e nada é aplicado) e devolve um estado NOVO em memória,
// isolado do estado original e do objeto do arquivo (clone via
// JSON). As 4 coleções core passam pelo mesmo parser da importação
// (registros core inválidos que seriam descartados viram erro, não
// perda silenciosa); as extras voltam como registros brutos
// conferidos (lista de objetos, contagem e ids únicos quando há id).
//
// LIMITE DECLARADO: isto prova o restore do JSON para coleções em
// memória. NÃO prova gravação no Supabase real (a importação da tela
// continua gravando só as 4 core — ver aviso em parseBackupV17Json)
// nem restaura arquivos do Storage: o JSON só traz metadados dos
// anexos, e `storage.arquivosIncluidos` declara isso honestamente.
// ============================================================================

export interface BackupV2Restaurado {
  versao: '2.0';
  exportadoEm: string | null;
  estab: Estab[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  visitas: Visita[];
  colecoes: Record<string, unknown[]>;
  contagens: Record<string, number>;
  storage: {
    arquivosIncluidos: false;
    anexosReferenciados: number;
    aviso: string;
  };
  warnings: string[];
}

const COLECOES_CORE_BACKUP = ['estab', 'anexos', 'checklist', 'visitas'] as const;

export function restaurarBackupV2Json(rawJson: unknown): BackupV2Restaurado {
  if (!rawJson || typeof rawJson !== 'object' || Array.isArray(rawJson)) {
    throw new Error('Backup inválido: estrutura raiz não reconhecida. Nada foi restaurado.');
  }
  const root = rawJson as Record<string, unknown>;

  if (String(root.versao ?? '').trim() !== '2.0') {
    throw new Error(
      `Restore completo exige backup v2.0 (arquivo traz versão "${String(root.versao ?? 'ausente')}"). ` +
        'Backups antigos da v17 entram pela importação da v17. Nada foi restaurado.'
    );
  }

  for (const nome of COLECOES_CORE_BACKUP) {
    if (!Array.isArray(root[nome])) {
      throw new Error(
        `Backup v2 sem a coleção "${nome}" (ausente ou corrompida): restore recusado, nada foi aplicado.`
      );
    }
  }
  if (!root.colecoes || typeof root.colecoes !== 'object' || Array.isArray(root.colecoes)) {
    throw new Error(
      'Backup v2 sem "colecoes" extras (ausente ou corrompido): restore recusado, nada foi aplicado.'
    );
  }
  const colecoesBrutas = root.colecoes as Record<string, unknown>;
  for (const [nome, itens] of Object.entries(colecoesBrutas)) {
    if (!Array.isArray(itens)) {
      throw new Error(
        `Coleção extra "${nome}" corrompida (não é uma lista): restore recusado, nada foi aplicado.`
      );
    }
    for (const item of itens) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error(
          `Coleção extra "${nome}" tem registro corrompido (não é objeto): restore recusado, nada foi aplicado.`
        );
      }
    }
  }

  // Contagens: exatamente as coleções presentes, batendo uma a uma.
  conferirContagensBackup(root, root, true);
  const contagens = root.contagens as Record<string, number>;
  const nomesPresentes = new Set<string>([
    ...COLECOES_CORE_BACKUP,
    ...Object.keys(colecoesBrutas),
  ]);
  for (const nome of nomesPresentes) {
    if (!(nome in contagens)) {
      throw new Error(
        `Backup v2 sem contagem declarada para "${nome}": integridade não conferível, restore recusado.`
      );
    }
  }

  // Ids duplicados dentro da mesma coleção = arquivo corrompido
  // (restore por id sobrescreveria registro em silêncio).
  const conferirIdsUnicos = (nome: string, itens: unknown[]) => {
    const vistos = new Set<string>();
    for (const item of itens) {
      const id = (item as Record<string, unknown>).id;
      if (typeof id !== 'string') continue;
      if (vistos.has(id)) {
        throw new Error(
          `Coleção "${nome}" tem id duplicado ("${id}"): restore recusado, nada foi aplicado.`
        );
      }
      vistos.add(id);
    }
  };
  for (const nome of COLECOES_CORE_BACKUP) conferirIdsUnicos(nome, root[nome] as unknown[]);
  for (const [nome, itens] of Object.entries(colecoesBrutas)) {
    conferirIdsUnicos(nome, itens as unknown[]);
  }

  // Core pelo mesmo parser da importação; se ele descartar algum
  // registro (inválido), o restore inteiro é recusado em vez de
  // restaurar parcial fingindo sucesso.
  const parsed = parseBackupV17Json(root);
  const coreRestaurado: Record<(typeof COLECOES_CORE_BACKUP)[number], unknown[]> = {
    estab: parsed.estab,
    anexos: parsed.anexos,
    checklist: parsed.checklist,
    visitas: parsed.visitas,
  };
  for (const nome of COLECOES_CORE_BACKUP) {
    if (coreRestaurado[nome].length !== contagens[nome]) {
      throw new Error(
        `Coleção "${nome}" tem registro(s) inválido(s) (${contagens[nome]} no arquivo, ` +
          `${coreRestaurado[nome].length} aproveitáveis): restore recusado, nada foi aplicado.`
      );
    }
  }

  // Estado isolado: clone profundo das extras (o objeto do arquivo e
  // o estado original nunca são compartilhados com o restaurado).
  const colecoes = JSON.parse(JSON.stringify(colecoesBrutas)) as Record<string, unknown[]>;

  return {
    versao: '2.0',
    exportadoEm: asNullableString(root.exportadoEm),
    estab: parsed.estab,
    anexos: parsed.anexos,
    checklist: parsed.checklist,
    visitas: parsed.visitas,
    colecoes,
    contagens: { ...contagens },
    storage: {
      arquivosIncluidos: false,
      anexosReferenciados: parsed.anexos.length,
      aviso:
        'Arquivos do Storage (PDFs/fotos) NÃO vão dentro do JSON e NÃO foram restaurados — ' +
        'só os metadados dos anexos. Restaure também a pasta de arquivos.',
    },
    // O aviso "extras não restauradas" é da importação da tela; aqui
    // as extras voltam em `colecoes`, então ele não se aplica.
    warnings: parsed.warnings.filter((w) => !w.startsWith('Backup completo v2:')),
  };
}

// ============================================================================
// Onda 2C — Legislação, precificação e portfólio
// CONTRATO (v1.5) §3 regras 5, 7 e 9; §7 (`monitor`, `precos`);
// §8 (lista de normas); §9 (Onda 2C). Tabelas: `monitor` (004),
// `precos` (003), `verificacoes` e `portfolio` (007).
// Regras que estes mappers carregam:
//   - `monitor.status` só aceita 'a conferir' | 'vigente' | 'revogada'
//     (qualquer outro valor vira 'a conferir' — nenhuma norma vira
//     vigente sem fonte oficial; ver legislacaoLogic.podeMarcarVigente);
//   - `verificacoes.resultado` só aceita 'sem_mudanca' | 'mudanca' |
//     'falha' (qualquer outro valor vira 'falha', o resultado seguro);
//   - `monitor.status_fonte` (migração 012, verificação diária) só
//     aceita os 6 status de fonte; qualquer outro valor — ou a coluna
//     ausente em linhas de antes da migração — vira null, tratado
//     como 'sem_verificacao' (ver domain.ts);
//   - números vindos do Supabase como string (numeric) são convertidos
//     com Number() via normalizeNullableNumeric; null preservado.
// ============================================================================

const VALID_MONITOR_STATUSES = new Set<string>(['a conferir', 'vigente', 'revogada']);

function normalizeMonitorStatus(val: unknown): MonitorStatus {
  if (typeof val === 'string' && VALID_MONITOR_STATUSES.has(val.trim())) {
    return val.trim() as MonitorStatus;
  }
  return 'a conferir';
}

const VALID_VERIFICACAO_RESULTADOS = new Set<string>(['sem_mudanca', 'mudanca', 'falha']);

function normalizeVerificacaoResultado(val: unknown): VerificacaoResultado {
  if (typeof val === 'string' && VALID_VERIFICACAO_RESULTADOS.has(val.trim())) {
    return val.trim() as VerificacaoResultado;
  }
  return 'falha';
}

// Status da fonte (verificação diária, migração 012): valor fora dos
// 6 vira null — e null é o valor de linhas de antes da migração 012
// (colunas inexistentes), que o app trata como 'sem_verificacao'
// (ver legislacaoLogic.statusFontePorNorma e domain.ts).
const VALID_STATUS_FONTE = new Set<string>([
  'em_dia',
  'atrasada',
  'sem_verificacao',
  'falha',
  'sem_fonte',
  'mudanca_pendente',
]);

function normalizeStatusFonte(val: unknown): StatusFonte | null {
  if (typeof val === 'string' && VALID_STATUS_FONTE.has(val.trim())) {
    return val.trim() as StatusFonte;
  }
  return null;
}

const VALID_PRECO_TIPOS = new Set<string>(['servico', 'premissas', 'premissas_produto']);

function normalizePrecoTipo(val: unknown): PrecoTipo {
  if (typeof val === 'string' && VALID_PRECO_TIPOS.has(val.trim())) {
    return val.trim() as PrecoTipo;
  }
  return 'servico';
}

// Arredondamento do preço de produto (Onda 3B — PLANO-ONDA3 §3.2;
// DECISOES-ONDA2 §29): valor fora dos 4 vira null; null vira null.
const VALID_ARREDONDAMENTOS_PRODUTO = new Set<string>(ARREDONDAMENTOS_PRODUTO);

function normalizeArredondamentoProduto(val: unknown): ArredondamentoProduto | null {
  if (typeof val === 'string' && VALID_ARREDONDAMENTOS_PRODUTO.has(val.trim())) {
    return val.trim() as ArredondamentoProduto;
  }
  return null;
}

export function mapMonitorNorma(row: MonitorNormaRow): MonitorNorma {
  return {
    id: row.id,
    norma: row.norma,
    urlFonte: row.url_fonte ?? null,
    hashConteudo: row.hash_conteudo ?? null,
    verificadaEm: row.verificada_em ?? null,
    status: normalizeMonitorStatus(row.status),
    por: row.por ?? null,
    // Migração 012: linhas de antes dela não têm as colunas —
    // `?? null` cobre tanto null quanto a coluna ausente (undefined).
    ultimaTentativa: row.ultima_tentativa ?? null,
    statusFonte: normalizeStatusFonte(row.status_fonte),
    // Migração 040 (§81): colunas ausentes pré-migração leem null.
    vigenciaInicio: row.vigencia_inicio ?? null,
    escopoSegmentos: row.escopo_segmentos ?? null,
    escopoJurisdicoes: row.escopo_jurisdicoes ?? null,
    resumoMudanca: row.resumo_mudanca ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapVerificacao(row: VerificacaoRow): Verificacao {
  return {
    id: row.id,
    norma: row.norma,
    resultado: normalizeVerificacaoResultado(row.resultado),
    detalhe: row.detalhe ?? null,
    link: row.link ?? null,
    verificadoEm: row.verificado_em,
    por: row.por ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapPreco(row: PrecoRow): Preco {
  return {
    id: row.id,
    tipo: normalizePrecoTipo(row.tipo),
    nome: row.nome ?? null,
    pacote: row.pacote ?? null,
    th: normalizeNullableNumeric(row.th),
    tdesl: normalizeNullableNumeric(row.tdesl),
    km: normalizeNullableNumeric(row.km),
    tdoc: normalizeNullableNumeric(row.tdoc),
    entrega: row.entrega ?? null,
    hora: normalizeNullableNumeric(row.hora),
    horaDesl: normalizeNullableNumeric(row.hora_desl),
    horaDoc: normalizeNullableNumeric(row.hora_doc),
    margem: normalizeNullableNumeric(row.margem),
    imposto: normalizeNullableNumeric(row.imposto),
    desconto: normalizeNullableNumeric(row.desconto),
    arredondamento: normalizeArredondamentoProduto(row.arredondamento),
    contato: row.contato ?? null,
    confirmadas: row.confirmadas === true,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapPortfolioItem(row: PortfolioItemRow): PortfolioItem {
  return {
    id: row.id,
    titulo: row.titulo,
    descricao: row.descricao ?? null,
    area: row.area ?? null,
    ordem: asNumber(row.ordem, 0),
    visivel: row.visivel === true,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

// ============================================================================
// Onda 3A — Ficha técnica do produto (insumos, produtos, composição)
// CONTRATO (v1.5) §3 regra 10; §7 (`insumos`, `produtos`); PLANO-ONDA3
// §3.1; DECISOES-ONDA2 §29 (Rodada 5, Q2–Q4). Tabelas: `insumos`,
// `produtos`, `produto_insumos` (migração 009).
// Regras que estes mappers carregam:
//   - `insumos.unidade` só aceita 'g' | 'ml' | 'un' (qualquer outro
//     valor vira 'g'); `fonte_nutricional` só aceita 'tbca' | 'taco' |
//     'fornecedor' | 'outra' (qualquer outro valor vira 'tbca', o
//     padrão da Rodada 5, Q4);
//   - `produtos.status` só aceita 'rascunho' | 'final' | 'arquivada'
//     (qualquer outro valor vira 'rascunho');
//   - números vindos do Supabase como string (numeric) são convertidos
//     com Number() via normalizeNullableNumeric/asNumber; null
//     preservado onde a coluna aceita null;
//   - `toInsumoRow` / `toProdutoRow` / `toProdutoInsumoRow` recebem o
//     Input (sem id nem timestamps) e geram a linha de INSERT com id
//     e timestamps — o banco também gera os defaults, mas a linha
//     aqui já sai completa para o repository.
// ============================================================================

const VALID_INSUMO_UNIDADES = new Set<string>(INSUMO_UNIDADES);
const VALID_FONTES_NUTRICIONAIS = new Set<string>(FONTES_NUTRICIONAIS);
const VALID_PRODUTO_STATUSES = new Set<string>(PRODUTO_STATUSES);
const VALID_INSUMO_CATEGORIAS = new Set<string>(INSUMO_CATEGORIAS);
const VALID_TIPOS_PRODUTO = new Set<string>(TIPOS_PRODUTO);
const VALID_SUBTIPOS_LINGUICA = new Set<string>(SUBTIPOS_LINGUICA);

// Tipo especial da linguiça (correção de normas, Rodada 6 —
// migração 017): valor fora da lista vira null, como o subtipo.
const VALID_TIPOS_ESPECIAIS_LINGUICA = new Set<string>(TIPOS_ESPECIAIS_LINGUICA);

function normalizeTipoEspecialLinguica(val: unknown): TipoEspecialLinguica | null {
  if (typeof val === 'string' && VALID_TIPOS_ESPECIAIS_LINGUICA.has(val.trim())) {
    return val.trim() as TipoEspecialLinguica;
  }
  return null;
}

// Categoria do insumo (adendo §29 — validação RTIQ): null quando ainda
// sem categoria; valor desconhecido vira 'outra' (fora da lista do RTIQ).
function normalizeInsumoCategoria(val: unknown): InsumoCategoria | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'string' && val.trim() !== '' && VALID_INSUMO_CATEGORIAS.has(val.trim())) {
    return val.trim() as InsumoCategoria;
  }
  if (typeof val === 'string' && val.trim() !== '') return 'outra';
  return null;
}

// Tipo de produto (adendo §29 — validação RTIQ): null quando não
// informado; valor desconhecido vira null (sem validação).
function normalizeTipoProduto(val: unknown): TipoProduto | null {
  if (typeof val === 'string' && VALID_TIPOS_PRODUTO.has(val.trim())) {
    return val.trim() as TipoProduto;
  }
  return null;
}

/** Normaliza o subtipo da linguiça (Onda 3C): valor fora da lista
 *  vira null — sem subtipo não há validação centesimal do RTIQ. */
function normalizeSubtipoLinguica(val: unknown): SubtipoLinguica | null {
  if (typeof val === 'string' && VALID_SUBTIPOS_LINGUICA.has(val.trim())) {
    return val.trim() as SubtipoLinguica;
  }
  return null;
}

function normalizeInsumoUnidade(val: unknown): InsumoUnidade {
  if (typeof val === 'string' && VALID_INSUMO_UNIDADES.has(val.trim())) {
    return val.trim() as InsumoUnidade;
  }
  return 'g';
}

function normalizeFonteNutricional(val: unknown): FonteNutricional {
  if (typeof val === 'string' && VALID_FONTES_NUTRICIONAIS.has(val.trim())) {
    return val.trim() as FonteNutricional;
  }
  return 'tbca';
}

function normalizeProdutoStatus(val: unknown): ProdutoStatus {
  if (typeof val === 'string' && VALID_PRODUTO_STATUSES.has(val.trim())) {
    return val.trim() as ProdutoStatus;
  }
  return 'rascunho';
}

export function mapInsumo(row: InsumoRow): Insumo {
  return {
    id: row.id,
    estabId: row.estab_id ?? null,
    nome: row.nome,
    unidade: normalizeInsumoUnidade(row.unidade),
    custoUnitario: Math.max(0, asNumber(row.custo_unitario, 0)),
    fornecedor: row.fornecedor ?? null,
    fonteNutricional: normalizeFonteNutricional(row.fonte_nutricional),
    fonteDetalhe: row.fonte_detalhe ?? null,
    categoria: normalizeInsumoCategoria(row.categoria),
    nutricao: mapNutricaoRowToApp(row),
    alergenicos: normalizeAlergenicos(row.alergenicos),
    contemGluten: typeof row.contem_gluten === 'boolean' ? row.contem_gluten : null,
    lactoseMgPor100g: normalizeNullableNumeric(row.lactose_mg_por_100g),
    obs: row.obs ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function toInsumoRow(input: InsumoInput): InsumoRow {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    estab_id: asNullableString(input.estabId),
    nome: input.nome.trim(),
    unidade: normalizeInsumoUnidade(input.unidade),
    custo_unitario: Math.max(0, asNumber(input.custoUnitario, 0)),
    fornecedor: asNullableString(input.fornecedor),
    fonte_nutricional: normalizeFonteNutricional(input.fonteNutricional),
    fonte_detalhe: asNullableString(input.fonteDetalhe),
    categoria: normalizeInsumoCategoria(input.categoria ?? null),
    ...toNutricaoRow(input.nutricao ?? null),
    alergenicos: normalizeAlergenicos(input.alergenicos ?? null),
    contem_gluten:
      typeof input.contemGluten === 'boolean' ? input.contemGluten : null,
    lactose_mg_por_100g: normalizeNullableNumeric(input.lactoseMgPor100g ?? null),
    obs: asNullableString(input.obs),
    criado_em: now,
    atualizado_em: now,
  };
}

// Onda §60 — catálogo de produtos padrão (migração 028): valores
// fora do enum viram o padrão seguro; nunca inventar categoria/fonte.
const VALID_PRODUTO_PADRAO_CATEGORIAS = new Set<string>(PRODUTO_PADRAO_CATEGORIAS);
const VALID_PRODUTO_PADRAO_FONTES_TIPO = new Set<string>(PRODUTO_PADRAO_FONTES_TIPO);

function normalizeProdutoPadraoCategoria(val: unknown): ProdutoPadraoCategoria {
  if (typeof val === 'string' && VALID_PRODUTO_PADRAO_CATEGORIAS.has(val.trim())) {
    return val.trim() as ProdutoPadraoCategoria;
  }
  return 'carnes';
}

function normalizeProdutoPadraoFonteTipo(val: unknown): ProdutoPadraoFonteTipo {
  if (typeof val === 'string' && VALID_PRODUTO_PADRAO_FONTES_TIPO.has(val.trim())) {
    return val.trim() as ProdutoPadraoFonteTipo;
  }
  return 'definicao_riispoa';
}

function normalizeProdutoPadraoNivel(val: unknown): 1 | 2 {
  return val === 2 || val === '2' ? 2 : 1;
}

function normalizeProdutoPadraoStatus(val: unknown): 'vigente' | 'revogada' {
  return val === 'revogada' ? 'revogada' : 'vigente';
}

function normalizeProdutoPadraoSubtipos(val: unknown): ProdutoPadraoSubtipo[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter(
      (s): s is { nome: string; ref: string } =>
        typeof s === 'object' &&
        s !== null &&
        typeof (s as { nome?: unknown }).nome === 'string' &&
        typeof (s as { ref?: unknown }).ref === 'string'
    )
    .map((s) => ({ nome: s.nome, ref: s.ref }));
}

export function mapProdutoPadrao(row: ProdutoPadraoRow): ProdutoPadrao {
  return {
    id: row.id,
    categoria: normalizeProdutoPadraoCategoria(row.categoria),
    nomePadrao: row.nome_padrao,
    sinonimos: Array.isArray(row.sinonimos) ? row.sinonimos : [],
    subtipos: normalizeProdutoPadraoSubtipos(row.subtipos),
    normaRef: row.norma_ref,
    artigoRef: row.artigo_ref,
    normaSlug: row.norma_slug,
    fonteTipo: normalizeProdutoPadraoFonteTipo(row.fonte_tipo),
    nivel: normalizeProdutoPadraoNivel(row.nivel),
    status: normalizeProdutoPadraoStatus(row.status),
    fonteUrl: row.fonte_url,
    fonteOficial: row.fonte_oficial === true,
    isentoRegistro427b: row.isento_registro_427b === true,
    verificadoEm: row.verificado_em,
    revisaoEmTramitacao: row.revisao_em_tramitacao === true,
    observacao: row.observacao ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapProduto(row: ProdutoRow): Produto {
  return {
    id: row.id,
    estabId: row.estab_id,
    nome: row.nome,
    tipoProduto: normalizeTipoProduto(row.tipo_produto),
    descricao: row.descricao ?? null,
    rendimento: normalizeNullableNumeric(row.rendimento),
    unidadeRendimento: row.unidade_rendimento ?? null,
    status: normalizeProdutoStatus(row.status),
    obs: row.obs ?? null,
    custoEmbalagem: Math.max(0, asNumber(row.custo_embalagem, 0)),
    custoMaoObra: Math.max(0, asNumber(row.custo_mao_obra, 0)),
    custoEnergia: Math.max(0, asNumber(row.custo_energia, 0)),
    custoCalculado: normalizeNullableNumeric(row.custo_calculado),
    precoSugerido: normalizeNullableNumeric(row.preco_sugerido),
    precoConfirmado: normalizeNullableNumeric(row.preco_confirmado),
    registroSim: row.registro_sim ?? null,
    linguicaSubtipo: normalizeSubtipoLinguica(row.linguica_subtipo),
    linguicaTipoEspecial: normalizeTipoEspecialLinguica(row.linguica_tipo_especial),
    // Onda §60: coluna nova da migração 028 — linhas de antes dela
    // não têm a coluna; `?? null` cobre null e coluna ausente.
    produtoPadraoId: row.produto_padrao_id ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function toProdutoRow(input: ProdutoInput): ProdutoRow {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    estab_id: input.estabId,
    nome: input.nome.trim(),
    tipo_produto: normalizeTipoProduto(input.tipoProduto ?? null),
    descricao: asNullableString(input.descricao),
    rendimento:
      input.rendimento === null || input.rendimento === undefined
        ? null
        : asNumber(input.rendimento, 0),
    unidade_rendimento: asNullableString(input.unidadeRendimento),
    status: normalizeProdutoStatus(input.status),
    obs: asNullableString(input.obs),
    custo_embalagem: Math.max(0, asNumber(input.custoEmbalagem ?? 0, 0)),
    custo_mao_obra: Math.max(0, asNumber(input.custoMaoObra ?? 0, 0)),
    custo_energia: Math.max(0, asNumber(input.custoEnergia ?? 0, 0)),
    custo_calculado: normalizeNullableNumeric(input.custoCalculado ?? null),
    preco_sugerido: normalizeNullableNumeric(input.precoSugerido ?? null),
    preco_confirmado: normalizeNullableNumeric(input.precoConfirmado ?? null),
    registro_sim: asNullableString(input.registroSim ?? null),
    linguica_subtipo: normalizeSubtipoLinguica(input.linguicaSubtipo ?? null),
    linguica_tipo_especial: normalizeTipoEspecialLinguica(input.linguicaTipoEspecial ?? null),
    // Onda §60: vínculo opcional com o catálogo — null = sem
    // produto-padrão / não regulamentado.
    produto_padrao_id: input.produtoPadraoId?.trim() || null,
    criado_em: now,
    atualizado_em: now,
  };
}

export function mapProdutoInsumo(row: ProdutoInsumoRow): ProdutoInsumo {
  return {
    id: row.id,
    produtoId: row.produto_id,
    insumoId: row.insumo_id,
    quantidadeBruta: asNumber(row.quantidade_bruta, 0),
    quantidadeLiquida: asNumber(row.quantidade_liquida, 0),
    fatorCorrecao: Math.max(1, asNumber(row.fator_correcao, 1)),
    ordem: Math.max(0, Math.round(asNumber(row.ordem, 0))),
    obs: row.obs ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function toProdutoInsumoRow(input: ProdutoInsumoInput): ProdutoInsumoRow {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    produto_id: input.produtoId,
    insumo_id: input.insumoId,
    quantidade_bruta: asNumber(input.quantidadeBruta, 0),
    quantidade_liquida: asNumber(input.quantidadeLiquida, 0),
    fator_correcao: Math.max(1, asNumber(input.fatorCorrecao, 1)),
    ordem: Math.max(0, Math.round(asNumber(input.ordem, 0))),
    obs: asNullableString(input.obs),
    criado_em: now,
    atualizado_em: now,
  };
}

// ============================================================================
// ONDA 3C — Rotulagem (migração 013)
// CONTRATO (v1.5) §3 regras 7 e 10; §8; PLANO-ONDA3 §3.3;
// DECISOES-ONDA2 §29 (Q1, Q4, Q5, Q6, Q13). Tipos do trabalhador 1
// (domain.ts); lógica pura em rotulagemLogic.ts; dados normativos em
// dadosRotulagem.ts.
// Regras que estes mappers carregam:
//   - nutrição achatada: 12 colunas nut_* (numeric, nullable) ↔
//     `NutricaoPor100g`; null = dado ausente na fonte (nunca 0
//     inventado) — por isso `mapNutricaoRowToApp` devolve null
//     quando as 12 colunas são null, e preserva os nulls parciais
//     nos demais casos (ex.: pimenta: tudo null; alho: açúcares
//     totais null, resto preenchido);
//   - `alergenicos`: só os 18 ids do Anexo III da RDC 727/2022
//     passam; valor desconhecido é descartado (nunca inventado);
//     null no banco vira [] no app;
//   - `Rotulo`: tabela_nutricional, lupa e instrucoes_preparo são
//     JSON passado direto (o snapshot já vem calculado da tela);
//     `status` só aceita 'rascunho' | 'revisado' | 'aprovado'
//     (qualquer outro valor vira 'rascunho' — nada é aprovado sem
//     a RT); `porcao_origem` só aceita 'anexo-v' | 'manual'.
// ============================================================================

// Os 18 ids do Anexo III da RDC 727/2022 (domain.ts — union
// `Alergenico`; nomes completos em dadosRotulagem.ts).
const VALID_ALERGENICOS = new Set<string>([
  'trigo-centeio-cevada-aveia',
  'crustaceos',
  'ovos',
  'peixes',
  'amendoim',
  'soja',
  'leites',
  'amendoa',
  'avelas',
  'castanha-de-caju',
  'castanha-do-brasil',
  'macadamias',
  'nozes',
  'pecas',
  'pistaches',
  'pinoli',
  'castanhas',
  'latex-natural',
]);

function normalizeAlergenicos(val: unknown): Alergenico[] {
  if (!Array.isArray(val)) return [];
  const out: Alergenico[] = [];
  for (const item of val) {
    if (typeof item === 'string' && VALID_ALERGENICOS.has(item.trim())) {
      const id = item.trim() as Alergenico;
      if (!out.includes(id)) out.push(id);
    }
  }
  return out;
}

function mapNutricaoRowToApp(row: InsumoRow): NutricaoPor100g | null {
  const nutricao: NutricaoPor100g = {
    energiaKcal: normalizeNullableNumeric(row.nut_energia_kcal),
    carboidratos: normalizeNullableNumeric(row.nut_carboidratos),
    acucaresTotais: normalizeNullableNumeric(row.nut_acucares_totais),
    acucaresAdicionados: normalizeNullableNumeric(row.nut_acucares_adicionados),
    proteinas: normalizeNullableNumeric(row.nut_proteinas),
    gordurasTotais: normalizeNullableNumeric(row.nut_gorduras_totais),
    gordurasSaturadas: normalizeNullableNumeric(row.nut_gorduras_saturadas),
    gordurasTrans: normalizeNullableNumeric(row.nut_gorduras_trans),
    fibras: normalizeNullableNumeric(row.nut_fibra),
    sodio: normalizeNullableNumeric(row.nut_sodio_mg),
    umidade: normalizeNullableNumeric(row.nut_umidade),
    calcio: normalizeNullableNumeric(row.nut_calcio_mg),
  };
  // Tudo null = sem dado nutricional na fonte (ex.: pimenta, ausente
  // na TACO) → null, não um objeto de zeros.
  const temAlgumValor = Object.values(nutricao).some((v) => v !== null);
  return temAlgumValor ? nutricao : null;
}

function toNutricaoRow(nutricao: NutricaoPor100g | null): {
  nut_energia_kcal: number | null;
  nut_carboidratos: number | null;
  nut_acucares_totais: number | null;
  nut_acucares_adicionados: number | null;
  nut_proteinas: number | null;
  nut_gorduras_totais: number | null;
  nut_gorduras_saturadas: number | null;
  nut_gorduras_trans: number | null;
  nut_fibra: number | null;
  nut_sodio_mg: number | null;
  nut_umidade: number | null;
  nut_calcio_mg: number | null;
} {
  return {
    nut_energia_kcal: normalizeNullableNumeric(nutricao?.energiaKcal ?? null),
    nut_carboidratos: normalizeNullableNumeric(nutricao?.carboidratos ?? null),
    nut_acucares_totais: normalizeNullableNumeric(nutricao?.acucaresTotais ?? null),
    nut_acucares_adicionados: normalizeNullableNumeric(
      nutricao?.acucaresAdicionados ?? null
    ),
    nut_proteinas: normalizeNullableNumeric(nutricao?.proteinas ?? null),
    nut_gorduras_totais: normalizeNullableNumeric(nutricao?.gordurasTotais ?? null),
    nut_gorduras_saturadas: normalizeNullableNumeric(
      nutricao?.gordurasSaturadas ?? null
    ),
    nut_gorduras_trans: normalizeNullableNumeric(nutricao?.gordurasTrans ?? null),
    nut_fibra: normalizeNullableNumeric(nutricao?.fibras ?? null),
    nut_sodio_mg: normalizeNullableNumeric(nutricao?.sodio ?? null),
    nut_umidade: normalizeNullableNumeric(nutricao?.umidade ?? null),
    nut_calcio_mg: normalizeNullableNumeric(nutricao?.calcio ?? null),
  };
}

const VALID_ROTULO_STATUSES = new Set<string>(ROTULO_STATUSES);

function normalizeRotuloStatus(val: unknown): RotuloStatus {
  if (typeof val === 'string' && VALID_ROTULO_STATUSES.has(val.trim())) {
    return val.trim() as RotuloStatus;
  }
  return 'rascunho';
}

function normalizePorcaoOrigem(val: unknown): 'anexo-v' | 'manual' {
  return val === 'manual' ? 'manual' : 'anexo-v';
}

export function mapRotuloRowToApp(row: RotuloRow): Rotulo {
  return {
    id: row.id,
    produtoId: row.produto_id,
    porcaoGramas: asNumber(row.porcao_gramas, 0),
    porcaoOrigem: normalizePorcaoOrigem(row.porcao_origem),
    porcaoItem: row.porcao_item ?? null,
    tabela: row.tabela_nutricional,
    lupa: row.lupa,
    ingredientesTexto: row.ingredientes_texto ?? '',
    advertenciasTexto: row.advertencias_texto ?? '',
    instrucoesPreparo: Array.isArray(row.instrucoes_preparo)
      ? row.instrucoes_preparo
      : null,
    status: normalizeRotuloStatus(row.status),
    aprovadoPor: row.aprovado_por ?? null,
    aprovadoEm: row.aprovado_em ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapRotuloAppToRow(rotulo: Rotulo): RotuloRow {
  return {
    id: rotulo.id,
    produto_id: rotulo.produtoId,
    porcao_gramas: rotulo.porcaoGramas,
    porcao_origem: normalizePorcaoOrigem(rotulo.porcaoOrigem),
    porcao_item: asNullableString(rotulo.porcaoItem),
    tabela_nutricional: rotulo.tabela,
    lupa: rotulo.lupa,
    ingredientes_texto: rotulo.ingredientesTexto,
    advertencias_texto: rotulo.advertenciasTexto,
    instrucoes_preparo: Array.isArray(rotulo.instrucoesPreparo)
      ? rotulo.instrucoesPreparo
      : null,
    status: normalizeRotuloStatus(rotulo.status),
    aprovado_por: asNullableString(rotulo.aprovadoPor),
    aprovado_em: rotulo.aprovadoEm ?? null,
    criado_em: rotulo.criadoEm,
    atualizado_em: rotulo.atualizadoEm,
  };
}

// ============================================================================
// ONDA 3D — Treinamentos (migração 014)
// PLANO-ONDA3 §3.4; DECISOES-ONDA2 §29 (Q10). Os tipos de app
// (Treinamento/TreinamentoLicao/TreinamentoProgresso) vivem em
// ../types/domain.ts; os tipos de linha (Row) vivem aqui — o domain.ts
// não é editável por este trabalhador. `conteudo` (jsonb) guarda o
// array de lições em blocos; o banco só persiste, nunca interpreta.
// ============================================================================

export interface TreinamentoRow {
  id: string;
  titulo: string;
  descricao: string | null;
  conteudo: unknown;
  ordem: number;
  ativo: boolean;
  criado_em: string;
  atualizado_em: string;
}

export interface TreinamentoProgressoRow {
  id: string;
  treinamento_id: string;
  licao_id: string;
  estab_id: string | null;
  concluido_em: string;
  por: string;
}

/**
 * Normaliza o `conteudo` jsonb de `treinamentos` para o array de
 * lições do app. Conteúdo fora do formato (não-array, lição sem id
 * ou sem título) é descartado em vez de quebrar a tela — o dado
 * gravado continua intacto no banco.
 */
export function normalizeTreinamentoLicoes(val: unknown): TreinamentoLicao[] {
  if (!Array.isArray(val)) return [];
  const licoes: TreinamentoLicao[] = [];
  for (const raw of val) {
    if (typeof raw !== 'object' || raw === null) continue;
    const item = raw as Record<string, unknown>;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const titulo = typeof item.titulo === 'string' ? item.titulo.trim() : '';
    if (!id || !titulo) continue;
    licoes.push({
      id,
      titulo,
      ordem: typeof item.ordem === 'number' && Number.isFinite(item.ordem)
        ? item.ordem
        : licoes.length,
      paragrafos: Array.isArray(item.paragrafos)
        ? item.paragrafos.filter(
            (p): p is string => typeof p === 'string' && p.trim().length > 0
          )
        : [],
    });
  }
  return licoes.sort((a, b) => a.ordem - b.ordem);
}

export function mapTreinamentoRowToApp(row: TreinamentoRow): Treinamento {
  return {
    id: row.id,
    titulo: row.titulo,
    descricao: row.descricao ?? '',
    ordem: typeof row.ordem === 'number' && Number.isFinite(row.ordem)
      ? row.ordem
      : 0,
    ativo: row.ativo !== false,
    licoes: normalizeTreinamentoLicoes(row.conteudo),
  };
}

// Não há mapper app→row para Treinamento: a v1 só LÊ treinamentos
// do Supabase (o conteúdo piloto é semeado no modo demonstração e o
// cadastro de novos módulos fica para depois) — nada inventa
// criado_em/atualizado_em aqui.

export function mapTreinamentoProgressoRowToApp(
  row: TreinamentoProgressoRow
): TreinamentoProgresso {
  return {
    id: row.id,
    treinamentoId: row.treinamento_id,
    licaoId: row.licao_id,
    estabId: row.estab_id ?? null,
    concluidoEm: row.concluido_em,
    por: row.por,
  };
}

export function mapTreinamentoProgressoAppToRow(
  progresso: TreinamentoProgresso
): TreinamentoProgressoRow {
  return {
    id: progresso.id,
    treinamento_id: progresso.treinamentoId,
    licao_id: progresso.licaoId,
    estab_id: asNullableString(progresso.estabId),
    concluido_em: progresso.concluidoEm,
    por: progresso.por,
  };
}

// ============================================================================
// Onda §63 — Assistente v1 + "Anexe" universal (migração 029).
// Defaults seguros para valor fora do enum: recebido desconhecido vira
// 'a_revisar' (aguarda a RT — nunca 'arquivado'/'descartado', que
// esconderiam o arquivo); ação desconhecida vira
// 'classificacao_proposta' (o registro genérico de proposta do log
// sombra, sem afirmar confirmação/descarte/expurgo que não houve).
// ============================================================================

const VALID_ASSISTENTE_RECEBIDO_STATUS = new Set<string>([
  'recebido',
  'a_revisar',
  'arquivado',
  'descartado',
]);
const VALID_ASSISTENTE_ACAO_TIPO = new Set<string>([
  'anexo_recebido',
  'plano_proposto',
  'plano_confirmado',
  'plano_descartado',
  'expurgo',
  'limpeza_descartados',
  'classificacao_proposta',
]);

function normalizeAssistenteRecebidoStatus(
  val: unknown
): AssistenteRecebidoStatus {
  if (typeof val === 'string' && VALID_ASSISTENTE_RECEBIDO_STATUS.has(val.trim())) {
    return val.trim() as AssistenteRecebidoStatus;
  }
  return 'a_revisar';
}

function normalizeAssistenteAcaoTipo(val: unknown): AssistenteAcaoTipo {
  if (typeof val === 'string' && VALID_ASSISTENTE_ACAO_TIPO.has(val.trim())) {
    return val.trim() as AssistenteAcaoTipo;
  }
  return 'classificacao_proposta';
}

export function mapAssistenteRecebidoRowToApp(
  row: AssistenteRecebidoRow
): AssistenteRecebido {
  return {
    id: row.id,
    estabId: row.estab_id ?? null,
    nome: row.nome,
    tipo: row.tipo ?? null,
    tamanho: normalizeNullableNumeric(row.tamanho) ?? 0,
    assetId: row.asset_id ?? '',
    status: normalizeAssistenteRecebidoStatus(row.status),
    classificacaoSugerida: row.classificacao_sugerida ?? null,
    confianca: normalizeNullableNumeric(row.confianca),
    motivo: row.motivo ?? null,
    validadeSugerida: normalizeDateOnly(row.validade_sugerida),
    pastaSugerida: row.pasta_sugerida ?? null,
    ehAso: row.eh_aso === true,
    anexoId: row.anexo_id ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapAssistenteRecebidoAppToRow(
  item: AssistenteRecebido
): AssistenteRecebidoRow {
  return {
    id: item.id,
    estab_id: asNullableString(item.estabId),
    nome: item.nome,
    tipo: asNullableString(item.tipo),
    tamanho: item.tamanho,
    asset_id: item.assetId,
    status: normalizeAssistenteRecebidoStatus(item.status),
    classificacao_sugerida: asNullableString(item.classificacaoSugerida),
    confianca: item.confianca,
    motivo: asNullableString(item.motivo),
    validade_sugerida: normalizeDateOnly(item.validadeSugerida),
    pasta_sugerida: asNullableString(item.pastaSugerida),
    eh_aso: item.ehAso === true,
    anexo_id: asNullableString(item.anexoId),
    criado_em: item.criadoEm,
    atualizado_em: item.atualizadoEm,
  };
}

export function mapAssistenteAcaoRowToApp(
  row: AssistenteAcaoRow
): AssistenteAcao {
  return {
    id: row.id,
    recebidoId: row.recebido_id ?? null,
    estabId: row.estab_id ?? null,
    tipoAcao: normalizeAssistenteAcaoTipo(row.tipo_acao),
    tipoDocumento: row.tipo_documento ?? null,
    camposChecados: Array.isArray(row.campos_checados)
      ? row.campos_checados.filter(
          (campo): campo is string => typeof campo === 'string'
        )
      : [],
    score: normalizeNullableNumeric(row.score),
    decisao: row.decisao,
    criadoEm: row.criado_em,
  };
}

export function mapAssistenteAcaoAppToRow(
  item: AssistenteAcao
): AssistenteAcaoRow {
  return {
    id: item.id,
    recebido_id: asNullableString(item.recebidoId),
    estab_id: asNullableString(item.estabId),
    tipo_acao: normalizeAssistenteAcaoTipo(item.tipoAcao),
    tipo_documento: asNullableString(item.tipoDocumento),
    campos_checados: [...item.camposChecados],
    score: item.score,
    decisao: item.decisao,
    criado_em: item.criadoEm,
  };
}

// Onda §75 — operação do dia a dia (migração 036).
export function mapOperacaoRowToApp(row: OperacaoRegistroRow): OperacaoRegistro {
  return {
    id: row.id,
    estabId: row.estab_id,
    tipo: row.tipo as OperacaoTipo,
    titulo: row.titulo,
    dados: row.dados ?? {},
    vencimento: row.vencimento,
    ativo: row.ativo,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapOperacaoAppToRow(r: OperacaoRegistro): OperacaoRegistroRow {
  return {
    id: r.id,
    estab_id: r.estabId,
    tipo: r.tipo,
    titulo: r.titulo,
    dados: r.dados,
    vencimento: r.vencimento,
    ativo: r.ativo,
    criado_em: r.criadoEm,
    atualizado_em: r.atualizadoEm,
  };
}

// Onda §76 — auditorias (migração 038).
export function mapAuditoriaRowToApp(row: AuditoriaRow): Auditoria {
  return {
    id: row.id,
    estabId: row.estab_id,
    auditadoNome: row.auditado_nome,
    tipo: row.tipo as AuditoriaTipo,
    esquema: row.esquema,
    versaoNorma: row.versao_norma ?? null,
    auditoraNome: row.auditora_nome ?? null,
    auditoraRegistro: row.auditora_registro ?? null,
    metodologiaMarcada: Array.isArray(row.metodologia_marcada) ? row.metodologia_marcada : [],
    templateId: row.template_id,
    dataCampo: row.data_campo,
    dataRelatorio: row.data_relatorio,
    local: row.local,
    cidade: row.cidade,
    contato: row.contato,
    escopo: row.escopo,
    status: row.status as AuditoriaStatus,
    itens: Array.isArray(row.itens) ? row.itens : [],
    achados: Array.isArray(row.achados) ? row.achados : [],
    ativo: row.ativo,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

export function mapAuditoriaAppToRow(a: Auditoria): AuditoriaRow {
  return {
    id: a.id,
    estab_id: a.estabId,
    auditado_nome: a.auditadoNome,
    tipo: a.tipo,
    esquema: a.esquema,
    // §78: só envia a coluna da migração 040 quando há versão fixada.
    ...(a.versaoNorma ? { versao_norma: a.versaoNorma } : {}),
    ...(a.auditoraNome ? { auditora_nome: a.auditoraNome } : {}),
    ...(a.auditoraRegistro ? { auditora_registro: a.auditoraRegistro } : {}),
    ...(a.metodologiaMarcada?.length ? { metodologia_marcada: a.metodologiaMarcada } : {}),
    template_id: a.templateId,
    data_campo: a.dataCampo,
    data_relatorio: a.dataRelatorio,
    local: a.local,
    cidade: a.cidade,
    contato: a.contato,
    escopo: a.escopo,
    status: a.status,
    itens: a.itens,
    achados: a.achados,
    ativo: a.ativo,
    criado_em: a.criadoEm,
    atualizado_em: a.atualizadoEm,
  };
}
