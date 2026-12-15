export const ESTAB_SITUACOES = [
  'Em diagnóstico',
  'Ativo',
  'Pausado',
  'Encerrado',
] as const;

export type EstabSituacao = (typeof ESTAB_SITUACOES)[number];

export const PASTAS_ANEXOS = [
  '1 · Cadastro e documentos legais',
  '2 · Diagnóstico',
  '3 · Manual de Boas Práticas e POPs',
  '4 · Planilhas de controle',
  '5 · Relatórios de visita',
  '6 · Contrato e proposta',
  '7 · Treinamentos',
  '8 · Rotulagem',
  '9 · Outros',
] as const;

export type PastaAnexo = (typeof PASTAS_ANEXOS)[number];

export const MAX_FILE_SIZE_BYTES = 52_428_800; // 50 MB

// ============================================================================
// EXIGÊNCIAS (módulo SIM — Onda 2)
// Origem e status seguem supabase/migrations/002_onda2_exigencias_respostas.sql.
// ============================================================================

export const EXIGENCIAS_ORIGENS = [
  'SIM',
  'SUSAF',
  'Vigilância Sanitária',
  'MAPA',
  'Outro',
] as const;

export type ExigenciaOrigem = (typeof EXIGENCIAS_ORIGENS)[number];

export const EXIGENCIA_STATUSES = [
  'recebida',
  'em_analise',
  'rascunho_pronto',
  'respondida',
  'encerrada',
] as const;

export type ExigenciaStatus = (typeof EXIGENCIA_STATUSES)[number];

export const RESPOSTA_STATUSES = ['rascunho', 'aprovado', 'enviado'] as const;

export type RespostaStatus = (typeof RESPOSTA_STATUSES)[number];

export interface Exigencia {
  id: string;
  estabId: string;
  origem: ExigenciaOrigem;
  numero: string | null;
  titulo: string | null;
  arquivoNome: string | null;
  arquivoAssetId: string | null;
  arquivoUrl: string | null;
  textoExtraido: string | null;
  classificacao: string | null;
  prazo: string | null; // YYYY-MM-DD
  dataRecebimento: string | null; // YYYY-MM-DD
  status: ExigenciaStatus;
  obs: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ExigenciaInput {
  estabId: string;
  origem: ExigenciaOrigem;
  numero: string | null;
  titulo: string | null;
  prazo: string | null; // YYYY-MM-DD
  dataRecebimento: string | null; // YYYY-MM-DD
  obs: string | null;
}

export interface Resposta {
  id: string;
  exigenciaId: string;
  minuta: string;
  normasCitadas: string | null;
  planoAcao: string | null;
  status: RespostaStatus;
  geradaPor: string;
  aprovadoPor: string | null;
  aprovadoEm: string | null;
  enviadoEm: string | null;
  obs: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface RespostaInput {
  minuta: string;
  normasCitadas: string | null;
  planoAcao: string | null;
  obs: string | null;
}

// Supabase SQL row representations (snake_case) — módulo SIM
export interface ExigenciaRow {
  id: string;
  estab_id: string;
  origem: string;
  numero: string | null;
  titulo: string | null;
  arquivo_nome: string | null;
  arquivo_asset_id: string | null;
  arquivo_url: string | null;
  texto_extraido: string | null;
  classificacao: string | null;
  prazo: string | null;
  data_recebimento: string | null;
  status: string;
  obs: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface RespostaRow {
  id: string;
  exigencia_id: string;
  minuta: string;
  normas_citadas: string | null;
  plano_acao: string | null;
  status: string;
  gerada_por: string;
  aprovado_por: string | null;
  aprovado_em: string | null;
  enviado_em: string | null;
  obs: string | null;
  criado_em: string;
  atualizado_em: string;
}

// ============================================================================
// FINANCEIRO / AGENDA / ROTINA / TEMPO (Onda 2A — CONTRATO §7)
// O número do recibo (`numero`) só é gerado ao marcar como pago (ver
// services/financeiroLogic.ts); os campos do recibo estão "a confirmar com
// o contador" — nenhum recibo real deve ser emitido.
// ============================================================================

export const FINANCEIRO_TIPOS = ['receber', 'pagar'] as const;

export type FinanceiroTipo = (typeof FINANCEIRO_TIPOS)[number];

export interface Financeiro {
  id: string;
  estabId: string;
  tipo: FinanceiroTipo;
  descricao: string;
  valor: number;
  vencimento: string | null; // YYYY-MM-DD
  pago: boolean;
  pagoEm: string | null; // YYYY-MM-DD
  numero: string | null; // ex.: 'REC-2026-0001', null até ser pago
  formaPagamento: string | null;
  cpfCnpjPagador: string | null;
  /** §78: chave de idempotência do recorrente (contrato + competência). */
  origemContratoId?: string | null;
  /** Competência 'YYYY-MM' do lançamento recorrente; null = manual. */
  competencia?: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface FinanceiroInput {
  estabId: string;
  tipo: FinanceiroTipo;
  descricao: string;
  valor: number;
  vencimento: string | null; // YYYY-MM-DD
  formaPagamento: string | null;
  cpfCnpjPagador: string | null;
  origemContratoId?: string | null;
  competencia?: string | null;
}

export interface FinanceiroRow {
  id: string;
  estab_id: string;
  tipo: string;
  descricao: string;
  valor: number;
  vencimento: string | null;
  pago: boolean;
  pago_em: string | null;
  numero: string | null;
  forma_pagamento: string | null;
  cpf_cnpj_pagador: string | null;
  /** Colunas da migração 040; ausentes antes dela (fallback). */
  contrato_id?: string | null;
  competencia?: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface Agenda {
  id: string;
  titulo: string;
  dia: string; // YYYY-MM-DD
  inicio: string | null; // HH:MM
  fim: string | null; // HH:MM
  area: string | null;
  obs: string | null;
  feito: boolean;
  rotinaId: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AgendaInput {
  titulo: string;
  dia: string; // YYYY-MM-DD
  inicio: string | null; // HH:MM
  fim: string | null; // HH:MM
  area: string | null;
  obs: string | null;
  feito: boolean;
  rotinaId: string | null;
}

export interface AgendaRow {
  id: string;
  titulo: string;
  dia: string;
  inicio: string | null;
  fim: string | null;
  area: string | null;
  obs: string | null;
  feito: boolean;
  rotina_id: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface Rotina {
  id: string;
  titulo: string;
  inicio: string | null; // HH:MM
  area: string | null;
  obs: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface RotinaInput {
  titulo: string;
  inicio: string | null; // HH:MM
  area: string | null;
  obs: string | null;
}

export interface RotinaRow {
  id: string;
  titulo: string;
  inicio: string | null;
  area: string | null;
  obs: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface Tempo {
  id: string;
  estabId: string;
  data: string; // YYYY-MM-DD
  atividade: string;
  horas: number;
  km: number;
  valor: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface TempoInput {
  estabId: string;
  data: string; // YYYY-MM-DD
  atividade: string;
  horas: number;
  km: number;
  valor: number;
}

export interface TempoRow {
  id: string;
  estab_id: string;
  data: string;
  atividade: string;
  horas: number;
  km: number;
  valor: number;
  criado_em: string;
  atualizado_em: string;
}

export interface ContadoresRow {
  id: string;
  n: number;
  criado_em: string;
  atualizado_em: string;
}

// ============================================================================
// MODELOS / DOCS / VERSÕES / CASOS / ARTS / PACS (Onda 2B — CONTRATO §7)
// Modelos já existem no banco desde a Onda 1 (migração 003, importação v17);
// os tipos aqui espelham as colunas da tabela `modelos`.
// Casos técnicos NUNCA registram nome de cliente (CONTRATO §3 regra 6).
// ART: `numero` fica null enquanto rascunho — o número só existe depois
// de emitida, preenchido pela RT; nunca inventar número de ART.
// PAC: `numero` é o número interno do procedimento (ex.: 'PAC 01').
// ============================================================================

export interface Modelo {
  id: string;
  titulo: string;
  categoria: string | null;
  corpo: string | null;
  pastaPadrao: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ModeloRow {
  id: string;
  titulo: string;
  categoria: string | null;
  corpo: string | null;
  pasta_padrao: string | null;
  criado_em: string;
  atualizado_em: string;
}

export const DOC_STATUSES = ['rascunho', 'final'] as const;

export type DocStatus = (typeof DOC_STATUSES)[number];

export interface Doc {
  id: string;
  estabId: string;
  modeloId: string | null; // null quando o documento é avulso, sem modelo
  titulo: string;
  corpo: string | null;
  versao: number;
  status: DocStatus;
  criadoEm: string;
  atualizadoEm: string;
}

export interface DocInput {
  estabId: string;
  modeloId: string | null;
  titulo: string;
  corpo: string | null;
  status: DocStatus;
}

export interface DocRow {
  id: string;
  estab_id: string;
  modelo_id: string | null;
  titulo: string;
  corpo: string | null;
  versao: number;
  status: string;
  criado_em: string;
  atualizado_em: string;
}

export interface Versao {
  id: string;
  docId: string;
  versao: number;
  titulo: string | null;
  corpo: string | null;
  salvoEm: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface VersaoRow {
  id: string;
  doc_id: string;
  versao: number;
  titulo: string | null;
  corpo: string | null;
  salvo_em: string;
  criado_em: string;
  atualizado_em: string;
}

export const CASO_STATUSES = ['aberto', 'em_andamento', 'resolvido'] as const;

export type CasoStatus = (typeof CASO_STATUSES)[number];

// Onda §59 — RNC inteligente: classificação do desvio e criticidade do
// caso técnico (base GLOBAL, sem cliente — CONTRATO §3 regra 6: nunca
// `estabId` em Caso). `produto` é texto livre genérico (NÃO FK);
// `pacNumero` é texto (ex.: 'PAC 13', NÃO FK — a resolução PAC por
// (estabId, numero) acontece no contexto do cliente, na exibição);
// `normaSlug` é o slug do `monitor` (NÃO FK); `pacTitulo` é
// desnormalizado para exibição. `porques` tem no máximo 5 itens e a
// ordem é a ordem da pergunta; [] = não investigado.
export const TIPOS_DESVIO = [
  'temperatura',
  'higiene_pessoal',
  'higienizacao',
  'controle_pragas',
  'rastreabilidade',
  'rotulagem',
  'documentacao',
  'estrutura',
  'agua',
  'residuos',
  'fornecedor',
  'processo',
  'outro',
] as const;

export type TipoDesvio = (typeof TIPOS_DESVIO)[number];

export const TIPO_DESVIO_LABEL: Record<TipoDesvio, string> = {
  temperatura: 'Temperatura',
  higiene_pessoal: 'Higiene pessoal',
  higienizacao: 'Higienização',
  controle_pragas: 'Controle de pragas',
  rastreabilidade: 'Rastreabilidade',
  rotulagem: 'Rotulagem',
  documentacao: 'Documentação',
  estrutura: 'Estrutura',
  agua: 'Água',
  residuos: 'Resíduos',
  fornecedor: 'Fornecedor',
  processo: 'Processo',
  outro: 'Outro',
};

export const CRITICIDADES = ['baixa', 'media', 'alta', 'critica'] as const;

export type Criticidade = (typeof CRITICIDADES)[number];

export const CRITICIDADE_LABEL: Record<Criticidade, string> = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  critica: 'Crítica',
};

export interface Caso {
  id: string;
  problema: string;
  setor: string | null;
  solucao: string | null;
  status: CasoStatus;
  // Onda §59 — opcionais no tipo porque o seed demo (demoData.ts, que
  // não se edita nesta onda) e linhas antigas não os têm; a leitura
  // normaliza para null/[] (ver `normalizarCaso` em mappers.ts).
  tipoDesvio?: TipoDesvio | null;
  criticidade?: Criticidade | null;
  produto?: string | null;
  pacNumero?: string | null;
  pacTitulo?: string | null;
  normaSlug?: string | null;
  porques?: string[];
  causaRaiz?: string | null;
  prazoVerificacao?: string | null; // YYYY-MM-DD — nasce quando a solução é registrada
  criadoEm: string;
  atualizadoEm: string;
}

export interface CasoInput {
  problema: string;
  setor: string | null;
  solucao: string | null;
  status: CasoStatus;
  tipoDesvio?: TipoDesvio | null;
  criticidade?: Criticidade | null;
  produto?: string | null;
  pacNumero?: string | null;
  pacTitulo?: string | null;
  normaSlug?: string | null;
  porques?: string[];
  causaRaiz?: string | null;
  prazoVerificacao?: string | null; // YYYY-MM-DD
}

export interface CasoRow {
  id: string;
  problema: string;
  setor: string | null;
  solucao: string | null;
  status: string;
  tipo_desvio: string | null;
  criticidade: string | null;
  produto: string | null;
  pac_numero: string | null;
  pac_titulo: string | null;
  norma_slug: string | null;
  porques: string[] | null;
  causa_raiz: string | null;
  prazo_verificacao: string | null;
  criado_em: string;
  atualizado_em: string;
}

// Onda §59 — Verificação de eficácia (tabela `verificacoes_eficacia`).
// NÃO confundir com `verificacoes` (log de verificação de fontes de
// normas, migração 007). Várias por caso são permitidas; a mais recente
// decide. O estado pendente é DERIVADO, não armazenado — ver
// `statusEficacia` em app/src/services/similaridadeRnc.ts.
export const VERIFICACAO_EFICACIA_RESULTADOS = [
  'eficaz',
  'ineficaz',
  'reincidiu',
] as const;

export type VerificacaoEficaciaResultado =
  (typeof VERIFICACAO_EFICACIA_RESULTADOS)[number];

export interface VerificacaoEficacia {
  id: string;
  casoId: string; // FK casos, on delete restrict
  verificadoEm: string; // YYYY-MM-DD
  resultado: VerificacaoEficaciaResultado;
  obs: string | null;
  por: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface VerificacaoEficaciaInput {
  casoId: string;
  verificadoEm: string; // YYYY-MM-DD
  resultado: VerificacaoEficaciaResultado;
  obs?: string | null;
  por?: string | null;
}

export interface VerificacaoEficaciaRow {
  id: string;
  caso_id: string;
  verificado_em: string;
  resultado: string;
  obs: string | null;
  por: string | null;
  criado_em: string;
  atualizado_em: string;
}

// Onda §59 — Biblioteca de perigos (tabela `perigos`). A onda §64
// preenche a biblioteca com achados verificados: cada ficha carrega a
// referência científica e/ou a fonte oficial que sustenta o conteúdo.
// `limite` é string, não número: limites são qualitativos
// (ex.: "ausência em 25 g"). Limite legal só entra com norma, artigo
// e URL oficial conferidos.
// ATENÇÃO: a IN MAPA 21/2017 está REVOGADA pela Portaria SDA/MAPA
// 1.712/2026 — nunca citar limites dela.
export const PERIGO_CATEGORIAS = [
  'biologico',
  'quimico',
  'fisico',
  'alergenico',
] as const;

export type PerigoCategoria = (typeof PERIGO_CATEGORIAS)[number];

export const PERIGO_CATEGORIA_LABEL: Record<PerigoCategoria, string> = {
  biologico: 'Biológico',
  quimico: 'Químico',
  fisico: 'Físico',
  alergenico: 'Alergênico',
};

export interface PerigoLimite {
  parametro: string;
  limite: string; // texto qualitativo, ex.: "ausência em 25 g"
  unidade: string | null;
  normaSlug: string | null;
  // Onda §64 — proveniência do limite (opcional p/ registros antigos).
  norma?: string | null;
  artigo?: string | null;
  fonteUrl?: string | null;
  verificadoEm?: string | null;
  genealogia?: string | null;
}

export const PERIGO_AREAS = [
  'pescado',
  'mercado',
  'carnes',
  'leite',
  'ovos',
  'mel_apicolas',
  'hortifruti',
  'refeicoes_prontas',
  'panificacao',
  'graos_cereais',
  'agua',
  'transversal',
] as const;

export type PerigoArea = (typeof PERIGO_AREAS)[number];

export const PERIGO_AREA_LABEL: Record<PerigoArea, string> = {
  pescado: 'Pescado',
  mercado: 'Mercado / varejo',
  carnes: 'Carnes',
  leite: 'Leite e derivados',
  ovos: 'Ovos',
  mel_apicolas: 'Mel e apícolas',
  hortifruti: 'Hortifruti',
  refeicoes_prontas: 'Refeições prontas',
  panificacao: 'Panificação / confeitaria',
  graos_cereais: 'Grãos e cereais',
  agua: 'Água',
  transversal: 'Transversal',
};

export interface PerigoReferenciaCientifica {
  autores: string;
  ano: number | null;
  titulo: string;
  fonte: string;
  url: string;
  achadoResumo: string | null;
}

export interface PerigoFonteOficial {
  titulo: string;
  orgao: string | null;
  ano: number | null;
  url: string | null;
  uso: string | null;
}

export interface Perigo {
  id: string;
  nome: string;
  categoria: PerigoCategoria;
  ondeAparece: string | null;
  setores: string[];
  limitesLegais: PerigoLimite[];
  parametrosLaudo: PerigoLimite[];
  controles: string | null;
  referenciasCientificas: PerigoReferenciaCientifica[];
  fontesOficiais: PerigoFonteOficial[];
  // Onda §64 — vínculos de consulta (opcionais p/ registros antigos).
  areas?: PerigoArea[];
  produtosPadraoIds?: string[];
  pacTemas?: string[];
  observacao?: string | null;
  // Onda §65 — marcador de qualidade/fraude (visão própria na biblioteca).
  qualidadeFraude?: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface PerigoInput {
  nome: string;
  categoria: PerigoCategoria;
  ondeAparece?: string | null;
  setores?: string[];
  limitesLegais?: PerigoLimite[];
  parametrosLaudo?: PerigoLimite[];
  controles?: string | null;
  referenciasCientificas?: PerigoReferenciaCientifica[];
  fontesOficiais?: PerigoFonteOficial[];
  areas?: PerigoArea[];
  produtosPadraoIds?: string[];
  pacTemas?: string[];
  observacao?: string | null;
  qualidadeFraude?: boolean;
}

export interface PerigoRow {
  id: string;
  nome: string;
  categoria: string;
  onde_aparece: string | null;
  setores: string[] | null;
  limites_legais: PerigoLimite[] | null;
  parametros_laudo: PerigoLimite[] | null;
  controles: string | null;
  // JSONB: objetos estruturados (§64) ou strings (registros antigos).
  referencias_cientificas: unknown[] | null;
  fontes_oficiais: unknown[] | null;
  // Colunas da migração 030 — ausentes em bancos pré-§64.
  areas?: string[] | null;
  produtos_padrao_ids?: string[] | null;
  pac_temas?: string[] | null;
  observacao?: string | null;
  // Coluna da migração 031 — ausente em bancos pré-§65.
  qualidade_fraude?: boolean | null;
  criado_em: string;
  atualizado_em: string;
}

export const ART_STATUSES = [
  'rascunho',
  'aguardando_homologacao',
  'emitida',
  'vencida',
  'baixada',
  'cancelada',
] as const;

export type ArtStatus = (typeof ART_STATUSES)[number];

// Tipos de ART — Res. CFMV nº 1.562/2023, art. 2º, VI–XI (modalidades de
// RT/ART). O sistema é só registro/controle: o cadastro da ART é no Siscad.
export const ART_TIPOS = [
  'estabelecimento',
  'eventos',
  'emissao_documento',
  'proprietario',
  'servico_setor',
  'suplencia',
] as const;

export type ArtTipo = (typeof ART_TIPOS)[number];

export const ART_TIPO_LABEL: Record<ArtTipo, string> = {
  estabelecimento: 'Estabelecimento',
  eventos: 'Eventos',
  emissao_documento: 'Emissão de documento',
  proprietario: 'Proprietário',
  servico_setor: 'Serviço / Setor',
  suplencia: 'Suplência',
};

export const ART_TAXA_STATUSES = ['aguardando_boleto', 'paga', 'isenta'] as const;

export type ArtTaxaStatus = (typeof ART_TAXA_STATUSES)[number];

export const ART_TAXA_STATUS_LABEL: Record<ArtTaxaStatus, string> = {
  aguardando_boleto: 'Aguardando boleto',
  paga: 'Paga',
  isenta: 'Isenta',
};

// Motivo da baixa/cancelamento — Res. CFMV nº 1.562/2023, art. 19
// (cancelamento com motivo obrigatório).
export const ART_MOTIVOS_BAIXA = ['conclusao', 'distrato', 'substituicao', 'outro'] as const;

export type ArtMotivoBaixa = (typeof ART_MOTIVOS_BAIXA)[number];

export const ART_MOTIVO_BAIXA_LABEL: Record<ArtMotivoBaixa, string> = {
  conclusao: 'Conclusão',
  distrato: 'Distrato',
  substituicao: 'Substituição',
  outro: 'Outro',
};

export interface Art {
  id: string;
  estabId: string | null; // null quando o tomador não é um cliente cadastrado
  tomadorNome: string | null; // tomador sem estabelecimento (nome + CPF/CNPJ)
  tomadorCpfCnpj: string | null;
  numero: string | null; // null enquanto rascunho; preenchido pela RT
  tipoArt: ArtTipo; // Res. CFMV 1.562/2023, art. 2º, VI–XI
  subtipo: string | null; // só p/ servico_setor e emissao_documento
  artTitularNumero: string | null; // nº da ART do titular — só p/ suplência
  ramoAtividade: string | null; // texto livre
  atividade: string; // detalhamento da atuação — texto livre
  dataInicio: string | null; // YYYY-MM-DD — início da vigência
  dataEmissao: string | null; // YYYY-MM-DD
  dataValidade: string | null; // YYYY-MM-DD — fim da vigência (máx. 12 meses)
  dataHomologacao: string | null; // YYYY-MM-DD — homologação após pagamento (art. 15)
  localAtuacao: string | null; // só quando diferente do endereço do cliente
  cargaHoraria: string | null; // texto livre (ex.: "20 h/semana")
  remuneracao: number | null; // dado interno — NÃO aparece na listagem
  taxaValor: number | null; // valor da taxa da ART (nunca afirmar valor do CRMV-RS)
  taxaStatus: ArtTaxaStatus | null;
  taxaPagamentoEm: string | null; // YYYY-MM-DD
  status: ArtStatus;
  motivoBaixa: ArtMotivoBaixa | null; // obrigatório p/ baixada/cancelada
  dataBaixa: string | null; // YYYY-MM-DD
  renovacaoDeId: string | null; // ART anterior renovada por esta (art. 17)
  anexoId: string | null; // PDF homologado vinculado (anexos) — sem novo upload
  obs: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ArtInput {
  estabId: string | null;
  tomadorNome: string | null;
  tomadorCpfCnpj: string | null;
  numero: string | null;
  tipoArt: ArtTipo;
  subtipo: string | null;
  artTitularNumero: string | null;
  ramoAtividade: string | null;
  atividade: string;
  dataInicio: string | null; // YYYY-MM-DD
  dataEmissao: string | null; // YYYY-MM-DD
  dataValidade: string | null; // YYYY-MM-DD
  dataHomologacao: string | null; // YYYY-MM-DD
  localAtuacao: string | null;
  cargaHoraria: string | null;
  remuneracao: number | null;
  taxaValor: number | null;
  taxaStatus: ArtTaxaStatus | null;
  taxaPagamentoEm: string | null; // YYYY-MM-DD
  status: ArtStatus;
  motivoBaixa: ArtMotivoBaixa | null;
  dataBaixa: string | null; // YYYY-MM-DD
  renovacaoDeId: string | null;
  anexoId: string | null;
  obs: string | null;
}

export interface ArtRow {
  id: string;
  estab_id: string | null;
  tomador_nome: string | null;
  tomador_cpf_cnpj: string | null;
  numero: string | null;
  tipo_art: string;
  subtipo: string | null;
  art_titular_numero: string | null;
  ramo_atividade: string | null;
  atividade: string;
  data_inicio: string | null;
  data_emissao: string | null;
  data_validade: string | null;
  data_homologacao: string | null;
  local_atuacao: string | null;
  carga_horaria: string | null;
  remuneracao: number | null;
  taxa_valor: number | null;
  taxa_status: string | null;
  taxa_pagamento_em: string | null;
  status: string;
  motivo_baixa: string | null;
  data_baixa: string | null;
  renovacao_de_id: string | null;
  anexo_id: string | null;
  obs: string | null;
  criado_em: string;
  atualizado_em: string;
}

export const PAC_STATUSES = ['vigente', 'em_revisao', 'desatualizado'] as const;

export type PacStatus = (typeof PAC_STATUSES)[number];

export interface Pac {
  id: string;
  estabId: string;
  numero: string; // ex.: 'PAC 01'
  titulo: string;
  descricao: string | null; // objetivo do procedimento (rótulo "Objetivo" no modal)
  versao: string | null; // revisão — ex.: '00' (convenção da RT, não "1.0")
  status: PacStatus;
  dataRevisao: string | null; // YYYY-MM-DD
  dataElaboracao: string | null; // YYYY-MM-DD — "Estabelecido em" dos PACs reais
  frequenciaMonitoramento: string | null; // texto livre (ex.: "Diário")
  frequenciaVerificacao: string | null; // texto livre (ex.: "Mensal")
  responsavelMonitoramento: string | null;
  campoAplicacao: string | null; // escopo do procedimento
  prazoArquivamentoMeses: number | null; // default 12 — registros guardados ≥ 1 ano
  anexoId: string | null; // documento do PAC vinculado (anexos) — sem novo upload
  criadoEm: string;
  atualizadoEm: string;
}

export interface PacInput {
  estabId: string;
  numero: string;
  titulo: string;
  descricao: string | null;
  versao: string | null;
  status: PacStatus;
  dataRevisao: string | null; // YYYY-MM-DD
  dataElaboracao: string | null; // YYYY-MM-DD
  frequenciaMonitoramento: string | null;
  frequenciaVerificacao: string | null;
  responsavelMonitoramento: string | null;
  campoAplicacao: string | null;
  prazoArquivamentoMeses: number | null;
  anexoId: string | null;
}

export interface PacRow {
  id: string;
  estab_id: string;
  numero: string;
  titulo: string;
  descricao: string | null;
  versao: string | null;
  status: string;
  data_revisao: string | null;
  data_elaboracao: string | null;
  frequencia_monitoramento: string | null;
  frequencia_verificacao: string | null;
  responsavel_monitoramento: string | null;
  campo_aplicacao: string | null;
  prazo_arquivamento_meses: number | null;
  anexo_id: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface Estab {
  id: string;
  nome: string;
  razao: string | null;
  cnpj: string | null;
  segmento: string | null;
  cidade: string | null;
  endereco: string | null;
  responsavel: string | null;
  contato: string | null;
  situacao: EstabSituacao;
  arquivado: boolean;
  arquivadoEm: string | null;
  obs: string | null;
  // Onda §76 (A7) — cadastro estruturado (migração 039, colunas novas
  // em `estab`). Opcionais no tipo: registros antigos/demo sem os
  // campos leem como null no mapper; nada é inventado.
  alvaraNumero?: string | null;
  alvaraValidade?: string | null; // YYYY-MM-DD — gera alerta derivado
  inspecaoTipo?: string | null; // SIM | SIE | SIF | SISBI | outro texto
  inspecaoNumero?: string | null;
  cnaePrincipal?: string | null;
  responsavelLegal?: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface EstabInput {
  nome: string;
  razao: string | null;
  cnpj: string | null;
  segmento: string | null;
  cidade: string | null;
  endereco: string | null;
  responsavel: string | null;
  contato: string | null;
  situacao: EstabSituacao;
  obs: string | null;
  // §76 (A7) — ver Estab.
  alvaraNumero?: string | null;
  alvaraValidade?: string | null;
  inspecaoTipo?: string | null;
  inspecaoNumero?: string | null;
  cnaePrincipal?: string | null;
  responsavelLegal?: string | null;
}

export interface Anexo {
  id: string;
  estabId: string;
  visitaId: string | null;
  pasta: string;
  nome: string;
  tipo: string | null;
  tamanho: number;
  assetId: string;
  url: string | null;
  validade: string | null; // YYYY-MM-DD
  obs: string | null;
  enviadoEm: string;
  criadoEm: string;
  atualizadoEm: string;
}

export type ChecklistStatus = 'tem' | 'falta' | 'n.a.' | 'a_conferir';

export interface ChecklistItem {
  id: string; // estabId__key
  estabId: string;
  key: string;
  status: ChecklistStatus;
  anexoId: string | null;
  validade: string | null; // YYYY-MM-DD
  // Onda classificação (CONTRATO §3 regra 1; DECISOES-ONDA2 §29 Q7):
  // de onde veio o "tem" — automático (4 checagens) ou confirmado pela RT —
  // e quando / de qual arquivo, para auditoria. Null enquanto
  // "falta"/"n.a."/"a_conferir" (não avaliado).
  origemTem: OrigemTem | null;
  temEm: string | null;
  temArquivoId: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface CatDocDefinition {
  key: string;
  ordem: number;
  titulo: string;
  categoria: string;
  pastaPadrao: PastaAnexo;
  temValidade: boolean;
  palavrasChave: string[];
  // Onda classificação: frases que identificam o tipo de documento no
  // CONTEÚDO (nunca no nome do arquivo). Ver classificacaoLogic.ts.
  marcadoresFortes?: string[];
}

export const VISITA_TIPOS = [
  'Rotina',
  'Diagnóstico',
  'Reinspeção',
  'Acompanhamento de fiscalização',
  'Treinamento',
] as const;

export type VisitaTipo = (typeof VISITA_TIPOS)[number];

export const VISITA_STATUSES = ['Rascunho', 'Concluída'] as const;
export type VisitaStatus = (typeof VISITA_STATUSES)[number];

// Auditoria de UX (A11, 10/12/2026): 'NE' = não avaliado — item novo
// nasce sem avaliação; a conformidade só conta itens avaliados
// (C/NC). 'NA' continua sendo "não se aplica" (avaliado e descartado).
export type VisitaItemSituacao = 'C' | 'NC' | 'NA' | 'NE';

export interface VisitaItem {
  id: string;
  setor: string;
  descricao: string;
  situacao: VisitaItemSituacao;
  obs: string | null;
}

// Onda 3 (12/12/2026) — ciclo de evidência do plano de ação de TODA
// NC de visita (simples ou RNC formal, com ou sem caso técnico):
// aberta → em andamento → aguardando evidência → aguardando
// verificação → verificada eficaz | não eficaz (reabre p/ em
// andamento). Vive no JSONB `visitas.ncs` — SEM migração SQL.
// Legado sem `planoStatus`: o status é derivado na leitura
// (planoAcaoLogic.statusEfetivoPlano) e nunca inventa evidência nem
// verificação que não foi registrada.
export const PLANO_ACAO_STATUS = [
  'aberta',
  'em-andamento',
  'aguardando-evidencia',
  'aguardando-verificacao',
  'verificada-eficaz',
  'nao-eficaz',
] as const;
export type PlanoAcaoStatus = (typeof PLANO_ACAO_STATUS)[number];
export const PLANO_ACAO_STATUS_LABEL: Record<PlanoAcaoStatus, string> = {
  aberta: 'Aberta',
  'em-andamento': 'Em andamento',
  'aguardando-evidencia': 'Aguardando evidência',
  'aguardando-verificacao': 'Aguardando verificação',
  'verificada-eficaz': 'Verificada eficaz',
  'nao-eficaz': 'Não eficaz',
};

/** Trilha auditável das transições do plano de ação (JSONB). */
export interface PlanoAcaoHistoricoItem {
  em: string; // YYYY-MM-DD
  de: PlanoAcaoStatus | null;
  para: PlanoAcaoStatus;
  nota?: string | null;
}

/**
 * NC 5W2H automática (13/12/2026): plano estruturado da NC, gerado
 * sozinho ao nascer a NC (checklist, NC avulsa, achado de auditoria)
 * a partir do que já foi registrado — descrição, setor, ação, prazo,
 * responsável, criticidade e causa raiz. Vive no JSONB `visitas.ncs`,
 * sem migração SQL. `como` (método) e `quantoCusta` (custo) NUNCA são
 * inventados: nascem null como pendência explícita ("a definir" /
 * "a estimar") até a RT preencher. `origem: 'automatico'` marca o
 * rascunho gerado; qualquer edição manual de campo do 5W2H vira
 * 'manual' e a geração automática nunca sobrescreve campo preenchido.
 * `quando` espelha `prazo`, `oQue` espelha `acaoCorretiva` e `quem`
 * espelha `responsavel` (sincronizados na edição — fonte única é a NC).
 */
export interface NcPlano5w2h {
  oQue: string | null;
  porQue: string | null;
  onde: string | null;
  quando: string | null; // YYYY-MM-DD
  quem: string | null;
  como: string | null;
  quantoCusta: number | null; // R$; null = a estimar (0 = sem custo)
  origem?: 'automatico' | 'manual' | null;
  geradoEm?: string | null; // YYYY-MM-DD da geração automática
}

/**
 * Assinatura/recusa da visita (13/12/2026): registro de ciência do
 * estabelecimento no relatório de visita. `assinada` = responsável
 * assinou; `recusada` = recusou assinar (nome de quem recusou +
 * motivo obrigatórios, testemunha recomendada); `ausente` = ninguém
 * responsável presente para assinar (motivo obrigatório). Ausência do
 * campo (null) = não registrado — nunca presumir assinatura.
 * Persistência: coluna JSONB `visitas.assinatura` (migração 059
 * guardada); sem a coluna, registrar assinatura falha com erro claro
 * em vez de perder o registro em silêncio.
 */
export const VISITA_ASSINATURA_SITUACOES = [
  'assinada',
  'recusada',
  'ausente',
] as const;
export type VisitaAssinaturaSituacao =
  (typeof VISITA_ASSINATURA_SITUACOES)[number];
export const VISITA_ASSINATURA_LABEL: Record<VisitaAssinaturaSituacao, string> = {
  assinada: 'Assinada',
  recusada: 'Assinatura recusada',
  ausente: 'Responsável ausente',
};

export interface VisitaAssinatura {
  situacao: VisitaAssinaturaSituacao;
  /** Quem assinou/recusou (obrigatório em assinada/recusada). */
  nome: string | null;
  cargo: string | null;
  em: string; // YYYY-MM-DD
  /** Motivo da recusa/ausência (obrigatório em recusada/ausente). */
  motivo: string | null;
  testemunha: string | null;
  /** Quem registrou (RT). */
  registradoPor: string | null;
}

export interface VisitaNc {
  id: string;
  setor: string;
  descricao: string;
  acaoCorretiva: string;
  prazo: string | null; // YYYY-MM-DD
  responsavel: string | null;
  // Onda §59 — RNC inteligente (vive no JSONB `visitas.ncs`, sem
  // migração SQL). `casoId` null = NC sem caso global. O fechamento
  // pelo caso continua DERIVADO (verificação eficaz do caso vinculado
  // na data da visita ou depois); a Onda 3 soma o ciclo próprio do
  // plano de ação abaixo, que vale também sem caso.
  // Campos novos opcionais no tipo porque NCs antigas (seed demo e
  // JSONB já gravado) não os têm; a leitura normaliza
  // (`normalizarNc` em mappers.ts): criticidade 'media', resto null/[].
  // `prazoVerificacao` é o override do prazo derivado
  // (reagendar +7 dias); null = derivado de `prazo` + criticidade.
  casoId?: string | null;
  criticidade?: Criticidade;
  causaRaiz?: string | null;
  porques?: string[];
  evidenciaCausaRaiz?: string | null;
  prazoVerificacao?: string | null; // YYYY-MM-DD
  // Onda §59 — `origemAcao` registra de onde veio a ação corretiva
  // quando copiada de um caso semelhante ("baseado no caso: …");
  // `causaRaizParcial` marca a cadeia salva por "Completar depois".
  origemAcao?: string | null;
  causaRaizParcial?: boolean;
  // Onda §62 — NC digitada uma vez só + RNC única (§61d): `itemId`
  // vincula a NC ao item do checklist que a gerou (null = NC avulsa
  // ou legada, casada por descrição); `exigeRnc` distingue "NC
  // simples" (false/ausente) de "RNC formal aberta" (true). Vivem no
  // JSONB `visitas.ncs`, sem migração SQL; `normalizarNc` preenche os
  // defaults (itemId null, exigeRnc false) na leitura.
  itemId?: string | null;
  exigeRnc?: boolean;
  // Onda 3 — ciclo de evidência do plano de ação (JSONB, sem
  // migração). `evidenciaPlano` descreve a prova da correção (o que
  // foi visto/arquivado); `evidenciaAnexoId` aponta o anexo do dossiê
  // quando houver; `evidenciaEm` é quando a evidência foi registrada.
  // `verificadoEm/Por/Obs` registram a verificação da RT — sem
  // evidência não há "verificada eficaz" (planoAcaoLogic valida).
  planoStatus?: PlanoAcaoStatus | null;
  evidenciaPlano?: string | null;
  evidenciaAnexoId?: string | null;
  evidenciaEm?: string | null; // YYYY-MM-DD
  verificadoEm?: string | null; // YYYY-MM-DD
  verificadoPor?: string | null;
  verificacaoObs?: string | null;
  historicoPlano?: PlanoAcaoHistoricoItem[];
  // NC 5W2H automática (JSONB, sem migração): null/ausente = NC
  // legada ainda sem plano 5W2H (botão gera/completa no card).
  plano5w2h?: NcPlano5w2h | null;
}

export type TempOperador = '<=' | '>=';

export interface TempReferenciaLocal {
  id: string;
  local: string;
  operador: TempOperador;
  limiteRef: number | null;
  normaOrigem: string | null;
  confirmada: boolean;
  criadoEm?: string;
  atualizadoEm?: string;
}

/**
 * Contract Rules 3.2 & 3.7:
 * Single measured value field (`valorMedido`) per point/equipment,
 * compared against registered local reference limit (`limiteRef`, `operador`)
 * with origin standard (`normaOrigem`). No min/max entry fields.
 * While `confirmada` is false, or `limiteRef` / `normaOrigem` is empty or marked "a conferir",
 * `conforme` stays `null` (rendered as "A conferir").
 */
export interface VisitaTemp {
  id: string;
  local: string;
  valorMedido: number;
  operador: TempOperador;
  limiteRef: number | null;
  normaOrigem: string | null;
  confirmada?: boolean;
  conforme: boolean | null;
  obs: string | null;
}

export interface Visita {
  id: string;
  estabId: string;
  data: string; // YYYY-MM-DD
  tipo: string;
  status: VisitaStatus;
  itens: VisitaItem[];
  nc: number;
  ncs: VisitaNc[];
  temps: VisitaTemp[];
  setores: string[];
  obs: string | null;
  pct: number;
  // Assinatura/recusa/ausência registrada (migração 059); null =
  // não registrado. Opcional no tipo: visita legada/demo sem o campo.
  assinatura?: VisitaAssinatura | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface VisitaInput {
  estabId: string;
  data: string; // YYYY-MM-DD
  tipo: string;
  status: VisitaStatus;
  itens: VisitaItem[];
  nc: number;
  ncs: VisitaNc[];
  temps: VisitaTemp[];
  setores: string[];
  obs: string | null;
  pct: number;
  /**
   * undefined = não mexer na assinatura gravada (update parcial, ex.:
   * atualizar uma NC); null = limpar/não registrada; objeto = gravar.
   */
  assinatura?: VisitaAssinatura | null;
}

// Supabase SQL row representations (snake_case)
export interface EstabRow {
  id: string;
  nome: string;
  razao: string | null;
  cnpj: string | null;
  segmento: string | null;
  cidade: string | null;
  endereco: string | null;
  responsavel: string | null;
  contato: string | null;
  situacao: EstabSituacao;
  arquivado: boolean;
  arquivado_em: string | null;
  obs: string | null;
  // §76 (A7, migração 039) — opcionais: linha antiga sem as colunas.
  alvara_numero?: string | null;
  alvara_validade?: string | null;
  inspecao_tipo?: string | null;
  inspecao_numero?: string | null;
  cnae_principal?: string | null;
  responsavel_legal?: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface AnexoRow {
  id: string;
  estab_id: string;
  visita_id: string | null;
  pasta: string;
  nome: string;
  tipo: string | null;
  tamanho: number;
  asset_id: string;
  url: string | null;
  validade: string | null;
  obs: string | null;
  enviado_em: string;
  criado_em: string;
  atualizado_em: string;
}

export interface ChecklistRow {
  id: string;
  estab_id: string;
  key: string;
  status: ChecklistStatus;
  anexo_id: string | null;
  validade: string | null;
  origem_tem: OrigemTem | null;
  tem_em: string | null;
  tem_arquivo_id: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface VisitaRow {
  id: string;
  estab_id: string;
  data: string;
  tipo: string;
  status: VisitaStatus;
  itens: VisitaItem[];
  nc: number;
  ncs: VisitaNc[];
  temps: VisitaTemp[];
  setores: string[];
  obs: string | null;
  pct: number;
  // Migração 059 (guardada): ausente antes de aplicada — o mapper só
  // inclui a chave quando há assinatura registrada, para o insert/
  // update legado continuar funcionando sem a coluna.
  assinatura?: VisitaAssinatura | null;
  criado_em: string;
  atualizado_em: string;
}

export interface ReferenciaTemperaturaRow {
  id: string;
  local: string;
  operador: TempOperador;
  limite_ref: number | string | null;
  norma_origem: string | null;
  confirmada: boolean;
  criado_em: string;
  atualizado_em: string;
}

export interface EstabCnpjConflict {
  incomingId: string;
  incomingNome: string;
  cnpj: string;
  existingId: string;
  existingNome: string;
}

export interface BackupPayload {
  versao?: string;
  exportadoEm?: string;
  origem?: string;
  estab: Estab[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  visitas?: Visita[];
  // §74 (A2/C1): backup v2 — todas as demais coleções carregadas no
  // app (PACs, financeiro, ARTs, produtos, documentos, casos,
  // normas, modelos, exigências, treinamentos...) + contagem por
  // coleção p/ conferência na restauração. Arquivos do Storage NÃO
  // vão no JSON (só metadados em `anexos`) — a tela declara isso.
  colecoes?: Record<string, unknown[]>;
  contagens?: Record<string, number>;
}

export interface StorageObjectSummary {
  name: string;
  size: number;
}

export interface StorageAuditItem {
  anexoId: string;
  estabId: string;
  estabNome: string;
  nome: string;
  assetId: string;
  expectedBytes: number;
  actualBytes: number | null;
  status: 'ok' | 'ausente' | 'divergente';
  legacyBlobPath: boolean;
}

export interface StorageAuditReport {
  checkedAt: string;
  dbCount: number;
  dbTotalBytes: number;
  storageCount: number;
  storageTotalBytes: number;
  matchedCount: number;
  missingCount: number;
  mismatchCount: number;
  orphanStorageFiles: StorageObjectSummary[];
  items: StorageAuditItem[];
}

export type ValidadeStatus = 'vencido' | 'vencendo' | 'em_dia' | 'sem_validade';

export type NavSection =
  | 'inicio'
  | 'clientes'
  | 'visitas'
  | 'calendario'
  | 'exigencias'
  | 'vencimentos'
  | 'financeiro'
  | 'agenda'
  | 'tempo'
  | 'backup';

// ============================================================================
// Onda 2C — Legislação, precificação e portfólio
// CONTRATO (v1.5) §3 regras 5, 7, 9 e 10; §7 (`monitor`, `precos`);
// §8 (lista de normas); §9 (Onda 2C). Tabelas: `monitor` (004),
// `precos` (003), `verificacoes` e `portfolio` (007).
// Regras que estes tipos carregam:
//   - nenhuma norma vira 'vigente' sem fonte oficial (urlFonte
//     preenchida) — ver app/src/services/legislacaoLogic.ts;
//   - `verificacoes.link` é obrigatório quando o resultado é 'mudanca'
//     ou 'falha' — sem link, não entra (CONTRATO §3 regra 9);
//   - portfólio sem nomes de clientes (CONTRATO §3 regras 5 e 6);
//   - precificação é fórmula de gestão (CONTRATO §3 regra 10), com a
//     fórmula da v17 — ver app/src/services/precificacaoLogic.ts.
// ============================================================================

export type MonitorStatus = 'a conferir' | 'vigente' | 'revogada';

// Status da FONTE de uma norma — verificação diária (CONTRATO §3
// regra 9; DECISOES-ONDA2 §29 Q9; migração 012). É o estado da fonte
// oficial, não o estado jurídico da norma (`MonitorStatus`): uma
// norma 'vigente' pode ter a fonte 'atrasada', e uma norma
// 'a conferir' pode ter a fonte 'em_dia'. Calculado do LOG
// `verificacoes` por statusFontePorNorma (legislacaoLogic.ts); a
// coluna `status_fonte` em `monitor` guarda só o último estado
// registrado pelo job.
export type StatusFonte =
  | 'em_dia'
  | 'atrasada'
  | 'sem_verificacao'
  | 'falha'
  | 'sem_fonte'
  | 'mudanca_pendente';

export interface MonitorNorma {
  id: string;
  norma: string;
  urlFonte: string | null;
  hashConteudo: string | null;
  verificadaEm: string | null;
  status: MonitorStatus;
  por: string | null;
  // Verificação diária (migração 012): `ultimaTentativa` é quando o
  // job tentou conferir a fonte pela última vez (mesmo que tenha
  // falhado); `statusFonte` é o último estado registrado pelo job.
  // null = dado de antes da migração 012 → tratar como
  // 'sem_verificacao' (o job ainda não registrou nada para a norma).
  ultimaTentativa: string | null;
  statusFonte: StatusFonte | null;
  // Onda §81 (vigilância): vigência futura + escopo registrados pela RT
  // (migração 042). Opcionais: pré-migração leem null; escopo vazio =
  // incerto, nunca afetado afirmado (quarentena normativa).
  vigenciaInicio?: string | null; // YYYY-MM-DD
  escopoSegmentos?: string | null; // texto, termos separados por vírgula
  escopoJurisdicoes?: string | null;
  resumoMudanca?: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface MonitorNormaRow {
  id: string;
  norma: string;
  url_fonte: string | null;
  hash_conteudo: string | null;
  verificada_em: string | null;
  status: string;
  por: string | null;
  ultima_tentativa: string | null;
  status_fonte: string | null;
  vigencia_inicio?: string | null;
  escopo_segmentos?: string | null;
  escopo_jurisdicoes?: string | null;
  resumo_mudanca?: string | null;
  criado_em: string;
  atualizado_em: string;
}

export type VerificacaoResultado = 'sem_mudanca' | 'mudanca' | 'falha';

export interface Verificacao {
  id: string;
  norma: string;
  resultado: VerificacaoResultado;
  detalhe: string | null;
  link: string | null;
  verificadoEm: string;
  por: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface VerificacaoRow {
  id: string;
  norma: string;
  resultado: string;
  detalhe: string | null;
  link: string | null;
  verificado_em: string;
  por: string | null;
  criado_em: string;
  atualizado_em: string;
}

export type PrecoTipo = 'servico' | 'premissas' | 'premissas_produto';

// Arredondamento do preço de venda do produto — Onda 3B (PLANO-ONDA3
// §3.2; DECISOES-ONDA2 §29, Rodada 5, Q2): NÃO há regra única chumbada
// — o seletor vive em `premissas_produto`. Padrão decidido pela Marci
// em 10/12/2026 ~14:30: preço psicológico ,90 (ex.: R$ 23,12 → R$ 23,90).
export type ArredondamentoProduto = 'exato' | 'proximo-0-50' | 'proximo-1-00' | 'psicologico-90';

export const ARREDONDAMENTOS_PRODUTO = ['exato', 'proximo-0-50', 'proximo-1-00', 'psicologico-90'] as const;

export const ARREDONDAMENTO_PRODUTO_LABEL: Record<ArredondamentoProduto, string> = {
  'exato': 'Centavos exatos',
  'proximo-0-50': 'Próximo R$ 0,50',
  'proximo-1-00': 'Próximo R$ 1,00',
  'psicologico-90': 'Preço psicológico — termina em ,90',
};

export interface Preco {
  id: string;
  tipo: PrecoTipo;
  nome: string | null;
  pacote: string | null;
  th: number | null;
  tdesl: number | null;
  km: number | null;
  tdoc: number | null;
  entrega: string | null;
  hora: number | null;
  horaDesl: number | null;
  horaDoc: number | null;
  margem: number | null;
  imposto: number | null;
  desconto: number | null;
  arredondamento: ArredondamentoProduto | null;
  contato: string | null;
  confirmadas: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface PrecoRow {
  id: string;
  tipo: string;
  nome: string | null;
  pacote: string | null;
  th: number | string | null;
  tdesl: number | string | null;
  km: number | string | null;
  tdoc: number | string | null;
  entrega: string | null;
  hora: number | string | null;
  hora_desl: number | string | null;
  hora_doc: number | string | null;
  margem: number | string | null;
  imposto: number | string | null;
  desconto: number | string | null;
  arredondamento: string | null;
  contato: string | null;
  confirmadas: boolean;
  criado_em: string;
  atualizado_em: string;
}

export interface PortfolioItem {
  id: string;
  titulo: string;
  descricao: string | null;
  area: string | null;
  ordem: number;
  visivel: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface PortfolioItemRow {
  id: string;
  titulo: string;
  descricao: string | null;
  area: string | null;
  ordem: number;
  visivel: boolean;
  criado_em: string;
  atualizado_em: string;
}

// ============================================================================
// Onda 3A — Ficha técnica do produto (insumos, produtos, composição)
// CONTRATO (v1.5) §3 regra 10; §7 (`insumos`, `produtos`); PLANO-ONDA3
// §3.1; DECISOES-ONDA2 §29 (Rodada 5, Q2–Q4). Tabelas: `insumos`,
// `produtos`, `produto_insumos` (migração 009).
// Regras que estes tipos carregam:
//   - a fonte nutricional de cada ingrediente vem do insumo, não é
//     digitada na ficha (CONTRATO §3 regra 10); TBCA/USP é o padrão
//     (Rodada 5, Q4), TACO/UNICAMP é a alternativa;
//   - FC = bruta ÷ líquida (≥ 1) e o custo da ficha usa a quantidade
//     BRUTA (Rodada 5, Q2/Q3 — correção crítica: usar a líquida
//     subestima o CMV) — ver app/src/services/fichaTecnicaLogic.ts;
//   - `insumos.estabId` é null quando o insumo é genérico da RT;
//   - arquivar um produto é mudar `status` para 'arquivada', nunca
//     apagar a ficha (sem DELETE na migração 009).
// ============================================================================

export const INSUMO_UNIDADES = ['g', 'ml', 'un'] as const;

export type InsumoUnidade = (typeof INSUMO_UNIDADES)[number];

export const FONTES_NUTRICIONAIS = ['tbca', 'taco', 'fornecedor', 'outra'] as const;

export type FonteNutricional = (typeof FONTES_NUTRICIONAIS)[number];

export const PRODUTO_STATUSES = ['rascunho', 'final', 'arquivada'] as const;

export type ProdutoStatus = (typeof PRODUTO_STATUSES)[number];

// Categoria do insumo para a validação RTIQ da ficha (adendo §29,
// 10/12/2026 — IN MAPA 4/2000, Anexo III): 'carne' e 'sal' são
// obrigatórios na linguiça; 'cms' (carne mecanicamente separada) é
// proibida; os demais são os opcionais do RTIQ. 'outra' = fora da
// lista do RTIQ; null = ainda sem categoria (não valida).
export const INSUMO_CATEGORIAS = [
  'carne',
  'sal',
  'gordura',
  'agua',
  'proteina',
  'acucar',
  'plasma',
  'aditivo',
  'aroma',
  'especiaria',
  'condimento',
  'cms',
  'outra',
] as const;

export type InsumoCategoria = (typeof INSUMO_CATEGORIAS)[number];

// Tipo de produto para a validação RTIQ da ficha (adendo §29): só
// 'linguica' tem RTIQ implementado na 3A; 'outro' (ou null) não valida.
export const TIPOS_PRODUTO = ['linguica', 'outro'] as const;

export type TipoProduto = (typeof TIPOS_PRODUTO)[number];

/** Subtipo da linguiça para a validação centesimal do RTIQ (Onda 3C):
 *  os limites de umidade/gordura/proteína/cálcio da IN MAPA 4/2000
 *  dependem do subtipo. Só vale quando tipoProduto = 'linguica'. */
export const SUBTIPOS_LINGUICA = ['frescal', 'cozida', 'dessecada'] as const;

export type SubtipoLinguica = (typeof SUBTIPOS_LINGUICA)[number];

/** Tipo especial da linguiça (correção de normas, Rodada 6 —
 *  IN MAPA 4/2000, Anexo III, com a redação da IN SDA 33/2017):
 *  o tipo especial decide duas regras do RTIQ — a toscana é
 *  linguiça frescal (crua), então CMS é sempre proibida nela; e as
 *  proteínas não cárneas são proibidas em toscana, calabresa,
 *  portuguesa, blumenau e colonial. Só vale quando tipoProduto =
 *  'linguica'. 'paio' e 'outra' não têm proibição própria de tipo
 *  especial — valem as regras do subtipo. */
export const TIPOS_ESPECIAIS_LINGUICA = [
  'toscana',
  'calabresa',
  'portuguesa',
  'blumenau',
  'colonial',
  'paio',
  'outra',
] as const;

export type TipoEspecialLinguica = (typeof TIPOS_ESPECIAIS_LINGUICA)[number];

/** Tipos especiais em que a proteína não cárnea agregada é
 *  PROIBIDA (IN SDA 33/2017, art. 1º — subitem 4.1.2 do Anexo III
 *  da IN MAPA 4/2000). Nos demais, o limite é 2,5% como proteína
 *  agregada. */
export const TIPOS_ESPECIAIS_SEM_PROTEINA_NAO_CARNEA: readonly TipoEspecialLinguica[] = [
  'toscana',
  'calabresa',
  'portuguesa',
  'blumenau',
  'colonial',
];

export interface Insumo {
  id: string;
  estabId: string | null; // null quando o insumo é genérico da RT
  nome: string;
  unidade: InsumoUnidade;
  custoUnitario: number; // R$ por unidade (g, ml ou un)
  fornecedor: string | null;
  fonteNutricional: FonteNutricional; // TBCA/USP é o padrão (Q4)
  fonteDetalhe: string | null; // versão da tabela ou identificação da ficha do fornecedor
  categoria: InsumoCategoria | null; // para a validação RTIQ (adendo §29)
  // Onda 3C — composição nutricional (RDC 429/2020 + IN 75/2020):
  // valores por 100 g de parte comestível, vindos da fonte declarada
  // acima (tabela pública ou ficha do fornecedor). `null` = dado
  // ausente na fonte (nunca inventar valor — ver dadosRotulagem.ts).
  nutricao: NutricaoPor100g | null;
  alergenicos: Alergenico[]; // Anexo III da RDC 727/2022 (vazio = nenhum declarado)
  contemGluten: boolean | null; // Lei 10.674/2003 (null = não declarado)
  lactoseMgPor100g: number | null; // mg/100 g — RDC 727/2022, art. 18 (null = não declarado)
  obs: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface InsumoInput {
  estabId: string | null;
  nome: string;
  unidade: InsumoUnidade;
  custoUnitario: number;
  fornecedor: string | null;
  fonteNutricional: FonteNutricional;
  fonteDetalhe: string | null;
  categoria?: InsumoCategoria | null;
  nutricao?: NutricaoPor100g | null;
  alergenicos?: Alergenico[];
  contemGluten?: boolean | null;
  lactoseMgPor100g?: number | null;
  obs: string | null;
}

export interface InsumoRow {
  id: string;
  estab_id: string | null;
  nome: string;
  unidade: string;
  custo_unitario: number | string;
  fornecedor: string | null;
  fonte_nutricional: string;
  fonte_detalhe: string | null;
  categoria: string | null;
  // Onda 3C (migração 013): nutrição achatada por 100 g (numeric,
  // nullable — null = dado ausente na fonte).
  nut_energia_kcal: number | string | null;
  nut_carboidratos: number | string | null;
  nut_acucares_totais: number | string | null;
  nut_acucares_adicionados: number | string | null;
  nut_proteinas: number | string | null;
  nut_gorduras_totais: number | string | null;
  nut_gorduras_saturadas: number | string | null;
  nut_gorduras_trans: number | string | null;
  nut_fibra: number | string | null;
  nut_sodio_mg: number | string | null;
  nut_umidade: number | string | null;
  nut_calcio_mg: number | string | null;
  alergenicos: string[] | null;
  contem_gluten: boolean | null;
  lactose_mg_por_100g: number | string | null;
  obs: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface Produto {
  id: string;
  estabId: string;
  nome: string;
  tipoProduto: TipoProduto | null; // qual RTIQ se aplica (adendo §29)
  descricao: string | null;
  rendimento: number | null; // peso final / nº de porções
  unidadeRendimento: string | null; // o que o rendimento mede (ex.: 'g', 'kg', 'porções')
  status: ProdutoStatus;
  obs: string | null;
  // Onda 3B — custo/preço do produto (PLANO-ONDA3 §3.2; DECISOES-ONDA2
  // §29): custos extras somados ao custo de insumos; `custoCalculado`
  // e `precoSugerido` são o resultado guardado do cálculo
  // (custoProdutoLogic.ts); `precoConfirmado` é o preço final decidido
  // pela RT (null até ela confirmar).
  custoEmbalagem: number;
  custoMaoObra: number;
  custoEnergia: number;
  custoCalculado: number | null;
  precoSugerido: number | null;
  precoConfirmado: number | null;
  // Onda 3C — carimbo/registro do SIM (Q6): texto livre informado
  // pela RT; null até ela preencher. Vai para o rótulo.
  registroSim: string | null;
  // Onda 3C — subtipo da linguiça (frescal/cozida/dessecada) para a
  // validação centesimal do RTIQ; null até ela informar. Só vale
  // quando tipoProduto = 'linguica'.
  linguicaSubtipo: SubtipoLinguica | null;
  // Correção de normas (Rodada 6) — tipo especial da linguiça
  // (toscana, calabresa, portuguesa, blumenau, colonial, paio,
  // outra); null até ela informar. Decide a proibição de CMS na
  // toscana e a proibição de proteína não cárnea nos 5 tipos
  // especiais. Só vale quando tipoProduto = 'linguica'.
  linguicaTipoEspecial: TipoEspecialLinguica | null;
  // Onda §60 (migração 028): vínculo opcional com o catálogo de
  // produtos padrão RIISPOA/RTIQ (`produtos_padrao`). Nunca
  // obrigatório; null = sem produto-padrão / não regulamentado.
  // NÃO preenche `tipoProduto` nem duplica `categoria` (derivada por
  // JOIN com o catálogo). Produtos existentes ficam NULL.
  produtoPadraoId: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ProdutoInput {
  estabId: string;
  nome: string;
  tipoProduto?: TipoProduto | null;
  descricao: string | null;
  rendimento: number | null;
  unidadeRendimento: string | null;
  status: ProdutoStatus;
  obs: string | null;
  custoEmbalagem?: number;
  custoMaoObra?: number;
  custoEnergia?: number;
  custoCalculado?: number | null;
  precoSugerido?: number | null;
  precoConfirmado?: number | null;
  registroSim?: string | null;
  linguicaSubtipo?: SubtipoLinguica | null;
  linguicaTipoEspecial?: TipoEspecialLinguica | null;
  // Onda §60 (migração 028): slug do produto-padrão (catálogo
  // `produtos_padrao`) — null = sem vínculo.
  produtoPadraoId?: string | null;
}

export interface ProdutoRow {
  id: string;
  estab_id: string;
  nome: string;
  tipo_produto: string | null;
  descricao: string | null;
  rendimento: number | string | null;
  unidade_rendimento: string | null;
  status: string;
  obs: string | null;
  custo_embalagem: number | string;
  custo_mao_obra: number | string;
  custo_energia: number | string;
  custo_calculado: number | string | null;
  preco_sugerido: number | string | null;
  preco_confirmado: number | string | null;
  registro_sim: string | null;
  linguica_subtipo: string | null;
  linguica_tipo_especial: string | null;
  produto_padrao_id: string | null;
  criado_em: string;
  atualizado_em: string;
}

// Onda §60 — catálogo de produtos padrão RIISPOA/RTIQ (migração 028).
// Uma linha por denominação-padrão de venda/registro; tipos/classes/
// formas dentro de um único RTIQ/anexo/item vão para `subtipos`.
// O slug (`id`) é IMUTÁVEL; revogação vira status='revogada', nunca
// DELETE; nunca reutilizar slug revogado.
export const PRODUTO_PADRAO_CATEGORIAS = [
  'carnes',
  'leite',
  'ovos',
  'pescado',
  'mel_apicolas',
] as const;

export type ProdutoPadraoCategoria =
  (typeof PRODUTO_PADRAO_CATEGORIAS)[number];

export const PRODUTO_PADRAO_CATEGORIA_LABEL: Record<
  ProdutoPadraoCategoria,
  string
> = {
  carnes: 'Carnes e derivados',
  leite: 'Leite e derivados',
  ovos: 'Ovos e derivados',
  pescado: 'Pescado e derivados',
  mel_apicolas: 'Mel e apícolas',
};

export const PRODUTO_PADRAO_FONTES_TIPO = [
  'rtiq',
  'definicao_riispoa',
  'definicao_portaria',
] as const;

export type ProdutoPadraoFonteTipo =
  (typeof PRODUTO_PADRAO_FONTES_TIPO)[number];

export interface ProdutoPadraoSubtipo {
  nome: string;
  ref: string;
}

export interface ProdutoPadrao {
  id: string;
  categoria: ProdutoPadraoCategoria;
  nomePadrao: string;
  sinonimos: string[];
  subtipos: ProdutoPadraoSubtipo[];
  normaRef: string;
  artigoRef: string;
  normaSlug: string;
  fonteTipo: ProdutoPadraoFonteTipo;
  // nível 1 = com RTIQ de parâmetros (ou definição em portaria, ovos
  // O1–O11 — `fonteTipo` distingue); nível 2 = só definição, sem
  // RTIQ de parâmetros.
  nivel: 1 | 2;
  status: 'vigente' | 'revogada';
  fonteUrl: string;
  fonteOficial: boolean;
  isentoRegistro427b: boolean;
  verificadoEm: string;
  revisaoEmTramitacao: boolean;
  observacao: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ProdutoPadraoRow {
  id: string;
  categoria: string;
  nome_padrao: string;
  sinonimos: string[] | null;
  subtipos: Array<{ nome: string; ref: string }> | null;
  norma_ref: string;
  artigo_ref: string;
  norma_slug: string;
  fonte_tipo: string;
  nivel: number;
  status: string;
  fonte_url: string;
  fonte_oficial: boolean;
  isento_registro_427b: boolean;
  verificado_em: string;
  revisao_em_tramitacao: boolean;
  observacao: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface ProdutoInsumo {
  id: string;
  produtoId: string;
  insumoId: string;
  quantidadeBruta: number; // o que entra (o que se compra/pesa) — é ela que custa
  quantidadeLiquida: number; // o que sobra após o pré-preparo
  fatorCorrecao: number; // FC = bruta ÷ líquida (≥ 1)
  ordem: number;
  obs: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ProdutoInsumoInput {
  produtoId: string;
  insumoId: string;
  quantidadeBruta: number;
  quantidadeLiquida: number;
  fatorCorrecao: number;
  ordem: number;
  obs: string | null;
}

export interface ProdutoInsumoRow {
  id: string;
  produto_id: string;
  insumo_id: string;
  quantidade_bruta: number | string;
  quantidade_liquida: number | string;
  fator_correcao: number | string;
  ordem: number;
  obs: string | null;
  criado_em: string;
  atualizado_em: string;
}

// ============================================================================
// CLASSIFICAÇÃO DE CONTEÚDO DO CHECKLIST (onda classificação — CONTRATO
// §3 regra 1; DECISOES-ONDA2 §29 Q7/Q8; PLANO-ONDA3 §4). Tabelas previstas
// na migração 011 (`revisao_classificacao`, `checklist_setor`).
// ============================================================================

export type OrigemTem = 'automatico' | 'confirmado_rt';

export type RevisaoStatus = 'pendente' | 'aceito' | 'rejeitado';

export type FonteLeitura = 'local' | 'gemini';

export interface RevisaoClassificacao {
  id: string;
  estabId: string;
  anexoId: string | null;
  classificacaoSugerida: string | null;
  confianca: number | null;
  trechoLido: string | null;
  motivo: string;
  fonteLeitura: FonteLeitura;
  status: RevisaoStatus;
  decididoPor: string | null;
  decididoEm: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface RevisaoClassificacaoRow {
  id: string;
  estab_id: string;
  anexo_id: string | null;
  classificacao_sugerida: string | null;
  confianca: number | null;
  trecho_lido: string | null;
  motivo: string;
  fonte_leitura: FonteLeitura;
  status: RevisaoStatus;
  decidido_por: string | null;
  decidido_em: string | null;
  criado_em: string;
  atualizado_em: string;
}

export type ChecklistSetorStatus = 'a_conferir' | 'confirmado';

// ============================================================================
// Onda §63 — Assistente v1 determinístico + "Anexe" universal (passo 2 do
// §61; SEM camada de IA nesta onda). Autonomia v1: NADA grava
// automaticamente, nem checklist — o pipeline propõe um plano e a RT
// confirma em 1 toque. Foto/PDF escaneado vai para a fila "a revisar"
// (sem OCR local, sem IA). ASO sempre "a revisar", com expurgo explícito.
// Migração 029: `assistente_recebidos` + `assistente_acoes`.
// ============================================================================

/** Estado de um arquivo que entrou pelo "Anexe" universal. 'recebido' é
 *  gravado ANTES de qualquer leitura/classificação (nada se perde se
 *  falhar depois); 'a_revisar' aguarda a RT; 'arquivado' virou Anexo de
 *  um cliente; 'descartado' foi descartado pela RT (arquivo removido na
 *  limpeza, registro e log sombra permanecem). */
export type AssistenteRecebidoStatus =
  | 'recebido'
  | 'a_revisar'
  | 'arquivado'
  | 'descartado';

export interface AssistenteRecebido {
  id: string;
  /** Cliente identificado (CNPJ do documento) ou sugerido; null quando
   *  ainda não se sabe de quem é — a RT escolhe ao confirmar o plano. */
  estabId: string | null;
  nome: string;
  tipo: string | null;
  tamanho: number;
  /** Caminho no bucket privado `anexos`, prefixo `recebidos/` enquanto
   *  não arquivado. Nunca URL pública — só signed URL. */
  assetId: string;
  status: AssistenteRecebidoStatus;
  /** Sugestão determinística (só metadados — NUNCA trecho lido/CNPJ). */
  classificacaoSugerida: string | null;
  confianca: number | null;
  motivo: string | null;
  validadeSugerida: string | null;
  pastaSugerida: string | null;
  /** ASO detectado (marcador forte) ou sugerido: dado sensível, sempre
   *  "a revisar", nunca classificação automática, expurgo disponível. */
  ehAso: boolean;
  /** Anexo criado ao arquivar; null antes disso. */
  anexoId: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AssistenteRecebidoRow {
  id: string;
  estab_id: string | null;
  nome: string;
  tipo: string | null;
  tamanho: number;
  asset_id: string;
  status: AssistenteRecebidoStatus;
  classificacao_sugerida: string | null;
  confianca: number | null;
  motivo: string | null;
  validade_sugerida: string | null;
  pasta_sugerida: string | null;
  eh_aso: boolean;
  anexo_id: string | null;
  criado_em: string;
  atualizado_em: string;
}

export type AssistenteAcaoTipo =
  | 'anexo_recebido'
  | 'plano_proposto'
  | 'plano_confirmado'
  | 'plano_descartado'
  | 'expurgo'
  | 'limpeza_descartados'
  | 'classificacao_proposta';

/** Log do modo sombra (§61): append-only, SÓ metadados derivados —
 *  tipo do documento, campos checados, score e decisão. NUNCA trecho
 *  lido, CNPJ ou payload. Sobrevive a descarte/expurgo do arquivo. */
export interface AssistenteAcao {
  id: string;
  recebidoId: string | null;
  estabId: string | null;
  tipoAcao: AssistenteAcaoTipo;
  /** Chave do item/tipo de documento sugerido, quando houver. */
  tipoDocumento: string | null;
  /** Nomes dos campos checados (ex.: 'cnpj', 'legibilidade',
   *  'validade', 'final') — nunca os valores. */
  camposChecados: string[];
  score: number | null;
  /** Decisão registrada (ex.: 'a_revisar', 'confirmado_rt',
   *  'descartado_rt', 'expurgado_rt', 'proposto'). */
  decisao: string;
  criadoEm: string;
}

export interface AssistenteAcaoRow {
  id: string;
  recebido_id: string | null;
  estab_id: string | null;
  tipo_acao: AssistenteAcaoTipo;
  tipo_documento: string | null;
  campos_checados: string[];
  score: number | null;
  decisao: string;
  criado_em: string;
}

/** Referência ao registro de origem de uma resposta do assistente —
 *  toda resposta cita a fonte e o App navega até ela. */
export interface AssistenteFonteRef {
  tipo:
    | 'cliente'
    | 'anexo'
    | 'checklist'
    | 'visita'
    | 'nc'
    | 'exigencia'
    | 'recebido';
  id: string;
  estabId: string | null;
  rotulo: string;
}

export interface ChecklistSetor {
  id: string;
  segmento: string;
  checklistKey: string;
  normaSlug: string | null;
  status: ChecklistSetorStatus;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ChecklistSetorRow {
  id: string;
  segmento: string;
  checklist_key: string;
  norma_slug: string | null;
  status: ChecklistSetorStatus;
  criado_em: string;
  atualizado_em: string;
}

// Base ampliada — Implementação B (§58): criar um extra por ramo no
// app. O extra sempre nasce 'a_conferir' (CONTRATO §3 regra 1 e §7) e
// só vira 'confirmado' pelo botão Confirmar (updateChecklistSetor).
// `normaSlug` é o slug da norma no `monitor` (ex.: 'rdc-anvisa-275-2002').
export interface ChecklistSetorInput {
  segmento: string;
  checklistKey: string;
  normaSlug?: string | null;
}

// ============================================================================
// Onda 3C — Rotulagem (CONTRATO v1.5 §3 regras 7 e 10; §8; PLANO-ONDA3
// §3.3; DECISOES-ONDA2 §29). Só tipos — a persistência fica para outro
// trabalhador. Lógica pura em app/src/services/rotulagemLogic.ts e dados
// normativos em app/src/services/dadosRotulagem.ts.
// Regras que estes tipos carregam:
//   - cálculo regulado (tabela, %VD, arredondamento, lupa,
//     alergênicos) é 100% determinístico em código, nunca por IA
//     (CONTRATO §3 regra 10);
//   - nenhuma norma entra sem conferência na fonte oficial (regra 7);
//   - v1 = dados calculados + pré-visualização da tabela + textos de
//     advertências, tudo revisável pela RT; nada é "aprovado" sem a RT
//     (DECISOES-ONDA2 §29 Q1/Q13); layout de rótulo impresso fica para
//     depois.
// ============================================================================

/**
 * Composição nutricional por 100 g de parte comestível (12 nutrientes
 * do escopo da 3C). `number | null`: null = dado ausente na fonte
 * (nunca inventar valor — ver dadosRotulagem.ts). No cálculo, null
 * vira 0 com aviso (rotulagemLogic.ts).
 * Unidades: energia em kcal; carboidratos, açúcares, proteínas,
 * gorduras e fibra em g; sódio e cálcio em mg; umidade em g/100 g.
 */
export interface NutricaoPor100g {
  energiaKcal: number | null;
  carboidratos: number | null;
  acucaresTotais: number | null;
  acucaresAdicionados: number | null;
  proteinas: number | null;
  gordurasTotais: number | null;
  gordurasSaturadas: number | null;
  gordurasTrans: number | null;
  fibras: number | null;
  sodio: number | null; // mg
  umidade: number | null; // g/100 g — p/ validação centesimal RTIQ
  calcio: number | null; // mg — p/ validação centesimal RTIQ
}

/**
 * Alergênicos — union dos 18 itens do Anexo III da RDC 727/2022
 * (DOU 06/07/2022; texto oficial conferido em 10/12/2026). Os nomes
 * completos do Anexo III e os nomes usados nas frases de advertência
 * estão em dadosRotulagem.ts (ALERGENICOS_ANEXO_III).
 */
export type Alergenico =
  | 'trigo-centeio-cevada-aveia'
  | 'crustaceos'
  | 'ovos'
  | 'peixes'
  | 'amendoim'
  | 'soja'
  | 'leites'
  | 'amendoa'
  | 'avelas'
  | 'castanha-de-caju'
  | 'castanha-do-brasil'
  | 'macadamias'
  | 'nozes'
  | 'pecas'
  | 'pistaches'
  | 'pinoli'
  | 'castanhas'
  | 'latex-natural';

/** Uma linha da tabela de informação nutricional (RDC 429/2020, art. 5º). */
export interface LinhaTabelaNutricional {
  nutriente:
    | 'valorEnergetico'
    | 'carboidratos'
    | 'acucaresTotais'
    | 'acucaresAdicionados'
    | 'proteinas'
    | 'gordurasTotais'
    | 'gordurasSaturadas'
    | 'gordurasTrans'
    | 'fibras'
    | 'sodio';
  rotulo: string; // ex.: 'Valor energético'
  /** Valor declarado por 100 g/ml (arredondado, Anexo III); 0 quando
   *  não significativo (Anexo IV) — ver `naoSignificativo`. */
  por100g: number;
  /** Valor declarado por porção (arredondado, Anexo III); 0 quando
   *  não significativo (Anexo IV). */
  porcao: number;
  unidade: 'kcal' | 'g' | 'mg';
  /** %VD inteiro (RDC 429/2020, art. 12); null quando o nutriente não
   *  tem VDR (ex.: açúcares totais); 0 quando não significativo. */
  vdPercentual: number | null;
  /** Quantidade não significativa (Anexo IV) — expressar como "0" e
   *  listar na declaração simplificada (Anexo X). */
  naoSignificativo: boolean;
}

/**
 * Tabela de informação nutricional calculada (RDC 429/2020, arts. 5º,
 * 7º, 8º e 12; IN 75/2020, Anexos II, III e IV).
 */
export interface TabelaNutricional {
  linhas: LinhaTabelaNutricional[];
  porcaoGramas: number;
  porcaoOrigem: 'anexo-v' | 'manual';
  /** Item do Anexo V usado (ex.: 'Linguiça, salsicha, todos os
   *  tipos'); null quando a porção é manual. */
  porcaoItem: string | null;
  medidaCaseira: string | null;
  /** Nota de rodapé obrigatória (RDC 429/2020, art. 12, §5º). */
  notaRodape: string;
  /** Nomes dos constituintes em quantidade não significativa, para a
   *  declaração simplificada "Não contém quantidades significativas
   *  de ..." (IN 75/2020, Anexo X). */
  naoSignificativos: string[];
  /** Avisos do cálculo: dados ausentes tratados como 0, porção
   *  manual, aproximação de densidade, etc. A RT deve revisar. */
  avisos: string[];
  /** Soma das energias da tabela de composição (TBCA/TACO) por 100 g,
   *  só para conferência da RT — NÃO é o valor declarado (o declarado
   *  segue o art. 32, §1º, da RDC 429/2020: fatores do Anexo XXII
   *  sobre os nutrientes arredondados). */
  energiaChecagemKcalPor100g: number | null;
  /** Valores por 100 g NÃO arredondados (conteúdo real do alimento) —
   *  é sobre eles que a lupa aplica os limiares do Anexo XV
   *  (RDC 429/2020, art. 19). Não declarar estes valores — a
   *  declaração usa as linhas arredondadas (Anexo III). */
  por100gCru: NutricaoPor100g;
}

/** Nutrientes avaliados pela rotulagem nutricional frontal (lupa). */
export type NutrienteLupa = 'acucaresAdicionados' | 'gordurasSaturadas' | 'sodio';

/**
 * Resultado da avaliação da lupa (RDC 429/2020, arts. 18–19; IN
 * 75/2020, Anexos XV e XVI).
 */
export interface AvaliacaoLupa {
  /** A lupa deve ser declarada (algum nutriente ≥ limite do Anexo XV). */
  aciona: boolean;
  /** Nutrientes que atingiram o limite (em ordem: açúcares
   *  adicionados, gorduras saturadas, sódio). */
  nutrientes: NutrienteLupa[];
  /** Rotulagem frontal vedada (Anexo XVI) — mesmo com nutriente acima
   *  do limite, a lupa NÃO pode ser veiculada. */
  vedada: boolean;
  /** Motivo da vedação (item do Anexo XVI), quando `vedada`. */
  motivoVedacao: string | null;
  /** 'solido' = por 100 g; 'liquido' = por 100 ml. */
  forma: 'solido' | 'liquido';
}

export const ROTULO_STATUSES = ['rascunho', 'revisado', 'aprovado'] as const;

export type RotuloStatus = (typeof ROTULO_STATUSES)[number];

/**
 * Rótulo gerado (v1: dados calculados + textos, sem layout impresso).
 * O status só vira 'aprovado' com `aprovadoPor`/`aprovadoEm`
 * preenchidos pela RT — nada é aprovado sem a RT (§29 Q1).
 * `id`/`criadoEm`/`atualizadoEm` são a identidade de persistência
 * (Onda 3C, trabalhador 2 — tabela `produto_rotulos`, migração 013):
 * o snapshot calculado pela tela precisa de id para `saveRotulo`
 * distinguir insert de update e para `aprovarRotulo` localizar o
 * registro; a lógica pura (rotulagemLogic.ts) não os usa.
 */
export interface Rotulo {
  id: string;
  produtoId: string;
  porcaoGramas: number;
  porcaoOrigem: 'anexo-v' | 'manual';
  porcaoItem: string | null;
  tabela: TabelaNutricional;
  lupa: AvaliacaoLupa;
  ingredientesTexto: string;
  advertenciasTexto: string;
  /** Instruções obrigatórias de preparo/uso/conservação p/ carne crua
   *  suína e de aves (RDC 727/2022, art. 34 e Anexo IV); null quando
   *  não se aplica ao produto. */
  instrucoesPreparo: string[] | null;
  status: RotuloStatus;
  aprovadoPor: string | null;
  aprovadoEm: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

// Onda 3C — linha da tabela `produto_rotulos` (migração 013).
// JSON passado direto no mapper (tabela_nutricional, lupa,
// instrucoes_preparo); sem RotuloInput — `saveRotulo` recebe o
// próprio Rotulo (snapshot calculado pela tela).
export interface RotuloRow {
  id: string;
  produto_id: string;
  porcao_gramas: number | string;
  porcao_origem: string;
  porcao_item: string | null;
  tabela_nutricional: TabelaNutricional;
  lupa: AvaliacaoLupa;
  ingredientes_texto: string;
  advertencias_texto: string;
  instrucoes_preparo: string[] | null;
  status: string;
  aprovado_por: string | null;
  aprovado_em: string | null;
  criado_em: string;
  atualizado_em: string;
}

// ============================================================================
// Onda 3D — Módulos interativos de treinamento (PLANO-ONDA3 §3.4;
// DECISOES-ONDA2 §29 Q10; decisão da Marci, 09/12/2026: planilhas E
// treinamentos, os dois juntos). Sem certificado na v1 (Q10).
// Conteúdo piloto em app/src/services/conteudoTreinamentos.ts
// (material próprio, condensado do curso de BPF da RT + normas já
// conferidas no sistema — RDC 216/2004, RDC 727/2022, IN 75/2020,
// RDC 429/2020, RIISPOA art. 74). Persistência (tabelas
// `treinamentos` / `treinamento_progresso`, migração 014) e o método
// `repository.concluirLicao` ficam para outro trabalhador.
// ============================================================================

export interface TreinamentoLicao { id: string; titulo: string; ordem: number; paragrafos: string[]; }
export interface Treinamento { id: string; titulo: string; descricao: string; ordem: number; ativo: boolean; licoes: TreinamentoLicao[]; }
export interface TreinamentoProgresso { id: string; treinamentoId: string; licaoId: string; estabId: string | null; concluidoEm: string; por: string; }

// ============================================================================
// Onda §75 — Operação do dia a dia do cliente (auditoria §74: A13–A17)
// Coleção operacional única e tipada (`operacao_registros`, migração 036):
// manipuladores, instrumentos/calibração, iscas de pragas, fornecedores
// homologados, lotes/rastreabilidade, mock recall e contratos recorrentes
// compartilham o mesmo esqueleto (cliente, título, vencimento, ativo) e os
// campos específicos vivem em `dados` (JSONB), validados pela lógica pura
// em services/operacaoLogic.ts. Sem DELETE: desativar é `ativo=false`.
// LGPD: manipulador guarda só metadados (nome, função, validades) — o ASO
// em si nunca entra aqui (dado de saúde; sempre "a revisar" no Anexe) e
// nenhum CPF é gravado nesta coleção.
// ============================================================================

export const OPERACAO_TIPOS = [
  'manipulador',
  'instrumento',
  'isca-pragas',
  'fornecedor',
  'lote',
  'mock-recall',
  'contrato-recorrente',
  // Onda §76 frente A — registros diários estruturados (índice mestre
  // F01–F22): equipamento com limite configurável + lançamentos do
  // dia. Mesma coleção tipada da §75 (migração 037 só amplia o CHECK
  // e indexa a data do lançamento); lógica em registrosLogic.ts.
  'equipamento',
  'registro-temperatura', // F01
  'registro-recebimento', // F04
  'registro-higienizacao', // F05
  'registro-estoque', // F18
  'registro-expedicao', // F19
  'registro-maos', // F20
  'registro-potabilidade', // F21
  // Decisão da RT sobre uma NC proposta (confirmada/descartada).
  // A proposta em si é DERIVADA do lançamento fora do limite/recusa
  // (§63: nada grava NC automático); este registro só nasce do toque
  // da RT confirmando ou descartando.
  'proposta-nc',
  // §76 (A12): curso ministrado PELA RT (≠ módulos de estudo dela).
  'treinamento-ministrado',
  // §87 fila pós: auto de infração (prazo do órgão), antimicrobiano
  // por lote (carência calculada, sem dose) e dossiê GRSC (evidência).
  'auto-infracao',
  'antimicrobiano-lote',
  'grsc-dossie',
  // §89: estudo APPCC completo e plano de amostragem IN 161/2022.
  'estudo-appcc',
  'plano-amostragem',
] as const;

export type OperacaoTipo = (typeof OPERACAO_TIPOS)[number];

export const OPERACAO_TIPO_LABEL: Record<OperacaoTipo, string> = {
  manipulador: 'Manipuladores',
  instrumento: 'Instrumentos e calibração',
  'isca-pragas': 'Iscas e armadilhas de pragas',
  fornecedor: 'Fornecedores homologados',
  lote: 'Lotes e rastreabilidade',
  'mock-recall': 'Mock recall (recolhimento simulado)',
  'contrato-recorrente': 'Contratos recorrentes',
  equipamento: 'Equipamentos (F01)',
  'registro-temperatura': 'F01 · Temperatura de equipamentos',
  'registro-recebimento': 'F04 · Recebimento de mercadorias',
  'registro-higienizacao': 'F05 · Higienização',
  'registro-estoque': 'F18 · Estoque',
  'registro-expedicao': 'F19 · Expedição',
  'registro-maos': 'F20 · Higienização das mãos',
  'registro-potabilidade': 'F21 · Potabilidade da água',
  'proposta-nc': 'NC proposta (decisão da RT)',
  'treinamento-ministrado': 'Treinamentos ministrados',
  'auto-infracao': 'Autos de infração',
  'antimicrobiano-lote': 'Antimicrobianos por lote',
  'grsc-dossie': 'Dossiê GRSC (granja de reprodutores)',
  'estudo-appcc': 'Estudos APPCC',
  'plano-amostragem': 'Planos de amostragem (IN 161/2022)',
};

export interface OperacaoRegistro {
  id: string;
  estabId: string | null; // null = registro da RT/sem cliente
  tipo: OperacaoTipo;
  titulo: string;
  dados: Record<string, unknown>;
  vencimento: string | null; // YYYY-MM-DD — validade principal p/ alertas
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface OperacaoRegistroInput {
  estabId: string | null;
  tipo: OperacaoTipo;
  titulo: string;
  dados: Record<string, unknown>;
  vencimento: string | null;
  ativo?: boolean;
}

export interface OperacaoRegistroRow {
  id: string;
  estab_id: string | null;
  tipo: string;
  titulo: string;
  dados: Record<string, unknown> | null;
  vencimento: string | null;
  ativo: boolean;
  criado_em: string;
  atualizado_em: string;
}

// ============================================================================
// Onda §76 (frente B) — módulo Auditorias (migração 038)
// Auditoria externa de esquema (ex.: granja avícola p/ exportação,
// Saudi G.A.P.), auditoria interna BPF em cliente RT e diagnóstico.
// Tabela própria `auditorias` (não `operacao_registros`): o auditado
// nem sempre é cliente RT (estabId null + nome livre), o ciclo é
// próprio (agendada→campo→relatório→plano de ação→concluída) e
// checklist/achados vivem em JSONB tipado. Sem DELETE: ativo=false.
// Esquemas privados NUNCA têm texto reproduzido: `esquema` é texto
// configurável e os itens são genéricos, em palavras próprias.
// LGPD/precificação: nenhum CPF e nenhum valor/diaria nesta coleção —
// o relatório gerável (PT/EN) nasce limpo por construção.
// ============================================================================

export const AUDITORIA_TIPOS = ['externa-esquema', 'interna-bpf', 'diagnostico'] as const;
export type AuditoriaTipo = (typeof AUDITORIA_TIPOS)[number];
export const AUDITORIA_TIPO_LABEL: Record<AuditoriaTipo, string> = {
  'externa-esquema': 'Externa (esquema)',
  'interna-bpf': 'Interna BPF',
  diagnostico: 'Diagnóstico',
};

export const AUDITORIA_STATUS = [
  'agendada',
  'em-campo',
  'relatorio',
  'plano-acao',
  'concluida',
] as const;
export type AuditoriaStatus = (typeof AUDITORIA_STATUS)[number];
export const AUDITORIA_STATUS_LABEL: Record<AuditoriaStatus, string> = {
  agendada: 'Agendada',
  'em-campo': 'Em campo',
  relatorio: 'Relatório',
  'plano-acao': 'Plano de ação',
  concluida: 'Concluída',
};

/** C conforme · NC não conforme · NA não aplicável · OBS observação · NE não avaliado. */
export type AuditoriaItemAvaliacao = 'C' | 'NC' | 'NA' | 'OBS' | 'NE';

export interface AuditoriaItem {
  id: string;
  setor: string;
  descricao: string;
  avaliacao: AuditoriaItemAvaliacao;
  /** Evidência observada (texto livre, sem dado pessoal sensível). */
  evidencia: string | null;
  /** true = item próprio editável da RT (fora do template). */
  proprio?: boolean;
}

export const ACHADO_SEVERIDADES = ['critica', 'maior', 'menor', 'observacao'] as const;
export type AchadoSeveridade = (typeof ACHADO_SEVERIDADES)[number];
export const ACHADO_SEVERIDADE_LABEL: Record<AchadoSeveridade, string> = {
  critica: 'Crítica',
  maior: 'Maior',
  menor: 'Menor',
  observacao: 'Observação',
};

export type AchadoStatus =
  | 'aberto'
  | 'em-andamento'
  | 'aguardando-verificacao'
  | 'verificado-eficaz'
  | 'nao-eficaz';

export interface AchadoAuditoria {
  id: string;
  /** Item do checklist que gerou o achado (null = achado avulso). */
  itemId: string | null;
  descricao: string;
  evidencia: string | null;
  severidade: AchadoSeveridade;
  acaoCorretiva: string | null;
  responsavel: string | null;
  /** Prazo do plano de ação (YYYY-MM-DD); padrão §59 por severidade, editável. */
  prazoPlanoAcao: string | null;
  status: AchadoStatus;
  verificacaoEficacia: {
    data: string; // YYYY-MM-DD
    resultado: 'eficaz' | 'nao-eficaz';
    obs: string | null;
  } | null;
  /**
   * NC proposta vinculada (padrão §63: nunca automática). Nasce
   * 'proposta'; só a confirmação de 1 toque da RT cria a NC na
   * visita/RNC do cliente (visitaId/ncId preenchidos). Sem cliente
   * RT, o achado é o próprio registro (esquema externo).
   */
  ncProposta: {
    status: 'proposta' | 'confirmada' | 'recusada';
    visitaId: string | null;
    ncId: string | null;
  } | null;
}

export interface Auditoria {
  id: string;
  /** Cliente RT vinculado; null = auditado externo (nome livre). */
  estabId: string | null;
  /** Nome do estabelecimento/granja auditada (texto livre). */
  auditadoNome: string;
  tipo: AuditoriaTipo;
  /** Esquema/referência em texto configurável (nunca texto do esquema). */
  esquema: string;
  /** §78: versão da norma/esquema fixada p/ esta auditoria (exibida no relatório). */
  versaoNorma?: string | null;
  auditoraNome?: string | null;
  auditoraRegistro?: string | null;
  metodologiaMarcada?: string[];
  /** Template de checklist usado (segmento §75, 'avicola' ou 'geral'). */
  templateId: string;
  dataCampo: string | null; // YYYY-MM-DD
  dataRelatorio: string | null; // YYYY-MM-DD — entrega do relatório
  local: string | null;
  cidade: string | null;
  contato: string | null;
  escopo: string | null;
  status: AuditoriaStatus;
  itens: AuditoriaItem[];
  achados: AchadoAuditoria[];
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AuditoriaInput {
  estabId: string | null;
  auditadoNome: string;
  tipo: AuditoriaTipo;
  esquema: string;
  versaoNorma?: string | null;
  auditoraNome?: string | null;
  auditoraRegistro?: string | null;
  metodologiaMarcada?: string[];
  templateId: string;
  dataCampo: string | null;
  dataRelatorio: string | null;
  local: string | null;
  cidade: string | null;
  contato: string | null;
  escopo: string | null;
  status: AuditoriaStatus;
  itens: AuditoriaItem[];
  achados: AchadoAuditoria[];
  ativo?: boolean;
}

export interface AuditoriaRow {
  id: string;
  estab_id: string | null;
  auditado_nome: string;
  tipo: string;
  esquema: string;
  /** Coluna da migração 040; ausente antes dela (fallback). */
  versao_norma?: string | null;
  auditora_nome?: string | null;
  auditora_registro?: string | null;
  metodologia_marcada?: string[] | null;
  template_id: string;
  data_campo: string | null;
  data_relatorio: string | null;
  local: string | null;
  cidade: string | null;
  contato: string | null;
  escopo: string | null;
  status: string;
  itens: AuditoriaItem[] | null;
  achados: AchadoAuditoria[] | null;
  ativo: boolean;
  criado_em: string;
  atualizado_em: string;
}
