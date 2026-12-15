import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { type Insumo, type ProdutoInsumo, type ProdutoInsumoInput } from '../types/domain';
import { calcularFC, validarProdutoInsumo } from '../services/fichaTecnicaLogic';
import { formatarCustoUnitario, formatarValorBRL, parseValorDecimal } from '../services/financeiroLogic';
import { FONTE_NUTRICIONAL_LABEL } from './InsumoFormModal';

export type ProdutoInsumoFormInput = ProdutoInsumoInput;

interface ProdutoInsumoFormModalProps {
  open: boolean;
  editing: ProdutoInsumo | null;
  produtoId: string;
  produtoNome: string;
  insumos: Insumo[];
  /** Ordem sugerida para um ingrediente novo (maior ordem da ficha + 1). */
  defaultOrdem: number;
  onSave: (input: ProdutoInsumoFormInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

interface FormState {
  insumoId: string;
  brutaTexto: string;
  liquidaTexto: string;
  ordemTexto: string;
  obs: string;
}

function buildInitialState(
  editing: ProdutoInsumo | null,
  insumos: Insumo[],
  defaultOrdem: number
): FormState {
  if (!editing) {
    return {
      insumoId: insumos.length > 0 ? insumos[0].id : '',
      brutaTexto: '',
      liquidaTexto: '',
      ordemTexto: String(defaultOrdem),
      obs: '',
    };
  }
  return {
    insumoId: editing.insumoId,
    brutaTexto: String(editing.quantidadeBruta).replace('.', ','),
    liquidaTexto: String(editing.quantidadeLiquida).replace('.', ','),
    ordemTexto: String(editing.ordem),
    obs: editing.obs ?? '',
  };
}

/**
 * Ingrediente da ficha técnica — Onda 3A (CONTRATO §3 regra 10;
 * PLANO-ONDA3 §3.1; DECISOES-ONDA2 §29, Rodada 5).
 * FC = quantidade bruta ÷ quantidade líquida (≥ 1), calculado ao vivo.
 * O custo do item usa a quantidade BRUTA × custo unitário do insumo.
 */
export function ProdutoInsumoFormModal({
  open,
  editing,
  produtoId,
  produtoNome,
  insumos,
  defaultOrdem,
  onSave,
  onClose,
}: ProdutoInsumoFormModalProps) {
  const [form, setForm] = useState<FormState>(() =>
    buildInitialState(editing, insumos, defaultOrdem)
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir ou trocar o ingrediente editado — nunca
  // sobrescreve o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing, insumos, defaultOrdem));
    setErrors([]);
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

  const insumoSelecionado = useMemo(
    () => insumos.find((i) => i.id === form.insumoId) ?? null,
    [insumos, form.insumoId]
  );

  const brutaParsed = parseValorDecimal(form.brutaTexto);
  const liquidaParsed = parseValorDecimal(form.liquidaTexto);
  const ordemParsed = form.ordemTexto.trim() === '' ? NaN : Number(form.ordemTexto);

  // FC ao vivo — só quando as duas quantidades são válidas e a bruta
  // é ≥ a líquida (calcularFC lança erro fora disso).
  const fcAoVivo =
    brutaParsed !== null &&
    liquidaParsed !== null &&
    liquidaParsed > 0 &&
    brutaParsed >= liquidaParsed
      ? calcularFC(brutaParsed, liquidaParsed)
      : null;

  // Custo parcial ao vivo — quantidade BRUTA × custo unitário (Rodada 5, §29).
  const custoParcialAoVivo =
    insumoSelecionado && brutaParsed !== null && brutaParsed >= 0
      ? brutaParsed * insumoSelecionado.custoUnitario
      : null;

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: string[] = [];
    if (!form.insumoId) {
      nextErrors.push('Selecione o insumo.');
    }
    if (brutaParsed === null || brutaParsed <= 0) {
      nextErrors.push('Informe a quantidade bruta (maior que zero).');
    }
    if (liquidaParsed === null || liquidaParsed <= 0) {
      nextErrors.push('Informe a quantidade líquida (maior que zero).');
    }
    if (!Number.isInteger(ordemParsed) || ordemParsed < 1) {
      nextErrors.push('Informe a ordem do ingrediente (número inteiro maior que zero).');
    }
    // Validação de domínio (líquida > 0, bruta ≥ líquida).
    if (
      brutaParsed !== null &&
      liquidaParsed !== null &&
      brutaParsed > 0 &&
      liquidaParsed > 0
    ) {
      nextErrors.push(...validarProdutoInsumo(brutaParsed, liquidaParsed));
    }
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    const input: ProdutoInsumoFormInput = {
      produtoId,
      insumoId: form.insumoId,
      quantidadeBruta: brutaParsed ?? 0,
      quantidadeLiquida: liquidaParsed ?? 0,
      fatorCorrecao:
        fcAoVivo ?? calcularFC(brutaParsed ?? 0, liquidaParsed ?? 1),
      ordem: ordemParsed,
      obs: form.obs.trim() || null,
    };

    setSaving(true);
    try {
      await onSave(input, editing?.id);
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar ingrediente.']);
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70';
  const labelCls = 'block text-sm font-medium text-[#1B3A2E] mb-1';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="produto-insumo-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="produto-insumo-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar ingrediente' : 'Adicionar ingrediente'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              {produtoNome} — quantidade bruta, líquida e fator de correção.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de ingrediente"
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
            <label htmlFor="produto-insumo-select" className={labelCls}>
              Insumo <span className="text-[#8F2D2D]">*</span>
            </label>
            <select
              id="produto-insumo-select"
              required
              value={form.insumoId}
              onChange={(e) => setForm((prev) => ({ ...prev, insumoId: e.target.value }))}
              className={inputCls}
            >
              {insumos.length === 0 && (
                <option value="">Nenhum insumo cadastrado — cadastre em Insumos</option>
              )}
              {insumos.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nome} ({formatarCustoUnitario(i.custoUnitario, i.unidade)})
                </option>
              ))}
            </select>
            {insumoSelecionado && (
              <p className="text-xs text-[#8C7B6E] mt-1">
                Fonte nutricional: {FONTE_NUTRICIONAL_LABEL[insumoSelecionado.fonteNutricional]}
                {insumoSelecionado.fonteDetalhe
                  ? ` — ${insumoSelecionado.fonteDetalhe}`
                  : ''}
                {insumoSelecionado.fornecedor
                  ? ` · Fornecedor: ${insumoSelecionado.fornecedor}`
                  : ''}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="produto-insumo-bruta" className={labelCls}>
                Quantidade bruta{insumoSelecionado ? ` (${insumoSelecionado.unidade})` : ''}{' '}
                <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="produto-insumo-bruta"
                type="text"
                inputMode="decimal"
                required
                value={form.brutaTexto}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, brutaTexto: e.target.value }))
                }
                placeholder="Ex.: 1000"
                className={inputCls}
              />
              <p className="text-xs text-[#8C7B6E] mt-1">
                Quantidade comprada / antes do preparo.
              </p>
            </div>

            <div>
              <label htmlFor="produto-insumo-liquida" className={labelCls}>
                Quantidade líquida{insumoSelecionado ? ` (${insumoSelecionado.unidade})` : ''}{' '}
                <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="produto-insumo-liquida"
                type="text"
                inputMode="decimal"
                required
                value={form.liquidaTexto}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, liquidaTexto: e.target.value }))
                }
                placeholder="Ex.: 950"
                className={inputCls}
              />
              <p className="text-xs text-[#8C7B6E] mt-1">
                Quantidade aproveitada / depois do preparo.
              </p>
            </div>
          </div>

          {/* FC e custo parcial calculados ao vivo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-md bg-[#EFE4D6] border border-[#E8D5CC] px-3 py-2.5">
              <p className="text-xs text-[#8C7B6E]">Fator de correção (FC)</p>
              <p className="text-base font-semibold text-[#1B3A2E] tabular-nums">
                {fcAoVivo !== null
                  ? `FC ${fcAoVivo.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}`
                  : '—'}
              </p>
              <p className="text-xs text-[#8C7B6E]">Bruta ÷ líquida (FC ≥ 1).</p>
            </div>
            <div className="rounded-md bg-[#EFE4D6] border border-[#E8D5CC] px-3 py-2.5">
              <p className="text-xs text-[#8C7B6E]">Custo parcial do item</p>
              <p className="text-base font-semibold text-[#1B3A2E] tabular-nums">
                {custoParcialAoVivo !== null ? formatarValorBRL(custoParcialAoVivo) : '—'}
              </p>
              <p className="text-xs text-[#8C7B6E]">
                Quantidade bruta × custo unitário.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="produto-insumo-ordem" className={labelCls}>
                Ordem na ficha
              </label>
              <input
                id="produto-insumo-ordem"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={form.ordemTexto}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, ordemTexto: e.target.value }))
                }
                placeholder="1"
                className={inputCls}
              />
              <p className="text-xs text-[#8C7B6E] mt-1">
                Define a ordem dos ingredientes na ficha.
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="produto-insumo-obs" className={labelCls}>
              Observações
            </label>
            <textarea
              id="produto-insumo-obs"
              value={form.obs}
              onChange={(e) => setForm((prev) => ({ ...prev, obs: e.target.value }))}
              rows={2}
              placeholder="Ex.: Retirar a pele antes de moer."
              className={`${inputCls} leading-relaxed`}
            />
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
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Adicionar ingrediente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
