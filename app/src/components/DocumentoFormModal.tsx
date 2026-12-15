import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  DOC_STATUSES,
  type Doc,
  type DocInput,
  type DocStatus,
  type Estab,
} from '../types/domain';

interface DocumentoFormModalProps {
  open: boolean;
  editing: Doc | null;
  estabs: Estab[];
  /** Achado 3: cliente em foco/filtro da página que abriu o modal — vira
   *  o cliente inicial do novo documento (em vez de estabs[0]). Na
   *  edição, o cliente do documento vence e este valor é ignorado. */
  defaultEstabId?: string | null;
  onSave: (input: DocInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

interface FormState {
  estabId: string;
  titulo: string;
  corpo: string;
  status: DocStatus;
}

function buildInitialState(
  editing: Doc | null,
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
      titulo: '',
      corpo: '',
      status: 'rascunho',
    };
  }
  return {
    estabId: editing.estabId,
    titulo: editing.titulo,
    corpo: editing.corpo ?? '',
    status: editing.status,
  };
}

/**
 * Novo documento avulso (sem modelo) ou edição de um documento existente.
 * O corpo é o texto CRU com os placeholders ({{nome}} etc.) — a
 * substituição só acontece na geração do .docx / pré-visualização.
 * Salvar com o corpo alterado cria uma nova versão no histórico.
 */
export function DocumentoFormModal({
  open,
  editing,
  estabs,
  defaultEstabId,
  onSave,
  onClose,
}: DocumentoFormModalProps) {
  const estabsAtivos = estabs.filter((e) => !e.arquivado);

  // O select de cliente só lista ativos: o candidato inicial do novo
  // documento também só pode ser um ativo (o defaultEstabId arquivado
  // cairia fora do select e sumiria da tela).
  const [form, setForm] = useState<FormState>(() =>
    buildInitialState(editing, estabsAtivos, defaultEstabId)
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir ou trocar o documento editado — nunca
  // sobrescreve o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing, estabsAtivos, defaultEstabId));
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

  const corpoMudou = editing ? form.corpo !== (editing.corpo ?? '') : false;
  const clienteEditando =
    editing?.estabId != null
      ? estabs.find((e) => e.id === editing.estabId) ?? null
      : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: string[] = [];
    if (!editing && !form.estabId) {
      nextErrors.push('Selecione o cliente.');
    }
    if (!form.titulo.trim()) {
      nextErrors.push('Informe o título do documento.');
    }

    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave(
        {
          estabId: editing ? editing.estabId : form.estabId,
          modeloId: editing ? editing.modeloId : null,
          titulo: form.titulo.trim(),
          corpo: form.corpo,
          status: form.status,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar documento.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="documento-form-title"
    >
      <div className="w-full max-w-3xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="documento-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar documento' : 'Novo documento avulso'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              {editing
                ? corpoMudou
                  ? `Salvar cria a versão ${editing.versao + 1} no histórico.`
                  : 'Salvar sem alterar o corpo mantém a versão atual.'
                : 'Documento sem modelo — título e corpo livres.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de documento"
            className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors shrink-0"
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

          {editing ? (
            <div>
              <p className="block text-sm font-medium text-[#1B3A2E] mb-1">Cliente</p>
              <p className="px-3 py-2 text-sm rounded-md bg-[#EFE4D6] border border-[#E8D5CC] text-[#1A1A18]">
                {clienteEditando?.nome ?? 'Cliente não localizado'}
              </p>
            </div>
          ) : (
            <div>
              <label
                htmlFor="doc-estab"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Cliente <span className="text-[#8F2D2D]">*</span>
              </label>
              <select
                id="doc-estab"
                value={form.estabId}
                onChange={(e) => setForm((prev) => ({ ...prev, estabId: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                {estabsAtivos.length === 0 && (
                  <option value="">Nenhum cliente ativo cadastrado</option>
                )}
                {estabsAtivos.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="doc-titulo"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Título <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="doc-titulo"
                type="text"
                required
                value={form.titulo}
                onChange={(e) => setForm((prev) => ({ ...prev, titulo: e.target.value }))}
                placeholder="Ex.: Manual de Boas Práticas de Fabricação"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="doc-status"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Status
              </label>
              <select
                id="doc-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value as DocStatus }))
                }
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                {DOC_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s === 'rascunho' ? 'Rascunho' : 'Final'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="doc-corpo"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Corpo (texto do documento)
            </label>
            <textarea
              id="doc-corpo"
              value={form.corpo}
              onChange={(e) => setForm((prev) => ({ ...prev, corpo: e.target.value }))}
              rows={14}
              placeholder={'Ex.: Estabelecimento: {{nome}} · Data: {{data}}\n\n1. OBJETIVO\n...'}
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 font-serif-editorial leading-relaxed"
            />
            <p className="mt-1 text-xs text-[#8C7B6E]">
              Os campos entre chaves {'{{nome}}'}, {'{{razao}}'}, {'{{cnpj}}'},{' '}
              {'{{segmento}}'}, {'{{cidade}}'}, {'{{endereco}}'}, {'{{responsavel}}'},{' '}
              {'{{contato}}'} e {'{{data}}'} são preenchidos com os dados do cliente
              na hora de gerar o .docx ou pré-visualizar.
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
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Criar documento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
