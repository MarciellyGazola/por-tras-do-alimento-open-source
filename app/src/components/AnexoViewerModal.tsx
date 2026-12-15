import { useEffect, useState, type FormEvent } from 'react';
import { X, Download, Edit3, AlertTriangle, FileText } from 'lucide-react';
import { PASTAS_ANEXOS, type Anexo } from '../types/domain';
import {
  daysUntilValidade,
  describeDaysDelta,
  formatDateBR,
  getValidadeStatus,
  maskDateBR,
  parseDateBRToISO,
} from '../utils/date';
import { formatBytes } from '../utils/format';
import { ValidadeBadge } from './StatusText';
import { PdfCanvasViewer } from './PdfCanvasViewer';
import { DocxViewer } from './DocxViewer';
import { PlanilhaViewer } from './PlanilhaViewer';
import { TextoViewer } from './TextoViewer';
import { classificarArquivoVisualizavel } from '../services/visualizadorDocumento';

interface AnexoViewerModalProps {
  anexo: Anexo | null;
  estabNome: string;
  viewUrl: string | null;
  loadingUrl: boolean;
  onUpdateMeta: (payload: {
    id: string;
    nome: string;
    pasta: string;
    validade: string | null;
    obs: string | null;
  }) => Promise<void>;
  onClose: () => void;
  /**
   * Modo somente leitura (ex.: arquivo de exigência do módulo SIM, aberto
   * pelo mesmo visualizador): esconde o botão "Editar dados", porque os
   * metadados da exigência são editados na tela dela, não como anexo.
   */
  somenteLeitura?: boolean;
}

export function AnexoViewerModal({
  anexo,
  estabNome,
  viewUrl,
  loadingUrl,
  onUpdateMeta,
  onClose,
  somenteLeitura = false,
}: AnexoViewerModalProps) {
  const [editingMeta, setEditingMeta] = useState(false);
  const [nome, setNome] = useState('');
  const [pasta, setPasta] = useState('');
  const [validadeInput, setValidadeInput] = useState('');
  const [obs, setObs] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!anexo) return;
    setEditingMeta(false);
    setNome(anexo.nome);
    setPasta(anexo.pasta);
    setValidadeInput(anexo.validade ? formatDateBR(anexo.validade) : '');
    setObs(anexo.obs ?? '');
    setError(null);
    setSaving(false);
  }, [anexo?.id]);

  useEffect(() => {
    if (!anexo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anexo, saving, onClose]);

  if (!anexo) return null;

  const tipoVisualizavel = classificarArquivoVisualizavel(anexo.nome, anexo.tipo);
  const isLegacyBlob = Boolean(anexo.url && anexo.url.includes('/_blob/'));
  // No modo somente leitura o arquivo vem do bucket "exigencias" (módulo
  // SIM); no modo normal, do bucket "anexos".
  const bucketNome = somenteLeitura ? 'exigencias' : 'anexos';
  const validadeStatus = getValidadeStatus(anexo.validade);
  const daysDelta = daysUntilValidade(anexo.validade);

  const handleSaveMeta = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    if (!nome.trim()) {
      setError('Informe o nome do documento.');
      return;
    }

    const parsedDate = parseDateBRToISO(validadeInput);
    if (parsedDate.error) {
      setError(`Validade inválida: ${parsedDate.error}`);
      return;
    }

    setSaving(true);
    try {
      await onUpdateMeta({
        id: anexo.id,
        nome: nome.trim(),
        pasta,
        validade: parsedDate.iso,
        obs: obs.trim() || null,
      });
      setEditingMeta(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar dados do anexo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1A18]/60 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewer-anexo-title"
    >
      <div className="w-full max-w-5xl h-[90vh] rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E8D5CC] bg-[#FAF7F1] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2
              id="viewer-anexo-title"
              className="text-xl font-semibold text-[#1B3A2E] truncate"
            >
              {anexo.nome}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8C7B6E] mt-0.5">
              <span>{estabNome}</span>
              <span aria-hidden="true">·</span>
              <span>{anexo.pasta}</span>
              {anexo.tamanho > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatBytes(anexo.tamanho)}</span>
                </>
              )}
              {anexo.validade && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Validade: {formatDateBR(anexo.validade)}</span>
                  <ValidadeBadge
                    status={validadeStatus}
                    detailText={describeDaysDelta(daysDelta)}
                  />
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!somenteLeitura && (
              <button
                type="button"
                onClick={() => setEditingMeta((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{editingMeta ? 'Fechar edição' : 'Editar dados'}</span>
              </button>
            )}
            {viewUrl && (
              <a
                href={viewUrl}
                download={anexo.nome}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar leitor de documento"
              className="p-1.5 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Optional Metadata Edit Strip */}
        {editingMeta && (
          <form
            onSubmit={handleSaveMeta}
            className="px-5 py-4 bg-[#EFE4D6]/60 border-b border-[#E8D5CC] space-y-3"
          >
            {error && (
              <p role="alert" className="text-xs text-[#8F2D2D]">
                {error}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="edit-anexo-nome" className="block text-xs font-medium text-[#1B3A2E] mb-1">
                  Nome do documento
                </label>
                <input
                  id="edit-anexo-nome"
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm rounded bg-[#FAF7F1] border border-[#CDA08C]"
                />
              </div>
              <div>
                <label htmlFor="edit-anexo-pasta" className="block text-xs font-medium text-[#1B3A2E] mb-1">
                  Pasta
                </label>
                <select
                  id="edit-anexo-pasta"
                  value={pasta}
                  onChange={(e) => setPasta(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm rounded bg-[#FAF7F1] border border-[#CDA08C]"
                >
                  {PASTAS_ANEXOS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="edit-anexo-validade" className="block text-xs font-medium text-[#1B3A2E] mb-1">
                  Validade (DD/MM/AAAA)
                </label>
                <input
                  id="edit-anexo-validade"
                  type="text"
                  inputMode="numeric"
                  value={validadeInput}
                  onChange={(e) => setValidadeInput(maskDateBR(e.target.value))}
                  placeholder="DD/MM/AAAA"
                  className="w-full px-2.5 py-1.5 text-sm rounded bg-[#FAF7F1] border border-[#CDA08C] tabular-nums"
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
              <div className="flex-1">
                <label htmlFor="edit-anexo-obs" className="block text-xs font-medium text-[#1B3A2E] mb-1">
                  Observação
                </label>
                <input
                  id="edit-anexo-obs"
                  type="text"
                  value={obs}
                  onChange={(e) => setObs(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm rounded bg-[#FAF7F1] border border-[#CDA08C]"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 text-sm rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap disabled:opacity-50"
              >
                {saving ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          </form>
        )}

        {/* Document Viewport */}
        <div className="flex-1 bg-[#EFE4D6]/40 overflow-auto flex items-center justify-center p-4">
          {loadingUrl ? (
            <div className="text-center space-y-2 text-[#8C7B6E]">
              <FileText className="w-8 h-8 mx-auto animate-pulse text-[#B07A63]" />
              <p className="text-sm">Carregando documento...</p>
            </div>
          ) : !viewUrl ? (
            <div className="max-w-md text-center space-y-3 p-6 rounded-lg bg-[#FAF7F1] border border-[#CDA08C]">
              <AlertTriangle className="w-8 h-8 mx-auto text-[#B07A63]" />
              <h3 className="text-lg font-semibold text-[#1B3A2E]">
                Arquivo ainda não localizado no Storage
              </h3>
              <p className="text-sm text-[#6E5E52] leading-relaxed">
                {isLegacyBlob
                  ? `Este registro veio do backup v17 (${anexo.url}). Conforme o contrato, o arquivo físico deve ser enviado manualmente ao bucket "anexos" com o identificador "${anexo.assetId}".`
                  : `Não foi possível abrir o arquivo com identificador "${anexo.assetId}" no bucket privado "${bucketNome}". Verifique a conferência de Storage na aba Backup.`}
              </p>
            </div>
          ) : tipoVisualizavel === 'pdf' ? (
            <PdfCanvasViewer url={viewUrl} title={anexo.nome} />
          ) : tipoVisualizavel === 'docx' ? (
            <DocxViewer url={viewUrl} title={anexo.nome} />
          ) : tipoVisualizavel === 'planilha' ? (
            <PlanilhaViewer url={viewUrl} title={anexo.nome} />
          ) : tipoVisualizavel === 'texto' ? (
            <TextoViewer url={viewUrl} title={anexo.nome} />
          ) : tipoVisualizavel === 'imagem' ? (
            <img
              src={viewUrl}
              alt={anexo.nome}
              className="max-w-full max-h-full object-contain rounded border border-[#CDA08C] bg-white shadow-sm"
            />
          ) : (
            <div className="max-w-md text-center space-y-3 p-6 rounded-lg bg-[#FAF7F1] border border-[#CDA08C]">
              <FileText className="w-8 h-8 mx-auto text-[#B07A63]" />
              <h3 className="text-lg font-semibold text-[#1B3A2E]">
                Este tipo de arquivo não tem pré-visualização no sistema
              </h3>
              <p className="text-sm text-[#6E5E52] leading-relaxed">
                Arquivos como .doc (Word antigo), .zip e apresentações não
                abrem aqui dentro. Use o botão “Baixar” no canto superior
                para abrir “{anexo.nome}” no seu computador.
              </p>
            </div>
          )}
        </div>

        {/* Footer note if obs exists */}
        {anexo.obs && !editingMeta && (
          <div className="px-5 py-2.5 bg-[#FAF7F1] border-t border-[#E8D5CC] text-xs text-[#6E5E52]">
            <strong className="text-[#1B3A2E]">Observação:</strong> {anexo.obs}
          </div>
        )}
      </div>
    </div>
  );
}
