import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Preco } from '../types/domain';
import { parseValorDecimal } from '../services/financeiroLogic';

export interface PremissasFormInput {
  hora: number;
  horaDesl: number;
  horaDoc: number;
  km: number;
  margem: number;
  imposto: number;
  desconto: number;
  contato: string | null;
}

interface PremissasFormModalProps {
  open: boolean;
  premissas: Preco | null;
  onSave: (input: PremissasFormInput) => Promise<void>;
  onClose: () => void;
}

interface FormState {
  hora: string;
  horaDesl: string;
  horaDoc: string;
  km: string;
  margem: string;
  imposto: string;
  desconto: string;
  contato: string;
}

function formatNumero(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '';
  return String(valor).replace('.', ',');
}

function buildInitialState(premissas: Preco | null): FormState {
  return {
    hora: formatNumero(premissas?.hora),
    horaDesl: formatNumero(premissas?.horaDesl),
    horaDoc: formatNumero(premissas?.horaDoc),
    km: formatNumero(premissas?.km),
    margem: formatNumero(premissas?.margem),
    imposto: formatNumero(premissas?.imposto),
    desconto: formatNumero(premissas?.desconto),
    contato: premissas?.contato ?? '',
  };
}

/**
 * Precificação — edição das premissas de cálculo.
 * CONTRATO §3 regra 5: enquanto as premissas não forem confirmadas, os
 * valores são exemplo, não preço final. Ao salvar uma edição, as
 * premissas voltam a "não confirmadas" — a confirmação vale para os
 * valores revisados, não para valores alterados depois dela.
 */
export function PremissasFormModal({
  open,
  premissas,
  onSave,
  onClose,
}: PremissasFormModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(premissas));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir — nunca sobrescreve o que a RT está digitando.
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(premissas));
    setErrors([]);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const setField = (field: keyof FormState) => (value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: string[] = [];
    const parsed = {
      hora: parseValorDecimal(form.hora),
      horaDesl: parseValorDecimal(form.horaDesl),
      horaDoc: parseValorDecimal(form.horaDoc),
      km: parseValorDecimal(form.km),
      margem: parseValorDecimal(form.margem),
      imposto: parseValorDecimal(form.imposto),
      desconto: parseValorDecimal(form.desconto),
    };

    const labels: Record<keyof typeof parsed, string> = {
      hora: 'Hora técnica',
      horaDesl: 'Hora de deslocamento',
      horaDoc: 'Hora de documentação',
      km: 'Quilômetro',
      margem: 'Margem',
      imposto: 'Imposto',
      desconto: 'Desconto',
    };
    (Object.keys(parsed) as Array<keyof typeof parsed>).forEach((key) => {
      if (parsed[key] === null) {
        nextErrors.push(`Informe ${labels[key].toLowerCase()} — use número com ponto ou vírgula (ex.: 150 ou 1,20).`);
      }
    });
    if (parsed.margem !== null && parsed.margem > 100) {
      nextErrors.push('A margem não pode passar de 100%.');
    }
    if (parsed.imposto !== null && parsed.imposto > 100) {
      nextErrors.push('O imposto não pode passar de 100%.');
    }
    if (parsed.desconto !== null && parsed.desconto > 100) {
      nextErrors.push('O desconto não pode passar de 100%.');
    }

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave({
        hora: parsed.hora as number,
        horaDesl: parsed.horaDesl as number,
        horaDoc: parsed.horaDoc as number,
        km: parsed.km as number,
        margem: parsed.margem as number,
        imposto: parsed.imposto as number,
        desconto: parsed.desconto as number,
        contato: form.contato.trim() || null,
      });
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar premissas.']);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70';
  const labelClass = 'block text-sm font-medium text-[#1B3A2E] mb-1';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="premissas-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="premissas-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              Editar premissas
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Ao salvar, as premissas voltam a &ldquo;não confirmadas&rdquo; —
              confirme novamente depois de revisar os valores.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de premissas"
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="premissas-hora" className={labelClass}>
                Hora técnica (R$) <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="premissas-hora"
                type="text"
                inputMode="decimal"
                required
                value={form.hora}
                onChange={(e) => setField('hora')(e.target.value)}
                placeholder="150"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="premissas-hora-desl" className={labelClass}>
                Hora deslocamento (R$) <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="premissas-hora-desl"
                type="text"
                inputMode="decimal"
                required
                value={form.horaDesl}
                onChange={(e) => setField('horaDesl')(e.target.value)}
                placeholder="60"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="premissas-hora-doc" className={labelClass}>
                Hora documentação (R$) <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="premissas-hora-doc"
                type="text"
                inputMode="decimal"
                required
                value={form.horaDoc}
                onChange={(e) => setField('horaDoc')(e.target.value)}
                placeholder="90"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label htmlFor="premissas-km" className={labelClass}>
                Km (R$) <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="premissas-km"
                type="text"
                inputMode="decimal"
                required
                value={form.km}
                onChange={(e) => setField('km')(e.target.value)}
                placeholder="1,20"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="premissas-margem" className={labelClass}>
                Margem (%) <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="premissas-margem"
                type="text"
                inputMode="decimal"
                required
                value={form.margem}
                onChange={(e) => setField('margem')(e.target.value)}
                placeholder="40"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="premissas-imposto" className={labelClass}>
                Imposto (%) <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="premissas-imposto"
                type="text"
                inputMode="decimal"
                required
                value={form.imposto}
                onChange={(e) => setField('imposto')(e.target.value)}
                placeholder="6"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="premissas-desconto" className={labelClass}>
                Desconto (%) <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="premissas-desconto"
                type="text"
                inputMode="decimal"
                required
                value={form.desconto}
                onChange={(e) => setField('desconto')(e.target.value)}
                placeholder="10"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="premissas-contato" className={labelClass}>
              Contato
            </label>
            <input
              id="premissas-contato"
              type="text"
              value={form.contato}
              onChange={(e) => setField('contato')(e.target.value)}
              placeholder="Telefone ou e-mail para orçamentos"
              className={inputClass}
            />
            <p className="text-xs text-[#8C7B6E] mt-1">
              Exibido junto aos preços, como contato para orçamentos.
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
              {saving ? 'Salvando...' : 'Salvar premissas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
