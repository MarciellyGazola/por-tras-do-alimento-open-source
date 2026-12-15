import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Rotina, RotinaInput } from '../types/domain';

interface RotinaFormModalProps {
  open: boolean;
  editing: Rotina | null;
  onSave: (input: RotinaInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

interface FormState {
  titulo: string;
  inicio: string;
  area: string;
  obs: string;
}

function buildInitialState(editing: Rotina | null): FormState {
  if (!editing) {
    return { titulo: '', inicio: '', area: '', obs: '' };
  }
  return {
    titulo: editing.titulo,
    inicio: editing.inicio ?? '',
    area: editing.area ?? '',
    obs: editing.obs ?? '',
  };
}

export function RotinaFormModal({
  open,
  editing,
  onSave,
  onClose,
}: RotinaFormModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(editing));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inicializa apenas ao abrir ou trocar a rotina editada — nunca
  // sobrescreve o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing));
    setError(null);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, saving]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!form.titulo.trim()) {
      setError('Informe o título da rotina.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          titulo: form.titulo.trim(),
          inicio: form.inicio.trim() || null,
          area: form.area.trim() || null,
          obs: form.obs.trim() || null,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar rotina.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rotina-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="rotina-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar rotina' : 'Nova rotina'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Rotina que se repete — por exemplo, a rotina mensal de acompanhamento
              de cada cliente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de rotina"
            className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="rotina-titulo"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Título <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="rotina-titulo"
                type="text"
                required
                value={form.titulo}
                onChange={(e) => setForm((prev) => ({ ...prev, titulo: e.target.value }))}
                placeholder="Ex.: Rotina mensal — visita de acompanhamento"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="rotina-inicio"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Início (horário)
              </label>
              <input
                id="rotina-inicio"
                type="time"
                value={form.inicio}
                onChange={(e) => setForm((prev) => ({ ...prev, inicio: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="rotina-area"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Área
              </label>
              <input
                id="rotina-area"
                type="text"
                value={form.area}
                onChange={(e) => setForm((prev) => ({ ...prev, area: e.target.value }))}
                placeholder="Ex.: RT, Auditoria, Consultoria"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="rotina-obs"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Observações
              </label>
              <textarea
                id="rotina-obs"
                rows={3}
                value={form.obs}
                onChange={(e) => setForm((prev) => ({ ...prev, obs: e.target.value }))}
                placeholder="Detalhes da rotina"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E8D5CC] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar rotina'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
