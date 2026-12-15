import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Estab, Tempo, TempoInput } from '../types/domain';
import {
  calcularValorTempoDePremissas,
  formatarValorBRL,
  parseValorDecimal,
} from '../services/financeiroLogic';
import { formatDateBR, maskDateBR, parseDateBRToISO } from '../utils/date';

interface TempoFormModalProps {
  open: boolean;
  editing: Tempo | null;
  estabs: Estab[];
  /** Achado 3: cliente em foco/filtro da página que abriu o modal — vira
   *  o cliente inicial do novo registro (em vez de estabs[0]). Na
   *  edição, o cliente do registro vence e este valor é ignorado. */
  defaultEstabId?: string | null;
  /** Premissas de serviços (`precos`, id 'premissas'): o valor do
   *  registro é calculado a partir delas — horas × hora técnica +
   *  km × valor do km (decisão da Marci em 10/12/2026, §52). Sem
   *  premissas carregadas o valor não pode ser calculado e o
   *  formulário não salva. */
  premissas: { hora: number | null; km: number | null } | null;
  onSave: (input: TempoInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

interface FormState {
  estabId: string;
  data: string;
  atividade: string;
  horasTexto: string;
  kmTexto: string;
}

function formatDecimalBR(valor: number): string {
  return valor.toFixed(2).replace('.', ',');
}

function buildInitialState(
  editing: Tempo | null,
  estabs: Estab[],
  defaultEstabId?: string | null
): FormState {
  if (!editing) {
    return {
      estabId:
        defaultEstabId && estabs.some((e) => e.id === defaultEstabId)
          ? defaultEstabId
          : estabs.length > 0
            ? estabs[0].id
            : '',
      data: '',
      atividade: '',
      horasTexto: '',
      kmTexto: '',
    };
  }
  return {
    estabId: editing.estabId,
    data: editing.data,
    atividade: editing.atividade,
    horasTexto: formatDecimalBR(editing.horas),
    kmTexto: formatDecimalBR(editing.km),
  };
}

export function TempoFormModal({
  open,
  editing,
  estabs,
  defaultEstabId,
  premissas,
  onSave,
  onClose,
}: TempoFormModalProps) {
  const [form, setForm] = useState<FormState>(() =>
    buildInitialState(editing, estabs, defaultEstabId)
  );
  // Auditoria de UX (B3): data com máscara DD/MM/AAAA (mesmo padrão da visita).
  const [dataText, setDataText] = useState(() =>
    editing?.data ? formatDateBR(editing.data) : ''
  );

  const handleDataChange = (valorBR: string) => {
    const mascarado = maskDateBR(valorBR);
    setDataText(mascarado);
    const parsed = parseDateBRToISO(mascarado);
    setForm((prev) => ({ ...prev, data: parsed.iso ?? '' }));
  };
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir ou trocar o registro editado — nunca
  // sobrescreve o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing, estabs, defaultEstabId));
    setDataText(editing?.data ? formatDateBR(editing.data) : '');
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

  const horasParsed = parseValorDecimal(form.horasTexto);
  const kmParsed = parseValorDecimal(form.kmTexto);
  // Valor calculado automaticamente das premissas (§52): horas × hora
  // técnica + km × valor do km. Só existe quando horas e km são
  // números válidos; sem premissas carregadas não há valor a exibir.
  const valorCalculado =
    horasParsed !== null && kmParsed !== null
      ? calcularValorTempoDePremissas(horasParsed, kmParsed, premissas)
      : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: string[] = [];
    if (!form.estabId) {
      nextErrors.push('Selecione o cliente.');
    }
    if (!form.atividade.trim()) {
      nextErrors.push('Informe a atividade.');
    }
    if (!form.data.trim()) {
      nextErrors.push(
        dataText.trim() !== ''
          ? 'Data inválida — use o formato DD/MM/AAAA.'
          : 'Informe a data do registro.'
      );
    }
    if (form.horasTexto.trim() === '' || horasParsed === null) {
      nextErrors.push('Informe as horas (aceita ponto ou vírgula, ex.: 2,5).');
    }
    if (form.kmTexto.trim() === '' || kmParsed === null) {
      nextErrors.push('Informe os quilômetros (aceita ponto ou vírgula, ex.: 120,5).');
    }
    if (!premissas) {
      nextErrors.push(
        'Não foi possível calcular o valor: as premissas não foram carregadas.'
      );
    }
    if (valorCalculado === null) {
      nextErrors.push('Informe horas e quilômetros válidos para calcular o valor.');
    }

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave(
        {
          estabId: form.estabId,
          data: form.data,
          atividade: form.atividade.trim(),
          horas: horasParsed ?? 0,
          km: kmParsed ?? 0,
          // O valor salvo é o calculado das premissas — não há campo
          // manual: registros antigos mantêm o valor que tinham até
          // serem editados e salvos novamente.
          valor: valorCalculado ?? 0,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar registro.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tempo-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="tempo-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar registro de tempo' : 'Novo registro de tempo'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              O valor é calculado automaticamente a partir das premissas —
              horas × hora técnica + km × valor do km.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de tempo"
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
            <div className="sm:col-span-2">
              <label
                htmlFor="tempo-estab"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Cliente <span className="text-[#8F2D2D]">*</span>
              </label>
              <select
                id="tempo-estab"
                value={form.estabId}
                onChange={(e) => setForm((prev) => ({ ...prev, estabId: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                {estabs.length === 0 && <option value="">Nenhum cliente cadastrado</option>}
                {estabs.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tempo-data"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Data <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="tempo-data"
                type="text"
                inputMode="numeric"
                required
                value={dataText}
                onChange={(e) => handleDataChange(e.target.value)}
                placeholder="DD/MM/AAAA"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="tempo-horas"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Horas <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="tempo-horas"
                type="text"
                inputMode="decimal"
                value={form.horasTexto}
                onChange={(e) => setForm((prev) => ({ ...prev, horasTexto: e.target.value }))}
                placeholder="2,5"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="tempo-atividade"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Atividade <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="tempo-atividade"
                type="text"
                required
                value={form.atividade}
                onChange={(e) => setForm((prev) => ({ ...prev, atividade: e.target.value }))}
                placeholder="Ex.: Visita técnica de acompanhamento"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="tempo-km"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Quilômetros <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="tempo-km"
                type="text"
                inputMode="decimal"
                value={form.kmTexto}
                onChange={(e) => setForm((prev) => ({ ...prev, kmTexto: e.target.value }))}
                placeholder="120,5"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 tabular-nums"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-[#1B3A2E] mb-1">
                Valor calculado (R$)
              </span>
              <div className="w-full px-3 py-2 text-sm rounded-md bg-[#EFE4D6] border border-[#CDA08C] text-[#1A1A18]">
                {valorCalculado !== null && premissas ? (
                  <>
                    <p className="text-base font-semibold tabular-nums">
                      {formatarValorBRL(valorCalculado)}
                    </p>
                    <p className="mt-0.5 text-xs text-[#6E5E52] tabular-nums">
                      {formatDecimalBR(horasParsed ?? 0)} h ×{' '}
                      {formatarValorBRL(premissas.hora ?? 0)} +{' '}
                      {formatDecimalBR(kmParsed ?? 0)} km ×{' '}
                      {formatarValorBRL(premissas.km ?? 0)}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-[#8C7B6E]">
                    Informe as horas e os quilômetros para calcular o valor.
                  </p>
                )}
              </div>
              {!premissas && (
                <p className="mt-1 text-xs text-[#8F2D2D]">
                  Premissas não carregadas — não foi possível calcular o valor.
                </p>
              )}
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
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar registro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
