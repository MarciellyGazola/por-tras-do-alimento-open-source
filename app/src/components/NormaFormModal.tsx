import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { MonitorNorma } from '../types/domain';

export interface NormaFormInput {
  norma: string;
  urlFonte: string | null;
}

interface NormaFormModalProps {
  open: boolean;
  normas: MonitorNorma[];
  onSave: (input: NormaFormInput) => Promise<void>;
  onClose: () => void;
}

function buildInitialState(): NormaFormInput {
  return { norma: '', urlFonte: null };
}

/**
 * Legislação — cadastro de norma no monitor.
 * CONTRATO §3 regra 7: nenhuma norma entra sem conferência na fonte
 * oficial. O cadastro aceita norma sem URL, mas ela fica 'a conferir'
 * e NÃO pode virar vigente até ter a URL da fonte oficial
 * (`podeMarcarVigente`, em legislacaoLogic).
 */
export function NormaFormModal({ open, normas, onSave, onClose }: NormaFormModalProps) {
  const [form, setForm] = useState<NormaFormInput>(() => buildInitialState());
  const [urlFonte, setUrlFonte] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir — nunca sobrescreve o que a RT está digitando.
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState());
    setUrlFonte('');
    setErrors([]);
    setSaving(false);
  }, [open]);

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

    const nextErrors: string[] = [];
    const slug = form.norma.trim().toLowerCase();
    if (!slug) {
      nextErrors.push('Informe o slug da norma (ex.: rdc-anvisa-216-2004).');
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      nextErrors.push(
        'O slug usa só letras minúsculas, números e hífens (ex.: rdc-anvisa-216-2004).'
      );
    } else if (normas.some((n) => n.norma.toLowerCase() === slug)) {
      nextErrors.push('Já existe uma norma com este slug no monitor.');
    }

    const url = urlFonte.trim();
    if (url && !/^https?:\/\/.+/.test(url)) {
      nextErrors.push('A URL da fonte oficial precisa começar com http:// ou https://.');
    }

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave({ norma: slug, urlFonte: url || null });
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao cadastrar norma.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="norma-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="norma-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              Nova norma
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Uma linha por norma no monitor — a conferência na fonte oficial
              vem depois, na verificação.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de norma"
            className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {errors.length > 0 && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] space-y-1"
            >
              {errors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          )}

          <div>
            <label
              htmlFor="norma-slug"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Norma (slug) <span className="text-[#8F2D2D]">*</span>
            </label>
            <input
              id="norma-slug"
              type="text"
              required
              value={form.norma}
              onChange={(e) => setForm((prev) => ({ ...prev, norma: e.target.value }))}
              placeholder="Ex.: rdc-anvisa-216-2004"
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
            />
            <p className="text-xs text-[#8C7B6E] mt-1">
              O slug identifica a norma no monitor e é único.
            </p>
          </div>

          <div>
            <label
              htmlFor="norma-url-fonte"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              URL da fonte oficial
            </label>
            <input
              id="norma-url-fonte"
              type="url"
              value={urlFonte}
              onChange={(e) => setUrlFonte(e.target.value)}
              placeholder="Ex.: https://www.in.gov.br/... (DOU, ANVISA, MAPA, prefeitura)"
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
            />
            <p className="text-xs text-[#8C7B6E] mt-1">
              Sem a URL da fonte oficial a norma fica &ldquo;a conferir&rdquo; e
              não pode virar vigente. Nenhuma norma entra sem conferência na
              fonte oficial.
            </p>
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
              {saving ? 'Salvando...' : 'Cadastrar norma'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
