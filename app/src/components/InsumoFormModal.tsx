import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  type Alergenico,
  type Estab,
  type Insumo,
  type InsumoCategoria,
  type InsumoInput,
  type InsumoUnidade,
  type FonteNutricional,
  type NutricaoPor100g,
} from '../types/domain';
import { ALERGENICOS_ANEXO_III } from '../services/dadosRotulagem';
import { formatarValorBRL, parseValorDecimal } from '../services/financeiroLogic';

export type InsumoFormInput = InsumoInput;

interface InsumoFormModalProps {
  open: boolean;
  editing: Insumo | null;
  estabs: Estab[];
  onSave: (input: InsumoFormInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

export const FONTE_NUTRICIONAL_LABEL: Record<FonteNutricional, string> = {
  tbca: 'TBCA/USP',
  taco: 'TACO/UNICAMP',
  fornecedor: 'Ficha do fornecedor',
  outra: 'Outra',
};

export const INSUMO_UNIDADE_LABEL: Record<InsumoUnidade, string> = {
  g: 'g (gramas)',
  ml: 'ml (mililitros)',
  un: 'un (unidades)',
};

// Categoria para a validação RTIQ da ficha (adendo §29 — IN MAPA 4/2000):
// 'carne' e 'sal' são obrigatórios na linguiça; 'cms' é proibida.
export const INSUMO_CATEGORIA_LABEL: Record<InsumoCategoria, string> = {
  carne: 'Carne',
  sal: 'Sal',
  gordura: 'Gordura',
  agua: 'Água',
  proteina: 'Proteína vegetal/animal',
  acucar: 'Açúcar',
  plasma: 'Plasma',
  aditivo: 'Aditivo intencional',
  aroma: 'Aroma',
  especiaria: 'Especiaria',
  condimento: 'Condimento',
  cms: 'CMS (carne mecanicamente separada)',
  outra: 'Outra (fora da lista do RTIQ)',
};

interface FormState {
  estabId: string;
  nome: string;
  unidade: InsumoUnidade;
  custoTexto: string;
  fornecedor: string;
  fonteNutricional: FonteNutricional;
  fonteDetalhe: string;
  categoria: InsumoCategoria | '';
  obs: string;
  // Onda 3C — composição nutricional por 100 g (texto por nutriente;
  // vazio = não informado, null — nunca inventar valor).
  nutricaoTexto: Record<keyof NutricaoPor100g, string>;
  alergenicos: Alergenico[];
  contemGluten: '' | 'sim' | 'nao';
  lactoseTexto: string;
}

// Os 12 nutrientes de NutricaoPor100g, na ordem da tabela de
// informação nutricional (RDC 429/2020, art. 5º) + umidade e cálcio
// (validação centesimal do RTIQ, IN MAPA 4/2000).
const NUTRIENTES_FORM: Array<{
  chave: keyof NutricaoPor100g;
  rotulo: string;
  unidade: string;
}> = [
  { chave: 'energiaKcal', rotulo: 'Valor energético', unidade: 'kcal' },
  { chave: 'carboidratos', rotulo: 'Carboidratos', unidade: 'g' },
  { chave: 'acucaresTotais', rotulo: 'Açúcares totais', unidade: 'g' },
  { chave: 'acucaresAdicionados', rotulo: 'Açúcares adicionados', unidade: 'g' },
  { chave: 'proteinas', rotulo: 'Proteínas', unidade: 'g' },
  { chave: 'gordurasTotais', rotulo: 'Gorduras totais', unidade: 'g' },
  { chave: 'gordurasSaturadas', rotulo: 'Gorduras saturadas', unidade: 'g' },
  { chave: 'gordurasTrans', rotulo: 'Gorduras trans', unidade: 'g' },
  { chave: 'fibras', rotulo: 'Fibra alimentar', unidade: 'g' },
  { chave: 'sodio', rotulo: 'Sódio', unidade: 'mg' },
  { chave: 'umidade', rotulo: 'Umidade', unidade: 'g/100 g' },
  { chave: 'calcio', rotulo: 'Cálcio', unidade: 'mg' },
];

function formatNutriente(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '';
  return String(valor).replace('.', ',');
}

function buildInitialState(editing: Insumo | null): FormState {
  const nutricaoVazia: Record<keyof NutricaoPor100g, string> = {
    energiaKcal: '',
    carboidratos: '',
    acucaresTotais: '',
    acucaresAdicionados: '',
    proteinas: '',
    gordurasTotais: '',
    gordurasSaturadas: '',
    gordurasTrans: '',
    fibras: '',
    sodio: '',
    umidade: '',
    calcio: '',
  };
  if (!editing) {
    return {
      estabId: '',
      nome: '',
      unidade: 'g',
      custoTexto: '',
      fornecedor: '',
      fonteNutricional: 'tbca',
      fonteDetalhe: '',
      categoria: '',
      obs: '',
      nutricaoTexto: nutricaoVazia,
      alergenicos: [],
      contemGluten: '',
      lactoseTexto: '',
    };
  }
  const nutricaoTexto: Record<keyof NutricaoPor100g, string> = { ...nutricaoVazia };
  if (editing.nutricao) {
    for (const item of NUTRIENTES_FORM) {
      nutricaoTexto[item.chave] = formatNutriente(editing.nutricao[item.chave]);
    }
  }
  return {
    estabId: editing.estabId ?? '',
    nome: editing.nome,
    unidade: editing.unidade,
    custoTexto: editing.custoUnitario.toFixed(2).replace('.', ','),
    fornecedor: editing.fornecedor ?? '',
    fonteNutricional: editing.fonteNutricional,
    fonteDetalhe: editing.fonteDetalhe ?? '',
    categoria: editing.categoria ?? '',
    obs: editing.obs ?? '',
    nutricaoTexto,
    alergenicos: editing.alergenicos ?? [],
    contemGluten:
      editing.contemGluten === true
        ? 'sim'
        : editing.contemGluten === false
          ? 'nao'
          : '',
    lactoseTexto: formatNutriente(editing.lactoseMgPor100g),
  };
}

/**
 * Insumos — Onda 3A (CONTRATO §3 regra 10; PLANO-ONDA3 §3.1).
 * `estabId` null = insumo genérico da RT, sem vínculo com cliente.
 * A fonte nutricional registra qual base alimentou o ingrediente
 * (TBCA/USP, TACO/UNICAMP ou ficha do fornecedor), com a versão da
 * tabela ou a identificação da ficha em `fonteDetalhe`.
 */
export function InsumoFormModal({
  open,
  editing,
  estabs,
  onSave,
  onClose,
}: InsumoFormModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(editing));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir ou trocar o insumo editado — nunca sobrescreve
  // o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing));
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

  if (!open) return null;

  const custoParsed = parseValorDecimal(form.custoTexto);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: string[] = [];
    if (!form.nome.trim()) {
      nextErrors.push('Informe o nome do insumo.');
    }
    if (custoParsed === null || custoParsed < 0) {
      nextErrors.push('Informe o custo unitário (R$ por unidade, maior ou igual a zero).');
    }
    // Composição nutricional: vazio = não informado (null); valor
    // preenchido precisa ser um número maior ou igual a zero.
    const nutricao: NutricaoPor100g = {
      energiaKcal: null,
      carboidratos: null,
      acucaresTotais: null,
      acucaresAdicionados: null,
      proteinas: null,
      gordurasTotais: null,
      gordurasSaturadas: null,
      gordurasTrans: null,
      fibras: null,
      sodio: null,
      umidade: null,
      calcio: null,
    };
    let algumNutrientePreenchido = false;
    for (const item of NUTRIENTES_FORM) {
      const texto = form.nutricaoTexto[item.chave].trim();
      if (texto === '') continue;
      const valor = parseValorDecimal(texto);
      if (valor === null) {
        nextErrors.push(
          `Valor inválido em “${item.rotulo}” — use número maior ou igual a zero (ou deixe em branco para não informado).`,
        );
        continue;
      }
      nutricao[item.chave] = valor;
      algumNutrientePreenchido = true;
    }
    let lactose: number | null = null;
    const lactoseTexto = form.lactoseTexto.trim();
    if (lactoseTexto !== '') {
      lactose = parseValorDecimal(lactoseTexto);
      if (lactose === null) {
        nextErrors.push(
          'Valor inválido em “Lactose” — use número maior ou igual a zero (ou deixe em branco para não informado).',
        );
      }
    }
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    const input: InsumoFormInput = {
      estabId: form.estabId || null,
      nome: form.nome.trim(),
      unidade: form.unidade,
      custoUnitario: custoParsed ?? 0,
      fornecedor: form.fornecedor.trim() || null,
      fonteNutricional: form.fonteNutricional,
      fonteDetalhe: form.fonteDetalhe.trim() || null,
      categoria: form.categoria === '' ? null : form.categoria,
      nutricao: algumNutrientePreenchido ? nutricao : null,
      alergenicos: form.alergenicos,
      contemGluten:
        form.contemGluten === 'sim'
          ? true
          : form.contemGluten === 'nao'
            ? false
            : null,
      lactoseMgPor100g: lactose,
      obs: form.obs.trim() || null,
    };

    setSaving(true);
    try {
      await onSave(input, editing?.id);
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar insumo.']);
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
      aria-labelledby="insumo-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="insumo-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar insumo' : 'Novo insumo'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Ingrediente da ficha técnica, com custo, fonte e composição
              nutricional (rotulagem).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de insumo"
            className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1 min-h-0">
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
            <label htmlFor="insumo-nome" className={labelCls}>
              Nome <span className="text-[#8F2D2D]">*</span>
            </label>
            <input
              id="insumo-nome"
              type="text"
              required
              value={form.nome}
              onChange={(e) => setForm((prev) => ({ ...prev, nome: e.target.value }))}
              placeholder="Ex.: Carne suína (pernil), Sal refinado, Tripa natural"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="insumo-estab" className={labelCls}>
                Cliente
              </label>
              <select
                id="insumo-estab"
                value={form.estabId}
                onChange={(e) => setForm((prev) => ({ ...prev, estabId: e.target.value }))}
                className={inputCls}
              >
                <option value="">Genérico — uso geral da RT</option>
                {estabs.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nome}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[#8C7B6E] mt-1">
                Sem cliente, o insumo é genérico e pode ser usado em qualquer ficha.
              </p>
            </div>

            <div>
              <label htmlFor="insumo-unidade" className={labelCls}>
                Unidade <span className="text-[#8F2D2D]">*</span>
              </label>
              <select
                id="insumo-unidade"
                value={form.unidade}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, unidade: e.target.value as InsumoUnidade }))
                }
                className={inputCls}
              >
                {(Object.keys(INSUMO_UNIDADE_LABEL) as InsumoUnidade[]).map((u) => (
                  <option key={u} value={u}>
                    {INSUMO_UNIDADE_LABEL[u]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="insumo-custo" className={labelCls}>
                Custo unitário (R$ por {form.unidade}){' '}
                <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="insumo-custo"
                type="text"
                inputMode="decimal"
                required
                value={form.custoTexto}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, custoTexto: e.target.value }))
                }
                placeholder="Ex.: 18,90"
                className={inputCls}
              />
              <p className="text-xs text-[#8C7B6E] mt-1">
                {custoParsed !== null
                  ? `= ${formatarValorBRL(custoParsed)} por ${form.unidade}`
                  : 'Aceita ponto ou vírgula como separador decimal.'}
              </p>
            </div>

            <div>
              <label htmlFor="insumo-fornecedor" className={labelCls}>
                Fornecedor
              </label>
              <input
                id="insumo-fornecedor"
                type="text"
                value={form.fornecedor}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, fornecedor: e.target.value }))
                }
                placeholder="Ex.: Frigorífico local, Distribuidora X"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="insumo-fonte" className={labelCls}>
                Fonte nutricional <span className="text-[#8F2D2D]">*</span>
              </label>
              <select
                id="insumo-fonte"
                value={form.fonteNutricional}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    fonteNutricional: e.target.value as FonteNutricional,
                  }))
                }
                className={inputCls}
              >
                {(Object.keys(FONTE_NUTRICIONAL_LABEL) as FonteNutricional[]).map((f) => (
                  <option key={f} value={f}>
                    {FONTE_NUTRICIONAL_LABEL[f]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="insumo-fonte-detalhe" className={labelCls}>
                Detalhe da fonte
              </label>
              <input
                id="insumo-fonte-detalhe"
                type="text"
                value={form.fonteDetalhe}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, fonteDetalhe: e.target.value }))
                }
                placeholder="Ex.: TBCA 7.2, TACO 4ª ed., Ficha nº 123"
                className={inputCls}
              />
              <p className="text-xs text-[#8C7B6E] mt-1">
                Versão da tabela ou identificação da ficha do fornecedor.
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="insumo-categoria" className={labelCls}>
              Categoria (validação RTIQ)
            </label>
            <select
              id="insumo-categoria"
              value={form.categoria}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  categoria: e.target.value as InsumoCategoria | '',
                }))
              }
              className={inputCls}
            >
              <option value="">Sem categoria</option>
              {(Object.keys(INSUMO_CATEGORIA_LABEL) as InsumoCategoria[]).map((c) => (
                <option key={c} value={c}>
                  {INSUMO_CATEGORIA_LABEL[c]}
                </option>
              ))}
            </select>
            <p className="text-xs text-[#8C7B6E] mt-1">
              A categoria diz se o ingrediente é obrigatório, opcional ou
              proibido no RTIQ da ficha (ex.: carne e sal na linguiça).
            </p>
          </div>

          {/* Onda 3C — composição nutricional por 100 g + alergênicos. */}
          <fieldset className="rounded-lg border border-[#E8D5CC] bg-[#FAF7F1] p-4 space-y-4">
            <legend className="px-1 text-sm font-semibold text-[#1B3A2E]">
              Composição nutricional por 100 g
            </legend>
            <p className="text-xs text-[#8C7B6E]">
              Fonte já cadastrada:{' '}
              <strong className="text-[#1A1A18]">
                {FONTE_NUTRICIONAL_LABEL[form.fonteNutricional]}
                {form.fonteDetalhe ? ` — ${form.fonteDetalhe}` : ''}
              </strong>
              . Os valores abaixo são dessa fonte. Vazio = não informado —
              nunca inventar valor: o dado ausente vira aviso na rotulagem.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {NUTRIENTES_FORM.map((item) => (
                <div key={item.chave}>
                  <label
                    htmlFor={`insumo-nut-${item.chave}`}
                    className={labelCls}
                  >
                    {item.rotulo} ({item.unidade})
                  </label>
                  <input
                    id={`insumo-nut-${item.chave}`}
                    type="text"
                    inputMode="decimal"
                    value={form.nutricaoTexto[item.chave]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        nutricaoTexto: {
                          ...prev.nutricaoTexto,
                          [item.chave]: e.target.value,
                        },
                      }))
                    }
                    placeholder="Não informado"
                    className={inputCls}
                  />
                </div>
              ))}
            </div>

            <div>
              <p className={labelCls}>Alergênicos (Anexo III da RDC 727/2022)</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
                {ALERGENICOS_ANEXO_III.map((a) => (
                  <label
                    key={a.id}
                    className="inline-flex items-center gap-2 text-sm text-[#1A1A18]"
                  >
                    <input
                      type="checkbox"
                      checked={form.alergenicos.includes(a.id)}
                      onChange={() =>
                        setForm((prev) => ({
                          ...prev,
                          alergenicos: prev.alergenicos.includes(a.id)
                            ? prev.alergenicos.filter((x) => x !== a.id)
                            : [...prev.alergenicos, a.id],
                        }))
                      }
                      className="w-4 h-4 accent-[#1B3A2E]"
                    />
                    {a.nomeFrase}
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="insumo-gluten" className={labelCls}>
                  Contém glúten? (Lei 10.674/2003)
                </label>
                <select
                  id="insumo-gluten"
                  value={form.contemGluten}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      contemGluten: e.target.value as '' | 'sim' | 'nao',
                    }))
                  }
                  className={inputCls}
                >
                  <option value="">Não informado</option>
                  <option value="sim">Sim — contém glúten</option>
                  <option value="nao">Não — não contém glúten</option>
                </select>
              </div>
              <div>
                <label htmlFor="insumo-lactose" className={labelCls}>
                  Lactose (mg/100 g)
                </label>
                <input
                  id="insumo-lactose"
                  type="text"
                  inputMode="decimal"
                  value={form.lactoseTexto}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, lactoseTexto: e.target.value }))
                  }
                  placeholder="Não informado"
                  className={inputCls}
                />
                <p className="text-xs text-[#8C7B6E] mt-1">
                  Acima de 100 mg/100 g o rótulo declara “CONTÉM LACTOSE”
                  (RDC 727/2022, art. 18).
                </p>
              </div>
            </div>
          </fieldset>

          <div>
            <label htmlFor="insumo-obs" className={labelCls}>
              Observações
            </label>
            <textarea
              id="insumo-obs"
              value={form.obs}
              onChange={(e) => setForm((prev) => ({ ...prev, obs: e.target.value }))}
              rows={2}
              placeholder="Ex.: Preço de outubro/2026, fornecedor alternativo..."
              className={`${inputCls} leading-relaxed`}
            />
          </div>

          </div>

          <div className="px-6 py-4 border-t border-[#E8D5CC] flex items-center justify-end gap-3 shrink-0">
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
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar insumo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
