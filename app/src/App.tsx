import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type {
  Agenda,
  AgendaInput,
  Anexo,
  Art,
  ArtInput,
  AssistenteFonteRef,
  AssistenteRecebido,
  Caso,
  CasoInput,
  ChecklistItem,
  Doc,
  DocInput,
  Estab,
  EstabInput,
  Exigencia,
  Financeiro,
  FinanceiroInput,
  FonteLeitura,
  Insumo,
  Modelo,
  MonitorNorma,
  AchadoAuditoria,
  Auditoria,
  AuditoriaInput,
  OperacaoRegistro,
  OperacaoRegistroInput,
  Pac,
  PacInput,
  Perigo,
  PerigoInput,
  PortfolioItem,
  Preco,
  Produto,
  ProdutoInsumo,
  ProdutoPadrao,
  Resposta,
  RespostaInput,
  RevisaoClassificacao,
  Rotulo,
  ChecklistSetor,
  ChecklistSetorInput,
  Rotina,
  RotinaInput,
  TempReferenciaLocal,
  Tempo,
  TempoInput,
  Treinamento,
  TreinamentoProgresso,
  Verificacao,
  VerificacaoEficacia,
  VerificacaoEficaciaInput,
  Versao,
  Visita,
  VisitaInput,
  VisitaNc,
} from './types/domain';
import { isSupabaseConfigured, supabase } from './services/supabaseClient';
import { expurgarFilaGravada } from './services/filaOfflineLogic';
import {
  DemoRepository,
  SupabaseRepository,
  type AppRepository,
  type SaveChecklistItemParams,
  type UpdateExigenciaMetaParams,
  type UploadAnexoParams,
  type UploadExigenciaParams,
} from './services/repository';
import { reverterChecklistItemAposExcluirAnexo } from './utils/checklist';
import type { ParsedBackupV17 } from './services/mappers';
import { buildRenewalArtInput, isArtVencida } from './services/artLogic';
import type { AcaoSugerida } from './services/alertaRotaLogic';
import { deveSalvarUrlFonteNaNorma } from './services/legislacaoLogic';
import {
  alertasVerificacaoEficacia,
  resumoNaoConformidades,
  resumoPacsPorStatus,
} from './services/indicadoresQualidade';
import {
  blobToBase64,
  buildSimWebappPayload,
  gerarMinutaViaWebapp,
  getSimWebappConfigError,
  getSimWebappToken,
  isSimWebappConfigured,
} from './services/simWebapp';
import { formatDateBR } from './utils/date';
import { pluralizar } from './utils/pluralizar';
import { collectValidadeAlerts } from './utils/validadeAlerts';
import {
  searchGlobal,
  type GlobalSearchResult,
} from './utils/globalSearch';
import { deveOferecerPdfAoConcluir, generateVisitaPdfBlobUrl } from './utils/visitaPdf';
import { contarNcs } from './utils/visitaRules';
import { countPrazoAlertas } from './utils/exigencias';
import {
  inferMimeFromName,
  prepareFileForUpload,
} from './utils/imageCompression';
import {
  classificarArquivoEnviado,
  type ResultadoClassificacaoUpload,
} from './services/classificacaoUpload';
import {
  buscarEstruturado,
  responderNcsAbertas,
  responderPendenciasCliente,
  responderVencemEm30Dias,
  type AssistenteDados,
  type AssistenteResposta,
} from './services/assistenteLogic';
import {
  identificarClientePorCnpj,
  montarAcaoSombra,
  montarPlanoAnexe,
  rotuloMotivoAnexe,
  selecionarDescartadosParaLimpeza,
} from './services/anexeLogic';
import { getCatDocByKey } from './utils/catDocs';
import { Layout, type NavSection2B } from './components/Layout';
import {
  AssistentePanel,
  type AssistenteChip,
  type AssistenteConfirmacaoPlano,
} from './components/AssistentePanel';
import { ClientFormModal } from './components/ClientFormModal';
import { AnexoViewerModal } from './components/AnexoViewerModal';
import { ExigenciaUploadModal, type ExigenciaUploadPayload } from './components/ExigenciaUploadModal';
import { RespostaFormModal } from './components/RespostaFormModal';
import { VisitaFormModal } from './components/VisitaFormModal';
import { VisitaPdfModal } from './components/VisitaPdfModal';
import { PacotePosVisitaModal } from './components/PacotePosVisitaModal';
import { FinanceiroFormModal } from './components/FinanceiroFormModal';
import { ReciboModal } from './components/ReciboModal';
import { AgendaFormModal } from './components/AgendaFormModal';
import { RotinaFormModal } from './components/RotinaFormModal';
import { TempoFormModal } from './components/TempoFormModal';
import { DocumentoFormModal } from './components/DocumentoFormModal';
import { CasoFormModal } from './components/CasoFormModal';
import { PerigoFormModal } from './components/PerigoFormModal';
import { ArtFormModal } from './components/ArtFormModal';
import { PacFormModal } from './components/PacFormModal';
import { NormaFormModal, type NormaFormInput } from './components/NormaFormModal';
import {
  VerificacaoFormModal,
  type VerificacaoFormInput,
} from './components/VerificacaoFormModal';
import { StatusNormaModal, type StatusNormaInput } from './components/StatusNormaModal';
import {
  PremissasFormModal,
  type PremissasFormInput,
} from './components/PremissasFormModal';
import {
  PremissasProdutoFormModal,
  type PremissasProdutoFormInput,
} from './components/PremissasProdutoFormModal';
import {
  PortfolioFormModal,
  type PortfolioFormInput,
} from './components/PortfolioFormModal';
import {
  InsumoFormModal,
  type InsumoFormInput,
} from './components/InsumoFormModal';
import {
  ProdutoFormModal,
  type ProdutoFormInput,
} from './components/ProdutoFormModal';
import {
  ProdutoInsumoFormModal,
  type ProdutoInsumoFormInput,
} from './components/ProdutoInsumoFormModal';
import { LoginPage } from './pages/LoginPage';
import { InicioPage } from './pages/InicioPage';
import { ClientesPage } from './pages/ClientesPage';
import { ClienteDetailPage, type ClientDetailTab } from './pages/ClienteDetailPage';
import { VisitasPage } from './pages/VisitasPage';
import {
  CalendarioPage,
  filtrosIniciaisCalendario,
  type CalendarioFiltros,
} from './pages/CalendarioPage';
import { ExigenciasPage } from './pages/ExigenciasPage';
import { ExigenciaDetailPage } from './pages/ExigenciaDetailPage';
import { BackupPage } from './pages/BackupPage';
import { FinanceiroPage } from './pages/FinanceiroPage';
import { AgendaPage } from './pages/AgendaPage';
import { TempoPage } from './pages/TempoPage';
import { ModelosPage } from './pages/ModelosPage';
import { DocumentosPage } from './pages/DocumentosPage';
import { CasosPage } from './pages/CasosPage';
import { ArtsPage } from './pages/ArtsPage';
import { OperacaoPage } from './pages/OperacaoPage';
import { AuditoriasPage } from './pages/AuditoriasPage';
import { montarNcProposta } from './services/auditoriasLogic';
import { gerarLancamentosRecorrentes, type ContratoRecorrente } from './services/financeiroRecorrente';
import { dadoNumero, dadoTexto } from './services/operacaoLogic';
import { PacsPage } from './pages/PacsPage';
import { PerigosPage } from './pages/PerigosPage';
import { RncDetailPage } from './pages/RncDetailPage';
import { LegislacaoPage } from './pages/LegislacaoPage';
import { PrecificacaoPage } from './pages/PrecificacaoPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { InsumosPage } from './pages/InsumosPage';
import { ProdutosPage } from './pages/ProdutosPage';
import { ProdutoDetailPage } from './pages/ProdutoDetailPage';
import { CatalogoProdutosPadraoPage } from './pages/CatalogoProdutosPadraoPage';
import { RevisaoClassificacaoPage } from './pages/RevisaoClassificacaoPage';
import { TreinamentosPage } from './pages/TreinamentosPage';
import { MinhaSemanaPage } from './pages/MinhaSemanaPage';
import { PrimeiraVisitaPage } from './pages/PrimeiraVisitaPage';
import { BibliotecaCasosPage } from './pages/BibliotecaCasosPage';
import { ComercialPage } from './pages/ComercialPage';
import { LandingPage } from './pages/LandingPage';
import { parseDeepLinkQrEquipamento } from './services/qrEquipamentoLogic';
import {
  TreinamentoDetailPage,
  type ConcluirLicaoParams,
} from './pages/TreinamentoDetailPage';

type AuthGateState = 'checking' | 'login' | 'authenticated' | 'demo';

// Onda §63 — nomes dos campos checados para o log sombra, derivados do
// resultado da classificação (o ResultadoClassificacaoUpload não expõe
// as checagens; a ordem/falha de cada motivo espelha decidirClassificacao:
// legibilidade → CNPJ → validade → final/apto). Só NOMES — nunca valores.
function camposChecadosDaClassificacao(
  resultado: ResultadoClassificacaoUpload
): string[] {
  if (resultado.tipo === 'marcarTem') {
    return ['legibilidade', 'cnpj', 'validade', 'final'];
  }
  switch (resultado.motivo) {
    case 'imagem_sem_leitura_local':
    case 'documento_word_sem_leitura_local':
      return [];
    case 'ilegivel':
    case 'aso_dado_sensivel':
    case 'sem_item_correspondente':
      return ['legibilidade'];
    case 'cnpj_divergente':
    case 'cnpj_nao_encontrado':
      return ['legibilidade', 'cnpj'];
    case 'validade_nao_encontrada':
    case 'vencido':
      return ['legibilidade', 'cnpj', 'validade'];
    default:
      // Marcador de documento não-final ou confiança baixa: as 4
      // checagens rodaram (a falha é na última ou no limiar).
      return ['legibilidade', 'cnpj', 'validade', 'final'];
  }
}

export default function App() {
  const [authState, setAuthState] = useState<AuthGateState>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || params.get('demo') === '1') {
      return 'demo';
    }
    // Auditoria de UX (#3/#10): sem Supabase, a entrada é a tela de
    // login — nunca o painel direto. "Sair da conta" volta para cá;
    // a tela oferece "Abrir em modo demonstração" (e o login, quando
    // o Supabase está configurado). O login real não pode ser testado
    // sem Supabase — pendente (ver relatório da onda).
    return isSupabaseConfigured ? 'checking' : 'login';
  });
  const [session, setSession] = useState<Session | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection2B>(() =>
    // §79 QR equipamento: deep-link logado abre Operação/Registros F01.
    parseDeepLinkQrEquipamento(window.location.href) ? 'operacao' : 'inicio'
  );
  // Filtros do Calendário + Vencimentos (tela única após a fusão,
  // auditoria de UX, #1/#2): vivem no App para sobreviver à troca de
  // seção — a página não é remontada do zero ao voltar para ela.
  const [calendarioFiltros, setCalendarioFiltros] =
    useState<CalendarioFiltros>(filtrosIniciaisCalendario);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedClientTab, setSelectedClientTab] = useState<ClientDetailTab>('anexos');

  const [estabs, setEstabs] = useState<Estab[]>([]);
  const [anexos, setAnexos] = useState<Anexo[]>([]);
  // Classificação no upload (autonomia v1, onda §63): ids dos anexos
  // sendo classificados em segundo plano logo após o envio (sem
  // aguardar). Enquanto o id estiver aqui, a linha do anexo mostra que
  // está classificando e o botão manual fica desabilitado. O resultado
  // NUNCA marca o checklist sozinho — vira proposta na fila A revisar.
  const [classificandoAnexoIds, setClassificandoAnexoIds] =
    useState<ReadonlySet<string>>(new Set());
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [referenciasTemperatura, setReferenciasTemperatura] = useState<TempReferenciaLocal[]>([]);
  const [visitasTableMissing, setVisitasTableMissing] = useState(false);
  const [referenciasTableMissing, setReferenciasTableMissing] = useState(false);
  const [exigencias, setExigencias] = useState<Exigencia[]>([]);
  const [respostas, setRespostas] = useState<Resposta[]>([]);
  const [exigenciasError, setExigenciasError] = useState<string | null>(null);
  // Bloco 2A — Financeiro, Agenda/Rotina, Controle de Tempo
  const [financeiro, setFinanceiro] = useState<Financeiro[]>([]);
  const [agenda, setAgenda] = useState<Agenda[]>([]);
  const [rotinas, setRotinas] = useState<Rotina[]>([]);
  const [tempo, setTempo] = useState<Tempo[]>([]);
  const [contadorRecibos, setContadorRecibos] = useState(0);
  const [financeiroTableMissing, setFinanceiroTableMissing] = useState(false);
  const [financeiroError, setFinanceiroError] = useState<string | null>(null);
  // Bloco 2B — Modelos, Documentos/Versões, Casos técnicos, ARTs, PACs
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [casos, setCasos] = useState<Caso[]>([]);
  // Onda §59 — RNC inteligente: verificações de eficácia + biblioteca
  // de perigos; RNC selecionada (detalhe) e contexto de vínculo ao
  // registrar um caso técnico a partir de uma NC.
  const [verificacoesEficacia, setVerificacoesEficacia] = useState<VerificacaoEficacia[]>([]);
  const [perigos, setPerigos] = useState<Perigo[]>([]);
  const [perigosTableMissing, setPerigosTableMissing] = useState(false);
  const [selectedRnc, setSelectedRnc] = useState<{ visitaId: string; ncId: string } | null>(null);
  const [casoPrefill, setCasoPrefill] = useState<CasoInput | null>(null);
  const [casoLinkNc, setCasoLinkNc] = useState<{ visitaId: string; ncId: string } | null>(null);
  const [arts, setArts] = useState<Art[]>([]);
  const [pacs, setPacs] = useState<Pac[]>([]);
  const [modelosTableMissing, setModelosTableMissing] = useState(false);
  const [artsTableMissing, setArtsTableMissing] = useState(false);
  // Onda §75 — operação do dia a dia do cliente (migração 036).
  const [operacao, setOperacao] = useState<OperacaoRegistro[]>([]);
  const [operacaoTableMissing, setOperacaoTableMissing] = useState(false);
  // Onda §76 — auditorias (migração 038).
  const [auditorias, setAuditorias] = useState<Auditoria[]>([]);
  const [auditoriasTableMissing, setAuditoriasTableMissing] = useState(false);
  const [pacsTableMissing, setPacsTableMissing] = useState(false);
  const [documentosError, setDocumentosError] = useState<string | null>(null);
  // Bloco 2C — Legislação (monitor/verificações), Precificação, Portfólio
  const [normas, setNormas] = useState<MonitorNorma[]>([]);
  const [verificacoes, setVerificacoes] = useState<Verificacao[]>([]);
  const [precos, setPrecos] = useState<Preco[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [monitorTableMissing, setMonitorTableMissing] = useState(false);
  const [verificacoesTableMissing, setVerificacoesTableMissing] = useState(false);
  const [precosTableMissing, setPrecosTableMissing] = useState(false);
  const [portfolioTableMissing, setPortfolioTableMissing] = useState(false);
  const [bloco2cError, setBloco2cError] = useState<string | null>(null);
  // Onda 3A — Insumos, Produtos (fichas técnicas) e composição da ficha
  const [insumos, setInsumos] = useState<Insumo[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [produtoItens, setProdutoItens] = useState<ProdutoInsumo[]>([]);
  // Classificação de conteúdo do checklist (migração 011): fila de
  // "a revisar" + extras por ramo. Carregados no loadAll (ver fetchAllData).
  const [revisoes, setRevisoes] = useState<RevisaoClassificacao[]>([]);
  const [checklistSetor, setChecklistSetor] = useState<ChecklistSetor[]>([]);
  // Onda §63 — assistente v1 + "Anexe" universal: painel, fila de
  // recebidos (carregada no loadAll) e cliente de contexto capturado
  // na abertura do painel (ex.: aberto a partir da ficha de um cliente).
  const [assistenteAberto, setAssistenteAberto] = useState(false);
  const [assistenteFocoInicial, setAssistenteFocoInicial] =
    useState<'anexe' | 'perguntar'>('anexe');
  const [assistenteContextoEstabId, setAssistenteContextoEstabId] =
    useState<string | null>(null);
  const [recebidos, setRecebidos] = useState<AssistenteRecebido[]>([]);
  const [processandoAnexe, setProcessandoAnexe] = useState(false);
  const [insumosTableMissing, setInsumosTableMissing] = useState(false);
  const [produtosTableMissing, setProdutosTableMissing] = useState(false);
  const [produtoItensTableMissing, setProdutoItensTableMissing] = useState(false);
  const [fichaTecnicaError, setFichaTecnicaError] = useState<string | null>(null);
  // Onda §60 — catálogo de produtos padrão (migração 028): carga
  // separada e tolerante a falha, no mesmo padrão das demais.
  const [produtosPadrao, setProdutosPadrao] = useState<ProdutoPadrao[]>([]);
  const [produtosPadraoTableMissing, setProdutosPadraoTableMissing] =
    useState(false);
  const [catalogoError, setCatalogoError] = useState<string | null>(null);
  const [produtoItensError, setProdutoItensError] = useState<string | null>(null);
  const [produtoItensLoading, setProdutoItensLoading] = useState(false);
  // Onda 3C — rótulos do produto selecionado (histórico da aba
  // "Rotulagem"; estado próprio, como os itens da ficha).
  const [rotulos, setRotulos] = useState<Rotulo[]>([]);
  const [rotulosTableMissing, setRotulosTableMissing] = useState(false);
  const [rotulosLoading, setRotulosLoading] = useState(false);
  const [rotulosError, setRotulosError] = useState<string | null>(null);
  const [selectedProdutoId, setSelectedProdutoId] = useState<string | null>(null);
  // Onda 3D — treinamentos (migração 014): módulos + progresso por lição.
  const [treinamentos, setTreinamentos] = useState<Treinamento[]>([]);
  const [treinamentoProgresso, setTreinamentoProgresso] = useState<
    TreinamentoProgresso[]
  >([]);
  const [treinamentosError, setTreinamentosError] = useState<string | null>(null);
  const [selectedTreinamentoId, setSelectedTreinamentoId] = useState<string | null>(
    null
  );
  const [savingLicaoId, setSavingLicaoId] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Client & Anexo Modals
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Estab | null>(null);

  const [viewingAnexo, setViewingAnexo] = useState<Anexo | null>(null);
  const [viewingUrl, setViewingUrl] = useState<string | null>(null);
  const [loadingViewUrl, setLoadingViewUrl] = useState(false);
  // true quando o AnexoViewerModal está exibindo um arquivo de exigência
  // (módulo SIM) em vez de um anexo: esconde a edição de metadados.
  const [viewingSomenteLeitura, setViewingSomenteLeitura] = useState(false);

  // Visita & PDF Modals
  const [visitaModalOpen, setVisitaModalOpen] = useState(false);
  const [editingVisita, setEditingVisita] = useState<Visita | null>(null);
  const [defaultVisitaEstabId, setDefaultVisitaEstabId] = useState<string | null>(null);
  // Auditoria de UX (A5): aberto a partir do detalhe do cliente, o
  // cliente vem fixo e o campo nem aparece no formulário.
  const [visitaClienteFixo, setVisitaClienteFixo] = useState(false);

  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfFileName, setPdfFileName] = useState('Relatorio_Visita.pdf');
  const [pdfTitle, setPdfTitle] = useState('Relatório de Visita Técnica');
  const [pdfSubtitle, setPdfSubtitle] = useState('');
  const [pdfError, setPdfError] = useState<string | null>(null);
  // Onda 4 — pacote pós-visita 1 clique (manifesto + plano + dossiê).
  const [pacoteVisita, setPacoteVisita] = useState<Visita | null>(null);

  // Exigências (módulo SIM)
  const [selectedExigenciaId, setSelectedExigenciaId] = useState<string | null>(null);
  const [exigenciaUploadOpen, setExigenciaUploadOpen] = useState(false);
  const [respostaForm, setRespostaForm] = useState<
    | { mode: 'create'; exigenciaId: string }
    | { mode: 'edit'; resposta: Resposta }
    | null
  >(null);
  const [generatingMinuta, setGeneratingMinuta] = useState(false);

  // Bloco 2A — modais de Financeiro, Agenda/Rotina e Tempo
  const [financeiroModalOpen, setFinanceiroModalOpen] = useState(false);
  const [editingFinanceiro, setEditingFinanceiro] = useState<Financeiro | null>(null);
  // Achado 3: cliente em foco/filtro da página que abriu o modal — vira
  // o cliente inicial do novo registro (como defaultVisitaEstabId).
  const [defaultFinanceiroEstabId, setDefaultFinanceiroEstabId] = useState<
    string | null
  >(null);
  // Auditoria de UX (A5): aberto a partir do detalhe do cliente, o
  // cliente vem fixo e o campo nem aparece no formulário.
  const [financeiroClienteFixo, setFinanceiroClienteFixo] = useState(false);
  const [defaultTempoEstabId, setDefaultTempoEstabId] = useState<string | null>(
    null
  );
  const [viewingRecibo, setViewingRecibo] = useState<Financeiro | null>(null);
  const [agendaModalOpen, setAgendaModalOpen] = useState(false);
  const [editingAgenda, setEditingAgenda] = useState<Agenda | null>(null);
  const [rotinaModalOpen, setRotinaModalOpen] = useState(false);
  const [editingRotina, setEditingRotina] = useState<Rotina | null>(null);
  const [tempoModalOpen, setTempoModalOpen] = useState(false);
  const [editingTempo, setEditingTempo] = useState<Tempo | null>(null);

  // Bloco 2B — modais de Documentos, Casos técnicos, ARTs e PACs
  const [documentoModalOpen, setDocumentoModalOpen] = useState(false);
  const [editingDocumento, setEditingDocumento] = useState<Doc | null>(null);
  // Achado 3: cliente em foco/filtro da página que abriu o modal.
  const [defaultDocumentoEstabId, setDefaultDocumentoEstabId] = useState<
    string | null
  >(null);
  const [casoModalOpen, setCasoModalOpen] = useState(false);
  const [editingCaso, setEditingCaso] = useState<Caso | null>(null);
  // Onda §59 — modal de perigos (biblioteca da RT).
  const [perigoModalOpen, setPerigoModalOpen] = useState(false);
  const [editingPerigo, setEditingPerigo] = useState<Perigo | null>(null);
  const [artModalOpen, setArtModalOpen] = useState(false);
  const [editingArt, setEditingArt] = useState<Art | null>(null);
  const [pacModalOpen, setPacModalOpen] = useState(false);
  const [editingPac, setEditingPac] = useState<Pac | null>(null);

  // Bloco 2C — modais de Legislação, Precificação e Portfólio
  const [normaModalOpen, setNormaModalOpen] = useState(false);
  const [verificacaoModal, setVerificacaoModal] = useState<{
    open: boolean;
    norma?: MonitorNorma | null;
  }>({ open: false });
  const [statusNorma, setStatusNorma] = useState<MonitorNorma | null>(null);
  const [premissasModalOpen, setPremissasModalOpen] = useState(false);
  // Onda 3B — modal de premissas de custo/preço do produto
  const [premissasProdutoModalOpen, setPremissasProdutoModalOpen] =
    useState(false);
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [editingPortfolio, setEditingPortfolio] = useState<PortfolioItem | null>(null);

  // Onda 3A — modais de Insumos, Produtos e ingredientes da ficha
  const [insumoModalOpen, setInsumoModalOpen] = useState(false);
  const [editingInsumo, setEditingInsumo] = useState<Insumo | null>(null);
  const [produtoModalOpen, setProdutoModalOpen] = useState(false);
  const [editingProduto, setEditingProduto] = useState<Produto | null>(null);
  const [produtoInsumoModalOpen, setProdutoInsumoModalOpen] = useState(false);
  const [editingProdutoInsumo, setEditingProdutoInsumo] = useState<ProdutoInsumo | null>(
    null
  );

  const demoRepo = useMemo(() => new DemoRepository(), []);
  const supabaseRepo = useMemo(() => new SupabaseRepository(), []);

  const repository: AppRepository =
    authState === 'authenticated' ? supabaseRepo : demoRepo;

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setBannerMessage({ type, text });
  }, []);

  useEffect(() => {
    if (!bannerMessage) return;
    const timer = window.setTimeout(() => setBannerMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [bannerMessage]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const forceDemo = params.get('autostart') === '1' || params.get('demo') === '1';

    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        if (forceDemo) {
          setAuthState('demo');
        } else {
          setAuthState(data.session ? 'authenticated' : 'login');
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthState(forceDemo ? 'demo' : 'login');
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        setAuthState('authenticated');
      } else {
        setAuthState((prev) => (prev === 'demo' ? 'demo' : 'login'));
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const fetchAllData = useCallback(async () => {
    if (authState !== 'authenticated' && authState !== 'demo') return;
    setLoadingData(true);
    setDataLoaded(false);
    setLoadError(null);
    try {
      const result = await repository.loadAll();
      setEstabs(result.estab);
      setAnexos(result.anexos);
      setChecklist(result.checklist);
      setVisitas(result.visitas);
      setReferenciasTemperatura(result.referenciasTemperatura);
      setVisitasTableMissing(Boolean(result.visitasTableMissing));
      setReferenciasTableMissing(Boolean(result.referenciasTableMissing));
      // Classificação de conteúdo do checklist (migração 011): no
      // Supabase, tabela ausente devolve array vazio sem quebrar.
      setRevisoes(result.revisoes);
      setChecklistSetor(result.checklistSetor);
      // Onda §63: fila do "Anexe" (tabela ausente da 029 → vazia).
      setRecebidos(result.recebidos);
      setDataLoaded(true);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os dados do sistema.'
      );
    } finally {
      setLoadingData(false);
    }
    // Exigências: carga separada e tolerante a falha — se a migração 002
    // ainda não foi aplicada no Supabase, as tabelas não existem e só o
    // módulo SIM fica indisponível (o restante do sistema continua).
    try {
      const sim = await repository.loadExigencias();
      setExigencias(sim.exigencias);
      setRespostas(sim.respostas);
      setExigenciasError(null);
    } catch (err) {
      setExigencias([]);
      setRespostas([]);
      setExigenciasError(
        err instanceof Error ? err.message : 'Não foi possível carregar as exigências.'
      );
    }
    // Bloco 2A (Financeiro, Agenda/Rotina, Tempo): carga separada e
    // tolerante a falha — se a migração 005 ainda não foi aplicada no
    // Supabase, as tabelas não existem e só o Bloco 2A fica indisponível
    // (o restante do sistema continua).
    try {
      const bloco2a = await repository.loadFinanceiro();
      setFinanceiro(bloco2a.financeiro);
      setAgenda(bloco2a.agenda);
      setRotinas(bloco2a.rotinas);
      setTempo(bloco2a.tempo);
      setContadorRecibos(bloco2a.contadorRecibos);
      setFinanceiroTableMissing(Boolean(bloco2a.financeiroTableMissing));
      setFinanceiroError(null);
    } catch (err) {
      setFinanceiro([]);
      setAgenda([]);
      setRotinas([]);
      setTempo([]);
      setContadorRecibos(0);
      setFinanceiroTableMissing(false);
      setFinanceiroError(
        err instanceof Error ? err.message : 'Não foi possível carregar o financeiro.'
      );
    }
    // Bloco 2B (Modelos, Documentos/Versões, Casos, ARTs, PACs): carga
    // separada e tolerante a falha — se a migração 006 ainda não foi
    // aplicada no Supabase, as tabelas não existem e só o Bloco 2B fica
    // indisponível (o restante do sistema continua).
    try {
      const modelosResult = await repository.loadModelos();
      setModelos(modelosResult.modelos);
      setModelosTableMissing(Boolean(modelosResult.modelosTableMissing));
      setDocs(await repository.loadDocs());
      setCasos(await repository.loadCasos());
      const artsResult = await repository.loadArts();
      setArts(artsResult.arts);
      setArtsTableMissing(Boolean(artsResult.artsTableMissing));
      const pacsResult = await repository.loadPacs();
      setPacs(pacsResult.pacs);
      setPacsTableMissing(Boolean(pacsResult.pacsTableMissing));
      setDocumentosError(null);
    } catch (err) {
      setModelos([]);
      setDocs([]);
      setCasos([]);
      setArts([]);
      setPacs([]);
      setModelosTableMissing(false);
      setArtsTableMissing(false);
      setPacsTableMissing(false);
      setDocumentosError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar modelos e documentos.'
      );
    }
    // Onda §75 — operação do cliente: carga tolerante (036 pode não
    // estar aplicada; só a página de Operação fica vazia).
    try {
      const operacaoResult = await repository.loadOperacao();
      setOperacao(operacaoResult.operacao);
      setOperacaoTableMissing(Boolean(operacaoResult.operacaoTableMissing));
    } catch {
      setOperacao([]);
      setOperacaoTableMissing(false);
    }
    // Onda §76 — auditorias: carga tolerante (038 pode não estar aplicada).
    try {
      const auditoriasResult = await repository.loadAuditorias();
      setAuditorias(auditoriasResult.auditorias);
      setAuditoriasTableMissing(Boolean(auditoriasResult.auditoriasTableMissing));
    } catch {
      setAuditorias([]);
      setAuditoriasTableMissing(false);
    }
    // Onda §59 — RNC inteligente (verificações de eficácia + perigos):
    // carga separada e tolerante a falha — se a migração 027 ainda não
    // foi aplicada no Supabase, as tabelas não existem e só a RNC
    // inteligente fica indisponível (o restante do sistema continua).
    try {
      setVerificacoesEficacia(await repository.loadVerificacoesEficacia());
      const perigosResult = await repository.loadPerigos();
      setPerigos(perigosResult.perigos);
      setPerigosTableMissing(Boolean(perigosResult.perigosTableMissing));
    } catch (err) {
      setVerificacoesEficacia([]);
      setPerigos([]);
      setPerigosTableMissing(false);
      setDocumentosError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar verificações de eficácia e perigos.'
      );
    }
    // Bloco 2C (Legislação, Precificação, Portfólio): carga separada e
    // tolerante a falha — se a migração 007 ainda não foi aplicada no
    // Supabase, as tabelas não existem e só o Bloco 2C fica indisponível
    // (o restante do sistema continua). As tabelas `monitor` (004) e
    // `precos` (003) já existem desde a Onda 1.
    try {
      const monitorResult = await repository.loadMonitor();
      setNormas(monitorResult.normas);
      setMonitorTableMissing(Boolean(monitorResult.monitorTableMissing));
      const verifResult = await repository.loadVerificacoes();
      setVerificacoes(verifResult.verificacoes);
      setVerificacoesTableMissing(Boolean(verifResult.verificacoesTableMissing));
      const precosResult = await repository.loadPrecos();
      setPrecos(precosResult.precos);
      setPrecosTableMissing(Boolean(precosResult.precosTableMissing));
      const portfolioResult = await repository.loadPortfolio();
      setPortfolio(portfolioResult.itens);
      setPortfolioTableMissing(Boolean(portfolioResult.portfolioTableMissing));
      setBloco2cError(null);
    } catch (err) {
      setNormas([]);
      setVerificacoes([]);
      setPrecos([]);
      setPortfolio([]);
      setMonitorTableMissing(false);
      setVerificacoesTableMissing(false);
      setPrecosTableMissing(false);
      setPortfolioTableMissing(false);
      setBloco2cError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar legislação, precificação e portfólio.'
      );
    }
    // Onda 3A (Insumos, Produtos/fichas técnicas): carga separada e
    // tolerante a falha — se a migração 009 ainda não foi aplicada no
    // Supabase, as tabelas não existem e só a Onda 3A fica indisponível
    // (o restante do sistema continua).
    try {
      const insumosResult = await repository.loadInsumos();
      setInsumos(insumosResult.insumos);
      setInsumosTableMissing(Boolean(insumosResult.insumosTableMissing));
      const produtosResult = await repository.loadProdutos();
      setProdutos(produtosResult.produtos);
      setProdutosTableMissing(Boolean(produtosResult.produtosTableMissing));
      setFichaTecnicaError(null);
    } catch (err) {
      setInsumos([]);
      setProdutos([]);
      setInsumosTableMissing(false);
      setProdutosTableMissing(false);
      setFichaTecnicaError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar insumos e produtos.'
      );
    }
    // Onda 3D (Treinamentos): carga separada e tolerante a falha — se
    // a migração 014 ainda não foi aplicada no Supabase, as tabelas não
    // existem e só os treinamentos ficam indisponíveis (o restante do
    // sistema continua). O progresso sem estabId (da própria RT) vem
    // junto com o de qualquer cliente.
    try {
      setTreinamentos(await repository.loadTreinamentos());
      setTreinamentoProgresso(await repository.loadProgresso());
      setTreinamentosError(null);
    } catch (err) {
      setTreinamentos([]);
      setTreinamentoProgresso([]);
      setTreinamentosError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os treinamentos.'
      );
    }
    // Onda §60 — catálogo de produtos padrão (migração 028): carga
    // separada e tolerante a falha — se a migração ainda não foi
    // aplicada no Supabase, a tabela não existe e só o catálogo (e o
    // picker de vínculo) fica indisponível; no demo o catálogo já vem
    // no seed. O restante do sistema continua.
    try {
      const catalogoResult = await repository.loadProdutosPadrao();
      setProdutosPadrao(catalogoResult.produtosPadrao);
      setProdutosPadraoTableMissing(
        Boolean(catalogoResult.produtosPadraoTableMissing)
      );
      setCatalogoError(null);
    } catch (err) {
      setProdutosPadrao([]);
      setProdutosPadraoTableMissing(false);
      setCatalogoError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o catálogo de produtos padrão.'
      );
    }
  }, [authState, repository]);

  useEffect(() => {
    if (authState === 'authenticated' || authState === 'demo') {
      void fetchAllData();
    }
  }, [authState, fetchAllData]);

  // Unified urgent alerts count across BOTH anexos AND checklist (active clients, expired or <= 60 days)
  const urgentAlertsCount = useMemo(() => {
    return collectValidadeAlerts(estabs, anexos, checklist).filter(
      (item) =>
        !item.estabArquivado &&
        (item.status === 'vencido' || item.status === 'vencendo')
    ).length;
  }, [estabs, anexos, checklist]);

  const exigenciasAlertCount = useMemo(() => {
    const activeIds = new Set(estabs.filter((e) => !e.arquivado).map((e) => e.id));
    return countPrazoAlertas(
      exigencias
        .filter((e) => e.status !== 'encerrada' && activeIds.has(e.estabId))
        .map((e) => e.prazo)
    );
  }, [estabs, exigencias]);

  // Onda §59 — cobrança da verificação de eficácia: nº de RNCs com
  // verificação vencida ou vencendo em até 3 dias (badge na sidebar).
  const verificacoesAlertCount = useMemo(
    () => alertasVerificacaoEficacia(visitas, verificacoesEficacia).length,
    [visitas, verificacoesEficacia]
  );

  const selectedClient = useMemo(
    () => (selectedClientId ? estabs.find((e) => e.id === selectedClientId) ?? null : null),
    [estabs, selectedClientId]
  );

  // Onda §59 — RNC selecionada (detalhe): visita + NC + cliente
  // resolvidos a partir do par (visitaId, ncId).
  const selectedRncVisita = useMemo(
    () =>
      selectedRnc ? visitas.find((v) => v.id === selectedRnc.visitaId) ?? null : null,
    [selectedRnc, visitas]
  );
  const selectedRncNc = useMemo(
    () =>
      selectedRncVisita && selectedRnc
        ? selectedRncVisita.ncs.find((n) => n.id === selectedRnc.ncId) ?? null
        : null,
    [selectedRncVisita, selectedRnc]
  );
  const selectedRncClient = useMemo(
    () =>
      selectedRncVisita
        ? estabs.find((e) => e.id === selectedRncVisita.estabId) ?? null
        : null,
    [selectedRncVisita, estabs]
  );

  const selectedProduto = useMemo(
    () =>
      selectedProdutoId
        ? produtos.find((p) => p.id === selectedProdutoId) ?? null
        : null,
    [produtos, selectedProdutoId]
  );

  const selectedExigencia = useMemo(
    () =>
      selectedExigenciaId
        ? exigencias.find((e) => e.id === selectedExigenciaId) ?? null
        : null,
    [exigencias, selectedExigenciaId]
  );

  // Onda §81 (vigilância/rota): documentos gerados já carregados,
  // agrupados por cliente para a rota de adequação na Legislação.
  const documentosPorClienteVigilancia = useMemo(() => {
    const porCliente: Record<
      string,
      Array<{ titulo: string; corpo?: string | null }>
    > = {};
    for (const doc of docs) {
      const lista = porCliente[doc.estabId] ?? [];
      lista.push({ titulo: doc.titulo, corpo: doc.corpo });
      porCliente[doc.estabId] = lista;
    }
    return porCliente;
  }, [docs]);

  const selectedTreinamento = useMemo(
    () =>
      selectedTreinamentoId
        ? treinamentos.find((t) => t.id === selectedTreinamentoId) ?? null
        : null,
    [treinamentos, selectedTreinamentoId]
  );

  const selectedExigenciaRespostas = useMemo(
    () =>
      selectedExigenciaId
        ? respostas
            .filter((r) => r.exigenciaId === selectedExigenciaId)
            .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
        : [],
    [respostas, selectedExigenciaId]
  );

  // Onda §75 — criar/editar registro de operação.
  const handleCreateOperacao = async (input: OperacaoRegistroInput) => {
    const created = await repository.createOperacao(input);
    setOperacaoTableMissing(false);
    setOperacao((prev) => [created, ...prev]);
  };
  const handleUpdateOperacao = async (
    id: string,
    patch: Partial<OperacaoRegistroInput>
  ) => {
    const updated = await repository.updateOperacao(id, patch);
    setOperacaoTableMissing(false);
    setOperacao((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  // Onda §76 — criar/editar auditoria.
  const handleCreateAuditoria = async (input: AuditoriaInput) => {
    const created = await repository.createAuditoria(input);
    setAuditoriasTableMissing(false);
    setAuditorias((prev) => [created, ...prev]);
  };
  const handleUpdateAuditoria = async (
    id: string,
    patch: Partial<AuditoriaInput>
  ) => {
    const updated = await repository.updateAuditoria(id, patch);
    setAuditoriasTableMissing(false);
    setAuditorias((prev) => prev.map((a) => (a.id === id ? updated : a)));
  };
  // Onda §76/§63 — NC proposta só vira NC/RNC com a confirmação de
  // 1 toque: cria a visita do cliente já com a NC vinculada ao achado.
  const handleConfirmarNcAuditoria = async (
    auditoria: Auditoria,
    achado: AchadoAuditoria
  ): Promise<{ visitaId: string; ncId: string }> => {
    if (!auditoria.estabId) {
      throw new Error('Auditoria sem cliente RT: o achado é o registro, sem NC/RNC do sistema.');
    }
    let seq = 0;
    const nc = montarNcProposta(
      auditoria,
      achado,
      () => `nc-aud-${Date.now().toString(36)}-${(++seq).toString(36)}`
    );
    if (!nc) throw new Error('Não foi possível montar a NC proposta.');
    const visita = await repository.createVisita({
      estabId: auditoria.estabId,
      data: auditoria.dataCampo ?? new Date().toISOString().slice(0, 10),
      tipo: 'Diagnóstico',
      status: 'Concluída',
      itens: [],
      nc: 1,
      ncs: [nc],
      temps: [],
      setores: ['Auditoria'],
      obs: `NC originada de auditoria (${auditoria.esquema}) — achado confirmado pela RT.`,
      pct: 0,
    });
    setVisitas((prev) =>
      [visita, ...prev].sort((a, b) => b.data.localeCompare(a.data))
    );
    showToast('success', 'NC/RNC criada no cliente a partir do achado da auditoria.');
    return { visitaId: visita.id, ncId: nc.id };
  };

  const handleNavigate = (section: NavSection2B) => {
    // Auditoria de UX (#1/#2): Calendário + Vencimentos são uma só
    // tela — quem chega por 'vencimentos' (link antigo, atalho)
    // cai no Calendário com os mesmos filtros.
    setActiveSection(section === 'vencimentos' ? 'calendario' : section);
    setSelectedClientId(null);
    setSelectedProdutoId(null);
    setSelectedTreinamentoId(null);
    // Onda §59 — sair do detalhe da RNC ao trocar de seção.
    setSelectedRnc(null);
    // Achado 22: sem exceção para Exigências — clicar no menu sempre
    // volta à lista (antes, o detalhe da exigência permanecia aberto).
    setSelectedExigenciaId(null);
    // Achado 19: sair da tela do produto descarta os dados do produto
    // anterior (itens, rótulos, erros) — nada de ficha velha na volta.
    setProdutoItens([]);
    setProdutoItensError(null);
    setRotulos([]);
    setRotulosError(null);
  };

  // §98 — rota de ação de 1 clique dos alertas (alertaRotaLogic):
  // destino é seção ou cliente/aba, executado nos callbacks existentes.
  const handleAcaoAlerta = (acao: AcaoSugerida) => {
    if (acao.destino.acao === 'abrir-cliente') {
      handleOpenClient(acao.destino.estabId, acao.destino.aba);
    } else {
      handleNavigate(acao.destino.secao);
    }
  };

  const handleOpenClient = (estabId: string, initialTab: ClientDetailTab = 'anexos') => {
    setSelectedClientId(estabId);
    setSelectedClientTab(initialTab);
    setActiveSection('clientes');
    // Onda §59 — sair do detalhe da RNC ao abrir a ficha do cliente.
    setSelectedRnc(null);
  };

  // Achado 20: busca global (CONTRATO §4) — cada resultado navega ao
  // seu contexto: cliente/anexo/visita/checklist abrem a ficha do
  // cliente (na aba pertinente) ou o visualizador; financeiro abre a
  // seção Financeiro.
  const handleSelectGlobalResult = (result: GlobalSearchResult) => {
    switch (result.tipo) {
      case 'cliente':
        handleOpenClient(result.estabId, 'anexos');
        break;
      case 'anexo':
        if (result.anexo) void handleOpenAnexo(result.anexo);
        break;
      case 'visita':
        handleOpenClient(result.estabId, 'visitas');
        break;
      case 'checklist':
        handleOpenClient(result.estabId, 'checklist');
        break;
      case 'financeiro':
        handleNavigate('financeiro');
        break;
      case 'caso':
        handleNavigate('casos');
        break;
      case 'perigo':
        handleNavigate('perigos');
        break;
    }
  };

  const handleOpenExigencia = (exigenciaId: string) => {
    setSelectedExigenciaId(exigenciaId);
    setActiveSection('exigencias');
  };

  const refreshExigencias = useCallback(async () => {
    try {
      const sim = await repository.loadExigencias();
      setExigencias(sim.exigencias);
      setRespostas(sim.respostas);
      setExigenciasError(null);
    } catch (err) {
      setExigenciasError(
        err instanceof Error ? err.message : 'Não foi possível recarregar as exigências.'
      );
    }
  }, [repository]);

  const handleSaveClient = async (input: EstabInput) => {
    if (editingClient) {
      const updated = await repository.updateEstab(editingClient.id, input, estabs);
      setEstabs((prev) =>
        prev
          .map((e) => (e.id === updated.id ? updated : e))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      );
      showToast('success', `Cadastro de "${updated.nome}" atualizado.`);
    } else {
      const created = await repository.createEstab(input, estabs);
      setEstabs((prev) =>
        [...prev, created].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      );
      showToast('success', `Cliente "${created.nome}" cadastrado com sucesso.`);
      // Achado 21: o cliente novo já abre na ficha (aba anexos), para a
      // RT começar a trabalhar nele sem voltar à lista.
      handleOpenClient(created.id, 'anexos');
    }
  };

  const handleToggleArchive = async (client: Estab, nextArquivado: boolean) => {
    const updated = await repository.setEstabArquivado(client, nextArquivado);
    setEstabs((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    showToast(
      'success',
      nextArquivado
        ? `"${updated.nome}" arquivado (estágio "${updated.situacao}" preservado).`
        : `"${updated.nome}" reativado (estágio "${updated.situacao}" preservado).`
    );
  };

  const handleUploadAnexo = async (params: UploadAnexoParams) => {
    const created = await repository.uploadAnexo(params);
    setAnexos((prev) => [created, ...prev]);
    showToast('success', `Anexo "${created.nome}" salvo na pasta ${created.pasta}.`);

    // Classificação em segundo plano (sem aguardar): o File original
    // vai direto para handleClassificarAnexo — nada de refetch do
    // Storage. Autonomia v1 (onda §63): o resultado vira proposta na
    // fila A revisar, nunca marca o checklist sozinho. Nunca quebra o
    // fluxo de upload: qualquer falha é absorvida aqui (o anexo
    // continua salvo; erro de leitura já manda para revisão dentro de
    // handleClassificarAnexo).
    void (async () => {
      setClassificandoAnexoIds((prev) => new Set(prev).add(created.id));
      try {
        await handleClassificarAnexo(created, params.file);
      } catch {
        // Melhor esforço: o anexo já está salvo e o upload não falhou.
      } finally {
        setClassificandoAnexoIds((prev) => {
          const next = new Set(prev);
          next.delete(created.id);
          return next;
        });
      }
    })();
  };

  const handleOpenAnexo = async (anexo: Anexo) => {
    setViewingAnexo(anexo);
    setViewingSomenteLeitura(false);
    setViewingUrl(null);
    setLoadingViewUrl(true);
    try {
      const cliente = estabs.find((e) => e.id === anexo.estabId);
      const url = await repository.getAnexoViewUrl(anexo, cliente?.nome);
      setViewingUrl(url);
    } catch {
      setViewingUrl(null);
    } finally {
      setLoadingViewUrl(false);
    }
  };

  const handleUpdateAnexoMeta = async (payload: {
    id: string;
    nome: string;
    pasta: string;
    validade: string | null;
    obs: string | null;
  }) => {
    const updated = await repository.updateAnexoMeta(payload);
    setAnexos((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    setViewingAnexo(updated);
    showToast('success', `Informações de "${updated.nome}" atualizadas.`);
  };

  const handleDeleteAnexo = async (anexo: Anexo) => {
    await repository.deleteAnexo(anexo);
    setAnexos((prev) => prev.filter((a) => a.id !== anexo.id));
    // Achado 9: mesma reversão do repositório no estado local — o item
    // 'tem' sustentado por este anexo volta para 'falta'.
    setChecklist((prev) =>
      prev.map((item) => reverterChecklistItemAposExcluirAnexo(item, anexo.id))
    );
    if (viewingAnexo?.id === anexo.id) {
      setViewingAnexo(null);
      setViewingUrl(null);
    }
    showToast('success', `Anexo "${anexo.nome}" removido.`);
  };

  // --- Módulo SIM: exigências e respostas ---

  const handleUploadExigencia = async (payload: ExigenciaUploadPayload) => {
    const params: UploadExigenciaParams = {
      estabId: payload.estabId,
      origem: payload.origem,
      numero: payload.numero,
      titulo: payload.titulo,
      prazo: payload.prazo,
      dataRecebimento: payload.dataRecebimento,
      obs: payload.obs,
      file: payload.file,
    };
    const created = await repository.uploadExigencia(params);
    setExigencias((prev) => [created, ...prev]);
    showToast(
      'success',
      `Exigência "${created.titulo ?? created.numero ?? 'sem título'}" registrada como recebida.`
    );
    setSelectedExigenciaId(created.id);
    setActiveSection('exigencias');
  };

  const handleUpdateExigenciaMeta = async (params: UpdateExigenciaMetaParams) => {
    const updated = await repository.updateExigenciaMeta(params);
    setExigencias((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    showToast('success', 'Dados da exigência atualizados.');
  };

  // Exigência como "anexo" só para exibição no AnexoViewerModal: o modal
  // roteia o viewport pelo nome/tipo e o botão Baixar usa a URL assinada.
  // O id com prefixo nunca colide com um anexo real, e o tamanho (não
  // registrado na exigência) fica 0 — o cabeçalho omite o tamanho quando é 0.
  // Edição de metadados fica desligada (somenteLeitura): os dados da
  // exigência são editados na tela dela.
  const exigenciaComoAnexo = (exigencia: Exigencia): Anexo => ({
    id: `exigencia:${exigencia.id}`,
    estabId: exigencia.estabId,
    visitaId: null,
    pasta: 'Exigências',
    nome: exigencia.arquivoNome ?? exigencia.titulo ?? exigencia.numero ?? 'Exigência',
    tipo: inferMimeFromName(exigencia.arquivoNome ?? '') || null,
    tamanho: 0,
    assetId: exigencia.arquivoAssetId ?? '',
    url: exigencia.arquivoUrl,
    validade: null,
    obs: exigencia.obs,
    enviadoEm: exigencia.dataRecebimento ?? exigencia.criadoEm,
    criadoEm: exigencia.criadoEm,
    atualizadoEm: exigencia.atualizadoEm,
  });

  const handleOpenExigenciaFile = async (exigencia: Exigencia) => {
    setViewingAnexo(exigenciaComoAnexo(exigencia));
    setViewingSomenteLeitura(true);
    setViewingUrl(null);
    setLoadingViewUrl(true);
    try {
      const cliente = estabs.find((e) => e.id === exigencia.estabId);
      const url = await repository.getExigenciaFileUrl(exigencia, cliente?.nome);
      setViewingUrl(url);
    } catch {
      setViewingUrl(null);
    } finally {
      setLoadingViewUrl(false);
    }
  };

  const handleGerarMinuta = async (exigencia: Exigencia) => {
    const configError = getSimWebappConfigError();
    if (configError) {
      showToast('error', configError);
      return;
    }
    if (generatingMinuta) return;
    const estab = estabs.find((e) => e.id === exigencia.estabId);
    if (!estab) {
      showToast('error', 'Estabelecimento da exigência não localizado.');
      return;
    }

    setGeneratingMinuta(true);
    try {
      const url = await repository.getExigenciaFileUrl(exigencia, estab.nome);
      if (!url) {
        throw new Error('Não foi possível obter o arquivo da exigência para enviar ao módulo SIM.');
      }
      const blob = await (await fetch(url)).blob();
      const arquivoBase64 = await blobToBase64(blob);
      const payload = buildSimWebappPayload({
        exigencia,
        estab,
        allEstabs: estabs,
        arquivoBase64,
        arquivoMime:
          blob.type || inferMimeFromName(exigencia.arquivoNome ?? '') || 'application/pdf',
        token: getSimWebappToken(),
      });
      const result = await gerarMinutaViaWebapp(payload);
      await refreshExigencias();
      showToast(
        'success',
        `Minuta gerada em rascunho pelo módulo SIM (${result.status ?? 'rascunho_pronto'}). Revise antes de aprovar.`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Falha ao gerar a minuta no módulo SIM.'
      );
    } finally {
      setGeneratingMinuta(false);
    }
  };

  const handleSaveRespostaForm = async (input: RespostaInput) => {
    if (!respostaForm) return;
    if (respostaForm.mode === 'create') {
      const created = await repository.createResposta(respostaForm.exigenciaId, input, 'manual');
      setRespostas((prev) => [created, ...prev]);
      showToast('success', 'Minuta manual salva como rascunho.');
    } else {
      const updated = await repository.updateRespostaMinuta(respostaForm.resposta.id, input);
      setRespostas((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      showToast('success', 'Rascunho da minuta atualizado.');
    }
    setRespostaForm(null);
  };

  const handleAprovarResposta = async (resposta: Resposta) => {
    const aprovadoPor = session?.user?.email ?? 'RT (modo demonstração)';
    const updated = await repository.aprovarResposta(resposta.id, aprovadoPor);
    setRespostas((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    showToast('success', `Minuta aprovada por ${updated.aprovadoPor}.`);
  };

  const handleMarcarRespostaEnviada = async (resposta: Resposta) => {
    const { resposta: updatedResposta, exigencia: updatedExigencia } =
      await repository.marcarRespostaEnviada(resposta.id);
    setRespostas((prev) => prev.map((r) => (r.id === updatedResposta.id ? updatedResposta : r)));
    setExigencias((prev) =>
      prev.map((e) => (e.id === updatedExigencia.id ? updatedExigencia : e))
    );
    showToast('success', 'Minuta marcada como enviada; exigência registrada como respondida.');
  };

  const handleEncerrarExigencia = async (exigencia: Exigencia) => {
    const updated = await repository.setExigenciaStatus(exigencia.id, 'encerrada');
    setExigencias((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    showToast('success', 'Exigência encerrada. O histórico foi preservado.');
  };

  const handleSaveChecklistItem = async (params: SaveChecklistItemParams) => {
    try {
      const saved = await repository.saveChecklistItem(params);
      setChecklist((prev) => {
        const exists = prev.some(
          (c) => c.id === saved.id || (c.estabId === saved.estabId && c.key === saved.key)
        );
        if (exists) {
          return prev.map((c) =>
            c.id === saved.id || (c.estabId === saved.estabId && c.key === saved.key)
              ? saved
              : c
          );
        }
        return [...prev, saved];
      });
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Erro ao atualizar item do checklist.'
      );
      throw err;
    }
  };

  const handleOpenNewVisita = (estabId?: string, clienteFixo = false) => {
    setEditingVisita(null);
    setDefaultVisitaEstabId(estabId ?? null);
    setVisitaClienteFixo(clienteFixo);
    setVisitaModalOpen(true);
  };

  const handleEditVisita = (visita: Visita) => {
    setEditingVisita(visita);
    setDefaultVisitaEstabId(visita.estabId);
    setVisitaClienteFixo(false);
    setVisitaModalOpen(true);
  };

  // Onda §62 (bug 3): retorna a visita salva para o modal poder
  // salvar-e-abrir a RNC com o id real, num clique só.
  const handleSaveVisita = async (
    input: VisitaInput,
    editingId?: string,
    // Onda §62: no salvar-e-abrir da RNC a oferta de PDF ao concluir
    // é suprimida — senão o PDF abriria junto da tela da RNC.
    opcoes?: { suprimirOfertaPdf?: boolean }
  ): Promise<Visita> => {
    if (editingId) {
      const statusAnterior =
        visitas.find((v) => v.id === editingId)?.status ?? null;
      const updated = await repository.updateVisita(editingId, input);
      setVisitasTableMissing(false);
      setVisitas((prev) =>
        prev
          .map((v) => (v.id === updated.id ? updated : v))
          .sort((a, b) => b.data.localeCompare(a.data))
      );
      showToast('success', `Visita técnica de ${formatDateBR(updated.data)} atualizada.`);
      if (!opcoes?.suprimirOfertaPdf) oferecerPdfAoConcluir(statusAnterior, updated);
      return updated;
    } else {
      const created = await repository.createVisita(input);
      setVisitasTableMissing(false);
      setVisitas((prev) =>
        [created, ...prev].sort((a, b) => b.data.localeCompare(a.data))
      );
      showToast('success', `Visita técnica de ${formatDateBR(created.data)} registrada.`);
      if (!opcoes?.suprimirOfertaPdf) oferecerPdfAoConcluir(null, created);
      return created;
    }
  };

  /**
   * Onda de aprimoramento geral — parte 2, #9 (GoAudits: "PDF automático
   * ao concluir"): quando a visita acaba de ser concluída, o relatório em
   * PDF abre na hora — a RT entrega o relatório sem voltar à lista de
   * visitas para procurar o botão "Gerar PDF". O modal já existe; aqui só
   * se aproxima a oferta do momento da conclusão.
   */
  const oferecerPdfAoConcluir = (statusAnterior: Visita['status'] | null, visita: Visita) => {
    if (!deveOferecerPdfAoConcluir(statusAnterior, visita.status)) return;
    const estab = estabs.find((e) => e.id === visita.estabId);
    if (!estab) return;
    // Onda 4: concluir abre o pacote pós-visita (relatório em PDF,
    // plano de ação com evidências e dossiê num clique só).
    setPacoteVisita(visita);
  };

  const handleDeleteVisita = async (visita: Visita) => {
    await repository.deleteVisita(visita.id);
    setVisitas((prev) => prev.filter((v) => v.id !== visita.id));
    showToast('success', `Visita técnica de ${formatDateBR(visita.data)} removida.`);
  };

  const handleSaveReferenciaTemperatura = async (
    ref: TempReferenciaLocal
  ): Promise<TempReferenciaLocal> => {
    const saved = await repository.saveReferenciaTemperatura(ref);
    setReferenciasTableMissing(false);
    setReferenciasTemperatura((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      const next = exists
        ? prev.map((r) => (r.id === saved.id ? saved : r))
        : [...prev, saved];
      return next.sort((a, b) => a.local.localeCompare(b.local, 'pt-BR'));
    });
    return saved;
  };

  // --- Bloco 2A: Financeiro, Agenda/Rotina, Controle de Tempo ---

  const refreshFinanceiro = useCallback(async () => {
    try {
      const bloco2a = await repository.loadFinanceiro();
      setFinanceiro(bloco2a.financeiro);
      setAgenda(bloco2a.agenda);
      setRotinas(bloco2a.rotinas);
      setTempo(bloco2a.tempo);
      setContadorRecibos(bloco2a.contadorRecibos);
      setFinanceiroTableMissing(Boolean(bloco2a.financeiroTableMissing));
      setFinanceiroError(null);
    } catch (err) {
      setFinanceiroError(
        err instanceof Error ? err.message : 'Não foi possível recarregar o financeiro.'
      );
    }
  }, [repository]);

  const handleSaveFinanceiro = async (input: FinanceiroInput, editingId?: string) => {
    if (editingId) {
      const updated = await repository.updateFinanceiro(editingId, input);
      setFinanceiroTableMissing(false);
      setFinanceiro((prev) =>
        prev.map((l) => (l.id === updated.id ? updated : l))
      );
      showToast('success', `Lançamento "${updated.descricao}" atualizado.`);
    } else {
      const created = await repository.createFinanceiro(input);
      setFinanceiroTableMissing(false);
      setFinanceiro((prev) => [...prev, created]);
      showToast('success', `Lançamento "${created.descricao}" registrado.`);
    }
  };

  // Só chamado após a confirmação no diálogo da FinanceiroPage (com a
  // forma de pagamento informada no ato): é aqui que o número de
  // recibo é gerado — nunca antes.
  const handleMarcarPago = async (id: string, formaPagamento: string) => {
    const updated = await repository.marcarFinanceiroPago(id, formaPagamento);
    setFinanceiro((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    // Ressincroniza o contador de recibos (o número só é gerado aqui).
    await refreshFinanceiro();
    // Auditoria de UX (#4/A3): o texto segue o tipo do lançamento —
    // "recebido" para "A receber", "pago" só para "A pagar".
    const verbo = updated.tipo === 'receber' ? 'recebido' : 'pago';
    showToast(
      'success',
      updated.numero
        ? `Lançamento marcado como ${verbo}. Recibo ${updated.numero} gerado.`
        : `Lançamento marcado como ${verbo}.`
    );
  };

  // Onda §75 — gerar cobranças mensais de um contrato recorrente.
  // Idempotente (dedupe na lógica pura); contrato sem cliente não gera
  // (lançamento financeiro exige cliente — FK no Supabase).
  const handleGerarRecorrentes = async (
    registro: OperacaoRegistro
  ): Promise<number> => {
    if (!registro.estabId) {
      throw new Error('Contrato sem cliente não gera cobrança — vincule um cliente ao contrato.');
    }
    const contrato: ContratoRecorrente = {
      id: registro.id,
      estabId: registro.estabId,
      tipo: dadoTexto(registro.dados, 'tipo') === 'pagar' ? 'pagar' : 'receber',
      descricao: dadoTexto(registro.dados, 'descricao') ?? registro.titulo,
      valor: dadoNumero(registro.dados, 'valor') ?? 0,
      diaVencimento: dadoNumero(registro.dados, 'diaVencimento') ?? 10,
      inicio: dadoTexto(registro.dados, 'inicio') ?? new Date().toISOString().slice(0, 7),
      fim: dadoTexto(registro.dados, 'fim'),
      ativo: registro.ativo,
      formaPagamento: dadoTexto(registro.dados, 'formaPagamento'),
      obs: dadoTexto(registro.dados, 'obs'),
    };
    const hoje = new Date().toISOString().slice(0, 10);
    const gerados = gerarLancamentosRecorrentes(
      contrato,
      financeiro,
      hoje,
      () => `fin-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      new Date().toISOString()
    );
    const criados: Financeiro[] = [];
    for (const g of gerados) {
      const l = g.lancamento;
      criados.push(
        await repository.createFinanceiro({
          estabId: l.estabId,
          tipo: l.tipo,
          descricao: l.descricao,
          valor: l.valor,
          vencimento: l.vencimento,
          formaPagamento: l.formaPagamento,
          cpfCnpjPagador: null,
          origemContratoId: l.origemContratoId ?? null,
          competencia: l.competencia ?? g.competencia,
        })
      );
    }
    if (criados.length > 0) {
      setFinanceiroTableMissing(false);
      setFinanceiro((prev) => [...prev, ...criados]);
    }
    return criados.length;
  };

  const handleSaveAgenda = async (input: AgendaInput, editingId?: string) => {
    if (editingId) {
      const updated = await repository.updateAgenda(editingId, input);
      setFinanceiroTableMissing(false);
      setAgenda((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      showToast('success', `Compromisso "${updated.titulo}" atualizado.`);
    } else {
      const created = await repository.createAgenda(input);
      setFinanceiroTableMissing(false);
      setAgenda((prev) => [...prev, created]);
      showToast('success', `Compromisso "${created.titulo}" registrado.`);
    }
  };

  const handleToggleFeito = async (id: string, feito: boolean) => {
    const updated = await repository.toggleAgendaFeito(id, feito);
    setAgenda((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  };

  const handleSaveRotina = async (input: RotinaInput, editingId?: string) => {
    if (editingId) {
      const updated = await repository.updateRotina(editingId, input);
      setFinanceiroTableMissing(false);
      setRotinas((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      showToast('success', `Rotina "${updated.titulo}" atualizada.`);
    } else {
      const created = await repository.createRotina(input);
      setFinanceiroTableMissing(false);
      setRotinas((prev) => [...prev, created]);
      showToast('success', `Rotina "${created.titulo}" registrada.`);
    }
  };

  const handleSaveTempo = async (input: TempoInput, editingId?: string) => {
    if (editingId) {
      const updated = await repository.updateTempo(editingId, input);
      setFinanceiroTableMissing(false);
      setTempo((prev) =>
        prev
          .map((t) => (t.id === updated.id ? updated : t))
          .sort((a, b) => b.data.localeCompare(a.data))
      );
      showToast('success', `Registro de ${formatDateBR(updated.data)} atualizado.`);
    } else {
      const created = await repository.createTempo(input);
      setFinanceiroTableMissing(false);
      setTempo((prev) =>
        [created, ...prev].sort((a, b) => b.data.localeCompare(a.data))
      );
      showToast('success', `Registro de ${formatDateBR(created.data)} cadastrado.`);
    }
  };

  // --- Bloco 2B: Modelos, Documentos/Versões, Casos técnicos ---

  const sortDocsRecentes = (lista: Doc[]): Doc[] =>
    [...lista].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));

  /**
   * Cria o Doc a partir de um modelo (ModeloPreviewModal): copia título e
   * corpo do modelo, grava modeloId e versão 1. O download do .docx é
   * feito pelo modal, após a criação.
   */
  const handleCreateDocFromModelo = async (input: DocInput): Promise<Doc> => {
    const created = await repository.createDoc(input);
    setModelosTableMissing(false);
    setDocs((prev) => sortDocsRecentes([created, ...prev]));
    showToast('success', `Documento "${created.titulo}" salvo em Documentos.`);
    return created;
  };

  const handleSaveDocumento = async (input: DocInput, editingId?: string) => {
    if (editingId) {
      const updated = await repository.updateDoc(editingId, {
        titulo: input.titulo,
        corpo: input.corpo ?? undefined,
        status: input.status,
      });
      setModelosTableMissing(false);
      setDocs((prev) =>
        sortDocsRecentes(prev.map((d) => (d.id === updated.id ? updated : d)))
      );
      showToast(
        'success',
        `Documento "${updated.titulo}" atualizado (v${updated.versao}).`
      );
    } else {
      const created = await repository.createDoc(input);
      setModelosTableMissing(false);
      setDocs((prev) => sortDocsRecentes([created, ...prev]));
      showToast('success', `Documento "${created.titulo}" criado.`);
    }
  };

  const handleLoadVersoes = async (docId: string): Promise<Versao[]> => {
    return repository.loadVersoes(docId);
  };

  const handleSaveCaso = async (input: CasoInput, editingId?: string) => {
    if (editingId) {
      const updated = await repository.updateCaso(editingId, input);
      setCasos((prev) =>
        prev
          .map((c) => (c.id === updated.id ? updated : c))
          .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
      );
      showToast('success', 'Caso técnico atualizado.');
    } else {
      const created = await repository.createCaso(input);
      setCasos((prev) =>
        [created, ...prev].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
      );
      // Onda §59 — caso registrado a partir de uma RNC: vincular a NC
      // ao caso novo (o caso nasce sem nome de cliente, na base global).
      if (casoLinkNc) {
        await handleUpdateNc(casoLinkNc.visitaId, casoLinkNc.ncId, {
          casoId: created.id,
        });
        setCasoLinkNc(null);
      }
      setCasoPrefill(null);
      showToast('success', 'Caso técnico registrado.');
    }
  };

  // --- Onda §59: RNC inteligente ---

  const handleOpenRnc = (visita: Visita, nc: VisitaNc) => {
    setSelectedRnc({ visitaId: visita.id, ncId: nc.id });
    // A RNC abre como tela própria: fechar o modal da visita, se aberto.
    setVisitaModalOpen(false);
  };

  /** Atualiza uma NC dentro da visita (o JSONB `visitas.ncs` é
   *  reescrito inteiro via updateVisita). */
  const handleUpdateNc = async (
    visitaId: string,
    ncId: string,
    patch: Partial<VisitaNc>
  ) => {
    const visita = visitas.find((v) => v.id === visitaId);
    if (!visita) return;
    const nextNcs = visita.ncs.map((n) =>
      n.id === ncId ? { ...n, ...patch } : n
    );
    const updated = await repository.updateVisita(visitaId, {
      estabId: visita.estabId,
      data: visita.data,
      tipo: visita.tipo,
      status: visita.status,
      setores: visita.setores,
      itens: visita.itens,
      nc: contarNcs({ itens: visita.itens, ncs: nextNcs }),
      ncs: nextNcs,
      temps: visita.temps,
      obs: visita.obs,
      pct: visita.pct,
      // assinatura omitida de propósito: undefined = preservar o
      // registro de ciência/recusa gravado (nunca apagar ao editar NC).
    });
    setVisitas((prev) =>
      prev
        .map((v) => (v.id === updated.id ? updated : v))
        .sort((a, b) => b.data.localeCompare(a.data))
    );
  };

  const handleRegistrarVerificacaoEficacia = async (
    input: VerificacaoEficaciaInput
  ) => {
    const created = await repository.registrarVerificacaoEficacia(input);
    setVerificacoesEficacia((prev) =>
      [created, ...prev].sort((a, b) => b.verificadoEm.localeCompare(a.verificadoEm))
    );
  };

  const handleSavePerigo = async (input: PerigoInput, editingId?: string) => {
    if (editingId) {
      const updated = await repository.updatePerigo(editingId, input);
      setPerigos((prev) =>
        prev
          .map((p) => (p.id === updated.id ? updated : p))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      );
      showToast('success', `Perigo "${updated.nome}" atualizado.`);
    } else {
      const created = await repository.createPerigo(input);
      setPerigosTableMissing(false);
      setPerigos((prev) =>
        [created, ...prev].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      );
      showToast('success', `Perigo "${created.nome}" registrado.`);
    }
  };

  /** "Registrar como caso técnico" a partir de uma RNC: abre o
   *  CasoFormModal com o pré-preenchimento anonimizado e guarda o
   *  contexto para vincular a NC ao caso criado (handleSaveCaso). */
  const handleRegistrarCasoTecnico = (
    prefill: CasoInput,
    visitaId: string,
    ncId: string
  ) => {
    setCasoPrefill(prefill);
    setCasoLinkNc({ visitaId, ncId });
    setEditingCaso(null);
    setCasoModalOpen(true);
  };

  /** Patch parcial de caso (o repositório mescla com o atual) — usado
   *  pelo detalhe da RNC: marcar resolvido e sincronizar causa raiz. */
  const handleUpdateCasoPatch = async (id: string, patch: Partial<CasoInput>) => {
    const updated = await repository.updateCaso(id, patch);
    setCasos((prev) =>
      prev
        .map((c) => (c.id === updated.id ? updated : c))
        .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    );
  };

  /** Atualização de NC vinda do detalhe da RNC (a página passa a NC
   *  inteira já com o patch aplicado). */
  const handleUpdateNcFromRnc = async (nc: VisitaNc) => {
    if (!selectedRnc) return;
    await handleUpdateNc(selectedRnc.visitaId, nc.id, nc);
  };

  const handleSaveArt = async (input: ArtInput, editingId?: string) => {
    const sortArtsRecentes = (lista: Art[]): Art[] =>
      [...lista].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
    if (editingId) {
      const updated = await repository.updateArt(editingId, input);
      setArtsTableMissing(false);
      setArts((prev) =>
        sortArtsRecentes(prev.map((a) => (a.id === updated.id ? updated : a)))
      );
      showToast('success', 'ART atualizada.');
    } else {
      const created = await repository.createArt(input);
      setArtsTableMissing(false);
      setArts((prev) => sortArtsRecentes([created, ...prev]));
      showToast('success', 'ART registrada.');
    }
  };

  // Renovação (art. 17): cria uma nova ART como rascunho, copiando tipo,
  // tomador e atividade da ART emitida, e abre o formulário para a RT
  // preencher os dados novos após o cadastro no Siscad.
  const handleRenewArt = async (art: Art) => {
    const vencida = isArtVencida(art);
    const created = await repository.createArt(buildRenewalArtInput(art));
    setArtsTableMissing(false);
    setArts((prev) =>
      [created, ...prev].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
    );
    setEditingArt(created);
    setArtModalOpen(true);
    showToast(
      'success',
      vencida
        ? 'ART vencida — nova ART criada como rascunho para renovação. Confira os dados e cadastre a renovação no Siscad antes do vencimento da próxima vigência.'
        : 'Nova ART criada como rascunho para renovação. Confira os dados e cadastre a renovação no Siscad.'
    );
  };

  const handleSavePac = async (input: PacInput, editingId?: string) => {
    if (editingId) {
      const updated = await repository.updatePac(editingId, input);
      setPacsTableMissing(false);
      setPacs((prev) =>
        prev
          .map((p) => (p.id === updated.id ? updated : p))
          .sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR'))
      );
      showToast('success', 'PAC atualizado.');
    } else {
      const created = await repository.createPac(input);
      setPacsTableMissing(false);
      setPacs((prev) =>
        [created, ...prev].sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR'))
      );
      showToast('success', 'PAC registrado.');
    }
  };

  // --- Onda 3A: Insumos, Produtos (fichas técnicas) e composição ---

  const loadProdutoItens = async (produtoId: string) => {
    setProdutoItensLoading(true);
    setProdutoItensError(null);
    try {
      const result = await repository.loadProdutoInsumos(produtoId);
      setProdutoItens(result.itens);
      setProdutoItensTableMissing(Boolean(result.produtoInsumosTableMissing));
    } catch (err) {
      setProdutoItens([]);
      setProdutoItensTableMissing(false);
      setProdutoItensError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os ingredientes da ficha.'
      );
    } finally {
      setProdutoItensLoading(false);
    }
  };

  const handleOpenProduto = (produto: Produto) => {
    // Achado 19: limpar ANTES de iniciar a nova carga — sem isso, a
    // ficha do produto anterior fica visível até a nova carga chegar
    // (e, se ela falhar, a ficha velha fica como se fosse a nova).
    setProdutoItens([]);
    setProdutoItensError(null);
    setRotulos([]);
    setRotulosError(null);
    setSelectedProdutoId(produto.id);
    setActiveSection('produtos');
    void loadProdutoItens(produto.id);
    void loadRotulos(produto.id);
  };

  // Achado 19: sair do detalhe do produto descarta itens, rótulos e
  // erros do produto anterior.
  const handleCloseProduto = () => {
    setSelectedProdutoId(null);
    setProdutoItens([]);
    setProdutoItensError(null);
    setRotulos([]);
    setRotulosError(null);
  };

  // --- Onda 3C: rótulos do produto (tabela `produto_rotulos`,
  // migração 013) ---
  const loadRotulos = async (produtoId: string) => {
    setRotulosLoading(true);
    setRotulosError(null);
    try {
      const result = await repository.loadRotulos(produtoId);
      setRotulos(result.rotulos);
      setRotulosTableMissing(Boolean(result.rotulosTableMissing));
    } catch (err) {
      setRotulos([]);
      setRotulosTableMissing(false);
      setRotulosError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os rótulos do produto.',
      );
    } finally {
      setRotulosLoading(false);
    }
  };

  const handleSaveRotulo = async (rotulo: Rotulo) => {
    const saved = await repository.saveRotulo(rotulo);
    setRotulosTableMissing(false);
    setRotulos((prev) => {
      const existe = prev.some((r) => r.id === saved.id);
      const next = existe
        ? prev.map((r) => (r.id === saved.id ? saved : r))
        : [saved, ...prev];
      return next.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    });
    showToast(
      'success',
      saved.status === 'revisado'
        ? 'Rótulo marcado como revisado.'
        : 'Rascunho de rótulo salvo.',
    );
  };

  const handleAprovarRotulo = async (rotuloId: string, aprovadoPor: string) => {
    const approved = await repository.aprovarRotulo(rotuloId, aprovadoPor);
    setRotulosTableMissing(false);
    setRotulos((prev) =>
      prev.map((r) => (r.id === approved.id ? approved : r)),
    );
    showToast('success', `Rótulo aprovado por ${aprovadoPor}.`);
  };

  const handleSaveRegistroSim = async (registroSim: string | null) => {
    if (!selectedProduto) return;
    const updated = await repository.updateProduto(selectedProduto.id, {
      registroSim,
    });
    setProdutosTableMissing(false);
    setProdutos((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p)),
    );
    showToast('success', 'Registro do SIM salvo no produto.');
  };

  // --- Onda 3D: treinamentos (tabelas `treinamentos` /
  // `treinamento_progresso`, migração 014) ---
  const handleOpenTreinamento = (treinamento: Treinamento) => {
    setSelectedTreinamentoId(treinamento.id);
    setActiveSection('treinamentos');
  };

  const handleConcluirLicao = async (params: ConcluirLicaoParams) => {
    setSavingLicaoId(params.licaoId);
    try {
      const saved = await repository.concluirLicao(params);
      // Recarrega o progresso (o concluirLicao é idempotente — se o
      // registro já existia, volta o existente sem duplicar).
      setTreinamentoProgresso(await repository.loadProgresso());
      showToast('success', `Lição concluída por ${saved.por}.`);
    } finally {
      setSavingLicaoId(null);
    }
  };

  const handleSaveInsumo = async (input: InsumoFormInput, editingId?: string) => {
    if (editingId) {
      const updated = await repository.updateInsumo(editingId, input);
      setInsumosTableMissing(false);
      setInsumos((prev) =>
        prev
          .map((i) => (i.id === updated.id ? updated : i))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      );
      showToast('success', 'Insumo atualizado.');
    } else {
      const created = await repository.createInsumo(input);
      setInsumosTableMissing(false);
      setInsumos((prev) =>
        [created, ...prev].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      );
      showToast('success', 'Insumo cadastrado.');
    }
  };

  const handleSaveProduto = async (input: ProdutoFormInput, editingId?: string) => {
    if (editingId) {
      const updated = await repository.updateProduto(editingId, input);
      setProdutosTableMissing(false);
      setProdutos((prev) =>
        prev
          .map((p) => (p.id === updated.id ? updated : p))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      );
      showToast('success', 'Produto atualizado.');
    } else {
      const created = await repository.createProduto(input);
      setProdutosTableMissing(false);
      setProdutos((prev) =>
        [created, ...prev].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      );
      showToast('success', 'Produto criado — abra a ficha para adicionar os ingredientes.');
    }
  };

  // Onda §62 — "Vincular a produto" do catálogo: grava só o vínculo
  // pelo mesmo update de produto já existente (sem duplicar a
  // lógica de persistência do ProdutoFormModal).
  const handleVincularProdutoPadrao = async (
    produtoId: string,
    produtoPadraoId: string
  ) => {
    const updated = await repository.updateProduto(produtoId, {
      produtoPadraoId,
    });
    setProdutosTableMissing(false);
    setProdutos((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    showToast('success', 'Produto vinculado ao produto-padrão.');
  };

  const handleSaveProdutoInsumo = async (
    input: ProdutoInsumoFormInput,
    editingId?: string
  ) => {
    if (editingId) {
      const updated = await repository.updateProdutoInsumo(editingId, input);
      setProdutoItensTableMissing(false);
      setProdutoItens((prev) =>
        prev
          .map((i) => (i.id === updated.id ? updated : i))
          .sort((a, b) => a.ordem - b.ordem)
      );
      showToast('success', 'Ingrediente atualizado.');
    } else {
      const created = await repository.createProdutoInsumo(input);
      setProdutoItensTableMissing(false);
      setProdutoItens((prev) => [...prev, created].sort((a, b) => a.ordem - b.ordem));
      showToast('success', 'Ingrediente adicionado à ficha.');
    }
  };

  // Onda planilhas interativas — edição inline da ficha: a linha
  // mostra "Registrado", por isso não há toast aqui. A remoção de
  // item NÃO entra nesta onda (§44: sem DELETE na v1).
  const handleUpdateItemFicha = async (
    itemId: string,
    patch: { quantidadeBruta: number; quantidadeLiquida: number }
  ) => {
    const updated = await repository.updateProdutoInsumo(itemId, patch);
    setProdutoItensTableMissing(false);
    setProdutoItens((prev) =>
      prev
        .map((i) => (i.id === updated.id ? updated : i))
        .sort((a, b) => a.ordem - b.ordem)
    );
  };

  // --- Bloco 2C: Legislação (monitor/verificações), Precificação, Portfólio ---

  const usuarioAtual = session?.user?.email ?? 'RT (modo demonstração)';

  const handleSaveNorma = async (input: NormaFormInput) => {
    const created = await repository.createMonitorNorma({
      norma: input.norma,
      urlFonte: input.urlFonte,
      por: usuarioAtual,
    });
    setMonitorTableMissing(false);
    setNormas((prev) =>
      [...prev, created].sort((a, b) => a.norma.localeCompare(b.norma, 'pt-BR'))
    );
    showToast('success', `Norma "${created.norma}" cadastrada como a conferir.`);
  };

  /**
   * Registra a verificação e atualiza a norma (verificadaEm = agora,
   * por = usuário). CONTRATO §3 regra 9: se o resultado for mudança, a
   * norma NÃO muda de status sozinha — a decisão é da RT, em ação
   * separada (handleDecidirStatusNorma).
   */
  const handleSaveVerificacao = async (input: VerificacaoFormInput) => {
    const created = await repository.createVerificacao({
      norma: input.norma,
      resultado: input.resultado,
      detalhe: input.detalhe,
      link: input.link,
      por: usuarioAtual,
    });
    setVerificacoesTableMissing(false);
    setVerificacoes((prev) =>
      [created, ...prev].sort((a, b) => b.verificadoEm.localeCompare(a.verificadoEm))
    );
    const norma = normas.find((n) => n.norma === input.norma);
    if (norma) {
      const patch: { verificadaEm: string; por: string; urlFonte?: string | null } = {
        verificadaEm: created.verificadoEm ?? new Date().toISOString(),
        por: usuarioAtual,
      };
      // Onda de aprimoramento geral (F13): o link informado na verificação
      // vira a fonte oficial da norma quando ela ainda não tem URL — é ele
      // que faz o botão "Abrir fonte oficial" aparecer no card.
      if (deveSalvarUrlFonteNaNorma(norma.urlFonte, input.link)) {
        patch.urlFonte = input.link;
      }
      const updated = await repository.updateMonitorNorma(norma.id, patch);
      setNormas((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    }
    if (input.resultado === 'mudanca') {
      showToast(
        'success',
        `Mudança detectada em "${input.norma}" — aguardando decisão da RT.`
      );
    } else if (input.resultado === 'falha') {
      showToast('success', `Falha registrada na verificação de "${input.norma}".`);
    } else {
      showToast('success', `Verificação registrada: sem mudança em "${input.norma}".`);
    }
  };

  const handleDecidirStatusNorma = async (
    norma: MonitorNorma,
    input: StatusNormaInput
  ) => {
    const updated = await repository.updateMonitorNorma(norma.id, {
      status: input.status,
      urlFonte: input.link,
      verificadaEm: new Date().toISOString(),
      por: usuarioAtual,
    });
    setNormas((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    showToast(
      'success',
      `Status de "${updated.norma}" atualizado para ${
        input.status === 'vigente' ? 'vigente' : 'revogada'
      }.`
    );
  };

  // --- Classificação de conteúdo do checklist (migração 011) ---
  // CONTRATO §3 regra 1; PLANO-ONDA3 §4; DECISOES-ONDA2 §29 (Q7: limiar
  // ≥ 0,90; Q8: ASO nunca automática). A leitura é sempre local (PDF com
  // texto, sem envio de dado); o caminho Gemini NUNCA é chamado aqui
  // (CLASSIFICACAO_IA_HABILITADA é false — ver o comentário em
  // handleClassificarAnexo).

  const revisoesPendentesCount = useMemo(
    () => revisoes.filter((r) => r.status === 'pendente').length,
    [revisoes]
  );

  const handleCreateRevisao = async (input: {
    estabId: string;
    anexoId: string | null;
    classificacaoSugerida: string | null;
    confianca: number | null;
    trechoLido: string | null;
    motivo: string;
    fonteLeitura: FonteLeitura;
  }): Promise<RevisaoClassificacao> => {
    const created = await repository.createRevisao(input);
    setRevisoes((prev) => [created, ...prev]);
    return created;
  };

  /**
   * Decide uma revisão com um clique. Aceitar marca o item no checklist
   * como "Tem (confirmado pela RT)" — a marcação é feita pelo próprio
   * repositório (decidirRevisao) e o checklist local é recarregado aqui
   * para refletir a marcação; rejeitar não marca nada. Quando a revisão
   * não traz sugestão, a RT escolhe o item na página e ele é passado
   * aqui como itemKey (o repositório grava o item escolhido na revisão).
   */
  const handleDecidirRevisao = async (
    id: string,
    aceitar: boolean,
    itemKey?: string
  ) => {
    const revisao = revisoes.find((r) => r.id === id);
    if (!revisao) return;
    const chave = itemKey ?? revisao.classificacaoSugerida ?? null;
    if (aceitar && !chave) {
      showToast('error', 'Escolha o item do checklist antes de aceitar.');
      return;
    }
    try {
      const updated = await repository.decidirRevisao(id, aceitar, usuarioAtual, itemKey);
      setRevisoes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (aceitar) {
        // O repositório marcou o item; recarregar o checklist local.
        try {
          const result = await repository.loadAll();
          setChecklist(result.checklist);
          setRevisoes(result.revisoes);
        } catch {
          // Mantém o estado local; o checklist atualiza no próximo carregamento.
        }
        showToast('success', 'Item marcado como Tem (confirmado pela RT).');
      } else {
        showToast('success', 'Revisão rejeitada — nada foi marcado no checklist.');
      }
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Erro ao decidir a revisão.'
      );
      throw err;
    }
  };

  /**
   * Confirma um extra por ramo 'a_conferir' (Rodada 8 — onda de normas
   * municipais): o repositório muda só o status da linha para
   * 'confirmado' e a lista local é recarregada aqui.
   */
  const handleConfirmarExtra = async (id: string) => {
    try {
      const updated = await repository.updateChecklistSetor(id, 'confirmado');
      setChecklistSetor((prev) =>
        prev.map((e) => (e.id === updated.id ? updated : e))
      );
      showToast('success', 'Extra por ramo confirmado.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Erro ao confirmar o extra por ramo.'
      );
      throw err;
    }
  };

  /**
   * Cria um extra por ramo 'a_conferir' (base ampliada — Implementação
   * B, §58): o repositório valida segmento/chave e duplicata; a lista
   * local ganha o novo extra.
   */
  const handleCriarExtra = async (input: ChecklistSetorInput) => {
    try {
      const criado = await repository.createChecklistSetor(input);
      setChecklistSetor((prev) => [...prev, criado]);
      showToast('success', 'Extra por ramo criado (a conferir).');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Erro ao criar o extra por ramo.'
      );
      throw err;
    }
  };

  // --- Onda §63: assistente v1 determinístico + "Anexe" universal ---
  // SEM camada de IA: chips/busca leem os registros já carregados
  // (assistenteLogic) e o Anexe propõe um plano (anexeLogic) que só a
  // confirmação da RT executa. Autonomia v1: nada grava sozinho, nem
  // checklist. O log sombra só guarda metadados (montarAcaoSombra) e
  // nunca quebra o fluxo (registrarAcaoSombra é tolerante).

  const registrarSombra = async (input: {
    recebidoId: string | null;
    estabId: string | null;
    tipoAcao:
      | 'anexo_recebido'
      | 'plano_proposto'
      | 'plano_confirmado'
      | 'plano_descartado'
      | 'expurgo'
      | 'limpeza_descartados'
      | 'classificacao_proposta';
    tipoDocumento: string | null;
    camposChecados: string[];
    score: number | null;
    decisao: string;
  }): Promise<void> => {
    try {
      await repository.registrarAcaoSombra(
        montarAcaoSombra({ ...input, agora: new Date() })
      );
    } catch {
      // O repositório já é tolerante; aqui é só a última rede — o log
      // sombra nunca pode quebrar o fluxo da RT.
    }
  };

  const abrirAssistente = (modo?: 'anexe' | 'perguntar') => {
    setAssistenteFocoInicial(modo ?? 'anexe');
    // Cliente de contexto: a ficha aberta no momento da abertura (o
    // Anexe usa como sugestão quando o documento não identifica).
    setAssistenteContextoEstabId(selectedClientId);
    setAssistenteAberto(true);
  };

  const dadosAssistente = (): AssistenteDados => ({
    estabs,
    anexos,
    checklist,
    visitas,
    exigencias,
    revisoes,
    recebidos,
  });

  const handlePerguntarAssistente = (
    chip: AssistenteChip,
    estabId?: string
  ): AssistenteResposta => {
    const hoje = new Date();
    switch (chip) {
      case 'vencem_30_dias':
        return responderVencemEm30Dias(dadosAssistente(), hoje);
      case 'ncs_abertas':
        return responderNcsAbertas(dadosAssistente(), hoje);
      case 'pendencias_cliente':
        if (!estabId) {
          return {
            titulo: 'Pendências do cliente',
            resumo: 'Escolha o cliente para ver as pendências dele.',
            itens: [],
          };
        }
        return responderPendenciasCliente(dadosAssistente(), estabId, hoje);
    }
  };

  const handleBuscarAssistente = (query: string): AssistenteResposta =>
    buscarEstruturado(query, dadosAssistente());

  const handleAbrirFonteAssistente = (fonte: AssistenteFonteRef) => {
    switch (fonte.tipo) {
      case 'recebido':
        // O recebido vive na fila do próprio painel: mantém aberto.
        setAssistenteFocoInicial('anexe');
        return;
      case 'cliente':
        setAssistenteAberto(false);
        handleOpenClient(fonte.estabId ?? fonte.id, 'anexos');
        return;
      case 'checklist':
        setAssistenteAberto(false);
        if (fonte.estabId) handleOpenClient(fonte.estabId, 'checklist');
        return;
      case 'anexo': {
        setAssistenteAberto(false);
        const anexo = anexos.find((a) => a.id === fonte.id);
        if (anexo) {
          void handleOpenAnexo(anexo);
        } else if (fonte.estabId) {
          handleOpenClient(fonte.estabId, 'anexos');
        }
        return;
      }
      case 'visita': {
        setAssistenteAberto(false);
        const visita = visitas.find((v) => v.id === fonte.id);
        const estabId = visita?.estabId ?? fonte.estabId;
        if (estabId) handleOpenClient(estabId, 'visitas');
        return;
      }
      case 'nc': {
        setAssistenteAberto(false);
        const visita = visitas.find((v) =>
          v.ncs.some((nc) => nc.id === fonte.id)
        );
        const nc = visita?.ncs.find((n) => n.id === fonte.id);
        if (visita && nc) {
          handleOpenRnc(visita, nc);
        } else if (fonte.estabId) {
          handleOpenClient(fonte.estabId, 'visitas');
        }
        return;
      }
      case 'exigencia':
        setAssistenteAberto(false);
        handleOpenExigencia(fonte.id);
        return;
    }
  };

  /**
   * Pipeline do "Anexe": compressão/validação → recebimento gravado
   * (status 'recebido' ANTES de ler — nada se perde) → leitura local
   * do PDF + identificação do cliente pelo CNPJ + classificação
   * determinística → plano proposto gravado como 'a_revisar'. Foto/
   * DOCX não têm leitura local: mesmo caminho, plano sem sugestão de
   * item. NADA grava automaticamente: nem checklist, nem pasta final
   * — só o recebido + a proposta, aguardando a RT.
   */
  const handleAnexarArquivo = async (file: File): Promise<void> => {
    setProcessandoAnexe(true);
    try {
      // Validação/compressão antes do recebimento: formato inválido ou
      // arquivo grande demais nem entra (erro claro para a RT).
      let preparado: File;
      try {
        preparado = (await prepareFileForUpload(file)).file;
      } catch (err) {
        showToast(
          'error',
          err instanceof Error
            ? err.message
            : 'Não foi possível preparar o arquivo para envio.'
        );
        throw err;
      }

      const contexto =
        estabs.find((e) => e.id === assistenteContextoEstabId) ?? null;

      let recebido: AssistenteRecebido;
      try {
        recebido = await repository.receberArquivo({
          file: preparado,
          nome: preparado.name,
        });
      } catch (err) {
        showToast(
          'error',
          err instanceof Error
            ? err.message
            : 'Não foi possível receber o arquivo agora.'
        );
        throw err;
      }
      setRecebidos((prev) => [recebido, ...prev]);
      await registrarSombra({
        recebidoId: recebido.id,
        estabId: contexto?.id ?? null,
        tipoAcao: 'anexo_recebido',
        tipoDocumento: null,
        camposChecados: [],
        score: null,
        decisao: 'recebido',
      });

      // Daqui em diante, qualquer falha deixa o recebido 'a_revisar'
      // com motivo 'ilegivel' — o arquivo nunca some da fila.
      try {
        const ehPdf =
          preparado.type === 'application/pdf' ||
          preparado.name.toLowerCase().endsWith('.pdf');
        let identificado: Estab | null = null;
        let resultado: ResultadoClassificacaoUpload;
        if (ehPdf) {
          // Leitura única: o texto identifica o cliente pelo CNPJ e o
          // mesmo documento lido alimenta a classificação (leitor
          // injetado), sem ler o PDF duas vezes.
          const { lerPdfLocal } = await import('./services/leitorDocumento');
          const doc = await lerPdfLocal(preparado);
          identificado = identificarClientePorCnpj(doc.texto, estabs);
          resultado = await classificarArquivoEnviado(
            {
              arquivo: preparado,
              tipo: preparado.type || null,
              nome: preparado.name,
              cnpjCliente: identificado?.cnpj ?? contexto?.cnpj ?? '',
              hoje: new Date(),
            },
            async () => doc
          );
        } else {
          // Foto/DOCX: classificarArquivoEnviado devolve 'aRevisar' com
          // o motivo próprio, sem leitura.
          resultado = await classificarArquivoEnviado({
            arquivo: preparado,
            tipo: preparado.type || null,
            nome: preparado.name,
            cnpjCliente: contexto?.cnpj ?? '',
            hoje: new Date(),
          });
        }

        const plano = montarPlanoAnexe({
          resultado,
          estabIdentificado: identificado,
          estabContexto: contexto,
        });
        const atualizado = await repository.atualizarRecebido(recebido.id, {
          estabId: plano.estabIdSugerido,
          status: plano.statusDestino,
          // ASO: a sugestão de item NÃO é gravada — o painel pré-
          // selecionaria o item de ASO no select e o plano passaria a
          // "sugerir" marcar ASO, o que a autonomia v1 proíbe. Se a RT
          // escolher o item manualmente, é decisão dela e marca igual.
          classificacaoSugerida: plano.ehAso
            ? null
            : plano.checklistKeySugerida,
          confianca: plano.confianca,
          motivo: plano.motivo,
          validadeSugerida: plano.validadeSugerida,
          pastaSugerida: plano.pastaSugerida,
          ehAso: plano.ehAso,
        });
        setRecebidos((prev) =>
          prev.map((r) => (r.id === atualizado.id ? atualizado : r))
        );
        await registrarSombra({
          recebidoId: recebido.id,
          estabId: plano.estabIdSugerido,
          tipoAcao: 'plano_proposto',
          tipoDocumento: plano.checklistKeySugerida,
          camposChecados: camposChecadosDaClassificacao(resultado),
          score: plano.confianca,
          decisao: 'a_revisar',
        });
        showToast(
          'success',
          `Arquivo "${atualizado.nome}" recebido. ${rotuloMotivoAnexe(plano.motivo)}`
        );
      } catch {
        // Falha depois do recebimento: o arquivo fica na fila para a
        // RT decidir manualmente — nunca some, nunca grava sozinho.
        try {
          const atualizado = await repository.atualizarRecebido(recebido.id, {
            estabId: contexto?.id ?? null,
            status: 'a_revisar',
            motivo: 'ilegivel',
          });
          setRecebidos((prev) =>
            prev.map((r) => (r.id === atualizado.id ? atualizado : r))
          );
        } catch {
          // Nem a atualização deu: o recebido continua 'recebido' na
          // fila (visível no painel) para decisão manual.
        }
        await registrarSombra({
          recebidoId: recebido.id,
          estabId: contexto?.id ?? null,
          tipoAcao: 'plano_proposto',
          tipoDocumento: null,
          camposChecados: [],
          score: null,
          decisao: 'a_revisar',
        });
        showToast(
          'error',
          `Recebi "${recebido.nome}", mas não consegui ler/classificar agora — ele ficou na fila para você revisar e arquivar manualmente.`
        );
      }
    } finally {
      setProcessandoAnexe(false);
    }
  };

  const handleConfirmarPlanoAnexe = async (
    recebidoId: string,
    ajustes: AssistenteConfirmacaoPlano
  ): Promise<void> => {
    const recebido = recebidos.find((r) => r.id === recebidoId);
    if (!recebido) {
      showToast('error', 'Arquivo recebido não localizado na fila.');
      throw new Error('Arquivo recebido não localizado na fila.');
    }
    let arquivado: AssistenteRecebido;
    let anexo: Anexo;
    try {
      ({ recebido: arquivado, anexo } = await repository.arquivarRecebido(
        recebido,
        {
          estabId: ajustes.estabId,
          pasta: ajustes.pasta,
          validade: ajustes.validade,
        }
      ));
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'Não foi possível arquivar o arquivo agora.'
      );
      throw err;
    }
    setAnexos((prev) => [anexo, ...prev]);
    setRecebidos((prev) =>
      prev.map((r) => (r.id === arquivado.id ? arquivado : r))
    );

    // Marcar o checklist só com o item que a RT confirmou no painel
    // (inclui ASO escolhido manualmente por ela — decisão dela).
    let marcouChecklist = false;
    if (ajustes.checklistKey) {
      try {
        await handleSaveChecklistItem({
          estabId: ajustes.estabId,
          key: ajustes.checklistKey,
          status: 'tem',
          anexoId: anexo.id,
          validade: ajustes.validade,
          origemTem: 'confirmado_rt',
          temEm: new Date().toISOString(),
          temArquivoId: anexo.id,
        });
        marcouChecklist = true;
      } catch {
        // handleSaveChecklistItem já avisou; o arquivo está arquivado.
        showToast(
          'error',
          `"${anexo.nome}" foi arquivado, mas não consegui marcar o item do checklist — marque manualmente na ficha do cliente.`
        );
      }
    }
    await registrarSombra({
      recebidoId: arquivado.id,
      estabId: ajustes.estabId,
      tipoAcao: 'plano_confirmado',
      tipoDocumento: ajustes.checklistKey ?? recebido.classificacaoSugerida,
      camposChecados: [],
      score: recebido.confianca,
      decisao: 'confirmado_rt',
    });
    if (!ajustes.checklistKey || marcouChecklist) {
      const cliente = estabs.find((e) => e.id === ajustes.estabId);
      showToast(
        'success',
        `"${anexo.nome}" arquivado na pasta ${anexo.pasta}${cliente ? ` de ${cliente.nome}` : ''}${marcouChecklist ? ' e item marcado como Tem (confirmado pela RT)' : ''}.`
      );
    }
  };

  const handleDescartarRecebido = async (recebidoId: string): Promise<void> => {
    const recebido = recebidos.find((r) => r.id === recebidoId);
    try {
      const atualizado = await repository.descartarRecebido(recebidoId);
      setRecebidos((prev) =>
        prev.map((r) => (r.id === atualizado.id ? atualizado : r))
      );
      await registrarSombra({
        recebidoId,
        estabId: recebido?.estabId ?? null,
        tipoAcao: 'plano_descartado',
        tipoDocumento: recebido?.classificacaoSugerida ?? null,
        camposChecados: [],
        score: recebido?.confianca ?? null,
        decisao: 'descartado_rt',
      });
      showToast(
        'success',
        `"${atualizado.nome}" descartado. O arquivo sai na limpeza dos descartados.`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Não foi possível descartar agora.'
      );
      throw err;
    }
  };

  const handleExpurgarRecebido = async (recebidoId: string): Promise<void> => {
    const recebido = recebidos.find((r) => r.id === recebidoId);
    try {
      await repository.expurgarRecebido(recebidoId);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Não foi possível expurgar agora.'
      );
      throw err;
    }
    setRecebidos((prev) => prev.filter((r) => r.id !== recebidoId));
    // Sombra DEPOIS do expurgo, com recebidoId null: o vínculo final
    // seria null de qualquer forma (FK ON DELETE SET NULL da 029), e
    // assim o log só afirma um expurgo que realmente aconteceu. O log
    // sombra permanece, só com metadados.
    await registrarSombra({
      recebidoId: null,
      estabId: recebido?.estabId ?? null,
      tipoAcao: 'expurgo',
      tipoDocumento: recebido?.classificacaoSugerida ?? null,
      camposChecados: [],
      score: recebido?.confianca ?? null,
      decisao: 'expurgado_rt',
    });
    showToast(
      'success',
      `"${recebido?.nome ?? 'Arquivo'}" expurgado — arquivo e registro apagados de vez.`
    );
  };

  const handleLimparDescartados = async (): Promise<void> => {
    const ids = selecionarDescartadosParaLimpeza(recebidos, new Date(), {
      forcarTodos: true,
    });
    if (ids.length === 0) {
      showToast('success', 'Nenhum arquivo descartado para limpar.');
      return;
    }
    try {
      const atualizados = await repository.limparDescartados(ids);
      const porId = new Map(atualizados.map((r) => [r.id, r]));
      setRecebidos((prev) => prev.map((r) => porId.get(r.id) ?? r));
      await registrarSombra({
        recebidoId: null,
        estabId: null,
        tipoAcao: 'limpeza_descartados',
        tipoDocumento: null,
        camposChecados: [],
        score: null,
        decisao: 'limpeza_rt',
      });
      showToast(
        'success',
        `${pluralizar(atualizados.length, 'arquivo descartado removido', 'arquivos descartados removidos')} do armazenamento. Os registros foram mantidos.`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'Não foi possível limpar os descartados agora.'
      );
      throw err;
    }
  };

  /**
   * Classifica o conteúdo de um anexo (botão "Classificar conteúdo" na aba
   * de anexos do cliente): caminho único de decisão em
   * classificarArquivoEnviado — lê o PDF localmente e decide pela lógica
   * determinística. AUTONOMIA v1 (onda §63, §61): NADA grava
   * automaticamente, nem checklist, até a calibração — o 'marcarTem' do
   * classificador (que no §33 marcava "Tem (automático)" sozinho) vira
   * PROPOSTA na fila "A revisar" existente, com sugestão/confiança, e o
   * aceite em 1 toque da RT marca "Tem (confirmado pela RT)". Imagens
   * vão direto para revisão (o leitor local só lê PDF com texto) e erro
   * de leitura/fetch também — sem quebrar a tela. O segundo parâmetro
   * opcional recebe o arquivo já em mãos (upload): nesse caso lê o
   * arquivo direto, sem buscar o blob pela URL.
   */
  const handleClassificarAnexo = async (anexo: Anexo, arquivo?: Blob) => {
    const estab = estabs.find((e) => e.id === anexo.estabId);
    if (!estab) {
      showToast('error', 'Cliente do anexo não localizado.');
      return;
    }

    // Ponto de extensão Gemini (CONTRATO §5; PLANO-ONDA3 §4, Q7): o caminho
    // Gemini (visão) só existe quando CLASSIFICACAO_IA_HABILITADA for true —
    // hoje a flag é false e o caminho Gemini NUNCA é chamado aqui; a leitura
    // é sempre local (PDF com texto, sem envio de dado) e o que não dá para
    // ler localmente vai para a fila "A revisar".
    let blob: Blob;
    try {
      if (arquivo) {
        blob = arquivo;
      } else {
        const url = await repository.getAnexoViewUrl(anexo, estab.nome);
        if (!url) {
          throw new Error('Não foi possível obter o arquivo do anexo.');
        }
        blob = await (await fetch(url)).blob();
      }
    } catch {
      // Erro no fetch: não quebra a tela — vai para revisão como ilegível.
      try {
        await handleCreateRevisao({
          estabId: anexo.estabId,
          anexoId: anexo.id,
          classificacaoSugerida: null,
          confianca: null,
          trechoLido: null,
          motivo: 'ilegivel',
          fonteLeitura: 'local',
        });
      } catch {
        // Se nem a revisão puder ser registrada, só avisa.
      }
      showToast(
        'error',
        'Não foi possível ler o conteúdo do arquivo — enviado para a fila A revisar.'
      );
      return;
    }

    const resultado = await classificarArquivoEnviado({
      arquivo: blob,
      tipo: arquivo?.type ? arquivo.type : anexo.tipo,
      nome: anexo.nome,
      cnpjCliente: estab.cnpj ?? '',
      hoje: new Date(),
    });

    if (resultado.tipo === 'marcarTem') {
      // Autonomia v1 (§61/§63): as 4 checagens passaram, mas NADA é
      // marcado sozinho até a calibração — vira proposta pendente na
      // fila A revisar (aceite em 1 toque marca Tem confirmado_rt via
      // decidirRevisao). O motivo gravado é a frase legível porque a
      // RevisaoClassificacaoPage exibe motivo desconhecido cru (nunca
      // código interno na tela da RT); o código técnico da proposta
      // fica no log sombra ('classificacao_proposta'). Sem trechoLido:
      // a proposta não precisa guardar trecho do documento.
      await handleCreateRevisao({
        estabId: anexo.estabId,
        anexoId: anexo.id,
        classificacaoSugerida: resultado.chave,
        confianca: resultado.confianca,
        trechoLido: null,
        motivo:
          'Documento reconhecido e conferido — aguardando sua confirmação para marcar como Tem',
        fonteLeitura: 'local',
      });
      await registrarSombra({
        recebidoId: null,
        estabId: anexo.estabId,
        tipoAcao: 'classificacao_proposta',
        tipoDocumento: resultado.chave,
        camposChecados: camposChecadosDaClassificacao(resultado),
        score: resultado.confianca,
        decisao: 'proposto',
      });
      const tituloItem =
        getCatDocByKey(resultado.chave)?.titulo ?? resultado.chave;
      const confiancaPct = Math.round(resultado.confianca * 100);
      showToast(
        'success',
        `Li "${anexo.nome}" e entendi como "${tituloItem}" (confiança ${confiancaPct}%) — proposto na fila A revisar, aguardando sua confirmação.` +
          (resultado.validade
            ? ` Validade lida: ${formatDateBR(resultado.validade)}.`
            : '')
      );
      return;
    }

    await handleCreateRevisao({
      estabId: anexo.estabId,
      anexoId: anexo.id,
      classificacaoSugerida: resultado.classificacaoSugerida,
      confianca: resultado.confianca,
      trechoLido: resultado.trechoLido,
      motivo: resultado.motivo,
      fonteLeitura: resultado.fonteLeitura,
    });
    if (resultado.motivo === 'imagem_sem_leitura_local') {
      showToast(
        'success',
        'Imagens ainda não são lidas localmente — enviado para revisão.'
      );
    } else if (resultado.motivo === 'documento_word_sem_leitura_local') {
      showToast(
        'success',
        'Documentos Word ainda não são lidos localmente — enviado para revisão.'
      );
    } else {
      // Auditoria de UX (A6/#14): explicar o que a leitura entendeu
      // (ou não entendeu) — com a sugestão, quando houver.
      const sugestao =
        resultado.classificacaoSugerida !== null
          ? getCatDocByKey(resultado.classificacaoSugerida)?.titulo ??
            resultado.classificacaoSugerida
          : null;
      const confiancaPct =
        resultado.confianca !== null ? Math.round(resultado.confianca * 100) : null;
      showToast(
        'success',
        `Li "${anexo.nome}" mas não consegui classificar com segurança — enviado para a fila A revisar.` +
          (sugestao
            ? ` Sugestão: "${sugestao}"${confiancaPct !== null ? ` (confiança ${confiancaPct}%)` : ''}.`
            : '')
      );
    }
  };

  /**
   * Editar as premissas volta `confirmadas` para false: a confirmação
   * vale para os valores revisados, não para valores alterados depois
   * dela (CONTRATO §3 regra 5).
   */
  const handleSavePremissas = async (input: PremissasFormInput) => {
    const updated = await repository.updatePremissas({
      ...input,
      confirmadas: false,
    });
    setPrecosTableMissing(false);
    setPrecos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showToast(
      'success',
      'Premissas atualizadas — confirme novamente para valerem como preço final.'
    );
  };

  const handleConfirmarPremissas = async () => {
    const updated = await repository.updatePremissas({ confirmadas: true });
    setPrecosTableMissing(false);
    setPrecos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showToast('success', 'Premissas confirmadas — os valores valem como preço final.');
  };

  // --- Onda 3B: premissas de custo/preço do produto (espelha as
  // premissas de serviços acima; CONTRATO §3 regra 5) ---

  /**
   * Editar as premissas de produto volta `confirmadas` para false: a
   * confirmação vale para os valores revisados, não para valores
   * alterados depois dela.
   */
  const handleSavePremissasProduto = async (
    input: PremissasProdutoFormInput
  ) => {
    const updated = await repository.updatePremissasProduto({
      ...input,
      confirmadas: false,
    });
    setPrecosTableMissing(false);
    setPrecos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showToast(
      'success',
      'Premissas de produto atualizadas — confirme novamente para valerem como preço final.'
    );
  };

  const handleConfirmarPremissasProduto = async () => {
    const updated = await repository.updatePremissasProduto({
      confirmadas: true,
    });
    setPrecosTableMissing(false);
    setPrecos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showToast(
      'success',
      'Premissas de produto confirmadas — os valores valem como preço final.'
    );
  };

  const handleCriarPremissasProduto = async () => {
    const updated = await repository.updatePremissasProduto({});
    setPrecosTableMissing(false);
    setPrecos((prev) =>
      prev.some((p) => p.id === updated.id)
        ? prev.map((p) => (p.id === updated.id ? updated : p))
        : [...prev, updated]
    );
    showToast(
      'success',
      'Premissas de produto criadas com os valores padrão — revise e confirme.'
    );
  };

  const handleSaveProdutoExtras = async (input: {
    custoEmbalagem: number;
    custoMaoObra: number;
    custoEnergia: number;
  }) => {
    if (!selectedProduto) return;
    const updated = await repository.updateProduto(selectedProduto.id, input);
    setProdutosTableMissing(false);
    setProdutos((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    showToast('success', 'Custos extras salvos na ficha do produto.');
  };

  const handleSalvarCalculoProduto = async (input: {
    custoCalculado: number | null;
    precoSugerido: number | null;
  }) => {
    if (!selectedProduto) return;
    const updated = await repository.updateProduto(selectedProduto.id, input);
    setProdutosTableMissing(false);
    setProdutos((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    showToast('success', 'Cálculo salvo na ficha do produto.');
  };

  const handleConfirmarPrecoProduto = async (preco: number) => {
    if (!selectedProduto) return;
    const updated = await repository.updateProduto(selectedProduto.id, {
      precoConfirmado: preco,
    });
    setProdutosTableMissing(false);
    setProdutos((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    showToast('success', 'Preço confirmado para o produto.');
  };

  const handleEditPrecoConfirmadoProduto = async (preco: number) => {
    if (!selectedProduto) return;
    const updated = await repository.updateProduto(selectedProduto.id, {
      precoConfirmado: preco,
    });
    setProdutosTableMissing(false);
    setProdutos((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    showToast('success', 'Preço confirmado atualizado.');
  };

  const handleSavePortfolioItem = async (
    input: PortfolioFormInput,
    editingId?: string
  ) => {
    if (editingId) {
      const updated = await repository.updatePortfolioItem(editingId, {
        titulo: input.titulo,
        descricao: input.descricao,
        area: input.area,
        visivel: input.visivel,
      });
      setPortfolioTableMissing(false);
      setPortfolio((prev) =>
        prev
          .map((i) => (i.id === updated.id ? updated : i))
          .sort((a, b) => a.ordem - b.ordem)
      );
      showToast('success', 'Item do portfólio atualizado.');
    } else {
      const maxOrdem = portfolio.reduce((max, i) => Math.max(max, i.ordem), 0);
      const created = await repository.createPortfolioItem({
        titulo: input.titulo,
        descricao: input.descricao,
        area: input.area,
        ordem: maxOrdem + 1,
      });
      setPortfolioTableMissing(false);
      setPortfolio((prev) =>
        [...prev, created].sort((a, b) => a.ordem - b.ordem)
      );
      showToast('success', `Item "${created.titulo}" adicionado à lista de serviços.`);
    }
  };

  const handleTogglePortfolioVisivel = async (item: PortfolioItem) => {
    const updated = await repository.updatePortfolioItem(item.id, {
      visivel: !item.visivel,
    });
    setPortfolio((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    showToast(
      'success',
      updated.visivel
        ? `"${updated.titulo}" visível na lista de serviços.`
        : `"${updated.titulo}" oculto da lista de serviços.`
    );
  };

  const handleMoverPortfolio = async (
    item: PortfolioItem,
    direcao: 'subir' | 'descer'
  ) => {
    const ordenados = [...portfolio].sort((a, b) => a.ordem - b.ordem);
    const index = ordenados.findIndex((i) => i.id === item.id);
    const vizinhoIndex = direcao === 'subir' ? index - 1 : index + 1;
    const vizinho = ordenados[vizinhoIndex];
    if (index < 0 || !vizinho) return;
    const atualizadoItem = await repository.updatePortfolioItem(item.id, {
      ordem: vizinho.ordem,
    });
    const atualizadoVizinho = await repository.updatePortfolioItem(vizinho.id, {
      ordem: item.ordem,
    });
    setPortfolio((prev) =>
      prev
        .map((i) =>
          i.id === atualizadoItem.id
            ? atualizadoItem
            : i.id === atualizadoVizinho.id
              ? atualizadoVizinho
              : i
        )
        .sort((a, b) => a.ordem - b.ordem)
    );
    showToast('success', 'Ordem do portfólio atualizada.');
  };

  const handleGenerateVisitaPdf = async (visita: Visita, estab: Estab) => {
    if (pdfUrl && pdfUrl.startsWith('blob:')) {
      URL.revokeObjectURL(pdfUrl);
    }
    setPdfUrl(null);
    setPdfError(null);
    setPdfTitle(`Relatório de Visita — ${estab.nome}`);
    setPdfSubtitle(
      `${formatDateBR(visita.data)} · ${visita.tipo} · Conformidade ${visita.pct
        .toFixed(1)
        .replace('.', ',')}%`
    );
    setPdfModalOpen(true);
    setPdfGenerating(true);

    try {
      const { url, fileName } = await generateVisitaPdfBlobUrl(visita, estab);
      setPdfUrl(url);
      setPdfFileName(fileName);
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o relatório em PDF.'
      );
    } finally {
      setPdfGenerating(false);
    }
  };

  const handleClosePdfModal = () => {
    if (pdfUrl && pdfUrl.startsWith('blob:')) {
      URL.revokeObjectURL(pdfUrl);
    }
    setPdfUrl(null);
    setPdfError(null);
    setPdfModalOpen(false);
  };

  const handleImportBackup = async (
    parsed: ParsedBackupV17,
    replaceExisting: boolean
  ) => {
    const summary = await repository.importBackup(parsed, replaceExisting);
    await fetchAllData();
    const totalImported =
      summary.estabImported +
      summary.anexosImported +
      summary.checklistImported +
      summary.visitasImported;
    const totalKept =
      summary.estabKept +
      summary.anexosKept +
      summary.checklistKept +
      summary.visitasKept;
    const totalReplaced =
      summary.estabReplaced +
      summary.anexosReplaced +
      summary.checklistReplaced +
      summary.visitasReplaced;
    const conflictSuffix =
      summary.estabCnpjConflicts.length > 0
        ? ` (${pluralizar(summary.estabCnpjConflicts.length, 'conflito de CNPJ pulado', 'conflitos de CNPJ pulados')}).`
        : '.';

    showToast(
      'success',
      replaceExisting
        ? `Backup importado: ${pluralizar(totalImported, 'novo', 'novos')} e ${pluralizar(totalReplaced, 'substituído', 'substituídos')}${conflictSuffix}`
        : `Backup importado: ${pluralizar(totalImported, 'novo', 'novos')} e ${pluralizar(totalKept, 'existente mantido', 'existentes mantidos')}${conflictSuffix}`
    );
    return summary;
  };

  const handleSignOut = async () => {
    // §100 onda 5: logout expurga a fila offline inteira e a chave de sessão.
    expurgarFilaGravada('logout');
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSelectedClientId(null);
    setActiveSection('inicio');
    // Auditoria de UX (#3/#10): "Sair da conta" sempre leva à tela de
    // entrada — nunca recarrega o painel silenciosamente (antes, sem
    // Supabase, caía direto em 'demo').
    setAuthState('login');
  };

  // Valores iniciais do modal de minuta: precisa rodar antes dos returns
  // condicionais para manter a mesma ordem de hooks entre renders.
  // (Antes ficava depois dos returns de 'checking'/'login' e a troca
  // entre a tela de login e o sistema quebrava a ordem dos hooks,
  // deixando a tela em branco no modo demonstração. Correção trazida
  // do AI Studio em 10/12/2026 — §30.)
  const respostaFormInitial = useMemo(
    () =>
      respostaForm?.mode === 'edit'
        ? {
            minuta: respostaForm.resposta.minuta,
            normasCitadas: respostaForm.resposta.normasCitadas,
            planoAcao: respostaForm.resposta.planoAcao,
            obs: respostaForm.resposta.obs,
          }
        : undefined,
    [respostaForm]
  );

  // §79: landing pública pronta no código (?landing=1), NÃO publicada
  // sem a Marci pedir. Sem login, sem dado de cliente.
  if (new URLSearchParams(window.location.search).get('landing') === '1') {
    return <LandingPage onEntrar={() => setAuthState('login')} />;
  }

  if (authState === 'checking') {
    return (
      <div className="min-h-screen bg-[#FAF7F1] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <img
            src="/lockup.png"
            alt="Por Trás do Alimento"
            className="w-28 h-auto mx-auto opacity-90"
          />
          <p className="text-sm text-[#8C7B6E]">Verificando sessão...</p>
        </div>
      </div>
    );
  }

  if (authState === 'login') {
    return (
      <LoginPage
        onEnterDemo={() => setAuthState('demo')}
        onAuthSuccess={() => setAuthState('authenticated')}
      />
    );
  }

  const viewingClientName = viewingAnexo
    ? estabs.find((e) => e.id === viewingAnexo.estabId)?.nome ?? 'Estabelecimento'
    : '';

  // Título e valores iniciais do modal de minuta (com narrowing seguro).
  // useMemo: o objeto `initial` precisa ter identidade estável entre renders,
  // senão o useEffect do modal apagaria o rascunho que a RT está digitando.
  const respostaFormExigencia = respostaForm
    ? exigencias.find(
        (e) =>
          e.id ===
          (respostaForm.mode === 'create'
            ? respostaForm.exigenciaId
            : respostaForm.resposta.exigenciaId)
      ) ?? null
    : null;
  const respostaFormTitulo =
    respostaFormExigencia?.titulo ?? respostaFormExigencia?.numero ?? 'Exigência';

  return (
    <Layout
      activeSection={activeSection}
      onNavigate={handleNavigate}
      mode={repository.mode}
      userEmail={session?.user?.email ?? null}
      urgentAlertsCount={urgentAlertsCount}
      exigenciasAlertCount={exigenciasAlertCount}
      verificacoesAlertCount={verificacoesAlertCount}
      revisoesPendentesCount={revisoesPendentesCount}
      onOpenAssistente={() => abrirAssistente()}
      onSignOut={handleSignOut}
      onSwitchToLogin={
        isSupabaseConfigured && authState === 'demo'
          ? () => setAuthState('login')
          : undefined
      }
      onSearchGlobal={(query) =>
        searchGlobal(query, {
          estabs,
          anexos,
          visitas,
          checklist,
          financeiro,
          casos,
          perigos,
        })
      }
      onSelectGlobalResult={handleSelectGlobalResult}
    >
      {/* Feedback Toast / Error Banner */}
      {bannerMessage && (
        <div
          role="status"
          className={`mb-6 px-4 py-3 rounded-md border text-sm flex items-center justify-between gap-3 ${
            bannerMessage.type === 'success'
              ? 'bg-[#4A7A60] border-[#4A7A60] text-[#FAF7F1]'
              : 'bg-[#F7E8E6] border-[#D8B4B0] text-[#8F2D2D]'
          }`}
        >
          <span>{bannerMessage.text}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="text-xs underline underline-offset-2 shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-wrap items-center justify-between gap-3"
        >
          <div>
            <p className="font-semibold">Erro ao conectar ao banco de dados</p>
            <p className="text-xs mt-0.5">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={() => void fetchAllData()}
            className="px-3 py-1.5 text-xs rounded bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323]"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Onda §59 — detalhe da RNC: quando há uma RNC selecionada,
       *  ela substitui a seção ativa (sem item de menu próprio). */}
      {selectedRnc && selectedRncVisita && selectedRncNc && selectedRncClient ? (
        <RncDetailPage
          visita={selectedRncVisita}
          nc={selectedRncNc}
          estab={selectedRncClient}
          casos={casos}
          verificacoesEficacia={verificacoesEficacia}
          pacs={pacs}
          normas={normas}
          ncAbertasCliente={
            resumoNaoConformidades(visitas, exigencias, undefined, casos, verificacoesEficacia)
              .porCliente[selectedRncClient.id]?.abertas ?? 0
          }
          pacsDesatualizadosCliente={
            resumoPacsPorStatus(pacs, selectedRncClient.id).desatualizado
          }
          verificadoPor={session?.user?.email ?? 'RT (modo demonstração)'}
          onBack={() => setSelectedRnc(null)}
          onUpdateNc={handleUpdateNcFromRnc}
          onRegistrarVerificacao={handleRegistrarVerificacaoEficacia}
          onUpdateCaso={handleUpdateCasoPatch}
          onRegistrarCasoTecnico={(prefill) =>
            handleRegistrarCasoTecnico(prefill, selectedRnc.visitaId, selectedRnc.ncId)
          }
          onEditCaso={(caso) => {
            setEditingCaso(caso);
            setCasoPrefill(null);
            setCasoLinkNc(null);
            setCasoModalOpen(true);
          }}
          onNavigatePacs={() => {
            setSelectedRnc(null);
            handleNavigate('pacs');
          }}
          onNavigateLegislacao={() => {
            setSelectedRnc(null);
            handleNavigate('legislacao');
          }}
          onNavigatePerigos={() => {
            setSelectedRnc(null);
            handleNavigate('perigos');
          }}
        />
      ) : (
        <>

      {activeSection === 'inicio' && (
        <InicioPage
          estabs={estabs}
          anexos={anexos}
          checklist={checklist}
          visitas={visitas}
          exigencias={exigencias}
          loading={loadingData}
          normas={normas}
          verificacoes={verificacoes}
          pacs={pacs}
          respostas={respostas}
          casos={casos}
          arts={arts}
          operacao={operacao}
          auditorias={auditorias}
          financeiro={financeiro}
          verificacoesEficacia={verificacoesEficacia}
          onOpenRnc={handleOpenRnc}
          onNewClient={() => {
            setEditingClient(null);
            setClientModalOpen(true);
          }}
          onNewVisita={() => handleOpenNewVisita()}
          onOpenClient={handleOpenClient}
          onOpenAnexo={handleOpenAnexo}
          onOpenExigencia={handleOpenExigencia}
          onNavigate={handleNavigate}
          onOpenAssistente={abrirAssistente}
        />
      )}

      {activeSection === 'clientes' && !selectedClient && (
        <ClientesPage
          estabs={estabs}
          anexos={anexos}
          loading={loadingData}
          onNewClient={() => {
            setEditingClient(null);
            setClientModalOpen(true);
          }}
          onEditClient={(client) => {
            setEditingClient(client);
            setClientModalOpen(true);
          }}
          onOpenClient={(id) => handleOpenClient(id, 'anexos')}
          onToggleArchive={handleToggleArchive}
        />
      )}

      {activeSection === 'clientes' && selectedClient && (
        <ClienteDetailPage
          client={selectedClient}
          anexos={anexos}
          checklist={checklist}
          visitas={visitas}
          initialTab={selectedClientTab}
          onBack={() => setSelectedClientId(null)}
          onEditClient={(client) => {
            setEditingClient(client);
            setClientModalOpen(true);
          }}
          onToggleArchive={handleToggleArchive}
          onUploadAnexo={handleUploadAnexo}
          onOpenAnexo={handleOpenAnexo}
          onDeleteAnexo={handleDeleteAnexo}
          onClassificarAnexo={handleClassificarAnexo}
          classificandoIds={classificandoAnexoIds}
          onSaveChecklistItem={handleSaveChecklistItem}
          referenciasTemperatura={referenciasTemperatura}
          onNewVisita={(estabId) => handleOpenNewVisita(estabId, true)}
          onEditVisita={handleEditVisita}
          onDeleteVisita={handleDeleteVisita}
          onGenerateVisitaPdf={(v, e) => void handleGenerateVisitaPdf(v, e)}
          onOpenPacotePosVisita={(v) => setPacoteVisita(v)}
          financeiro={financeiro}
          onNewLancamento={(estabId) => {
            // Auditoria de UX (A9/A5): aberto do detalhe do cliente,
            // o cliente vem fixo e o campo nem aparece.
            setEditingFinanceiro(null);
            setDefaultFinanceiroEstabId(estabId);
            setFinanceiroClienteFixo(true);
            setFinanceiroModalOpen(true);
          }}
          onEditLancamento={(lancamento) => {
            setEditingFinanceiro(lancamento);
            setFinanceiroModalOpen(true);
          }}
          onVerRecibo={(lancamento) => setViewingRecibo(lancamento)}
          onOpenFinanceiro={() => handleNavigate('financeiro')}
          casos={casos}
          verificacoesEficacia={verificacoesEficacia}
          onOpenRnc={handleOpenRnc}
          operacao={operacao}
          onOpenOperacao={() => handleNavigate('operacao')}
          onOpenDocumentos={() => handleNavigate('documentos')}
          onOpenModelos={() => handleNavigate('modelos')}
          docs={docs}
          modelos={modelos}
        />
      )}

      {activeSection === 'visitas' && (
        <VisitasPage
          estabs={estabs}
          visitas={visitas}
          loading={loadingData}
          visitasTableMissing={visitasTableMissing}
          referenciasTableMissing={referenciasTableMissing}
          referenciasTemperatura={referenciasTemperatura}
          onRetryLoad={() => void fetchAllData()}
          onNewVisita={handleOpenNewVisita}
          onEditVisita={handleEditVisita}
          onDeleteVisita={handleDeleteVisita}
          onGeneratePdf={(v, e) => void handleGenerateVisitaPdf(v, e)}
          onOpenPacotePosVisita={(v) => setPacoteVisita(v)}
          onOpenClient={(id) => handleOpenClient(id, 'visitas')}
        />
      )}

      {activeSection === 'calendario' && (
        <CalendarioPage
          estabs={estabs}
          anexos={anexos}
          checklist={checklist}
          visitas={visitas}
          loading={loadingData}
          onOpenAnexo={handleOpenAnexo}
          onOpenClient={handleOpenClient}
          onGenerateVisitaPdf={(v, e) => void handleGenerateVisitaPdf(v, e)}
          filtros={calendarioFiltros}
          onFiltrosChange={(patch) =>
            setCalendarioFiltros((prev) => ({ ...prev, ...patch }))
          }
        />
      )}

      {activeSection === 'exigencias' && !selectedExigencia && (
        <ExigenciasPage
          estabs={estabs}
          exigencias={exigencias}
          respostas={respostas}
          loading={loadingData}
          loadError={exigenciasError}
          onNewExigencia={() => setExigenciaUploadOpen(true)}
          onOpenExigencia={handleOpenExigencia}
        />
      )}

      {activeSection === 'exigencias' && selectedExigencia && (
        <ExigenciaDetailPage
          exigencia={selectedExigencia}
          estab={estabs.find((e) => e.id === selectedExigencia.estabId) ?? null}
          respostas={selectedExigenciaRespostas}
          userEmail={session?.user?.email ?? null}
          simConfigured={isSimWebappConfigured}
          generatingMinuta={generatingMinuta}
          onBack={() => setSelectedExigenciaId(null)}
          onOpenFile={handleOpenExigenciaFile}
          onGerarMinuta={handleGerarMinuta}
          onNewRespostaManual={(exigencia) =>
            setRespostaForm({ mode: 'create', exigenciaId: exigencia.id })
          }
          onEditResposta={(resposta) => setRespostaForm({ mode: 'edit', resposta })}
          onAprovarResposta={handleAprovarResposta}
          onMarcarEnviada={handleMarcarRespostaEnviada}
          onEncerrarExigencia={handleEncerrarExigencia}
          onUpdateMeta={handleUpdateExigenciaMeta}
          onOpenClient={handleOpenClient}
        />
      )}

      {activeSection === 'revisao' && (
        <RevisaoClassificacaoPage
          revisoes={revisoes}
          anexos={anexos}
          estabs={estabs}
          checklistSetor={checklistSetor}
          onDecidirRevisao={handleDecidirRevisao}
          onConfirmarExtra={handleConfirmarExtra}
          onCriarExtra={handleCriarExtra}
          onOpenClient={handleOpenClient}
        />
      )}


      {activeSection === 'financeiro' && (
        <FinanceiroPage
          estabs={estabs}
          financeiro={financeiro}
          contadorRecibos={contadorRecibos}
          loading={loadingData}
          financeiroTableMissing={financeiroTableMissing}
          loadError={financeiroError}
          onRetryLoad={() => void fetchAllData()}
          onNewLancamento={(estabId) => {
            setEditingFinanceiro(null);
            setDefaultFinanceiroEstabId(estabId ?? null);
            setFinanceiroClienteFixo(false);
            setFinanceiroModalOpen(true);
          }}
          onEditLancamento={(lancamento) => {
            setEditingFinanceiro(lancamento);
            setFinanceiroModalOpen(true);
          }}
          onMarcarPago={(id, formaPagamento) =>
            handleMarcarPago(id, formaPagamento)
          }
          onVerRecibo={(lancamento) => setViewingRecibo(lancamento)}
          operacao={operacao}
          tempo={tempo}
          onCreateContrato={handleCreateOperacao}
          onGerarRecorrentes={handleGerarRecorrentes}
          onOpenClient={handleOpenClient}
        />
      )}

      {activeSection === 'agenda' && (
        <AgendaPage
          agenda={agenda}
          rotinas={rotinas}
          loading={loadingData}
          onNewAgenda={() => {
            setEditingAgenda(null);
            setAgendaModalOpen(true);
          }}
          onEditAgenda={(item) => {
            setEditingAgenda(item);
            setAgendaModalOpen(true);
          }}
          onToggleFeito={(id, feito) => void handleToggleFeito(id, feito)}
          onNewRotina={() => {
            setEditingRotina(null);
            setRotinaModalOpen(true);
          }}
          onEditRotina={(rotina) => {
            setEditingRotina(rotina);
            setRotinaModalOpen(true);
          }}
        />
      )}

      {activeSection === 'tempo' && (
        <TempoPage
          estabs={estabs}
          tempo={tempo}
          financeiro={financeiro}
          loading={loadingData}
          onNewTempo={(estabId) => {
            setEditingTempo(null);
            setDefaultTempoEstabId(estabId ?? null);
            setTempoModalOpen(true);
          }}
          onEditTempo={(registro) => {
            setEditingTempo(registro);
            setTempoModalOpen(true);
          }}
          onOpenClient={handleOpenClient}
        />
      )}

      {activeSection === 'modelos' && (
        <ModelosPage
          modelos={modelos}
          estabs={estabs}
          normas={normas}
          loading={loadingData}
          modelosTableMissing={modelosTableMissing}
          loadError={documentosError}
          onRetryLoad={() => void fetchAllData()}
          onCreateDoc={handleCreateDocFromModelo}
        />
      )}

      {activeSection === 'documentos' && (
        <DocumentosPage
          docs={docs}
          modelos={modelos}
          normas={normas}
          estabs={estabs}
          loading={loadingData}
          loadError={documentosError}
          onRetryLoad={() => void fetchAllData()}
          onNewDocumento={(estabId) => {
            setEditingDocumento(null);
            setDefaultDocumentoEstabId(estabId ?? null);
            setDocumentoModalOpen(true);
          }}
          onEditDocumento={(doc) => {
            setEditingDocumento(doc);
            setDocumentoModalOpen(true);
          }}
          onLoadVersoes={handleLoadVersoes}
          onOpenClient={handleOpenClient}
        />
      )}

      {activeSection === 'casos' && (
        <CasosPage
          casos={casos}
          loading={loadingData}
          loadError={documentosError}
          onRetryLoad={() => void fetchAllData()}
          onNewCaso={() => {
            setEditingCaso(null);
            setCasoPrefill(null);
            setCasoLinkNc(null);
            setCasoModalOpen(true);
          }}
          onEditCaso={(caso) => {
            setEditingCaso(caso);
            setCasoPrefill(null);
            setCasoLinkNc(null);
            setCasoModalOpen(true);
          }}
        />
      )}

      {/* Onda §59 — biblioteca de perigos (menu Clientes, entre Casos e PACs). */}
      {activeSection === 'perigos' && (
        <PerigosPage
          perigos={perigos}
          produtosPadrao={produtosPadrao}
          loading={loadingData}
          tableMissing={perigosTableMissing}
          loadError={documentosError}
          onRetryLoad={() => void fetchAllData()}
          onNewPerigo={() => {
            setEditingPerigo(null);
            setPerigoModalOpen(true);
          }}
          onEditPerigo={(perigo) => {
            setEditingPerigo(perigo);
            setPerigoModalOpen(true);
          }}
        />
      )}

      {activeSection === 'operacao' && (
        <OperacaoPage
          operacao={operacao}
          estabs={estabs}
          loading={loadingData}
          tableMissing={operacaoTableMissing}
          onCreate={handleCreateOperacao}
          onUpdate={handleUpdateOperacao}
        />
      )}

      {activeSection === 'auditorias' && (
        <AuditoriasPage
          auditorias={auditorias}
          estabs={estabs}
          loading={loadingData}
          tableMissing={auditoriasTableMissing}
          onCreate={handleCreateAuditoria}
          onUpdate={handleUpdateAuditoria}
          onConfirmarNc={handleConfirmarNcAuditoria}
        />
      )}

      {activeSection === 'minha-semana' && (
        <MinhaSemanaPage
          estabs={estabs}
          agenda={agenda}
          visitas={visitas}
          exigencias={exigencias}
          auditorias={auditorias}
          financeiro={financeiro}
          operacao={operacao}
          arts={arts}
          onAbrirCliente={(id) => handleOpenClient(id, 'anexos')}
        />
      )}

      {activeSection === 'primeira-visita' && (
        <PrimeiraVisitaPage clientes={estabs} />
      )}

      {activeSection === 'biblioteca-casos' && (
        <BibliotecaCasosPage casos={casos} verificacoes={verificacoesEficacia} />
      )}

      {activeSection === 'comercial' && (
        <ComercialPage
          estabs={estabs}
          operacao={operacao}
          arts={arts}
          exigencias={exigencias}
          visitas={visitas}
          onAcaoAlerta={handleAcaoAlerta}
        />
      )}

      {activeSection === 'arts' && (
        <ArtsPage
          arts={arts}
          estabs={estabs}
          anexos={anexos}
          loading={loadingData}
          tableMissing={artsTableMissing}
          loadError={documentosError}
          onRetryLoad={() => void fetchAllData()}
          onNewArt={() => {
            setEditingArt(null);
            setArtModalOpen(true);
          }}
          onEditArt={(art) => {
            setEditingArt(art);
            setArtModalOpen(true);
          }}
          onOpenAnexo={handleOpenAnexo}
          onRenewArt={(art) => {
            void handleRenewArt(art);
          }}
          onOpenClient={handleOpenClient}
        />
      )}

      {activeSection === 'pacs' && (
        <PacsPage
          pacs={pacs}
          estabs={estabs}
          normas={normas}
          anexos={anexos}
          loading={loadingData}
          tableMissing={pacsTableMissing}
          loadError={documentosError}
          onRetryLoad={() => void fetchAllData()}
          onNewPac={() => {
            setEditingPac(null);
            setPacModalOpen(true);
          }}
          onEditPac={(pac) => {
            setEditingPac(pac);
            setPacModalOpen(true);
          }}
          onOpenAnexo={handleOpenAnexo}
          onOpenClient={handleOpenClient}
        />
      )}

      {activeSection === 'legislacao' && (
        <LegislacaoPage
          normas={normas}
          verificacoes={verificacoes}
          loading={loadingData}
          monitorTableMissing={monitorTableMissing}
          verificacoesTableMissing={verificacoesTableMissing}
          loadError={bloco2cError}
          onRetryLoad={() => void fetchAllData()}
          onNewNorma={() => setNormaModalOpen(true)}
          onRegistrarVerificacao={(norma) =>
            setVerificacaoModal({ open: true, norma: norma ?? null })
          }
          onDecidirStatus={(norma) => setStatusNorma(norma)}
          estabs={estabs}
          documentosPorCliente={documentosPorClienteVigilancia}
          onAcaoAlerta={handleAcaoAlerta}
        />
      )}

      {activeSection === 'precificacao' && (
        <PrecificacaoPage
          precos={precos}
          loading={loadingData}
          precosTableMissing={precosTableMissing}
          loadError={bloco2cError}
          onRetryLoad={() => void fetchAllData()}
          onEditarPremissas={() => setPremissasModalOpen(true)}
          onConfirmarPremissas={() => void handleConfirmarPremissas()}
        />
      )}

      {activeSection === 'portfolio' && (
        <PortfolioPage
          itens={portfolio}
          fontes={{
            // §69: só nome/pacote/entrega saem da lista interna — nenhum
            // valor entra no portfólio (regra 5 do contrato). Segmentos
            // vão anonimizados, sem nome de estabelecimento.
            precos: precos.map((p) => ({
              nome: p.nome,
              pacote: p.pacote,
              entrega: p.entrega,
            })),
            segmentos: estabs
              .filter((e) => !e.arquivado)
              .map((e) => e.segmento),
            totalVisitas: visitas.length,
            totalTreinamentosModulos: treinamentos.filter((t) => t.ativo)
              .length,
            totalTreinamentosLicoes: treinamentos
              .filter((t) => t.ativo)
              .reduce((soma, t) => soma + t.licoes.length, 0),
            totalPerigos: perigos.length,
            totalPerigosComLimite: perigos.filter(
              (p) => p.limitesLegais.length > 0
            ).length,
            totalNormasMonitoradas: normas.length,
            totalProdutosPadrao: produtosPadrao.length,
            demo: authState === 'demo',
          }}
          loading={loadingData}
          portfolioTableMissing={portfolioTableMissing}
          loadError={bloco2cError}
          onRetryLoad={() => void fetchAllData()}
          onNewItem={() => {
            setEditingPortfolio(null);
            setPortfolioModalOpen(true);
          }}
          onEditItem={(item) => {
            setEditingPortfolio(item);
            setPortfolioModalOpen(true);
          }}
          onToggleVisivel={(item) => void handleTogglePortfolioVisivel(item)}
          onMover={(item, direcao) => void handleMoverPortfolio(item, direcao)}
        />
      )}

      {activeSection === 'insumos' && (
        <InsumosPage
          insumos={insumos}
          estabs={estabs}
          loading={loadingData}
          tableMissing={insumosTableMissing}
          loadError={fichaTecnicaError}
          onRetryLoad={() => void fetchAllData()}
          onNewInsumo={() => {
            setEditingInsumo(null);
            setInsumoModalOpen(true);
          }}
          onEditInsumo={(insumo) => {
            setEditingInsumo(insumo);
            setInsumoModalOpen(true);
          }}
        />
      )}

      {activeSection === 'produtos' && !selectedProduto && (
        <ProdutosPage
          produtos={produtos}
          estabs={estabs}
          loading={loadingData}
          tableMissing={produtosTableMissing}
          loadError={fichaTecnicaError}
          onRetryLoad={() => void fetchAllData()}
          onNewProduto={() => {
            setEditingProduto(null);
            setProdutoModalOpen(true);
          }}
          onOpenProduto={handleOpenProduto}
          produtosPadrao={produtosPadrao}
          onEditProduto={(produto) => {
            setEditingProduto(produto);
            setProdutoModalOpen(true);
          }}
        />
      )}

      {activeSection === 'produtos' && selectedProduto && (
        <ProdutoDetailPage
          produto={selectedProduto}
          estab={estabs.find((e) => e.id === selectedProduto.estabId) ?? null}
          insumos={insumos}
          itens={produtoItens}
          loading={produtoItensLoading}
          tableMissing={produtoItensTableMissing}
          loadError={produtoItensError}
          onRetryLoad={() => void loadProdutoItens(selectedProduto.id)}
          onBack={handleCloseProduto}
          onEditProduto={(produto) => {
            setEditingProduto(produto);
            setProdutoModalOpen(true);
          }}
          onNewItem={() => {
            setEditingProdutoInsumo(null);
            setProdutoInsumoModalOpen(true);
          }}
          onEditItem={(item) => {
            setEditingProdutoInsumo(item);
            setProdutoInsumoModalOpen(true);
          }}
          onUpdateItem={handleUpdateItemFicha}
          premissasProduto={
            precos.find((p) => p.tipo === 'premissas_produto') ?? null
          }
          precosTableMissing={precosTableMissing}
          onSaveExtras={handleSaveProdutoExtras}
          onSalvarCalculo={handleSalvarCalculoProduto}
          onConfirmarPreco={handleConfirmarPrecoProduto}
          onEditPrecoConfirmado={handleEditPrecoConfirmadoProduto}
          onEditPremissasProduto={() => setPremissasProdutoModalOpen(true)}
          onConfirmarPremissasProduto={handleConfirmarPremissasProduto}
          onCriarPremissasProduto={handleCriarPremissasProduto}
          rotulos={rotulos}
          rotulosTableMissing={rotulosTableMissing}
          rotulosLoading={rotulosLoading}
          rotulosError={rotulosError}
          onRetryLoadRotulos={() => void loadRotulos(selectedProduto.id)}
          onSaveRotulo={handleSaveRotulo}
          onAprovarRotulo={handleAprovarRotulo}
          onSaveRegistroSim={handleSaveRegistroSim}
          produtosPadrao={produtosPadrao}
          modelos={modelos}
          normas={normas}
          onCreateDoc={handleCreateDocFromModelo}
        />
      )}

      {/* Onda §60 — catálogo de produtos padrão (menu Produtos). */}
      {activeSection === 'catalogo' && (
        <CatalogoProdutosPadraoPage
          produtosPadrao={produtosPadrao}
          loading={loadingData}
          tableMissing={produtosPadraoTableMissing}
          loadError={catalogoError}
          onRetryLoad={() => void fetchAllData()}
          produtos={produtos}
          estabs={estabs}
          onVincularProdutoPadrao={handleVincularProdutoPadrao}
        />
      )}

      {activeSection === 'treinamentos' && !selectedTreinamento && (
        <TreinamentosPage
          treinamentos={treinamentos}
          progresso={treinamentoProgresso}
          loading={loadingData}
          loadError={treinamentosError}
          onRetryLoad={() => void fetchAllData()}
          onAbrirTreinamento={handleOpenTreinamento}
        />
      )}

      {activeSection === 'treinamentos' && selectedTreinamento && (
        <TreinamentoDetailPage
          treinamento={selectedTreinamento}
          progresso={treinamentoProgresso}
          estabId={null}
          por={session?.user?.email ?? 'RT (modo demonstração)'}
          savingLicaoId={savingLicaoId}
          onConcluirLicao={handleConcluirLicao}
          onVoltar={() => setSelectedTreinamentoId(null)}
        />
      )}

      {activeSection === 'backup' && (
        <BackupPage
          mode={repository.mode}
          dataLoaded={dataLoaded}
          estabs={estabs}
          anexos={anexos}
          checklist={checklist}
          visitas={visitas}
          colecoesExtras={{
            referenciasTemperatura,
            exigencias,
            respostas,
            financeiro,
            agenda,
            rotinas,
            tempo,
            modelos,
            docs,
            casos,
            verificacoesEficacia,
            perigos,
            arts,
            pacs,
            normas,
            verificacoes,
            precos,
            portfolio,
            insumos,
            produtos,
            produtoItens,
            revisoes,
            checklistSetor,
            recebidos,
            produtosPadrao,
            rotulos,
            treinamentos,
            treinamentoProgresso,
            operacao,
            auditorias,
          }}
          onImportBackup={handleImportBackup}
          onAuditStorage={() => repository.auditStorage(estabs, anexos)}
          onResetDemo={
            repository.mode === 'demo' && repository.resetDemoData
              ? async () => {
                  const seed = await repository.resetDemoData!();
                  setEstabs(seed.estab);
                  setAnexos(seed.anexos);
                  setRecebidos(seed.recebidos);
                  setChecklist(seed.checklist);
                  setVisitas(seed.visitas);
                  setReferenciasTemperatura(seed.referenciasTemperatura);
                  setExigencias(seed.exigencias);
                  setRespostas(seed.respostas);
                  setModelos(seed.modelos);
                  setDocs(seed.docs);
                  setCasos(seed.casos);
                  setArts(seed.arts);
                  setPacs(seed.pacs);
                  setModelosTableMissing(false);
                  setArtsTableMissing(false);
                  setPacsTableMissing(false);
                  setDocumentosError(null);
                  setSelectedExigenciaId(null);
                  // Onda 3A: o seed do demo inclui insumos, produtos e
                  // composição da ficha. O fetchAllData() abaixo também
                  // recarrega tudo a partir do seed restaurado, sem
                  // depender do formato do retorno.
                  setInsumos(seed.insumos);
                  setProdutos(seed.produtos);
                  setProdutoItens(seed.produtoInsumos);
                  setInsumosTableMissing(false);
                  setProdutosTableMissing(false);
                  setProdutoItensTableMissing(false);
                  setFichaTecnicaError(null);
                  setSelectedProdutoId(null);
                  // Onda 3D: o seed do demo inclui os treinamentos e o
                  // progresso de exemplo; o fetchAllData() abaixo também
                  // recarrega tudo a partir do seed restaurado.
                  setTreinamentos(seed.treinamentos);
                  setTreinamentoProgresso(seed.treinamentoProgresso);
                  setTreinamentosError(null);
                  setSelectedTreinamentoId(null);
                  // Recarrega tudo (inclui o Bloco 2C) a partir do seed
                  // restaurado, sem depender do formato do retorno do reset.
                  await fetchAllData();
                  showToast('success', 'Dados de demonstração restaurados.');
                }
              : undefined
          }
        />
      )}
        </>
      )}

      <ClientFormModal
        open={clientModalOpen}
        editingClient={editingClient}
        existingClients={estabs}
        onSave={handleSaveClient}
        onClose={() => setClientModalOpen(false)}
      />

      <ExigenciaUploadModal
        open={exigenciaUploadOpen}
        estabs={estabs}
        onUpload={handleUploadExigencia}
        onClose={() => setExigenciaUploadOpen(false)}
      />

      <RespostaFormModal
        open={respostaForm !== null}
        mode={respostaForm?.mode ?? 'create'}
        exigenciaTitulo={respostaFormTitulo}
        initial={respostaFormInitial}
        onSave={handleSaveRespostaForm}
        onClose={() => setRespostaForm(null)}
      />

      <AnexoViewerModal
        anexo={viewingAnexo}
        estabNome={viewingClientName}
        viewUrl={viewingUrl}
        loadingUrl={loadingViewUrl}
        onUpdateMeta={handleUpdateAnexoMeta}
        somenteLeitura={viewingSomenteLeitura}
        onClose={() => {
          setViewingAnexo(null);
          setViewingUrl(null);
          setViewingSomenteLeitura(false);
        }}
      />

      <VisitaFormModal
        open={visitaModalOpen}
        estabs={estabs}
        defaultEstabId={defaultVisitaEstabId}
        clienteFixo={visitaClienteFixo}
        editingVisita={editingVisita}
        referenciasTemperatura={referenciasTemperatura}
        referenciasTableMissing={referenciasTableMissing}
        onSaveReferencia={handleSaveReferenciaTemperatura}
        onRetryLoad={() => void fetchAllData()}
        onOpenRnc={handleOpenRnc}
        onSave={handleSaveVisita}
        onClose={() => setVisitaModalOpen(false)}
      />

      <PacotePosVisitaModal
        open={pacoteVisita !== null}
        estab={pacoteVisita ? (estabs.find((e) => e.id === pacoteVisita.estabId) ?? null) : null}
        visita={pacoteVisita ? (visitas.find((v) => v.id === pacoteVisita.id) ?? pacoteVisita) : null}
        visitasCliente={visitas}
        anexos={anexos}
        checklist={checklist}
        verificacoes={verificacoesEficacia}
        onGeneratePdf={(v, e) => void handleGenerateVisitaPdf(v, e)}
        onOpenDossie={(estabId) => {
          setPacoteVisita(null);
          handleOpenClient(estabId, 'visitas');
        }}
        onClose={() => setPacoteVisita(null)}
      />

      <VisitaPdfModal
        open={pdfModalOpen}
        title={pdfTitle}
        subtitle={pdfSubtitle}
        pdfUrl={pdfUrl}
        fileName={pdfFileName}
        generating={pdfGenerating}
        error={pdfError}
        onClose={handleClosePdfModal}
      />

      <FinanceiroFormModal
        open={financeiroModalOpen}
        editing={editingFinanceiro}
        estabs={estabs}
        defaultEstabId={defaultFinanceiroEstabId}
        clienteFixo={financeiroClienteFixo}
        onSave={handleSaveFinanceiro}
        onClose={() => setFinanceiroModalOpen(false)}
      />

      <ReciboModal
        open={viewingRecibo !== null}
        lancamento={viewingRecibo}
        estab={
          viewingRecibo ? estabs.find((e) => e.id === viewingRecibo.estabId) ?? null : null
        }
        onClose={() => setViewingRecibo(null)}
      />

      <AgendaFormModal
        open={agendaModalOpen}
        editing={editingAgenda}
        rotinas={rotinas}
        onSave={handleSaveAgenda}
        onClose={() => setAgendaModalOpen(false)}
      />

      <RotinaFormModal
        open={rotinaModalOpen}
        editing={editingRotina}
        onSave={handleSaveRotina}
        onClose={() => setRotinaModalOpen(false)}
      />

      <TempoFormModal
        open={tempoModalOpen}
        editing={editingTempo}
        estabs={estabs}
        defaultEstabId={defaultTempoEstabId}
        premissas={precos.find((p) => p.tipo === 'premissas') ?? null}
        onSave={handleSaveTempo}
        onClose={() => setTempoModalOpen(false)}
      />

      <DocumentoFormModal
        open={documentoModalOpen}
        editing={editingDocumento}
        estabs={estabs}
        defaultEstabId={defaultDocumentoEstabId}
        onSave={handleSaveDocumento}
        onClose={() => setDocumentoModalOpen(false)}
      />

      <CasoFormModal
        open={casoModalOpen}
        editing={editingCaso}
        initial={casoPrefill}
        normas={normas}
        onSave={handleSaveCaso}
        onClose={() => {
          setCasoModalOpen(false);
          setCasoPrefill(null);
          setCasoLinkNc(null);
        }}
      />

      {/* Onda §59 — biblioteca de perigos. */}
      <PerigoFormModal
        open={perigoModalOpen}
        editing={editingPerigo}
        onSave={handleSavePerigo}
        onClose={() => setPerigoModalOpen(false)}
      />

      <ArtFormModal
        open={artModalOpen}
        editing={editingArt}
        estabs={estabs}
        anexos={anexos}
        onSave={handleSaveArt}
        onClose={() => setArtModalOpen(false)}
        onOpenAnexo={handleOpenAnexo}
      />

      <PacFormModal
        open={pacModalOpen}
        editing={editingPac}
        estabs={estabs}
        anexos={anexos}
        onSave={handleSavePac}
        onClose={() => setPacModalOpen(false)}
        onOpenAnexo={handleOpenAnexo}
      />

      <NormaFormModal
        open={normaModalOpen}
        normas={normas}
        onSave={handleSaveNorma}
        onClose={() => setNormaModalOpen(false)}
      />

      <VerificacaoFormModal
        open={verificacaoModal.open}
        normas={normas}
        defaultNorma={verificacaoModal.norma ?? null}
        onSave={handleSaveVerificacao}
        onClose={() => setVerificacaoModal({ open: false })}
      />

      <StatusNormaModal
        open={statusNorma !== null}
        norma={statusNorma}
        onSave={handleDecidirStatusNorma}
        onClose={() => setStatusNorma(null)}
      />

      <PremissasFormModal
        open={premissasModalOpen}
        premissas={precos.find((p) => p.tipo === 'premissas') ?? null}
        onSave={handleSavePremissas}
        onClose={() => setPremissasModalOpen(false)}
      />

      <PremissasProdutoFormModal
        open={premissasProdutoModalOpen}
        premissasProduto={
          precos.find((p) => p.tipo === 'premissas_produto') ?? null
        }
        onSave={handleSavePremissasProduto}
        onClose={() => setPremissasProdutoModalOpen(false)}
      />

      <PortfolioFormModal
        open={portfolioModalOpen}
        editing={editingPortfolio}
        onSave={handleSavePortfolioItem}
        onClose={() => setPortfolioModalOpen(false)}
      />

      <InsumoFormModal
        open={insumoModalOpen}
        editing={editingInsumo}
        estabs={estabs}
        onSave={handleSaveInsumo}
        onClose={() => setInsumoModalOpen(false)}
      />

      <ProdutoFormModal
        open={produtoModalOpen}
        editing={editingProduto}
        estabs={estabs}
        produtosPadrao={produtosPadrao}
        onSave={handleSaveProduto}
        onClose={() => setProdutoModalOpen(false)}
      />

      {/* Onda §63 — assistente v1 + "Anexe" universal (sem IA): o
          painel só apresenta e coleta a decisão; quem lê, classifica,
          grava e navega são os handlers acima. */}
      <AssistentePanel
        aberto={assistenteAberto}
        focoInicial={assistenteFocoInicial}
        onFechar={() => setAssistenteAberto(false)}
        estabs={estabs}
        recebidos={recebidos}
        processando={processandoAnexe}
        onPerguntar={handlePerguntarAssistente}
        onBuscar={handleBuscarAssistente}
        onAnexar={handleAnexarArquivo}
        onConfirmarPlano={handleConfirmarPlanoAnexe}
        onDescartar={handleDescartarRecebido}
        onExpurgar={handleExpurgarRecebido}
        onLimparDescartados={handleLimparDescartados}
        onAbrirFonte={handleAbrirFonteAssistente}
      />

      {selectedProduto && (
        <ProdutoInsumoFormModal
          open={produtoInsumoModalOpen}
          editing={editingProdutoInsumo}
          produtoId={selectedProduto.id}
          produtoNome={selectedProduto.nome}
          insumos={insumos}
          defaultOrdem={
            produtoItens.reduce((max, i) => Math.max(max, i.ordem), 0) + 1
          }
          onSave={handleSaveProdutoInsumo}
          onClose={() => setProdutoInsumoModalOpen(false)}
        />
      )}
    </Layout>
  );
}
