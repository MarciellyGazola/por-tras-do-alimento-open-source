import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload, X, FileText, Image as ImageIcon } from 'lucide-react';
import { PASTAS_ANEXOS } from '../types/domain';
import { maskDateBR, parseDateBRToISO } from '../utils/date';
import { formatBytes } from '../utils/format';
import {
  DOCX_MIME_TYPE,
  prepareFileForUpload,
  type PreparedUploadFile,
} from '../utils/imageCompression';
import { ConfirmDialog } from './ConfirmDialog';

interface AnexoUploadModalProps {
  open: boolean;
  defaultPasta: string;
  estabNome: string;
  onUpload: (payload: {
    pasta: string;
    nome: string;
    validade: string | null;
    obs: string | null;
    file: File;
  }) => Promise<void>;
  onClose: () => void;
}

export function AnexoUploadModal({
  open,
  defaultPasta,
  estabNome,
  onUpload,
  onClose,
}: AnexoUploadModalProps) {
  const [pasta, setPasta] = useState<string>(defaultPasta || PASTAS_ANEXOS[0]);
  const [nome, setNome] = useState('');
  const [validadeInput, setValidadeInput] = useState('');
  const [obs, setObs] = useState('');
  const [prepared, setPrepared] = useState<PreparedUploadFile | null>(null);
  const [preparingFile, setPreparingFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPasta(defaultPasta || PASTAS_ANEXOS[0]);
    setNome('');
    setValidadeInput('');
    setObs('');
    setPrepared(null);
    setPreparingFile(false);
    setSaving(false);
    setError(null);
    setConfirmDiscardOpen(false);
  }, [open, defaultPasta]);

  if (!open) return null;

  const isDirty = Boolean(prepared || nome.trim() || validadeInput.trim() || obs.trim());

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
      if (!nome.trim()) {
        setNome(selected.name);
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
    if (!prepared) {
      setError('Selecione um arquivo PDF, Word ou imagem para enviar.');
      return;
    }

    const parsedDate = parseDateBRToISO(validadeInput);
    if (parsedDate.error) {
      setError(`Data de validade inválida: ${parsedDate.error}`);
      return;
    }

    setSaving(true);
    try {
      await onUpload({
        pasta,
        nome: nome.trim() || prepared.file.name,
        validade: parsedDate.iso,
        obs: obs.trim() || null,
        file: prepared.file,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar anexo.');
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
        aria-labelledby="upload-anexo-title"
      >
        <div className="w-full max-w-xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
            <div>
              <h2 id="upload-anexo-title" className="text-xl font-semibold text-[#1B3A2E]">
                Enviar anexo
              </h2>
              <p className="text-xs text-[#8C7B6E] mt-0.5">{estabNome}</p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              disabled={saving}
              aria-label="Fechar envio de anexo"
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
                htmlFor="anexo-file-input"
                className="block text-sm font-medium text-[#1B3A2E] mb-1.5"
              >
                Arquivo (PDF ou Word até 50 MB, ou imagem) <span className="text-[#8F2D2D]">*</span>
              </label>
              <label
                htmlFor="anexo-file-input"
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
                  id="anexo-file-input"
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
                  htmlFor="anexo-pasta"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Pasta
                </label>
                <select
                  id="anexo-pasta"
                  value={pasta}
                  onChange={(e) => setPasta(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                >
                  {PASTAS_ANEXOS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="anexo-validade"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Validade (opcional)
                </label>
                <input
                  id="anexo-validade"
                  type="text"
                  inputMode="numeric"
                  value={validadeInput}
                  onChange={(e) => setValidadeInput(maskDateBR(e.target.value))}
                  placeholder="DD/MM/AAAA"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] tabular-nums text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="anexo-nome"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Nome do documento
              </label>
              <input
                id="anexo-nome"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Alvará Sanitário 2026"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="anexo-obs"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Observação
              </label>
              <textarea
                id="anexo-obs"
                rows={2}
                value={obs}
                onChange={(e) => setObs(e.target.value)}
                placeholder="Protocolo, órgão emissor ou nota complementar"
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
                disabled={saving || preparingFile || !prepared}
                className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {saving ? 'Enviando...' : 'Salvar anexo'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Descartar envio do anexo?"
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
