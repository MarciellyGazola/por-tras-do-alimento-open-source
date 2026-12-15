import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload, X, FileText, Image as ImageIcon } from 'lucide-react';
import {
  EXIGENCIAS_ORIGENS,
  type Estab,
  type ExigenciaOrigem,
} from '../types/domain';
import { formatDateBR, maskDateBR, parseDateBRToISO } from '../utils/date';
import { formatBytes } from '../utils/format';
import {
  DOCX_MIME_TYPE,
  prepareFileForUpload,
  type PreparedUploadFile,
} from '../utils/imageCompression';
import { ConfirmDialog } from './ConfirmDialog';

export interface ExigenciaUploadPayload {
  estabId: string;
  origem: ExigenciaOrigem;
  numero: string | null;
  titulo: string | null;
  prazo: string | null;
  dataRecebimento: string | null;
  obs: string | null;
  file: File;
}

interface ExigenciaUploadModalProps {
  open: boolean;
  estabs: Estab[];
  defaultEstabId?: string | null;
  onUpload: (payload: ExigenciaUploadPayload) => Promise<void>;
  onClose: () => void;
}

export function ExigenciaUploadModal({
  open,
  estabs,
  defaultEstabId,
  onUpload,
  onClose,
}: ExigenciaUploadModalProps) {
  const activeEstabs = estabs.filter((e) => !e.arquivado);
  const [estabId, setEstabId] = useState<string>(
    defaultEstabId ?? activeEstabs[0]?.id ?? ''
  );
  const [origem, setOrigem] = useState<ExigenciaOrigem>('SIM');
  const [numero, setNumero] = useState('');
  const [titulo, setTitulo] = useState('');
  const [prazoInput, setPrazoInput] = useState('');
  const [dataRecebimentoInput, setDataRecebimentoInput] = useState(
    formatDateBR(new Date().toISOString().slice(0, 10))
  );
  const [obs, setObs] = useState('');
  const [prepared, setPrepared] = useState<PreparedUploadFile | null>(null);
  const [preparingFile, setPreparingFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setEstabId(defaultEstabId ?? activeEstabs[0]?.id ?? '');
    setOrigem('SIM');
    setNumero('');
    setTitulo('');
    setPrazoInput('');
    setDataRecebimentoInput(formatDateBR(new Date().toISOString().slice(0, 10)));
    setObs('');
    setPrepared(null);
    setPreparingFile(false);
    setSaving(false);
    setError(null);
    setConfirmDiscardOpen(false);
    // Re-inicializa ao abrir; a lista de clientes é estável durante o modal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultEstabId]);

  if (!open) return null;

  const isDirty = Boolean(
    prepared || numero.trim() || titulo.trim() || prazoInput.trim() || obs.trim()
  );

  const requestClose = () => {
    if (saving || preparingFile) return;
    if (isDirty) {
      setConfirmDiscardOpen(true);
    } else {
      onClose();
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setError(null);
    setPreparingFile(true);
    try {
      const result = await prepareFileForUpload(selected);
      setPrepared(result);
      if (!titulo.trim()) {
        setTitulo(selected.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
      }
    } catch (err) {
      setPrepared(null);
      setError(err instanceof Error ? err.message : 'Não foi possível preparar o arquivo.');
    } finally {
      setPreparingFile(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || preparingFile) return;

    setError(null);
    if (!estabId) {
      setError('Selecione o estabelecimento da exigência.');
      return;
    }
    if (!prepared) {
      setError('Selecione a foto, o PDF ou o Word da exigência.');
      return;
    }

    const parsedPrazo = parseDateBRToISO(prazoInput);
    if (parsedPrazo.error) {
      setError(`Prazo inválido: ${parsedPrazo.error}`);
      return;
    }
    const parsedRecebimento = parseDateBRToISO(dataRecebimentoInput);
    if (parsedRecebimento.error) {
      setError(`Data de recebimento inválida: ${parsedRecebimento.error}`);
      return;
    }

    setSaving(true);
    try {
      await onUpload({
        estabId,
        origem,
        numero: numero.trim() || null,
        titulo: titulo.trim() || null,
        prazo: parsedPrazo.iso,
        dataRecebimento: parsedRecebimento.iso,
        obs: obs.trim() || null,
        file: prepared.file,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar exigência.');
    } finally {
      setSaving(false);
    }
  };

  const isPdf = prepared?.file.type === 'application/pdf';
  // O tipo pode vir vazio quando o navegador não reconhece o .docx —
  // a extensão do nome é o segundo critério (igual ao inferMimeFromName).
  const isDocx =
    prepared?.file.type === DOCX_MIME_TYPE ||
    prepared?.file.name.toLowerCase().endsWith('.docx');

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-exigencia-title"
      >
        <div className="w-full max-w-xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
            <div>
              <h2 id="upload-exigencia-title" className="text-xl font-semibold text-[#1B3A2E]">
                Registrar exigência
              </h2>
              <p className="text-xs text-[#8C7B6E] mt-0.5">
                A foto/PDF fica no bucket privado &ldquo;exigencias&rdquo;. Nada é enviado ao
                órgão por aqui.
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              disabled={saving}
              aria-label="Fechar registro de exigência"
              className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="exigencia-file-input"
                className="block text-sm font-medium text-[#1B3A2E] mb-1.5"
              >
                Arquivo da exigência (PDF ou Word até 50 MB, ou imagem){' '}
                <span className="text-[#8F2D2D]">*</span>
              </label>
              <label
                htmlFor="exigencia-file-input"
                className="flex flex-col items-center justify-center gap-2 p-5 rounded-md border border-dashed border-[#B07A63] bg-[#FAF7F1] hover:bg-[#EFE4D6]/50 transition-colors cursor-pointer text-center"
              >
                <Upload className="w-5 h-5 text-[#B07A63]" />
                <span className="text-sm text-[#1A1A18]">
                  {preparingFile
                    ? 'Processando e comprimindo imagem...'
                    : 'Clique para escolher PDF, Word (.docx), JPEG, PNG ou WebP'}
                </span>
                <span className="text-xs text-[#8C7B6E]">
                  Fotos são ajustadas automaticamente para caber no sistema.
                </span>
                <input
                  id="exigencia-file-input"
                  type="file"
                  accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  disabled={saving || preparingFile}
                  className="sr-only"
                />
              </label>

              {prepared && (
                <div className="mt-2.5 p-3 rounded-md bg-[#EFE4D6]/60 border border-[#E8D5CC] flex items-center gap-3 text-xs">
                  {isPdf || isDocx ? (
                    <FileText className="w-4 h-4 text-[#1B3A2E] shrink-0" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-[#B07A63] shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#1A1A18] truncate">{prepared.file.name}</p>
                    <p className="text-[#6E5E52] tabular-nums mt-0.5">
                      {prepared.wasCompressed
                        ? `Original ${formatBytes(prepared.originalBytes)} → Ajustada ${formatBytes(prepared.finalBytes)}`
                        : isDocx
                          ? `Documento Word original · ${formatBytes(prepared.finalBytes)}`
                          : `PDF original · ${formatBytes(prepared.finalBytes)}`}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="exigencia-estab"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Estabelecimento <span className="text-[#8F2D2D]">*</span>
                </label>
                <select
                  id="exigencia-estab"
                  value={estabId}
                  onChange={(e) => setEstabId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                >
                  {activeEstabs.length === 0 && (
                    <option value="">Nenhum cliente ativo</option>
                  )}
                  {activeEstabs.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="exigencia-origem"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Órgão de origem
                </label>
                <select
                  id="exigencia-origem"
                  value={origem}
                  onChange={(e) => setOrigem(e.target.value as ExigenciaOrigem)}
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                >
                  {EXIGENCIAS_ORIGENS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="exigencia-numero"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Número do documento
                </label>
                <input
                  id="exigencia-numero"
                  type="text"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  placeholder="Ex.: RNC nº 001/2026"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>

              <div>
                <label
                  htmlFor="exigencia-prazo"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Prazo de resposta
                </label>
                <input
                  id="exigencia-prazo"
                  type="text"
                  inputMode="numeric"
                  value={prazoInput}
                  onChange={(e) => setPrazoInput(maskDateBR(e.target.value))}
                  placeholder="DD/MM/AAAA"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] tabular-nums text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="exigencia-titulo"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Título / assunto
              </label>
              <input
                id="exigencia-titulo"
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex.: RNC nº 001/2026 — adequações estruturais"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="exigencia-data-recebimento"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Data de recebimento
              </label>
              <input
                id="exigencia-data-recebimento"
                type="text"
                inputMode="numeric"
                value={dataRecebimentoInput}
                onChange={(e) => setDataRecebimentoInput(maskDateBR(e.target.value))}
                placeholder="DD/MM/AAAA"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] tabular-nums text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="exigencia-obs"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Observação
              </label>
              <textarea
                id="exigencia-obs"
                rows={2}
                value={obs}
                onChange={(e) => setObs(e.target.value)}
                placeholder="Canal de recebimento, protocolo ou nota complementar"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div className="pt-4 border-t border-[#E8D5CC] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={requestClose}
                disabled={saving}
                className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || preparingFile || !prepared || !estabId}
                className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {saving ? 'Registrando...' : 'Registrar exigência'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Descartar registro da exigência?"
        description="O arquivo selecionado e as informações preenchidas ainda não foram salvos."
        confirmLabel="Descartar"
        cancelLabel="Continuar"
        variant="danger"
        onConfirm={() => {
          setConfirmDiscardOpen(false);
          onClose();
        }}
        onCancel={() => setConfirmDiscardOpen(false)}
      />
    </>
  );
}
