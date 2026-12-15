import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { MonitorNorma, VerificacaoResultado } from '../types/domain';
import { exigeLinkParaResultado, rotuloResultado } from '../services/legislacaoLogic';

export interface VerificacaoFormInput {
  norma: string;
  resultado: VerificacaoResultado;
  detalhe: string | null;
  link: string | null;
}

interface VerificacaoFormModalProps {
  open: boolean;
  normas: MonitorNorma[];
  defaultNorma?: MonitorNorma | null;
  onSave: (input: VerificacaoFormInput) => Promise<void>;
  onClose: () => void;
}

const RESULTADOS: VerificacaoResultado[] = ['sem_mudanca', 'mudanca', 'falha'];

function buildInitialState(defaultNorma?: MonitorNorma | null): VerificacaoFormInput {
  return {
    norma: defaultNorma?.norma ?? '',
    resultado: 'sem_mudanca',
    detalhe: null,
    link: null,
  };
}

/**
 * Legislação — registro de verificação de uma norma.
 * CONTRATO §3 regra 9 (detectar × aplicar): a verificação só detecta e
 * registra. Se o resultado for mudança, a norma NÃO muda de status
 * sozinha — a decisão é da RT, em ação separada (StatusNormaModal).
 * Link da fonte oficial é obrigatório quando o resultado é mudança ou
 * falha (`exigeLinkParaResultado`).
 */
export function VerificacaoFormModal({
  open,
  normas,
  defaultNorma,
  onSave,
  onClose,
}: VerificacaoFormModalProps) {
  const [form, setForm] = useState<VerificacaoFormInput>(() =>
    buildInitialState(defaultNorma)
  );
  const [detalhe, setDetalhe] = useState('');
  const [link, setLink] = useState('');
  // Onda de aprimoramento geral (F13): o link é pré-preenchido com a fonte
  // oficial já cadastrada na norma; o ref marca se a RT digitou um link
  // próprio — nesse caso trocar de norma não sobrescreve o que ela digitou.
  const linkEditadoRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir ou trocar a norma padrão — nunca sobrescreve
  // o que a RT está digitando.
  const defaultNormaSlug = defaultNorma?.norma ?? '';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(defaultNorma));
    setDetalhe('');
    setLink(defaultNorma?.urlFonte ?? '');
    linkEditadoRef.current = false;
    setErrors([]);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultNormaSlug]);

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

  const linkObrigatorio = exigeLinkParaResultado(form.resultado);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: string[] = [];
    if (!form.norma.trim()) {
      nextErrors.push('Selecione a norma verificada.');
    }
    const linkTrimmed = link.trim();
    if (linkObrigatorio && !linkTrimmed) {
      nextErrors.push(
        'O link da fonte oficial é obrigatório quando o resultado é mudança ou falha — sem link, a mudança não entra.'
      );
    } else if (linkTrimmed && !/^https?:\/\/.+/.test(linkTrimmed)) {
      nextErrors.push('O link precisa começar com http:// ou https://.');
    }

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave({
        norma: form.norma,
        resultado: form.resultado,
        detalhe: detalhe.trim() || null,
        link: linkTrimmed || null,
      });
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao registrar verificação.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verificacao-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="verificacao-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              Registrar verificação
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              A verificação detecta — a decisão sobre o status da norma é
              sempre da RT, em ação separada.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de verificação"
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
              <label
                htmlFor="verificacao-norma"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Norma <span className="text-[#8F2D2D]">*</span>
              </label>
              <select
                id="verificacao-norma"
                required
                value={form.norma}
                onChange={(e) => {
                  const slug = e.target.value;
                  setForm((prev) => ({ ...prev, norma: slug }));
                  if (!linkEditadoRef.current) {
                    setLink(normas.find((n) => n.norma === slug)?.urlFonte ?? '');
                  }
                }}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                <option value="">Selecione a norma</option>
                {normas.map((n) => (
                  <option key={n.id} value={n.norma}>
                    {n.norma}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="verificacao-resultado"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Resultado <span className="text-[#8F2D2D]">*</span>
              </label>
              <select
                id="verificacao-resultado"
                value={form.resultado}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    resultado: e.target.value as VerificacaoResultado,
                  }))
                }
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                {RESULTADOS.map((r) => (
                  <option key={r} value={r}>
                    {rotuloResultado(r)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.resultado === 'mudanca' && (
            <div
              role="note"
              className="p-3 rounded-md bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39]"
            >
              Mudança detectada — a norma <strong>não muda de status sozinha</strong>.
              Depois de registrar, a RT decide o novo status (vigente ou
              revogada) com o link da fonte oficial.
            </div>
          )}

          <div>
            <label
              htmlFor="verificacao-detalhe"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Detalhe
            </label>
            <textarea
              id="verificacao-detalhe"
              value={detalhe}
              onChange={(e) => setDetalhe(e.target.value)}
              rows={3}
              placeholder="O que foi conferido na fonte oficial, o que mudou (se mudou) ou por que a consulta falhou."
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 leading-relaxed"
            />
          </div>

          <div>
            <label
              htmlFor="verificacao-link"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Link da fonte oficial{' '}
              {linkObrigatorio && <span className="text-[#8F2D2D]">*</span>}
            </label>
            <input
              id="verificacao-link"
              type="url"
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                linkEditadoRef.current = true;
              }}
              placeholder="Ex.: https://www.in.gov.br/... (DOU, ANVISA, MAPA, prefeitura)"
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
            />
            <p className="text-xs text-[#8C7B6E] mt-1">
              {linkObrigatorio
                ? 'Obrigatório quando o resultado é mudança ou falha — sem link, a mudança não entra.'
                : 'Opcional quando não houve mudança; recomendado sempre que houver fonte consultada.'}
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
              {saving ? 'Salvando...' : 'Registrar verificação'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
