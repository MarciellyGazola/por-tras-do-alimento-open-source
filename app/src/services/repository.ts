import {
  type Agenda,
  type AgendaInput,
  type AgendaRow,
  type Anexo,
  type AnexoRow,
  type ArredondamentoProduto,
  type AssistenteAcao,
  type AssistenteAcaoRow,
  type AssistenteRecebido,
  type AssistenteRecebidoRow,
  type Art,
  type ArtInput,
  type ArtRow,
  type Caso,
  type CasoInput,
  type CasoRow,
  type ChecklistItem,
  type ChecklistRow,
  type ChecklistSetor,
  type ChecklistSetorInput,
  type ChecklistSetorRow,
  type ChecklistStatus,
  type ContadoresRow,
  type Doc,
  type DocInput,
  type DocRow,
  type DocStatus,
  type Estab,
  type EstabCnpjConflict,
  type EstabInput,
  type EstabRow,
  type Exigencia,
  type ExigenciaOrigem,
  type ExigenciaRow,
  type ExigenciaStatus,
  type Financeiro,
  type FinanceiroInput,
  type FinanceiroRow,
  type FonteLeitura,
  type Insumo,
  type InsumoInput,
  type InsumoRow,
  type Modelo,
  type ModeloRow,
  type MonitorNorma,
  type MonitorStatus,
  type Pac,
  type PacInput,
  type PacRow,
  type OrigemTem,
  type Auditoria,
  type AuditoriaInput,
  type AuditoriaRow,
  type OperacaoRegistro,
  type OperacaoRegistroInput,
  type OperacaoRegistroRow,
  type Perigo,
  type PerigoInput,
  type PerigoRow,
  type PortfolioItem,
  type Preco,
  type Produto,
  type ProdutoInput,
  type ProdutoInsumo,
  type ProdutoInsumoInput,
  type ProdutoInsumoRow,
  type ProdutoPadrao,
  type ProdutoPadraoRow,
  type ProdutoRow,
  type ReferenciaTemperaturaRow,
  type Resposta,
  type RespostaInput,
  type RespostaRow,
  type RevisaoClassificacao,
  type RevisaoClassificacaoRow,
  type Rotina,
  type RotinaInput,
  type RotinaRow,
  type Rotulo,
  type RotuloRow,
  type StorageAuditItem,
  type StorageAuditReport,
  type StorageObjectSummary,
  type StatusFonte,
  type TempReferenciaLocal,
  type Tempo,
  type TempoInput,
  type TempoRow,
  type Treinamento,
  type TreinamentoProgresso,
  type Verificacao,
  type VerificacaoEficacia,
  type VerificacaoEficaciaInput,
  type VerificacaoEficaciaRow,
  type VerificacaoResultado,
  type Versao,
  type VersaoRow,
  type Visita,
  type VisitaInput,
  type VisitaRow,
} from '../types/domain';
import { findDuplicateCnpj, formatCnpj, validateCnpj } from '../utils/cnpj';
import {
  assertExigenciaTransition,
  assertRespostaTransition,
  canEditResposta,
  canMarcarExigenciaRespondida,
} from '../utils/exigencias';
import { sanitizeFileName } from '../utils/format';
import { reverterChecklistItemAposExcluirAnexo } from '../utils/checklist';
import {
  calculateVisitaMetrics,
  clearLegacyBrowserTempReferencias,
  isMissingReferenciasTableError,
  isMissingTableErrorFor,
  isMissingVisitasTableError,
  prepareLocalReferenciasForMigration,
  readLegacyBrowserTempReferencias,
  resolveReferenciasLoadResult,
  TEMP_REFERENCIAS_PADRAO,
} from '../utils/visitaRules';
import {
  buildSampleImageDataUrl,
  buildSamplePdfBlobUrl,
  createDemoSeedData,
} from './demoData';
import { DEMO_PRODUTOS_PADRAO } from './demoProdutosPadrao';
import { DEMO_PERIGOS } from './demoPerigos';
import {
  maiorNumeroReciboNoAno,
  proximoNumeroRecibo,
  validarFinanceiroInput,
} from './financeiroLogic';
import { calcularFC } from './fichaTecnicaLogic';
import { validarOperacaoInput } from './operacaoLogic';
import { validarAuditoriaInput } from './auditoriasLogic';
import { validarCnae, validarTreinamentoMinistrado } from './dossieLogic';
import { buscarTodasPaginas } from './paginacao';
import { calcularPrazoVerificacao } from './similaridadeRnc';
import {
  criarDeduplicadorLogLeitura,
  montarRegistroLogLeitura,
} from './logLeituraLogic';
import { validateArtInput, validatePacInput } from './artLogic';
import {
  CRITICIDADES,
  FONTES_NUTRICIONAIS,
  INSUMO_UNIDADES,
  PERIGO_AREAS,
  PERIGO_CATEGORIAS,
  PRODUTO_STATUSES,
  TIPOS_DESVIO,
  VERIFICACAO_EFICACIA_RESULTADOS,
} from '../types/domain';
import {
  mapAgendaAppToRow,
  mapAssistenteAcaoAppToRow,
  mapAssistenteAcaoRowToApp,
  mapAssistenteRecebidoAppToRow,
  mapAssistenteRecebidoRowToApp,
  mapAgendaRowToApp,
  mapAnexoAppToRow,
  mapAnexoRowToApp,
  mapArtAppToRow,
  mapArtRowToApp,
  mapCasoAppToRow,
  mapCasoRowToApp,
  mapChecklistAppToRow,
  mapChecklistRowToApp,
  mapChecklistSetorAppToRow,
  mapChecklistSetorRowToApp,
  mapDocAppToRow,
  mapDocRowToApp,
  mapEstabAppToRow,
  mapEstabRowToApp,
  mapExigenciaAppToRow,
  mapExigenciaRowToApp,
  mapFinanceiroAppToRow,
  mapFinanceiroRowToApp,
  mapInsumo,
  mapModeloRowToApp,
  mapAuditoriaAppToRow,
  mapAuditoriaRowToApp,
  mapOperacaoAppToRow,
  mapOperacaoRowToApp,
  mapMonitorNorma,
  mapPacAppToRow,
  mapPacRowToApp,
  mapPerigoAppToRow,
  mapPerigoRowToApp,
  mapPortfolioItem,
  mapPreco,
  mapProduto,
  mapProdutoInsumo,
  mapProdutoPadrao,
  mapReferenciaTemperaturaAppToRow,
  mapReferenciaTemperaturaRowToApp,
  mapRespostaAppToRow,
  mapRespostaRowToApp,
  mapRevisaoClassificacaoAppToRow,
  mapRevisaoClassificacaoRowToApp,
  mapRotuloAppToRow,
  mapRotuloRowToApp,
  mapRotinaAppToRow,
  mapRotinaRowToApp,
  mapTempoAppToRow,
  mapTempoRowToApp,
  mapTreinamentoProgressoAppToRow,
  mapTreinamentoProgressoRowToApp,
  mapTreinamentoRowToApp,
  mapVerificacao,
  mapVerificacaoEficaciaAppToRow,
  mapVerificacaoEficaciaRowToApp,
  mapVersaoAppToRow,
  mapVersaoRowToApp,
  mapVisitaAppToRow,
  mapVisitaRowToApp,
  mergeRecordsById,
  normalizarCaso,
  normalizarNc,
  normalizarPerigo,
  resolveEstabCnpjConflicts,
  toInsumoRow,
  toProdutoInsumoRow,
  toProdutoRow,
  type ParsedBackupV17,
  type TreinamentoProgressoRow,
  type TreinamentoRow,
} from './mappers';
import { proximaVersao } from '../utils/docxGenerator';
import {
  ehErroColunaAssinaturaAusente,
  MIGRACAO_059_MSG,
  normalizarAssinaturaVisita,
  validarAssinaturaVisita,
} from './nc5w2hAssinaturaLogic';
import {
  STORAGE_BUCKET_ANEXOS,
  STORAGE_BUCKET_EXIGENCIAS,
  supabase,
} from './supabaseClient';

export interface UploadAnexoParams {
  estabId: string;
  pasta: string;
  nome: string;
  validade: string | null;
  obs: string | null;
  file: File;
}

export interface UpdateAnexoMetaParams {
  id: string;
  nome: string;
  pasta: string;
  validade: string | null;
  obs: string | null;
}

export interface UploadExigenciaParams {
  estabId: string;
  origem: ExigenciaOrigem;
  numero: string | null;
  titulo: string | null;
  prazo: string | null;
  dataRecebimento: string | null;
  obs: string | null;
  file: File;
}

export interface UpdateExigenciaMetaParams {
  id: string;
  origem: ExigenciaOrigem;
  numero: string | null;
  titulo: string | null;
  prazo: string | null;
  dataRecebimento: string | null;
  obs: string | null;
}

export interface MarcarEnviadaResult {
  resposta: Resposta;
  exigencia: Exigencia;
}

export interface SaveChecklistItemParams {
  estabId: string;
  key: string;
  status: ChecklistStatus;
  anexoId: string | null;
  validade: string | null;
  // Auditoria do "tem" (migração 011 — CONTRATO §3 regra 1). Ver
  // resolveOrigemTemAoSalvar: se status='tem' e origemTem não for
  // informado, usa 'confirmado_rt' (marcação manual pela RT no painel);
  // se o item já era 'tem' e os campos não forem informados, preserva
  // os valores atuais; se status != 'tem', os três são zerados.
  origemTem?: OrigemTem | null;
  temEm?: string | null;
  temArquivoId?: string | null;
}

// Cobertura do loadAll (achado 17 — integração entre abas): os dois
// repositórios devolvem EXATAMENTE os mesmos campos. Itens da ficha
// (produtoItens) e rótulos NÃO fazem parte do loadAll em nenhum dos
// dois — são carga preguiçosa por produto nos dois (loadProdutoInsumos
// / loadRotulos), porque um loadAll com todos os produtos traria o
// banco inteiro. O seed do demo já inclui produtoInsumos/rotulos no
// estado local, mas só o que o loadAll devolve é o que o App usa na
// abertura; não há divergência de cobertura a padronizar.
export interface LoadAllResult {
  estab: Estab[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  visitas: Visita[];
  referenciasTemperatura: TempReferenciaLocal[];
  visitasTableMissing?: boolean;
  referenciasTableMissing?: boolean;
  // Classificação de conteúdo do checklist (migração 011): fila de
  // "a revisar" + extras por ramo. No Supabase, carga tolerante a
  // tabela ausente (array vazio, sem quebrar); no Demo, do estado.
  revisoes: RevisaoClassificacao[];
  checklistSetor: ChecklistSetor[];
  // Assistente v1 + "Anexe" universal (onda §63, migração 029): fila de
  // recebidos + log sombra. No Supabase, carga tolerante a tabela
  // ausente (arrays vazios, sem quebrar — a 029 pode ainda não ter sido
  // aplicada); no Demo, do estado (estados antigos sem os campos
  // ganham [] por fallback).
  recebidos: AssistenteRecebido[];
  acoes: AssistenteAcao[];
}

/** Patch editável de um recebido do "Anexe" (onda §63). Nome/tipo/
 *  tamanho/criadoEm nunca mudam depois do recebimento. */
export type AssistenteRecebidoPatch = Partial<
  Pick<
    AssistenteRecebido,
    | 'estabId'
    | 'status'
    | 'classificacaoSugerida'
    | 'confianca'
    | 'motivo'
    | 'validadeSugerida'
    | 'pastaSugerida'
    | 'ehAso'
    | 'anexoId'
    | 'assetId'
  >
>;

export interface LoadFinanceiroResult {
  financeiro: Financeiro[];
  agenda: Agenda[];
  rotinas: Rotina[];
  tempo: Tempo[];
  contadorRecibos: number;
  financeiroTableMissing: boolean;
}

export interface ImportSummary {
  replaceExisting: boolean;
  estabCount: number;
  estabImported: number;
  estabReplaced: number;
  estabKept: number;
  estabCnpjConflicts: EstabCnpjConflict[];
  anexosCount: number;
  anexosImported: number;
  anexosReplaced: number;
  anexosKept: number;
  checklistCount: number;
  checklistImported: number;
  checklistReplaced: number;
  checklistKept: number;
  visitasCount: number;
  visitasImported: number;
  visitasReplaced: number;
  visitasKept: number;
  legacyBlobAnexosCount: number;
}

export interface AppRepository {
  readonly mode: 'supabase' | 'demo';
  loadAll(): Promise<LoadAllResult>;
  createEstab(input: EstabInput, existing: Estab[]): Promise<Estab>;
  updateEstab(id: string, input: EstabInput, existing: Estab[]): Promise<Estab>;
  setEstabArquivado(estab: Estab, arquivado: boolean): Promise<Estab>;
  uploadAnexo(params: UploadAnexoParams): Promise<Anexo>;
  updateAnexoMeta(params: UpdateAnexoMetaParams): Promise<Anexo>;
  deleteAnexo(anexo: Anexo): Promise<void>;
  getAnexoViewUrl(anexo: Anexo, estabNome?: string): Promise<string | null>;
  saveChecklistItem(params: SaveChecklistItemParams): Promise<ChecklistItem>;
  createVisita(input: VisitaInput): Promise<Visita>;
  updateVisita(id: string, input: VisitaInput): Promise<Visita>;
  deleteVisita(id: string): Promise<void>;
  saveReferenciaTemperatura(ref: TempReferenciaLocal): Promise<TempReferenciaLocal>;
  importBackup(parsed: ParsedBackupV17, replaceExisting?: boolean): Promise<ImportSummary>;
  auditStorage(estabs: Estab[], anexos: Anexo[]): Promise<StorageAuditReport>;
  // --- Módulo SIM: exigências e respostas (migração 002) ---
  loadExigencias(): Promise<{ exigencias: Exigencia[]; respostas: Resposta[] }>;
  uploadExigencia(params: UploadExigenciaParams): Promise<Exigencia>;
  updateExigenciaMeta(params: UpdateExigenciaMetaParams): Promise<Exigencia>;
  setExigenciaStatus(id: string, status: ExigenciaStatus): Promise<Exigencia>;
  createResposta(
    exigenciaId: string,
    input: RespostaInput,
    geradaPor?: string
  ): Promise<Resposta>;
  updateRespostaMinuta(id: string, input: RespostaInput): Promise<Resposta>;
  aprovarResposta(id: string, aprovadoPor: string): Promise<Resposta>;
  marcarRespostaEnviada(id: string): Promise<MarcarEnviadaResult>;
  getExigenciaFileUrl(exigencia: Exigencia, estabNome?: string): Promise<string | null>;
  resetDemoData?(): Promise<
    LoadAllResult & {
      exigencias: Exigencia[];
      respostas: Resposta[];
      modelos: Modelo[];
      docs: Doc[];
      versoes: Versao[];
      casos: Caso[];
      arts: Art[];
      pacs: Pac[];
      insumos: Insumo[];
      produtos: Produto[];
      produtoInsumos: ProdutoInsumo[];
      precos: Preco[];
      monitor: MonitorNorma[];
      verificacoes: Verificacao[];
      portfolio: PortfolioItem[];
      treinamentos: Treinamento[];
      treinamentoProgresso: TreinamentoProgresso[];
    }
  >;
  // --- Bloco 2A: financeiro/recibos, agenda, rotina, tempo (migração 005) ---
  loadFinanceiro(): Promise<LoadFinanceiroResult>;
  createFinanceiro(input: FinanceiroInput): Promise<Financeiro>;
  updateFinanceiro(id: string, input: FinanceiroInput): Promise<Financeiro>;
  marcarFinanceiroPago(id: string, formaPagamento?: string): Promise<Financeiro>;
  createAgenda(input: AgendaInput): Promise<Agenda>;
  updateAgenda(id: string, input: AgendaInput): Promise<Agenda>;
  toggleAgendaFeito(id: string, feito: boolean): Promise<Agenda>;
  createRotina(input: RotinaInput): Promise<Rotina>;
  updateRotina(id: string, input: RotinaInput): Promise<Rotina>;
  createTempo(input: TempoInput): Promise<Tempo>;
  updateTempo(id: string, input: TempoInput): Promise<Tempo>;
  // --- Bloco 2B: modelos, documentos, versões, casos (migração 006) ---
  // O corpo do Doc guarda o texto CRU com os placeholders ({{nome}} etc.);
  // a substituição só acontece na geração do .docx / pré-visualização.
  loadModelos(): Promise<{ modelos: Modelo[]; modelosTableMissing: boolean }>;
  loadDocs(estabId?: string): Promise<Doc[]>;
  createDoc(input: DocInput): Promise<Doc>;
  updateDoc(id: string, patch: UpdateDocPatch): Promise<Doc>;
  loadVersoes(docId: string): Promise<Versao[]>;
  loadCasos(): Promise<Caso[]>;
  // --- Onda §75: operação do dia a dia do cliente (migração 036) ---
  // Coleção única tipada (manipuladores, instrumentos, iscas,
  // fornecedores, lotes, mock recall, contratos recorrentes).
  // Carga tolerante a tabela ausente; sem DELETE (ativo=false).
  loadOperacao(): Promise<{ operacao: OperacaoRegistro[]; operacaoTableMissing: boolean }>;
  createOperacao(input: OperacaoRegistroInput): Promise<OperacaoRegistro>;
  updateOperacao(
    id: string,
    patch: Partial<OperacaoRegistroInput>
  ): Promise<OperacaoRegistro>;
  // --- Onda §76: auditorias (migração 038) ---
  // Externa de esquema / interna BPF / diagnóstico; carga tolerante
  // a tabela ausente; sem DELETE (ativo=false).
  loadAuditorias(): Promise<{ auditorias: Auditoria[]; auditoriasTableMissing: boolean }>;
  createAuditoria(input: AuditoriaInput): Promise<Auditoria>;
  updateAuditoria(id: string, patch: Partial<AuditoriaInput>): Promise<Auditoria>;
  createCaso(input: CasoInput): Promise<Caso>;
  updateCaso(id: string, patch: Partial<CasoInput>): Promise<Caso>;
  // --- Onda §59: RNC inteligente (migração 027) ---
  // Verificação de eficácia é registro (log): só carga + registro, sem
  // edição/exclusão. Perigos: biblioteca semeada na §64 + CRUD básico
  // (criar/editar; sem DELETE; referências/fontes estruturadas).
  loadVerificacoesEficacia(): Promise<VerificacaoEficacia[]>;
  registrarVerificacaoEficacia(
    input: VerificacaoEficaciaInput
  ): Promise<VerificacaoEficacia>;
  loadPerigos(): Promise<{ perigos: Perigo[]; perigosTableMissing: boolean }>;
  createPerigo(input: PerigoInput): Promise<Perigo>;
  updatePerigo(id: string, patch: Partial<PerigoInput>): Promise<Perigo>;
  // --- Onda §60: catálogo de produtos padrão (migração 028) ---
  // Só leitura (a tabela de referência só muda por migração). O
  // interruptor demo↔Supabase é o mesmo das demais cargas: sem login
  // (demo) lê o seed; autenticado lê o Supabase.
  loadProdutosPadrao(): Promise<{
    produtosPadrao: ProdutoPadrao[];
    produtosPadraoTableMissing: boolean;
  }>;
  // --- Bloco 2B: ARTs e PACs (migração 006) ---
  // ART: `numero` fica null enquanto rascunho — o número só existe depois
  // de emitida, preenchido pela RT; nunca inventar número de ART.
  loadArts(estabId?: string): Promise<{ arts: Art[]; artsTableMissing: boolean }>;
  createArt(input: ArtInput): Promise<Art>;
  updateArt(id: string, patch: Partial<ArtInput>): Promise<Art>;
  loadPacs(estabId?: string): Promise<{ pacs: Pac[]; pacsTableMissing: boolean }>;
  createPac(input: PacInput): Promise<Pac>;
  updatePac(id: string, patch: Partial<PacInput>): Promise<Pac>;
  // --- Onda 3A: insumos, produtos (fichas técnicas) e composição (migração 009) ---
  // CONTRATO §3 regra 10 e §7 (`insumos`, `produtos`, `produto_insumos`);
  // PLANO-ONDA3.md §3.1; DECISOES-ONDA2.md §29 (Rodada 5: o custo usa a
  // quantidade BRUTA; FC = bruta ÷ líquida, ≥ 1).
  // - `insumos.estab_id` é nullable: insumo genérico da RT (sem cliente).
  //   Ao filtrar por cliente, voltam os insumos do cliente + os genéricos.
  // - A fonte nutricional vem do insumo, não é digitada na ficha.
  // - `produto_insumos.fator_correcao` é derivado: sempre recalculado
  //   com calcularFC(bruta, líquida) antes de gravar.
  // Sem DELETE em nenhum dos três módulos. Carga tolerante a tabela
  // ausente, mesmo padrão dos Blocos 2A/2B/2C.
  loadInsumos(estabId?: string): Promise<{ insumos: Insumo[]; insumosTableMissing: boolean }>;
  createInsumo(input: InsumoInput): Promise<Insumo>;
  updateInsumo(id: string, patch: Partial<InsumoInput>): Promise<Insumo>;
  loadProdutos(estabId?: string): Promise<{ produtos: Produto[]; produtosTableMissing: boolean }>;
  createProduto(input: ProdutoInput): Promise<Produto>;
  updateProduto(id: string, patch: Partial<ProdutoInput>): Promise<Produto>;
  loadProdutoInsumos(produtoId: string): Promise<{
    itens: ProdutoInsumo[];
    produtoInsumosTableMissing: boolean;
  }>;
  createProdutoInsumo(input: ProdutoInsumoInput): Promise<ProdutoInsumo>;
  updateProdutoInsumo(
    id: string,
    patch: Partial<ProdutoInsumoInput>
  ): Promise<ProdutoInsumo>;
  // --- Onda 3C: rótulos (migração 013) ---
  // CONTRATO §3 regras 7 e 10; PLANO-ONDA3.md §3.3; DECISOES-ONDA2.md
  // §29 (Q1/Q13). O rótulo é um SNAPSHOT calculado pela tela
  // (rotulagemLogic.ts) — o repositório só persiste, nunca recalcula.
  // Sem DELETE: tirar um rótulo de uso é gerar outro (rascunho), não
  // apagar o registro. Carga tolerante a tabela ausente, mesmo padrão
  // dos Blocos 2A/2B/2C e da 3A.
  loadRotulos(produtoId: string): Promise<{
    rotulos: Rotulo[];
    rotulosTableMissing: boolean;
  }>;
  saveRotulo(rotulo: Rotulo): Promise<Rotulo>;
  // Nenhum rótulo sai como 'aprovado' sem aprovadoPor — mesma regra
  // das respostas do SIM (aprovadoPor vazio lança Error).
  aprovarRotulo(rotuloId: string, aprovadoPor: string): Promise<Rotulo>;
  // --- Classificação de conteúdo do checklist (migração 011) ---
  // CONTRATO §3 regra 1; PLANO-ONDA3.md §4; DECISOES-ONDA2.md §29
  // (Q7: limiar ≥ 0,90; Q8: ASO nunca automática). A fila de "a revisar"
  // é registro permanente (sem DELETE); aceitar marca o checklist como
  // "Tem (confirmado pela RT)" via saveChecklistItem.
  loadRevisoes(estabId?: string): Promise<RevisaoClassificacao[]>;
  createRevisao(input: {
    estabId: string;
    anexoId: string | null;
    classificacaoSugerida: string | null;
    confianca: number | null;
    trechoLido: string | null;
    motivo: string;
    fonteLeitura: FonteLeitura;
  }): Promise<RevisaoClassificacao>;
  decidirRevisao(
    id: string,
    aceitar: boolean,
    decididoPor: string,
    itemKey?: string
  ): Promise<RevisaoClassificacao>;
  loadChecklistSetor(): Promise<ChecklistSetor[]>;
  // Rodada 8 — onda de normas municipais: confirmar um extra por ramo
  // 'a_conferir' (semeado por migração a partir de norma conferida na
  // fonte oficial) como 'confirmado'. Só muda o status da linha — nunca
  // cria, apaga ou reclassifica nada. Espelha decidirRevisao.
  updateChecklistSetor(id: string, status: 'confirmado'): Promise<ChecklistSetor>;
  // Base ampliada — Implementação B (§58): criar um extra por ramo no
  // app (antes só existia leitura + confirmação; a criação era só por
  // migração). Nasce sempre 'a_conferir'; segmento e chave são
  // obrigatórios; duplicata de (segmento, checklistKey) lança erro.
  createChecklistSetor(input: ChecklistSetorInput): Promise<ChecklistSetor>;
  // --- Onda §63: assistente v1 determinístico + "Anexe" universal
  // (migração 029; SEM camada de IA). Autonomia v1: NADA grava
  // automaticamente, nem checklist — o pipeline propõe um plano e a RT
  // confirma. O arquivo recebido vive no bucket privado `anexos` sob
  // `recebidos/` até ser arquivado como Anexo de um cliente; o log
  // sombra (`assistente_acoes`) é append-only e só guarda metadados.
  // Carga tolerante a tabela ausente (029 não aplicada): arrays vazios.
  loadAssistente(): Promise<{
    recebidos: AssistenteRecebido[];
    acoes: AssistenteAcao[];
  }>;
  // Grava o arquivo + o registro 'recebido' ANTES de qualquer leitura
  // (nada se perde se a classificação falhar depois). Se o insert
  // falhar, o asset é removido (rollback) e o erro cita a migração 029
  // quando é tabela ausente.
  receberArquivo(params: {
    file: File;
    nome: string;
  }): Promise<AssistenteRecebido>;
  atualizarRecebido(
    id: string,
    patch: AssistenteRecebidoPatch
  ): Promise<AssistenteRecebido>;
  // Confirmação da RT: o arquivo recebido vira Anexo real do cliente
  // (asset movido para `<estabId>/<anexoId>_<nome>`, padrão de
  // uploadAnexo) e o recebido passa a 'arquivado' com anexoId/assetId
  // finais. Nunca deixa o recebido arquivado sem anexo.
  arquivarRecebido(
    recebido: AssistenteRecebido,
    ajustes: { estabId: string; pasta: string; validade: string | null }
  ): Promise<{ recebido: AssistenteRecebido; anexo: Anexo }>;
  // Só muda o status para 'descartado' — o arquivo fica até a limpeza.
  descartarRecebido(id: string): Promise<AssistenteRecebido>;
  // Expurgo explícito (upload por engano/ASO): remove o asset do bucket
  // E apaga o registro recebido. O log sombra permanece (FK ON DELETE
  // SET NULL na 029; no demo, o vínculo é anulado do mesmo jeito).
  expurgarRecebido(id: string): Promise<void>;
  // Limpeza dos descartados: remove o asset de cada um e limpa o
  // assetId, mantendo o registro descartado (e o log sombra).
  limparDescartados(ids: string[]): Promise<AssistenteRecebido[]>;
  // Log sombra append-only, só metadados. TOLERANTE por desenho: se a
  // tabela não existir (029 não aplicada) — ou qualquer outro erro —
  // NÃO lança (o log sombra nunca pode quebrar o fluxo da RT): devolve
  // um objeto local com id gerado, que simplesmente não persiste.
  registrarAcaoSombra(
    acao: Omit<AssistenteAcao, 'id'>
  ): Promise<AssistenteAcao>;
  // Signed URL de 30 min (Supabase) / padrão demo. Zero URL pública.
  getRecebidoViewUrl(recebido: AssistenteRecebido): Promise<string | null>;
  // --- Onda 3D: treinamentos (migração 014) ---
  // PLANO-ONDA3.md §3.4; DECISOES-ONDA2.md §29 (Q10). Módulos
  // interativos no app, com registro de conclusão por lição. Sem
  // certificado na v1. Sem DELETE: o progresso é registro permanente
  // e o treinamento se desativa (`ativo` = false), não se apaga.
  // - loadTreinamentos retorna TODOS (a página filtra os ativos) e
  //   ordena por `ordem`.
  // - loadProgresso com estabId informado devolve o progresso dele
  //   OU o sem cliente (estab_id null — progresso da própria RT).
  // - concluirLicao é idempotente: se já existir progresso para
  //   treinamento+lição+estabId+por, retorna o existente sem duplicar.
  loadTreinamentos(): Promise<Treinamento[]>;
  loadProgresso(estabId?: string | null): Promise<TreinamentoProgresso[]>;
  concluirLicao(input: {
    treinamentoId: string;
    licaoId: string;
    estabId?: string | null;
    por: string;
  }): Promise<TreinamentoProgresso>;
  // --- Bloco 2C: monitor/verificações, preços e portfólio (migração 007) ---
  // CONTRATO §3 regras 5 (premissas só valem confirmadas), 7 (nada entra
  // sem conferência na fonte oficial), 9 (verificação diária: detectar ×
  // aplicar) e 10 (portfólio sem cliente e sem preço); §7 (`monitor`,
  // `precos`). Sem DELETE em nenhum dos quatro módulos — tirar uma norma
  // do acompanhamento é mudar o status, não apagar o registro.
  loadMonitor(): Promise<{ normas: MonitorNorma[]; monitorTableMissing: boolean }>;
  createMonitorNorma(input: {
    norma: string;
    urlFonte: string | null;
    por: string | null;
  }): Promise<MonitorNorma>;
  updateMonitorNorma(
    id: string,
    patch: {
      urlFonte?: string | null;
      status?: MonitorStatus;
      verificadaEm?: string | null;
      por?: string | null;
      hashConteudo?: string | null;
    }
  ): Promise<MonitorNorma>;
  // --- Verificação diária: estado da fonte (migração 012) ---
  // CONTRATO §3 regra 9 (detectar × aplicar); DECISOES-ONDA2 §29 (Q9
  // ABERTA — o job não está implantado). O job registra aqui o que
  // detectou; NUNCA aplica mudança de status de norma — por isso a
  // assinatura NÃO tem parâmetro de status: atualizar SOMENTE
  // `hashConteudo`, `verificadaEm`, `ultimaTentativa` e `statusFonte`.
  // Mudar o status de uma norma exige aprovação da RT, via
  // updateMonitorNorma (pela tela de Legislação).
  updateMonitorFonte(
    id: string,
    patch: {
      hashConteudo?: string | null;
      verificadaEm?: string | null;
      ultimaTentativa?: string | null;
      statusFonte?: StatusFonte | null;
    }
  ): Promise<MonitorNorma>;
  loadVerificacoes(): Promise<{
    verificacoes: Verificacao[];
    verificacoesTableMissing: boolean;
  }>;
  createVerificacao(input: {
    norma: string;
    resultado: VerificacaoResultado;
    detalhe?: string | null;
    link?: string | null;
    por?: string | null;
  }): Promise<Verificacao>;
  loadPrecos(): Promise<{ precos: Preco[]; precosTableMissing: boolean }>;
  updatePremissas(patch: {
    hora?: number;
    horaDesl?: number;
    horaDoc?: number;
    km?: number;
    margem?: number;
    imposto?: number;
    desconto?: number;
    contato?: string | null;
    confirmadas?: boolean;
  }): Promise<Preco>;
  // --- Onda 3B: premissas de custo/preço do produto (migração 010) ---
  // Mesmo padrão de updatePremissas, mas para o registro único
  // 'premissas_produto' (tipo 'premissas_produto'); arredondamento
  // default 'psicologico-90' (decisão da Marci, DECISOES-ONDA2.md §29).
  updatePremissasProduto(patch: {
    margem?: number;
    imposto?: number;
    arredondamento?: ArredondamentoProduto;
    confirmadas?: boolean;
  }): Promise<Preco>;
  loadPortfolio(): Promise<{
    itens: PortfolioItem[];
    portfolioTableMissing: boolean;
  }>;
  createPortfolioItem(input: {
    titulo: string;
    descricao?: string | null;
    area?: string | null;
    ordem?: number;
  }): Promise<PortfolioItem>;
  updatePortfolioItem(
    id: string,
    patch: {
      titulo?: string;
      descricao?: string | null;
      area?: string | null;
      ordem?: number;
      visivel?: boolean;
    }
  ): Promise<PortfolioItem>;
}

export interface UpdateDocPatch {
  titulo?: string;
  corpo?: string;
  status?: DocStatus;
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const isMissingTableError = isMissingVisitasTableError;

function assertValidEstabInput(input: EstabInput, existing: Estab[], ignoreId?: string): void {
  if (!input.nome.trim()) {
    throw new Error('Informe o nome fantasia ou identificação do cliente.');
  }
  const cnpjCheck = validateCnpj(input.cnpj, false);
  if (!cnpjCheck.valid) {
    throw new Error(cnpjCheck.error ?? 'CNPJ inválido.');
  }
  const cnaeErro = validarCnae(input.cnaePrincipal);
  if (cnaeErro) throw new Error(cnaeErro);
  const dup = findDuplicateCnpj(input.cnpj, existing, ignoreId);
  if (dup) {
    throw new Error(
      `Já existe um cliente cadastrado com este CNPJ (${dup.nome}${dup.arquivado ? ' — Arquivado' : ''}).`
    );
  }
}

// §76 (A7): campos do cadastro estruturado a partir do input.
function camposCadastroEstab(input: EstabInput) {
  return {
    alvaraNumero: input.alvaraNumero?.trim() || null,
    alvaraValidade: input.alvaraValidade?.trim() || null,
    inspecaoTipo: input.inspecaoTipo?.trim() || null,
    inspecaoNumero: input.inspecaoNumero?.trim() || null,
    cnaePrincipal: input.cnaePrincipal?.trim() || null,
    responsavelLegal: input.responsavelLegal?.trim() || null,
  };
}

// Colunas da migração 039 em `estab`: antes de ela ser aplicada, o
// insert/update falha com coluna inexistente — repetir sem elas
// (cadastro básico nunca trava) e declarar no console.
const ESTAB_CADASTRO_COLUNAS_039 = [
  'alvara_numero', 'alvara_validade', 'inspecao_tipo',
  'inspecao_numero', 'cnae_principal', 'responsavel_legal',
] as const;

function isMissingEstabCadastroColumnError(
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? '').trim().toUpperCase();
  if (code === '42703' || code === 'PGRST204') return true;
  if (code) return false;
  const msg = (error.message ?? '').toLowerCase();
  return (
    (msg.includes('does not exist') || msg.includes('could not find')) &&
    ESTAB_CADASTRO_COLUNAS_039.some((col) => msg.includes(col))
  );
}

function semColunasCadastro039<T extends Record<string, unknown>>(row: T): T {
  const copia = { ...row };
  for (const col of ESTAB_CADASTRO_COLUNAS_039) delete copia[col];
  return copia;
}

function assertValidVisitaInput(input: VisitaInput): void {
  if (!input.estabId.trim()) {
    throw new Error('Selecione o estabelecimento da visita técnica.');
  }
  if (!input.data.trim()) {
    throw new Error('Informe a data da visita técnica (DD/MM/AAAA).');
  }
  if (!input.tipo.trim()) {
    throw new Error('Informe o tipo da visita técnica.');
  }
  // Assinatura/recusa: registro incompleto não grava (recusa sem
  // quem/motivo não é registro). undefined = não mexer no gravado.
  if (input.assinatura) {
    const erros = validarAssinaturaVisita(input.assinatura);
    if (erros.length > 0) throw new Error(erros[0]);
  }
}

// ============================================================================
// BLOCO 2A — helpers (CONTRATO §3 regra 4)
// ============================================================================

/** Data de hoje em YYYY-MM-DD (mesma convenção do resto do repository). */
function hojeISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function assertValidFinanceiroInput(input: FinanceiroInput): void {
  if (!input.estabId.trim()) {
    throw new Error('Selecione o cliente do lançamento financeiro.');
  }
  const erros = validarFinanceiroInput(input);
  if (erros.length > 0) {
    throw new Error(erros[0]);
  }
}

function assertValidAgendaInput(input: AgendaInput): void {
  if (!input.titulo.trim()) {
    throw new Error('Informe o título do compromisso.');
  }
  if (!input.dia.trim()) {
    throw new Error('Informe o dia do compromisso (DD/MM/AAAA).');
  }
}

function assertValidRotinaInput(input: RotinaInput): void {
  if (!input.titulo.trim()) {
    throw new Error('Informe o título da rotina.');
  }
}

function assertValidTempoInput(input: TempoInput): void {
  if (!input.estabId.trim()) {
    throw new Error('Selecione o cliente do registro de tempo.');
  }
  if (!input.data.trim()) {
    throw new Error('Informe a data do registro de tempo (DD/MM/AAAA).');
  }
  if (!input.atividade.trim()) {
    throw new Error('Informe a atividade do registro de tempo.');
  }
  if (!Number.isFinite(input.horas) || input.horas < 0) {
    throw new Error('Horas deve ser um número maior ou igual a zero.');
  }
  if (!Number.isFinite(input.km) || input.km < 0) {
    throw new Error('Km deve ser um número maior ou igual a zero.');
  }
  if (!Number.isFinite(input.valor) || input.valor < 0) {
    throw new Error('Valor deve ser um número maior ou igual a zero.');
  }
}

// ============================================================================
// BLOCO 2B — helpers (CONTRATO §7; Onda 2B)
// O corpo do Doc guarda o texto CRU com os placeholders; a substituição só
// acontece na geração do .docx / pré-visualização (ver docxGenerator).
// ============================================================================

const MIGRACAO_006_MSG =
  'Execute a migração supabase/migrations/006_onda2b_documentos_casos_art.sql no SQL Editor.';

// Onda 2B — ajuste de campos de ART/PAC: os campos novos (tipo de ART,
// tomador, vigência, taxa, motivo de baixa, campos do PAC) chegam na
// migração 008 (só ALTERs sobre as tabelas da 006, já aplicada).
const MIGRACAO_008_MSG =
  'Execute também a migração supabase/migrations/008_onda2b_ajuste_campos_art_pac.sql no SQL Editor.';

// Onda 2C: as tabelas `monitor` (004) e `precos` (003) já existem desde a
// Onda 1; `verificacoes` e `portfolio` chegam na migração 007
// (`supabase/migrations/007_onda2c_legislacao_precificacao_portfolio.sql`).
const MIGRACAO_007_MSG =
  'Execute a migração supabase/migrations/007_onda2c_legislacao_precificacao_portfolio.sql no SQL Editor.';

function assertValidDocInput(input: DocInput): void {
  if (!input.estabId.trim()) {
    throw new Error('Selecione o cliente do documento.');
  }
  if (!input.titulo.trim()) {
    throw new Error('Informe o título do documento.');
  }
}

function assertValidCasoInput(input: CasoInput): void {
  if (!input.problema.trim()) {
    throw new Error('Descreva o problema do caso técnico.');
  }
  // Onda §59: classificação do caso, quando informada, tem que ser
  // válida; porques tem no máximo 5 itens.
  if (
    input.tipoDesvio !== undefined &&
    input.tipoDesvio !== null &&
    !TIPOS_DESVIO.includes(input.tipoDesvio)
  ) {
    throw new Error('Tipo de desvio inválido.');
  }
  if (
    input.criticidade !== undefined &&
    input.criticidade !== null &&
    !CRITICIDADES.includes(input.criticidade)
  ) {
    throw new Error('Criticidade inválida.');
  }
  if (input.porques !== undefined && input.porques.length > 5) {
    throw new Error('A cadeia de porquês tem no máximo 5 perguntas.');
  }
}

// Onda §59 — o prazo de verificação nasce quando a solução é
// registrada: solução não vazia + criticidade + sem prazo ainda.
// Casos já resolvidos antes da 027 ficam sem prazo até a RT registrar
// nova ação (o prazo existente nunca é recalculado por aqui).
function prazoVerificacaoAoRegistrarSolucao(
  solucao: string | null | undefined,
  criticidade: string | null | undefined,
  prazoAtual: string | null | undefined,
  hojeIso: string
): string | null {
  if (!solucao?.trim() || !criticidade || prazoAtual) return prazoAtual ?? null;
  if (!CRITICIDADES.includes(criticidade as (typeof CRITICIDADES)[number])) {
    return prazoAtual ?? null;
  }
  return calcularPrazoVerificacao(
    criticidade as (typeof CRITICIDADES)[number],
    hojeIso
  );
}

function assertValidVerificacaoEficaciaInput(
  input: VerificacaoEficaciaInput
): void {
  if (!input.casoId.trim()) {
    throw new Error('Informe o caso técnico da verificação.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.verificadoEm)) {
    throw new Error('Informe a data da verificação (AAAA-MM-DD).');
  }
  if (!VERIFICACAO_EFICACIA_RESULTADOS.includes(input.resultado)) {
    throw new Error('Resultado da verificação inválido.');
  }
}

function assertValidPerigoInput(input: PerigoInput): void {
  if (!input.nome.trim()) {
    throw new Error('Informe o nome do perigo.');
  }
  if (!PERIGO_CATEGORIAS.includes(input.categoria)) {
    throw new Error('Categoria do perigo inválida.');
  }
  if ((input.areas ?? []).some((a) => !PERIGO_AREAS.includes(a))) {
    throw new Error('Área do perigo inválida.');
  }
  for (const ref of input.referenciasCientificas ?? []) {
    if (!ref.titulo.trim() || !/^https?:\/\//.test(ref.url.trim())) {
      throw new Error('Referência científica precisa de título e link verificável.');
    }
  }
  for (const fonte of input.fontesOficiais ?? []) {
    if (!fonte.titulo.trim()) {
      throw new Error('Fonte oficial precisa de título.');
    }
    if (fonte.url && !/^https?:\/\//.test(fonte.url.trim())) {
      throw new Error('Link da fonte oficial inválido.');
    }
  }
}

function montarPerigo(
  input: PerigoInput,
  id: string,
  criadoEm: string,
  atualizadoEm: string
): Perigo {
  return normalizarPerigo({
    id,
    nome: input.nome.trim(),
    categoria: input.categoria,
    ondeAparece: input.ondeAparece?.trim() || null,
    setores: input.setores ?? [],
    limitesLegais: input.limitesLegais ?? [],
    parametrosLaudo: input.parametrosLaudo ?? [],
    controles: input.controles?.trim() || null,
    referenciasCientificas: input.referenciasCientificas ?? [],
    fontesOficiais: input.fontesOficiais ?? [],
    areas: input.areas ?? [],
    produtosPadraoIds: input.produtosPadraoIds ?? [],
    pacTemas: input.pacTemas ?? [],
    observacao: input.observacao?.trim() || null,
    qualidadeFraude: input.qualidadeFraude === true,
    criadoEm,
    atualizadoEm,
  });
}

function mesclarPerigoInput(
  patch: Partial<PerigoInput>,
  current: Perigo
): PerigoInput {
  const pick = <K extends keyof PerigoInput>(key: K, fallback: PerigoInput[K]) =>
    patch[key] !== undefined ? patch[key] : fallback;
  return {
    nome: pick('nome', current.nome),
    categoria: pick('categoria', current.categoria),
    ondeAparece: pick('ondeAparece', current.ondeAparece),
    setores: pick('setores', current.setores),
    limitesLegais: pick('limitesLegais', current.limitesLegais),
    parametrosLaudo: pick('parametrosLaudo', current.parametrosLaudo),
    controles: pick('controles', current.controles),
    referenciasCientificas: pick(
      'referenciasCientificas',
      current.referenciasCientificas
    ),
    fontesOficiais: pick('fontesOficiais', current.fontesOficiais),
    areas: pick('areas', current.areas ?? []),
    produtosPadraoIds: pick(
      'produtosPadraoIds',
      current.produtosPadraoIds ?? []
    ),
    pacTemas: pick('pacTemas', current.pacTemas ?? []),
    observacao: pick('observacao', current.observacao ?? null),
    qualidadeFraude: pick('qualidadeFraude', current.qualidadeFraude ?? false),
  };
}

const PERIGO_COLUNAS_030 = [
  'areas',
  'produtos_padrao_ids',
  'pac_temas',
  'observacao',
] as const;

const PERIGO_COLUNAS_031 = ['qualidade_fraude'] as const;

type PerigoColunaNova =
  | (typeof PERIGO_COLUNAS_030)[number]
  | (typeof PERIGO_COLUNAS_031)[number];

const PERIGO_COLUNAS_NOVAS: readonly PerigoColunaNova[] = [
  ...PERIGO_COLUNAS_030,
  ...PERIGO_COLUNAS_031,
];

/** Colunas novas que o erro diz faltar; vazio = erro genérico 42703. */
function colunasPerigoAusentes(
  error: { code?: string | null; message?: string | null } | null | undefined
): PerigoColunaNova[] | null {
  if (!error) return null;
  const code = (error.code ?? '').trim().toUpperCase();
  const msg = (error.message ?? '').toLowerCase();
  const citadas = PERIGO_COLUNAS_NOVAS.filter((col) => msg.includes(col));
  if (citadas.length > 0 && (code === '42703' || code === 'PGRST204' || msg.includes('schema cache'))) {
    return citadas;
  }
  if (code === '42703') return [];
  return null;
}

function perigoRowSemColunas(
  row: PerigoRow,
  colunas: readonly PerigoColunaNova[]
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row };
  for (const col of colunas) delete out[col];
  return out;
}

/**
 * Migração que falta para gravar sem perder dado, ou null se o retry
 * sem as colunas ausentes não perde nada (marcador false, sem vínculos).
 */
function migracaoPerigoNecessaria(
  perigo: Perigo,
  ausentes: PerigoColunaNova[]
): string | null {
  const sem030 =
    ausentes.length === 0 ||
    ausentes.some((c) => (PERIGO_COLUNAS_030 as readonly string[]).includes(c));
  const sem031 = ausentes.length === 0 || ausentes.includes('qualidade_fraude');
  const temVinculos030 = Boolean(
    (perigo.areas?.length ?? 0) > 0 ||
      (perigo.produtosPadraoIds?.length ?? 0) > 0 ||
      (perigo.pacTemas?.length ?? 0) > 0 ||
      perigo.observacao
  );
  const precisa: string[] = [];
  if (sem030 && temVinculos030) precisa.push('030 (030_perigos_biblioteca.sql)');
  if (sem031 && perigo.qualidadeFraude === true) {
    precisa.push('031 (031_perigos_qualidade_fraude.sql)');
  }
  return precisa.length > 0 ? precisa.join(' e ') : null;
}

/**
 * Estado demo salvo antes da §64 tem `perigos: []` (ou só criações da
 * RT). A biblioteca semeada entra por id sem apagar edição/criação
 * existente: registro salvo com o mesmo id vence o seed.
 */
function mesclarPerigosDemo(salvos: unknown): Perigo[] {
  const seedPorId = new Map(DEMO_PERIGOS.map((p) => [p.id, p]));
  const existentes = (Array.isArray(salvos) ? salvos : [])
    .filter(
      (p): p is Perigo =>
        typeof p === 'object' && p !== null && typeof (p as Perigo).id === 'string'
    )
    .map((p) => {
      // Onda §65: demo salvo antes da visão de qualidade/fraude não tem
      // o campo — preencher do seed (false explícito da RT é preservado).
      const comMarcador =
        p.qualidadeFraude === undefined && seedPorId.has(p.id)
          ? { ...p, qualidadeFraude: seedPorId.get(p.id)!.qualidadeFraude }
          : p;
      return normalizarPerigo(comMarcador);
    });
  const ids = new Set(existentes.map((p) => p.id));
  return [
    ...existentes,
    ...DEMO_PERIGOS.filter((p) => !ids.has(p.id)).map((p) => normalizarPerigo(p)),
  ];
}

/**
 * Onda §65: norma nova do seed (ex.: posturas de Frederico Westphalen)
 * entra no demo persistido por slug, sem sobrescrever registro salvo.
 */
function mesclarMonitorDemo(salvos: unknown): MonitorNorma[] {
  const existentes = (Array.isArray(salvos) ? salvos : []).filter(
    (m): m is MonitorNorma =>
      typeof m === 'object' &&
      m !== null &&
      typeof (m as MonitorNorma).norma === 'string'
  );
  const slugs = new Set(existentes.map((m) => m.norma));
  return [
    ...existentes,
    ...createDemoSeedData().monitor.filter((m) => !slugs.has(m.norma)),
  ];
}

function assertValidArtInput(input: ArtInput): void {
  const errors = validateArtInput(input);
  if (errors.length > 0) {
    throw new Error(errors.join(' '));
  }
}

function assertValidPacInput(input: PacInput): void {
  const errors = validatePacInput(input);
  if (errors.length > 0) {
    throw new Error(errors.join(' '));
  }
}
// BLOCO 2C — helpers (CONTRATO §3 regras 5, 7, 9 e 10; §7 `monitor`/`precos`)
// ============================================================================

function assertValidMonitorNormaInput(input: {
  norma: string;
  urlFonte: string | null;
  por: string | null;
}): void {
  if (!input.norma.trim()) {
    throw new Error('Informe o slug da norma (ex.: rdc-anvisa-216-2004).');
  }
}

function assertValidVerificacaoInput(input: {
  norma: string;
  resultado: VerificacaoResultado;
  detalhe?: string | null;
  link?: string | null;
  por?: string | null;
}): void {
  if (!input.norma.trim()) {
    throw new Error('Informe a norma verificada.');
  }
}

function assertValidPortfolioItemInput(input: {
  titulo: string;
  descricao?: string | null;
  area?: string | null;
  ordem?: number;
}): void {
  if (!input.titulo.trim()) {
    throw new Error('Informe o título do item do portfólio.');
  }
}

function assertValidPremissasPatch(patch: {
  hora?: number;
  horaDesl?: number;
  horaDoc?: number;
  km?: number;
  margem?: number;
  imposto?: number;
  desconto?: number;
  contato?: string | null;
  confirmadas?: boolean;
}): void {
  const campos: [string, number | undefined][] = [
    ['hora', patch.hora],
    ['horaDesl', patch.horaDesl],
    ['horaDoc', patch.horaDoc],
    ['km', patch.km],
    ['margem', patch.margem],
    ['imposto', patch.imposto],
    ['desconto', patch.desconto],
  ];
  for (const [nome, valor] of campos) {
    if (valor !== undefined && (!Number.isFinite(valor) || valor < 0)) {
      throw new Error(`O campo ${nome} deve ser um número maior ou igual a zero.`);
    }
  }
}

// ============================================================================
// ONDA 3B — helpers (CONTRATO §3 regra 5; PLANO-ONDA3.md; DECISOES-ONDA2.md
// §29 — arredondamento default 'psicologico-90', decisão da Marci)
// A migração 010 ainda não foi aplicada quando este código foi escrito;
// a coluna `arredondamento` em `precos` e as colunas de custo/preço em
// `produtos` seguem o contrato da tarefa (colunas da migração 010).
// ============================================================================

const MIGRACAO_010_MSG =
  'Execute a migração supabase/migrations/010_onda3b_custo_preco_produto.sql no SQL Editor.';

// ============================================================================
// CLASSIFICAÇÃO DE CONTEÚDO DO CHECKLIST — helpers (migração 011)
// CONTRATO §3 regra 1: o "tem" distingue "Tem (automático)" de "Tem
// (confirmado pela RT)", com arquivo de origem e data para auditoria.
// A migração 011 ainda não foi aplicada quando este código foi escrito;
// as colunas `origem_tem`/`tem_em`/`tem_arquivo_id` em `checklist` e as
// tabelas `revisao_classificacao`/`checklist_setor` seguem o contrato
// da tarefa (migração 011).
// ============================================================================

const MIGRACAO_011_MSG =
  'Execute a migração supabase/migrations/011_classificacao_checklist.sql no SQL Editor.';

// ============================================================================
// VERIFICAÇÃO DIÁRIA — helpers (migração 012)
// CONTRATO §3 regra 9; DECISOES-ONDA2.md §29 (Q9 — ABERTA: o job não
// está implantado). A migração 012 ainda não foi aplicada quando este
// código foi escrito; as colunas `ultima_tentativa`/`status_fonte` em
// `monitor` seguem o contrato da tarefa (migração 012).
// ============================================================================

const MIGRACAO_012_MSG =
  'Execute a migração supabase/migrations/012_verificacao_diaria_fontes.sql no SQL Editor.';

// ============================================================================
// ONDA 3C — helpers (CONTRATO §3 regras 7 e 10; PLANO-ONDA3.md §3.3;
// DECISOES-ONDA2.md §29 — Q1/Q13). A migração 013 ainda não foi
// aplicada quando este código foi escrito; as colunas nut_* /
// alergenicos / contem_gluten / lactose_mg_por_100g em `insumos`, a
// coluna `registro_sim` em `produtos` e a tabela `produto_rotulos`
// seguem o contrato da tarefa (migração 013).
// ============================================================================

const MIGRACAO_013_MSG =
  'Execute a migração supabase/migrations/013_onda3c_rotulagem.sql no SQL Editor.';

// ============================================================================
// ONDA 3D — helpers (CONTRATO §3 regras 7 e 10; PLANO-ONDA3.md §3.4;
// DECISOES-ONDA2.md §29 — Q10; decisão da Marci, 09/12/2026: planilhas
// E treinamentos, os dois juntos; sem certificado na v1). A migração
// 014 ainda não foi aplicada quando este código foi escrito; as
// tabelas `treinamentos` / `treinamento_progresso` seguem o contrato
// da tarefa (migração 014).
// ============================================================================

const MIGRACAO_014_MSG =
  'Execute a migração supabase/migrations/014_onda3d_treinamentos.sql no SQL Editor.';

// ============================================================================
// CORREÇÃO DE NORMAS (Rodada 6) — helpers. A migração 017 ainda não foi
// aplicada quando este código foi escrito; a coluna
// `linguica_tipo_especial` em `produtos` segue o contrato da tarefa
// (migração 017). Sem ela, salvar o tipo especial devolve 42703.
// ============================================================================

const MIGRACAO_017_MSG =
  'Execute a migração supabase/migrations/017_onda-correcoes-normas-cms.sql no SQL Editor.';

// ============================================================================
// ONDA §63 — assistente v1 + "Anexe" universal (migração 029): as tabelas
// `assistente_recebidos`/`assistente_acoes` podem ainda não existir quando
// este código roda — a carga é tolerante (arrays vazios) e as escritas
// pedem a migração. O arquivo recebido vive no bucket privado `anexos`
// sob o prefixo `recebidos/`; nunca URL pública, só signed URL.
// ============================================================================

const MIGRACAO_036_MSG =
  'Aplique a migração 036 (operacao_registros) no SQL Editor do Supabase.';
const MIGRACAO_038_MSG =
  'Aplique a migração 038 (auditorias) no SQL Editor do Supabase.';
const MIGRACAO_029_MSG =
  'Execute a migração supabase/migrations/029_assistente_anexe.sql no SQL Editor.';

/**
 * Resolve os campos de auditoria do "tem" num saveChecklistItem
 * (mesma regra no SupabaseRepository e no DemoRepository):
 * - status != 'tem' → os três zerados (null);
 * - status = 'tem' e origemTem informado → o informado;
 * - status = 'tem', origemTem não informado e o item já era 'tem' →
 *   preserva a origem atual (não apaga a auditoria sem motivo);
 * - status = 'tem', origemTem não informado e o item NÃO era 'tem' →
 *   'confirmado_rt' (marcação manual pela RT no painel).
 * O mesmo vale para temEm (preserva a data da marcação original) e
 * temArquivoId (preserva o arquivo de origem; sem valor anterior,
 * usa o anexoId vinculado no save).
 */
function resolveOrigemTemAoSalvar(
  params: SaveChecklistItemParams,
  existing: ChecklistItem | null,
  now: string
): { origemTem: OrigemTem | null; temEm: string | null; temArquivoId: string | null } {
  if (params.status !== 'tem') {
    return { origemTem: null, temEm: null, temArquivoId: null };
  }
  const jaEraTem = existing?.status === 'tem';
  // Origem: o informado vence; senão, preserva a do item que já era
  // 'tem'; senão, 'confirmado_rt' (marcação manual pela RT no painel).
  let origemTem: OrigemTem | null = params.origemTem ?? null;
  if (origemTem === null && jaEraTem && existing !== null) {
    origemTem = existing.origemTem;
  }
  if (origemTem === null) {
    origemTem = 'confirmado_rt';
  }
  // Data: a informada vence; senão, preserva a da marcação original;
  // senão, agora.
  let temEm: string | null = params.temEm ?? null;
  if (temEm === null && jaEraTem && existing !== null) {
    temEm = existing.temEm;
  }
  if (temEm === null) {
    temEm = now;
  }
  // Arquivo de origem: o informado vence; senão, preserva o do item
  // que já era 'tem'; senão, o anexo vinculado no save.
  let temArquivoId: string | null = params.temArquivoId ?? null;
  if (temArquivoId === null && jaEraTem && existing !== null) {
    temArquivoId = existing.temArquivoId;
  }
  if (temArquivoId === null) {
    temArquivoId = params.anexoId;
  }
  return { origemTem, temEm, temArquivoId };
}

type SupabaseListResponse = {
  data: unknown;
  error: { code?: string | null; message?: string | null } | null;
};

/**
 * Carga tolerante a tabela ausente para o `loadAll` do Supabase
 * (migração 011): tabela ausente → array vazio, sem quebrar; qualquer
 * outro erro lança. Os métodos `loadRevisoes`/`loadChecklistSetor`
 * avulsos, ao contrário, lançam o erro pedindo a migração 011.
 */
function loadRevisoesTolerant(res: SupabaseListResponse): RevisaoClassificacao[] {
  if (res.error) {
    if (isMissingTableErrorFor('revisao_classificacao', res.error)) return [];
    throw new Error(`Erro ao carregar revisões de classificação: ${res.error.message}`);
  }
  return ((res.data ?? []) as RevisaoClassificacaoRow[]).map(
    mapRevisaoClassificacaoRowToApp
  );
}

function loadChecklistSetorTolerant(res: SupabaseListResponse): ChecklistSetor[] {
  if (res.error) {
    if (isMissingTableErrorFor('checklist_setor', res.error)) return [];
    throw new Error(`Erro ao carregar checklist por setor: ${res.error.message}`);
  }
  return ((res.data ?? []) as ChecklistSetorRow[]).map(mapChecklistSetorRowToApp);
}

/**
 * Carga tolerante das tabelas do assistente (onda §63, migração 029),
 * mesmo padrão de loadRevisoesTolerant: tabela ausente → array vazio,
 * sem quebrar; qualquer outro erro lança.
 */
function loadRecebidosTolerant(res: SupabaseListResponse): AssistenteRecebido[] {
  if (res.error) {
    if (isMissingTableErrorFor('assistente_recebidos', res.error)) return [];
    throw new Error(
      `Erro ao carregar arquivos recebidos do assistente: ${res.error.message}`
    );
  }
  return ((res.data ?? []) as AssistenteRecebidoRow[]).map(
    mapAssistenteRecebidoRowToApp
  );
}

function loadAcoesTolerant(res: SupabaseListResponse): AssistenteAcao[] {
  if (res.error) {
    if (isMissingTableErrorFor('assistente_acoes', res.error)) return [];
    throw new Error(
      `Erro ao carregar o log do assistente: ${res.error.message}`
    );
  }
  return ((res.data ?? []) as AssistenteAcaoRow[]).map(mapAssistenteAcaoRowToApp);
}

/** Erro de escrita nas tabelas do assistente: tabela ausente cita a
 *  migração 029; outro erro mostra a mensagem original. */
function erroEscritaAssistente(
  contexto: string,
  error: { code?: string | null; message?: string | null }
): Error {
  if (
    isMissingTableErrorFor('assistente_recebidos', error) ||
    isMissingTableErrorFor('assistente_acoes', error)
  ) {
    return new Error(
      `${contexto}: as tabelas do assistente ainda não foram criadas no Supabase. ${MIGRACAO_029_MSG}`
    );
  }
  return new Error(`${contexto}: ${error.message ?? 'erro desconhecido'}`);
}

/**
 * Erro de coluna inexistente, espelhando isMissingTableErrorFor: com
 * código, só 42703 (undefined_column) conta; sem código, a mensagem
 * precisa citar a coluna e 'does not exist' / 'could not find' (erro do
 * schema cache do PostgREST).
 */
function isMissingColumnErrorFor(
  columnName: string,
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? '').trim().toUpperCase();
  if (code === '42703') {
    return true;
  }
  if (code) {
    return false;
  }
  const msg = (error.message ?? '').toLowerCase();
  const col = columnName.toLowerCase();
  return (
    msg.includes(col) &&
    (msg.includes('does not exist') || msg.includes('could not find'))
  );
}

// Colunas novas de custo/preço do produto (migração 010, snake_case).
const PRODUTO_CUSTO_COLUNAS = [
  'custo_embalagem',
  'custo_mao_obra',
  'custo_energia',
  'custo_calculado',
  'preco_sugerido',
  'preco_confirmado',
] as const;

/**
 * Erro de coluna inexistente numa das colunas de custo/preço de
 * `produtos` — mesmo padrão de isMissingColumnErrorFor, aceitando
 * qualquer uma das seis colunas da migração 010.
 */
function isMissingProdutoCustoColumnError(
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? '').trim().toUpperCase();
  if (code === '42703') {
    return true;
  }
  if (code) {
    return false;
  }
  const msg = (error.message ?? '').toLowerCase();
  return (
    (msg.includes('does not exist') || msg.includes('could not find')) &&
    PRODUTO_CUSTO_COLUNAS.some((col) => msg.includes(col))
  );
}

/**
 * Erro de coluna inexistente numa das colunas de estado da fonte de
 * `monitor` — mesmo padrão de isMissingProdutoCustoColumnError,
 * aceitando qualquer uma das duas colunas da migração 012.
 */
function isMissingMonitorFonteColumnError(
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? '').trim().toUpperCase();
  if (code === '42703') {
    return true;
  }
  if (code) {
    return false;
  }
  const msg = (error.message ?? '').toLowerCase();
  return (
    (msg.includes('does not exist') || msg.includes('could not find')) &&
    (msg.includes('ultima_tentativa') || msg.includes('status_fonte'))
  );
}

/**
 * Erro de coluna inexistente numa das colunas de rotulagem da
 * migração 013 — mesmo padrão de isMissingProdutoCustoColumnError:
 * aceita qualquer uma das 12 colunas nut_* em `insumos`, mais
 * `alergenicos`, `contem_gluten`, `lactose_mg_por_100g` e
 * `registro_sim` em `produtos`.
 */
const ROTULAGEM_COLUNAS_013 = [
  'nut_energia_kcal',
  'nut_carboidratos',
  'nut_acucares_totais',
  'nut_acucares_adicionados',
  'nut_proteinas',
  'nut_gorduras_totais',
  'nut_gorduras_saturadas',
  'nut_gorduras_trans',
  'nut_fibra',
  'nut_sodio_mg',
  'nut_umidade',
  'nut_calcio_mg',
  'alergenicos',
  'contem_gluten',
  'lactose_mg_por_100g',
  'registro_sim',
  'linguica_subtipo',
  'linguica_tipo_especial',
] as const;

function isMissingRotulagemColumnError(
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? '').trim().toUpperCase();
  if (code === '42703') {
    return true;
  }
  if (code) {
    return false;
  }
  const msg = (error.message ?? '').toLowerCase();
  return (
    (msg.includes('does not exist') || msg.includes('could not find')) &&
    ROTULAGEM_COLUNAS_013.some((col) => msg.includes(col))
  );
}

/**
 * Erro de coluna inexistente `linguica_tipo_especial` em `produtos`
 * (migração 017 — correção de normas, Rodada 6). Só casa pela
 * mensagem (o erro 42703 por código é genérico e os outros helpers
 * o tratam como custo/rotulagem); por isso este teste vem ANTES
 * deles no create/update de produto.
 */
function isMissingTipoEspecialColumnError(
  error: { code?: string | null; message?: string | null } | null | undefined,
): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  return (
    (msg.includes('does not exist') || msg.includes('could not find')) &&
    msg.includes('linguica_tipo_especial')
  );
}

const ARREDONDAMENTOS_PRODUTO: ArredondamentoProduto[] = [
  'exato',
  'proximo-0-50',
  'proximo-1-00',
  'psicologico-90',
];

function assertValidPremissasProdutoPatch(patch: {
  margem?: number;
  imposto?: number;
  arredondamento?: ArredondamentoProduto;
  confirmadas?: boolean;
}): void {
  const campos: [string, number | undefined][] = [
    ['margem', patch.margem],
    ['imposto', patch.imposto],
  ];
  for (const [nome, valor] of campos) {
    if (valor !== undefined && (!Number.isFinite(valor) || valor < 0)) {
      throw new Error(`O campo ${nome} deve ser um número maior ou igual a zero.`);
    }
  }
  if (
    patch.arredondamento !== undefined &&
    !ARREDONDAMENTOS_PRODUTO.includes(patch.arredondamento)
  ) {
    throw new Error(
      'Arredondamento inválido: use exato, proximo-0-50, proximo-1-00 ou psicologico-90.'
    );
  }
}

// ============================================================================
// ONDA 3A — helpers (CONTRATO §3 regra 10 e §7; PLANO-ONDA3.md §3.1;
// DECISOES-ONDA2.md §29 — Rodada 5: FC = bruta ÷ líquida, ≥ 1)
// A migração 009 ainda não foi aplicada quando este código foi escrito;
// as tabelas `insumos`/`produtos`/`produto_insumos` seguem o contrato da
// tarefa (colunas da migração 009) até o arquivo existir no repositório.
// ============================================================================

const MIGRACAO_009_MSG =
  'Execute a migração supabase/migrations/009_onda3a_ficha_tecnica.sql no SQL Editor.';

function assertValidInsumoInput(input: InsumoInput): void {
  if (!input.nome.trim()) {
    throw new Error('Informe o nome do insumo.');
  }
  if (!INSUMO_UNIDADES.includes(input.unidade)) {
    throw new Error('Unidade do insumo inválida: use g, ml ou un.');
  }
  if (!Number.isFinite(input.custoUnitario) || input.custoUnitario < 0) {
    throw new Error('Custo unitário deve ser um número maior ou igual a zero.');
  }
  if (!FONTES_NUTRICIONAIS.includes(input.fonteNutricional)) {
    throw new Error(
      'Fonte nutricional inválida: use tbca, taco, fornecedor ou outra.'
    );
  }
  // Onda 3C (migração 013): nutrição por 100 g — cada valor, quando
  // informado (não null), precisa ser um número finito; lactose, quando
  // informada, não pode ser negativa.
  if (input.nutricao !== undefined && input.nutricao !== null) {
    for (const [campo, valor] of Object.entries(input.nutricao)) {
      if (valor !== null && (!Number.isFinite(valor) || valor < 0)) {
        throw new Error(
          `Nutrição por 100 g: o campo ${campo} deve ser um número maior ou igual a zero.`
        );
      }
    }
  }
  if (
    input.lactoseMgPor100g !== undefined &&
    input.lactoseMgPor100g !== null &&
    (!Number.isFinite(input.lactoseMgPor100g) || input.lactoseMgPor100g < 0)
  ) {
    throw new Error('Lactose por 100 g deve ser um número maior ou igual a zero.');
  }
}

function assertValidProdutoInput(input: ProdutoInput): void {
  if (!input.estabId.trim()) {
    throw new Error('Selecione o cliente da ficha técnica.');
  }
  if (!input.nome.trim()) {
    throw new Error('Informe o nome do produto.');
  }
  // Rendimento é nullable (migração 009; tipo `number | null`): quando
  // informado, precisa ser maior que zero.
  if (
    input.rendimento !== null &&
    (!Number.isFinite(input.rendimento) || input.rendimento <= 0)
  ) {
    throw new Error('Rendimento, quando informado, deve ser um número maior que zero.');
  }
  if (!PRODUTO_STATUSES.includes(input.status)) {
    throw new Error('Status do produto inválido: use rascunho, final ou arquivada.');
  }
  // Onda 3B — custos do produto (migração 010): extras sempre ≥ 0 quando
  // informados; custo calculado e preços, quando informados e não null,
  // também ≥ 0.
  const custosExtras: [string, number | undefined][] = [
    ['custoEmbalagem', input.custoEmbalagem],
    ['custoMaoObra', input.custoMaoObra],
    ['custoEnergia', input.custoEnergia],
  ];
  for (const [nome, valor] of custosExtras) {
    if (valor !== undefined && (!Number.isFinite(valor) || valor < 0)) {
      throw new Error(`O campo ${nome} deve ser um número maior ou igual a zero.`);
    }
  }
  const custosCalculados: [string, number | null | undefined][] = [
    ['custoCalculado', input.custoCalculado],
    ['precoSugerido', input.precoSugerido],
    ['precoConfirmado', input.precoConfirmado],
  ];
  for (const [nome, valor] of custosCalculados) {
    if (
      valor !== undefined &&
      valor !== null &&
      (!Number.isFinite(valor) || valor < 0)
    ) {
      throw new Error(`O campo ${nome} deve ser um número maior ou igual a zero.`);
    }
  }
}

function assertValidProdutoInsumoInput(
  input: Omit<ProdutoInsumoInput, 'fatorCorrecao'>
): void {
  if (!input.produtoId.trim()) {
    throw new Error('Selecione o produto da composição.');
  }
  if (!input.insumoId.trim()) {
    throw new Error('Selecione o insumo da composição.');
  }
  if (!Number.isFinite(input.quantidadeBruta) || input.quantidadeBruta <= 0) {
    throw new Error('Quantidade bruta deve ser um número maior que zero.');
  }
  if (!Number.isFinite(input.quantidadeLiquida) || input.quantidadeLiquida <= 0) {
    throw new Error('Quantidade líquida deve ser um número maior que zero.');
  }
  // FC = bruta ÷ líquida ≥ 1 (DECISOES-ONDA2.md §29): a líquida nunca
  // pode ser maior que a bruta — o que sai do preparo não excede o que entrou.
  if (input.quantidadeLiquida > input.quantidadeBruta) {
    throw new Error(
      'Quantidade líquida não pode ser maior que a quantidade bruta (FC ≥ 1).'
    );
  }
  if (!Number.isFinite(input.ordem) || input.ordem < 0) {
    throw new Error('Ordem deve ser um número maior ou igual a zero.');
  }
}

function buildAuditReport(
  estabs: Estab[],
  anexos: Anexo[],
  storageObjects: StorageObjectSummary[]
): StorageAuditReport {
  const estabNameById = new Map(estabs.map((e) => [e.id, e.nome]));
  const storageMap = new Map<string, StorageObjectSummary>();
  for (const obj of storageObjects) {
    storageMap.set(obj.name, obj);
  }

  const matchedKeys = new Set<string>();
  const items: StorageAuditItem[] = anexos.map((anexo) => {
    const obj = storageMap.get(anexo.assetId);
    const legacyBlobPath = Boolean(anexo.url && anexo.url.includes('/_blob/'));
    if (!obj) {
      return {
        anexoId: anexo.id,
        estabId: anexo.estabId,
        estabNome: estabNameById.get(anexo.estabId) ?? 'Cliente não localizado',
        nome: anexo.nome,
        assetId: anexo.assetId,
        expectedBytes: anexo.tamanho,
        actualBytes: null,
        status: 'ausente',
        legacyBlobPath,
      };
    }

    matchedKeys.add(obj.name);
    const matchesSize = obj.size === anexo.tamanho;
    return {
      anexoId: anexo.id,
      estabId: anexo.estabId,
      estabNome: estabNameById.get(anexo.estabId) ?? 'Cliente não localizado',
      nome: anexo.nome,
      assetId: anexo.assetId,
      expectedBytes: anexo.tamanho,
      actualBytes: obj.size,
      status: matchesSize ? 'ok' : 'divergente',
      legacyBlobPath,
    };
  });

  const orphanStorageFiles = storageObjects.filter((obj) => !matchedKeys.has(obj.name));
  const dbTotalBytes = anexos.reduce((acc, a) => acc + (a.tamanho || 0), 0);
  const storageTotalBytes = storageObjects.reduce((acc, o) => acc + (o.size || 0), 0);

  return {
    checkedAt: new Date().toISOString(),
    dbCount: anexos.length,
    dbTotalBytes,
    storageCount: storageObjects.length,
    storageTotalBytes,
    matchedCount: items.filter((i) => i.status === 'ok').length,
    missingCount: items.filter((i) => i.status === 'ausente').length,
    mismatchCount: items.filter((i) => i.status === 'divergente').length,
    orphanStorageFiles,
    items,
  };
}

// ============================================================================
// SUPABASE REPOSITORY (Production / Test Supabase)
// ============================================================================


// Onda §75 (C4 da auditoria §74): carga paginada — o PostgREST corta
// em 1000 linhas em silêncio; aqui buscamos página a página com
// ordenação estável (ordens do chamador + id como desempate) e
// devolvemos o mesmo formato {data, error} das cargas antigas, para
// os tratamentos de tabela ausente continuarem iguais. Truncamento
// residual (teto de segurança) é declarado no console, nunca silencioso.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ClienteSupabase = any;

async function selecionarTudoPaginado(
  client: ClienteSupabase,
  tabela: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  aplicar?: (query: any) => any
): Promise<{
  data: unknown[] | null;
  error: { message: string; code?: string } | null;
  truncado: boolean;
}> {
  try {
    const resultado = await buscarTodasPaginas((de, ate) => {
      let query = client.from(tabela).select('*');
      if (aplicar) query = aplicar(query);
      return query.order('id', { ascending: true }).range(de, ate);
    });
    if (resultado.truncado) {
      console.warn(
        `[§75] Carga de "${tabela}" atingiu o teto de segurança de paginação (${resultado.data.length} linhas) — pode haver mais registros não carregados.`
      );
    }
    return { data: resultado.data, error: null, truncado: resultado.truncado };
  } catch (err) {
    const causa =
      err instanceof Error && 'cause' in err
        ? (err as Error & { cause?: unknown }).cause
        : err;
    const erro =
      causa && typeof causa === 'object' && 'message' in causa
        ? (causa as { message: string; code?: string })
        : { message: err instanceof Error ? err.message : String(err) };
    return { data: null, error: erro, truncado: false };
  }
}

export class SupabaseRepository implements AppRepository {
  readonly mode = 'supabase' as const;

  // Bloco 0: log de leitura mínimo (migração 062). Best-effort com
  // dedupe de 60s: falha do log NUNCA bloqueia a leitura do anexo,
  // mas fica contada em `falhasLogLeitura` (não é silêncio total).
  private dedupeLogLeitura = criarDeduplicadorLogLeitura();
  falhasLogLeitura = 0;

  private registrarLeitura(recurso: string, recursoId: string): void {
    const registro = montarRegistroLogLeitura({ recurso, recursoId });
    if (!registro) return;
    if (!this.dedupeLogLeitura.deveRegistrar(registro, Date.now())) return;
    try {
      const client = this.getClient();
      void client
        .from('log_leitura')
        .insert(registro)
        .then(({ error }) => {
          if (error) this.falhasLogLeitura += 1;
        });
    } catch {
      this.falhasLogLeitura += 1;
    }
  }

  private getClient() {
    if (!supabase) {
      throw new Error('Supabase não configurado nas variáveis de ambiente.');
    }
    return supabase;
  }

  async loadAll(): Promise<LoadAllResult> {
    const client = this.getClient();

    const [
      estabRes,
      anexosRes,
      checklistRes,
      visitasRes,
      refsRes,
      revisoesRes,
      setorRes,
      recebidosRes,
      acoesRes,
    ] =
      await Promise.all([
        selecionarTudoPaginado(client, 'estab', (q) => q.order('nome', { ascending: true })),
        selecionarTudoPaginado(client, 'anexos', (q) => q.order('enviado_em', { ascending: false })),
        selecionarTudoPaginado(client, 'checklist'),
        selecionarTudoPaginado(client, 'visitas', (q) => q.order('data', { ascending: false })),
        selecionarTudoPaginado(client, 'referencias_temperatura', (q) => q.order('local', { ascending: true })),
        // Classificação de conteúdo do checklist (migração 011): carga
        // tolerante a tabela ausente (ver abaixo) — a migração pode
        // ainda não ter sido aplicada sem quebrar o carregamento.
        selecionarTudoPaginado(client, 'revisao_classificacao', (q) => q.order('criado_em', { ascending: false })),
        selecionarTudoPaginado(client, 'checklist_setor', (q) => q.order('segmento', { ascending: true }) .order('checklist_key', { ascending: true })),
        // Assistente v1 + "Anexe" (onda §63, migração 029): carga
        // tolerante a tabela ausente, mesmo padrão da 011.
        selecionarTudoPaginado(client, 'assistente_recebidos', (q) => q.order('criado_em', { ascending: false })),
        selecionarTudoPaginado(client, 'assistente_acoes', (q) => q.order('criado_em', { ascending: false })),
      ]);

    if (estabRes.error) {
      throw new Error(`Erro ao carregar clientes: ${estabRes.error.message}`);
    }
    if (anexosRes.error) {
      throw new Error(`Erro ao carregar anexos: ${anexosRes.error.message}`);
    }
    if (checklistRes.error) {
      throw new Error(`Erro ao carregar checklist: ${checklistRes.error.message}`);
    }

    let visitasTableMissing = false;
    let visitas: Visita[] = [];
    if (visitasRes.error) {
      if (isMissingTableError(visitasRes.error)) {
        visitasTableMissing = true;
      } else {
        throw new Error(`Erro ao carregar visitas: ${visitasRes.error.message}`);
      }
    } else {
      visitas = ((visitasRes.data ?? []) as VisitaRow[]).map(mapVisitaRowToApp);
    }

    const mappedDbRefs = refsRes.error
      ? null
      : ((refsRes.data ?? []) as ReferenciaTemperaturaRow[]).map(
          mapReferenciaTemperaturaRowToApp
        );
    const resolvedRefs = resolveReferenciasLoadResult(mappedDbRefs, refsRes.error);
    let referenciasTemperatura = resolvedRefs.referencias;
    const referenciasTableMissing = resolvedRefs.referenciasTableMissing;

    // One-time safe migration from browser localStorage -> Supabase (NEVER confirming any value)
    if (!referenciasTableMissing) {
      const legacyRaw = readLegacyBrowserTempReferencias();
      const toMigrate = prepareLocalReferenciasForMigration(
        legacyRaw,
        referenciasTemperatura
      );

      if (toMigrate.length > 0) {
        const rowsToInsert = toMigrate.map((r) =>
          mapReferenciaTemperaturaAppToRow({ ...r, confirmada: false })
        );
        const { error: migErr } = await client
          .from('referencias_temperatura')
          .upsert(rowsToInsert, { onConflict: 'id', ignoreDuplicates: true });

        if (!migErr) {
          clearLegacyBrowserTempReferencias();
          const refreshed = await selecionarTudoPaginado(client, 'referencias_temperatura', (q) => q.order('local', { ascending: true }));
          if (!refreshed.error && refreshed.data) {
            referenciasTemperatura = (refreshed.data as ReferenciaTemperaturaRow[]).map(
              mapReferenciaTemperaturaRowToApp
            );
          }
        }
      } else if (legacyRaw.length > 0) {
        clearLegacyBrowserTempReferencias();
      }

      // If table is completely empty, populate initial unconfirmed location placeholders (all empty & confirmada=false)
      if (referenciasTemperatura.length === 0) {
        const seedRows = TEMP_REFERENCIAS_PADRAO.map((r) =>
          mapReferenciaTemperaturaAppToRow({ ...r, limiteRef: null, normaOrigem: null, confirmada: false })
        );
        const { data: seededData, error: seedErr } = await client
          .from('referencias_temperatura')
          .upsert(seedRows, { onConflict: 'id', ignoreDuplicates: true })
          .select('*');
        if (!seedErr && seededData && seededData.length > 0) {
          referenciasTemperatura = (seededData as ReferenciaTemperaturaRow[])
            .map(mapReferenciaTemperaturaRowToApp)
            .sort((a, b) => a.local.localeCompare(b.local, 'pt-BR'));
        } else {
          referenciasTemperatura = TEMP_REFERENCIAS_PADRAO.map((r) => ({ ...r }));
        }
      }
    }

    return {
      estab: ((estabRes.data ?? []) as EstabRow[]).map(mapEstabRowToApp),
      anexos: ((anexosRes.data ?? []) as AnexoRow[]).map(mapAnexoRowToApp),
      checklist: ((checklistRes.data ?? []) as ChecklistRow[]).map(mapChecklistRowToApp),
      visitas,
      referenciasTemperatura,
      visitasTableMissing,
      referenciasTableMissing,
      // Classificação de conteúdo do checklist (migração 011): tabela
      // ausente → array vazio, sem quebrar (mesmo padrão de visitas /
      // referencias_temperatura); qualquer outro erro lança.
      revisoes: loadRevisoesTolerant(revisoesRes),
      checklistSetor: loadChecklistSetorTolerant(setorRes),
      // Onda §63: tabela ausente (029 não aplicada) → arrays vazios.
      recebidos: loadRecebidosTolerant(recebidosRes),
      acoes: loadAcoesTolerant(acoesRes),
    };
  }

  async createEstab(input: EstabInput, existing: Estab[]): Promise<Estab> {
    assertValidEstabInput(input, existing);
    const client = this.getClient();
    const now = new Date().toISOString();

    const record: Estab = {
      id: generateId('estab'),
      nome: input.nome.trim(),
      razao: input.razao?.trim() || null,
      cnpj: input.cnpj?.trim() ? formatCnpj(input.cnpj) : null,
      segmento: input.segmento?.trim() || null,
      cidade: input.cidade?.trim() || null,
      endereco: input.endereco?.trim() || null,
      responsavel: input.responsavel?.trim() || null,
      contato: input.contato?.trim() || null,
      situacao: input.situacao,
      arquivado: false,
      arquivadoEm: null,
      obs: input.obs?.trim() || null,
      ...camposCadastroEstab(input),
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapEstabAppToRow(record);
    let { data, error } = await client.from('estab').insert(row).select('*').single();
    if (error && isMissingEstabCadastroColumnError(error)) {
      // §78 (revisão Claude): nunca descartar cadastro estruturado em
      // silêncio — se a RT preencheu alvará/inspeção/CNAE/responsável
      // e a 039 não foi aplicada, bloquear com aviso explícito.
      if (Object.values(camposCadastroEstab(input)).some(Boolean)) {
        throw new Error('Cadastro estruturado (alvará/inspeção/CNAE/responsável legal) ainda não pode ser salvo: a migração 039 não foi aplicada no banco. Nada foi gravado — aplique a 039 ou limpe esses campos para salvar o básico.');
      }
      ({ data, error } = await client
        .from('estab')
        .insert(semColunasCadastro039(row as unknown as Record<string, unknown>))
        .select('*')
        .single());
    }

    if (error) {
      if (error.code === '23505') {
        throw new Error('Este CNPJ já está cadastrado no banco de dados.');
      }
      throw new Error(`Não foi possível cadastrar o cliente: ${error.message}`);
    }

    return mapEstabRowToApp(data as EstabRow);
  }

  async updateEstab(id: string, input: EstabInput, existing: Estab[]): Promise<Estab> {
    assertValidEstabInput(input, existing, id);
    const client = this.getClient();
    const current = existing.find((e) => e.id === id);
    if (!current) throw new Error('Cliente não encontrado.');

    const updated: Estab = {
      ...current,
      nome: input.nome.trim(),
      razao: input.razao?.trim() || null,
      cnpj: input.cnpj?.trim() ? formatCnpj(input.cnpj) : null,
      segmento: input.segmento?.trim() || null,
      cidade: input.cidade?.trim() || null,
      endereco: input.endereco?.trim() || null,
      responsavel: input.responsavel?.trim() || null,
      contato: input.contato?.trim() || null,
      situacao: input.situacao,
      obs: input.obs?.trim() || null,
      ...camposCadastroEstab(input),
      atualizadoEm: new Date().toISOString(),
    };

    const row = mapEstabAppToRow(updated);
    const patch: Record<string, unknown> = {
      nome: row.nome,
      razao: row.razao,
      cnpj: row.cnpj,
      segmento: row.segmento,
      cidade: row.cidade,
      endereco: row.endereco,
      responsavel: row.responsavel,
      contato: row.contato,
      situacao: row.situacao,
      obs: row.obs,
      alvara_numero: row.alvara_numero ?? null,
      alvara_validade: row.alvara_validade ?? null,
      inspecao_tipo: row.inspecao_tipo ?? null,
      inspecao_numero: row.inspecao_numero ?? null,
      cnae_principal: row.cnae_principal ?? null,
      responsavel_legal: row.responsavel_legal ?? null,
    };
    let { data, error } = await client
      .from('estab')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error && isMissingEstabCadastroColumnError(error)) {
      if (Object.values(camposCadastroEstab(input)).some(Boolean)) {
        throw new Error('Cadastro estruturado (alvará/inspeção/CNAE/responsável legal) ainda não pode ser salvo: a migração 039 não foi aplicada no banco. Nada foi gravado — aplique a 039 ou limpe esses campos para salvar o básico.');
      }
      ({ data, error } = await client
        .from('estab')
        .update(semColunasCadastro039(patch))
        .eq('id', id)
        .select('*')
        .single());
    }

    if (error) {
      if (error.code === '23505') {
        throw new Error('Este CNPJ já pertence a outro cliente cadastrado.');
      }
      throw new Error(`Não foi possível atualizar o cliente: ${error.message}`);
    }

    return mapEstabRowToApp(data as EstabRow);
  }

  async setEstabArquivado(estab: Estab, arquivado: boolean): Promise<Estab> {
    const client = this.getClient();
    const arquivadoEm = arquivado ? new Date().toISOString() : null;

    const { data, error } = await client
      .from('estab')
      .update({
        arquivado,
        arquivado_em: arquivadoEm,
      })
      .eq('id', estab.id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Não foi possível alterar o arquivamento: ${error.message}`);
    }

    return mapEstabRowToApp(data as EstabRow);
  }

  async uploadAnexo(params: UploadAnexoParams): Promise<Anexo> {
    const client = this.getClient();
    const now = new Date().toISOString();
    const id = generateId('anexo');
    const cleanName = sanitizeFileName(params.file.name) || 'arquivo';
    const assetId = `${params.estabId}/${id}_${cleanName}`;

    const uploadRes = await client.storage
      .from(STORAGE_BUCKET_ANEXOS)
      .upload(assetId, params.file, {
        contentType: params.file.type || undefined,
        upsert: false,
      });

    if (uploadRes.error) {
      throw new Error(`Falha ao enviar arquivo ao Storage: ${uploadRes.error.message}`);
    }

    const record: Anexo = {
      id,
      estabId: params.estabId,
      visitaId: null,
      pasta: params.pasta,
      nome: params.nome.trim() || params.file.name,
      tipo: params.file.type || null,
      tamanho: params.file.size,
      assetId,
      url: null,
      validade: params.validade,
      obs: params.obs?.trim() || null,
      enviadoEm: now,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapAnexoAppToRow(record);
    const { data, error } = await client.from('anexos').insert(row).select('*').single();

    if (error) {
      await client.storage.from(STORAGE_BUCKET_ANEXOS).remove([assetId]);
      throw new Error(`Falha ao registrar anexo no banco: ${error.message}`);
    }

    return mapAnexoRowToApp(data as AnexoRow);
  }

  async updateAnexoMeta(params: UpdateAnexoMetaParams): Promise<Anexo> {
    const client = this.getClient();
    const { data, error } = await client
      .from('anexos')
      .update({
        nome: params.nome.trim(),
        pasta: params.pasta,
        validade: params.validade,
        obs: params.obs?.trim() || null,
      })
      .eq('id', params.id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Falha ao atualizar anexo: ${error.message}`);
    }

    return mapAnexoRowToApp(data as AnexoRow);
  }

  async deleteAnexo(anexo: Anexo): Promise<void> {
    const client = this.getClient();
    // Reversão do checklist ANTES de apagar o anexo (achado 9): se a
    // limpeza falhar, o anexo é preservado e o erro é visível — nunca
    // apaga o arquivo deixando um "tem" órfão no checklist.
    const { error: checklistError } = await client
      .from('checklist')
      .update({
        status: 'falta',
        anexo_id: null,
        validade: null,
        origem_tem: null,
        tem_em: null,
        tem_arquivo_id: null,
      })
      .eq('anexo_id', anexo.id)
      .eq('status', 'tem');
    if (checklistError) {
      if (isMissingColumnErrorFor('origem_tem', checklistError)) {
        // Migração 011 ainda não aplicada: reverte sem as colunas de
        // auditoria (que nem existem no banco).
        const { error: fallbackError } = await client
          .from('checklist')
          .update({ status: 'falta', anexo_id: null, validade: null })
          .eq('anexo_id', anexo.id)
          .eq('status', 'tem');
        if (fallbackError) {
          throw new Error(
            `Falha ao reverter o checklist do anexo: ${fallbackError.message}`
          );
        }
      } else {
        throw new Error(
          `Falha ao reverter o checklist do anexo: ${checklistError.message}`
        );
      }
    }
    // Itens 'falta'/'n.a.' que referenciem o anexo: só desvinculam o
    // anexo (a validade manual, se houver, é da RT e se mantém).
    const { error: unlinkError } = await client
      .from('checklist')
      .update({ anexo_id: null })
      .eq('anexo_id', anexo.id);
    if (unlinkError) {
      throw new Error(
        `Falha ao desvincular o anexo do checklist: ${unlinkError.message}`
      );
    }
    const { error: dbError } = await client.from('anexos').delete().eq('id', anexo.id);
    if (dbError) {
      throw new Error(`Falha ao excluir registro do anexo: ${dbError.message}`);
    }
    await client.storage.from(STORAGE_BUCKET_ANEXOS).remove([anexo.assetId]);
  }

  async getAnexoViewUrl(anexo: Anexo): Promise<string | null> {
    const client = this.getClient();
    const { data, error } = await client.storage
      .from(STORAGE_BUCKET_ANEXOS)
      .createSignedUrl(anexo.assetId, 60 * 30);

    if (error || !data?.signedUrl) {
      return null;
    }
    this.registrarLeitura('anexo', anexo.id);
    return data.signedUrl;
  }

  async saveChecklistItem(params: SaveChecklistItemParams): Promise<ChecklistItem> {
    const client = this.getClient();
    const now = new Date().toISOString();
    const id = `${params.estabId}__${params.key}`;

    // Auditoria do "tem" (migração 011 — CONTRATO §3 regra 1): ler o
    // item atual para preservar origem/data/arquivo quando ele já era
    // 'tem' e os campos não foram informados (ver
    // resolveOrigemTemAoSalvar). A leitura é best-effort — se falhar,
    // o upsert abaixo continua e surfaceia o erro real.
    const { data: existingRow } = await client
      .from('checklist')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    const existing = existingRow
      ? mapChecklistRowToApp(existingRow as ChecklistRow)
      : null;
    const audit = resolveOrigemTemAoSalvar(params, existing, now);

    const record: ChecklistItem = {
      id,
      estabId: params.estabId,
      key: params.key,
      status: params.status,
      anexoId: params.anexoId,
      validade: params.validade,
      origemTem: audit.origemTem,
      temEm: audit.temEm,
      temArquivoId: audit.temArquivoId,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapChecklistAppToRow(record);
    const { data, error } = await client
      .from('checklist')
      .upsert(row, { onConflict: 'estab_id,key' })
      .select('*')
      .single();

    if (error) {
      if (isMissingColumnErrorFor('origem_tem', error)) {
        throw new Error(
          `As colunas de auditoria do "tem" ainda não existem na tabela "checklist". ${MIGRACAO_011_MSG}`
        );
      }
      throw new Error(`Falha ao salvar item do checklist: ${error.message}`);
    }

    return mapChecklistRowToApp(data as ChecklistRow);
  }

  // ==========================================================================
  // CLASSIFICAÇÃO DE CONTEÚDO DO CHECKLIST (migração 011)
  // CONTRATO §3 regra 1; PLANO-ONDA3.md §4; DECISOES-ONDA2.md §29 (Q7/Q8).
  // A fila de "a revisar" é registro permanente (sem DELETE): aceitar
  // marca o checklist como "Tem (confirmado pela RT)"; rejeitar só
  // registra a decisão com quem decidiu e quando.
  // ==========================================================================

  async loadRevisoes(estabId?: string): Promise<RevisaoClassificacao[]> {
    const client = this.getClient();
    const { data, error } = await selecionarTudoPaginado(client, 'revisao_classificacao', (q) => {
      let query = q.order('criado_em', { ascending: false });
      if (estabId) {
        query = query.eq('estab_id', estabId);
      }
      return query;
    });

    if (error) {
      if (isMissingTableErrorFor('revisao_classificacao', error)) {
        throw new Error(
          `A tabela "revisao_classificacao" ainda não foi criada no Supabase. ${MIGRACAO_011_MSG}`
        );
      }
      throw new Error(`Erro ao carregar revisões de classificação: ${error.message}`);
    }

    return ((data ?? []) as RevisaoClassificacaoRow[]).map(
      mapRevisaoClassificacaoRowToApp
    );
  }

  async createRevisao(input: {
    estabId: string;
    anexoId: string | null;
    classificacaoSugerida: string | null;
    confianca: number | null;
    trechoLido: string | null;
    motivo: string;
    fonteLeitura: FonteLeitura;
  }): Promise<RevisaoClassificacao> {
    const client = this.getClient();
    const now = new Date().toISOString();

    const record: RevisaoClassificacao = {
      id: generateId('revisao'),
      estabId: input.estabId,
      anexoId: input.anexoId,
      classificacaoSugerida: input.classificacaoSugerida,
      confianca: input.confianca,
      trechoLido: input.trechoLido,
      motivo: input.motivo,
      fonteLeitura: input.fonteLeitura,
      status: 'pendente',
      decididoPor: null,
      decididoEm: null,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapRevisaoClassificacaoAppToRow(record);
    const { data, error } = await client
      .from('revisao_classificacao')
      .insert(row)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('revisao_classificacao', error)) {
        throw new Error(
          `A tabela "revisao_classificacao" ainda não foi criada no Supabase. ${MIGRACAO_011_MSG}`
        );
      }
      throw new Error(`Não foi possível registrar a revisão: ${error.message}`);
    }

    return mapRevisaoClassificacaoRowToApp(data as RevisaoClassificacaoRow);
  }

  async decidirRevisao(
    id: string,
    aceitar: boolean,
    decididoPor: string,
    itemKey?: string
  ): Promise<RevisaoClassificacao> {
    const client = this.getClient();
    const now = new Date().toISOString();

    const { data: found, error: readError } = await client
      .from('revisao_classificacao')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (readError) {
      if (isMissingTableErrorFor('revisao_classificacao', readError)) {
        throw new Error(
          `A tabela "revisao_classificacao" ainda não foi criada no Supabase. ${MIGRACAO_011_MSG}`
        );
      }
      throw new Error(`Erro ao carregar a revisão: ${readError.message}`);
    }
    if (!found) {
      throw new Error('Revisão de classificação não encontrada.');
    }

    const revisao = mapRevisaoClassificacaoRowToApp(found as RevisaoClassificacaoRow);
    // Portão (reconciliação): a RT pode aceitar escolhendo o item na hora
    // — o item escolhido vale quando não há sugestão gravada. Quando há
    // item escolhido, ele é gravado na revisão para a auditoria ficar
    // verdadeira (a sugestão original era null ou diferente).
    const chave = itemKey ?? revisao.classificacaoSugerida;
    if (aceitar && !chave) {
      throw new Error('Escolha o item do checklist antes de aceitar.');
    }

    const status = aceitar ? 'aceito' : 'rejeitado';
    const { data, error } = await client
      .from('revisao_classificacao')
      .update({
        status,
        decidido_por: decididoPor,
        decidido_em: now,
        ...(itemKey ? { classificacao_sugerida: itemKey } : {}),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Não foi possível decidir a revisão: ${error.message}`);
    }

    const decidida = mapRevisaoClassificacaoRowToApp(data as RevisaoClassificacaoRow);

    if (aceitar) {
      // Marcar o checklist como "Tem (confirmado pela RT)" (CONTRATO
      // §3 regra 1): preserva a validade atual do item e o anexo
      // vinculado quando a revisão não trouxe anexo. A checagem
      // abaixo repete a guarda de cima para estreitar `chave` aqui.
      if (!chave) {
        throw new Error('Escolha o item do checklist antes de aceitar.');
      }
      const { data: existingRow } = await client
        .from('checklist')
        .select('*')
        .eq('estab_id', revisao.estabId)
        .eq('key', chave)
        .maybeSingle();
      const existingItem = existingRow
        ? mapChecklistRowToApp(existingRow as ChecklistRow)
        : null;
      await this.saveChecklistItem({
        estabId: revisao.estabId,
        key: chave,
        status: 'tem',
        anexoId: revisao.anexoId ?? existingItem?.anexoId ?? null,
        validade: existingItem?.validade ?? null,
        origemTem: 'confirmado_rt',
        temEm: now,
        temArquivoId: revisao.anexoId,
      });
    }

    return decidida;
  }

  async loadChecklistSetor(): Promise<ChecklistSetor[]> {
    const client = this.getClient();
    const { data, error } = await selecionarTudoPaginado(client, 'checklist_setor', (q) => q.order('segmento', { ascending: true }) .order('checklist_key', { ascending: true }));

    if (error) {
      if (isMissingTableErrorFor('checklist_setor', error)) {
        throw new Error(
          `A tabela "checklist_setor" ainda não foi criada no Supabase. ${MIGRACAO_011_MSG}`
        );
      }
      throw new Error(`Erro ao carregar checklist por setor: ${error.message}`);
    }

    return ((data ?? []) as ChecklistSetorRow[]).map(mapChecklistSetorRowToApp);
  }

  async updateChecklistSetor(
    id: string,
    status: 'confirmado'
  ): Promise<ChecklistSetor> {
    const client = this.getClient();
    const now = new Date().toISOString();

    const { data: found, error: readError } = await client
      .from('checklist_setor')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (readError) {
      if (isMissingTableErrorFor('checklist_setor', readError)) {
        throw new Error(
          `A tabela "checklist_setor" ainda não foi criada no Supabase. ${MIGRACAO_011_MSG}`
        );
      }
      throw new Error(`Erro ao carregar o extra por ramo: ${readError.message}`);
    }
    if (!found) {
      throw new Error('Extra por ramo não encontrado.');
    }

    const { data, error } = await client
      .from('checklist_setor')
      .update({ status, atualizado_em: now })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Não foi possível confirmar o extra por ramo: ${error.message}`);
    }

    return mapChecklistSetorRowToApp(data as ChecklistSetorRow);
  }

  // Base ampliada — Implementação B (§58): criar um extra por ramo no
  // app. Nasce sempre 'a_conferir' (o status é fixo aqui — nunca
  // passado pelo input); duplicata de (segmento, checklistKey) lança
  // erro antes do INSERT (a constraint unique da 011 também barra).
  async createChecklistSetor(
    input: ChecklistSetorInput
  ): Promise<ChecklistSetor> {
    const segmento = input.segmento.trim();
    const checklistKey = input.checklistKey.trim();
    const normaSlug = input.normaSlug?.trim() || null;
    if (!segmento) {
      throw new Error('Informe o ramo (segmento) do extra por ramo.');
    }
    if (!checklistKey) {
      throw new Error('Informe a chave do item extra (ex.: plano_appcc).');
    }
    const client = this.getClient();
    const { data: existing, error: readError } = await client
      .from('checklist_setor')
      .select('id')
      .eq('segmento', segmento)
      .eq('checklist_key', checklistKey)
      .maybeSingle();
    if (readError) {
      if (isMissingTableErrorFor('checklist_setor', readError)) {
        throw new Error(
          `A tabela "checklist_setor" ainda não foi criada no Supabase. ${MIGRACAO_011_MSG}`
        );
      }
      throw new Error(`Erro ao verificar o extra por ramo: ${readError.message}`);
    }
    if (existing) {
      throw new Error(
        `Já existe um extra por ramo "${checklistKey}" para "${segmento}".`
      );
    }
    const { data, error } = await client
      .from('checklist_setor')
      .insert({
        segmento,
        checklist_key: checklistKey,
        norma_slug: normaSlug,
        status: 'a_conferir',
      })
      .select('*')
      .single();
    if (error) {
      throw new Error(`Não foi possível criar o extra por ramo: ${error.message}`);
    }
    return mapChecklistSetorRowToApp(data as ChecklistSetorRow);
  }

  // ==========================================================================
  // ONDA §63 — ASSISTENTE v1 + "ANEXE" UNIVERSAL (migração 029)
  // Autonomia v1: nada grava automaticamente — o recebido guarda o
  // arquivo + a proposta, e só a confirmação da RT (arquivarRecebido)
  // cria o Anexo do cliente. Bucket privado `anexos`, prefixo
  // `recebidos/` enquanto não arquivado; signed URL, nunca pública.
  // ==========================================================================

  async loadAssistente(): Promise<{
    recebidos: AssistenteRecebido[];
    acoes: AssistenteAcao[];
  }> {
    const client = this.getClient();
    const [recebidosRes, acoesRes] = await Promise.all([
      selecionarTudoPaginado(client, 'assistente_recebidos', (q) => q.order('criado_em', { ascending: false })),
      selecionarTudoPaginado(client, 'assistente_acoes', (q) => q.order('criado_em', { ascending: false })),
    ]);
    // Tolerante a tabela ausente (029 não aplicada): arrays vazios.
    return {
      recebidos: loadRecebidosTolerant(recebidosRes),
      acoes: loadAcoesTolerant(acoesRes),
    };
  }

  async receberArquivo(params: {
    file: File;
    nome: string;
  }): Promise<AssistenteRecebido> {
    const client = this.getClient();
    const now = new Date().toISOString();
    const id = generateId('recebido');
    const nome = params.nome.trim() || params.file.name;
    const cleanName = sanitizeFileName(params.file.name) || 'arquivo';
    const assetId = `recebidos/${id}_${cleanName}`;

    const uploadRes = await client.storage
      .from(STORAGE_BUCKET_ANEXOS)
      .upload(assetId, params.file, {
        contentType: params.file.type || undefined,
        upsert: false,
      });
    if (uploadRes.error) {
      throw new Error(
        `Falha ao enviar o arquivo ao Storage: ${uploadRes.error.message}`
      );
    }

    // Status 'recebido' gravado ANTES de qualquer leitura/classificação
    // (nada se perde se falhar depois); sugestão nasce vazia.
    const record: AssistenteRecebido = {
      id,
      estabId: null,
      nome,
      tipo: params.file.type || null,
      tamanho: params.file.size,
      assetId,
      status: 'recebido',
      classificacaoSugerida: null,
      confianca: null,
      motivo: null,
      validadeSugerida: null,
      pastaSugerida: null,
      ehAso: false,
      anexoId: null,
      criadoEm: now,
      atualizadoEm: now,
    };
    const row = mapAssistenteRecebidoAppToRow(record);
    const { data, error } = await client
      .from('assistente_recebidos')
      .insert(row)
      .select('*')
      .single();
    if (error) {
      // Rollback do asset (mesmo padrão de uploadAnexo): sem registro,
      // o arquivo não fica órfão no bucket.
      await client.storage.from(STORAGE_BUCKET_ANEXOS).remove([assetId]);
      throw erroEscritaAssistente('Não foi possível registrar o arquivo recebido', error);
    }
    return mapAssistenteRecebidoRowToApp(data as AssistenteRecebidoRow);
  }

  async atualizarRecebido(
    id: string,
    patch: AssistenteRecebidoPatch
  ): Promise<AssistenteRecebido> {
    const client = this.getClient();
    const rowPatch: Record<string, unknown> = {};
    if (patch.estabId !== undefined) rowPatch.estab_id = patch.estabId;
    if (patch.status !== undefined) rowPatch.status = patch.status;
    if (patch.classificacaoSugerida !== undefined)
      rowPatch.classificacao_sugerida = patch.classificacaoSugerida;
    if (patch.confianca !== undefined) rowPatch.confianca = patch.confianca;
    if (patch.motivo !== undefined) rowPatch.motivo = patch.motivo;
    if (patch.validadeSugerida !== undefined)
      rowPatch.validade_sugerida = patch.validadeSugerida;
    if (patch.pastaSugerida !== undefined)
      rowPatch.pasta_sugerida = patch.pastaSugerida;
    if (patch.ehAso !== undefined) rowPatch.eh_aso = patch.ehAso;
    if (patch.anexoId !== undefined) rowPatch.anexo_id = patch.anexoId;
    if (patch.assetId !== undefined) rowPatch.asset_id = patch.assetId;

    const { data, error } = await client
      .from('assistente_recebidos')
      .update(rowPatch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) {
      throw erroEscritaAssistente('Não foi possível atualizar o arquivo recebido', error);
    }
    return mapAssistenteRecebidoRowToApp(data as AssistenteRecebidoRow);
  }

  async arquivarRecebido(
    recebido: AssistenteRecebido,
    ajustes: { estabId: string; pasta: string; validade: string | null }
  ): Promise<{ recebido: AssistenteRecebido; anexo: Anexo }> {
    if (!ajustes.estabId.trim()) {
      throw new Error('Escolha o cliente antes de arquivar.');
    }
    if (!recebido.assetId.trim()) {
      throw new Error(
        'O arquivo deste recebido já foi removido — não dá para arquivar.'
      );
    }
    const client = this.getClient();
    const now = new Date().toISOString();
    const anexoId = generateId('anexo');
    const cleanName = sanitizeFileName(recebido.nome) || 'arquivo';
    const origem = recebido.assetId;
    const destino = `${ajustes.estabId}/${anexoId}_${cleanName}`;

    // 1. Mover o asset para o padrão de uploadAnexo. Se o move falhar,
    //    copiar + remover a origem. Se nada disso der, o recebido fica
    //    como está (nunca arquivado sem anexo).
    const moveRes = await client.storage
      .from(STORAGE_BUCKET_ANEXOS)
      .move(origem, destino);
    if (moveRes.error) {
      const copyRes = await client.storage
        .from(STORAGE_BUCKET_ANEXOS)
        .copy(origem, destino);
      if (copyRes.error) {
        throw new Error(
          `Não foi possível mover o arquivo para a pasta do cliente: ${copyRes.error.message}`
        );
      }
      // Cópia feita: remover a origem (melhor esforço — se falhar, sobra
      // uma cópia órfã em recebidos/, mas o anexo válido já existe).
      await client.storage.from(STORAGE_BUCKET_ANEXOS).remove([origem]);
    }

    // 2. Insert do Anexo real. Se falhar, devolver o asset à origem
    //    (melhor esforço) e o recebido continua aguardando revisão.
    const anexoRecord: Anexo = {
      id: anexoId,
      estabId: ajustes.estabId,
      visitaId: null,
      pasta: ajustes.pasta,
      nome: recebido.nome,
      tipo: recebido.tipo,
      tamanho: recebido.tamanho,
      assetId: destino,
      url: null,
      validade: ajustes.validade,
      obs: null,
      enviadoEm: now,
      criadoEm: now,
      atualizadoEm: now,
    };
    const { data: anexoData, error: anexoError } = await client
      .from('anexos')
      .insert(mapAnexoAppToRow(anexoRecord))
      .select('*')
      .single();
    if (anexoError) {
      await client.storage
        .from(STORAGE_BUCKET_ANEXOS)
        .move(destino, origem)
        .catch(() => undefined);
      throw new Error(
        `Não foi possível registrar o anexo do cliente: ${anexoError.message}`
      );
    }
    const anexo = mapAnexoRowToApp(anexoData as AnexoRow);

    // 3. Só agora o recebido vira 'arquivado'. Se este update falhar,
    //    compensar (apagar o anexo criado e devolver o asset) para não
    //    deixar anexo duplicado numa nova tentativa.
    try {
      const atualizado = await this.atualizarRecebido(recebido.id, {
        estabId: ajustes.estabId,
        status: 'arquivado',
        anexoId: anexo.id,
        assetId: destino,
      });
      return { recebido: atualizado, anexo };
    } catch (err) {
      await client.from('anexos').delete().eq('id', anexo.id);
      await client.storage
        .from(STORAGE_BUCKET_ANEXOS)
        .move(destino, origem)
        .catch(() => undefined);
      throw err;
    }
  }

  async descartarRecebido(id: string): Promise<AssistenteRecebido> {
    // Só o status: o arquivo fica no bucket até a limpeza explícita.
    return this.atualizarRecebido(id, { status: 'descartado' });
  }

  async expurgarRecebido(id: string): Promise<void> {
    const client = this.getClient();
    const { data: found, error: readError } = await client
      .from('assistente_recebidos')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (readError) {
      throw erroEscritaAssistente('Erro ao localizar o arquivo recebido', readError);
    }
    if (!found) {
      throw new Error('Arquivo recebido não encontrado.');
    }
    const recebido = mapAssistenteRecebidoRowToApp(
      found as AssistenteRecebidoRow
    );
    // Asset primeiro: se a remoção falhar, o registro permanece e dá
    // para tentar de novo — nunca apagar o registro deixando o arquivo
    // (que pode ser ASO) órfão no bucket.
    if (recebido.assetId.trim()) {
      const removeRes = await client.storage
        .from(STORAGE_BUCKET_ANEXOS)
        .remove([recebido.assetId]);
      if (removeRes.error) {
        throw new Error(
          `Não foi possível remover o arquivo do Storage: ${removeRes.error.message}`
        );
      }
    }
    const { error } = await client
      .from('assistente_recebidos')
      .delete()
      .eq('id', id);
    if (error) {
      throw erroEscritaAssistente('Não foi possível expurgar o arquivo recebido', error);
    }
    // O log sombra permanece: a FK de assistente_acoes é ON DELETE
    // SET NULL (migração 029).
  }

  async limparDescartados(ids: string[]): Promise<AssistenteRecebido[]> {
    if (ids.length === 0) return [];
    const client = this.getClient();
    const { data, error } = await client
      .from('assistente_recebidos')
      .select('*')
      .in('id', ids);
    if (error) {
      throw erroEscritaAssistente('Erro ao localizar os arquivos descartados', error);
    }
    // Defensivo: só limpa quem está mesmo 'descartado' com arquivo.
    const alvos = ((data ?? []) as AssistenteRecebidoRow[])
      .map(mapAssistenteRecebidoRowToApp)
      .filter((r) => r.status === 'descartado' && r.assetId.trim());
    if (alvos.length === 0) return [];

    const removeRes = await client.storage
      .from(STORAGE_BUCKET_ANEXOS)
      .remove(alvos.map((r) => r.assetId));
    if (removeRes.error) {
      throw new Error(
        `Não foi possível remover os arquivos descartados do Storage: ${removeRes.error.message}`
      );
    }
    const atualizados: AssistenteRecebido[] = [];
    for (const alvo of alvos) {
      atualizados.push(await this.atualizarRecebido(alvo.id, { assetId: '' }));
    }
    return atualizados;
  }

  async registrarAcaoSombra(
    acao: Omit<AssistenteAcao, 'id'>
  ): Promise<AssistenteAcao> {
    const record: AssistenteAcao = { ...acao, id: generateId('acao') };
    try {
      const client = this.getClient();
      const { data, error } = await client
        .from('assistente_acoes')
        .insert(mapAssistenteAcaoAppToRow(record))
        .select('*')
        .single();
      if (error) return record;
      return mapAssistenteAcaoRowToApp(data as AssistenteAcaoRow);
    } catch {
      // Log sombra NUNCA quebra o fluxo (tabela ausente da 029, rede,
      // o que for): devolve o objeto local, que não persiste.
      return record;
    }
  }

  async getRecebidoViewUrl(
    recebido: AssistenteRecebido
  ): Promise<string | null> {
    if (!recebido.assetId.trim()) return null;
    const client = this.getClient();
    const { data, error } = await client.storage
      .from(STORAGE_BUCKET_ANEXOS)
      .createSignedUrl(recebido.assetId, 60 * 30);
    if (error || !data?.signedUrl) {
      return null;
    }
    this.registrarLeitura('documento', recebido.id);
    return data.signedUrl;
  }

  // ==========================================================================
  // ONDA 3D — TREINAMENTOS (migração 014)
  // PLANO-ONDA3.md §3.4; DECISOES-ONDA2.md §29 (Q10). Módulos
  // interativos com registro de conclusão por lição; sem certificado
  // na v1; sem DELETE. O `conteudo` jsonb só é interpretado pelo
  // mapper (mapTreinamentoRowToApp) — o repositório só persiste.
  // ==========================================================================

  async loadTreinamentos(): Promise<Treinamento[]> {
    const client = this.getClient();
    const { data, error } = await selecionarTudoPaginado(client, 'treinamentos', (q) => q.order('ordem', { ascending: true }));

    if (error) {
      if (isMissingTableErrorFor('treinamentos', error)) {
        throw new Error(
          `A tabela "treinamentos" ainda não foi criada no Supabase. ${MIGRACAO_014_MSG}`
        );
      }
      throw new Error(`Erro ao carregar treinamentos: ${error.message}`);
    }

    return ((data ?? []) as TreinamentoRow[]).map(mapTreinamentoRowToApp);
  }

  async loadProgresso(estabId?: string | null): Promise<TreinamentoProgresso[]> {
    const client = this.getClient();
    const { data, error } = await selecionarTudoPaginado(client, 'treinamento_progresso', (q) => {
      let query = q.order('concluido_em', { ascending: false });
      if (estabId) {
        query = query.or(`estab_id.eq.${estabId},estab_id.is.null`);
      }
      return query;
    });

    if (error) {
      if (isMissingTableErrorFor('treinamento_progresso', error)) {
        throw new Error(
          `A tabela "treinamento_progresso" ainda não foi criada no Supabase. ${MIGRACAO_014_MSG}`
        );
      }
      throw new Error(`Erro ao carregar progresso de treinamentos: ${error.message}`);
    }

    return ((data ?? []) as TreinamentoProgressoRow[]).map(
      mapTreinamentoProgressoRowToApp
    );
  }

  async concluirLicao(input: {
    treinamentoId: string;
    licaoId: string;
    estabId?: string | null;
    por: string;
  }): Promise<TreinamentoProgresso> {
    const treinamentoId = input.treinamentoId?.trim();
    const licaoId = input.licaoId?.trim();
    const por = input.por?.trim();
    if (!treinamentoId || !licaoId) {
      throw new Error('Treinamento e lição são obrigatórios para registrar a conclusão.');
    }
    if (!por) {
      throw new Error('Informe quem concluiu a lição.');
    }
    const estabId = input.estabId?.trim() ? input.estabId.trim() : null;

    const client = this.getClient();

    // Idempotência: mesma lição + mesmo treinamento + mesmo estabId
    // + mesmo `por` não duplica — retorna o registro existente.
    let existingQuery = client
      .from('treinamento_progresso')
      .select('*')
      .eq('treinamento_id', treinamentoId)
      .eq('licao_id', licaoId)
      .eq('por', por);
    existingQuery = estabId
      ? existingQuery.eq('estab_id', estabId)
      : existingQuery.is('estab_id', null);
    const { data: found, error: readError } = await existingQuery.maybeSingle();

    if (readError) {
      if (isMissingTableErrorFor('treinamento_progresso', readError)) {
        throw new Error(
          `A tabela "treinamento_progresso" ainda não foi criada no Supabase. ${MIGRACAO_014_MSG}`
        );
      }
      throw new Error(`Erro ao verificar o progresso da lição: ${readError.message}`);
    }
    if (found) {
      return mapTreinamentoProgressoRowToApp(found as TreinamentoProgressoRow);
    }

    const record: TreinamentoProgresso = {
      id: generateId('progresso'),
      treinamentoId,
      licaoId,
      estabId,
      concluidoEm: new Date().toISOString(),
      por,
    };

    const row = mapTreinamentoProgressoAppToRow(record);
    const { data, error } = await client
      .from('treinamento_progresso')
      .insert(row)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('treinamento_progresso', error)) {
        throw new Error(
          `A tabela "treinamento_progresso" ainda não foi criada no Supabase. ${MIGRACAO_014_MSG}`
        );
      }
      throw new Error(`Não foi possível registrar a conclusão da lição: ${error.message}`);
    }

    return mapTreinamentoProgressoRowToApp(data as TreinamentoProgressoRow);
  }

  async createVisita(input: VisitaInput): Promise<Visita> {
    assertValidVisitaInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();
    const metrics = calculateVisitaMetrics(input.itens, input.ncs);

    const record: Visita = {
      id: generateId('visita'),
      estabId: input.estabId,
      data: input.data,
      tipo: input.tipo.trim(),
      status: input.status,
      itens: input.itens,
      nc: metrics.nc,
      ncs: input.ncs,
      temps: input.temps,
      setores: input.setores,
      obs: input.obs?.trim() || null,
      pct: metrics.pct,
      assinatura: normalizarAssinaturaVisita(input.assinatura),
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapVisitaAppToRow(record);
    const { data, error } = await client.from('visitas').insert(row).select('*').single();

    if (error) {
      if (isMissingTableError(error)) {
        throw new Error(
          'A tabela "visitas" ainda não foi criada no Supabase. Execute o script incremental supabase/onda1_visitas.sql no SQL Editor.'
        );
      }
      // Assinatura registrada sem a coluna (059 não aplicada): erro
      // claro, nunca salvar a visita descartando o registro.
      if (record.assinatura && ehErroColunaAssinaturaAusente(error)) {
        throw new Error(MIGRACAO_059_MSG);
      }
      throw new Error(`Não foi possível registrar a visita técnica: ${error.message}`);
    }

    return mapVisitaRowToApp(data as VisitaRow);
  }

  async updateVisita(id: string, input: VisitaInput): Promise<Visita> {
    assertValidVisitaInput(input);
    const client = this.getClient();
    const metrics = calculateVisitaMetrics(input.itens, input.ncs);

    // assinatura undefined = não mexer no registro gravado (update
    // parcial de NC); null limpa; objeto grava (saneado).
    const patch: Record<string, unknown> = {
      estab_id: input.estabId,
      data: input.data,
      tipo: input.tipo.trim(),
      status: input.status,
      itens: input.itens,
      nc: metrics.nc,
      ncs: input.ncs,
      temps: input.temps,
      setores: input.setores,
      obs: input.obs?.trim() || null,
      pct: metrics.pct,
    };
    if (input.assinatura !== undefined) {
      patch.assinatura = normalizarAssinaturaVisita(input.assinatura);
    }

    let { data, error } = await client
      .from('visitas')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();

    if (error && ehErroColunaAssinaturaAusente(error)) {
      if (patch.assinatura) {
        // Registro de ciência/recusa não se descarta em silêncio.
        throw new Error(MIGRACAO_059_MSG);
      }
      if ('assinatura' in patch) {
        // Limpar (null) antes da 059: não há o que limpar no banco —
        // repetir sem a coluna, o resto da visita salva normal.
        const { assinatura: _omitida, ...semAssinatura } = patch;
        ({ data, error } = await client
          .from('visitas')
          .update(semAssinatura)
          .eq('id', id)
          .select('*')
          .single());
      }
    }

    if (error) {
      if (isMissingTableError(error)) {
        throw new Error(
          'A tabela "visitas" ainda não foi criada no Supabase. Execute o script incremental supabase/onda1_visitas.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível atualizar a visita técnica: ${error.message}`);
    }

    return mapVisitaRowToApp(data as VisitaRow);
  }

  async deleteVisita(id: string): Promise<void> {
    const client = this.getClient();
    const { error } = await client.from('visitas').delete().eq('id', id);
    if (error) {
      throw new Error(`Não foi possível excluir a visita técnica: ${error.message}`);
    }
  }

  async saveReferenciaTemperatura(
    ref: TempReferenciaLocal
  ): Promise<TempReferenciaLocal> {
    const client = this.getClient();
    const row = mapReferenciaTemperaturaAppToRow(ref);
    const { data, error } = await client
      .from('referencias_temperatura')
      .upsert(row, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) {
      if (isMissingReferenciasTableError(error)) {
        throw new Error(
          'A tabela "referencias_temperatura" ainda não foi criada no Supabase. Execute o script incremental supabase/onda1_referencias_temperatura.sql no SQL Editor.'
        );
      }
      throw new Error(
        `Não foi possível salvar a referência de temperatura: ${error.message}`
      );
    }

    return mapReferenciaTemperaturaRowToApp(data as ReferenciaTemperaturaRow);
  }

  // ==========================================================================
  // BLOCO 2A — Financeiro/recibos, agenda, rotina, tempo (migração 005)
  // CONTRATO §3 regra 4: o número REC-AAAA-NNNN só é gerado ao marcar
  // como paga; o contador nunca diminui nem reutiliza número.
  // ==========================================================================

  async loadFinanceiro(): Promise<LoadFinanceiroResult> {
    const client = this.getClient();

    const [financeiroRes, agendaRes, rotinaRes, tempoRes, contadoresRes] =
      await Promise.all([
        selecionarTudoPaginado(client, 'financeiro', (q) => q.order('vencimento', { ascending: true, nullsFirst: false })),
        selecionarTudoPaginado(client, 'agenda', (q) => q.order('dia', { ascending: true })),
        selecionarTudoPaginado(client, 'rotina', (q) => q.order('titulo', { ascending: true })),
        selecionarTudoPaginado(client, 'tempo', (q) => q.order('data', { ascending: false })),
        client.from('contadores').select('*').eq('id', 'recibos').maybeSingle(),
      ]);

    // Carga tolerante a tabela ausente (mesmo padrão de visitas /
    // referencias_temperatura em loadAll): a migração 005 cria as 5
    // tabelas juntas, então a ausência de qualquer uma delas significa
    // migração ainda não aplicada — voltar vazio sem lançar erro.
    const emptyResult: LoadFinanceiroResult = {
      financeiro: [],
      agenda: [],
      rotinas: [],
      tempo: [],
      contadorRecibos: 0,
      financeiroTableMissing: true,
    };
    if (financeiroRes.error && isMissingTableErrorFor('financeiro', financeiroRes.error)) {
      return emptyResult;
    }
    if (agendaRes.error && isMissingTableErrorFor('agenda', agendaRes.error)) {
      return emptyResult;
    }
    if (rotinaRes.error && isMissingTableErrorFor('rotina', rotinaRes.error)) {
      return emptyResult;
    }
    if (tempoRes.error && isMissingTableErrorFor('tempo', tempoRes.error)) {
      return emptyResult;
    }
    if (contadoresRes.error && isMissingTableErrorFor('contadores', contadoresRes.error)) {
      return emptyResult;
    }

    if (financeiroRes.error) {
      throw new Error(`Erro ao carregar financeiro: ${financeiroRes.error.message}`);
    }
    if (agendaRes.error) {
      throw new Error(`Erro ao carregar agenda: ${agendaRes.error.message}`);
    }
    if (rotinaRes.error) {
      throw new Error(`Erro ao carregar rotinas: ${rotinaRes.error.message}`);
    }
    if (tempoRes.error) {
      throw new Error(`Erro ao carregar tempo: ${tempoRes.error.message}`);
    }
    if (contadoresRes.error) {
      throw new Error(`Erro ao carregar contador de recibos: ${contadoresRes.error.message}`);
    }

    const contadorRow = contadoresRes.data as ContadoresRow | null;
    return {
      financeiro: ((financeiroRes.data ?? []) as FinanceiroRow[]).map(
        mapFinanceiroRowToApp
      ),
      agenda: ((agendaRes.data ?? []) as AgendaRow[]).map(mapAgendaRowToApp),
      rotinas: ((rotinaRes.data ?? []) as RotinaRow[]).map(mapRotinaRowToApp),
      tempo: ((tempoRes.data ?? []) as TempoRow[]).map(mapTempoRowToApp),
      contadorRecibos: contadorRow ? Number(contadorRow.n ?? 0) : 0,
      financeiroTableMissing: false,
    };
  }

  async createFinanceiro(input: FinanceiroInput): Promise<Financeiro> {
    assertValidFinanceiroInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    // O formulário nunca recebe pago/pagoEm/numero (CONTRATO §3 regra 4):
    // todo lançamento nasce em aberto; o número só existe após
    // marcarFinanceiroPago.
    const record: Financeiro = {
      id: generateId('financeiro'),
      estabId: input.estabId,
      tipo: input.tipo,
      descricao: input.descricao.trim(),
      valor: input.valor,
      vencimento: input.vencimento,
      pago: false,
      pagoEm: null,
      numero: null,
      formaPagamento: input.formaPagamento?.trim() || null,
      cpfCnpjPagador: input.cpfCnpjPagador?.trim() || null,
      origemContratoId: input.origemContratoId ?? null,
      competencia: input.competencia ?? null,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapFinanceiroAppToRow(record);
    let { data, error } = await client
      .from('financeiro')
      .insert(row)
      .select('*')
      .single();

    // §78: banco pré-migração 040 não tem contrato_id/competencia —
    // grava sem a chave (a idempotência fica na lógica) em vez de travar.
    if (
      error &&
      (isMissingColumnErrorFor('contrato_id', error) ||
        isMissingColumnErrorFor('competencia', error))
    ) {
      const { contrato_id: _c, competencia: _comp, ...rowSemChave } = row;
      ({ data, error } = await client
        .from('financeiro')
        .insert(rowSemChave)
        .select('*')
        .single());
    }

    // §78: índice único parcial (contrato_id, competencia) — corrida
    // entre duas gerações devolve o lançamento já existente.
    if (
      error &&
      (error as { code?: string }).code === '23505' &&
      record.origemContratoId &&
      record.competencia
    ) {
      const existente = await client
        .from('financeiro')
        .select('*')
        .eq('contrato_id', record.origemContratoId)
        .eq('competencia', record.competencia)
        .maybeSingle();
      if (existente.data) {
        return mapFinanceiroRowToApp(existente.data as FinanceiroRow);
      }
    }

    if (error) {
      if (isMissingTableErrorFor('financeiro', error)) {
        throw new Error(
          'A tabela "financeiro" ainda não foi criada no Supabase. Execute a migração supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível registrar o lançamento financeiro: ${error.message}`);
    }

    return mapFinanceiroRowToApp(data as FinanceiroRow);
  }

  async updateFinanceiro(id: string, input: FinanceiroInput): Promise<Financeiro> {
    assertValidFinanceiroInput(input);
    const client = this.getClient();
    // Preservar o estado de pagamento: a edição não paga nem destrói
    // recibo — pagar é só via marcarFinanceiroPago.
    const current = await this.getFinanceiroRow(id);

    const { data, error } = await client
      .from('financeiro')
      .update({
        estab_id: input.estabId,
        tipo: input.tipo,
        descricao: input.descricao.trim(),
        valor: input.valor,
        vencimento: input.vencimento,
        forma_pagamento: input.formaPagamento?.trim() || null,
        cpf_cnpj_pagador: input.cpfCnpjPagador?.trim() || null,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('financeiro', error)) {
        throw new Error(
          'A tabela "financeiro" ainda não foi criada no Supabase. Execute a migração supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível atualizar o lançamento financeiro: ${error.message}`);
    }

    const updated = mapFinanceiroRowToApp(data as FinanceiroRow);
    // Garantia extra: o update acima não toca nas colunas de pagamento,
    // mas se o banco devolver algo divergente, vale o estado anterior.
    if (updated.pago !== current.pago || updated.numero !== current.numero) {
      return { ...updated, pago: current.pago, pagoEm: current.pagoEm, numero: current.numero };
    }
    return updated;
  }

  private async getFinanceiroRow(id: string): Promise<Financeiro> {
    const client = this.getClient();
    const { data, error } = await client
      .from('financeiro')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) {
      throw new Error('Lançamento financeiro não encontrado.');
    }
    return mapFinanceiroRowToApp(data as FinanceiroRow);
  }

  /**
   * Marca um lançamento como pago (CONTRATO §3 regra 4).
   *
   * - Já pago (com ou sem número): retorna como está — NUNCA gera um
   *   segundo número.
   * - `receber`: gera REC-AAAA-NNNN (ano da data de pagamento = hoje) a
   *   partir do contador `contadores` ('recibos') e do maior número já
   *   usado no ano; grava pago=true, pagoEm=hoje e o número.
   * - `pagar`: só pago=true e pagoEm=hoje; o número continua null e o
   *   contador NÃO é tocado (recibo só é emitido ao receber).
   *
   * ORDEM DAS ESCRITAS (receber): o contador é atualizado ANTES de
   * gravar o número no lançamento. Se a gravação do lançamento falhar,
   * o erro sobe e o lançamento continua em aberto (nunca fica pago sem
   * número); o contador já avançado NÃO volta — o número "queimado"
   * nunca é reutilizado, e uma nova tentativa gera o próximo número.
   * Não há transação multi-tabela no cliente Supabase; essa ordem é o
   * que garante a invariante "pago ⇒ com número (quando receber)".
   */
  async marcarFinanceiroPago(id: string, formaPagamento?: string): Promise<Financeiro> {
    const client = this.getClient();
    const current = await this.getFinanceiroRow(id);

    // Idempotente: já pago nunca gera segundo número (e nunca muda a
    // forma de pagamento registrada — o lançamento pago não é editável).
    if (current.pago) {
      return current;
    }

    const hoje = hojeISO();
    const ano = Number(hoje.slice(0, 4));
    // Forma de pagamento informada no ato (diálogo de confirmação):
    // última chance de preenchê-la — o lançamento pago não é editável.
    const formaPagamentoNormalizada =
      formaPagamento && formaPagamento.trim() ? formaPagamento.trim() : null;

    if (current.tipo === 'pagar') {
      const { data, error } = await client
        .from('financeiro')
        .update({
          pago: true,
          pago_em: hoje,
          ...(formaPagamentoNormalizada !== null
            ? { forma_pagamento: formaPagamentoNormalizada }
            : {}),
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) {
        throw new Error(`Não foi possível marcar o lançamento como pago: ${error.message}`);
      }
      return mapFinanceiroRowToApp(data as FinanceiroRow);
    }

    // tipo === 'receber': ler contador (linha 'recibos'; ausente = 0)
    // e o maior número já usado no ano corrente.
    const { data: contadorData, error: contadorError } = await client
      .from('contadores')
      .select('*')
      .eq('id', 'recibos')
      .maybeSingle();
    if (contadorError) {
      if (isMissingTableErrorFor('contadores', contadorError)) {
        throw new Error(
          'A tabela "contadores" ainda não foi criada no Supabase. Execute a migração supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível ler o contador de recibos: ${contadorError.message}`);
    }
    const contadorAtual = contadorData ? Number((contadorData as ContadoresRow).n ?? 0) : 0;

    const { data: numerosData, error: numerosError } = await client
      .from('financeiro')
      .select('numero')
      .like('numero', `REC-${ano}-%`);
    if (numerosError) {
      throw new Error(`Não foi possível verificar os recibos existentes: ${numerosError.message}`);
    }
    const maiorExistente = maiorNumeroReciboNoAno(
      ((numerosData ?? []) as { numero: string | null }[]).map((r) => r.numero),
      ano
    );

    const { numero, novoContador } = proximoNumeroRecibo(
      contadorAtual,
      ano,
      maiorExistente
    );

    // 1º — avançar o contador (upsert cria a linha 'recibos' se ausente).
    // Se falhar, nada foi pago e nada foi numerado: erro limpo.
    const { error: contadorUpdateError } = await client
      .from('contadores')
      .upsert({ id: 'recibos', n: novoContador }, { onConflict: 'id' });
    if (contadorUpdateError) {
      throw new Error(
        `Não foi possível atualizar o contador de recibos (lançamento continua em aberto, sem número): ${contadorUpdateError.message}`
      );
    }

    // 2º — gravar pago + número no lançamento. Se falhar, o erro sobe e
    // o lançamento segue em aberto; o número já consumido no contador
    // nunca é reutilizado (o contador nunca diminui).
    const { data, error } = await client
      .from('financeiro')
      .update({
        pago: true,
        pago_em: hoje,
        numero,
        ...(formaPagamentoNormalizada !== null
          ? { forma_pagamento: formaPagamentoNormalizada }
          : {}),
      })
      .eq('id', id)
      .select('*')
      .single();
    if (error) {
      throw new Error(
        `Não foi possível marcar o lançamento como pago (contador já avançado para ${novoContador}; o número ${numero} não será reutilizado): ${error.message}`
      );
    }

    return mapFinanceiroRowToApp(data as FinanceiroRow);
  }

  async createAgenda(input: AgendaInput): Promise<Agenda> {
    assertValidAgendaInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    const record: Agenda = {
      id: generateId('agenda'),
      titulo: input.titulo.trim(),
      dia: input.dia,
      inicio: input.inicio,
      fim: input.fim,
      area: input.area?.trim() || null,
      obs: input.obs?.trim() || null,
      feito: Boolean(input.feito),
      rotinaId: input.rotinaId,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapAgendaAppToRow(record);
    const { data, error } = await client.from('agenda').insert(row).select('*').single();

    if (error) {
      if (isMissingTableErrorFor('agenda', error)) {
        throw new Error(
          'A tabela "agenda" ainda não foi criada no Supabase. Execute a migração supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível registrar o compromisso: ${error.message}`);
    }

    return mapAgendaRowToApp(data as AgendaRow);
  }

  async updateAgenda(id: string, input: AgendaInput): Promise<Agenda> {
    assertValidAgendaInput(input);
    const client = this.getClient();

    const { data, error } = await client
      .from('agenda')
      .update({
        titulo: input.titulo.trim(),
        dia: input.dia,
        inicio: input.inicio,
        fim: input.fim,
        area: input.area?.trim() || null,
        obs: input.obs?.trim() || null,
        feito: Boolean(input.feito),
        rotina_id: input.rotinaId,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('agenda', error)) {
        throw new Error(
          'A tabela "agenda" ainda não foi criada no Supabase. Execute a migração supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível atualizar o compromisso: ${error.message}`);
    }

    return mapAgendaRowToApp(data as AgendaRow);
  }

  async toggleAgendaFeito(id: string, feito: boolean): Promise<Agenda> {
    const client = this.getClient();

    const { data, error } = await client
      .from('agenda')
      .update({ feito })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('agenda', error)) {
        throw new Error(
          'A tabela "agenda" ainda não foi criada no Supabase. Execute a migração supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível alterar o compromisso: ${error.message}`);
    }

    return mapAgendaRowToApp(data as AgendaRow);
  }

  async createRotina(input: RotinaInput): Promise<Rotina> {
    assertValidRotinaInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    const record: Rotina = {
      id: generateId('rotina'),
      titulo: input.titulo.trim(),
      inicio: input.inicio,
      area: input.area?.trim() || null,
      obs: input.obs?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapRotinaAppToRow(record);
    const { data, error } = await client.from('rotina').insert(row).select('*').single();

    if (error) {
      if (isMissingTableErrorFor('rotina', error)) {
        throw new Error(
          'A tabela "rotina" ainda não foi criada no Supabase. Execute a migração supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível registrar a rotina: ${error.message}`);
    }

    return mapRotinaRowToApp(data as RotinaRow);
  }

  async updateRotina(id: string, input: RotinaInput): Promise<Rotina> {
    assertValidRotinaInput(input);
    const client = this.getClient();

    const { data, error } = await client
      .from('rotina')
      .update({
        titulo: input.titulo.trim(),
        inicio: input.inicio,
        area: input.area?.trim() || null,
        obs: input.obs?.trim() || null,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('rotina', error)) {
        throw new Error(
          'A tabela "rotina" ainda não foi criada no Supabase. Execute a migração supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível atualizar a rotina: ${error.message}`);
    }

    return mapRotinaRowToApp(data as RotinaRow);
  }

  async createTempo(input: TempoInput): Promise<Tempo> {
    assertValidTempoInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    const record: Tempo = {
      id: generateId('tempo'),
      estabId: input.estabId,
      data: input.data,
      atividade: input.atividade.trim(),
      horas: input.horas,
      km: input.km,
      valor: input.valor,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapTempoAppToRow(record);
    const { data, error } = await client.from('tempo').insert(row).select('*').single();

    if (error) {
      if (isMissingTableErrorFor('tempo', error)) {
        throw new Error(
          'A tabela "tempo" ainda não foi criada no Supabase. Execute a migração supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível registrar o tempo: ${error.message}`);
    }

    return mapTempoRowToApp(data as TempoRow);
  }

  async updateTempo(id: string, input: TempoInput): Promise<Tempo> {
    assertValidTempoInput(input);
    const client = this.getClient();

    const { data, error } = await client
      .from('tempo')
      .update({
        estab_id: input.estabId,
        data: input.data,
        atividade: input.atividade.trim(),
        horas: input.horas,
        km: input.km,
        valor: input.valor,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('tempo', error)) {
        throw new Error(
          'A tabela "tempo" ainda não foi criada no Supabase. Execute a migração supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível atualizar o registro de tempo: ${error.message}`);
    }

    return mapTempoRowToApp(data as TempoRow);
  }

  // ==========================================================================
  // BLOCO 2B — Modelos, documentos, versões, casos técnicos (migração 006)
  // CONTRATO §7: docs (titulo, corpo, versao, estabId, status),
  // versoes (docId, versao, titulo, corpo, salvoEm), modelos
  // (titulo, categoria, corpo, pastaPadrao) e casos (problema, setor,
  // solucao, status — SEM nome de cliente, §3 regra 6).
  // O corpo guarda o texto CRU com os placeholders; a substituição só
  // acontece na geração do .docx / pré-visualização.
  // ==========================================================================

  async loadModelos(): Promise<{ modelos: Modelo[]; modelosTableMissing: boolean }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'modelos', (q) => q.order('categoria', { ascending: true, nullsFirst: false }) .order('titulo', { ascending: true }));

    if (error) {
      if (isMissingTableErrorFor('modelos', error)) {
        return { modelos: [], modelosTableMissing: true };
      }
      throw new Error(`Erro ao carregar modelos: ${error.message}`);
    }

    return {
      modelos: ((data ?? []) as ModeloRow[]).map(mapModeloRowToApp),
      modelosTableMissing: false,
    };
  }

  async loadDocs(estabId?: string): Promise<Doc[]> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'docs', (q) => {
      let query = q.order('atualizado_em', { ascending: false });
      if (estabId) {
        query = query.eq('estab_id', estabId);
      }
      return query;
    });

    if (error) {
      // Carga tolerante a tabela ausente (mesmo padrão do Bloco 2A):
      // a migração 006 ainda não foi aplicada — voltar vazio.
      if (isMissingTableErrorFor('docs', error)) {
        return [];
      }
      throw new Error(`Erro ao carregar documentos: ${error.message}`);
    }

    return ((data ?? []) as DocRow[]).map(mapDocRowToApp);
  }

  async createDoc(input: DocInput): Promise<Doc> {
    assertValidDocInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    const record: Doc = {
      id: generateId('doc'),
      estabId: input.estabId,
      modeloId: input.modeloId ?? null,
      titulo: input.titulo.trim(),
      corpo: input.corpo ?? null,
      versao: 1,
      status: input.status,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapDocAppToRow(record);
    const { data, error } = await client.from('docs').insert(row).select('*').single();

    if (error) {
      if (isMissingTableErrorFor('docs', error)) {
        throw new Error(
          `A tabela "docs" ainda não foi criada no Supabase. ${MIGRACAO_006_MSG}`
        );
      }
      throw new Error(`Não foi possível criar o documento: ${error.message}`);
    }

    const created = mapDocRowToApp(data as DocRow);

    // O documento nasce com a versão 1 registrada no histórico.
    const versaoRecord: Versao = {
      id: generateId('versao'),
      docId: created.id,
      versao: 1,
      titulo: created.titulo,
      corpo: created.corpo,
      salvoEm: now,
      criadoEm: now,
      atualizadoEm: now,
    };
    const { error: versaoError } = await client
      .from('versoes')
      .insert(mapVersaoAppToRow(versaoRecord));
    if (versaoError) {
      throw new Error(
        `Documento criado, mas não foi possível registrar a versão 1 no histórico: ${versaoError.message}`
      );
    }

    return created;
  }

  private async getDocRow(id: string): Promise<Doc> {
    const client = this.getClient();
    const { data, error } = await client.from('docs').select('*').eq('id', id).single();
    if (error || !data) {
      throw new Error('Documento não encontrado.');
    }
    return mapDocRowToApp(data as DocRow);
  }

  /**
   * Atualiza título/status e/ou corpo do documento.
   * - Só título/status mudaram: atualiza sem criar nova versão.
   * - O corpo mudou: cria NOVA linha em `versoes` (próxima versão, via
   *   proximaVersao sobre o histórico) e incrementa `docs.versao`.
   */
  async updateDoc(id: string, patch: UpdateDocPatch): Promise<Doc> {
    const client = this.getClient();
    const current = await this.getDocRow(id);

    const titulo = patch.titulo !== undefined ? patch.titulo.trim() : current.titulo;
    if (!titulo) {
      throw new Error('Informe o título do documento.');
    }
    const corpoMudou = patch.corpo !== undefined && patch.corpo !== current.corpo;
    const corpo = patch.corpo !== undefined ? patch.corpo : current.corpo;
    const status = patch.status ?? current.status;

    let novaVersao = current.versao;
    if (corpoMudou) {
      // Próxima versão pelo histórico; nunca abaixo de versao atual + 1
      // (protege contra histórico incompleto).
      const versoesAtuais = await this.loadVersoes(id);
      novaVersao = Math.max(
        proximaVersao(versoesAtuais.map((v) => v.versao)),
        current.versao + 1
      );
    }

    const now = new Date().toISOString();
    const { data, error } = await client
      .from('docs')
      .update({
        titulo,
        corpo,
        versao: novaVersao,
        status,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('docs', error)) {
        throw new Error(
          `A tabela "docs" ainda não foi criada no Supabase. ${MIGRACAO_006_MSG}`
        );
      }
      throw new Error(`Não foi possível atualizar o documento: ${error.message}`);
    }

    const updated = mapDocRowToApp(data as DocRow);

    if (corpoMudou) {
      const versaoRecord: Versao = {
        id: generateId('versao'),
        docId: id,
        versao: novaVersao,
        titulo: updated.titulo,
        corpo: updated.corpo,
        salvoEm: now,
        criadoEm: now,
        atualizadoEm: now,
      };
      const { error: versaoError } = await client
        .from('versoes')
        .insert(mapVersaoAppToRow(versaoRecord));
      if (versaoError) {
        throw new Error(
          `Documento atualizado para a versão ${novaVersao}, mas não foi possível registrar a nova versão no histórico: ${versaoError.message}`
        );
      }
    }

    return updated;
  }

  async loadVersoes(docId: string): Promise<Versao[]> {
    const client = this.getClient();

    const { data, error } = await client
      .from('versoes')
      .select('*')
      .eq('doc_id', docId)
      .order('versao', { ascending: false });

    if (error) {
      if (isMissingTableErrorFor('versoes', error)) {
        return [];
      }
      throw new Error(`Erro ao carregar versões do documento: ${error.message}`);
    }

    return ((data ?? []) as VersaoRow[]).map(mapVersaoRowToApp);
  }

  async loadOperacao(): Promise<{
    operacao: OperacaoRegistro[];
    operacaoTableMissing: boolean;
  }> {
    const client = this.getClient();
    const { data, error } = await selecionarTudoPaginado(client, 'operacao_registros', (q) => q.order('criado_em', { ascending: false }));
    if (error) {
      if (isMissingTableErrorFor('operacao_registros', error)) {
        return { operacao: [], operacaoTableMissing: true };
      }
      throw new Error(`Erro ao carregar operação do cliente: ${error.message}`);
    }
    return {
      operacao: ((data ?? []) as OperacaoRegistroRow[]).map(mapOperacaoRowToApp),
      operacaoTableMissing: false,
    };
  }

  async createOperacao(input: OperacaoRegistroInput): Promise<OperacaoRegistro> {
    const erro = validarOperacaoInput(input);
    if (erro) throw new Error(erro);
    if (input.tipo === 'treinamento-ministrado') {
      const erroTreino = validarTreinamentoMinistrado(input);
      if (erroTreino) throw new Error(erroTreino);
    }
    const client = this.getClient();
    const now = new Date().toISOString();
    const record: OperacaoRegistro = {
      id: generateId('op'),
      estabId: input.estabId,
      tipo: input.tipo,
      titulo: input.titulo.trim(),
      dados: input.dados ?? {},
      vencimento: input.vencimento,
      ativo: input.ativo ?? true,
      criadoEm: now,
      atualizadoEm: now,
    };
    const { data, error } = await client
      .from('operacao_registros')
      .insert(mapOperacaoAppToRow(record))
      .select('*')
      .single();
    if (error) {
      if (isMissingTableErrorFor('operacao_registros', error)) {
        throw new Error(
          `A tabela "operacao_registros" ainda não foi criada no Supabase. ${MIGRACAO_036_MSG}`
        );
      }
      // §76: tipo novo recusado pelo CHECK = migração 037/039 pendente.
      if (record.tipo === 'treinamento-ministrado' && /check|constraint/i.test(error.message)) {
        throw new Error('Treinamento ministrado precisa da migração 039 aplicada no Supabase (novo tipo em operacao_registros).');
      }
      if (/operacao_registros_tipo_check/.test(error.message)) {
        throw new Error(
          record.tipo === 'estudo-appcc' || record.tipo === 'plano-amostragem'
            ? 'Este registro precisa da migração 048 aplicada no Supabase (novos tipos em operacao_registros).'
            : record.tipo === 'auto-infracao' || record.tipo === 'antimicrobiano-lote' || record.tipo === 'grsc-dossie'
              ? 'Este registro precisa da migração 047 aplicada no Supabase (novos tipos em operacao_registros).'
            : 'Os registros diários (F01–F21) ainda não foram liberados no Supabase. Aplique a migração 037 (037_registros_diarios.sql) depois da 036.'
        );
      }
      throw new Error(`Não foi possível registrar a operação: ${error.message}`);
    }
    return mapOperacaoRowToApp(data as OperacaoRegistroRow);
  }

  async updateOperacao(
    id: string,
    patch: Partial<OperacaoRegistroInput>
  ): Promise<OperacaoRegistro> {
    const client = this.getClient();
    const { data: atualData, error: atualError } = await client
      .from('operacao_registros')
      .select('*')
      .eq('id', id)
      .single();
    if (atualError || !atualData) {
      throw new Error('Registro de operação não encontrado.');
    }
    const atual = mapOperacaoRowToApp(atualData as OperacaoRegistroRow);
    const merged: OperacaoRegistro = {
      ...atual,
      estabId: patch.estabId !== undefined ? patch.estabId : atual.estabId,
      titulo: patch.titulo !== undefined ? patch.titulo.trim() : atual.titulo,
      dados: patch.dados !== undefined ? patch.dados : atual.dados,
      vencimento:
        patch.vencimento !== undefined ? patch.vencimento : atual.vencimento,
      ativo: patch.ativo !== undefined ? patch.ativo : atual.ativo,
      atualizadoEm: new Date().toISOString(),
    };
    const erro = validarOperacaoInput(merged);
    if (erro) throw new Error(erro);
    if (merged.tipo === 'treinamento-ministrado') {
      const erroTreino = validarTreinamentoMinistrado(merged);
      if (erroTreino) throw new Error(erroTreino);
    }
    const { data, error } = await client
      .from('operacao_registros')
      .update(mapOperacaoAppToRow(merged))
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) {
      throw new Error(
        `Não foi possível atualizar a operação: ${error?.message ?? 'sem retorno'}`
      );
    }
    return mapOperacaoRowToApp(data as OperacaoRegistroRow);
  }

  async loadAuditorias(): Promise<{
    auditorias: Auditoria[];
    auditoriasTableMissing: boolean;
  }> {
    const client = this.getClient();
    const { data, error } = await selecionarTudoPaginado(client, 'auditorias', (q) => q.order('criado_em', { ascending: false }));
    if (error) {
      if (isMissingTableErrorFor('auditorias', error)) {
        return { auditorias: [], auditoriasTableMissing: true };
      }
      throw new Error(`Erro ao carregar auditorias: ${error.message}`);
    }
    return {
      auditorias: ((data ?? []) as AuditoriaRow[]).map(mapAuditoriaRowToApp),
      auditoriasTableMissing: false,
    };
  }

  async createAuditoria(input: AuditoriaInput): Promise<Auditoria> {
    const erro = validarAuditoriaInput(input);
    if (erro) throw new Error(erro);
    const client = this.getClient();
    const now = new Date().toISOString();
    const record: Auditoria = {
      id: generateId('aud'),
      estabId: input.estabId,
      auditadoNome: input.auditadoNome.trim(),
      tipo: input.tipo,
      esquema: input.esquema.trim(),
      versaoNorma: input.versaoNorma?.trim() || null,
      templateId: input.templateId,
      dataCampo: input.dataCampo,
      dataRelatorio: input.dataRelatorio,
      local: input.local,
      cidade: input.cidade,
      contato: input.contato,
      escopo: input.escopo,
      status: input.status,
      itens: input.itens ?? [],
      achados: input.achados ?? [],
      ativo: input.ativo ?? true,
      criadoEm: now,
      atualizadoEm: now,
    };
    let { data, error } = await client
      .from('auditorias')
      .insert(mapAuditoriaAppToRow(record))
      .select('*')
      .single();
    // §78: banco pré-040 sem versao_norma — grava sem a coluna.
    if (error && isMissingColumnErrorFor('versao_norma', error)) {
      const { versao_norma: _v, ...rowSemVersao } = mapAuditoriaAppToRow(record);
      ({ data, error } = await client
        .from('auditorias')
        .insert(rowSemVersao)
        .select('*')
        .single());
    }
    if (error) {
      if (isMissingTableErrorFor('auditorias', error)) {
        throw new Error(
          `A tabela "auditorias" ainda não foi criada no Supabase. ${MIGRACAO_038_MSG}`
        );
      }
      throw new Error(`Não foi possível registrar a auditoria: ${error.message}`);
    }
    return mapAuditoriaRowToApp(data as AuditoriaRow);
  }

  async updateAuditoria(
    id: string,
    patch: Partial<AuditoriaInput>
  ): Promise<Auditoria> {
    const client = this.getClient();
    const { data: atualData, error: atualError } = await client
      .from('auditorias')
      .select('*')
      .eq('id', id)
      .single();
    if (atualError || !atualData) {
      throw new Error('Auditoria não encontrada.');
    }
    const atual = mapAuditoriaRowToApp(atualData as AuditoriaRow);
    const merged: Auditoria = {
      ...atual,
      ...patch,
      id: atual.id,
      auditadoNome: (patch.auditadoNome ?? atual.auditadoNome).trim(),
      esquema: (patch.esquema ?? atual.esquema).trim(),
      ativo: patch.ativo ?? atual.ativo,
      criadoEm: atual.criadoEm,
      atualizadoEm: new Date().toISOString(),
    };
    const erro = validarAuditoriaInput(merged);
    if (erro) throw new Error(erro);
    let { data, error } = await client
      .from('auditorias')
      .update(mapAuditoriaAppToRow(merged))
      .eq('id', id)
      .select('*')
      .single();
    if (error && isMissingColumnErrorFor('versao_norma', error)) {
      const { versao_norma: _v, ...rowSemVersao } = mapAuditoriaAppToRow(merged);
      ({ data, error } = await client
        .from('auditorias')
        .update(rowSemVersao)
        .eq('id', id)
        .select('*')
        .single());
    }
    if (error || !data) {
      throw new Error(
        `Não foi possível atualizar a auditoria: ${error?.message ?? 'sem retorno'}`
      );
    }
    return mapAuditoriaRowToApp(data as AuditoriaRow);
  }

  async loadCasos(): Promise<Caso[]> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'casos', (q) => q.order('criado_em', { ascending: false }));

    if (error) {
      if (isMissingTableErrorFor('casos', error)) {
        return [];
      }
      throw new Error(`Erro ao carregar casos técnicos: ${error.message}`);
    }

    return ((data ?? []) as CasoRow[]).map(mapCasoRowToApp);
  }

  private async getCasoRow(id: string): Promise<Caso> {
    const client = this.getClient();
    const { data, error } = await client.from('casos').select('*').eq('id', id).single();
    if (error || !data) {
      throw new Error('Caso técnico não encontrado.');
    }
    return mapCasoRowToApp(data as CasoRow);
  }

  async createCaso(input: CasoInput): Promise<Caso> {
    assertValidCasoInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();
    const hojeIso = now.slice(0, 10);

    const record: Caso = {
      id: generateId('caso'),
      problema: input.problema.trim(),
      setor: input.setor?.trim() || null,
      solucao: input.solucao?.trim() || null,
      status: input.status,
      tipoDesvio: input.tipoDesvio ?? null,
      criticidade: input.criticidade ?? null,
      produto: input.produto?.trim() || null,
      pacNumero: input.pacNumero?.trim() || null,
      pacTitulo: input.pacTitulo?.trim() || null,
      normaSlug: input.normaSlug?.trim() || null,
      porques: input.porques ?? [],
      causaRaiz: input.causaRaiz?.trim() || null,
      // Onda §59: o prazo nasce quando a solução é registrada.
      prazoVerificacao:
        input.prazoVerificacao ??
        prazoVerificacaoAoRegistrarSolucao(
          input.solucao,
          input.criticidade,
          null,
          hojeIso
        ),
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapCasoAppToRow(record);
    const { data, error } = await client.from('casos').insert(row).select('*').single();

    if (error) {
      if (isMissingTableErrorFor('casos', error)) {
        throw new Error(
          `A tabela "casos" ainda não foi criada no Supabase. ${MIGRACAO_006_MSG}`
        );
      }
      throw new Error(`Não foi possível registrar o caso técnico: ${error.message}`);
    }

    return mapCasoRowToApp(data as CasoRow);
  }

  async updateCaso(id: string, patch: Partial<CasoInput>): Promise<Caso> {
    const client = this.getClient();
    const current = await this.getCasoRow(id);

    const problema =
      patch.problema !== undefined ? patch.problema.trim() : current.problema;
    if (!problema) {
      throw new Error('Descreva o problema do caso técnico.');
    }
    // Onda §59: validar a classificação do patch e nascer o prazo
    // quando a solução é registrada (sem recalcular prazo existente).
    assertValidCasoInput({ ...current, ...patch, problema } as CasoInput);
    const solucaoEfetiva =
      patch.solucao !== undefined ? patch.solucao?.trim() || null : current.solucao;
    const criticidadeEfetiva =
      patch.criticidade !== undefined ? patch.criticidade : current.criticidade;
    const prazoVerificacao =
      patch.prazoVerificacao !== undefined
        ? patch.prazoVerificacao
        : prazoVerificacaoAoRegistrarSolucao(
            solucaoEfetiva,
            criticidadeEfetiva ?? null,
            current.prazoVerificacao ?? null,
            new Date().toISOString().slice(0, 10)
          );

    const { data, error } = await client
      .from('casos')
      .update({
        problema,
        setor: patch.setor !== undefined ? patch.setor?.trim() || null : current.setor,
        solucao:
          patch.solucao !== undefined ? patch.solucao?.trim() || null : current.solucao,
        status: patch.status ?? current.status,
        tipo_desvio:
          patch.tipoDesvio !== undefined ? patch.tipoDesvio : current.tipoDesvio,
        criticidade:
          patch.criticidade !== undefined
            ? patch.criticidade
            : current.criticidade,
        produto:
          patch.produto !== undefined
            ? patch.produto?.trim() || null
            : current.produto,
        pac_numero:
          patch.pacNumero !== undefined
            ? patch.pacNumero?.trim() || null
            : current.pacNumero,
        pac_titulo:
          patch.pacTitulo !== undefined
            ? patch.pacTitulo?.trim() || null
            : current.pacTitulo,
        norma_slug:
          patch.normaSlug !== undefined
            ? patch.normaSlug?.trim() || null
            : current.normaSlug,
        porques: patch.porques !== undefined ? patch.porques : current.porques,
        causa_raiz:
          patch.causaRaiz !== undefined
            ? patch.causaRaiz?.trim() || null
            : current.causaRaiz,
        prazo_verificacao: prazoVerificacao,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('casos', error)) {
        throw new Error(
          `A tabela "casos" ainda não foi criada no Supabase. ${MIGRACAO_006_MSG}`
        );
      }
      throw new Error(`Não foi possível atualizar o caso técnico: ${error.message}`);
    }

    return mapCasoRowToApp(data as CasoRow);
  }

  // ==========================================================================
  // ONDA §59 — Verificações de eficácia e perigos (migração 027)
  // Carga tolerante a tabela ausente, mesmo padrão dos Blocos 2A/2B/2C:
  // sem a migração 027, voltar vazio com a flag (perigos) ou vazio
  // (verificações). Sem DELETE em nenhum dos dois módulos.
  // ==========================================================================

  async loadVerificacoesEficacia(): Promise<VerificacaoEficacia[]> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'verificacoes_eficacia', (q) => q.order('verificado_em', { ascending: false }));

    if (error) {
      if (isMissingTableErrorFor('verificacoes_eficacia', error)) {
        return [];
      }
      throw new Error(
        `Erro ao carregar verificações de eficácia: ${error.message}`
      );
    }

    return ((data ?? []) as VerificacaoEficaciaRow[]).map(
      mapVerificacaoEficaciaRowToApp
    );
  }

  async registrarVerificacaoEficacia(
    input: VerificacaoEficaciaInput
  ): Promise<VerificacaoEficacia> {
    assertValidVerificacaoEficaciaInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    const record: VerificacaoEficacia = {
      id: generateId('verif-eficacia'),
      casoId: input.casoId,
      verificadoEm: input.verificadoEm,
      resultado: input.resultado,
      obs: input.obs?.trim() || null,
      por: input.por?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapVerificacaoEficaciaAppToRow(record);
    const { data, error } = await client
      .from('verificacoes_eficacia')
      .insert(row)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('verificacoes_eficacia', error)) {
        throw new Error(
          'A tabela "verificacoes_eficacia" ainda não foi criada no Supabase. Aplique a migração 027 (027_rnc_inteligente.sql).'
        );
      }
      throw new Error(
        `Não foi possível registrar a verificação de eficácia: ${error.message}`
      );
    }

    return mapVerificacaoEficaciaRowToApp(data as VerificacaoEficaciaRow);
  }

  async loadPerigos(): Promise<{
    perigos: Perigo[];
    perigosTableMissing: boolean;
  }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'perigos', (q) => q.order('nome', { ascending: true }));

    if (error) {
      if (isMissingTableErrorFor('perigos', error)) {
        return { perigos: [], perigosTableMissing: true };
      }
      throw new Error(`Erro ao carregar perigos: ${error.message}`);
    }

    return {
      perigos: ((data ?? []) as PerigoRow[]).map(mapPerigoRowToApp),
      perigosTableMissing: false,
    };
  }

  // Onda §60 — catálogo de produtos padrão (migração 028): só leitura.
  async loadProdutosPadrao(): Promise<{
    produtosPadrao: ProdutoPadrao[];
    produtosPadraoTableMissing: boolean;
  }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'produtos_padrao', (q) => q.order('nome_padrao', { ascending: true }));

    if (error) {
      if (isMissingTableErrorFor('produtos_padrao', error)) {
        return { produtosPadrao: [], produtosPadraoTableMissing: true };
      }
      throw new Error(`Erro ao carregar produtos padrão: ${error.message}`);
    }

    return {
      produtosPadrao: ((data ?? []) as ProdutoPadraoRow[]).map(mapProdutoPadrao),
      produtosPadraoTableMissing: false,
    };
  }

  async createPerigo(input: PerigoInput): Promise<Perigo> {
    assertValidPerigoInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();
    const record = montarPerigo(input, generateId('perigo'), now, now);
    const row = mapPerigoAppToRow(record);

    let result = await client.from('perigos').insert(row).select('*').single();
    const ausentesInsert = colunasPerigoAusentes(result.error);
    if (result.error && ausentesInsert !== null) {
      const migracao = migracaoPerigoNecessaria(record, ausentesInsert);
      if (migracao) {
        throw new Error(
          `A biblioteca de perigos precisa da migração ${migracao}. Aplique a migração e tente de novo.`
        );
      }
      result = await client
        .from('perigos')
        .insert(
          perigoRowSemColunas(
            row,
            ausentesInsert.length > 0 ? ausentesInsert : PERIGO_COLUNAS_NOVAS
          )
        )
        .select('*')
        .single();
    }
    const { data, error } = result;
    if (error) {
      if (isMissingTableErrorFor('perigos', error)) {
        throw new Error(
          'A tabela "perigos" ainda não foi criada no Supabase. Aplique a migração 027 (027_rnc_inteligente.sql).'
        );
      }
      throw new Error(`Não foi possível registrar o perigo: ${error.message}`);
    }
    return mapPerigoRowToApp(data as PerigoRow);
  }

  async updatePerigo(
    id: string,
    patch: Partial<PerigoInput>
  ): Promise<Perigo> {
    const client = this.getClient();
    const { data: currentRow, error: loadError } = await client
      .from('perigos')
      .select('*')
      .eq('id', id)
      .single();
    if (loadError || !currentRow) {
      throw new Error('Perigo não encontrado.');
    }
    const current = mapPerigoRowToApp(currentRow as PerigoRow);
    const merged = mesclarPerigoInput(patch, current);
    assertValidPerigoInput(merged);
    const updated = montarPerigo(
      merged,
      current.id,
      current.criadoEm,
      new Date().toISOString()
    );
    const row = mapPerigoAppToRow(updated);

    let result = await client
      .from('perigos')
      .update(row)
      .eq('id', id)
      .select('*')
      .single();
    const ausentesUpdate = colunasPerigoAusentes(result.error);
    if (result.error && ausentesUpdate !== null) {
      const migracao = migracaoPerigoNecessaria(updated, ausentesUpdate);
      if (migracao) {
        throw new Error(
          `A biblioteca de perigos precisa da migração ${migracao}. Aplique a migração e tente de novo.`
        );
      }
      result = await client
        .from('perigos')
        .update(
          perigoRowSemColunas(
            row,
            ausentesUpdate.length > 0 ? ausentesUpdate : PERIGO_COLUNAS_NOVAS
          )
        )
        .eq('id', id)
        .select('*')
        .single();
    }
    const { data, error } = result;
    if (error) {
      if (isMissingTableErrorFor('perigos', error)) {
        throw new Error(
          'A tabela "perigos" ainda não foi criada no Supabase. Aplique a migração 027 (027_rnc_inteligente.sql).'
        );
      }
      throw new Error(`Não foi possível atualizar o perigo: ${error.message}`);
    }
    return mapPerigoRowToApp(data as PerigoRow);
  }

  // ==========================================================================
  // BLOCO 2B — ARTs e PACs (migração 006)
  // CONTRATO §7: arts (estabId, numero, atividade, dataEmissao,
  // dataValidade, status, obs) e pacs (estabId, numero, titulo, descricao,
  // versao, status, dataRevisao). O número da ART é informado pela RT
  // (CRMV) — o sistema nunca gera número de ART; `numero` fica null
  // enquanto rascunho. Carga tolerante a tabela ausente, mesmo padrão do
  // Bloco 2A/2B: sem a migração 006, voltar vazio com a flag.
  // ==========================================================================

  async loadArts(estabId?: string): Promise<{ arts: Art[]; artsTableMissing: boolean }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'arts', (q) => {
      let query = q.order('atualizado_em', { ascending: false });
      if (estabId) {
        query = query.eq('estab_id', estabId);
      }
      return query;
    });

    if (error) {
      if (isMissingTableErrorFor('arts', error)) {
        return { arts: [], artsTableMissing: true };
      }
      throw new Error(`Erro ao carregar ARTs: ${error.message}`);
    }

    return {
      arts: ((data ?? []) as ArtRow[]).map(mapArtRowToApp),
      artsTableMissing: false,
    };
  }

  private async getArtRow(id: string): Promise<Art> {
    const client = this.getClient();
    const { data, error } = await client.from('arts').select('*').eq('id', id).single();
    if (error || !data) {
      throw new Error('ART não encontrada.');
    }
    return mapArtRowToApp(data as ArtRow);
  }

  async createArt(input: ArtInput): Promise<Art> {
    assertValidArtInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    const record: Art = {
      id: generateId('art'),
      estabId: input.estabId,
      tomadorNome: input.tomadorNome?.trim() || null,
      tomadorCpfCnpj: input.tomadorCpfCnpj?.trim() || null,
      numero: input.numero?.trim() || null,
      tipoArt: input.tipoArt,
      subtipo: input.subtipo?.trim() || null,
      artTitularNumero: input.artTitularNumero?.trim() || null,
      ramoAtividade: input.ramoAtividade?.trim() || null,
      atividade: input.atividade.trim(),
      dataInicio: input.dataInicio,
      dataEmissao: input.dataEmissao,
      dataValidade: input.dataValidade,
      dataHomologacao: input.dataHomologacao,
      localAtuacao: input.localAtuacao?.trim() || null,
      cargaHoraria: input.cargaHoraria?.trim() || null,
      remuneracao: input.remuneracao,
      taxaValor: input.taxaValor,
      taxaStatus: input.taxaStatus,
      taxaPagamentoEm: input.taxaPagamentoEm,
      status: input.status,
      motivoBaixa: input.motivoBaixa,
      dataBaixa: input.dataBaixa,
      renovacaoDeId: input.renovacaoDeId,
      anexoId: input.anexoId,
      obs: input.obs?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapArtAppToRow(record);
    const { data, error } = await client.from('arts').insert(row).select('*').single();

    if (error) {
      if (isMissingTableErrorFor('arts', error)) {
        throw new Error(
          `A tabela "arts" ainda não foi criada no Supabase. ${MIGRACAO_006_MSG} ${MIGRACAO_008_MSG}`
        );
      }
      throw new Error(`Não foi possível registrar a ART: ${error.message}`);
    }

    return mapArtRowToApp(data as ArtRow);
  }

  async updateArt(id: string, patch: Partial<ArtInput>): Promise<Art> {
    const client = this.getClient();
    const current = await this.getArtRow(id);

    // Valida o registro resultante (não só o patch): as regras por tipo
    // (vigência, subtipo, titular, motivo de baixa) valem na edição também.
    const merged: ArtInput = {
      estabId: patch.estabId !== undefined ? patch.estabId : current.estabId,
      tomadorNome:
        patch.tomadorNome !== undefined ? patch.tomadorNome : current.tomadorNome,
      tomadorCpfCnpj:
        patch.tomadorCpfCnpj !== undefined
          ? patch.tomadorCpfCnpj
          : current.tomadorCpfCnpj,
      numero: patch.numero !== undefined ? patch.numero : current.numero,
      tipoArt: patch.tipoArt ?? current.tipoArt,
      subtipo: patch.subtipo !== undefined ? patch.subtipo : current.subtipo,
      artTitularNumero:
        patch.artTitularNumero !== undefined
          ? patch.artTitularNumero
          : current.artTitularNumero,
      ramoAtividade:
        patch.ramoAtividade !== undefined ? patch.ramoAtividade : current.ramoAtividade,
      atividade:
        patch.atividade !== undefined ? patch.atividade.trim() : current.atividade,
      dataInicio:
        patch.dataInicio !== undefined ? patch.dataInicio : current.dataInicio,
      dataEmissao:
        patch.dataEmissao !== undefined ? patch.dataEmissao : current.dataEmissao,
      dataValidade:
        patch.dataValidade !== undefined ? patch.dataValidade : current.dataValidade,
      dataHomologacao:
        patch.dataHomologacao !== undefined
          ? patch.dataHomologacao
          : current.dataHomologacao,
      localAtuacao:
        patch.localAtuacao !== undefined ? patch.localAtuacao : current.localAtuacao,
      cargaHoraria:
        patch.cargaHoraria !== undefined ? patch.cargaHoraria : current.cargaHoraria,
      remuneracao:
        patch.remuneracao !== undefined ? patch.remuneracao : current.remuneracao,
      taxaValor: patch.taxaValor !== undefined ? patch.taxaValor : current.taxaValor,
      taxaStatus: patch.taxaStatus !== undefined ? patch.taxaStatus : current.taxaStatus,
      taxaPagamentoEm:
        patch.taxaPagamentoEm !== undefined
          ? patch.taxaPagamentoEm
          : current.taxaPagamentoEm,
      status: patch.status ?? current.status,
      motivoBaixa:
        patch.motivoBaixa !== undefined ? patch.motivoBaixa : current.motivoBaixa,
      dataBaixa: patch.dataBaixa !== undefined ? patch.dataBaixa : current.dataBaixa,
      renovacaoDeId:
        patch.renovacaoDeId !== undefined ? patch.renovacaoDeId : current.renovacaoDeId,
      anexoId: patch.anexoId !== undefined ? patch.anexoId : current.anexoId,
      obs: patch.obs !== undefined ? patch.obs : current.obs,
    };
    assertValidArtInput(merged);

    const { data, error } = await client
      .from('arts')
      .update({
        estab_id: merged.estabId,
        tomador_nome: merged.tomadorNome?.trim() || null,
        tomador_cpf_cnpj: merged.tomadorCpfCnpj?.trim() || null,
        numero: merged.numero?.trim() || null,
        tipo_art: merged.tipoArt,
        subtipo: merged.subtipo?.trim() || null,
        art_titular_numero: merged.artTitularNumero?.trim() || null,
        ramo_atividade: merged.ramoAtividade?.trim() || null,
        atividade: merged.atividade,
        data_inicio: merged.dataInicio,
        data_emissao: merged.dataEmissao,
        data_validade: merged.dataValidade,
        data_homologacao: merged.dataHomologacao,
        local_atuacao: merged.localAtuacao?.trim() || null,
        carga_horaria: merged.cargaHoraria?.trim() || null,
        remuneracao: merged.remuneracao,
        taxa_valor: merged.taxaValor,
        taxa_status: merged.taxaStatus,
        taxa_pagamento_em: merged.taxaPagamentoEm,
        status: merged.status,
        motivo_baixa: merged.motivoBaixa,
        data_baixa: merged.dataBaixa,
        renovacao_de_id: merged.renovacaoDeId,
        anexo_id: merged.anexoId,
        obs: merged.obs?.trim() || null,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('arts', error)) {
        throw new Error(
          `A tabela "arts" ainda não foi criada no Supabase. ${MIGRACAO_006_MSG} ${MIGRACAO_008_MSG}`
        );
      }
      throw new Error(`Não foi possível atualizar a ART: ${error.message}`);
    }

    return mapArtRowToApp(data as ArtRow);
  }

  async loadPacs(estabId?: string): Promise<{ pacs: Pac[]; pacsTableMissing: boolean }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'pacs', (q) => {
      let query = q.order('numero', { ascending: true });
      if (estabId) {
        query = query.eq('estab_id', estabId);
      }
      return query;
    });

    if (error) {
      if (isMissingTableErrorFor('pacs', error)) {
        return { pacs: [], pacsTableMissing: true };
      }
      throw new Error(`Erro ao carregar PACs: ${error.message}`);
    }

    return {
      pacs: ((data ?? []) as PacRow[]).map(mapPacRowToApp),
      pacsTableMissing: false,
    };
  }

  private async getPacRow(id: string): Promise<Pac> {
    const client = this.getClient();
    const { data, error } = await client.from('pacs').select('*').eq('id', id).single();
    if (error || !data) {
      throw new Error('PAC não encontrado.');
    }
    return mapPacRowToApp(data as PacRow);
  }

  async createPac(input: PacInput): Promise<Pac> {
    assertValidPacInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    const record: Pac = {
      id: generateId('pac'),
      estabId: input.estabId,
      numero: input.numero.trim(),
      titulo: input.titulo.trim(),
      descricao: input.descricao?.trim() || null,
      versao: input.versao?.trim() || null,
      status: input.status,
      dataRevisao: input.dataRevisao,
      dataElaboracao: input.dataElaboracao,
      frequenciaMonitoramento: input.frequenciaMonitoramento?.trim() || null,
      frequenciaVerificacao: input.frequenciaVerificacao?.trim() || null,
      responsavelMonitoramento: input.responsavelMonitoramento?.trim() || null,
      campoAplicacao: input.campoAplicacao?.trim() || null,
      prazoArquivamentoMeses: input.prazoArquivamentoMeses ?? 12,
      anexoId: input.anexoId,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapPacAppToRow(record);
    const { data, error } = await client.from('pacs').insert(row).select('*').single();

    if (error) {
      if (isMissingTableErrorFor('pacs', error)) {
        throw new Error(
          `A tabela "pacs" ainda não foi criada no Supabase. ${MIGRACAO_006_MSG} ${MIGRACAO_008_MSG}`
        );
      }
      if (error.code === '23505') {
        throw new Error('Já existe um PAC com este número para este cliente.');
      }
      throw new Error(`Não foi possível registrar o PAC: ${error.message}`);
    }

    return mapPacRowToApp(data as PacRow);
  }

  async updatePac(id: string, patch: Partial<PacInput>): Promise<Pac> {
    const client = this.getClient();
    const current = await this.getPacRow(id);

    const merged: PacInput = {
      estabId: patch.estabId !== undefined ? patch.estabId : current.estabId,
      numero: patch.numero !== undefined ? patch.numero.trim() : current.numero,
      titulo: patch.titulo !== undefined ? patch.titulo.trim() : current.titulo,
      descricao:
        patch.descricao !== undefined ? patch.descricao : current.descricao,
      versao: patch.versao !== undefined ? patch.versao : current.versao,
      status: patch.status ?? current.status,
      dataRevisao:
        patch.dataRevisao !== undefined ? patch.dataRevisao : current.dataRevisao,
      dataElaboracao:
        patch.dataElaboracao !== undefined
          ? patch.dataElaboracao
          : current.dataElaboracao,
      frequenciaMonitoramento:
        patch.frequenciaMonitoramento !== undefined
          ? patch.frequenciaMonitoramento
          : current.frequenciaMonitoramento,
      frequenciaVerificacao:
        patch.frequenciaVerificacao !== undefined
          ? patch.frequenciaVerificacao
          : current.frequenciaVerificacao,
      responsavelMonitoramento:
        patch.responsavelMonitoramento !== undefined
          ? patch.responsavelMonitoramento
          : current.responsavelMonitoramento,
      campoAplicacao:
        patch.campoAplicacao !== undefined
          ? patch.campoAplicacao
          : current.campoAplicacao,
      prazoArquivamentoMeses:
        patch.prazoArquivamentoMeses !== undefined
          ? patch.prazoArquivamentoMeses
          : current.prazoArquivamentoMeses,
      anexoId: patch.anexoId !== undefined ? patch.anexoId : current.anexoId,
    };
    assertValidPacInput(merged);

    const { data, error } = await client
      .from('pacs')
      .update({
        estab_id: merged.estabId,
        numero: merged.numero,
        titulo: merged.titulo,
        descricao: merged.descricao?.trim() || null,
        versao: merged.versao?.trim() || null,
        status: merged.status,
        data_revisao: merged.dataRevisao,
        data_elaboracao: merged.dataElaboracao,
        frequencia_monitoramento: merged.frequenciaMonitoramento?.trim() || null,
        frequencia_verificacao: merged.frequenciaVerificacao?.trim() || null,
        responsavel_monitoramento: merged.responsavelMonitoramento?.trim() || null,
        campo_aplicacao: merged.campoAplicacao?.trim() || null,
        prazo_arquivamento_meses: merged.prazoArquivamentoMeses ?? 12,
        anexo_id: merged.anexoId,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('pacs', error)) {
        throw new Error(
          `A tabela "pacs" ainda não foi criada no Supabase. ${MIGRACAO_006_MSG} ${MIGRACAO_008_MSG}`
        );
      }
      if (error.code === '23505') {
        throw new Error('Já existe um PAC com este número para este cliente.');
      }
      throw new Error(`Não foi possível atualizar o PAC: ${error.message}`);
    }

    return mapPacRowToApp(data as PacRow);
  }

  // ==========================================================================
  // ONDA 3A — Insumos, produtos (fichas técnicas) e composição (migração 009)
  // CONTRATO §3 regra 10 e §7 (`insumos`, `produtos`, `produto_insumos`);
  // PLANO-ONDA3.md §3.1; DECISOES-ONDA2.md §29 (Rodada 5: o custo usa a
  // quantidade BRUTA; FC = bruta ÷ líquida, ≥ 1).
  // - `insumos.estab_id` é nullable: insumo genérico da RT (sem cliente).
  //   Ao filtrar por cliente, voltam os insumos do cliente + os genéricos.
  // - A fonte nutricional vem do insumo, não é digitada na ficha.
  // - `produto_insumos.fator_correcao` é derivado: sempre recalculado
  //   com calcularFC(bruta, líquida) antes de gravar.
  // Sem DELETE em nenhum dos três módulos. Carga tolerante a tabela
  // ausente, mesmo padrão dos Blocos 2A/2B/2C.
  // ==========================================================================

  async loadInsumos(
    estabId?: string
  ): Promise<{ insumos: Insumo[]; insumosTableMissing: boolean }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'insumos', (q) => {
      let query = q.order('nome', { ascending: true });
      if (estabId) {
        query = query.or(`estab_id.eq.${estabId},estab_id.is.null`);
      }
      return query;
    });

    if (error) {
      if (isMissingTableErrorFor('insumos', error)) {
        return { insumos: [], insumosTableMissing: true };
      }
      throw new Error(`Erro ao carregar insumos: ${error.message}`);
    }

    return {
      insumos: ((data ?? []) as InsumoRow[]).map(mapInsumo),
      insumosTableMissing: false,
    };
  }

  private async getInsumoRow(id: string): Promise<Insumo> {
    const client = this.getClient();
    const { data, error } = await client.from('insumos').select('*').eq('id', id).single();
    if (error || !data) {
      throw new Error('Insumo não encontrado.');
    }
    return mapInsumo(data as InsumoRow);
  }

  async createInsumo(input: InsumoInput): Promise<Insumo> {
    assertValidInsumoInput(input);
    const client = this.getClient();

    // toInsumoRow recebe o Input e gera id + timestamps (ver mappers.ts).
    // Onda 3C (§31 — omissão silenciosa): nutrição, alergênicos,
    // glúten e lactose entram aqui, ou o valor editado seria
    // descartado sem erro visível.
    const cleaned: InsumoInput = {
      estabId: input.estabId,
      nome: input.nome.trim(),
      unidade: input.unidade,
      custoUnitario: input.custoUnitario,
      fornecedor: input.fornecedor?.trim() || null,
      fonteNutricional: input.fonteNutricional,
      fonteDetalhe: input.fonteDetalhe?.trim() || null,
      categoria: input.categoria ?? null,
      nutricao: input.nutricao ?? null,
      alergenicos: input.alergenicos ?? [],
      contemGluten: input.contemGluten ?? null,
      lactoseMgPor100g: input.lactoseMgPor100g ?? null,
      obs: input.obs?.trim() || null,
    };

    const row = toInsumoRow(cleaned);
    const { data, error } = await client.from('insumos').insert(row).select('*').single();

    if (error) {
      if (isMissingTableErrorFor('insumos', error)) {
        throw new Error(
          `A tabela "insumos" ainda não foi criada no Supabase. ${MIGRACAO_009_MSG}`
        );
      }
      if (isMissingRotulagemColumnError(error)) {
        throw new Error(
          `As colunas de rotulagem ainda não existem na tabela "insumos". ${MIGRACAO_013_MSG}`
        );
      }
      throw new Error(`Não foi possível registrar o insumo: ${error.message}`);
    }

    return mapInsumo(data as InsumoRow);
  }

  async updateInsumo(id: string, patch: Partial<InsumoInput>): Promise<Insumo> {
    const client = this.getClient();
    const current = await this.getInsumoRow(id);

    const merged: InsumoInput = {
      estabId: patch.estabId !== undefined ? patch.estabId : current.estabId,
      nome: patch.nome !== undefined ? patch.nome.trim() : current.nome,
      unidade: patch.unidade ?? current.unidade,
      custoUnitario:
        patch.custoUnitario !== undefined ? patch.custoUnitario : current.custoUnitario,
      fornecedor:
        patch.fornecedor !== undefined ? patch.fornecedor : current.fornecedor,
      fonteNutricional: patch.fonteNutricional ?? current.fonteNutricional,
      fonteDetalhe:
        patch.fonteDetalhe !== undefined ? patch.fonteDetalhe : current.fonteDetalhe,
      categoria:
        patch.categoria !== undefined ? patch.categoria : current.categoria,
      // Onda 3C (§31 — omissão silenciosa): os campos novos entram no
      // merged, ou o valor editado seria descartado sem erro visível.
      nutricao: patch.nutricao !== undefined ? patch.nutricao : current.nutricao,
      alergenicos:
        patch.alergenicos !== undefined ? patch.alergenicos : current.alergenicos,
      contemGluten:
        patch.contemGluten !== undefined ? patch.contemGluten : current.contemGluten,
      lactoseMgPor100g:
        patch.lactoseMgPor100g !== undefined
          ? patch.lactoseMgPor100g
          : current.lactoseMgPor100g,
      obs: patch.obs !== undefined ? patch.obs : current.obs,
    };
    assertValidInsumoInput(merged);

    // Reaproveita toInsumoRow para o achatamento nut_* (mesma
    // conversão do create); só as colunas de escrita entram no update.
    const nutRow = toInsumoRow(merged);
    const { data, error } = await client
      .from('insumos')
      .update({
        estab_id: merged.estabId,
        nome: merged.nome,
        unidade: merged.unidade,
        custo_unitario: merged.custoUnitario,
        fornecedor: merged.fornecedor?.trim() || null,
        fonte_nutricional: merged.fonteNutricional,
        fonte_detalhe: merged.fonteDetalhe?.trim() || null,
        categoria: merged.categoria ?? null,
        nut_energia_kcal: nutRow.nut_energia_kcal,
        nut_carboidratos: nutRow.nut_carboidratos,
        nut_acucares_totais: nutRow.nut_acucares_totais,
        nut_acucares_adicionados: nutRow.nut_acucares_adicionados,
        nut_proteinas: nutRow.nut_proteinas,
        nut_gorduras_totais: nutRow.nut_gorduras_totais,
        nut_gorduras_saturadas: nutRow.nut_gorduras_saturadas,
        nut_gorduras_trans: nutRow.nut_gorduras_trans,
        nut_fibra: nutRow.nut_fibra,
        nut_sodio_mg: nutRow.nut_sodio_mg,
        nut_umidade: nutRow.nut_umidade,
        nut_calcio_mg: nutRow.nut_calcio_mg,
        alergenicos: merged.alergenicos ?? [],
        contem_gluten: merged.contemGluten ?? null,
        lactose_mg_por_100g: merged.lactoseMgPor100g ?? null,
        obs: merged.obs?.trim() || null,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('insumos', error)) {
        throw new Error(
          `A tabela "insumos" ainda não foi criada no Supabase. ${MIGRACAO_009_MSG}`
        );
      }
      if (isMissingRotulagemColumnError(error)) {
        throw new Error(
          `As colunas de rotulagem ainda não existem na tabela "insumos". ${MIGRACAO_013_MSG}`
        );
      }
      throw new Error(`Não foi possível atualizar o insumo: ${error.message}`);
    }

    return mapInsumo(data as InsumoRow);
  }

  async loadProdutos(
    estabId?: string
  ): Promise<{ produtos: Produto[]; produtosTableMissing: boolean }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'produtos', (q) => {
      let query = q.order('atualizado_em', { ascending: false });
      if (estabId) {
        query = query.eq('estab_id', estabId);
      }
      return query;
    });

    if (error) {
      if (isMissingTableErrorFor('produtos', error)) {
        return { produtos: [], produtosTableMissing: true };
      }
      throw new Error(`Erro ao carregar produtos: ${error.message}`);
    }

    return {
      produtos: ((data ?? []) as ProdutoRow[]).map(mapProduto),
      produtosTableMissing: false,
    };
  }

  private async getProdutoRow(id: string): Promise<Produto> {
    const client = this.getClient();
    const { data, error } = await client
      .from('produtos')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) {
      throw new Error('Produto não encontrado.');
    }
    return mapProduto(data as ProdutoRow);
  }

  async createProduto(input: ProdutoInput): Promise<Produto> {
    assertValidProdutoInput(input);
    const client = this.getClient();

    // toProdutoRow recebe o Input e gera id + timestamps (ver mappers.ts).
    // Onda 3B (§31 — omissão silenciosa): os 6 campos de custo entram
    // aqui com defaults explícitos (extras 0, calculados null) para
    // nunca sumirem no caminho até o banco.
    const cleaned: ProdutoInput = {
      estabId: input.estabId,
      nome: input.nome.trim(),
      tipoProduto: input.tipoProduto ?? null,
      descricao: input.descricao?.trim() || null,
      rendimento: input.rendimento,
      unidadeRendimento: input.unidadeRendimento?.trim() || null,
      status: input.status,
      obs: input.obs?.trim() || null,
      custoEmbalagem: input.custoEmbalagem ?? 0,
      custoMaoObra: input.custoMaoObra ?? 0,
      custoEnergia: input.custoEnergia ?? 0,
      custoCalculado: input.custoCalculado ?? null,
      precoSugerido: input.precoSugerido ?? null,
      precoConfirmado: input.precoConfirmado ?? null,
      // Onda 3C (§31 — omissão silenciosa): o registro do SIM entra
      // aqui, ou o valor digitado seria descartado sem erro visível.
      registroSim: input.registroSim ?? null,
      // Onda 3C (portão do coordenador): o subtipo da linguiça entra
      // aqui pelo mesmo motivo — sem ele não há validação centesimal.
      linguicaSubtipo: input.linguicaSubtipo ?? null,
      // Correção de normas (Rodada 6): o tipo especial da linguiça
      // entra aqui pelo mesmo motivo — sem ele não há proibição de
      // CMS na toscana nem de proteína não cárnea nos 5 tipos.
      linguicaTipoEspecial: input.linguicaTipoEspecial ?? null,
      // Onda §60 (§31 — omissão silenciosa): o vínculo com o produto
      // padrão entra aqui pelo mesmo motivo — sem ele o picker
      // salvaria null sem erro visível.
      produtoPadraoId: input.produtoPadraoId ?? null,
    };

    const row = toProdutoRow(cleaned);
    const { data, error } = await client
      .from('produtos')
      .insert(row)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('produtos', error)) {
        throw new Error(
          `A tabela "produtos" ainda não foi criada no Supabase. ${MIGRACAO_009_MSG}`
        );
      }
      if (isMissingTipoEspecialColumnError(error)) {
        throw new Error(
          `A coluna de tipo especial da linguiça ainda não existe na tabela "produtos". ${MIGRACAO_017_MSG}`
        );
      }
      if (isMissingProdutoCustoColumnError(error)) {
        throw new Error(
          `As colunas de custo/preço do produto ainda não existem na tabela "produtos". ${MIGRACAO_010_MSG}`
        );
      }
      if (isMissingRotulagemColumnError(error)) {
        throw new Error(
          `A coluna de registro do SIM ainda não existe na tabela "produtos". ${MIGRACAO_013_MSG}`
        );
      }
      throw new Error(`Não foi possível registrar o produto: ${error.message}`);
    }

    return mapProduto(data as ProdutoRow);
  }

  async updateProduto(id: string, patch: Partial<ProdutoInput>): Promise<Produto> {
    const client = this.getClient();
    const current = await this.getProdutoRow(id);

    const merged: ProdutoInput = {
      estabId: patch.estabId !== undefined ? patch.estabId : current.estabId,
      nome: patch.nome !== undefined ? patch.nome.trim() : current.nome,
      tipoProduto:
        patch.tipoProduto !== undefined ? patch.tipoProduto : current.tipoProduto,
      descricao: patch.descricao !== undefined ? patch.descricao : current.descricao,
      rendimento:
        patch.rendimento !== undefined ? patch.rendimento : current.rendimento,
      unidadeRendimento:
        patch.unidadeRendimento !== undefined
          ? patch.unidadeRendimento
          : current.unidadeRendimento,
      status: patch.status ?? current.status,
      obs: patch.obs !== undefined ? patch.obs : current.obs,
      // Onda 3B (§31 — omissão silenciosa): os 6 campos de custo entram
      // no merged, ou o valor editado seria descartado sem erro visível.
      custoEmbalagem:
        patch.custoEmbalagem !== undefined
          ? patch.custoEmbalagem
          : current.custoEmbalagem,
      custoMaoObra:
        patch.custoMaoObra !== undefined ? patch.custoMaoObra : current.custoMaoObra,
      custoEnergia:
        patch.custoEnergia !== undefined ? patch.custoEnergia : current.custoEnergia,
      custoCalculado:
        patch.custoCalculado !== undefined
          ? patch.custoCalculado
          : current.custoCalculado,
      precoSugerido:
        patch.precoSugerido !== undefined
          ? patch.precoSugerido
          : current.precoSugerido,
      precoConfirmado:
        patch.precoConfirmado !== undefined
          ? patch.precoConfirmado
          : current.precoConfirmado,
      // Onda 3C (§31 — omissão silenciosa): o registro do SIM entra
      // no merged, ou o valor editado seria descartado sem erro visível.
      registroSim:
        patch.registroSim !== undefined ? patch.registroSim : current.registroSim,
      // Onda 3C (portão do coordenador): o subtipo da linguiça entra
      // no merged pelo mesmo motivo.
      linguicaSubtipo:
        patch.linguicaSubtipo !== undefined
          ? patch.linguicaSubtipo
          : current.linguicaSubtipo,
      // Correção de normas (Rodada 6): o tipo especial da linguiça
      // entra no merged pelo mesmo motivo.
      linguicaTipoEspecial:
        patch.linguicaTipoEspecial !== undefined
          ? patch.linguicaTipoEspecial
          : current.linguicaTipoEspecial,
      // Onda §60 (§31 — omissão silenciosa): o vínculo com o produto
      // padrão entra no merged pelo mesmo motivo.
      produtoPadraoId:
        patch.produtoPadraoId !== undefined
          ? patch.produtoPadraoId
          : current.produtoPadraoId,
    };
    assertValidProdutoInput(merged);

    const { data, error } = await client
      .from('produtos')
      .update({
        estab_id: merged.estabId,
        nome: merged.nome,
        tipo_produto: merged.tipoProduto ?? null,
        descricao: merged.descricao?.trim() || null,
        rendimento: merged.rendimento,
        unidade_rendimento: merged.unidadeRendimento?.trim() || null,
        status: merged.status,
        obs: merged.obs?.trim() || null,
        custo_embalagem: merged.custoEmbalagem,
        custo_mao_obra: merged.custoMaoObra,
        custo_energia: merged.custoEnergia,
        custo_calculado: merged.custoCalculado,
        preco_sugerido: merged.precoSugerido,
        preco_confirmado: merged.precoConfirmado,
        registro_sim: merged.registroSim?.trim() || null,
        linguica_subtipo: merged.linguicaSubtipo ?? null,
        linguica_tipo_especial: merged.linguicaTipoEspecial ?? null,
        produto_padrao_id: merged.produtoPadraoId?.trim() || null,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('produtos', error)) {
        throw new Error(
          `A tabela "produtos" ainda não foi criada no Supabase. ${MIGRACAO_009_MSG}`
        );
      }
      if (isMissingTipoEspecialColumnError(error)) {
        throw new Error(
          `A coluna de tipo especial da linguiça ainda não existe na tabela "produtos". ${MIGRACAO_017_MSG}`
        );
      }
      if (isMissingProdutoCustoColumnError(error)) {
        throw new Error(
          `As colunas de custo/preço do produto ainda não existem na tabela "produtos". ${MIGRACAO_010_MSG}`
        );
      }
      if (isMissingRotulagemColumnError(error)) {
        throw new Error(
          `A coluna de registro do SIM ainda não existe na tabela "produtos". ${MIGRACAO_013_MSG}`
        );
      }
      throw new Error(`Não foi possível atualizar o produto: ${error.message}`);
    }

    return mapProduto(data as ProdutoRow);
  }

  async loadProdutoInsumos(produtoId: string): Promise<{
    itens: ProdutoInsumo[];
    produtoInsumosTableMissing: boolean;
  }> {
    const client = this.getClient();

    const { data, error } = await client
      .from('produto_insumos')
      .select('*')
      .eq('produto_id', produtoId)
      .order('ordem', { ascending: true });

    if (error) {
      if (isMissingTableErrorFor('produto_insumos', error)) {
        return { itens: [], produtoInsumosTableMissing: true };
      }
      throw new Error(`Erro ao carregar a composição do produto: ${error.message}`);
    }

    return {
      itens: ((data ?? []) as ProdutoInsumoRow[]).map(mapProdutoInsumo),
      produtoInsumosTableMissing: false,
    };
  }

  private async getProdutoInsumoRow(id: string): Promise<ProdutoInsumo> {
    const client = this.getClient();
    const { data, error } = await client
      .from('produto_insumos')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) {
      throw new Error('Item da composição não encontrado.');
    }
    return mapProdutoInsumo(data as ProdutoInsumoRow);
  }

  async createProdutoInsumo(input: ProdutoInsumoInput): Promise<ProdutoInsumo> {
    assertValidProdutoInsumoInput(input);
    const client = this.getClient();

    // FC é derivado, não digitado: bruta ÷ líquida (DECISOES-ONDA2.md §29).
    // O valor que vier no input é descartado e recalculado aqui.
    // toProdutoInsumoRow recebe o Input e gera id + timestamps (ver mappers.ts).
    const cleaned: ProdutoInsumoInput = {
      produtoId: input.produtoId,
      insumoId: input.insumoId,
      quantidadeBruta: input.quantidadeBruta,
      quantidadeLiquida: input.quantidadeLiquida,
      fatorCorrecao: calcularFC(input.quantidadeBruta, input.quantidadeLiquida),
      ordem: input.ordem,
      obs: input.obs?.trim() || null,
    };

    const row = toProdutoInsumoRow(cleaned);
    const { data, error } = await client
      .from('produto_insumos')
      .insert(row)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('produto_insumos', error)) {
        throw new Error(
          `A tabela "produto_insumos" ainda não foi criada no Supabase. ${MIGRACAO_009_MSG}`
        );
      }
      throw new Error(
        `Não foi possível registrar o item da composição: ${error.message}`
      );
    }

    return mapProdutoInsumo(data as ProdutoInsumoRow);
  }

  async updateProdutoInsumo(
    id: string,
    patch: Partial<ProdutoInsumoInput>
  ): Promise<ProdutoInsumo> {
    const client = this.getClient();
    const current = await this.getProdutoInsumoRow(id);

    // `fatorCorrecao` NÃO entra no merged: ele é derivado e calculado
    // abaixo, dos valores resultantes — nunca reaproveita o FC antigo
    // nem aceita FC digitado (DECISOES-ONDA2.md §29).
    const merged: Omit<ProdutoInsumoInput, 'fatorCorrecao'> = {
      produtoId: patch.produtoId !== undefined ? patch.produtoId : current.produtoId,
      insumoId: patch.insumoId !== undefined ? patch.insumoId : current.insumoId,
      quantidadeBruta:
        patch.quantidadeBruta !== undefined
          ? patch.quantidadeBruta
          : current.quantidadeBruta,
      quantidadeLiquida:
        patch.quantidadeLiquida !== undefined
          ? patch.quantidadeLiquida
          : current.quantidadeLiquida,
      ordem: patch.ordem !== undefined ? patch.ordem : current.ordem,
      obs: patch.obs !== undefined ? patch.obs : current.obs,
    };
    assertValidProdutoInsumoInput(merged);

    // FC recalculado dos valores resultantes (bruta/líquida do patch ou
    // os atuais quando o patch não os traz).
    const fatorCorrecao = calcularFC(
      merged.quantidadeBruta,
      merged.quantidadeLiquida
    );

    const { data, error } = await client
      .from('produto_insumos')
      .update({
        produto_id: merged.produtoId,
        insumo_id: merged.insumoId,
        quantidade_bruta: merged.quantidadeBruta,
        quantidade_liquida: merged.quantidadeLiquida,
        fator_correcao: fatorCorrecao,
        ordem: merged.ordem,
        obs: merged.obs?.trim() || null,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('produto_insumos', error)) {
        throw new Error(
          `A tabela "produto_insumos" ainda não foi criada no Supabase. ${MIGRACAO_009_MSG}`
        );
      }
      throw new Error(
        `Não foi possível atualizar o item da composição: ${error.message}`
      );
    }

    return mapProdutoInsumo(data as ProdutoInsumoRow);
  }

  // ONDA 3C — Rótulos (migração 013)
  // CONTRATO §3 regras 7 e 10; PLANO-ONDA3.md §3.3; DECISOES-ONDA2.md
  // §29 (Q1/Q13). O rótulo é um SNAPSHOT calculado pela tela
  // (rotulagemLogic.ts) — aqui só se persiste, nunca se recalcula.
  // Sem DELETE: tirar um rótulo de uso é gerar outro (rascunho).
  // Carga tolerante a tabela ausente, mesmo padrão da 3A.
  // ==========================================================================

  async loadRotulos(
    produtoId: string
  ): Promise<{ rotulos: Rotulo[]; rotulosTableMissing: boolean }> {
    const client = this.getClient();

    const { data, error } = await client
      .from('produto_rotulos')
      .select('*')
      .eq('produto_id', produtoId)
      .order('atualizado_em', { ascending: false });

    if (error) {
      if (isMissingTableErrorFor('produto_rotulos', error)) {
        return { rotulos: [], rotulosTableMissing: true };
      }
      throw new Error(`Erro ao carregar rótulos: ${error.message}`);
    }

    return {
      rotulos: ((data ?? []) as RotuloRow[]).map(mapRotuloRowToApp),
      rotulosTableMissing: false,
    };
  }

  private async getRotuloRow(id: string): Promise<Rotulo> {
    const client = this.getClient();
    const { data, error } = await client
      .from('produto_rotulos')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) {
      throw new Error('Rótulo não encontrado.');
    }
    return mapRotuloRowToApp(data as RotuloRow);
  }

  async saveRotulo(rotulo: Rotulo): Promise<Rotulo> {
    const client = this.getClient();
    const now = new Date().toISOString();
    // Id vazio = rótulo novo, calculado agora pela tela (o id é a
    // identidade de persistência — ver domain.ts `Rotulo`).
    const id = rotulo.id?.trim() || generateId('rotulo');
    const row = mapRotuloAppToRow({
      ...rotulo,
      id,
      atualizadoEm: now,
    });

    // Insert se o id é novo, update se já existe — verificação
    // explícita (em vez de upsert) para preservar `criado_em` no
    // update: o trigger só carimba `atualizado_em`.
    const { data: existing } = await client
      .from('produto_rotulos')
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (existing) {
      // `criado_em` NÃO entra no update — ele é a data do primeiro
      // salvamento do rótulo.
      const { criado_em: _criado, ...update } = row;
      void _criado;
      const { data, error } = await client
        .from('produto_rotulos')
        .update(update)
        .eq('id', id)
        .select('*')
        .single();
      if (error) {
        if (isMissingTableErrorFor('produto_rotulos', error)) {
          throw new Error(
            `A tabela "produto_rotulos" ainda não foi criada no Supabase. ${MIGRACAO_013_MSG}`
          );
        }
        throw new Error(`Não foi possível atualizar o rótulo: ${error.message}`);
      }
      return mapRotuloRowToApp(data as RotuloRow);
    }

    const { data, error } = await client
      .from('produto_rotulos')
      .insert({ ...row, criado_em: rotulo.criadoEm || now, atualizado_em: now })
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('produto_rotulos', error)) {
        throw new Error(
          `A tabela "produto_rotulos" ainda não foi criada no Supabase. ${MIGRACAO_013_MSG}`
        );
      }
      throw new Error(`Não foi possível registrar o rótulo: ${error.message}`);
    }

    return mapRotuloRowToApp(data as RotuloRow);
  }

  async aprovarRotulo(rotuloId: string, aprovadoPor: string): Promise<Rotulo> {
    // Nenhum rótulo sai como 'aprovado' sem aprovadoPor — mesma regra
    // das respostas do SIM (aprovarResposta).
    if (!aprovadoPor?.trim()) {
      throw new Error('Informe quem aprovou o rótulo.');
    }
    const client = this.getClient();
    // Confirma que o rótulo existe antes de aprovar (erro claro em
    // vez de update silencioso em 0 linhas).
    await this.getRotuloRow(rotuloId);

    const { data, error } = await client
      .from('produto_rotulos')
      .update({
        status: 'aprovado',
        aprovado_por: aprovadoPor.trim(),
        aprovado_em: new Date().toISOString(),
      })
      .eq('id', rotuloId)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('produto_rotulos', error)) {
        throw new Error(
          `A tabela "produto_rotulos" ainda não foi criada no Supabase. ${MIGRACAO_013_MSG}`
        );
      }
      throw new Error(`Não foi possível aprovar o rótulo: ${error.message}`);
    }

    return mapRotuloRowToApp(data as RotuloRow);
  }

  // BLOCO 2C — Monitor/verificações, preços e portfólio (migração 007)
  // CONTRATO §3 regras 5, 7, 9 e 10; §7 (`monitor`, `precos`).
  // - Monitor: `norma` é o slug (UNIQUE, migração 004); toda norma nasce
  //   com status 'a conferir' — nunca outro (regra 7: nada entra sem
  //   conferência na fonte oficial). Status só muda com aprovação da RT
  //   (regra 9: detectar × aplicar).
  // - Verificações: o registro do job diário; `verificadoEm` = agora.
  // - Preços: tabela única `precos` com discriminador `tipo` (migração
  //   003); só existe UM registro de premissas (id 'premissas'); os
  //   valores só valem depois de confirmados (regra 5).
  // - Portfólio: sem nome de cliente e sem preço (regra 10).
  // Sem DELETE em nenhum dos quatro módulos. Carga tolerante a tabela
  // ausente, mesmo padrão dos Blocos 2A/2B.
  // ==========================================================================

  async loadMonitor(): Promise<{
    normas: MonitorNorma[];
    monitorTableMissing: boolean;
  }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'monitor', (q) => q.order('norma', { ascending: true }));

    if (error) {
      if (isMissingTableErrorFor('monitor', error)) {
        return { normas: [], monitorTableMissing: true };
      }
      throw new Error(`Erro ao carregar normas monitoradas: ${error.message}`);
    }

    return {
      normas: ((data ?? []) as Parameters<typeof mapMonitorNorma>[0][]).map(
        mapMonitorNorma
      ),
      monitorTableMissing: false,
    };
  }

  private async getMonitorNorma(id: string): Promise<MonitorNorma> {
    const client = this.getClient();
    const { data, error } = await client
      .from('monitor')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) {
      throw new Error('Norma monitorada não encontrada.');
    }
    return mapMonitorNorma(data as Parameters<typeof mapMonitorNorma>[0]);
  }

  async createMonitorNorma(input: {
    norma: string;
    urlFonte: string | null;
    por: string | null;
  }): Promise<MonitorNorma> {
    assertValidMonitorNormaInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    // Status inicial SEMPRE 'a conferir' — nunca outro (CONTRATO §3
    // regra 7). `verificadaEm` e `hashConteudo` nascem null: nada foi
    // verificado ainda. `ultimaTentativa`/`statusFonte` (migração 012)
    // também nascem null: o job ainda não registrou nada para a norma
    // (o banco dá o default 'sem_verificacao' a `status_fonte`).
    const record: MonitorNorma = {
      id: generateId('monitor'),
      norma: input.norma.trim(),
      urlFonte: input.urlFonte?.trim() || null,
      hashConteudo: null,
      verificadaEm: null,
      status: 'a conferir',
      por: input.por?.trim() || null,
      ultimaTentativa: null,
      statusFonte: null,
      criadoEm: now,
      atualizadoEm: now,
    };

    const { data, error } = await client
      .from('monitor')
      .insert({
        id: record.id,
        norma: record.norma,
        url_fonte: record.urlFonte,
        hash_conteudo: record.hashConteudo,
        verificada_em: record.verificadaEm,
        status: record.status,
        por: record.por,
        criado_em: record.criadoEm,
        atualizado_em: record.atualizadoEm,
      })
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('monitor', error)) {
        throw new Error(
          'A tabela "monitor" ainda não foi criada no Supabase. Execute a migração supabase/migrations/004_onda1_monitor.sql no SQL Editor.'
        );
      }
      if (error.code === '23505') {
        throw new Error('Já existe uma norma monitorada com este slug.');
      }
      throw new Error(`Não foi possível registrar a norma: ${error.message}`);
    }

    return mapMonitorNorma(data as Parameters<typeof mapMonitorNorma>[0]);
  }

  async updateMonitorNorma(
    id: string,
    patch: {
      urlFonte?: string | null;
      status?: MonitorStatus;
      verificadaEm?: string | null;
      por?: string | null;
      hashConteudo?: string | null;
      // §81 (migração 042): vigência futura + escopo registrados pela RT.
      vigenciaInicio?: string | null;
      escopoSegmentos?: string | null;
      escopoJurisdicoes?: string | null;
      resumoMudanca?: string | null;
    }
  ): Promise<MonitorNorma> {
    const client = this.getClient();
    const current = await this.getMonitorNorma(id);
    const tocaVigilancia =
      patch.vigenciaInicio !== undefined ||
      patch.escopoSegmentos !== undefined ||
      patch.escopoJurisdicoes !== undefined ||
      patch.resumoMudanca !== undefined;

    const { data, error } = await client
      .from('monitor')
      .update({
        url_fonte:
          patch.urlFonte !== undefined
            ? patch.urlFonte?.trim() || null
            : current.urlFonte,
        status: patch.status ?? current.status,
        verificada_em:
          patch.verificadaEm !== undefined ? patch.verificadaEm : current.verificadaEm,
        por:
          patch.por !== undefined ? patch.por?.trim() || null : current.por,
        hash_conteudo:
          patch.hashConteudo !== undefined
            ? patch.hashConteudo?.trim() || null
            : current.hashConteudo,
        ...(tocaVigilancia
          ? {
              vigencia_inicio:
                patch.vigenciaInicio !== undefined
                  ? patch.vigenciaInicio
                  : current.vigenciaInicio ?? null,
              escopo_segmentos:
                patch.escopoSegmentos !== undefined
                  ? patch.escopoSegmentos?.trim() || null
                  : current.escopoSegmentos ?? null,
              escopo_jurisdicoes:
                patch.escopoJurisdicoes !== undefined
                  ? patch.escopoJurisdicoes?.trim() || null
                  : current.escopoJurisdicoes ?? null,
              resumo_mudanca:
                patch.resumoMudanca !== undefined
                  ? patch.resumoMudanca?.trim() || null
                  : current.resumoMudanca ?? null,
            }
          : {}),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('monitor', error)) {
        throw new Error(
          'A tabela "monitor" ainda não foi criada no Supabase. Execute a migração supabase/migrations/004_onda1_monitor.sql no SQL Editor.'
        );
      }
      // §81: coluna da 040 ausente — erro explícito, nunca salvar sem
      // os campos de vigilância em silêncio (lição do checkpoint §78).
      if (tocaVigilancia && (error.code === '42703' || /vigencia_inicio|escopo_|resumo_mudanca/.test(error.message ?? ''))) {
        throw new Error(
          'Os campos de vigilância (vigência futura/escopo) ainda não existem no banco. Aplique a migração supabase/migrations/042_vigilancia_legislativa.sql antes de salvar — nada foi gravado.'
        );
      }
      throw new Error(`Não foi possível atualizar a norma: ${error.message}`);
    }

    return mapMonitorNorma(data as Parameters<typeof mapMonitorNorma>[0]);
  }

  // ==========================================================================
  // VERIFICAÇÃO DIÁRIA — estado da fonte (migração 012)
  // CONTRATO §3 regra 9 (detectar × aplicar); DECISOES-ONDA2 §29 (Q9
  // ABERTA — o job não está implantado). Atualiza SOMENTE as colunas de
  // estado da fonte (`hash_conteudo`, `verificada_em`,
  // `ultima_tentativa`, `status_fonte`): a assinatura NÃO tem parâmetro
  // de status — o job detecta, nunca aplica mudança de status de norma.
  // Coluna ausente (migração 012 ainda não aplicada, erro 42703) →
  // erro pedindo a migração 012, no mesmo padrão dos outros métodos.
  // ==========================================================================

  async updateMonitorFonte(
    id: string,
    patch: {
      hashConteudo?: string | null;
      verificadaEm?: string | null;
      ultimaTentativa?: string | null;
      statusFonte?: StatusFonte | null;
    }
  ): Promise<MonitorNorma> {
    const client = this.getClient();
    const current = await this.getMonitorNorma(id);

    const { data, error } = await client
      .from('monitor')
      .update({
        hash_conteudo:
          patch.hashConteudo !== undefined
            ? patch.hashConteudo?.trim() || null
            : current.hashConteudo,
        verificada_em:
          patch.verificadaEm !== undefined ? patch.verificadaEm : current.verificadaEm,
        ultima_tentativa:
          patch.ultimaTentativa !== undefined
            ? patch.ultimaTentativa
            : current.ultimaTentativa,
        status_fonte:
          patch.statusFonte !== undefined ? patch.statusFonte : current.statusFonte,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('monitor', error)) {
        throw new Error(
          'A tabela "monitor" ainda não foi criada no Supabase. Execute a migração supabase/migrations/004_onda1_monitor.sql no SQL Editor.'
        );
      }
      if (isMissingMonitorFonteColumnError(error)) {
        throw new Error(
          `As colunas de estado da fonte ainda não existem na tabela "monitor". ${MIGRACAO_012_MSG}`
        );
      }
      throw new Error(
        `Não foi possível atualizar o estado da fonte: ${error.message}`
      );
    }

    return mapMonitorNorma(data as Parameters<typeof mapMonitorNorma>[0]);
  }

  async loadVerificacoes(): Promise<{
    verificacoes: Verificacao[];
    verificacoesTableMissing: boolean;
  }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'verificacoes', (q) => q.order('verificado_em', { ascending: false }));

    if (error) {
      if (isMissingTableErrorFor('verificacoes', error)) {
        return { verificacoes: [], verificacoesTableMissing: true };
      }
      throw new Error(`Erro ao carregar verificações: ${error.message}`);
    }

    return {
      verificacoes: ((data ?? []) as Parameters<typeof mapVerificacao>[0][]).map(
        mapVerificacao
      ),
      verificacoesTableMissing: false,
    };
  }

  async createVerificacao(input: {
    norma: string;
    resultado: VerificacaoResultado;
    detalhe?: string | null;
    link?: string | null;
    por?: string | null;
  }): Promise<Verificacao> {
    assertValidVerificacaoInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    // `verificadoEm` = agora: a verificação registra quando aconteceu.
    const record: Verificacao = {
      id: generateId('verificacao'),
      norma: input.norma.trim(),
      resultado: input.resultado,
      detalhe: input.detalhe?.trim() || null,
      link: input.link?.trim() || null,
      verificadoEm: now,
      por: input.por?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    const { data, error } = await client
      .from('verificacoes')
      .insert({
        id: record.id,
        norma: record.norma,
        resultado: record.resultado,
        detalhe: record.detalhe,
        link: record.link,
        verificado_em: record.verificadoEm,
        por: record.por,
        criado_em: record.criadoEm,
        atualizado_em: record.atualizadoEm,
      })
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('verificacoes', error)) {
        throw new Error(
          `A tabela "verificacoes" ainda não foi criada no Supabase. ${MIGRACAO_007_MSG}`
        );
      }
      throw new Error(`Não foi possível registrar a verificação: ${error.message}`);
    }

    return mapVerificacao(data as Parameters<typeof mapVerificacao>[0]);
  }

  async loadPrecos(): Promise<{ precos: Preco[]; precosTableMissing: boolean }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'precos', (q) => q.order('tipo', { ascending: true }) .order('nome', { ascending: true }));

    if (error) {
      if (isMissingTableErrorFor('precos', error)) {
        return { precos: [], precosTableMissing: true };
      }
      throw new Error(`Erro ao carregar preços: ${error.message}`);
    }

    return {
      precos: ((data ?? []) as Parameters<typeof mapPreco>[0][]).map(mapPreco),
      precosTableMissing: false,
    };
  }

  async updatePremissas(patch: {
    hora?: number;
    horaDesl?: number;
    horaDoc?: number;
    km?: number;
    margem?: number;
    imposto?: number;
    desconto?: number;
    contato?: string | null;
    confirmadas?: boolean;
  }): Promise<Preco> {
    assertValidPremissasPatch(patch);
    const client = this.getClient();
    const now = new Date().toISOString();

    const { data: existing, error: readError } = await client
      .from('precos')
      .select('*')
      .eq('id', 'premissas')
      .maybeSingle();

    if (readError) {
      if (isMissingTableErrorFor('precos', readError)) {
        throw new Error(
          'A tabela "precos" ainda não foi criada no Supabase. Execute a migração supabase/migrations/003_onda1_modelos_precos.sql no SQL Editor.'
        );
      }
      throw new Error(`Erro ao carregar premissas: ${readError.message}`);
    }

    // Só os campos informados no patch são alterados; os demais ficam
    // como estão. `contato` aceita string vazia (valor da v17).
    const update: Record<string, unknown> = {};
    if (patch.hora !== undefined) update.hora = patch.hora;
    if (patch.horaDesl !== undefined) update.hora_desl = patch.horaDesl;
    if (patch.horaDoc !== undefined) update.hora_doc = patch.horaDoc;
    if (patch.km !== undefined) update.km = patch.km;
    if (patch.margem !== undefined) update.margem = patch.margem;
    if (patch.imposto !== undefined) update.imposto = patch.imposto;
    if (patch.desconto !== undefined) update.desconto = patch.desconto;
    if (patch.contato !== undefined) {
      update.contato = patch.contato === null ? null : patch.contato.trim();
    }
    if (patch.confirmadas !== undefined) update.confirmadas = patch.confirmadas;

    if (existing) {
      const { data, error } = await client
        .from('precos')
        .update(update)
        .eq('id', 'premissas')
        .select('*')
        .single();

      if (error) {
        if (isMissingTableErrorFor('precos', error)) {
          throw new Error(
            'A tabela "precos" ainda não foi criada no Supabase. Execute a migração supabase/migrations/003_onda1_modelos_precos.sql no SQL Editor.'
          );
        }
        throw new Error(`Não foi possível atualizar as premissas: ${error.message}`);
      }

      return mapPreco(data as Parameters<typeof mapPreco>[0]);
    }

    // Sem linha de premissas: criar (id fixo 'premissas', tipo fixo).
    const record: Preco = {
      id: 'premissas',
      tipo: 'premissas',
      nome: null,
      pacote: null,
      th: null,
      tdesl: null,
      km: patch.km ?? null,
      tdoc: null,
      entrega: null,
      hora: patch.hora ?? null,
      horaDesl: patch.horaDesl ?? null,
      horaDoc: patch.horaDoc ?? null,
      margem: patch.margem ?? null,
      imposto: patch.imposto ?? null,
      desconto: patch.desconto ?? null,
      // Onda 3B: premissas de serviços não têm arredondamento.
      arredondamento: null,
      contato: patch.contato === undefined ? null : patch.contato === null ? null : patch.contato.trim(),
      confirmadas: patch.confirmadas ?? false,
      criadoEm: now,
      atualizadoEm: now,
    };

    const { data, error } = await client
      .from('precos')
      .insert({
        id: record.id,
        tipo: record.tipo,
        nome: record.nome,
        pacote: record.pacote,
        th: record.th,
        tdesl: record.tdesl,
        km: record.km,
        tdoc: record.tdoc,
        entrega: record.entrega,
        hora: record.hora,
        hora_desl: record.horaDesl,
        hora_doc: record.horaDoc,
        margem: record.margem,
        imposto: record.imposto,
        desconto: record.desconto,
        contato: record.contato,
        confirmadas: record.confirmadas,
        criado_em: record.criadoEm,
        atualizado_em: record.atualizadoEm,
      })
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('precos', error)) {
        throw new Error(
          'A tabela "precos" ainda não foi criada no Supabase. Execute a migração supabase/migrations/003_onda1_modelos_precos.sql no SQL Editor.'
        );
      }
      throw new Error(`Não foi possível criar as premissas: ${error.message}`);
    }

    return mapPreco(data as Parameters<typeof mapPreco>[0]);
  }

  // ==========================================================================
  // ONDA 3B — Premissas de custo/preço do produto (migração 010)
  // Espelha updatePremissas: registro único 'premissas_produto' (tipo
  // 'premissas_produto') na mesma tabela `precos` (migração 003); os
  // valores só valem depois de confirmados (CONTRATO §3 regra 5).
  // Arredondamento default 'psicologico-90' (decisão da Marci,
  // DECISOES-ONDA2.md §29) quando a linha é criada sem ele.
  // ==========================================================================

  async updatePremissasProduto(patch: {
    margem?: number;
    imposto?: number;
    arredondamento?: ArredondamentoProduto;
    confirmadas?: boolean;
  }): Promise<Preco> {
    assertValidPremissasProdutoPatch(patch);
    const client = this.getClient();
    const now = new Date().toISOString();

    const { data: existing, error: readError } = await client
      .from('precos')
      .select('*')
      .eq('id', 'premissas_produto')
      .maybeSingle();

    if (readError) {
      if (isMissingTableErrorFor('precos', readError)) {
        throw new Error(
          'A tabela "precos" ainda não foi criada no Supabase. Execute a migração supabase/migrations/003_onda1_modelos_precos.sql no SQL Editor.'
        );
      }
      throw new Error(`Erro ao carregar premissas do produto: ${readError.message}`);
    }

    // Só os campos informados no patch são alterados; os demais ficam
    // como estão.
    const update: Record<string, unknown> = {};
    if (patch.margem !== undefined) update.margem = patch.margem;
    if (patch.imposto !== undefined) update.imposto = patch.imposto;
    if (patch.arredondamento !== undefined) {
      update.arredondamento = patch.arredondamento;
    }
    if (patch.confirmadas !== undefined) update.confirmadas = patch.confirmadas;

    if (existing) {
      const { data, error } = await client
        .from('precos')
        .update(update)
        .eq('id', 'premissas_produto')
        .select('*')
        .single();

      if (error) {
        if (isMissingTableErrorFor('precos', error)) {
          throw new Error(
            'A tabela "precos" ainda não foi criada no Supabase. Execute a migração supabase/migrations/003_onda1_modelos_precos.sql no SQL Editor.'
          );
        }
        if (isMissingColumnErrorFor('arredondamento', error)) {
          throw new Error(
            `A coluna "arredondamento" ainda não existe na tabela "precos". ${MIGRACAO_010_MSG}`
          );
        }
        throw new Error(
          `Não foi possível atualizar as premissas do produto: ${error.message}`
        );
      }

      return mapPreco(data as Parameters<typeof mapPreco>[0]);
    }

    // Sem linha de premissas do produto: criar (id fixo
    // 'premissas_produto', tipo fixo 'premissas_produto').
    const record: Preco = {
      id: 'premissas_produto',
      tipo: 'premissas_produto',
      nome: null,
      pacote: null,
      th: null,
      tdesl: null,
      km: null,
      tdoc: null,
      entrega: null,
      hora: null,
      horaDesl: null,
      horaDoc: null,
      margem: patch.margem ?? null,
      imposto: patch.imposto ?? null,
      desconto: null,
      arredondamento: patch.arredondamento ?? 'psicologico-90',
      contato: null,
      confirmadas: patch.confirmadas ?? false,
      criadoEm: now,
      atualizadoEm: now,
    };

    const { data, error } = await client
      .from('precos')
      .insert({
        id: record.id,
        tipo: record.tipo,
        nome: record.nome,
        pacote: record.pacote,
        th: record.th,
        tdesl: record.tdesl,
        km: record.km,
        tdoc: record.tdoc,
        entrega: record.entrega,
        hora: record.hora,
        hora_desl: record.horaDesl,
        hora_doc: record.horaDoc,
        margem: record.margem,
        imposto: record.imposto,
        desconto: record.desconto,
        arredondamento: record.arredondamento,
        contato: record.contato,
        confirmadas: record.confirmadas,
        criado_em: record.criadoEm,
        atualizado_em: record.atualizadoEm,
      })
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('precos', error)) {
        throw new Error(
          'A tabela "precos" ainda não foi criada no Supabase. Execute a migração supabase/migrations/003_onda1_modelos_precos.sql no SQL Editor.'
        );
      }
      if (isMissingColumnErrorFor('arredondamento', error)) {
        throw new Error(
          `A coluna "arredondamento" ainda não existe na tabela "precos". ${MIGRACAO_010_MSG}`
        );
      }
      throw new Error(
        `Não foi possível criar as premissas do produto: ${error.message}`
      );
    }

    return mapPreco(data as Parameters<typeof mapPreco>[0]);
  }

  async loadPortfolio(): Promise<{
    itens: PortfolioItem[];
    portfolioTableMissing: boolean;
  }> {
    const client = this.getClient();

    const { data, error } = await selecionarTudoPaginado(client, 'portfolio', (q) => q.order('ordem', { ascending: true }));

    if (error) {
      if (isMissingTableErrorFor('portfolio', error)) {
        return { itens: [], portfolioTableMissing: true };
      }
      throw new Error(`Erro ao carregar portfólio: ${error.message}`);
    }

    return {
      itens: ((data ?? []) as Parameters<typeof mapPortfolioItem>[0][]).map(
        mapPortfolioItem
      ),
      portfolioTableMissing: false,
    };
  }

  private async getPortfolioItem(id: string): Promise<PortfolioItem> {
    const client = this.getClient();
    const { data, error } = await client
      .from('portfolio')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) {
      throw new Error('Item do portfólio não encontrado.');
    }
    return mapPortfolioItem(data as Parameters<typeof mapPortfolioItem>[0]);
  }

  async createPortfolioItem(input: {
    titulo: string;
    descricao?: string | null;
    area?: string | null;
    ordem?: number;
  }): Promise<PortfolioItem> {
    assertValidPortfolioItemInput(input);
    const client = this.getClient();
    const now = new Date().toISOString();

    // Sem `ordem` informada, o item vai para o fim da lista.
    let ordem = input.ordem;
    if (ordem === undefined) {
      const { data: last } = await client
        .from('portfolio')
        .select('ordem')
        .order('ordem', { ascending: false })
        .limit(1)
        .maybeSingle();
      const maxOrdem =
        last && typeof (last as { ordem: number | null }).ordem === 'number'
          ? (last as { ordem: number | null }).ordem ?? 0
          : 0;
      ordem = maxOrdem + 1;
    }

    // `visivel` default true; sem cliente e sem preço (CONTRATO §3
    // regra 10) — o tipo nem tem esses campos.
    const record: PortfolioItem = {
      id: generateId('portfolio'),
      titulo: input.titulo.trim(),
      descricao: input.descricao?.trim() || null,
      area: input.area?.trim() || null,
      ordem,
      visivel: true,
      criadoEm: now,
      atualizadoEm: now,
    };

    const { data, error } = await client
      .from('portfolio')
      .insert({
        id: record.id,
        titulo: record.titulo,
        descricao: record.descricao,
        area: record.area,
        ordem: record.ordem,
        visivel: record.visivel,
        criado_em: record.criadoEm,
        atualizado_em: record.atualizadoEm,
      })
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('portfolio', error)) {
        throw new Error(
          `A tabela "portfolio" ainda não foi criada no Supabase. ${MIGRACAO_007_MSG}`
        );
      }
      throw new Error(`Não foi possível registrar o item do portfólio: ${error.message}`);
    }

    return mapPortfolioItem(data as Parameters<typeof mapPortfolioItem>[0]);
  }

  async updatePortfolioItem(
    id: string,
    patch: {
      titulo?: string;
      descricao?: string | null;
      area?: string | null;
      ordem?: number;
      visivel?: boolean;
    }
  ): Promise<PortfolioItem> {
    const client = this.getClient();
    const current = await this.getPortfolioItem(id);

    const titulo =
      patch.titulo !== undefined ? patch.titulo.trim() : current.titulo;
    if (!titulo) {
      throw new Error('Informe o título do item do portfólio.');
    }

    const { data, error } = await client
      .from('portfolio')
      .update({
        titulo,
        descricao:
          patch.descricao !== undefined
            ? patch.descricao?.trim() || null
            : current.descricao,
        area:
          patch.area !== undefined ? patch.area?.trim() || null : current.area,
        ordem: patch.ordem !== undefined ? patch.ordem : current.ordem,
        visivel: patch.visivel !== undefined ? patch.visivel : current.visivel,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableErrorFor('portfolio', error)) {
        throw new Error(
          `A tabela "portfolio" ainda não foi criada no Supabase. ${MIGRACAO_007_MSG}`
        );
      }
      throw new Error(`Não foi possível atualizar o item do portfólio: ${error.message}`);
    }

    return mapPortfolioItem(data as Parameters<typeof mapPortfolioItem>[0]);
  }

  async importBackup(
    parsed: ParsedBackupV17,
    replaceExisting = false
  ): Promise<ImportSummary> {
    const client = this.getClient();
    const ignoreDuplicates = !replaceExisting;

    // Fetch existing clients to detect digits-only CNPJ conflicts BEFORE upserting
    const { data: existingEstabRows, error: existingEstabError } = await selecionarTudoPaginado(client, 'estab');
    if (existingEstabError) {
      throw new Error(`Erro ao consultar clientes existentes: ${existingEstabError.message}`);
    }

    const existingEstabs = ((existingEstabRows ?? []) as EstabRow[]).map(mapEstabRowToApp);
    const existingEstabIds = new Set(existingEstabs.map((e) => e.id));

    const { allowedEstabs, conflicts, skippedEstabIds } = resolveEstabCnpjConflicts(
      existingEstabs,
      parsed.estab
    );

    const validChildEstab = (estabId: string) =>
      !skippedEstabIds.has(estabId) || existingEstabIds.has(estabId);

    const allowedAnexos = parsed.anexos.filter((a) => validChildEstab(a.estabId));
    const allowedChecklist = parsed.checklist.filter((c) => validChildEstab(c.estabId));
    const allowedVisitas = parsed.visitas.filter((v) => validChildEstab(v.estabId));

    const countExistingMatches = async (
      table: 'estab' | 'anexos' | 'checklist' | 'visitas',
      incomingIds: string[]
    ) => {
      const uniqueIds = Array.from(new Set(incomingIds));
      if (uniqueIds.length === 0) {
        return { imported: 0, replaced: 0, kept: 0, tableMissing: false };
      }

      const { data, error } = await client.from(table).select('id').in('id', uniqueIds);
      if (error) {
        if (table === 'visitas' && isMissingTableError(error)) {
          return { imported: 0, replaced: 0, kept: 0, tableMissing: true };
        }
        throw new Error(`Erro ao verificar registros existentes em ${table}: ${error.message}`);
      }

      const existingSet = new Set((data ?? []).map((r: { id: string }) => r.id));
      let imported = 0;
      let matched = 0;
      for (const id of uniqueIds) {
        if (existingSet.has(id)) {
          matched += 1;
        } else {
          imported += 1;
        }
      }

      return {
        imported,
        replaced: replaceExisting ? matched : 0,
        kept: replaceExisting ? 0 : matched,
        tableMissing: false,
      };
    };

    const [estabStats, anexosStats, checklistStats, visitasStats] = await Promise.all([
      countExistingMatches(
        'estab',
        allowedEstabs.map((e) => e.id)
      ),
      countExistingMatches(
        'anexos',
        allowedAnexos.map((a) => a.id)
      ),
      countExistingMatches(
        'checklist',
        allowedChecklist.map((c) => c.id)
      ),
      countExistingMatches(
        'visitas',
        allowedVisitas.map((v) => v.id)
      ),
    ]);

    if (allowedEstabs.length > 0) {
      const estabRows = allowedEstabs.map(mapEstabAppToRow);
      const { error } = await client
        .from('estab')
        .upsert(estabRows, { onConflict: 'id', ignoreDuplicates });
      if (error) {
        throw new Error(`Erro ao importar clientes: ${error.message}`);
      }
    }

    if (allowedAnexos.length > 0) {
      const anexoRows = allowedAnexos.map(mapAnexoAppToRow);
      const { error } = await client
        .from('anexos')
        .upsert(anexoRows, { onConflict: 'id', ignoreDuplicates });
      if (error) {
        throw new Error(`Erro ao importar anexos: ${error.message}`);
      }
    }

    if (allowedChecklist.length > 0) {
      const checklistRows = allowedChecklist.map(mapChecklistAppToRow);
      const { error } = await client
        .from('checklist')
        .upsert(checklistRows, { onConflict: 'id', ignoreDuplicates });
      if (error) {
        throw new Error(`Erro ao importar checklist: ${error.message}`);
      }
    }

    if (allowedVisitas.length > 0 && !visitasStats.tableMissing) {
      const visitaRows = allowedVisitas.map(mapVisitaAppToRow);
      const { error } = await client
        .from('visitas')
        .upsert(visitaRows, { onConflict: 'id', ignoreDuplicates });
      if (error && !isMissingTableError(error)) {
        throw new Error(`Erro ao importar visitas: ${error.message}`);
      }
    }

    return {
      replaceExisting,
      estabCount: estabStats.imported + estabStats.replaced,
      estabImported: estabStats.imported,
      estabReplaced: estabStats.replaced,
      estabKept: estabStats.kept,
      estabCnpjConflicts: conflicts,
      anexosCount: anexosStats.imported + anexosStats.replaced,
      anexosImported: anexosStats.imported,
      anexosReplaced: anexosStats.replaced,
      anexosKept: anexosStats.kept,
      checklistCount: checklistStats.imported + checklistStats.replaced,
      checklistImported: checklistStats.imported,
      checklistReplaced: checklistStats.replaced,
      checklistKept: checklistStats.kept,
      visitasCount: visitasStats.imported + visitasStats.replaced,
      visitasImported: visitasStats.imported,
      visitasReplaced: visitasStats.replaced,
      visitasKept: visitasStats.kept,
      legacyBlobAnexosCount: parsed.legacyBlobAnexosCount,
    };
  }

  async auditStorage(estabs: Estab[], anexos: Anexo[]): Promise<StorageAuditReport> {
    const client = this.getClient();
    const collected: StorageObjectSummary[] = [];

    const walk = async (prefix: string) => {
      let offset = 0;
      const limit = 100;
      while (true) {
        const { data, error } = await client.storage
          .from(STORAGE_BUCKET_ANEXOS)
          .list(prefix, { limit, offset, sortBy: { column: 'name', order: 'asc' } });

        if (error) {
          throw new Error(`Erro ao listar arquivos no Storage: ${error.message}`);
        }
        if (!data || data.length === 0) break;

        for (const item of data) {
          const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
          const isFolder = item.id === null;
          if (isFolder) {
            await walk(fullPath);
          } else {
            const rawSize =
              typeof item.metadata?.size === 'number'
                ? item.metadata.size
                : Number(item.metadata?.size ?? 0);
            collected.push({ name: fullPath, size: Number.isFinite(rawSize) ? rawSize : 0 });
          }
        }

        if (data.length < limit) break;
        offset += limit;
      }
    };

    await walk('');
    return buildAuditReport(estabs, anexos, collected);
  }

  // ==========================================================================
  // MÓDULO SIM — Exigências e respostas (migração 002)
  // Sem DELETE em exigencias/respostas (registro permanente — ver migração).
  // ==========================================================================

  async loadExigencias(): Promise<{ exigencias: Exigencia[]; respostas: Resposta[] }> {
    const client = this.getClient();

    const [exigenciasRes, respostasRes] = await Promise.all([
      selecionarTudoPaginado(client, 'exigencias', (q) => q.order('criado_em', { ascending: false })),
      selecionarTudoPaginado(client, 'respostas', (q) => q.order('criado_em', { ascending: false })),
    ]);

    if (exigenciasRes.error) {
      throw new Error(`Erro ao carregar exigências: ${exigenciasRes.error.message}`);
    }
    if (respostasRes.error) {
      throw new Error(`Erro ao carregar respostas: ${respostasRes.error.message}`);
    }

    return {
      exigencias: ((exigenciasRes.data ?? []) as ExigenciaRow[]).map(
        mapExigenciaRowToApp
      ),
      respostas: ((respostasRes.data ?? []) as RespostaRow[]).map(mapRespostaRowToApp),
    };
  }

  async uploadExigencia(params: UploadExigenciaParams): Promise<Exigencia> {
    const client = this.getClient();
    const now = new Date().toISOString();
    const id = generateId('exigencia');
    const cleanName = sanitizeFileName(params.file.name) || 'arquivo';
    const assetId = `${params.estabId}/${id}_${cleanName}`;

    const uploadRes = await client.storage
      .from(STORAGE_BUCKET_EXIGENCIAS)
      .upload(assetId, params.file, {
        contentType: params.file.type || undefined,
        upsert: false,
      });

    if (uploadRes.error) {
      throw new Error(`Falha ao enviar arquivo ao Storage: ${uploadRes.error.message}`);
    }

    const record: Exigencia = {
      id,
      estabId: params.estabId,
      origem: params.origem,
      numero: params.numero?.trim() || null,
      titulo: params.titulo?.trim() || null,
      arquivoNome: params.file.name,
      arquivoAssetId: assetId,
      arquivoUrl: null,
      textoExtraido: null,
      classificacao: null,
      prazo: params.prazo,
      dataRecebimento: params.dataRecebimento,
      status: 'recebida',
      obs: params.obs?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapExigenciaAppToRow(record);
    const { data, error } = await client
      .from('exigencias')
      .insert(row)
      .select('*')
      .single();

    if (error) {
      // Roll back storage upload if DB insert fails
      await client.storage.from(STORAGE_BUCKET_EXIGENCIAS).remove([assetId]);
      throw new Error(`Falha ao registrar exigência no banco: ${error.message}`);
    }

    return mapExigenciaRowToApp(data as ExigenciaRow);
  }

  async updateExigenciaMeta(params: UpdateExigenciaMetaParams): Promise<Exigencia> {
    const client = this.getClient();
    const current = await this.getExigenciaRow(params.id);
    if (current.status === 'encerrada') {
      throw new Error('Exigência encerrada não pode ser editada.');
    }

    const { data, error } = await client
      .from('exigencias')
      .update({
        origem: params.origem,
        numero: params.numero?.trim() || null,
        titulo: params.titulo?.trim() || null,
        prazo: params.prazo,
        data_recebimento: params.dataRecebimento,
        obs: params.obs?.trim() || null,
      })
      .eq('id', params.id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Falha ao atualizar exigência: ${error.message}`);
    }

    return mapExigenciaRowToApp(data as ExigenciaRow);
  }

  async setExigenciaStatus(id: string, status: ExigenciaStatus): Promise<Exigencia> {
    const client = this.getClient();
    const current = await this.getExigenciaRow(id);
    assertExigenciaTransition(current.status, status);

    const { data, error } = await client
      .from('exigencias')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Falha ao alterar status da exigência: ${error.message}`);
    }

    return mapExigenciaRowToApp(data as ExigenciaRow);
  }

  private async getExigenciaRow(id: string): Promise<Exigencia> {
    const client = this.getClient();
    const { data, error } = await client
      .from('exigencias')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) {
      throw new Error('Exigência não encontrada.');
    }
    return mapExigenciaRowToApp(data as ExigenciaRow);
  }

  private async getRespostaRow(id: string): Promise<Resposta> {
    const client = this.getClient();
    const { data, error } = await client
      .from('respostas')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) {
      throw new Error('Resposta não encontrada.');
    }
    return mapRespostaRowToApp(data as RespostaRow);
  }

  async createResposta(
    exigenciaId: string,
    input: RespostaInput,
    geradaPor = 'manual'
  ): Promise<Resposta> {
    const client = this.getClient();
    if (!input.minuta.trim()) {
      throw new Error('A minuta não pode estar vazia.');
    }
    const exigencia = await this.getExigenciaRow(exigenciaId);
    if (exigencia.status === 'encerrada') {
      throw new Error('Exigência encerrada não aceita novas minutas.');
    }
    if (exigencia.status === 'respondida') {
      throw new Error(
        'Exigência já respondida não aceita novas minutas. ' +
          'Se o órgão pedir complementação, registre uma nova exigência.'
      );
    }

    const now = new Date().toISOString();
    const record: Resposta = {
      id: generateId('resposta'),
      exigenciaId,
      minuta: input.minuta,
      normasCitadas: input.normasCitadas?.trim() || null,
      planoAcao: input.planoAcao?.trim() || null,
      status: 'rascunho',
      geradaPor,
      aprovadoPor: null,
      aprovadoEm: null,
      enviadoEm: null,
      obs: input.obs?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    const row = mapRespostaAppToRow(record);
    const { data, error } = await client
      .from('respostas')
      .insert(row)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Falha ao registrar minuta: ${error.message}`);
    }

    return mapRespostaRowToApp(data as RespostaRow);
  }

  async updateRespostaMinuta(id: string, input: RespostaInput): Promise<Resposta> {
    const client = this.getClient();
    if (!input.minuta.trim()) {
      throw new Error('A minuta não pode estar vazia.');
    }
    const current = await this.getRespostaRow(id);
    if (!canEditResposta(current.status)) {
      throw new Error('Só é possível editar a minuta enquanto ela estiver em rascunho.');
    }

    const { data, error } = await client
      .from('respostas')
      .update({
        minuta: input.minuta,
        normas_citadas: input.normasCitadas?.trim() || null,
        plano_acao: input.planoAcao?.trim() || null,
        obs: input.obs?.trim() || null,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Falha ao atualizar minuta: ${error.message}`);
    }

    return mapRespostaRowToApp(data as RespostaRow);
  }

  async aprovarResposta(id: string, aprovadoPor: string): Promise<Resposta> {
    const client = this.getClient();
    if (!aprovadoPor.trim()) {
      throw new Error('Informe quem aprovou a minuta.');
    }
    const current = await this.getRespostaRow(id);
    assertRespostaTransition(current.status, 'aprovado');

    const { data, error } = await client
      .from('respostas')
      .update({
        status: 'aprovado',
        aprovado_por: aprovadoPor.trim(),
        aprovado_em: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Falha ao aprovar minuta: ${error.message}`);
    }

    return mapRespostaRowToApp(data as RespostaRow);
  }

  async marcarRespostaEnviada(id: string): Promise<MarcarEnviadaResult> {
    const client = this.getClient();
    const current = await this.getRespostaRow(id);
    assertRespostaTransition(current.status, 'enviado');

    const { data, error } = await client
      .from('respostas')
      .update({
        status: 'enviado',
        enviado_em: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Falha ao marcar minuta como enviada: ${error.message}`);
    }

    const resposta = mapRespostaRowToApp(data as RespostaRow);

    // A exigência passa a "respondida" quando uma minuta é enviada ao órgão.
    // O envio é manual, pela RT — nada é enviado ao SIM automaticamente.
    let exigencia = await this.getExigenciaRow(resposta.exigenciaId);
    if (canMarcarExigenciaRespondida(exigencia.status)) {
      const { data: exigData, error: exigError } = await client
        .from('exigencias')
        .update({ status: 'respondida' })
        .eq('id', exigencia.id)
        .select('*')
        .single();
      if (exigError) {
        throw new Error(`Minuta marcada como enviada, mas a exigência não foi atualizada: ${exigError.message}`);
      }
      exigencia = mapExigenciaRowToApp(exigData as ExigenciaRow);
    }

    return { resposta, exigencia };
  }

  async getExigenciaFileUrl(exigencia: Exigencia): Promise<string | null> {
    const client = this.getClient();
    if (!exigencia.arquivoAssetId) return null;
    const { data, error } = await client.storage
      .from(STORAGE_BUCKET_EXIGENCIAS)
      .createSignedUrl(exigencia.arquivoAssetId, 60 * 30);

    if (error || !data?.signedUrl) {
      return null;
    }
    this.registrarLeitura('exigencia', exigencia.id);
    return data.signedUrl;
  }
}

// ============================================================================
// DEMO REPOSITORY (Local persistence + real in-browser previews)
// ============================================================================

export const DEMO_STORAGE_KEY = 'pta_demo_state_v3';

interface DemoPersistedState {
  estab: Estab[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  revisoes: RevisaoClassificacao[];
  checklistSetor: ChecklistSetor[];
  // Onda §63 (migração 029): fila do "Anexe" + log sombra. Estados
  // salvos antes da onda não têm os arrays — preencher com [].
  recebidos: AssistenteRecebido[];
  acoes: AssistenteAcao[];
  // Onda 3D (migração 014): módulos interativos + progresso por lição.
  treinamentos: Treinamento[];
  treinamentoProgresso: TreinamentoProgresso[];
  visitas: Visita[];
  referenciasTemperatura: TempReferenciaLocal[];
  exigencias: Exigencia[];
  respostas: Resposta[];
  financeiro: Financeiro[];
  agenda: Agenda[];
  rotinas: Rotina[];
  tempo: Tempo[];
  contadorRecibos: number;
  modelos: Modelo[];
  docs: Doc[];
  versoes: Versao[];
  casos: Caso[];
  // Onda §59 (migração 027): verificações de eficácia e perigos.
  // Estados salvos antes da onda não têm os arrays — preencher com [].
  verificacoesEficacia: VerificacaoEficacia[];
  perigos: Perigo[];
  arts: Art[];
  pacs: Pac[];
  insumos: Insumo[];
  produtos: Produto[];
  produtoInsumos: ProdutoInsumo[];
  // Onda §60 (migração 028): catálogo de produtos padrão — referência
  // estática (o mesmo array gerado que a migração carrega).
  produtosPadrao: ProdutoPadrao[];
  rotulos: Rotulo[];
  precos: Preco[];
  monitor: MonitorNorma[];
  verificacoes: Verificacao[];
  portfolio: PortfolioItem[];
  // Onda §75 (migração 036): operação do dia a dia do cliente.
  operacao: OperacaoRegistro[];
  // Onda §76 (migração 038): auditorias.
  auditorias: Auditoria[];
  storageIndex: Record<string, number>; // assetId -> bytes
}

// Onda 2B — ajuste de campos de ART/PAC (migração 008): estados demo
// salvos antes do ajuste não têm os campos novos — preencher com os
// padrões (tipo 'estabelecimento', prazo de arquivamento 12 meses, resto
// null) em vez de quebrar a leitura.
function normalizeStoredArt(raw: Partial<Art> & { id: string }): Art {
  return {
    id: raw.id,
    estabId: raw.estabId ?? null,
    tomadorNome: raw.tomadorNome ?? null,
    tomadorCpfCnpj: raw.tomadorCpfCnpj ?? null,
    numero: raw.numero ?? null,
    tipoArt: raw.tipoArt ?? 'estabelecimento',
    subtipo: raw.subtipo ?? null,
    artTitularNumero: raw.artTitularNumero ?? null,
    ramoAtividade: raw.ramoAtividade ?? null,
    atividade: raw.atividade ?? '',
    dataInicio: raw.dataInicio ?? null,
    dataEmissao: raw.dataEmissao ?? null,
    dataValidade: raw.dataValidade ?? null,
    dataHomologacao: raw.dataHomologacao ?? null,
    localAtuacao: raw.localAtuacao ?? null,
    cargaHoraria: raw.cargaHoraria ?? null,
    remuneracao: raw.remuneracao ?? null,
    taxaValor: raw.taxaValor ?? null,
    taxaStatus: raw.taxaStatus ?? null,
    taxaPagamentoEm: raw.taxaPagamentoEm ?? null,
    status: raw.status ?? 'rascunho',
    motivoBaixa: raw.motivoBaixa ?? null,
    dataBaixa: raw.dataBaixa ?? null,
    renovacaoDeId: raw.renovacaoDeId ?? null,
    anexoId: raw.anexoId ?? null,
    obs: raw.obs ?? null,
    criadoEm: raw.criadoEm ?? new Date().toISOString(),
    atualizadoEm: raw.atualizadoEm ?? new Date().toISOString(),
  };
}

// Classificação de conteúdo do checklist (migração 011): estados demo
// salvos antes da migração não têm os campos de auditoria do "tem" —
// preencher com null em vez de quebrar a leitura.
function normalizeStoredChecklistItem(
  raw: Partial<ChecklistItem> & { id: string }
): ChecklistItem {
  return {
    id: raw.id,
    estabId: raw.estabId ?? '',
    key: raw.key ?? '',
    status: raw.status ?? 'falta',
    anexoId: raw.anexoId ?? null,
    validade: raw.validade ?? null,
    origemTem: raw.origemTem ?? null,
    temEm: raw.temEm ?? null,
    temArquivoId: raw.temArquivoId ?? null,
    criadoEm: raw.criadoEm ?? new Date().toISOString(),
    atualizadoEm: raw.atualizadoEm ?? new Date().toISOString(),
  };
}

function normalizeStoredPac(raw: Partial<Pac> & { id: string }): Pac {
  return {
    id: raw.id,
    estabId: raw.estabId ?? '',
    numero: raw.numero ?? '',
    titulo: raw.titulo ?? '',
    descricao: raw.descricao ?? null,
    versao: raw.versao ?? null,
    status: raw.status ?? 'vigente',
    dataRevisao: raw.dataRevisao ?? null,
    dataElaboracao: raw.dataElaboracao ?? null,
    frequenciaMonitoramento: raw.frequenciaMonitoramento ?? null,
    frequenciaVerificacao: raw.frequenciaVerificacao ?? null,
    responsavelMonitoramento: raw.responsavelMonitoramento ?? null,
    campoAplicacao: raw.campoAplicacao ?? null,
    prazoArquivamentoMeses: raw.prazoArquivamentoMeses ?? 12,
    anexoId: raw.anexoId ?? null,
    criadoEm: raw.criadoEm ?? new Date().toISOString(),
    atualizadoEm: raw.atualizadoEm ?? new Date().toISOString(),
  };
}

export class DemoRepository implements AppRepository {
  readonly mode = 'demo' as const;
  private localBlobUrls = new Map<string, string>();

  private readState(): DemoPersistedState {
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DemoPersistedState>;
        if (Array.isArray(parsed.estab) && Array.isArray(parsed.anexos)) {
          // Migração suave: estados salvos antes do módulo SIM não têm
          // exigencias/respostas — preencher com o seed e persistir.
          // Estados salvos antes da Onda 1 não têm visitas nem
          // referenciasTemperatura — preencher com os padrões e persistir.
          // Estados salvos antes do Bloco 2A não têm financeiro, agenda,
          // rotinas, tempo nem contadorRecibos — preencher com o seed.
          // Estados salvos antes do Bloco 2B não têm modelos, docs,
          // versoes nem casos — preencher com o seed.
          // Estados salvos antes das ARTs/PACs (fim do Bloco 2B) não têm
          // arts nem pacs — preencher com o seed.
          // Estados salvos antes do Bloco 2C não têm precos, monitor,
          // verificacoes nem portfolio — preencher com o seed.
          // Estados salvos antes da Onda 3A não têm insumos, produtos
          // nem produtoInsumos — preencher com o seed.
          const fallbackSeed =
            !Array.isArray(parsed.exigencias) ||
            !Array.isArray(parsed.respostas) ||
            !Array.isArray(parsed.visitas) ||
            !Array.isArray(parsed.referenciasTemperatura) ||
            !Array.isArray(parsed.financeiro) ||
            !Array.isArray(parsed.agenda) ||
            !Array.isArray(parsed.rotinas) ||
            !Array.isArray(parsed.tempo) ||
            typeof parsed.contadorRecibos !== 'number' ||
            !Array.isArray(parsed.modelos) ||
            !Array.isArray(parsed.docs) ||
            !Array.isArray(parsed.versoes) ||
            !Array.isArray(parsed.casos) ||
            !Array.isArray(parsed.arts) ||
            !Array.isArray(parsed.pacs) ||
            !Array.isArray(parsed.insumos) ||
            !Array.isArray(parsed.produtos) ||
            !Array.isArray(parsed.produtoInsumos) ||
            !Array.isArray(parsed.rotulos) ||
            !Array.isArray(parsed.precos) ||
            !Array.isArray(parsed.monitor) ||
            !Array.isArray(parsed.verificacoes) ||
            !Array.isArray(parsed.portfolio) ||
            !Array.isArray(parsed.revisoes) ||
            !Array.isArray(parsed.treinamentos) ||
            !Array.isArray(parsed.treinamentoProgresso) ||
            !Array.isArray(parsed.checklistSetor)
              ? createDemoSeedData()
              : null;
          // Onda §63: estado antigo sem recebidos/acoes ganha [] e é
          // persistido na migração suave (sem seed fictício na fila).
          const needsMigration =
            fallbackSeed !== null ||
            !Array.isArray(parsed.recebidos) ||
            !Array.isArray(parsed.acoes) ||
            // Onda §64: estado sem a biblioteca semeada persiste a
            // mescla (seed por id) na migração suave.
            !Array.isArray(parsed.perigos) ||
            DEMO_PERIGOS.some(
              (seedPerigo) =>
                !(parsed.perigos as Perigo[]).some((p) => p?.id === seedPerigo.id)
            ) ||
            // Onda §65: idem para normas novas do monitor (posturas FW).
            (Array.isArray(parsed.monitor) &&
              createDemoSeedData().monitor.some(
                (seedNorma) =>
                  !(parsed.monitor as MonitorNorma[]).some(
                    (m) => m?.norma === seedNorma.norma
                  )
              ));
          const state: DemoPersistedState = {
            estab: parsed.estab,
            anexos: parsed.anexos,
            checklist: Array.isArray(parsed.checklist)
              ? parsed.checklist.map((c) =>
                  normalizeStoredChecklistItem(c as Partial<ChecklistItem> & { id: string })
                )
              : [],
            revisoes: Array.isArray(parsed.revisoes)
              ? parsed.revisoes
              : (fallbackSeed?.revisoes ?? []),
            // Onda 3D: estados salvos antes da migração 014 não têm
            // treinamentos nem progresso — preencher com o seed
            // (conteúdo piloto + 1 progresso de exemplo).
            treinamentos: Array.isArray(parsed.treinamentos)
              ? parsed.treinamentos
              : (fallbackSeed?.treinamentos ?? []),
            treinamentoProgresso: Array.isArray(parsed.treinamentoProgresso)
              ? parsed.treinamentoProgresso
              : (fallbackSeed?.treinamentoProgresso ?? []),
            checklistSetor: Array.isArray(parsed.checklistSetor)
              ? parsed.checklistSetor
              : (fallbackSeed?.checklistSetor ?? []),
            recebidos: Array.isArray(parsed.recebidos) ? parsed.recebidos : [],
            // Onda §75: estado antigo sem operação ganha o seed demo.
            operacao: Array.isArray(parsed.operacao)
              ? parsed.operacao
              : createDemoSeedData().operacao,
            // Onda §76: estado antigo sem auditorias ganha o seed demo.
            auditorias: Array.isArray(parsed.auditorias)
              ? parsed.auditorias
              : createDemoSeedData().auditorias,
            acoes: Array.isArray(parsed.acoes) ? parsed.acoes : [],
            visitas: Array.isArray(parsed.visitas)
              ? parsed.visitas.map((v) => ({
                  ...v,
                  ncs: Array.isArray(v.ncs)
                    ? v.ncs.map((nc) => normalizarNc(nc))
                    : [],
                }))
              : [],
            referenciasTemperatura:
              Array.isArray(parsed.referenciasTemperatura) &&
              parsed.referenciasTemperatura.length > 0
                ? parsed.referenciasTemperatura
                : TEMP_REFERENCIAS_PADRAO.map((r) => ({ ...r })),
            exigencias: Array.isArray(parsed.exigencias)
              ? parsed.exigencias
              : (fallbackSeed?.exigencias ?? []),
            respostas: Array.isArray(parsed.respostas)
              ? parsed.respostas
              : (fallbackSeed?.respostas ?? []),
            financeiro: Array.isArray(parsed.financeiro)
              ? parsed.financeiro
              : (fallbackSeed?.financeiro ?? []),
            agenda: Array.isArray(parsed.agenda)
              ? parsed.agenda
              : (fallbackSeed?.agenda ?? []),
            rotinas: Array.isArray(parsed.rotinas)
              ? parsed.rotinas
              : (fallbackSeed?.rotinas ?? []),
            tempo: Array.isArray(parsed.tempo)
              ? parsed.tempo
              : (fallbackSeed?.tempo ?? []),
            contadorRecibos:
              typeof parsed.contadorRecibos === 'number'
                ? parsed.contadorRecibos
                : (fallbackSeed?.contadorRecibos ?? 0),
            modelos: Array.isArray(parsed.modelos)
              ? parsed.modelos
              : (fallbackSeed?.modelos ?? []),
            docs: Array.isArray(parsed.docs) ? parsed.docs : (fallbackSeed?.docs ?? []),
            versoes: Array.isArray(parsed.versoes)
              ? parsed.versoes
              : (fallbackSeed?.versoes ?? []),
            casos: Array.isArray(parsed.casos)
              ? parsed.casos.map((c) =>
                  normalizarCaso(c as Caso)
                )
              : (fallbackSeed?.casos ?? []),
            verificacoesEficacia: Array.isArray(parsed.verificacoesEficacia)
              ? parsed.verificacoesEficacia
              : [],
            // Onda §64: biblioteca semeada entra por id, sem apagar
            // criações/edições salvas (estado antigo tinha []).
            perigos: mesclarPerigosDemo(parsed.perigos),
            arts: Array.isArray(parsed.arts)
              ? parsed.arts.map((a) =>
                  normalizeStoredArt(a as Partial<Art> & { id: string })
                )
              : (fallbackSeed?.arts ?? []),
            pacs: Array.isArray(parsed.pacs)
              ? parsed.pacs.map((p) =>
                  normalizeStoredPac(p as Partial<Pac> & { id: string })
                )
              : (fallbackSeed?.pacs ?? []),
            insumos: Array.isArray(parsed.insumos)
              ? parsed.insumos
              : (fallbackSeed?.insumos ?? []),
            produtos: Array.isArray(parsed.produtos)
              ? parsed.produtos
              : (fallbackSeed?.produtos ?? []),
            // Onda §60: estados salvos antes da onda não têm o
            // catálogo — preencher com o array gerado (referência
            // estática, nunca editada via UI).
            produtosPadrao: Array.isArray(parsed.produtosPadrao)
              ? parsed.produtosPadrao
              : DEMO_PRODUTOS_PADRAO,
            produtoInsumos: Array.isArray(parsed.produtoInsumos)
              ? parsed.produtoInsumos
              : (fallbackSeed?.produtoInsumos ?? []),
            // Onda 3C: seed vazio de rótulos — a tela calcula sob
            // demanda; NUNCA semear rótulo pronto.
            rotulos: Array.isArray(parsed.rotulos)
              ? parsed.rotulos
              : (fallbackSeed?.rotulos ?? []),
            precos: Array.isArray(parsed.precos)
              ? parsed.precos
              : (fallbackSeed?.precos ?? []),
            monitor: Array.isArray(parsed.monitor)
              ? mesclarMonitorDemo(parsed.monitor)
              : (fallbackSeed?.monitor ?? []),
            verificacoes: Array.isArray(parsed.verificacoes)
              ? parsed.verificacoes
              : (fallbackSeed?.verificacoes ?? []),
            portfolio: Array.isArray(parsed.portfolio)
              ? parsed.portfolio
              : (fallbackSeed?.portfolio ?? []),
            storageIndex: parsed.storageIndex ?? {},
          };
          if (needsMigration) this.writeState(state);
          return state;
        }
      }
    } catch {
      // Fallback to fresh seed
    }

    const seed = createDemoSeedData();
    const storageIndex: Record<string, number> = {};
    for (const a of seed.anexos) {
      storageIndex[a.assetId] = a.tamanho;
    }
    const state: DemoPersistedState = {
      ...seed,
      verificacoesEficacia: [],
      referenciasTemperatura: TEMP_REFERENCIAS_PADRAO.map((r) => ({ ...r })),
      storageIndex,
    };
    this.writeState(state);
    return state;
  }

  private writeState(state: DemoPersistedState): void {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted environments
    }
  }

  async resetDemoData(): Promise<
    LoadAllResult & {
      exigencias: Exigencia[];
      respostas: Resposta[];
      modelos: Modelo[];
      docs: Doc[];
      versoes: Versao[];
      casos: Caso[];
      arts: Art[];
      pacs: Pac[];
      insumos: Insumo[];
      produtos: Produto[];
      produtoInsumos: ProdutoInsumo[];
      precos: Preco[];
      monitor: MonitorNorma[];
      verificacoes: Verificacao[];
      portfolio: PortfolioItem[];
      treinamentos: Treinamento[];
      treinamentoProgresso: TreinamentoProgresso[];
    }
  > {
    this.localBlobUrls.forEach((url) => {
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    });
    this.localBlobUrls.clear();
    const seed = createDemoSeedData();
    const storageIndex: Record<string, number> = {};
    for (const a of seed.anexos) {
      storageIndex[a.assetId] = a.tamanho;
    }
    const referenciasTemperatura = TEMP_REFERENCIAS_PADRAO.map((r) => ({ ...r }));
    const state: DemoPersistedState = {
      ...seed,
      verificacoesEficacia: [],
      referenciasTemperatura,
      storageIndex,
    };
    this.writeState(state);
    return { ...seed, referenciasTemperatura };
  }

  async loadAll(): Promise<LoadAllResult> {
    const state = this.readState();
    return {
      estab: [...state.estab].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
      anexos: [...state.anexos].sort((a, b) => b.enviadoEm.localeCompare(a.enviadoEm)),
      checklist: [...state.checklist],
      visitas: [...state.visitas].sort((a, b) => b.data.localeCompare(a.data)),
      referenciasTemperatura: [...state.referenciasTemperatura].sort((a, b) =>
        a.local.localeCompare(b.local, 'pt-BR')
      ),
      // Classificação de conteúdo do checklist (migração 011): do
      // estado local — revisões mais recentes primeiro; extras por
      // ramo ordenados por segmento e chave.
      revisoes: [...state.revisoes].sort((a, b) =>
        b.criadoEm.localeCompare(a.criadoEm)
      ),
      checklistSetor: [...state.checklistSetor].sort(
        (a, b) =>
          a.segmento.localeCompare(b.segmento, 'pt-BR') ||
          a.checklistKey.localeCompare(b.checklistKey, 'pt-BR')
      ),
      // Onda §63: fila do "Anexe" + log sombra, mais recentes primeiro.
      recebidos: [...state.recebidos].sort((a, b) =>
        b.criadoEm.localeCompare(a.criadoEm)
      ),
      acoes: [...state.acoes].sort((a, b) =>
        b.criadoEm.localeCompare(a.criadoEm)
      ),
    };
  }

  async createEstab(input: EstabInput, existing: Estab[]): Promise<Estab> {
    assertValidEstabInput(input, existing);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Estab = {
      id: generateId('estab'),
      nome: input.nome.trim(),
      razao: input.razao?.trim() || null,
      cnpj: input.cnpj?.trim() ? formatCnpj(input.cnpj) : null,
      segmento: input.segmento?.trim() || null,
      cidade: input.cidade?.trim() || null,
      endereco: input.endereco?.trim() || null,
      responsavel: input.responsavel?.trim() || null,
      contato: input.contato?.trim() || null,
      situacao: input.situacao,
      arquivado: false,
      arquivadoEm: null,
      obs: input.obs?.trim() || null,
      ...camposCadastroEstab(input),
      criadoEm: now,
      atualizadoEm: now,
    };

    state.estab = [...state.estab, record];
    this.writeState(state);
    return record;
  }

  async updateEstab(id: string, input: EstabInput, existing: Estab[]): Promise<Estab> {
    assertValidEstabInput(input, existing, id);
    const state = this.readState();
    const idx = state.estab.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('Cliente não encontrado.');

    const updated: Estab = {
      ...state.estab[idx],
      nome: input.nome.trim(),
      razao: input.razao?.trim() || null,
      cnpj: input.cnpj?.trim() ? formatCnpj(input.cnpj) : null,
      segmento: input.segmento?.trim() || null,
      cidade: input.cidade?.trim() || null,
      endereco: input.endereco?.trim() || null,
      responsavel: input.responsavel?.trim() || null,
      contato: input.contato?.trim() || null,
      situacao: input.situacao,
      obs: input.obs?.trim() || null,
      ...camposCadastroEstab(input),
      atualizadoEm: new Date().toISOString(),
    };

    state.estab[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async setEstabArquivado(estab: Estab, arquivado: boolean): Promise<Estab> {
    const state = this.readState();
    const idx = state.estab.findIndex((e) => e.id === estab.id);
    if (idx === -1) throw new Error('Cliente não encontrado.');

    const updated: Estab = {
      ...state.estab[idx],
      arquivado,
      arquivadoEm: arquivado ? new Date().toISOString() : null,
      atualizadoEm: new Date().toISOString(),
    };

    state.estab[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async uploadAnexo(params: UploadAnexoParams): Promise<Anexo> {
    const state = this.readState();
    const now = new Date().toISOString();
    const id = generateId('anexo');
    const cleanName = sanitizeFileName(params.file.name) || 'arquivo';
    const assetId = `${params.estabId}/${id}_${cleanName}`;

    const blobUrl = URL.createObjectURL(params.file);
    this.localBlobUrls.set(assetId, blobUrl);

    const record: Anexo = {
      id,
      estabId: params.estabId,
      visitaId: null,
      pasta: params.pasta,
      nome: params.nome.trim() || params.file.name,
      tipo: params.file.type || null,
      tamanho: params.file.size,
      assetId,
      url: null,
      validade: params.validade,
      obs: params.obs?.trim() || null,
      enviadoEm: now,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.anexos = [record, ...state.anexos];
    state.storageIndex[assetId] = params.file.size;
    this.writeState(state);
    return record;
  }

  async updateAnexoMeta(params: UpdateAnexoMetaParams): Promise<Anexo> {
    const state = this.readState();
    const idx = state.anexos.findIndex((a) => a.id === params.id);
    if (idx === -1) throw new Error('Anexo não encontrado.');

    const updated: Anexo = {
      ...state.anexos[idx],
      nome: params.nome.trim(),
      pasta: params.pasta,
      validade: params.validade,
      obs: params.obs?.trim() || null,
      atualizadoEm: new Date().toISOString(),
    };

    state.anexos[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async deleteAnexo(anexo: Anexo): Promise<void> {
    const state = this.readState();
    state.anexos = state.anexos.filter((a) => a.id !== anexo.id);
    // Achado 9: o item 'tem' sustentado por este anexo volta para
    // 'falta' (ver reverterChecklistItemAposExcluirAnexo).
    state.checklist = state.checklist.map((item) =>
      reverterChecklistItemAposExcluirAnexo(item, anexo.id)
    );
    delete state.storageIndex[anexo.assetId];
    const cachedUrl = this.localBlobUrls.get(anexo.assetId);
    if (cachedUrl && cachedUrl.startsWith('blob:')) {
      URL.revokeObjectURL(cachedUrl);
    }
    this.localBlobUrls.delete(anexo.assetId);
    this.writeState(state);
  }

  async getAnexoViewUrl(anexo: Anexo, estabNome?: string): Promise<string | null> {
    if (anexo.url && anexo.url.includes('/_blob/')) {
      return null;
    }

    const existing = this.localBlobUrls.get(anexo.assetId);
    if (existing) return existing;

    const state = this.readState();
    if (!(anexo.assetId in state.storageIndex)) {
      return null;
    }

    const isPdf =
      anexo.tipo === 'application/pdf' || anexo.nome.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      const validadeText = anexo.validade
        ? anexo.validade.split('-').reverse().join('/')
        : 'Sem data de validade';
      const url = buildSamplePdfBlobUrl(
        anexo.nome,
        `${estabNome ?? 'Estabelecimento'} - Pasta: ${anexo.pasta}`,
        validadeText
      );
      this.localBlobUrls.set(anexo.assetId, url);
      return url;
    }

    const imgUrl = buildSampleImageDataUrl(
      anexo.nome,
      `${estabNome ?? 'Estabelecimento'} · ${anexo.pasta}`
    );
    this.localBlobUrls.set(anexo.assetId, imgUrl);
    return imgUrl;
  }

  async saveChecklistItem(params: SaveChecklistItemParams): Promise<ChecklistItem> {
    const state = this.readState();
    const now = new Date().toISOString();
    const id = `${params.estabId}__${params.key}`;
    const idx = state.checklist.findIndex(
      (c) => c.id === id || (c.estabId === params.estabId && c.key === params.key)
    );
    const existing = idx >= 0 ? state.checklist[idx] : null;
    // Auditoria do "tem" (migração 011 — CONTRATO §3 regra 1): mesma
    // regra do SupabaseRepository (ver resolveOrigemTemAoSalvar).
    const audit = resolveOrigemTemAoSalvar(params, existing, now);

    const record: ChecklistItem = {
      id: idx >= 0 ? state.checklist[idx].id : id,
      estabId: params.estabId,
      key: params.key,
      status: params.status,
      anexoId: params.anexoId,
      validade: params.validade,
      origemTem: audit.origemTem,
      temEm: audit.temEm,
      temArquivoId: audit.temArquivoId,
      criadoEm: idx >= 0 ? state.checklist[idx].criadoEm : now,
      atualizadoEm: now,
    };

    if (idx >= 0) {
      state.checklist[idx] = record;
    } else {
      state.checklist = [...state.checklist, record];
    }

    this.writeState(state);
    return record;
  }

  // ==========================================================================
  // CLASSIFICAÇÃO DE CONTEÚDO DO CHECKLIST (migração 011) — dados em memória
  // Mesmas regras do SupabaseRepository (CONTRATO §3 regra 1); a fila de
  // "a revisar" vive em `state.revisoes` e os extras por ramo em
  // `state.checklistSetor` (seed vazio — nenhum extra conferido ainda).
  // ==========================================================================

  async loadRevisoes(estabId?: string): Promise<RevisaoClassificacao[]> {
    const state = this.readState();
    const list = estabId
      ? state.revisoes.filter((r) => r.estabId === estabId)
      : [...state.revisoes];
    return list.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  async createRevisao(input: {
    estabId: string;
    anexoId: string | null;
    classificacaoSugerida: string | null;
    confianca: number | null;
    trechoLido: string | null;
    motivo: string;
    fonteLeitura: FonteLeitura;
  }): Promise<RevisaoClassificacao> {
    const state = this.readState();
    const now = new Date().toISOString();

    const record: RevisaoClassificacao = {
      id: generateId('revisao'),
      estabId: input.estabId,
      anexoId: input.anexoId,
      classificacaoSugerida: input.classificacaoSugerida,
      confianca: input.confianca,
      trechoLido: input.trechoLido,
      motivo: input.motivo,
      fonteLeitura: input.fonteLeitura,
      status: 'pendente',
      decididoPor: null,
      decididoEm: null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.revisoes = [record, ...state.revisoes];
    this.writeState(state);
    return record;
  }

  async decidirRevisao(
    id: string,
    aceitar: boolean,
    decididoPor: string,
    itemKey?: string
  ): Promise<RevisaoClassificacao> {
    const state = this.readState();
    const now = new Date().toISOString();
    const idx = state.revisoes.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new Error('Revisão de classificação não encontrada.');
    }

    const revisao = state.revisoes[idx];
    // Portão (reconciliação): a RT pode aceitar escolhendo o item na hora
    // — o item escolhido vale quando não há sugestão gravada e é gravado
    // na revisão para a auditoria ficar verdadeira.
    const chave = itemKey ?? revisao.classificacaoSugerida;
    if (aceitar && !chave) {
      throw new Error('Escolha o item do checklist antes de aceitar.');
    }

    const decidida: RevisaoClassificacao = {
      ...revisao,
      ...(itemKey ? { classificacaoSugerida: itemKey } : {}),
      status: aceitar ? 'aceito' : 'rejeitado',
      decididoPor,
      decididoEm: now,
      atualizadoEm: now,
    };
    state.revisoes[idx] = decidida;
    // Persistir a decisão ANTES de marcar o checklist: o
    // saveChecklistItem abaixo relê o estado do storage — sem este
    // write, a decisão se perderia no ramo de aceite.
    this.writeState(state);

    if (aceitar) {
      // A checagem abaixo repete a guarda de cima para estreitar
      // `chave` aqui.
      if (!chave) {
        throw new Error('Escolha o item do checklist antes de aceitar.');
      }
      const existingItem =
        state.checklist.find(
          (c) => c.estabId === revisao.estabId && c.key === chave
        ) ?? null;
      await this.saveChecklistItem({
        estabId: revisao.estabId,
        key: chave,
        status: 'tem',
        anexoId: revisao.anexoId ?? existingItem?.anexoId ?? null,
        validade: existingItem?.validade ?? null,
        origemTem: 'confirmado_rt',
        temEm: now,
        temArquivoId: revisao.anexoId,
      });
    }

    return decidida;
  }

  async loadChecklistSetor(): Promise<ChecklistSetor[]> {
    const state = this.readState();
    return [...state.checklistSetor].sort(
      (a, b) =>
        a.segmento.localeCompare(b.segmento, 'pt-BR') ||
        a.checklistKey.localeCompare(b.checklistKey, 'pt-BR')
    );
  }

  async updateChecklistSetor(
    id: string,
    status: 'confirmado'
  ): Promise<ChecklistSetor> {
    const state = this.readState();
    const now = new Date().toISOString();
    const idx = state.checklistSetor.findIndex((e) => e.id === id);
    if (idx === -1) {
      throw new Error('Extra por ramo não encontrado.');
    }
    const confirmado: ChecklistSetor = {
      ...state.checklistSetor[idx],
      status,
      atualizadoEm: now,
    };
    state.checklistSetor[idx] = confirmado;
    this.writeState(state);
    return confirmado;
  }

  // Base ampliada — Implementação B (§58): criar um extra por ramo no
  // app. Mesmas regras do SupabaseRepository: nasce 'a_conferir',
  // segmento e chave obrigatórios, duplicata de (segmento,
  // checklistKey) lança erro.
  async createChecklistSetor(
    input: ChecklistSetorInput
  ): Promise<ChecklistSetor> {
    const segmento = input.segmento.trim();
    const checklistKey = input.checklistKey.trim();
    const normaSlug = input.normaSlug?.trim() || null;
    if (!segmento) {
      throw new Error('Informe o ramo (segmento) do extra por ramo.');
    }
    if (!checklistKey) {
      throw new Error('Informe a chave do item extra (ex.: plano_appcc).');
    }
    const state = this.readState();
    const duplicado = state.checklistSetor.some(
      (e) => e.segmento === segmento && e.checklistKey === checklistKey
    );
    if (duplicado) {
      throw new Error(
        `Já existe um extra por ramo "${checklistKey}" para "${segmento}".`
      );
    }
    const now = new Date().toISOString();
    const criado: ChecklistSetor = {
      id: generateId('extra'),
      segmento,
      checklistKey,
      normaSlug,
      status: 'a_conferir',
      criadoEm: now,
      atualizadoEm: now,
    };
    state.checklistSetor.push(criado);
    this.writeState(state);
    return criado;
  }

  // ==========================================================================
  // ONDA §63 — ASSISTENTE v1 + "ANEXE" UNIVERSAL (migração 029) — memória
  // Mesmas regras do SupabaseRepository: o arquivo demo vive em
  // localBlobUrls + storageIndex (mesmo padrão de uploadAnexo/
  // getAnexoViewUrl); o registro e o log sombra vivem no estado local.
  // ==========================================================================

  async loadAssistente(): Promise<{
    recebidos: AssistenteRecebido[];
    acoes: AssistenteAcao[];
  }> {
    const state = this.readState();
    return {
      recebidos: [...state.recebidos].sort((a, b) =>
        b.criadoEm.localeCompare(a.criadoEm)
      ),
      acoes: [...state.acoes].sort((a, b) =>
        b.criadoEm.localeCompare(a.criadoEm)
      ),
    };
  }

  async receberArquivo(params: {
    file: File;
    nome: string;
  }): Promise<AssistenteRecebido> {
    const state = this.readState();
    const now = new Date().toISOString();
    const id = generateId('recebido');
    const cleanName = sanitizeFileName(params.file.name) || 'arquivo';
    const assetId = `recebidos/${id}_${cleanName}`;

    const blobUrl = URL.createObjectURL(params.file);
    this.localBlobUrls.set(assetId, blobUrl);

    const record: AssistenteRecebido = {
      id,
      estabId: null,
      nome: params.nome.trim() || params.file.name,
      tipo: params.file.type || null,
      tamanho: params.file.size,
      assetId,
      status: 'recebido',
      classificacaoSugerida: null,
      confianca: null,
      motivo: null,
      validadeSugerida: null,
      pastaSugerida: null,
      ehAso: false,
      anexoId: null,
      criadoEm: now,
      atualizadoEm: now,
    };
    state.recebidos = [record, ...state.recebidos];
    state.storageIndex[assetId] = params.file.size;
    this.writeState(state);
    return record;
  }

  async atualizarRecebido(
    id: string,
    patch: AssistenteRecebidoPatch
  ): Promise<AssistenteRecebido> {
    const state = this.readState();
    const idx = state.recebidos.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Arquivo recebido não encontrado.');
    const updated: AssistenteRecebido = {
      ...state.recebidos[idx],
      ...patch,
      atualizadoEm: new Date().toISOString(),
    };
    state.recebidos[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async arquivarRecebido(
    recebido: AssistenteRecebido,
    ajustes: { estabId: string; pasta: string; validade: string | null }
  ): Promise<{ recebido: AssistenteRecebido; anexo: Anexo }> {
    if (!ajustes.estabId.trim()) {
      throw new Error('Escolha o cliente antes de arquivar.');
    }
    if (!recebido.assetId.trim()) {
      throw new Error(
        'O arquivo deste recebido já foi removido — não dá para arquivar.'
      );
    }
    const state = this.readState();
    const idx = state.recebidos.findIndex((r) => r.id === recebido.id);
    if (idx === -1) throw new Error('Arquivo recebido não encontrado.');
    const atual = state.recebidos[idx];
    const now = new Date().toISOString();
    const anexoId = generateId('anexo');
    const cleanName = sanitizeFileName(atual.nome) || 'arquivo';
    const origem = atual.assetId;
    const destino = `${ajustes.estabId}/${anexoId}_${cleanName}`;

    // Mover o "asset" demo: blob URL + storageIndex trocam de chave.
    const blobUrl = this.localBlobUrls.get(origem);
    if (blobUrl) {
      this.localBlobUrls.delete(origem);
      this.localBlobUrls.set(destino, blobUrl);
    }
    if (origem in state.storageIndex) {
      state.storageIndex[destino] = state.storageIndex[origem];
      delete state.storageIndex[origem];
    }

    const anexo: Anexo = {
      id: anexoId,
      estabId: ajustes.estabId,
      visitaId: null,
      pasta: ajustes.pasta,
      nome: atual.nome,
      tipo: atual.tipo,
      tamanho: atual.tamanho,
      assetId: destino,
      url: null,
      validade: ajustes.validade,
      obs: null,
      enviadoEm: now,
      criadoEm: now,
      atualizadoEm: now,
    };
    const atualizado: AssistenteRecebido = {
      ...atual,
      estabId: ajustes.estabId,
      status: 'arquivado',
      anexoId: anexo.id,
      assetId: destino,
      atualizadoEm: now,
    };
    state.anexos = [anexo, ...state.anexos];
    state.recebidos[idx] = atualizado;
    this.writeState(state);
    return { recebido: atualizado, anexo };
  }

  async descartarRecebido(id: string): Promise<AssistenteRecebido> {
    return this.atualizarRecebido(id, { status: 'descartado' });
  }

  async expurgarRecebido(id: string): Promise<void> {
    const state = this.readState();
    const recebido = state.recebidos.find((r) => r.id === id);
    if (!recebido) throw new Error('Arquivo recebido não encontrado.');
    if (recebido.assetId.trim()) {
      delete state.storageIndex[recebido.assetId];
      const cachedUrl = this.localBlobUrls.get(recebido.assetId);
      if (cachedUrl && cachedUrl.startsWith('blob:')) {
        URL.revokeObjectURL(cachedUrl);
      }
      this.localBlobUrls.delete(recebido.assetId);
    }
    state.recebidos = state.recebidos.filter((r) => r.id !== id);
    // Log sombra permanece, sem o vínculo (espelha o ON DELETE SET
    // NULL da migração 029).
    state.acoes = state.acoes.map((a) =>
      a.recebidoId === id ? { ...a, recebidoId: null } : a
    );
    this.writeState(state);
  }

  async limparDescartados(ids: string[]): Promise<AssistenteRecebido[]> {
    const state = this.readState();
    const now = new Date().toISOString();
    const atualizados: AssistenteRecebido[] = [];
    state.recebidos = state.recebidos.map((r) => {
      if (!ids.includes(r.id) || r.status !== 'descartado' || !r.assetId.trim()) {
        return r;
      }
      delete state.storageIndex[r.assetId];
      const cachedUrl = this.localBlobUrls.get(r.assetId);
      if (cachedUrl && cachedUrl.startsWith('blob:')) {
        URL.revokeObjectURL(cachedUrl);
      }
      this.localBlobUrls.delete(r.assetId);
      const limpo: AssistenteRecebido = { ...r, assetId: '', atualizadoEm: now };
      atualizados.push(limpo);
      return limpo;
    });
    this.writeState(state);
    return atualizados;
  }

  async registrarAcaoSombra(
    acao: Omit<AssistenteAcao, 'id'>
  ): Promise<AssistenteAcao> {
    const record: AssistenteAcao = { ...acao, id: generateId('acao') };
    try {
      const state = this.readState();
      state.acoes = [record, ...state.acoes];
      this.writeState(state);
    } catch {
      // Mesmo contrato do Supabase: o log sombra nunca quebra o fluxo.
    }
    return record;
  }

  async getRecebidoViewUrl(
    recebido: AssistenteRecebido
  ): Promise<string | null> {
    if (!recebido.assetId.trim()) return null;
    const existing = this.localBlobUrls.get(recebido.assetId);
    if (existing) return existing;

    const state = this.readState();
    if (!(recebido.assetId in state.storageIndex)) {
      return null;
    }
    // Mesmo padrão de getAnexoViewUrl: arquivo de demonstração gerado
    // localmente (o blob original não sobrevive ao reload).
    const isPdf =
      recebido.tipo === 'application/pdf' ||
      recebido.nome.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      const url = buildSamplePdfBlobUrl(
        recebido.nome,
        'Arquivo recebido pelo Anexe — aguardando revisão',
        recebido.validadeSugerida
          ? recebido.validadeSugerida.split('-').reverse().join('/')
          : 'Sem data de validade'
      );
      this.localBlobUrls.set(recebido.assetId, url);
      return url;
    }
    const imgUrl = buildSampleImageDataUrl(
      recebido.nome,
      'Arquivo recebido pelo Anexe — aguardando revisão'
    );
    this.localBlobUrls.set(recebido.assetId, imgUrl);
    return imgUrl;
  }

  // ==========================================================================
  // ONDA 3D — TREINAMENTOS (migração 014) — dados em memória
  // Mesmas regras do SupabaseRepository (PLANO-ONDA3 §3.4; DECISOES-ONDA2
  // §29 Q10). Os módulos vivem em `state.treinamentos` (seed =
  // TREINAMENTOS_PILOTO) e o progresso em `state.treinamentoProgresso`
  // (seed = 1 lição de exemplo). Sem DELETE, sem certificado na v1.
  // ==========================================================================

  async loadTreinamentos(): Promise<Treinamento[]> {
    const state = this.readState();
    return [...state.treinamentos].sort(
      (a, b) => a.ordem - b.ordem || a.titulo.localeCompare(b.titulo, 'pt-BR')
    );
  }

  async loadProgresso(estabId?: string | null): Promise<TreinamentoProgresso[]> {
    const state = this.readState();
    const list = estabId
      ? state.treinamentoProgresso.filter(
          (p) => p.estabId === estabId || p.estabId === null
        )
      : [...state.treinamentoProgresso];
    return list.sort((a, b) => b.concluidoEm.localeCompare(a.concluidoEm));
  }

  async concluirLicao(input: {
    treinamentoId: string;
    licaoId: string;
    estabId?: string | null;
    por: string;
  }): Promise<TreinamentoProgresso> {
    const treinamentoId = input.treinamentoId?.trim();
    const licaoId = input.licaoId?.trim();
    const por = input.por?.trim();
    if (!treinamentoId || !licaoId) {
      throw new Error('Treinamento e lição são obrigatórios para registrar a conclusão.');
    }
    if (!por) {
      throw new Error('Informe quem concluiu a lição.');
    }
    const estabId = input.estabId?.trim() ? input.estabId.trim() : null;

    const state = this.readState();

    // Idempotência: mesma lição + mesmo treinamento + mesmo estabId
    // + mesmo `por` não duplica — retorna o registro existente.
    const existing = state.treinamentoProgresso.find(
      (p) =>
        p.treinamentoId === treinamentoId &&
        p.licaoId === licaoId &&
        p.estabId === estabId &&
        p.por === por
    );
    if (existing) return existing;

    const record: TreinamentoProgresso = {
      id: generateId('progresso'),
      treinamentoId,
      licaoId,
      estabId,
      concluidoEm: new Date().toISOString(),
      por,
    };

    state.treinamentoProgresso = [record, ...state.treinamentoProgresso];
    this.writeState(state);
    return record;
  }

  async createVisita(input: VisitaInput): Promise<Visita> {
    assertValidVisitaInput(input);
    const state = this.readState();
    const now = new Date().toISOString();
    const metrics = calculateVisitaMetrics(input.itens, input.ncs);

    const record: Visita = {
      id: generateId('visita'),
      estabId: input.estabId,
      data: input.data,
      tipo: input.tipo.trim(),
      status: input.status,
      itens: input.itens,
      nc: metrics.nc,
      ncs: input.ncs,
      temps: input.temps,
      setores: input.setores,
      obs: input.obs?.trim() || null,
      pct: metrics.pct,
      assinatura: normalizarAssinaturaVisita(input.assinatura),
      criadoEm: now,
      atualizadoEm: now,
    };

    state.visitas = [record, ...state.visitas];
    this.writeState(state);
    return record;
  }

  async updateVisita(id: string, input: VisitaInput): Promise<Visita> {
    assertValidVisitaInput(input);
    const state = this.readState();
    const idx = state.visitas.findIndex((v) => v.id === id);
    if (idx === -1) throw new Error('Visita técnica não encontrada.');

    const metrics = calculateVisitaMetrics(input.itens, input.ncs);
    const updated: Visita = {
      ...state.visitas[idx],
      estabId: input.estabId,
      data: input.data,
      tipo: input.tipo.trim(),
      status: input.status,
      itens: input.itens,
      nc: metrics.nc,
      ncs: input.ncs,
      temps: input.temps,
      setores: input.setores,
      obs: input.obs?.trim() || null,
      pct: metrics.pct,
      // undefined preserva o registro; null limpa (mesma regra do Supabase).
      assinatura:
        input.assinatura !== undefined
          ? normalizarAssinaturaVisita(input.assinatura)
          : (state.visitas[idx].assinatura ?? null),
      atualizadoEm: new Date().toISOString(),
    };

    state.visitas[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async deleteVisita(id: string): Promise<void> {
    const state = this.readState();
    state.visitas = state.visitas.filter((v) => v.id !== id);
    this.writeState(state);
  }

  async saveReferenciaTemperatura(
    ref: TempReferenciaLocal
  ): Promise<TempReferenciaLocal> {
    const state = this.readState();
    const row = mapReferenciaTemperaturaAppToRow(ref);
    const saved = mapReferenciaTemperaturaRowToApp(row);
    const idx = state.referenciasTemperatura.findIndex((r) => r.id === saved.id);
    if (idx >= 0) {
      state.referenciasTemperatura[idx] = saved;
    } else {
      state.referenciasTemperatura = [...state.referenciasTemperatura, saved];
    }
    this.writeState(state);
    return saved;
  }

  // ==========================================================================
  // BLOCO 2A — Financeiro/recibos, agenda, rotina, tempo (dados em memória)
  // Mesmas regras do SupabaseRepository (CONTRATO §3 regra 4); o contador
  // vive em `state.contadorRecibos` (seed = 1, pelo REC-2026-0001).
  // ==========================================================================

  async loadFinanceiro(): Promise<LoadFinanceiroResult> {
    const state = this.readState();
    const sortVencimento = (a: Financeiro, b: Financeiro): number => {
      if (!a.vencimento && !b.vencimento) return 0;
      if (!a.vencimento) return 1; // nulls por último
      if (!b.vencimento) return -1;
      return a.vencimento.localeCompare(b.vencimento);
    };
    return {
      financeiro: [...state.financeiro].sort(sortVencimento),
      agenda: [...state.agenda].sort((a, b) => a.dia.localeCompare(b.dia)),
      rotinas: [...state.rotinas].sort((a, b) =>
        a.titulo.localeCompare(b.titulo, 'pt-BR')
      ),
      tempo: [...state.tempo].sort((a, b) => b.data.localeCompare(a.data)),
      contadorRecibos: state.contadorRecibos,
      financeiroTableMissing: false,
    };
  }

  async createFinanceiro(input: FinanceiroInput): Promise<Financeiro> {
    assertValidFinanceiroInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Financeiro = {
      id: generateId('financeiro'),
      estabId: input.estabId,
      tipo: input.tipo,
      descricao: input.descricao.trim(),
      valor: input.valor,
      vencimento: input.vencimento,
      pago: false,
      pagoEm: null,
      numero: null,
      formaPagamento: input.formaPagamento?.trim() || null,
      cpfCnpjPagador: input.cpfCnpjPagador?.trim() || null,
      origemContratoId: input.origemContratoId ?? null,
      competencia: input.competencia ?? null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.financeiro = [...state.financeiro, record];
    this.writeState(state);
    return record;
  }

  async updateFinanceiro(id: string, input: FinanceiroInput): Promise<Financeiro> {
    assertValidFinanceiroInput(input);
    const state = this.readState();
    const idx = state.financeiro.findIndex((f) => f.id === id);
    if (idx === -1) throw new Error('Lançamento financeiro não encontrado.');

    // Preservar o estado de pagamento: a edição não paga nem destrói
    // recibo — pagar é só via marcarFinanceiroPago.
    const updated: Financeiro = {
      ...state.financeiro[idx],
      estabId: input.estabId,
      tipo: input.tipo,
      descricao: input.descricao.trim(),
      valor: input.valor,
      vencimento: input.vencimento,
      formaPagamento: input.formaPagamento?.trim() || null,
      cpfCnpjPagador: input.cpfCnpjPagador?.trim() || null,
      atualizadoEm: new Date().toISOString(),
    };

    state.financeiro[idx] = updated;
    this.writeState(state);
    return updated;
  }

  /**
   * Marca um lançamento como pago (CONTRATO §3 regra 4) — mesma lógica do
   * SupabaseRepository, em memória: já pago retorna como está (nunca gera
   * segundo número); `receber` gera REC-AAAA-NNNN e avança o contador
   * ANTES de gravar o número no lançamento (aqui as duas escritas vão
   * juntas num único writeState, então não há janela de inconsistência);
   * `pagar` só marca pago/pagoEm, sem número e sem tocar o contador.
   */
  async marcarFinanceiroPago(id: string, formaPagamento?: string): Promise<Financeiro> {
    const state = this.readState();
    const idx = state.financeiro.findIndex((f) => f.id === id);
    if (idx === -1) throw new Error('Lançamento financeiro não encontrado.');

    const current = state.financeiro[idx];
    if (current.pago) {
      return current;
    }

    const hoje = hojeISO();
    const ano = Number(hoje.slice(0, 4));
    // Forma de pagamento informada no ato (diálogo de confirmação):
    // última chance de preenchê-la — o lançamento pago não é editável.
    const formaPagamentoNormalizada =
      formaPagamento && formaPagamento.trim() ? formaPagamento.trim() : null;

    if (current.tipo === 'pagar') {
      const updated: Financeiro = {
        ...current,
        pago: true,
        pagoEm: hoje,
        ...(formaPagamentoNormalizada !== null
          ? { formaPagamento: formaPagamentoNormalizada }
          : {}),
        atualizadoEm: new Date().toISOString(),
      };
      state.financeiro[idx] = updated;
      this.writeState(state);
      return updated;
    }

    const maiorExistente = maiorNumeroReciboNoAno(
      state.financeiro.map((f) => f.numero),
      ano
    );
    const { numero, novoContador } = proximoNumeroRecibo(
      state.contadorRecibos,
      ano,
      maiorExistente
    );

    // Contador avançado antes de gravar o número no lançamento.
    state.contadorRecibos = novoContador;
    const updated: Financeiro = {
      ...current,
      pago: true,
      pagoEm: hoje,
      numero,
      ...(formaPagamentoNormalizada !== null
        ? { formaPagamento: formaPagamentoNormalizada }
        : {}),
      atualizadoEm: new Date().toISOString(),
    };
    state.financeiro[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async createAgenda(input: AgendaInput): Promise<Agenda> {
    assertValidAgendaInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Agenda = {
      id: generateId('agenda'),
      titulo: input.titulo.trim(),
      dia: input.dia,
      inicio: input.inicio,
      fim: input.fim,
      area: input.area?.trim() || null,
      obs: input.obs?.trim() || null,
      feito: Boolean(input.feito),
      rotinaId: input.rotinaId,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.agenda = [...state.agenda, record];
    this.writeState(state);
    return record;
  }

  async updateAgenda(id: string, input: AgendaInput): Promise<Agenda> {
    assertValidAgendaInput(input);
    const state = this.readState();
    const idx = state.agenda.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Compromisso não encontrado.');

    const updated: Agenda = {
      ...state.agenda[idx],
      titulo: input.titulo.trim(),
      dia: input.dia,
      inicio: input.inicio,
      fim: input.fim,
      area: input.area?.trim() || null,
      obs: input.obs?.trim() || null,
      feito: Boolean(input.feito),
      rotinaId: input.rotinaId,
      atualizadoEm: new Date().toISOString(),
    };

    state.agenda[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async toggleAgendaFeito(id: string, feito: boolean): Promise<Agenda> {
    const state = this.readState();
    const idx = state.agenda.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Compromisso não encontrado.');

    const updated: Agenda = {
      ...state.agenda[idx],
      feito,
      atualizadoEm: new Date().toISOString(),
    };

    state.agenda[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async createRotina(input: RotinaInput): Promise<Rotina> {
    assertValidRotinaInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Rotina = {
      id: generateId('rotina'),
      titulo: input.titulo.trim(),
      inicio: input.inicio,
      area: input.area?.trim() || null,
      obs: input.obs?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.rotinas = [...state.rotinas, record];
    this.writeState(state);
    return record;
  }

  async updateRotina(id: string, input: RotinaInput): Promise<Rotina> {
    assertValidRotinaInput(input);
    const state = this.readState();
    const idx = state.rotinas.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Rotina não encontrada.');

    const updated: Rotina = {
      ...state.rotinas[idx],
      titulo: input.titulo.trim(),
      inicio: input.inicio,
      area: input.area?.trim() || null,
      obs: input.obs?.trim() || null,
      atualizadoEm: new Date().toISOString(),
    };

    state.rotinas[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async createTempo(input: TempoInput): Promise<Tempo> {
    assertValidTempoInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Tempo = {
      id: generateId('tempo'),
      estabId: input.estabId,
      data: input.data,
      atividade: input.atividade.trim(),
      horas: input.horas,
      km: input.km,
      valor: input.valor,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.tempo = [...state.tempo, record];
    this.writeState(state);
    return record;
  }

  async updateTempo(id: string, input: TempoInput): Promise<Tempo> {
    assertValidTempoInput(input);
    const state = this.readState();
    const idx = state.tempo.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Registro de tempo não encontrado.');

    const updated: Tempo = {
      ...state.tempo[idx],
      estabId: input.estabId,
      data: input.data,
      atividade: input.atividade.trim(),
      horas: input.horas,
      km: input.km,
      valor: input.valor,
      atualizadoEm: new Date().toISOString(),
    };

    state.tempo[idx] = updated;
    this.writeState(state);
    return updated;
  }

  // ==========================================================================
  // BLOCO 2B — Modelos, documentos, versões, casos técnicos (dados em
  // memória/localStorage). Mesmas regras do SupabaseRepository: o corpo
  // guarda o texto CRU com os placeholders; editar o corpo cria nova
  // versão no histórico; casos NUNCA têm cliente (CONTRATO §3 regra 6).
  // ==========================================================================

  async loadModelos(): Promise<{ modelos: Modelo[]; modelosTableMissing: boolean }> {
    const state = this.readState();
    const modelos = [...state.modelos].sort(
      (a, b) =>
        (a.categoria ?? '').localeCompare(b.categoria ?? '', 'pt-BR') ||
        a.titulo.localeCompare(b.titulo, 'pt-BR')
    );
    return { modelos, modelosTableMissing: false };
  }

  async loadDocs(estabId?: string): Promise<Doc[]> {
    const state = this.readState();
    const list = estabId
      ? state.docs.filter((d) => d.estabId === estabId)
      : [...state.docs];
    return list.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
  }

  async createDoc(input: DocInput): Promise<Doc> {
    assertValidDocInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Doc = {
      id: generateId('doc'),
      estabId: input.estabId,
      modeloId: input.modeloId ?? null,
      titulo: input.titulo.trim(),
      corpo: input.corpo ?? null,
      versao: 1,
      status: input.status,
      criadoEm: now,
      atualizadoEm: now,
    };

    const versao: Versao = {
      id: generateId('versao'),
      docId: record.id,
      versao: 1,
      titulo: record.titulo,
      corpo: record.corpo,
      salvoEm: now,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.docs = [record, ...state.docs];
    state.versoes = [versao, ...state.versoes];
    this.writeState(state);
    return record;
  }

  async updateDoc(id: string, patch: UpdateDocPatch): Promise<Doc> {
    const state = this.readState();
    const idx = state.docs.findIndex((d) => d.id === id);
    if (idx === -1) throw new Error('Documento não encontrado.');

    const current = state.docs[idx];
    const titulo = patch.titulo !== undefined ? patch.titulo.trim() : current.titulo;
    if (!titulo) {
      throw new Error('Informe o título do documento.');
    }
    const corpoMudou = patch.corpo !== undefined && patch.corpo !== current.corpo;

    let novaVersao = current.versao;
    if (corpoMudou) {
      const versoesDoDoc = state.versoes
        .filter((v) => v.docId === id)
        .map((v) => v.versao);
      novaVersao = Math.max(
        proximaVersao(versoesDoDoc),
        current.versao + 1
      );
    }

    const now = new Date().toISOString();
    const updated: Doc = {
      ...current,
      titulo,
      corpo: patch.corpo !== undefined ? patch.corpo : current.corpo,
      versao: novaVersao,
      status: patch.status ?? current.status,
      atualizadoEm: now,
    };

    state.docs[idx] = updated;
    if (corpoMudou) {
      const versao: Versao = {
        id: generateId('versao'),
        docId: id,
        versao: novaVersao,
        titulo: updated.titulo,
        corpo: updated.corpo,
        salvoEm: now,
        criadoEm: now,
        atualizadoEm: now,
      };
      state.versoes = [versao, ...state.versoes];
    }
    this.writeState(state);
    return updated;
  }

  async loadVersoes(docId: string): Promise<Versao[]> {
    const state = this.readState();
    return state.versoes
      .filter((v) => v.docId === docId)
      .sort((a, b) => b.versao - a.versao);
  }

  async loadOperacao(): Promise<{
    operacao: OperacaoRegistro[];
    operacaoTableMissing: boolean;
  }> {
    const state = this.readState();
    return {
      operacao: [...state.operacao].sort((a, b) =>
        b.criadoEm.localeCompare(a.criadoEm)
      ),
      operacaoTableMissing: false,
    };
  }

  async createOperacao(input: OperacaoRegistroInput): Promise<OperacaoRegistro> {
    const erro = validarOperacaoInput(input);
    if (erro) throw new Error(erro);
    if (input.tipo === 'treinamento-ministrado') {
      const erroTreino = validarTreinamentoMinistrado(input);
      if (erroTreino) throw new Error(erroTreino);
    }
    const state = this.readState();
    const now = new Date().toISOString();
    const record: OperacaoRegistro = {
      id: generateId('op'),
      estabId: input.estabId,
      tipo: input.tipo,
      titulo: input.titulo.trim(),
      dados: input.dados ?? {},
      vencimento: input.vencimento,
      ativo: input.ativo ?? true,
      criadoEm: now,
      atualizadoEm: now,
    };
    state.operacao = [record, ...state.operacao];
    this.writeState(state);
    return record;
  }

  async updateOperacao(
    id: string,
    patch: Partial<OperacaoRegistroInput>
  ): Promise<OperacaoRegistro> {
    const state = this.readState();
    const idx = state.operacao.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Registro de operação não encontrado.');
    const atual = state.operacao[idx];
    const merged: OperacaoRegistro = {
      ...atual,
      estabId: patch.estabId !== undefined ? patch.estabId : atual.estabId,
      titulo: patch.titulo !== undefined ? patch.titulo.trim() : atual.titulo,
      dados: patch.dados !== undefined ? patch.dados : atual.dados,
      vencimento:
        patch.vencimento !== undefined ? patch.vencimento : atual.vencimento,
      ativo: patch.ativo !== undefined ? patch.ativo : atual.ativo,
      atualizadoEm: new Date().toISOString(),
    };
    const erro = validarOperacaoInput(merged);
    if (erro) throw new Error(erro);
    if (merged.tipo === 'treinamento-ministrado') {
      const erroTreino = validarTreinamentoMinistrado(merged);
      if (erroTreino) throw new Error(erroTreino);
    }
    state.operacao[idx] = merged;
    this.writeState(state);
    return merged;
  }

  async loadAuditorias(): Promise<{
    auditorias: Auditoria[];
    auditoriasTableMissing: boolean;
  }> {
    const state = this.readState();
    return {
      auditorias: [...state.auditorias].sort((a, b) =>
        b.criadoEm.localeCompare(a.criadoEm)
      ),
      auditoriasTableMissing: false,
    };
  }

  async createAuditoria(input: AuditoriaInput): Promise<Auditoria> {
    const erro = validarAuditoriaInput(input);
    if (erro) throw new Error(erro);
    const state = this.readState();
    const now = new Date().toISOString();
    const record: Auditoria = {
      id: generateId('aud'),
      estabId: input.estabId,
      auditadoNome: input.auditadoNome.trim(),
      tipo: input.tipo,
      esquema: input.esquema.trim(),
      versaoNorma: input.versaoNorma?.trim() || null,
      templateId: input.templateId,
      dataCampo: input.dataCampo,
      dataRelatorio: input.dataRelatorio,
      local: input.local,
      cidade: input.cidade,
      contato: input.contato,
      escopo: input.escopo,
      status: input.status,
      itens: input.itens ?? [],
      achados: input.achados ?? [],
      ativo: input.ativo ?? true,
      criadoEm: now,
      atualizadoEm: now,
    };
    state.auditorias = [record, ...state.auditorias];
    this.writeState(state);
    return record;
  }

  async updateAuditoria(
    id: string,
    patch: Partial<AuditoriaInput>
  ): Promise<Auditoria> {
    const state = this.readState();
    const idx = state.auditorias.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Auditoria não encontrada.');
    const atual = state.auditorias[idx];
    const merged: Auditoria = {
      ...atual,
      ...patch,
      id: atual.id,
      auditadoNome: (patch.auditadoNome ?? atual.auditadoNome).trim(),
      esquema: (patch.esquema ?? atual.esquema).trim(),
      ativo: patch.ativo ?? atual.ativo,
      criadoEm: atual.criadoEm,
      atualizadoEm: new Date().toISOString(),
    };
    const erro = validarAuditoriaInput(merged);
    if (erro) throw new Error(erro);
    state.auditorias[idx] = merged;
    this.writeState(state);
    return merged;
  }

  async loadCasos(): Promise<Caso[]> {
    const state = this.readState();
    return [...state.casos].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  async createCaso(input: CasoInput): Promise<Caso> {
    assertValidCasoInput(input);
    const state = this.readState();
    const now = new Date().toISOString();
    const hojeIso = now.slice(0, 10);

    const record: Caso = {
      id: generateId('caso'),
      problema: input.problema.trim(),
      setor: input.setor?.trim() || null,
      solucao: input.solucao?.trim() || null,
      status: input.status,
      tipoDesvio: input.tipoDesvio ?? null,
      criticidade: input.criticidade ?? null,
      produto: input.produto?.trim() || null,
      pacNumero: input.pacNumero?.trim() || null,
      pacTitulo: input.pacTitulo?.trim() || null,
      normaSlug: input.normaSlug?.trim() || null,
      porques: input.porques ?? [],
      causaRaiz: input.causaRaiz?.trim() || null,
      // Onda §59: o prazo nasce quando a solução é registrada.
      prazoVerificacao:
        input.prazoVerificacao ??
        prazoVerificacaoAoRegistrarSolucao(
          input.solucao,
          input.criticidade,
          null,
          hojeIso
        ),
      criadoEm: now,
      atualizadoEm: now,
    };

    state.casos = [record, ...state.casos];
    this.writeState(state);
    return record;
  }

  async updateCaso(id: string, patch: Partial<CasoInput>): Promise<Caso> {
    const state = this.readState();
    const idx = state.casos.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Caso técnico não encontrado.');

    const current = state.casos[idx];
    const problema =
      patch.problema !== undefined ? patch.problema.trim() : current.problema;
    if (!problema) {
      throw new Error('Descreva o problema do caso técnico.');
    }
    // Onda §59: validar a classificação do patch e nascer o prazo
    // quando a solução é registrada (sem recalcular prazo existente).
    assertValidCasoInput({ ...current, ...patch, problema } as CasoInput);
    const solucaoEfetiva =
      patch.solucao !== undefined ? patch.solucao?.trim() || null : current.solucao;
    const criticidadeEfetiva =
      patch.criticidade !== undefined ? patch.criticidade : current.criticidade;

    const updated: Caso = {
      ...current,
      problema,
      setor: patch.setor !== undefined ? patch.setor?.trim() || null : current.setor,
      solucao:
        patch.solucao !== undefined ? patch.solucao?.trim() || null : current.solucao,
      status: patch.status ?? current.status,
      tipoDesvio:
        patch.tipoDesvio !== undefined ? patch.tipoDesvio : current.tipoDesvio,
      criticidade:
        patch.criticidade !== undefined
          ? patch.criticidade
          : current.criticidade,
      produto:
        patch.produto !== undefined
          ? patch.produto?.trim() || null
          : current.produto,
      pacNumero:
        patch.pacNumero !== undefined
          ? patch.pacNumero?.trim() || null
          : current.pacNumero,
      pacTitulo:
        patch.pacTitulo !== undefined
          ? patch.pacTitulo?.trim() || null
          : current.pacTitulo,
      normaSlug:
        patch.normaSlug !== undefined
          ? patch.normaSlug?.trim() || null
          : current.normaSlug,
      porques: patch.porques !== undefined ? patch.porques : current.porques,
      causaRaiz:
        patch.causaRaiz !== undefined
          ? patch.causaRaiz?.trim() || null
          : current.causaRaiz,
      prazoVerificacao:
        patch.prazoVerificacao !== undefined
          ? patch.prazoVerificacao
          : prazoVerificacaoAoRegistrarSolucao(
              solucaoEfetiva,
              criticidadeEfetiva ?? null,
              current.prazoVerificacao ?? null,
              new Date().toISOString().slice(0, 10)
            ),
      atualizadoEm: new Date().toISOString(),
    };

    state.casos[idx] = updated;
    this.writeState(state);
    return updated;
  }

  // ==========================================================================
  // ONDA §59/§64 — Verificações de eficácia e perigos (dados em
  // memória/localStorage). Mesmas regras do SupabaseRepository:
  // verificação é registro (sem edição/exclusão); a biblioteca de
  // perigos vem semeada do JSON curado (§64) e aceita edição/criação.
  // ==========================================================================

  async loadVerificacoesEficacia(): Promise<VerificacaoEficacia[]> {
    const state = this.readState();
    return [...state.verificacoesEficacia].sort((a, b) =>
      b.verificadoEm.localeCompare(a.verificadoEm)
    );
  }

  async registrarVerificacaoEficacia(
    input: VerificacaoEficaciaInput
  ): Promise<VerificacaoEficacia> {
    assertValidVerificacaoEficaciaInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: VerificacaoEficacia = {
      id: generateId('verif-eficacia'),
      casoId: input.casoId,
      verificadoEm: input.verificadoEm,
      resultado: input.resultado,
      obs: input.obs?.trim() || null,
      por: input.por?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.verificacoesEficacia = [record, ...state.verificacoesEficacia];
    this.writeState(state);
    return record;
  }

  async loadPerigos(): Promise<{
    perigos: Perigo[];
    perigosTableMissing: boolean;
  }> {
    const state = this.readState();
    return {
      perigos: [...state.perigos].sort((a, b) =>
        a.nome.localeCompare(b.nome, 'pt-BR')
      ),
      perigosTableMissing: false,
    };
  }

  // Onda §60 — catálogo de produtos padrão (migração 028): só leitura.
  // Referência estática — o demo lê o mesmo array gerado que a
  // migração carrega; nunca persiste edição (não há edição via UI).
  async loadProdutosPadrao(): Promise<{
    produtosPadrao: ProdutoPadrao[];
    produtosPadraoTableMissing: boolean;
  }> {
    return {
      produtosPadrao: [...DEMO_PRODUTOS_PADRAO].sort((a, b) =>
        a.nomePadrao.localeCompare(b.nomePadrao, 'pt-BR')
      ),
      produtosPadraoTableMissing: false,
    };
  }

  async createPerigo(input: PerigoInput): Promise<Perigo> {
    assertValidPerigoInput(input);
    const state = this.readState();
    const now = new Date().toISOString();
    const record = montarPerigo(input, generateId('perigo'), now, now);
    state.perigos = [record, ...state.perigos];
    this.writeState(state);
    return record;
  }

  async updatePerigo(
    id: string,
    patch: Partial<PerigoInput>
  ): Promise<Perigo> {
    const state = this.readState();
    const idx = state.perigos.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Perigo não encontrado.');
    const current = normalizarPerigo(state.perigos[idx]);
    const merged = mesclarPerigoInput(patch, current);
    assertValidPerigoInput(merged);
    const updated = montarPerigo(
      merged,
      current.id,
      current.criadoEm,
      new Date().toISOString()
    );
    state.perigos[idx] = updated;
    this.writeState(state);
    return updated;
  }

  // ==========================================================================
  // BLOCO 2B — ARTs e PACs (dados em memória/localStorage). Mesmas regras
  // do SupabaseRepository: o número da ART é informado pela RT — o sistema
  // nunca gera número de ART; `numero` fica null enquanto rascunho.
  // ==========================================================================

  async loadArts(estabId?: string): Promise<{ arts: Art[]; artsTableMissing: boolean }> {
    const state = this.readState();
    const list = estabId
      ? state.arts.filter((a) => a.estabId === estabId)
      : [...state.arts];
    return {
      arts: list.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)),
      artsTableMissing: false,
    };
  }

  async createArt(input: ArtInput): Promise<Art> {
    assertValidArtInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Art = {
      id: generateId('art'),
      estabId: input.estabId,
      tomadorNome: input.tomadorNome?.trim() || null,
      tomadorCpfCnpj: input.tomadorCpfCnpj?.trim() || null,
      numero: input.numero?.trim() || null,
      tipoArt: input.tipoArt,
      subtipo: input.subtipo?.trim() || null,
      artTitularNumero: input.artTitularNumero?.trim() || null,
      ramoAtividade: input.ramoAtividade?.trim() || null,
      atividade: input.atividade.trim(),
      dataInicio: input.dataInicio,
      dataEmissao: input.dataEmissao,
      dataValidade: input.dataValidade,
      dataHomologacao: input.dataHomologacao,
      localAtuacao: input.localAtuacao?.trim() || null,
      cargaHoraria: input.cargaHoraria?.trim() || null,
      remuneracao: input.remuneracao,
      taxaValor: input.taxaValor,
      taxaStatus: input.taxaStatus,
      taxaPagamentoEm: input.taxaPagamentoEm,
      status: input.status,
      motivoBaixa: input.motivoBaixa,
      dataBaixa: input.dataBaixa,
      renovacaoDeId: input.renovacaoDeId,
      anexoId: input.anexoId,
      obs: input.obs?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.arts = [record, ...state.arts];
    this.writeState(state);
    return record;
  }

  async updateArt(id: string, patch: Partial<ArtInput>): Promise<Art> {
    const state = this.readState();
    const idx = state.arts.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('ART não encontrada.');

    const current = normalizeStoredArt(state.arts[idx]);
    const merged: ArtInput = {
      estabId: patch.estabId !== undefined ? patch.estabId : current.estabId,
      tomadorNome:
        patch.tomadorNome !== undefined ? patch.tomadorNome : current.tomadorNome,
      tomadorCpfCnpj:
        patch.tomadorCpfCnpj !== undefined
          ? patch.tomadorCpfCnpj
          : current.tomadorCpfCnpj,
      numero: patch.numero !== undefined ? patch.numero : current.numero,
      tipoArt: patch.tipoArt ?? current.tipoArt,
      subtipo: patch.subtipo !== undefined ? patch.subtipo : current.subtipo,
      artTitularNumero:
        patch.artTitularNumero !== undefined
          ? patch.artTitularNumero
          : current.artTitularNumero,
      ramoAtividade:
        patch.ramoAtividade !== undefined ? patch.ramoAtividade : current.ramoAtividade,
      atividade:
        patch.atividade !== undefined ? patch.atividade.trim() : current.atividade,
      dataInicio:
        patch.dataInicio !== undefined ? patch.dataInicio : current.dataInicio,
      dataEmissao:
        patch.dataEmissao !== undefined ? patch.dataEmissao : current.dataEmissao,
      dataValidade:
        patch.dataValidade !== undefined ? patch.dataValidade : current.dataValidade,
      dataHomologacao:
        patch.dataHomologacao !== undefined
          ? patch.dataHomologacao
          : current.dataHomologacao,
      localAtuacao:
        patch.localAtuacao !== undefined ? patch.localAtuacao : current.localAtuacao,
      cargaHoraria:
        patch.cargaHoraria !== undefined ? patch.cargaHoraria : current.cargaHoraria,
      remuneracao:
        patch.remuneracao !== undefined ? patch.remuneracao : current.remuneracao,
      taxaValor: patch.taxaValor !== undefined ? patch.taxaValor : current.taxaValor,
      taxaStatus: patch.taxaStatus !== undefined ? patch.taxaStatus : current.taxaStatus,
      taxaPagamentoEm:
        patch.taxaPagamentoEm !== undefined
          ? patch.taxaPagamentoEm
          : current.taxaPagamentoEm,
      status: patch.status ?? current.status,
      motivoBaixa:
        patch.motivoBaixa !== undefined ? patch.motivoBaixa : current.motivoBaixa,
      dataBaixa: patch.dataBaixa !== undefined ? patch.dataBaixa : current.dataBaixa,
      renovacaoDeId:
        patch.renovacaoDeId !== undefined ? patch.renovacaoDeId : current.renovacaoDeId,
      anexoId: patch.anexoId !== undefined ? patch.anexoId : current.anexoId,
      obs: patch.obs !== undefined ? patch.obs : current.obs,
    };
    assertValidArtInput(merged);

    const updated: Art = {
      ...current,
      ...merged,
      atividade: merged.atividade,
      atualizadoEm: new Date().toISOString(),
    };

    state.arts[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async loadPacs(estabId?: string): Promise<{ pacs: Pac[]; pacsTableMissing: boolean }> {
    const state = this.readState();
    const list = estabId
      ? state.pacs.filter((p) => p.estabId === estabId)
      : [...state.pacs];
    return {
      pacs: list.sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR')),
      pacsTableMissing: false,
    };
  }

  async createPac(input: PacInput): Promise<Pac> {
    assertValidPacInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Pac = {
      id: generateId('pac'),
      estabId: input.estabId,
      numero: input.numero.trim(),
      titulo: input.titulo.trim(),
      descricao: input.descricao?.trim() || null,
      versao: input.versao?.trim() || null,
      status: input.status,
      dataRevisao: input.dataRevisao,
      dataElaboracao: input.dataElaboracao,
      frequenciaMonitoramento: input.frequenciaMonitoramento?.trim() || null,
      frequenciaVerificacao: input.frequenciaVerificacao?.trim() || null,
      responsavelMonitoramento: input.responsavelMonitoramento?.trim() || null,
      campoAplicacao: input.campoAplicacao?.trim() || null,
      prazoArquivamentoMeses: input.prazoArquivamentoMeses ?? 12,
      anexoId: input.anexoId,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.pacs = [record, ...state.pacs];
    this.writeState(state);
    return record;
  }

  async updatePac(id: string, patch: Partial<PacInput>): Promise<Pac> {
    const state = this.readState();
    const idx = state.pacs.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('PAC não encontrado.');

    const current = normalizeStoredPac(state.pacs[idx]);
    const merged: PacInput = {
      estabId: patch.estabId !== undefined ? patch.estabId : current.estabId,
      numero: patch.numero !== undefined ? patch.numero.trim() : current.numero,
      titulo: patch.titulo !== undefined ? patch.titulo.trim() : current.titulo,
      descricao:
        patch.descricao !== undefined ? patch.descricao : current.descricao,
      versao: patch.versao !== undefined ? patch.versao : current.versao,
      status: patch.status ?? current.status,
      dataRevisao:
        patch.dataRevisao !== undefined ? patch.dataRevisao : current.dataRevisao,
      dataElaboracao:
        patch.dataElaboracao !== undefined
          ? patch.dataElaboracao
          : current.dataElaboracao,
      frequenciaMonitoramento:
        patch.frequenciaMonitoramento !== undefined
          ? patch.frequenciaMonitoramento
          : current.frequenciaMonitoramento,
      frequenciaVerificacao:
        patch.frequenciaVerificacao !== undefined
          ? patch.frequenciaVerificacao
          : current.frequenciaVerificacao,
      responsavelMonitoramento:
        patch.responsavelMonitoramento !== undefined
          ? patch.responsavelMonitoramento
          : current.responsavelMonitoramento,
      campoAplicacao:
        patch.campoAplicacao !== undefined
          ? patch.campoAplicacao
          : current.campoAplicacao,
      prazoArquivamentoMeses:
        patch.prazoArquivamentoMeses !== undefined
          ? patch.prazoArquivamentoMeses
          : current.prazoArquivamentoMeses,
      anexoId: patch.anexoId !== undefined ? patch.anexoId : current.anexoId,
    };
    assertValidPacInput(merged);

    const updated: Pac = {
      ...current,
      ...merged,
      atualizadoEm: new Date().toISOString(),
    };

    state.pacs[idx] = updated;
    this.writeState(state);
    return updated;
  }

  // ONDA 3A — Insumos, produtos (fichas técnicas) e composição (demonstração)
  // Mesmo comportamento do Supabase; a flag `*TableMissing` é sempre
  // false no Demo (os dados vivem no estado local). O FC é derivado:
  // sempre recalculado com calcularFC(bruta, líquida) antes de gravar
  // (DECISOES-ONDA2.md §29).
  // ==========================================================================

  async loadInsumos(
    estabId?: string
  ): Promise<{ insumos: Insumo[]; insumosTableMissing: boolean }> {
    const state = this.readState();
    const list = estabId
      ? state.insumos.filter((i) => i.estabId === estabId || i.estabId === null)
      : [...state.insumos];
    return {
      insumos: list.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
      insumosTableMissing: false,
    };
  }

  async createInsumo(input: InsumoInput): Promise<Insumo> {
    assertValidInsumoInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Insumo = {
      id: generateId('insumo'),
      estabId: input.estabId,
      nome: input.nome.trim(),
      unidade: input.unidade,
      custoUnitario: input.custoUnitario,
      fornecedor: input.fornecedor?.trim() || null,
      fonteNutricional: input.fonteNutricional,
      fonteDetalhe: input.fonteDetalhe?.trim() || null,
      categoria: input.categoria ?? null,
      // Onda 3C (§31 — omissão silenciosa): os campos novos entram
      // no objeto montado, com os mesmos defaults do Supabase.
      nutricao: input.nutricao ?? null,
      alergenicos: input.alergenicos ?? [],
      contemGluten: input.contemGluten ?? null,
      lactoseMgPor100g: input.lactoseMgPor100g ?? null,
      obs: input.obs?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.insumos = [record, ...state.insumos];
    this.writeState(state);
    return record;
  }

  async updateInsumo(id: string, patch: Partial<InsumoInput>): Promise<Insumo> {
    const state = this.readState();
    const idx = state.insumos.findIndex((i) => i.id === id);
    if (idx === -1) throw new Error('Insumo não encontrado.');

    const current = state.insumos[idx];
    const merged: InsumoInput = {
      estabId: patch.estabId !== undefined ? patch.estabId : current.estabId,
      nome: patch.nome !== undefined ? patch.nome.trim() : current.nome,
      unidade: patch.unidade ?? current.unidade,
      custoUnitario:
        patch.custoUnitario !== undefined ? patch.custoUnitario : current.custoUnitario,
      fornecedor:
        patch.fornecedor !== undefined ? patch.fornecedor : current.fornecedor,
      fonteNutricional: patch.fonteNutricional ?? current.fonteNutricional,
      fonteDetalhe:
        patch.fonteDetalhe !== undefined ? patch.fonteDetalhe : current.fonteDetalhe,
      categoria:
        patch.categoria !== undefined ? patch.categoria : current.categoria,
      // Onda 3C (§31 — omissão silenciosa): os campos novos entram
      // no merged, ou o valor editado seria descartado sem erro visível.
      nutricao: patch.nutricao !== undefined ? patch.nutricao : current.nutricao,
      alergenicos:
        patch.alergenicos !== undefined ? patch.alergenicos : current.alergenicos,
      contemGluten:
        patch.contemGluten !== undefined ? patch.contemGluten : current.contemGluten,
      lactoseMgPor100g:
        patch.lactoseMgPor100g !== undefined
          ? patch.lactoseMgPor100g
          : current.lactoseMgPor100g,
      obs: patch.obs !== undefined ? patch.obs : current.obs,
    };
    assertValidInsumoInput(merged);

    const updated: Insumo = {
      ...current,
      ...merged,
      atualizadoEm: new Date().toISOString(),
    };

    state.insumos[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async loadProdutos(
    estabId?: string
  ): Promise<{ produtos: Produto[]; produtosTableMissing: boolean }> {
    const state = this.readState();
    const list = estabId
      ? state.produtos.filter((p) => p.estabId === estabId)
      : [...state.produtos];
    return {
      produtos: list.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)),
      produtosTableMissing: false,
    };
  }

  async createProduto(input: ProdutoInput): Promise<Produto> {
    assertValidProdutoInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Produto = {
      id: generateId('produto'),
      estabId: input.estabId,
      nome: input.nome.trim(),
      tipoProduto: input.tipoProduto ?? null,
      descricao: input.descricao?.trim() || null,
      rendimento: input.rendimento,
      unidadeRendimento: input.unidadeRendimento?.trim() || null,
      status: input.status,
      obs: input.obs?.trim() || null,
      // Onda 3B (§31 — omissão silenciosa): os 6 campos de custo entram
      // no objeto montado, com os mesmos defaults do Supabase.
      custoEmbalagem: input.custoEmbalagem ?? 0,
      custoMaoObra: input.custoMaoObra ?? 0,
      custoEnergia: input.custoEnergia ?? 0,
      custoCalculado: input.custoCalculado ?? null,
      precoSugerido: input.precoSugerido ?? null,
      precoConfirmado: input.precoConfirmado ?? null,
      // Onda 3C (§31 — omissão silenciosa): o registro do SIM entra
      // no objeto montado (null até a RT preencher).
      registroSim: input.registroSim ?? null,
      // Onda 3C (portão do coordenador): o subtipo da linguiça entra
      // no objeto montado pelo mesmo motivo.
      linguicaSubtipo: input.linguicaSubtipo ?? null,
      // Correção de normas (Rodada 6): o tipo especial da linguiça
      // entra no objeto montado pelo mesmo motivo.
      linguicaTipoEspecial: input.linguicaTipoEspecial ?? null,
      // Onda §60 (§31 — omissão silenciosa): o vínculo com o produto
      // padrão entra no objeto montado pelo mesmo motivo.
      produtoPadraoId: input.produtoPadraoId ?? null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.produtos = [record, ...state.produtos];
    this.writeState(state);
    return record;
  }

  async updateProduto(id: string, patch: Partial<ProdutoInput>): Promise<Produto> {
    const state = this.readState();
    const idx = state.produtos.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Produto não encontrado.');

    const current = state.produtos[idx];
    const merged: ProdutoInput = {
      estabId: patch.estabId !== undefined ? patch.estabId : current.estabId,
      nome: patch.nome !== undefined ? patch.nome.trim() : current.nome,
      tipoProduto:
        patch.tipoProduto !== undefined ? patch.tipoProduto : current.tipoProduto,
      descricao: patch.descricao !== undefined ? patch.descricao : current.descricao,
      rendimento:
        patch.rendimento !== undefined ? patch.rendimento : current.rendimento,
      unidadeRendimento:
        patch.unidadeRendimento !== undefined
          ? patch.unidadeRendimento
          : current.unidadeRendimento,
      status: patch.status ?? current.status,
      obs: patch.obs !== undefined ? patch.obs : current.obs,
      // Onda 3B (§31 — omissão silenciosa): os 6 campos de custo entram
      // no merged, ou o valor editado seria descartado sem erro visível.
      custoEmbalagem:
        patch.custoEmbalagem !== undefined
          ? patch.custoEmbalagem
          : current.custoEmbalagem,
      custoMaoObra:
        patch.custoMaoObra !== undefined ? patch.custoMaoObra : current.custoMaoObra,
      custoEnergia:
        patch.custoEnergia !== undefined ? patch.custoEnergia : current.custoEnergia,
      custoCalculado:
        patch.custoCalculado !== undefined
          ? patch.custoCalculado
          : current.custoCalculado,
      precoSugerido:
        patch.precoSugerido !== undefined
          ? patch.precoSugerido
          : current.precoSugerido,
      precoConfirmado:
        patch.precoConfirmado !== undefined
          ? patch.precoConfirmado
          : current.precoConfirmado,
      // Onda 3C (§31 — omissão silenciosa): o registro do SIM entra
      // no merged, ou o valor editado seria descartado sem erro visível.
      registroSim:
        patch.registroSim !== undefined ? patch.registroSim : current.registroSim,
      // Onda 3C (portão do coordenador): o subtipo da linguiça entra
      // no merged pelo mesmo motivo.
      linguicaSubtipo:
        patch.linguicaSubtipo !== undefined
          ? patch.linguicaSubtipo
          : current.linguicaSubtipo,
      // Correção de normas (Rodada 6): o tipo especial da linguiça
      // entra no merged pelo mesmo motivo.
      linguicaTipoEspecial:
        patch.linguicaTipoEspecial !== undefined
          ? patch.linguicaTipoEspecial
          : current.linguicaTipoEspecial,
      // Onda §60 (§31 — omissão silenciosa): o vínculo com o produto
      // padrão entra no merged pelo mesmo motivo.
      produtoPadraoId:
        patch.produtoPadraoId !== undefined
          ? patch.produtoPadraoId
          : current.produtoPadraoId,
    };
    assertValidProdutoInput(merged);

    const updated: Produto = {
      ...current,
      ...merged,
      atualizadoEm: new Date().toISOString(),
    };

    state.produtos[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async loadProdutoInsumos(produtoId: string): Promise<{
    itens: ProdutoInsumo[];
    produtoInsumosTableMissing: boolean;
  }> {
    const state = this.readState();
    const list = state.produtoInsumos.filter((i) => i.produtoId === produtoId);
    return {
      itens: list.sort((a, b) => a.ordem - b.ordem),
      produtoInsumosTableMissing: false,
    };
  }

  async createProdutoInsumo(input: ProdutoInsumoInput): Promise<ProdutoInsumo> {
    assertValidProdutoInsumoInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    // FC é derivado, não digitado: bruta ÷ líquida (DECISOES-ONDA2.md §29).
    const record: ProdutoInsumo = {
      id: generateId('produto-insumo'),
      produtoId: input.produtoId,
      insumoId: input.insumoId,
      quantidadeBruta: input.quantidadeBruta,
      quantidadeLiquida: input.quantidadeLiquida,
      fatorCorrecao: calcularFC(input.quantidadeBruta, input.quantidadeLiquida),
      ordem: input.ordem,
      obs: input.obs?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.produtoInsumos = [record, ...state.produtoInsumos];
    this.writeState(state);
    return record;
  }

  async updateProdutoInsumo(
    id: string,
    patch: Partial<ProdutoInsumoInput>
  ): Promise<ProdutoInsumo> {
    const state = this.readState();
    const idx = state.produtoInsumos.findIndex((i) => i.id === id);
    if (idx === -1) throw new Error('Item da composição não encontrado.');

    const current = state.produtoInsumos[idx];
    // `fatorCorrecao` NÃO entra no merged: ele é derivado e calculado
    // abaixo, dos valores resultantes — nunca reaproveita o FC antigo
    // nem aceita FC digitado (DECISOES-ONDA2.md §29).
    const merged: Omit<ProdutoInsumoInput, 'fatorCorrecao'> = {
      produtoId: patch.produtoId !== undefined ? patch.produtoId : current.produtoId,
      insumoId: patch.insumoId !== undefined ? patch.insumoId : current.insumoId,
      quantidadeBruta:
        patch.quantidadeBruta !== undefined
          ? patch.quantidadeBruta
          : current.quantidadeBruta,
      quantidadeLiquida:
        patch.quantidadeLiquida !== undefined
          ? patch.quantidadeLiquida
          : current.quantidadeLiquida,
      ordem: patch.ordem !== undefined ? patch.ordem : current.ordem,
      obs: patch.obs !== undefined ? patch.obs : current.obs,
    };
    assertValidProdutoInsumoInput(merged);

    // FC recalculado dos valores resultantes.
    const updated: ProdutoInsumo = {
      ...current,
      ...merged,
      fatorCorrecao: calcularFC(
        merged.quantidadeBruta,
        merged.quantidadeLiquida
      ),
      atualizadoEm: new Date().toISOString(),
    };

    state.produtoInsumos[idx] = updated;
    this.writeState(state);
    return updated;
  }

  // ONDA 3C — Rótulos (demonstração)
  // Mesmo comportamento do Supabase, em memória; a flag
  // `rotulosTableMissing` é sempre false no Demo. Seed vazio — a tela
  // calcula sob demanda; NUNCA semear rótulo pronto.
  // ==========================================================================

  async loadRotulos(
    produtoId: string
  ): Promise<{ rotulos: Rotulo[]; rotulosTableMissing: boolean }> {
    const state = this.readState();
    const list = state.rotulos.filter((r) => r.produtoId === produtoId);
    return {
      rotulos: list.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)),
      rotulosTableMissing: false,
    };
  }

  async saveRotulo(rotulo: Rotulo): Promise<Rotulo> {
    const state = this.readState();
    const now = new Date().toISOString();
    // Id vazio = rótulo novo, calculado agora pela tela.
    const id = rotulo.id?.trim() || generateId('rotulo');
    const idx = state.rotulos.findIndex((r) => r.id === id);

    if (idx !== -1) {
      const updated: Rotulo = {
        ...state.rotulos[idx],
        ...rotulo,
        id,
        // `criadoEm` NÃO muda no update — é a data do primeiro
        // salvamento do rótulo.
        criadoEm: state.rotulos[idx].criadoEm,
        atualizadoEm: now,
      };
      state.rotulos[idx] = updated;
      this.writeState(state);
      return updated;
    }

    const record: Rotulo = {
      ...rotulo,
      id,
      criadoEm: rotulo.criadoEm || now,
      atualizadoEm: now,
    };
    state.rotulos = [record, ...state.rotulos];
    this.writeState(state);
    return record;
  }

  async aprovarRotulo(rotuloId: string, aprovadoPor: string): Promise<Rotulo> {
    // Nenhum rótulo sai como 'aprovado' sem aprovadoPor — mesma regra
    // das respostas do SIM (aprovarResposta).
    if (!aprovadoPor?.trim()) {
      throw new Error('Informe quem aprovou o rótulo.');
    }
    const state = this.readState();
    const idx = state.rotulos.findIndex((r) => r.id === rotuloId);
    if (idx === -1) throw new Error('Rótulo não encontrado.');

    const updated: Rotulo = {
      ...state.rotulos[idx],
      status: 'aprovado',
      aprovadoPor: aprovadoPor.trim(),
      aprovadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };
    state.rotulos[idx] = updated;
    this.writeState(state);
    return updated;
  }

  // BLOCO 2C — Monitor/verificações, preços e portfólio (demonstração)
  // Mesmo comportamento do Supabase; a flag `*TableMissing` é sempre
  // false no Demo (os dados vivem no estado local).
  // ==========================================================================

  async loadMonitor(): Promise<{
    normas: MonitorNorma[];
    monitorTableMissing: boolean;
  }> {
    const state = this.readState();
    return {
      normas: [...state.monitor].sort((a, b) =>
        a.norma.localeCompare(b.norma, 'pt-BR')
      ),
      monitorTableMissing: false,
    };
  }

  async createMonitorNorma(input: {
    norma: string;
    urlFonte: string | null;
    por: string | null;
  }): Promise<MonitorNorma> {
    assertValidMonitorNormaInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    // Status inicial SEMPRE 'a conferir' — nunca outro (CONTRATO §3
    // regra 7).
    const record: MonitorNorma = {
      id: generateId('monitor'),
      norma: input.norma.trim(),
      urlFonte: input.urlFonte?.trim() || null,
      hashConteudo: null,
      verificadaEm: null,
      status: 'a conferir',
      por: input.por?.trim() || null,
      ultimaTentativa: null,
      statusFonte: null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.monitor = [...state.monitor, record];
    this.writeState(state);
    return record;
  }

  async updateMonitorNorma(
    id: string,
    patch: {
      urlFonte?: string | null;
      status?: MonitorStatus;
      verificadaEm?: string | null;
      por?: string | null;
      hashConteudo?: string | null;
    }
  ): Promise<MonitorNorma> {
    const state = this.readState();
    const idx = state.monitor.findIndex((n) => n.id === id);
    if (idx === -1) throw new Error('Norma monitorada não encontrada.');

    const current = state.monitor[idx];
    const updated: MonitorNorma = {
      ...current,
      urlFonte:
        patch.urlFonte !== undefined
          ? patch.urlFonte?.trim() || null
          : current.urlFonte,
      status: patch.status ?? current.status,
      verificadaEm:
        patch.verificadaEm !== undefined ? patch.verificadaEm : current.verificadaEm,
      por: patch.por !== undefined ? patch.por?.trim() || null : current.por,
      hashConteudo:
        patch.hashConteudo !== undefined
          ? patch.hashConteudo?.trim() || null
          : current.hashConteudo,
      atualizadoEm: new Date().toISOString(),
    };

    state.monitor[idx] = updated;
    this.writeState(state);
    return updated;
  }

  // Verificação diária — estado da fonte (migração 012). Mesma regra
  // do SupabaseRepository: atualiza SOMENTE as colunas de estado da
  // fonte; a assinatura NÃO tem parâmetro de status — o job detecta,
  // nunca aplica mudança de status de norma (CONTRATO §3 regra 9).
  async updateMonitorFonte(
    id: string,
    patch: {
      hashConteudo?: string | null;
      verificadaEm?: string | null;
      ultimaTentativa?: string | null;
      statusFonte?: StatusFonte | null;
    }
  ): Promise<MonitorNorma> {
    const state = this.readState();
    const idx = state.monitor.findIndex((n) => n.id === id);
    if (idx === -1) throw new Error('Norma monitorada não encontrada.');

    const current = state.monitor[idx];
    const updated: MonitorNorma = {
      ...current,
      hashConteudo:
        patch.hashConteudo !== undefined
          ? patch.hashConteudo?.trim() || null
          : current.hashConteudo,
      verificadaEm:
        patch.verificadaEm !== undefined ? patch.verificadaEm : current.verificadaEm,
      ultimaTentativa:
        patch.ultimaTentativa !== undefined
          ? patch.ultimaTentativa
          : current.ultimaTentativa,
      statusFonte:
        patch.statusFonte !== undefined ? patch.statusFonte : current.statusFonte,
      atualizadoEm: new Date().toISOString(),
    };

    state.monitor[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async loadVerificacoes(): Promise<{
    verificacoes: Verificacao[];
    verificacoesTableMissing: boolean;
  }> {
    const state = this.readState();
    return {
      verificacoes: [...state.verificacoes].sort((a, b) =>
        b.verificadoEm.localeCompare(a.verificadoEm)
      ),
      verificacoesTableMissing: false,
    };
  }

  async createVerificacao(input: {
    norma: string;
    resultado: VerificacaoResultado;
    detalhe?: string | null;
    link?: string | null;
    por?: string | null;
  }): Promise<Verificacao> {
    assertValidVerificacaoInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    const record: Verificacao = {
      id: generateId('verificacao'),
      norma: input.norma.trim(),
      resultado: input.resultado,
      detalhe: input.detalhe?.trim() || null,
      link: input.link?.trim() || null,
      verificadoEm: now,
      por: input.por?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.verificacoes = [record, ...state.verificacoes];
    this.writeState(state);
    return record;
  }

  async loadPrecos(): Promise<{ precos: Preco[]; precosTableMissing: boolean }> {
    const state = this.readState();
    return {
      precos: [...state.precos].sort(
        (a, b) =>
          a.tipo.localeCompare(b.tipo, 'pt-BR') ||
          (a.nome ?? '').localeCompare(b.nome ?? '', 'pt-BR')
      ),
      precosTableMissing: false,
    };
  }

  async updatePremissas(patch: {
    hora?: number;
    horaDesl?: number;
    horaDoc?: number;
    km?: number;
    margem?: number;
    imposto?: number;
    desconto?: number;
    contato?: string | null;
    confirmadas?: boolean;
  }): Promise<Preco> {
    assertValidPremissasPatch(patch);
    const state = this.readState();
    const now = new Date().toISOString();
    const idx = state.precos.findIndex((p) => p.id === 'premissas');

    if (idx === -1) {
      // Sem linha de premissas: criar (id fixo 'premissas', tipo fixo).
      const record: Preco = {
        id: 'premissas',
        tipo: 'premissas',
        nome: null,
        pacote: null,
        th: null,
        tdesl: null,
        km: patch.km ?? null,
        tdoc: null,
        entrega: null,
        hora: patch.hora ?? null,
        horaDesl: patch.horaDesl ?? null,
        horaDoc: patch.horaDoc ?? null,
        margem: patch.margem ?? null,
        imposto: patch.imposto ?? null,
        desconto: patch.desconto ?? null,
        // Onda 3B: premissas de serviços não têm arredondamento.
        arredondamento: null,
        contato:
          patch.contato === undefined
            ? null
            : patch.contato === null
              ? null
              : patch.contato.trim(),
        confirmadas: patch.confirmadas ?? false,
        criadoEm: now,
        atualizadoEm: now,
      };
      state.precos = [...state.precos, record];
      this.writeState(state);
      return record;
    }

    const current = state.precos[idx];
    const updated: Preco = {
      ...current,
      hora: patch.hora !== undefined ? patch.hora : current.hora,
      horaDesl: patch.horaDesl !== undefined ? patch.horaDesl : current.horaDesl,
      horaDoc: patch.horaDoc !== undefined ? patch.horaDoc : current.horaDoc,
      km: patch.km !== undefined ? patch.km : current.km,
      margem: patch.margem !== undefined ? patch.margem : current.margem,
      imposto: patch.imposto !== undefined ? patch.imposto : current.imposto,
      desconto: patch.desconto !== undefined ? patch.desconto : current.desconto,
      contato:
        patch.contato !== undefined
          ? patch.contato === null
            ? null
            : patch.contato.trim()
          : current.contato,
      confirmadas:
        patch.confirmadas !== undefined ? patch.confirmadas : current.confirmadas,
      atualizadoEm: now,
    };

    state.precos[idx] = updated;
    this.writeState(state);
    return updated;
  }

  // Onda 3B — Premissas de custo/preço do produto (migração 010).
  // Espelha updatePremissas (Demo): registro único 'premissas_produto'
  // (tipo 'premissas_produto'); arredondamento default 'psicologico-90'
  // (decisão da Marci, DECISOES-ONDA2.md §29) e confirmadas default
  // false (CONTRATO §3 regra 5).
  async updatePremissasProduto(patch: {
    margem?: number;
    imposto?: number;
    arredondamento?: ArredondamentoProduto;
    confirmadas?: boolean;
  }): Promise<Preco> {
    assertValidPremissasProdutoPatch(patch);
    const state = this.readState();
    const now = new Date().toISOString();
    const idx = state.precos.findIndex((p) => p.id === 'premissas_produto');

    if (idx === -1) {
      // Sem linha de premissas do produto: criar (id fixo, tipo fixo).
      const record: Preco = {
        id: 'premissas_produto',
        tipo: 'premissas_produto',
        nome: null,
        pacote: null,
        th: null,
        tdesl: null,
        km: null,
        tdoc: null,
        entrega: null,
        hora: null,
        horaDesl: null,
        horaDoc: null,
        margem: patch.margem ?? null,
        imposto: patch.imposto ?? null,
        desconto: null,
        arredondamento: patch.arredondamento ?? 'psicologico-90',
        contato: null,
        confirmadas: patch.confirmadas ?? false,
        criadoEm: now,
        atualizadoEm: now,
      };
      state.precos = [...state.precos, record];
      this.writeState(state);
      return record;
    }

    const current = state.precos[idx];
    const updated: Preco = {
      ...current,
      margem: patch.margem !== undefined ? patch.margem : current.margem,
      imposto: patch.imposto !== undefined ? patch.imposto : current.imposto,
      arredondamento:
        patch.arredondamento !== undefined
          ? patch.arredondamento
          : current.arredondamento,
      confirmadas:
        patch.confirmadas !== undefined ? patch.confirmadas : current.confirmadas,
      atualizadoEm: now,
    };

    state.precos[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async loadPortfolio(): Promise<{
    itens: PortfolioItem[];
    portfolioTableMissing: boolean;
  }> {
    const state = this.readState();
    return {
      itens: [...state.portfolio].sort((a, b) => a.ordem - b.ordem),
      portfolioTableMissing: false,
    };
  }

  async createPortfolioItem(input: {
    titulo: string;
    descricao?: string | null;
    area?: string | null;
    ordem?: number;
  }): Promise<PortfolioItem> {
    assertValidPortfolioItemInput(input);
    const state = this.readState();
    const now = new Date().toISOString();

    // Sem `ordem` informada, o item vai para o fim da lista.
    const ordem =
      input.ordem !== undefined
        ? input.ordem
        : Math.max(0, ...state.portfolio.map((p) => p.ordem)) + 1;

    const record: PortfolioItem = {
      id: generateId('portfolio'),
      titulo: input.titulo.trim(),
      descricao: input.descricao?.trim() || null,
      area: input.area?.trim() || null,
      ordem,
      visivel: true,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.portfolio = [...state.portfolio, record];
    this.writeState(state);
    return record;
  }

  async updatePortfolioItem(
    id: string,
    patch: {
      titulo?: string;
      descricao?: string | null;
      area?: string | null;
      ordem?: number;
      visivel?: boolean;
    }
  ): Promise<PortfolioItem> {
    const state = this.readState();
    const idx = state.portfolio.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Item do portfólio não encontrado.');

    const current = state.portfolio[idx];
    const titulo =
      patch.titulo !== undefined ? patch.titulo.trim() : current.titulo;
    if (!titulo) {
      throw new Error('Informe o título do item do portfólio.');
    }

    const updated: PortfolioItem = {
      ...current,
      titulo,
      descricao:
        patch.descricao !== undefined
          ? patch.descricao?.trim() || null
          : current.descricao,
      area: patch.area !== undefined ? patch.area?.trim() || null : current.area,
      ordem: patch.ordem !== undefined ? patch.ordem : current.ordem,
      visivel: patch.visivel !== undefined ? patch.visivel : current.visivel,
      atualizadoEm: new Date().toISOString(),
    };

    state.portfolio[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async importBackup(
    parsed: ParsedBackupV17,
    replaceExisting = false
  ): Promise<ImportSummary> {
    const state = this.readState();
    const existingEstabIds = new Set(state.estab.map((e) => e.id));

    const { allowedEstabs, conflicts, skippedEstabIds } = resolveEstabCnpjConflicts(
      state.estab,
      parsed.estab
    );

    const validChildEstab = (estabId: string) =>
      !skippedEstabIds.has(estabId) || existingEstabIds.has(estabId);

    const allowedAnexos = parsed.anexos.filter((a) => validChildEstab(a.estabId));
    const allowedChecklist = parsed.checklist.filter((c) => validChildEstab(c.estabId));
    const allowedVisitas = parsed.visitas.filter((v) => validChildEstab(v.estabId));

    const estabMerge = mergeRecordsById(state.estab, allowedEstabs, replaceExisting);
    const anexosMerge = mergeRecordsById(state.anexos, allowedAnexos, replaceExisting);
    const checklistMerge = mergeRecordsById(
      state.checklist,
      allowedChecklist,
      replaceExisting
    );
    const visitasMerge = mergeRecordsById(state.visitas, allowedVisitas, replaceExisting);

    state.estab = estabMerge.merged;
    state.anexos = anexosMerge.merged;
    state.checklist = checklistMerge.merged;
    state.visitas = visitasMerge.merged;
    this.writeState(state);

    return {
      replaceExisting,
      estabCount: estabMerge.importedCount + estabMerge.replacedCount,
      estabImported: estabMerge.importedCount,
      estabReplaced: estabMerge.replacedCount,
      estabKept: estabMerge.keptCount,
      estabCnpjConflicts: conflicts,
      anexosCount: anexosMerge.importedCount + anexosMerge.replacedCount,
      anexosImported: anexosMerge.importedCount,
      anexosReplaced: anexosMerge.replacedCount,
      anexosKept: anexosMerge.keptCount,
      checklistCount: checklistMerge.importedCount + checklistMerge.replacedCount,
      checklistImported: checklistMerge.importedCount,
      checklistReplaced: checklistMerge.replacedCount,
      checklistKept: checklistMerge.keptCount,
      visitasCount: visitasMerge.importedCount + visitasMerge.replacedCount,
      visitasImported: visitasMerge.importedCount,
      visitasReplaced: visitasMerge.replacedCount,
      visitasKept: visitasMerge.keptCount,
      legacyBlobAnexosCount: parsed.legacyBlobAnexosCount,
    };
  }

  async auditStorage(estabs: Estab[], anexos: Anexo[]): Promise<StorageAuditReport> {
    const state = this.readState();
    const objects: StorageObjectSummary[] = Object.entries(state.storageIndex).map(
      ([name, size]) => ({ name, size })
    );
    return buildAuditReport(estabs, anexos, objects);
  }

  // ==========================================================================
  // MÓDULO SIM — Exigências e respostas (dados em memória/localStorage)
  // ==========================================================================

  async loadExigencias() {
    const state = this.readState();
    return {
      exigencias: [...state.exigencias].sort((a, b) =>
        b.criadoEm.localeCompare(a.criadoEm)
      ),
      respostas: [...state.respostas].sort((a, b) =>
        b.criadoEm.localeCompare(a.criadoEm)
      ),
    };
  }

  async uploadExigencia(params: UploadExigenciaParams): Promise<Exigencia> {
    const state = this.readState();
    const now = new Date().toISOString();
    const id = generateId('exigencia');
    const cleanName = sanitizeFileName(params.file.name) || 'arquivo';
    const assetId = `${params.estabId}/${id}_${cleanName}`;

    const blobUrl = URL.createObjectURL(params.file);
    this.localBlobUrls.set(assetId, blobUrl);

    const record: Exigencia = {
      id,
      estabId: params.estabId,
      origem: params.origem,
      numero: params.numero?.trim() || null,
      titulo: params.titulo?.trim() || null,
      arquivoNome: params.file.name,
      arquivoAssetId: assetId,
      arquivoUrl: null,
      textoExtraido: null,
      classificacao: null,
      prazo: params.prazo,
      dataRecebimento: params.dataRecebimento,
      status: 'recebida',
      obs: params.obs?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.exigencias = [record, ...state.exigencias];
    state.storageIndex[assetId] = params.file.size;
    this.writeState(state);
    return record;
  }

  async updateExigenciaMeta(params: UpdateExigenciaMetaParams): Promise<Exigencia> {
    const state = this.readState();
    const idx = state.exigencias.findIndex((e) => e.id === params.id);
    if (idx === -1) throw new Error('Exigência não encontrada.');
    if (state.exigencias[idx].status === 'encerrada') {
      throw new Error('Exigência encerrada não pode ser editada.');
    }

    const updated: Exigencia = {
      ...state.exigencias[idx],
      origem: params.origem,
      numero: params.numero?.trim() || null,
      titulo: params.titulo?.trim() || null,
      prazo: params.prazo,
      dataRecebimento: params.dataRecebimento,
      obs: params.obs?.trim() || null,
      atualizadoEm: new Date().toISOString(),
    };

    state.exigencias[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async setExigenciaStatus(id: string, status: ExigenciaStatus): Promise<Exigencia> {
    const state = this.readState();
    const idx = state.exigencias.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('Exigência não encontrada.');
    assertExigenciaTransition(state.exigencias[idx].status, status);

    const updated: Exigencia = {
      ...state.exigencias[idx],
      status,
      atualizadoEm: new Date().toISOString(),
    };

    state.exigencias[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async createResposta(
    exigenciaId: string,
    input: RespostaInput,
    geradaPor = 'manual'
  ): Promise<Resposta> {
    const state = this.readState();
    if (!input.minuta.trim()) {
      throw new Error('A minuta não pode estar vazia.');
    }
    const exigencia = state.exigencias.find((e) => e.id === exigenciaId);
    if (!exigencia) throw new Error('Exigência não encontrada.');
    if (exigencia.status === 'encerrada') {
      throw new Error('Exigência encerrada não aceita novas minutas.');
    }
    if (exigencia.status === 'respondida') {
      throw new Error(
        'Exigência já respondida não aceita novas minutas. ' +
          'Se o órgão pedir complementação, registre uma nova exigência.'
      );
    }

    const now = new Date().toISOString();
    const record: Resposta = {
      id: generateId('resposta'),
      exigenciaId,
      minuta: input.minuta,
      normasCitadas: input.normasCitadas?.trim() || null,
      planoAcao: input.planoAcao?.trim() || null,
      status: 'rascunho',
      geradaPor,
      aprovadoPor: null,
      aprovadoEm: null,
      enviadoEm: null,
      obs: input.obs?.trim() || null,
      criadoEm: now,
      atualizadoEm: now,
    };

    state.respostas = [record, ...state.respostas];
    this.writeState(state);
    return record;
  }

  async updateRespostaMinuta(id: string, input: RespostaInput): Promise<Resposta> {
    const state = this.readState();
    if (!input.minuta.trim()) {
      throw new Error('A minuta não pode estar vazia.');
    }
    const idx = state.respostas.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Resposta não encontrada.');
    if (!canEditResposta(state.respostas[idx].status)) {
      throw new Error('Só é possível editar a minuta enquanto ela estiver em rascunho.');
    }

    const updated: Resposta = {
      ...state.respostas[idx],
      minuta: input.minuta,
      normasCitadas: input.normasCitadas?.trim() || null,
      planoAcao: input.planoAcao?.trim() || null,
      obs: input.obs?.trim() || null,
      atualizadoEm: new Date().toISOString(),
    };

    state.respostas[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async aprovarResposta(id: string, aprovadoPor: string): Promise<Resposta> {
    const state = this.readState();
    if (!aprovadoPor.trim()) {
      throw new Error('Informe quem aprovou a minuta.');
    }
    const idx = state.respostas.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Resposta não encontrada.');
    assertRespostaTransition(state.respostas[idx].status, 'aprovado');

    const updated: Resposta = {
      ...state.respostas[idx],
      status: 'aprovado',
      aprovadoPor: aprovadoPor.trim(),
      aprovadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };

    state.respostas[idx] = updated;
    this.writeState(state);
    return updated;
  }

  async marcarRespostaEnviada(id: string): Promise<MarcarEnviadaResult> {
    const state = this.readState();
    const idx = state.respostas.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Resposta não encontrada.');
    assertRespostaTransition(state.respostas[idx].status, 'enviado');

    const resposta: Resposta = {
      ...state.respostas[idx],
      status: 'enviado',
      enviadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };
    state.respostas[idx] = resposta;

    let exigencia = state.exigencias.find((e) => e.id === resposta.exigenciaId);
    if (!exigencia) throw new Error('Exigência não encontrada.');
    if (canMarcarExigenciaRespondida(exigencia.status)) {
      exigencia = {
        ...exigencia,
        status: 'respondida',
        atualizadoEm: new Date().toISOString(),
      };
      state.exigencias = state.exigencias.map((e) =>
        e.id === exigencia!.id ? exigencia! : e
      );
    }

    this.writeState(state);
    return { resposta, exigencia };
  }

  async getExigenciaFileUrl(
    exigencia: Exigencia,
    estabNome?: string
  ): Promise<string | null> {
    if (!exigencia.arquivoAssetId) return null;

    const existing = this.localBlobUrls.get(exigencia.arquivoAssetId);
    if (existing) return existing;

    // Arquivos de demonstração (seed): gera uma prévia local como nos anexos.
    const isPdf = (exigencia.arquivoNome ?? '').toLowerCase().endsWith('.pdf');
    if (isPdf) {
      const url = buildSamplePdfBlobUrl(
        exigencia.arquivoNome ?? 'Exigência',
        `${estabNome ?? 'Estabelecimento'} — ${exigencia.numero ?? ''}`,
        exigencia.prazo
          ? `Prazo: ${exigencia.prazo.split('-').reverse().join('/')}`
          : 'Sem prazo registrado'
      );
      this.localBlobUrls.set(exigencia.arquivoAssetId, url);
      return url;
    }

    const imgUrl = buildSampleImageDataUrl(
      exigencia.arquivoNome ?? 'Exigência',
      `${estabNome ?? 'Estabelecimento'} · ${exigencia.numero ?? ''}`
    );
    this.localBlobUrls.set(exigencia.arquivoAssetId, imgUrl);
    return imgUrl;
  }
}
