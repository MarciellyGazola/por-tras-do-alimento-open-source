import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { MonitorNorma, MonitorStatus } from '../types/domain';
import { podeMarcarVigente } from '../services/legislacaoLogic';

export interface StatusNormaInput {
  status: MonitorStatus;
  link: string;
}

interface StatusNormaModalProps {
  open: boolean;
  norma: MonitorNorma | null;
  onSave: (norma: MonitorNorma, input: StatusNormaInput) => Promise<void>;
  onClose: () => void;
}

const STATUS_LABEL: Record<MonitorStatus, string> = {
  'a conferir': 'A conferir',
  vigente: 'Vigente',
  revogada: 'Revogada',
};

/**
 * Legislação — decisão da RT sobre o status de uma norma.
 * CONTRATO §3 regra 9 (detectar × aplicar): mudar o status de uma norma
 * (vigente/revogada) precisa da aprovação dela — nunca é automático.
 * Toda decisão exige o link da fonte oficial; sem URL da fonte a norma
 * não pode virar vigente (`podeMarcarVigente`) — o link informado aqui
 * passa a ser a fonte oficial da norma.
 */
export function StatusNormaModal({ open, norma, onSave, onClose }: StatusNormaModalProps) {
  const [status, setStatus] = useState<MonitorStatus>('vigente');
  const [link, setLink] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir ou trocar a norma — nunca sobrescreve o
  // que a RT está digitando.
  const normaId = norma?.id ?? '';
  useEffect(() => {
    if (!open) return;
    setStatus('vigente');
    setLink(norma?.urlFonte ?? '');
    setErrors([]);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, normaId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, saving]);

  if (!open || !norma) return null;

  const podeVigenteHoje = podeMarcarVigente(norma);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: string[] = [];
    const linkTrimmed = link.trim();
    if (!linkTrimmed) {
      nextErrors.push(
        'Informe o link da fonte oficial — nenhuma mudança de status entra sem ele.'
      );
    } else if (!/^https?:\/\/.+/.test(linkTrimmed)) {
      nextErrors.push('O link precisa começar com http:// ou https://.');
    }
    if (status === 'vigente' && !podeVigenteHoje && !linkTrimmed) {
      nextErrors.push(
        'Esta norma ainda não tem URL da fonte oficial — informe o link abaixo para marcá-la como vigente.'
      );
    }

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave(norma, { status, link: linkTrimmed });
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao decidir o status.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-norma-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="status-norma-title" className="text-xl font-semibold text-[#1B3A2E]">
              Decidir status da norma
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Decisão da RT — a verificação só detecta, nunca aplica sozinha.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar decisão de status"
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

          <div className="p-3 rounded-md bg-[#FAF7F1] border border-[#E8D5CC] text-sm">
            <p>
              <span className="text-[#8C7B6E]">Norma: </span>
              <strong className="text-[#1B3A2E]">{norma.norma}</strong>
            </p>
            <p className="mt-1">
              <span className="text-[#8C7B6E]">Status atual: </span>
              <strong className="text-[#1B3A2E]">{STATUS_LABEL[norma.status]}</strong>
            </p>
            {!podeVigenteHoje && (
              <p className="mt-2 text-xs leading-relaxed text-[#7D4D39]">
                Esta norma ainda não tem URL da fonte oficial — informe o link
                abaixo; ele passa a ser a fonte oficial da norma e permite
                marcá-la como vigente.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="status-norma-novo"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Novo status <span className="text-[#8F2D2D]">*</span>
            </label>
            <select
              id="status-norma-novo"
              value={status}
              onChange={(e) => setStatus(e.target.value as MonitorStatus)}
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
            >
              <option value="vigente">Vigente</option>
              <option value="revogada">Revogada</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="status-norma-link"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Link da fonte oficial <span className="text-[#8F2D2D]">*</span>
            </label>
            <input
              id="status-norma-link"
              type="url"
              required
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Ex.: https://www.in.gov.br/... (DOU, ANVISA, MAPA, prefeitura)"
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
            />
            <p className="text-xs text-[#8C7B6E] mt-1">
              Obrigatório — nenhuma mudança jurídica entra sem o link da fonte
              oficial. O link informado passa a ser a fonte oficial da norma.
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
              {saving ? 'Salvando...' : 'Decidir status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
