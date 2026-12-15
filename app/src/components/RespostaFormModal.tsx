import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { RespostaInput } from '../types/domain';
import { ConfirmDialog } from './ConfirmDialog';

interface RespostaFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  exigenciaTitulo: string;
  initial?: RespostaInput;
  onSave: (input: RespostaInput) => Promise<void>;
  onClose: () => void;
}

/**
 * Minuta manual (criar) ou edição de rascunho.
 * A minuta em rascunho NÃO é enviada ao órgão: só depois de aprovada e
 * marcada como enviada ela conta como resposta — e o envio em si continua
 * manual, pela RT, fora do sistema.
 */
export function RespostaFormModal({
  open,
  mode,
  exigenciaTitulo,
  initial,
  onSave,
  onClose,
}: RespostaFormModalProps) {
  const [minuta, setMinuta] = useState(initial?.minuta ?? '');
  const [normasCitadas, setNormasCitadas] = useState(initial?.normasCitadas ?? '');
  const [planoAcao, setPlanoAcao] = useState(initial?.planoAcao ?? '');
  const [obs, setObs] = useState(initial?.obs ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMinuta(initial?.minuta ?? '');
    setNormasCitadas(initial?.normasCitadas ?? '');
    setPlanoAcao(initial?.planoAcao ?? '');
    setObs(initial?.obs ?? '');
    setSaving(false);
    setError(null);
    setConfirmDiscardOpen(false);
  }, [open, initial]);

  if (!open) return null;

  const initialMinuta = initial?.minuta ?? '';
  const isDirty =
    minuta !== initialMinuta ||
    normasCitadas !== (initial?.normasCitadas ?? '') ||
    planoAcao !== (initial?.planoAcao ?? '') ||
    obs !== (initial?.obs ?? '');

  const requestClose = () => {
    if (saving) return;
    if (isDirty) {
      setConfirmDiscardOpen(true);
    } else {
      onClose();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    if (!minuta.trim()) {
      setError('Escreva o texto da minuta antes de salvar.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        minuta,
        normasCitadas: normasCitadas.trim() || null,
        planoAcao: planoAcao.trim() || null,
        obs: obs.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar minuta.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resposta-form-title"
      >
        <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
            <div>
              <h2 id="resposta-form-title" className="text-xl font-semibold text-[#1B3A2E]">
                {mode === 'create' ? 'Nova minuta (manual)' : 'Editar minuta em rascunho'}
              </h2>
              <p className="text-xs text-[#8C7B6E] mt-0.5">{exigenciaTitulo}</p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              disabled={saving}
              aria-label="Fechar edição da minuta"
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
                htmlFor="resposta-minuta"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Texto da minuta <span className="text-[#8F2D2D]">*</span>
              </label>
              <textarea
                id="resposta-minuta"
                rows={12}
                value={minuta}
                onChange={(e) => setMinuta(e.target.value)}
                placeholder="RESPOSTA AO RELATÓRIO DE NÃO CONFORMIDADE (RNC nº ...)&#10;&#10;Na qualidade de Responsável Técnica do estabelecimento..."
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 leading-relaxed"
              />
              <p className="mt-1 text-xs text-[#8C7B6E]">
                Use o código do cliente, nunca o nome real. Não inclua CNPJ, endereço ou
                nome de pessoa física.
              </p>
            </div>

            <div>
              <label
                htmlFor="resposta-normas"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Normas citadas
              </label>
              <textarea
                id="resposta-normas"
                rows={2}
                value={normasCitadas}
                onChange={(e) => setNormasCitadas(e.target.value)}
                placeholder="Ex.: Lei Municipal nº 1.132/2017; Decreto Municipal nº 028/2024 — conferir na fonte oficial antes de usar"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="resposta-plano"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Plano de ação
              </label>
              <textarea
                id="resposta-plano"
                rows={3}
                value={planoAcao}
                onChange={(e) => setPlanoAcao(e.target.value)}
                placeholder="Item | ação | responsável | prazo | evidência a anexar"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="resposta-obs"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Observação
              </label>
              <input
                id="resposta-obs"
                type="text"
                value={obs}
                onChange={(e) => setObs(e.target.value)}
                placeholder="Nota interna sobre esta versão da minuta"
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
                disabled={saving || !minuta.trim()}
                className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {saving ? 'Salvando...' : mode === 'create' ? 'Salvar rascunho' : 'Salvar alterações'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Descartar alterações da minuta?"
        description="O texto digitado ainda não foi salvo."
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
