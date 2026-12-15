import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { PortfolioItem } from '../types/domain';

export interface PortfolioFormInput {
  titulo: string;
  descricao: string | null;
  area: string | null;
  visivel: boolean;
}

interface PortfolioFormModalProps {
  open: boolean;
  editing: PortfolioItem | null;
  onSave: (input: PortfolioFormInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

function buildInitialState(editing: PortfolioItem | null): PortfolioFormInput {
  if (!editing) {
    return { titulo: '', descricao: null, area: null, visivel: true };
  }
  return {
    titulo: editing.titulo,
    descricao: editing.descricao,
    area: editing.area,
    visivel: editing.visivel,
  };
}

/**
 * Portfólio — criar/editar item da lista de serviços.
 * CONTRATO §3 regra 5: sem nomes de clientes e sem preços — o item só
 * tem título, descrição e área. A ordem é gerenciada na tela (subir /
 * descer), não neste formulário.
 */
export function PortfolioFormModal({
  open,
  editing,
  onSave,
  onClose,
}: PortfolioFormModalProps) {
  const [form, setForm] = useState<PortfolioFormInput>(() => buildInitialState(editing));
  const [descricao, setDescricao] = useState(editing?.descricao ?? '');
  const [area, setArea] = useState(editing?.area ?? '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir ou trocar o item editado — nunca sobrescreve
  // o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing));
    setDescricao(editing?.descricao ?? '');
    setArea(editing?.area ?? '');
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
    if (!form.titulo.trim()) {
      nextErrors.push('Informe o título do item do portfólio.');
    }

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave(
        {
          titulo: form.titulo.trim(),
          descricao: descricao.trim() || null,
          area: area.trim() || null,
          visivel: form.visivel,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar item do portfólio.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="portfolio-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar item do portfólio' : 'Novo item do portfólio'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Só título, descrição e área — sem nome de cliente e sem preço.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário do portfólio"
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
              htmlFor="portfolio-titulo"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Título <span className="text-[#8F2D2D]">*</span>
            </label>
            <input
              id="portfolio-titulo"
              type="text"
              required
              value={form.titulo}
              onChange={(e) => setForm((prev) => ({ ...prev, titulo: e.target.value }))}
              placeholder="Ex.: Diagnóstico sanitário"
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
            />
          </div>

          <div>
            <label
              htmlFor="portfolio-descricao"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Descrição
            </label>
            <textarea
              id="portfolio-descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={3}
              placeholder="O que o serviço entrega — sem citar cliente nem valor."
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="portfolio-area"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Área
              </label>
              <input
                id="portfolio-area"
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Ex.: Diagnóstico, Treinamento, Rotulagem"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            {editing && (
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-sm text-[#1A1A18] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.visivel}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, visivel: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#1B3A2E]"
                  />
                  Visível na lista de serviços
                </label>
              </div>
            )}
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
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Adicionar à lista de serviços'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
