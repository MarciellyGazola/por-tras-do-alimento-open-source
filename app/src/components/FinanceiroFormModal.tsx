import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  FINANCEIRO_TIPOS,
  type Estab,
  type Financeiro,
  type FinanceiroInput,
  type FinanceiroTipo,
} from '../types/domain';
import {
  formatarValorBRL,
  parseValorDecimal,
  subtituloReciboForm,
  validarFinanceiroInput,
} from '../services/financeiroLogic';
import { formatDateBR, maskDateBR, parseDateBRToISO } from '../utils/date';

interface FinanceiroFormModalProps {
  open: boolean;
  editing: Financeiro | null;
  estabs: Estab[];
  /** Achado 3: cliente em foco/filtro da página que abriu o modal — vira
   *  o cliente inicial do novo lançamento (em vez de estabs[0], o
   *  primeiro em ordem alfabética). Na edição, o cliente do lançamento
   *  vence e este valor é ignorado. */
  defaultEstabId?: string | null;
  /** Cliente fixo (aberto a partir do detalhe do cliente): o campo nem
   *  aparece — o nome vem fixo (auditoria de UX, A5). */
  clienteFixo?: boolean;
  onSave: (input: FinanceiroInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

interface FormState {
  estabId: string;
  tipo: FinanceiroTipo;
  descricao: string;
  valorTexto: string;
  vencimento: string;
  formaPagamento: string;
  cpfCnpjPagador: string;
}

function buildInitialState(
  editing: Financeiro | null,
  estabs: Estab[],
  defaultEstabId?: string | null
): FormState {
  if (!editing) {
    return {
      estabId:
        defaultEstabId && estabs.some((e) => e.id === defaultEstabId)
          ? defaultEstabId
          : '',
      tipo: 'receber',
      descricao: '',
      valorTexto: '',
      vencimento: '',
      formaPagamento: '',
      cpfCnpjPagador: '',
    };
  }
  return {
    estabId: editing.estabId,
    tipo: editing.tipo,
    descricao: editing.descricao,
    valorTexto: editing.valor.toFixed(2).replace('.', ','),
    vencimento: editing.vencimento ?? '',
    formaPagamento: editing.formaPagamento ?? '',
    cpfCnpjPagador: editing.cpfCnpjPagador ?? '',
  };
}

export function FinanceiroFormModal({
  open,
  editing,
  estabs,
  defaultEstabId,
  clienteFixo = false,
  onSave,
  onClose,
}: FinanceiroFormModalProps) {
  const [form, setForm] = useState<FormState>(() =>
    buildInitialState(editing, estabs, defaultEstabId)
  );
  // Auditoria de UX (B3): vencimento com máscara DD/MM/AAAA (opcional).
  const [vencimentoText, setVencimentoText] = useState(() =>
    editing?.vencimento ? formatDateBR(editing.vencimento) : ''
  );

  const handleVencimentoChange = (valorBR: string) => {
    const mascarado = maskDateBR(valorBR);
    setVencimentoText(mascarado);
    const parsed = parseDateBRToISO(mascarado);
    setForm((prev) => ({ ...prev, vencimento: parsed.iso ?? '' }));
  };
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir ou trocar o lançamento editado — nunca
  // sobrescreve o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing, estabs, defaultEstabId));
    setVencimentoText(editing?.vencimento ? formatDateBR(editing.vencimento) : '');
    setErrors([]);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingId, defaultEstabId]);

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

  const valorParsed = parseValorDecimal(form.valorTexto);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: string[] = [];

    if (!form.estabId) {
      nextErrors.push('Selecione o cliente.');
    }
    if (form.valorTexto.trim() === '' || valorParsed === null) {
      nextErrors.push('Informe um valor válido (aceita ponto ou vírgula, ex.: 350,50).');
    }

    const valor = valorParsed ?? -1;
    const vencimentoParsed = parseDateBRToISO(vencimentoText);
    if (vencimentoText.trim() !== '' && !vencimentoParsed.iso) {
      nextErrors.push('Vencimento inválido — use o formato DD/MM/AAAA.');
    }
    const vencimentoISO = vencimentoParsed.iso;
    nextErrors.push(
      ...validarFinanceiroInput({
        descricao: form.descricao,
        valor,
        vencimento: vencimentoISO,
      })
    );

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave(
        {
          estabId: form.estabId,
          tipo: form.tipo,
          descricao: form.descricao.trim(),
          valor,
          vencimento: vencimentoISO,
          formaPagamento: form.formaPagamento.trim() || null,
          cpfCnpjPagador: form.cpfCnpjPagador.trim() || null,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar lançamento.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="financeiro-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="financeiro-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar lançamento' : 'Novo lançamento'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              {subtituloReciboForm(form.tipo, Boolean(editing))}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de lançamento"
            className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {errors.length > 0 && (
            <div role="alert" className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] space-y-1">
              {errors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {clienteFixo ? (
              <div className="sm:col-span-2">
                <span className="block text-sm font-medium text-[#1B3A2E] mb-1">
                  Cliente
                </span>
                <p className="px-3 py-2 text-sm rounded-md bg-[#EFE4D6] border border-[#E8D5CC] text-[#1A1A18] font-medium">
                  {estabs.find((e) => e.id === form.estabId)?.nome ?? 'Cliente'}
                </p>
              </div>
            ) : (
              <div className="sm:col-span-2">
                <label
                  htmlFor="fin-estab"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Cliente <span className="text-[#8F2D2D]">*</span>
                </label>
                <select
                  id="fin-estab"
                  value={form.estabId}
                  onChange={(e) => setForm((prev) => ({ ...prev, estabId: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                >
                  {estabs.length === 0 ? (
                    <option value="">Nenhum cliente cadastrado</option>
                  ) : (
                    <option value="">Selecione o cliente</option>
                  )}
                  {estabs.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="fin-tipo"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Tipo <span className="text-[#8F2D2D]">*</span>
              </label>
              <select
                id="fin-tipo"
                value={form.tipo}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, tipo: e.target.value as FinanceiroTipo }))
                }
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                {FINANCEIRO_TIPOS.map((t) => (
                  <option key={t} value={t}>
                    {t === 'receber' ? 'A receber' : 'A pagar'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="fin-vencimento"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Vencimento
              </label>
              <input
                id="fin-vencimento"
                type="text"
                inputMode="numeric"
                value={vencimentoText}
                onChange={(e) => handleVencimentoChange(e.target.value)}
                placeholder="DD/MM/AAAA"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="fin-descricao"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Descrição <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="fin-descricao"
                type="text"
                required
                value={form.descricao}
                onChange={(e) => setForm((prev) => ({ ...prev, descricao: e.target.value }))}
                placeholder="Ex.: Mensalidade de RT — janeiro/2027"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="fin-valor"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Valor (R$) <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="fin-valor"
                type="text"
                inputMode="decimal"
                value={form.valorTexto}
                onChange={(e) => setForm((prev) => ({ ...prev, valorTexto: e.target.value }))}
                placeholder="350,50"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 tabular-nums"
              />
              {valorParsed !== null && (
                <p className="mt-1 text-xs text-[#4A7A60] tabular-nums">
                  {formatarValorBRL(valorParsed)}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="fin-forma-pagamento"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Forma de pagamento
              </label>
              <input
                id="fin-forma-pagamento"
                type="text"
                value={form.formaPagamento}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, formaPagamento: e.target.value }))
                }
                placeholder="Ex.: Pix, boleto, transferência"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="fin-cpf-cnpj"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                CPF/CNPJ do pagador
              </label>
              <input
                id="fin-cpf-cnpj"
                type="text"
                value={form.cpfCnpjPagador}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, cpfCnpjPagador: e.target.value }))
                }
                placeholder="CPF ou CNPJ de quem paga"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 tabular-nums"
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
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar lançamento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
