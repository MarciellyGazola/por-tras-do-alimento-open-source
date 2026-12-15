import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Agenda, AgendaInput, Rotina } from '../types/domain';
import { formatDateBR, maskDateBR, parseDateBRToISO } from '../utils/date';

interface AgendaFormModalProps {
  open: boolean;
  editing: Agenda | null;
  rotinas: Rotina[];
  onSave: (input: AgendaInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

interface FormState {
  titulo: string;
  dia: string;
  inicio: string;
  fim: string;
  area: string;
  rotinaId: string;
  obs: string;
}

function buildInitialState(editing: Agenda | null): FormState {
  if (!editing) {
    return {
      titulo: '',
      dia: '',
      inicio: '',
      fim: '',
      area: '',
      rotinaId: '',
      obs: '',
    };
  }
  return {
    titulo: editing.titulo,
    dia: editing.dia,
    inicio: editing.inicio ?? '',
    fim: editing.fim ?? '',
    area: editing.area ?? '',
    rotinaId: editing.rotinaId ?? '',
    obs: editing.obs ?? '',
  };
}

export function AgendaFormModal({
  open,
  editing,
  rotinas,
  onSave,
  onClose,
}: AgendaFormModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(editing));
  // Auditoria de UX (B3): dia com máscara DD/MM/AAAA (mesmo padrão da visita).
  const [diaText, setDiaText] = useState(() =>
    editing?.dia ? formatDateBR(editing.dia) : ''
  );

  const handleDiaChange = (valorBR: string) => {
    const mascarado = maskDateBR(valorBR);
    setDiaText(mascarado);
    const parsed = parseDateBRToISO(mascarado);
    setForm((prev) => ({ ...prev, dia: parsed.iso ?? '' }));
  };
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inicializa apenas ao abrir ou trocar o compromisso editado — nunca
  // sobrescreve o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing));
    setDiaText(editing?.dia ? formatDateBR(editing.dia) : '');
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
      setError('Informe o título do compromisso.');
      return;
    }
    if (!form.dia.trim()) {
      setError(
        diaText.trim() !== ''
          ? 'Dia inválido — use o formato DD/MM/AAAA.'
          : 'Informe o dia do compromisso.'
      );
      return;
    }
    if (form.inicio && form.fim && form.fim < form.inicio) {
      setError('O horário de fim não pode ser anterior ao início.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          titulo: form.titulo.trim(),
          dia: form.dia,
          inicio: form.inicio.trim() || null,
          fim: form.fim.trim() || null,
          area: form.area.trim() || null,
          obs: form.obs.trim() || null,
          feito: editing?.feito ?? false,
          rotinaId: form.rotinaId || null,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar compromisso.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agenda-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="agenda-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar compromisso' : 'Novo compromisso'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Compromisso da agenda — dia, horário e área de trabalho.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de compromisso"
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
                htmlFor="agenda-titulo"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Título <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="agenda-titulo"
                type="text"
                required
                value={form.titulo}
                onChange={(e) => setForm((prev) => ({ ...prev, titulo: e.target.value }))}
                placeholder="Ex.: Visita mensal — Pescados Balbinotti"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="agenda-dia"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Dia <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="agenda-dia"
                type="text"
                inputMode="numeric"
                required
                value={diaText}
                onChange={(e) => handleDiaChange(e.target.value)}
                placeholder="DD/MM/AAAA"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="agenda-inicio"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Início
                </label>
                <input
                  id="agenda-inicio"
                  type="time"
                  value={form.inicio}
                  onChange={(e) => setForm((prev) => ({ ...prev, inicio: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="agenda-fim"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Fim
                </label>
                <input
                  id="agenda-fim"
                  type="time"
                  value={form.fim}
                  onChange={(e) => setForm((prev) => ({ ...prev, fim: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="agenda-area"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Área
              </label>
              <input
                id="agenda-area"
                type="text"
                value={form.area}
                onChange={(e) => setForm((prev) => ({ ...prev, area: e.target.value }))}
                placeholder="Ex.: RT, Auditoria, Consultoria"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="agenda-rotina"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Rotina
              </label>
              <select
                id="agenda-rotina"
                value={form.rotinaId}
                onChange={(e) => setForm((prev) => ({ ...prev, rotinaId: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                <option value="">Sem rotina vinculada</option>
                {rotinas.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.titulo}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="agenda-obs"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Observações
              </label>
              <textarea
                id="agenda-obs"
                rows={3}
                value={form.obs}
                onChange={(e) => setForm((prev) => ({ ...prev, obs: e.target.value }))}
                placeholder="Detalhes do compromisso"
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
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar compromisso'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
