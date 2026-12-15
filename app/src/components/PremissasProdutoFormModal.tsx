import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { ArredondamentoProduto, Preco } from '../types/domain';
import { ARREDONDAMENTO_PRODUTO_LABEL } from '../types/domain';
import { parseValorDecimal } from '../services/financeiroLogic';

export interface PremissasProdutoFormInput {
  margem: number;
  imposto: number;
  arredondamento: ArredondamentoProduto;
}

interface PremissasProdutoFormModalProps {
  open: boolean;
  premissasProduto: Preco | null;
  onSave: (input: PremissasProdutoFormInput) => Promise<void>;
  onClose: () => void;
}

interface FormState {
  margem: string;
  imposto: string;
  arredondamento: ArredondamentoProduto;
}

function formatNumero(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '';
  return String(valor).replace('.', ',');
}

// Defaults da migração 010 (CONTRATO Onda 3B): margem 40 / imposto 6 /
// arredondamento 'psicologico-90'. Usados quando ainda não há premissas
// de produto cadastradas.
function buildInitialState(premissasProduto: Preco | null): FormState {
  return {
    margem: formatNumero(premissasProduto?.margem ?? 40),
    imposto: formatNumero(premissasProduto?.imposto ?? 6),
    arredondamento: premissasProduto?.arredondamento ?? 'psicologico-90',
  };
}

const ARREDONDAMENTO_OPCOES: ArredondamentoProduto[] = [
  'exato',
  'proximo-0-50',
  'proximo-1-00',
  'psicologico-90',
];

/**
 * Onda 3B — edição das premissas de custo/preço do produto.
 * Espelha PremissasFormModal (mesma estrutura/estilos).
 * CONTRATO §3 regra 5: enquanto as premissas não forem confirmadas, os
 * valores são exemplo, não preço final. Ao salvar uma edição, as
 * premissas voltam a "não confirmadas" — a confirmação vale para os
 * valores revisados, não para valores alterados depois dela.
 */
export function PremissasProdutoFormModal({
  open,
  premissasProduto,
  onSave,
  onClose,
}: PremissasProdutoFormModalProps) {
  const [form, setForm] = useState<FormState>(() =>
    buildInitialState(premissasProduto)
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir — nunca sobrescreve o que a RT está digitando.
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(premissasProduto));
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
    const margem = parseValorDecimal(form.margem);
    const imposto = parseValorDecimal(form.imposto);

    if (margem === null) {
      nextErrors.push(
        'Informe a margem — use número com ponto ou vírgula (ex.: 40 ou 40,5).'
      );
    } else if (margem > 100) {
      nextErrors.push('A margem não pode passar de 100%.');
    }
    if (imposto === null) {
      nextErrors.push(
        'Informe o imposto — use número com ponto ou vírgula (ex.: 6 ou 6,5).'
      );
    } else if (imposto > 100) {
      nextErrors.push('O imposto não pode passar de 100%.');
    }

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave({
        margem: margem as number,
        imposto: imposto as number,
        arredondamento: form.arredondamento,
      });
      onClose();
    } catch (err) {
      setErrors([
        err instanceof Error ? err.message : 'Erro ao salvar premissas de produto.',
      ]);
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
      aria-labelledby="premissas-produto-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2
              id="premissas-produto-form-title"
              className="text-xl font-semibold text-[#1B3A2E]"
            >
              Editar premissas de produto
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
            aria-label="Fechar formulário de premissas de produto"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="premissas-produto-margem" className={labelClass}>
                Margem (%) <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="premissas-produto-margem"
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
              <label htmlFor="premissas-produto-imposto" className={labelClass}>
                Imposto (%) <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="premissas-produto-imposto"
                type="text"
                inputMode="decimal"
                required
                value={form.imposto}
                onChange={(e) => setField('imposto')(e.target.value)}
                placeholder="6"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="premissas-produto-arredondamento" className={labelClass}>
              Arredondamento do preço final{' '}
              <span className="text-[#8F2D2D]">*</span>
            </label>
            <select
              id="premissas-produto-arredondamento"
              value={form.arredondamento}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  arredondamento: e.target.value as ArredondamentoProduto,
                }))
              }
              className={inputClass}
            >
              {ARREDONDAMENTO_OPCOES.map((opcao) => (
                <option key={opcao} value={opcao}>
                  {ARREDONDAMENTO_PRODUTO_LABEL[opcao]}
                </option>
              ))}
            </select>
            <p className="text-xs text-[#8C7B6E] mt-1">
              Define como o preço final por unidade de venda é arredondado
              depois do imposto.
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
              {saving ? 'Salvando...' : 'Salvar premissas de produto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
