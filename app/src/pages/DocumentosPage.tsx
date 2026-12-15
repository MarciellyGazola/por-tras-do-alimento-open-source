import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Edit3,
  Eye,
  FileText,
  History,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import type { Doc, Estab, Modelo, MonitorNorma, Versao } from '../types/domain';
import { formatDateBR, formatDateTimeBR } from '../utils/date';
import { DocumentoPreview } from '../components/DocumentoPreview';
import { DocumentoGeradoViewerModal } from '../components/DocumentoGeradoViewerModal';
import { useDocumentoGeradoViewer } from '../hooks/useDocumentoGeradoViewer';
import {
  baixarDocx,
  buscarLogoDocx,
  gerarDocx,
  nomeArquivoDocx,
  substituirPlaceholders,
} from '../utils/docxGenerator';
import {
  citacoesNormasNaoVigentes,
  formatarNomeNorma,
} from '../services/legislacaoLogic';
import {
  emissoesAfetadasPorMudancaNorma,
  exportarRegistrosEmissaoCsv,
  lerRegistrosEmissao,
  linhasMarcacaoEmissao,
  montarRegistroEmissao,
  montarRegistroEmissaoAsync,
  normasCitadasParaEmissao,
  registrarEmissaoPosDownload,
  type RegistroEmissao,
} from '../services/emissaoLogic';

interface DocumentosPageProps {
  docs: Doc[];
  modelos: Modelo[];
  // §74 C3 — monitor p/ avisar norma citada revogada/a conferir.
  normas?: MonitorNorma[];
  estabs: Estab[];
  loading: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  /** Achado 3: recebe o cliente do filtro atual (undefined = todos) para
   *  pré-preencher o cliente do novo documento. */
  onNewDocumento: (estabId?: string) => void;
  onEditDocumento: (doc: Doc) => void;
  onLoadVersoes: (docId: string) => Promise<Versao[]>;
  /** Achado 5: o nome do cliente em cada documento abre a ficha dele. */
  onOpenClient?: (
    estabId: string,
    initialTab?: 'anexos' | 'checklist' | 'visitas'
  ) => void;
}

type StatusFilter = 'todos' | 'rascunho' | 'final';

const STATUS_LABEL: Record<Doc['status'], string> = {
  rascunho: 'Rascunho',
  final: 'Final',
};

export function DocumentosPage({
  docs,
  modelos,
  normas,
  estabs,
  loading,
  loadError,
  onRetryLoad,
  onNewDocumento,
  onEditDocumento,
  onLoadVersoes,
  onOpenClient,
}: DocumentosPageProps) {
  const [clientFilter, setClientFilter] = useState('__todos__');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  // Achado 3: o novo documento já nasce com o cliente do filtro atual.
  const handleNewDocumento = () =>
    onNewDocumento(clientFilter === '__todos__' ? undefined : clientFilter);
  const [previewDoc, setPreviewDoc] = useState<Doc | null>(null);

  // Auditoria de UX (F15): Esc fecha a pré-visualização do documento
  // (mesmo padrão dos demais modais, ex.: ReciboModal).
  useEffect(() => {
    if (!previewDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewDoc]);
  const [historicoDoc, setHistoricoDoc] = useState<Doc | null>(null);
  const [historicoVersoes, setHistoricoVersoes] = useState<Versao[]>([]);
  const [historicoLoading, setHistoricoLoading] = useState(false);
  const [historicoError, setHistoricoError] = useState<string | null>(null);
  const [versaoCorpoAberta, setVersaoCorpoAberta] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  // §104: trilha local de emissões (hash conteúdo × arquivo).
  const [totalEmissoes, setTotalEmissoes] = useState(
    () => lerRegistrosEmissao().length,
  );
  // §104 blindagem: norma citada mudou no monitor depois da emissão
  // → alerta p/ rever o documento emitido (nunca conclui revogação).
  const emissoesAfetadas = useMemo(
    () =>
      emissoesAfetadasPorMudancaNorma(lerRegistrosEmissao(), normas ?? []),
    // totalEmissoes muda a cada download: relê a trilha local.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [normas, totalEmissoes],
  );
  const exportarEmissoes = () => {
    const csv = exportarRegistrosEmissaoCsv(lerRegistrosEmissao());
    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8',
    });
    baixarDocx(blob, 'registros-de-emissao.csv');
  };
  const [actionError, setActionError] = useState<string | null>(null);
  // Onda do visualizador: o .docx gerado abre no próprio sistema
  // (DocumentoGeradoViewerModal) — mesmo blob do download, sem gerar
  // duas vezes; a URL é revogada ao fechar.
  const { viewer, abrirViewer, fecharViewer } = useDocumentoGeradoViewer();

  const estabMap = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);
  const modeloMap = useMemo(() => new Map(modelos.map((m) => [m.id, m])), [modelos]);

  const filtered = useMemo(() => {
    return docs
      .filter((d) => {
        if (clientFilter !== '__todos__' && d.estabId !== clientFilter) return false;
        if (statusFilter !== 'todos' && d.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
  }, [docs, clientFilter, statusFilter]);

  // Gera o .docx do documento (mesma chamada gerarDocx do download) e
  // devolve o blob + nome do arquivo — baixar e visualizar usam o mesmo
  // caminho, sem gerar o documento duas vezes.
  const gerarDocxBlob = async (
    doc: Doc,
  ): Promise<{
    blob: Blob;
    fileName: string;
    registro: RegistroEmissao;
  } | null> => {
    const estab = estabMap.get(doc.estabId);
    if (!estab) {
      setActionError('Cliente do documento não localizado — não foi possível gerar o .docx.');
      return null;
    }
    const hoje = new Date();
    // §99 — registro de emissão: hash SHA-256 do texto final +
    // versão do conhecimento (normas citadas com fonte/data) +
    // jurisdição do cliente + selo de rascunho quando há item em
    // quarentena. A marcação vai impressa no .docx e o registro
    // fica salvo no aparelho (tabela definitiva = migração 051,
    // ainda não aplicada — relay pendente).
    const textoFinal = substituirPlaceholders(
      doc.corpo ?? '',
      estab,
      hoje,
    ).texto;
    const registro = await montarRegistroEmissaoAsync({
      titulo: doc.titulo,
      textoFinal,
      clienteNome: estab.nome,
      docId: doc.id,
      versaoDoc: doc.versao,
      inspecaoTipo: estab.inspecaoTipo,
      normasCitadas: normasCitadasParaEmissao(textoFinal, normas ?? []),
      emitidoEm: hoje.toISOString(),
    });
    // §104: NÃO persiste aqui — gerar/visualizar não é emitir. O
    // registro só nasce no download (registrarEmissaoPosDownload).
    // Logo reduzido no cabeçalho; sem logo (fetch falhou) o documento
    // sai só com a marca em texto, sem erro para a usuária.
    const logo = await buscarLogoDocx();
    const blob = await gerarDocx({
      titulo: doc.titulo,
      corpo: doc.corpo ?? '',
      estab,
      data: hoje,
      logo,
      marcacaoEmissao: linhasMarcacaoEmissao(registro),
    });
    return {
      blob,
      fileName: nomeArquivoDocx(doc.titulo, estab.nome, hoje),
      registro,
    };
  };

  const handleDownload = async (doc: Doc) => {
    if (downloadingId) return;
    setActionError(null);
    setDownloadingId(doc.id);
    try {
      const gerado = await gerarDocxBlob(doc);
      if (gerado) {
        await registrarEmissaoPosDownload({
          blob: gerado.blob,
          nomeArquivo: gerado.fileName,
          registro: gerado.registro,
          baixar: baixarDocx,
        });
        setTotalEmissoes(lerRegistrosEmissao().length);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Não foi possível gerar o .docx.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  // Onda do visualizador: em vez de só baixar, abre o .docx gerado no
  // visualizador, no próprio sistema. O botão "Baixar .docx" continua.
  const handleVisualizar = async (doc: Doc) => {
    if (downloadingId) return;
    setActionError(null);
    setDownloadingId(doc.id);
    try {
      const gerado = await gerarDocxBlob(doc);
      if (gerado) abrirViewer(gerado.blob, gerado.fileName, doc.titulo, 'docx');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Não foi possível gerar o .docx.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenHistorico = async (doc: Doc) => {
    setHistoricoDoc(doc);
    setHistoricoVersoes([]);
    setHistoricoError(null);
    setVersaoCorpoAberta(null);
    setHistoricoLoading(true);
    try {
      const versoes = await onLoadVersoes(doc.id);
      setHistoricoVersoes(versoes);
    } catch (err) {
      setHistoricoError(
        err instanceof Error ? err.message : 'Não foi possível carregar o histórico.'
      );
    } finally {
      setHistoricoLoading(false);
    }
  };

  const previewEstab = previewDoc ? estabMap.get(previewDoc.estabId) ?? null : null;
  const previewSubstituido =
    previewDoc && previewEstab
      ? substituirPlaceholders(previewDoc.corpo ?? '', previewEstab, new Date())
      : null;
  // §74 C3: norma citada no documento que está revogada/a conferir
  // no monitor — aviso não bloqueante antes de baixar/enviar.
  const citacoesNaoVigentes = previewSubstituido
    ? citacoesNormasNaoVigentes(previewSubstituido.texto, normas ?? [])
    : [];
  // §99: a prévia mostra a MESMA marcação que vai impressa no .docx
  // (selo/jurisdição/normas/hash) — calculado sem persistir; o
  // registro local só nasce na geração/exportação de verdade.
  const marcacaoPreview =
    previewDoc && previewEstab && previewSubstituido
      ? linhasMarcacaoEmissao(
          montarRegistroEmissao({
            titulo: previewDoc.titulo,
            textoFinal: previewSubstituido.texto,
            clienteNome: previewEstab.nome,
            docId: previewDoc.id,
            versaoDoc: previewDoc.versao,
            inspecaoTipo: previewEstab.inspecaoTipo,
            normasCitadas: normasCitadasParaEmissao(
              previewSubstituido.texto,
              normas ?? [],
            ),
          }),
        )
      : undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Gerados a partir de modelos ou avulsos · .docx editável
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Documentos</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Os documentos usam os dados do cliente automaticamente (nome, CNPJ,
            cidade…). Edite o texto quando quiser — cada salvamento guarda uma
            versão anterior no histórico.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={exportarEmissoes}
            disabled={totalEmissoes === 0}
            title="CSV com hash do conteúdo e do arquivo de cada documento baixado"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <History className="w-4 h-4" />
            <span>Emissões ({totalEmissoes})</span>
          </button>
          <button
            type="button"
            onClick={handleNewDocumento}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Novo documento avulso</span>
          </button>
        </div>
      </div>

      {emissoesAfetadas.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#FDF3E3] border border-[#E3C98F] text-sm text-[#7A5A12] space-y-2"
        >
          <p className="font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Norma citada mudou depois da emissão ({emissoesAfetadas.length}{' '}
            documento(s) emitido(s) p/ rever)
          </p>
          <ul className="list-disc pl-5 space-y-1">
            {emissoesAfetadas.slice(0, 10).map(({ registro, mudancas }) => (
              <li key={registro.id}>
                <strong>{registro.titulo}</strong>
                {registro.clienteNome ? ` — ${registro.clienteNome}` : ''}{' '}
                (emitido em {formatDateBR(registro.emitidoEm.slice(0, 10))}):{' '}
                {mudancas.join('; ')}.
              </li>
            ))}
          </ul>
          <p className="text-xs">
            Conferir na fonte oficial antes de reemitir ou avisar o cliente —
            o alerta só aponta a divergência, não conclui que o documento
            perdeu validade.
          </p>
        </div>
      )}

      {!loadError && actionError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>{actionError}</p>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Erro ao carregar os documentos</p>
              <p className="text-xs leading-relaxed">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Recarregando...' : 'Tentar novamente'}</span>
          </button>
        </div>
      )}

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label htmlFor="docs-client-filter" className="sr-only">
            Filtrar por cliente
          </label>
          <select
            id="docs-client-filter"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="__todos__">Todos os clientes</option>
            {estabs.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="docs-status-filter" className="sr-only">
            Filtrar por status
          </label>
          <select
            id="docs-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">Todos os status</option>
            <option value="rascunho">Rascunho</option>
            <option value="final">Final</option>
          </select>
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando documentos...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhum documento encontrado.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Gere um documento a partir de um modelo ou crie um documento avulso.
            </p>
            <button
              type="button"
              onClick={handleNewDocumento}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo documento avulso</span>
            </button>
          </div>
        ) : (
          filtered.map((doc) => {
            const cliente = estabMap.get(doc.estabId);
            const modeloOrigem = doc.modeloId
              ? modeloMap.get(doc.modeloId)
              : undefined;
            return (
              <div
                key={doc.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-[#1B3A2E]">
                      {doc.titulo}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${
                        doc.status === 'final'
                          ? 'bg-[#4A7A60] text-[#FAF7F1]'
                          : 'bg-[#F6ECE6] text-[#8A5641]'
                      }`}
                    >
                      {STATUS_LABEL[doc.status]}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#EFE4D6] text-[#1A1A18] tabular-nums">
                      v{doc.versao}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52] tabular-nums">
                    {cliente && onOpenClient ? (
                      <button
                        type="button"
                        onClick={() => onOpenClient(cliente.id, 'anexos')}
                        title={`Abrir ficha de ${cliente.nome}`}
                        className="font-medium text-[#1A1A18] hover:text-[#1B3A2E] hover:underline"
                      >
                        {cliente.nome}
                      </button>
                    ) : (
                      <span className="font-medium text-[#1A1A18]">
                        {cliente?.nome ?? 'Cliente não localizado'}
                      </span>
                    )}
                    <span>
                      Modelo: {modeloOrigem ? modeloOrigem.titulo : 'Avulso'}
                    </span>
                    <span>Atualizado em: {formatDateBR(doc.atualizadoEm)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleDownload(doc)}
                    disabled={downloadingId === doc.id}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {downloadingId === doc.id ? 'Gerando...' : 'Baixar .docx'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleVisualizar(doc)}
                    disabled={downloadingId === doc.id}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap disabled:opacity-60"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {downloadingId === doc.id ? 'Gerando...' : 'Ver .docx'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ver</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditDocumento(doc)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleOpenHistorico(doc)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Histórico</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal: pré-visualização com placeholders substituídos */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-preview-title"
        >
          <div className="w-full max-w-3xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
              <div className="min-w-0">
                <h2
                  id="doc-preview-title"
                  className="text-xl font-semibold text-[#1B3A2E] truncate"
                >
                  {previewDoc.titulo}
                </h2>
                <p className="text-xs text-[#8C7B6E] mt-0.5">
                  {previewEstab?.nome ?? 'Cliente não localizado'} · v{previewDoc.versao} ·{' '}
                  {STATUS_LABEL[previewDoc.status]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Fechar pré-visualização do documento"
                className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-4">
              {!previewEstab || !previewSubstituido ? (
                <p className="text-sm text-[#8F2D2D]">
                  Cliente do documento não localizado — não foi possível preencher
                  os dados do cliente.
                </p>
              ) : (
                <>
                  {previewSubstituido.naoResolvidos.length > 0 && (
                    <div
                      role="alert"
                      className="p-4 rounded-md bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex items-start gap-3"
                    >
                      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
                      <div className="space-y-1">
                        <p className="font-semibold text-[#1B3A2E]">
                          Campos do documento sem dado para preencher
                        </p>
                        <ul className="text-xs list-disc list-inside tabular-nums">
                          {previewSubstituido.naoResolvidos.map((p) => (
                            <li key={p}>
                              <code className="px-1 py-0.5 rounded bg-[#FAF7F1] text-[#1B3A2E]">
                                {p}
                              </code>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                  {citacoesNaoVigentes.length > 0 && (
                    <div
                      role="alert"
                      className="p-4 rounded-md bg-[#F7E8E6] border border-[#D9A7A7] text-sm text-[#7D3B39] flex items-start gap-3"
                    >
                      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#8F2D2D]" />
                      <div className="space-y-1">
                        <p className="font-semibold text-[#1B3A2E]">
                          Norma citada que não está vigente no monitor
                        </p>
                        <ul className="text-xs list-disc list-inside">
                          {citacoesNaoVigentes.map((c) => (
                            <li key={c.norma}>
                              {formatarNomeNorma(c.norma)} —{' '}
                              {c.status === 'revogada'
                                ? 'REVOGADA'
                                : 'a conferir (vigência não confirmada na fonte oficial)'}
                            </li>
                          ))}
                        </ul>
                        <p className="text-xs">
                          Confira a norma atual antes de enviar o documento.
                        </p>
                      </div>
                    </div>
                  )}
                  <DocumentoPreview
                    titulo={previewDoc.titulo}
                    texto={previewSubstituido.texto}
                    marcacaoEmissao={marcacaoPreview}
                  />
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#E8D5CC] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewDoc(null);
                  void handleVisualizar(previewDoc);
                }}
                disabled={downloadingId === previewDoc.id}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <Eye className="w-4 h-4" />
                {downloadingId === previewDoc.id ? 'Gerando...' : 'Visualizar .docx'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewDoc(null);
                  void handleDownload(previewDoc);
                }}
                disabled={downloadingId === previewDoc.id}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {downloadingId === previewDoc.id ? 'Gerando...' : 'Baixar .docx'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: histórico de versões */}
      {historicoDoc && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-historico-title"
        >
          <div className="w-full max-w-3xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
              <div className="min-w-0">
                <h2
                  id="doc-historico-title"
                  className="text-xl font-semibold text-[#1B3A2E] truncate"
                >
                  Histórico — {historicoDoc.titulo}
                </h2>
                <p className="text-xs text-[#8C7B6E] mt-0.5">
                  Versão atual: v{historicoDoc.versao}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoricoDoc(null)}
                aria-label="Fechar histórico de versões"
                className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-3">
              {historicoLoading ? (
                <p className="text-sm text-[#8C7B6E]">Carregando versões...</p>
              ) : historicoError ? (
                <div
                  role="alert"
                  className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
                >
                  {historicoError}
                </div>
              ) : historicoVersoes.length === 0 ? (
                <p className="text-sm text-[#8C7B6E]">
                  Nenhuma versão registrada para este documento.
                </p>
              ) : (
                historicoVersoes.map((versao) => (
                  <div
                    key={versao.id}
                    className="rounded-md bg-[#FAF7F1] border border-[#E8D5CC] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1B3A2E]">
                        Versão {versao.versao}
                        {versao.versao === historicoDoc.versao && (
                          <span className="ml-2 text-xs px-2 py-0.5 rounded font-medium bg-[#4A7A60] text-[#FAF7F1]">
                            atual
                          </span>
                        )}
                      </p>
                      <span className="text-xs text-[#8C7B6E] tabular-nums">
                        Salvo em: {formatDateTimeBR(versao.salvoEm)}
                      </span>
                    </div>
                    {versao.titulo && (
                      <p className="text-xs text-[#6E5E52]">{versao.titulo}</p>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setVersaoCorpoAberta((prev) =>
                          prev === versao.id ? null : versao.id
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>
                        {versaoCorpoAberta === versao.id
                          ? 'Ocultar corpo'
                          : 'Ver corpo desta versão'}
                      </span>
                    </button>
                    {versaoCorpoAberta === versao.id && (
                      <DocumentoPreview
                        titulo={versao.titulo ?? historicoDoc.titulo}
                        texto={
                          // Pré-visualização da versão com os dados do
                          // cliente (mesma substituição do .docx); sem o
                          // cliente, mostra o corpo cru.
                          (() => {
                            const estabVersao = estabMap.get(historicoDoc.estabId);
                            return estabVersao
                              ? substituirPlaceholders(
                                  versao.corpo ?? '',
                                  estabVersao,
                                  new Date(),
                                ).texto
                              : (versao.corpo ?? 'Versão sem corpo.');
                          })()
                        }
                      />
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#E8D5CC] flex items-center justify-end">
              <button
                type="button"
                onClick={() => setHistoricoDoc(null)}
                className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Onda do visualizador: o .docx gerado abre no próprio sistema. */}
      <DocumentoGeradoViewerModal
        open={viewer !== null}
        titulo={viewer?.titulo ?? ''}
        blobUrl={viewer?.blobUrl ?? null}
        fileName={viewer?.fileName ?? ''}
        tipo="docx"
        onClose={fecharViewer}
      />
    </div>
  );
}
