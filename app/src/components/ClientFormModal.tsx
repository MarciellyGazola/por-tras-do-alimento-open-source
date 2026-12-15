import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  ESTAB_SITUACOES,
  type Estab,
  type EstabInput,
  type EstabSituacao,
} from '../types/domain';
import { findDuplicateCnpj, formatCnpj, validateCnpj } from '../utils/cnpj';
import { ConfirmDialog } from './ConfirmDialog';

interface ClientFormModalProps {
  open: boolean;
  editingClient: Estab | null;
  existingClients: Estab[];
  onSave: (input: EstabInput) => Promise<void>;
  onClose: () => void;
}

interface FormState {
  nome: string;
  razao: string;
  cnpj: string;
  segmento: string;
  cidade: string;
  endereco: string;
  responsavel: string;
  contato: string;
  situacao: EstabSituacao;
  obs: string;
  // §76 (A7) cadastro estruturado
  alvaraNumero: string;
  alvaraValidade: string;
  inspecaoTipo: string;
  inspecaoNumero: string;
  cnaePrincipal: string;
  responsavelLegal: string;
}

function buildInitialState(client: Estab | null): FormState {
  if (!client) {
    return {
      nome: '',
      razao: '',
      cnpj: '',
      segmento: '',
      cidade: '',
      endereco: '',
      responsavel: '',
      contato: '',
      situacao: 'Em diagnóstico',
      obs: '',
      alvaraNumero: '', alvaraValidade: '', inspecaoTipo: '',
      inspecaoNumero: '', cnaePrincipal: '', responsavelLegal: '',
    };
  }
  return {
    nome: client.nome,
    razao: client.razao ?? '',
    cnpj: client.cnpj ? formatCnpj(client.cnpj) : '',
    segmento: client.segmento ?? '',
    cidade: client.cidade ?? '',
    endereco: client.endereco ?? '',
    responsavel: client.responsavel ?? '',
    contato: client.contato ?? '',
    situacao: client.situacao,
    obs: client.obs ?? '',
    alvaraNumero: client.alvaraNumero ?? '',
    alvaraValidade: client.alvaraValidade ?? '',
    inspecaoTipo: client.inspecaoTipo ?? '',
    inspecaoNumero: client.inspecaoNumero ?? '',
    cnaePrincipal: client.cnaePrincipal ?? '',
    responsavelLegal: client.responsavelLegal ?? '',
  };
}

export function ClientFormModal({
  open,
  editingClient,
  existingClients,
  onSave,
  onClose,
}: ClientFormModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(editingClient));
  const [initialSnapshot, setInitialSnapshot] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cnpjError, setCnpjError] = useState<string | null>(null);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  // Only initialize when modal opens or editing target ID changes — never overwrite active typing
  const editingId = editingClient?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    const next = buildInitialState(editingClient);
    setForm(next);
    setInitialSnapshot(JSON.stringify(next));
    setError(null);
    setCnpjError(null);
    setSaving(false);
    setConfirmDiscardOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingId]);

  const isDirty = open && JSON.stringify(form) !== initialSnapshot;

  const requestClose = () => {
    if (saving) return;
    if (isDirty) {
      setConfirmDiscardOpen(true);
    } else {
      onClose();
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmDiscardOpen) {
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isDirty, saving, confirmDiscardOpen]);

  if (!open) return null;

  const handleCnpjChange = (raw: string) => {
    const formatted = formatCnpj(raw);
    setForm((prev) => ({ ...prev, cnpj: formatted }));
    if (cnpjError) setCnpjError(null);
    if (error) setError(null);
  };

  const handleCnpjBlur = () => {
    if (!form.cnpj.trim()) {
      setCnpjError(null);
      return;
    }
    const validation = validateCnpj(form.cnpj);
    if (!validation.valid) {
      setCnpjError(validation.error ?? 'CNPJ inválido.');
      return;
    }
    const dup = findDuplicateCnpj(form.cnpj, existingClients, editingClient?.id);
    if (dup) {
      setCnpjError(
        `CNPJ já cadastrado para "${dup.nome}"${dup.arquivado ? ' (Arquivado)' : ''}.`
      );
      return;
    }
    setCnpjError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setError(null);
    setCnpjError(null);

    if (!form.nome.trim()) {
      setError('Informe o nome fantasia ou identificação do estabelecimento.');
      return;
    }

    const cnpjValidation = validateCnpj(form.cnpj, false);
    if (!cnpjValidation.valid) {
      setCnpjError(cnpjValidation.error ?? 'CNPJ inválido.');
      return;
    }

    const dup = findDuplicateCnpj(form.cnpj, existingClients, editingClient?.id);
    if (dup) {
      setCnpjError(
        `CNPJ duplicado: já está vinculado a "${dup.nome}"${dup.arquivado ? ' (Arquivado)' : ''}.`
      );
      return;
    }

    setSaving(true);
    try {
      await onSave({
        nome: form.nome.trim(),
        razao: form.razao.trim() || null,
        cnpj: form.cnpj.trim() ? formatCnpj(form.cnpj) : null,
        segmento: form.segmento.trim() || null,
        cidade: form.cidade.trim() || null,
        endereco: form.endereco.trim() || null,
        responsavel: form.responsavel.trim() || null,
        contato: form.contato.trim() || null,
        situacao: form.situacao,
        obs: form.obs.trim() || null,
        alvaraNumero: form.alvaraNumero.trim() || null,
        alvaraValidade: form.alvaraValidade || null,
        inspecaoTipo: form.inspecaoTipo.trim() || null,
        inspecaoNumero: form.inspecaoNumero.trim() || null,
        cnaePrincipal: form.cnaePrincipal.trim() || null,
        responsavelLegal: form.responsavelLegal.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar cadastro.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="client-form-title"
      >
        <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
            <div>
              <h2 id="client-form-title" className="text-xl font-semibold text-[#1B3A2E]">
                {editingClient ? 'Editar cliente' : 'Novo cliente'}
              </h2>
              <p className="text-xs text-[#8C7B6E] mt-0.5">
                {editingClient
                  ? 'Atualize os dados cadastrais e o estágio do trabalho.'
                  : 'Cadastro de agroindústria ou serviço de alimentação.'}
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              disabled={saving}
              aria-label="Fechar formulário de cliente"
              className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="estab-nome"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Nome do estabelecimento <span className="text-[#8F2D2D]">*</span>
                </label>
                <input
                  id="estab-nome"
                  type="text"
                  required
                  value={form.nome}
                  onChange={(e) => setForm((prev) => ({ ...prev, nome: e.target.value }))}
                  placeholder="Ex.: Pescados Balbinotti"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="estab-razao"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Razão social
                </label>
                <input
                  id="estab-razao"
                  type="text"
                  value={form.razao}
                  onChange={(e) => setForm((prev) => ({ ...prev, razao: e.target.value }))}
                  placeholder="Ex.: Balbinotti Indústria e Comércio de Pescados Ltda."
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>

              <div>
                <label
                  htmlFor="estab-cnpj"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  CNPJ
                </label>
                <input
                  id="estab-cnpj"
                  type="text"
                  inputMode="numeric"
                  value={form.cnpj}
                  onChange={(e) => handleCnpjChange(e.target.value)}
                  onBlur={handleCnpjBlur}
                  placeholder="00.000.000/0000-00"
                  aria-invalid={Boolean(cnpjError)}
                  className={`w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border tabular-nums text-[#1A1A18] placeholder:text-[#8C7B6E]/70 ${
                    cnpjError ? 'border-[#8F2D2D]' : 'border-[#CDA08C]'
                  }`}
                />
                {cnpjError && (
                  <p role="alert" className="mt-1 text-xs text-[#8F2D2D]">
                    {cnpjError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="estab-situacao"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Estágio do trabalho
                </label>
                <select
                  id="estab-situacao"
                  value={form.situacao}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      situacao: e.target.value as EstabSituacao,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                >
                  {ESTAB_SITUACOES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="estab-segmento"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Segmento
                </label>
                <input
                  id="estab-segmento"
                  type="text"
                  value={form.segmento}
                  onChange={(e) => setForm((prev) => ({ ...prev, segmento: e.target.value }))}
                  placeholder="Ex.: Agroindústria de Pescados"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>

              <div>
                <label
                  htmlFor="estab-cidade"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Cidade / UF
                </label>
                <input
                  id="estab-cidade"
                  type="text"
                  value={form.cidade}
                  onChange={(e) => setForm((prev) => ({ ...prev, cidade: e.target.value }))}
                  placeholder="Ex.: Frederico Westphalen/RS"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="estab-endereco"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Endereço
                </label>
                <input
                  id="estab-endereco"
                  type="text"
                  value={form.endereco}
                  onChange={(e) => setForm((prev) => ({ ...prev, endereco: e.target.value }))}
                  placeholder="Rua, número, bairro ou linha rural"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>

              <div>
                <label
                  htmlFor="estab-responsavel"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Responsável no local
                </label>
                <input
                  id="estab-responsavel"
                  type="text"
                  value={form.responsavel}
                  onChange={(e) => setForm((prev) => ({ ...prev, responsavel: e.target.value }))}
                  placeholder="Nome do responsável"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>

              <div>
                <label
                  htmlFor="estab-contato"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Contato (telefone / e-mail)
                </label>
                <input
                  id="estab-contato"
                  type="text"
                  value={form.contato}
                  onChange={(e) => setForm((prev) => ({ ...prev, contato: e.target.value }))}
                  placeholder="(55) 99999-0000"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>


              <div className="sm:col-span-2 pt-2 border-t border-[#E8D5CC]">
                <p className="text-sm font-medium text-[#1B3A2E]">Cadastro estruturado</p>
                <p className="text-xs text-[#8C7B6E]">Alvará com validade gera alerta na Início e no dossiê quando vencer ou estiver vencendo (30 dias).</p>
              </div>
              <div>
                <label htmlFor="estab-alvaraNumero" className="block text-sm font-medium text-[#1B3A2E] mb-1">Nº do alvará sanitário</label>
                <input id="estab-alvaraNumero" type="text" value={form.alvaraNumero}
                  onChange={(e) => setForm((prev) => ({ ...prev, alvaraNumero: e.target.value }))}
                  placeholder="Ex.: ALV 123/2026" 
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70" />
              </div>
              <div>
                <label htmlFor="estab-alvaraValidade" className="block text-sm font-medium text-[#1B3A2E] mb-1">Validade do alvará</label>
                <input id="estab-alvaraValidade" type="date" value={form.alvaraValidade}
                  onChange={(e) => setForm((prev) => ({ ...prev, alvaraValidade: e.target.value }))}
                  placeholder="" 
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70" />
              </div>
              <div>
                <label htmlFor="estab-inspecaoTipo" className="block text-sm font-medium text-[#1B3A2E] mb-1">Registro de inspeção</label>
                <select id="estab-inspecaoTipo" value={form.inspecaoTipo}
                  onChange={(e) => setForm((prev) => ({ ...prev, inspecaoTipo: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]">
                  <option value="">Não informado</option>
                  {['SIM', 'SIE', 'SIF', 'SISBI', 'Outro'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="estab-inspecaoNumero" className="block text-sm font-medium text-[#1B3A2E] mb-1">Nº do registro de inspeção</label>
                <input id="estab-inspecaoNumero" type="text" value={form.inspecaoNumero}
                  onChange={(e) => setForm((prev) => ({ ...prev, inspecaoNumero: e.target.value }))}
                  placeholder="Ex.: SIM 001" 
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70" />
              </div>
              <div>
                <label htmlFor="estab-cnaePrincipal" className="block text-sm font-medium text-[#1B3A2E] mb-1">CNAE principal</label>
                <input id="estab-cnaePrincipal" type="text" value={form.cnaePrincipal}
                  onChange={(e) => setForm((prev) => ({ ...prev, cnaePrincipal: e.target.value }))}
                  placeholder="Ex.: 10.20-1/01" 
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70" />
              </div>
              <div>
                <label htmlFor="estab-responsavelLegal" className="block text-sm font-medium text-[#1B3A2E] mb-1">Responsável legal</label>
                <input id="estab-responsavelLegal" type="text" value={form.responsavelLegal}
                  onChange={(e) => setForm((prev) => ({ ...prev, responsavelLegal: e.target.value }))}
                  placeholder="Nome do responsável legal" 
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70" />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="estab-obs"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Observações técnicas
                </label>
                <textarea
                  id="estab-obs"
                  rows={3}
                  value={form.obs}
                  onChange={(e) => setForm((prev) => ({ ...prev, obs: e.target.value }))}
                  placeholder="Anotações relevantes sobre BPF, licenciamento ou rotina de acompanhamento"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#E8D5CC] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={requestClose}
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
                {saving
                  ? 'Salvando...'
                  : editingClient
                    ? 'Salvar alterações'
                    : 'Cadastrar cliente'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Descartar alterações não salvas?"
        description="Existem dados digitados neste formulário que ainda não foram salvos. Se fechar agora, esse rascunho será perdido."
        confirmLabel="Descartar rascunho"
        cancelLabel="Continuar editando"
        variant="danger"
        onConfirm={() => {
          setConfirmDiscardOpen(false);
          onClose();
        }}
        onCancel={() => setConfirmDiscardOpen(false)}
      />
    </>
  );
}
