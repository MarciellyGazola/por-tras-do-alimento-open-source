import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  CASO_STATUSES,
  CRITICIDADES,
  CRITICIDADE_LABEL,
  TIPOS_DESVIO,
  TIPO_DESVIO_LABEL,
  type Caso,
  type CasoInput,
  type CasoStatus,
  type Criticidade,
  type MonitorNorma,
  type TipoDesvio,
} from '../types/domain';
import { formatarNomeNorma } from '../services/legislacaoLogic';

interface CasoFormModalProps {
  open: boolean;
  editing: Caso | null;
  /** Pré-preenchimento (ex.: "Registrar como caso técnico" a partir de uma RNC). */
  initial?: Partial<CasoInput> | null;
  /** Normas monitoradas — alimenta o select de norma vinculada. */
  normas?: MonitorNorma[];
  onSave: (input: CasoInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

const STATUS_LABEL: Record<CasoStatus, string> = {
  aberto: 'Aberto',
  em_andamento: 'Em andamento',
  resolvido: 'Resolvido',
};

interface FormState {
  problema: string;
  setor: string;
  solucao: string;
  status: CasoStatus;
  tipoDesvio: TipoDesvio | '';
  criticidade: Criticidade;
  produto: string;
  pacNumero: string;
  pacTitulo: string;
  normaSlug: string;
  causaRaiz: string;
  porquesText: string;
}

function buildInitialState(
  editing: Caso | null,
  initial?: Partial<CasoInput> | null
): FormState {
  if (!editing) {
    return {
      problema: initial?.problema ?? '',
      setor: initial?.setor ?? '',
      solucao: initial?.solucao ?? '',
      status: initial?.status ?? 'aberto',
      tipoDesvio: initial?.tipoDesvio ?? '',
      criticidade: initial?.criticidade ?? 'media',
      produto: initial?.produto ?? '',
      pacNumero: initial?.pacNumero ?? '',
      pacTitulo: initial?.pacTitulo ?? '',
      normaSlug: initial?.normaSlug ?? '',
      causaRaiz: initial?.causaRaiz ?? '',
      porquesText: (initial?.porques ?? []).join('\n'),
    };
  }
  return {
    problema: editing.problema,
    setor: editing.setor ?? '',
    solucao: editing.solucao ?? '',
    status: editing.status,
    tipoDesvio: editing.tipoDesvio ?? '',
    criticidade: editing.criticidade ?? 'media',
    produto: editing.produto ?? '',
    pacNumero: editing.pacNumero ?? '',
    pacTitulo: editing.pacTitulo ?? '',
    normaSlug: editing.normaSlug ?? '',
    causaRaiz: editing.causaRaiz ?? '',
    porquesText: (editing.porques ?? []).join('\n'),
  };
}

/**
 * Casos técnicos — base de conhecimento da RT.
 * CONTRATO §3 regra 6: casos NUNCA registram nome de cliente — não há
 * campo de cliente neste formulário nem em nenhum lugar desta tela.
 */
export function CasoFormModal({
  open,
  editing,
  initial,
  normas,
  onSave,
  onClose,
}: CasoFormModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(editing, initial));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir ou trocar o caso editado — nunca sobrescreve
  // o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing, initial));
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: string[] = [];
    if (!form.problema.trim()) {
      nextErrors.push('Descreva o problema do caso técnico.');
    }
    const porques = form.porquesText
      .split('\n')
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
    if (porques.length > 5) {
      nextErrors.push('A cadeia tem no máximo 5 porquês.');
    }

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave(
        {
          problema: form.problema.trim(),
          setor: form.setor.trim() || null,
          solucao: form.solucao.trim() || null,
          status: form.status,
          tipoDesvio: form.tipoDesvio || null,
          criticidade: form.criticidade,
          produto: form.produto.trim() || null,
          pacNumero: form.pacNumero.trim() || null,
          pacTitulo: form.pacTitulo.trim() || null,
          normaSlug: form.normaSlug || null,
          causaRaiz: form.causaRaiz.trim() || null,
          porques,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar caso técnico.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="caso-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="caso-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar caso técnico' : 'Novo caso técnico'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Casos técnicos não registram nome de cliente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de caso técnico"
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
              htmlFor="caso-problema"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Problema <span className="text-[#8F2D2D]">*</span>
            </label>
            <textarea
              id="caso-problema"
              required
              value={form.problema}
              onChange={(e) => setForm((prev) => ({ ...prev, problema: e.target.value }))}
              rows={3}
              placeholder="Ex.: Variação de temperatura na câmara de resfriados durante a expedição."
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="caso-setor"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Setor
              </label>
              <input
                id="caso-setor"
                type="text"
                value={form.setor}
                onChange={(e) => setForm((prev) => ({ ...prev, setor: e.target.value }))}
                placeholder="Ex.: Armazenamento e Câmaras Frias"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="caso-status"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Status
              </label>
              <select
                id="caso-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value as CasoStatus }))
                }
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                {CASO_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Onda §59 — classificação da RNC */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="caso-tipo-desvio"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Tipo de desvio
              </label>
              <select
                id="caso-tipo-desvio"
                value={form.tipoDesvio}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    tipoDesvio: e.target.value as TipoDesvio | '',
                  }))
                }
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                <option value="">Sem classificação</option>
                {TIPOS_DESVIO.map((t) => (
                  <option key={t} value={t}>
                    {TIPO_DESVIO_LABEL[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="caso-produto"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Produto
              </label>
              <input
                id="caso-produto"
                type="text"
                value={form.produto}
                onChange={(e) => setForm((prev) => ({ ...prev, produto: e.target.value }))}
                placeholder="Ex.: pescado resfriado"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-[#1B3A2E] mb-1">Criticidade</p>
            <div className="flex gap-2" role="group" aria-label="Criticidade do caso">
              {CRITICIDADES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, criticidade: c }))}
                  aria-pressed={form.criticidade === c}
                  className={`flex-1 px-2 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                    form.criticidade === c
                      ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                      : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
                  }`}
                >
                  {CRITICIDADE_LABEL[c]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="caso-pac-numero"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                PAC (número)
              </label>
              <input
                id="caso-pac-numero"
                type="text"
                value={form.pacNumero}
                onChange={(e) => setForm((prev) => ({ ...prev, pacNumero: e.target.value }))}
                placeholder="Ex.: PAC 13"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>
            <div>
              <label
                htmlFor="caso-pac-titulo"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                PAC (título)
              </label>
              <input
                id="caso-pac-titulo"
                type="text"
                value={form.pacTitulo}
                onChange={(e) => setForm((prev) => ({ ...prev, pacTitulo: e.target.value }))}
                placeholder="Ex.: Controle de temperatura"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="caso-norma"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Norma vinculada
            </label>
            <select
              id="caso-norma"
              value={form.normaSlug}
              onChange={(e) => setForm((prev) => ({ ...prev, normaSlug: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
            >
              <option value="">Sem norma vinculada</option>
              {(normas ?? []).map((n) => (
                <option key={n.norma} value={n.norma}>
                  {formatarNomeNorma(n.norma)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="caso-causa-raiz"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Causa raiz (1 linha)
            </label>
            <input
              id="caso-causa-raiz"
              type="text"
              value={form.causaRaiz}
              onChange={(e) => setForm((prev) => ({ ...prev, causaRaiz: e.target.value }))}
              placeholder="Ex.: sensor descalibrado"
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
            />
          </div>

          <div>
            <label
              htmlFor="caso-porques"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Cadeia de porquês (1 por linha, até 5)
            </label>
            <textarea
              id="caso-porques"
              value={form.porquesText}
              onChange={(e) => setForm((prev) => ({ ...prev, porquesText: e.target.value }))}
              rows={3}
              placeholder="Ex.: por que a câmara variou? porque o sensor falhou"
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 leading-relaxed"
            />
          </div>

          <div>
            <label
              htmlFor="caso-solucao"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Solução
            </label>
            <textarea
              id="caso-solucao"
              value={form.solucao}
              onChange={(e) => setForm((prev) => ({ ...prev, solucao: e.target.value }))}
              rows={4}
              placeholder="Como o problema foi (ou deve ser) resolvido."
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 leading-relaxed"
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
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Registrar caso'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
