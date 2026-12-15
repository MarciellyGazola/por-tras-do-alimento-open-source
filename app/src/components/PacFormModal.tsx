import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { FileText, X } from 'lucide-react';
import {
  PAC_STATUSES,
  type Anexo,
  type Estab,
  type Pac,
  type PacInput,
  type PacStatus,
} from '../types/domain';
import { validatePacInput } from '../services/artLogic';
import { formatDateBR, maskDateBR, parseDateBRToISO } from '../utils/date';

interface PacFormModalProps {
  open: boolean;
  editing: Pac | null;
  estabs: Estab[];
  anexos: Anexo[];
  onSave: (input: PacInput, editingId?: string) => Promise<void>;
  onClose: () => void;
  onOpenAnexo?: (anexo: Anexo) => void;
}

const STATUS_LABEL: Record<PacStatus, string> = {
  vigente: 'Vigente',
  em_revisao: 'Em revisão',
  desatualizado: 'Desatualizado',
};

interface FormState {
  estabId: string;
  numero: string;
  titulo: string;
  descricao: string;
  versao: string;
  status: PacStatus;
  dataRevisao: string;
  dataElaboracao: string;
  frequenciaMonitoramento: string;
  frequenciaVerificacao: string;
  responsavelMonitoramento: string;
  campoAplicacao: string;
  prazoArquivamentoMeses: string;
  anexoId: string;
}

function buildInitialState(editing: Pac | null, estabs: Estab[]): FormState {
  if (!editing) {
    return {
      estabId: estabs.length > 0 ? estabs[0].id : '',
      numero: '',
      titulo: '',
      descricao: '',
      versao: '',
      status: 'vigente',
      dataRevisao: '',
      dataElaboracao: '',
      frequenciaMonitoramento: '',
      frequenciaVerificacao: '',
      responsavelMonitoramento: '',
      campoAplicacao: '',
      prazoArquivamentoMeses: '12',
      anexoId: '',
    };
  }
  return {
    estabId: editing.estabId,
    numero: editing.numero,
    titulo: editing.titulo,
    descricao: editing.descricao ?? '',
    versao: editing.versao ?? '',
    status: editing.status,
    dataRevisao: editing.dataRevisao ?? '',
    dataElaboracao: editing.dataElaboracao ?? '',
    frequenciaMonitoramento: editing.frequenciaMonitoramento ?? '',
    frequenciaVerificacao: editing.frequenciaVerificacao ?? '',
    responsavelMonitoramento: editing.responsavelMonitoramento ?? '',
    campoAplicacao: editing.campoAplicacao ?? '',
    prazoArquivamentoMeses:
      editing.prazoArquivamentoMeses === null
        ? '12'
        : String(editing.prazoArquivamentoMeses),
    anexoId: editing.anexoId ?? '',
  };
}

/**
 * PACs — Procedimentos de Autocontrole (RIISPOA, Decreto 9.013/2017,
 * art. 74). `numero` é o número interno do procedimento (ex.: PAC 01) e
 * `versao` é a revisão no formato da RT (ex.: 00). Os campos seguem o
 * modelo padrão de 13 seções dos PACs reais da Pescados Balbinotti.
 */
export function PacFormModal({
  open,
  editing,
  estabs,
  anexos,
  onSave,
  onClose,
  onOpenAnexo,
}: PacFormModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(editing, estabs));
  // Auditoria de UX (B3): datas com máscara DD/MM/AAAA.
  const [datasBR, setDatasBR] = useState(() => ({
    dataElaboracao: editing?.dataElaboracao ? formatDateBR(editing.dataElaboracao) : '',
    dataRevisao: editing?.dataRevisao ? formatDateBR(editing.dataRevisao) : '',
  }));

  const handleDataChange = (campo: 'dataElaboracao' | 'dataRevisao', valorBR: string) => {
    const mascarado = maskDateBR(valorBR);
    setDatasBR((prev) => ({ ...prev, [campo]: mascarado }));
    const parsed = parseDateBRToISO(mascarado);
    setForm((prev) => ({ ...prev, [campo]: parsed.iso ?? '' }));
  };
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Inicializa apenas ao abrir ou trocar o PAC editado — nunca sobrescreve
  // o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing, estabs));
    setDatasBR({
      dataElaboracao: editing?.dataElaboracao ? formatDateBR(editing.dataElaboracao) : '',
      dataRevisao: editing?.dataRevisao ? formatDateBR(editing.dataRevisao) : '',
    });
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

  // Anexos do cliente selecionado; o anexo já vinculado continua visível
  // mesmo que seja de outro cliente.
  const anexoOptions = useMemo(() => {
    const base = form.estabId
      ? anexos.filter((a) => a.estabId === form.estabId)
      : anexos;
    if (form.anexoId && !base.some((a) => a.id === form.anexoId)) {
      const selected = anexos.find((a) => a.id === form.anexoId);
      return selected ? [selected, ...base] : base;
    }
    return base;
  }, [anexos, form.estabId, form.anexoId]);

  const selectedAnexo = useMemo(
    () => anexos.find((a) => a.id === form.anexoId) ?? null,
    [anexos, form.anexoId]
  );

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const prazo = form.prazoArquivamentoMeses.trim();
    const input: PacInput = {
      estabId: form.estabId,
      numero: form.numero.trim(),
      titulo: form.titulo.trim(),
      descricao: form.descricao.trim() || null,
      versao: form.versao.trim() || null,
      status: form.status,
      dataRevisao: form.dataRevisao || null,
      dataElaboracao: form.dataElaboracao || null,
      frequenciaMonitoramento: form.frequenciaMonitoramento.trim() || null,
      frequenciaVerificacao: form.frequenciaVerificacao.trim() || null,
      responsavelMonitoramento: form.responsavelMonitoramento.trim() || null,
      campoAplicacao: form.campoAplicacao.trim() || null,
      prazoArquivamentoMeses: prazo === '' ? 12 : Number(prazo),
      anexoId: form.anexoId || null,
    };

    const nextErrors = [...validatePacInput(input)];
    (['dataElaboracao', 'dataRevisao'] as const).forEach((campo) => {
      if (datasBR[campo].trim() !== '' && !form[campo]) {
        nextErrors.push(
          `Data inválida em "${campo === 'dataElaboracao' ? 'Data de elaboração' : 'Data de revisão'}" — use DD/MM/AAAA.`
        );
      }
    });
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave(input, editing?.id);
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar PAC.']);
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
      aria-labelledby="pac-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="pac-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar PAC' : 'Novo PAC'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Procedimento de Autocontrole do cliente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de PAC"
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
              <label htmlFor="pac-estab" className={labelCls}>
                Cliente <span className="text-[#8F2D2D]">*</span>
              </label>
              <select
                id="pac-estab"
                required
                value={form.estabId}
                onChange={(e) => setForm((prev) => ({ ...prev, estabId: e.target.value }))}
                className={inputCls}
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
              <label htmlFor="pac-numero" className={labelCls}>
                Número <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="pac-numero"
                type="text"
                required
                value={form.numero}
                onChange={(e) => setForm((prev) => ({ ...prev, numero: e.target.value }))}
                placeholder="Ex.: PAC 01"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label htmlFor="pac-titulo" className={labelCls}>
              Título <span className="text-[#8F2D2D]">*</span>
            </label>
            <input
              id="pac-titulo"
              type="text"
              required
              value={form.titulo}
              onChange={(e) => setForm((prev) => ({ ...prev, titulo: e.target.value }))}
              placeholder="Ex.: Higienização de instalações, equipamentos e utensílios"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="pac-descricao" className={labelCls}>
              Objetivo
            </label>
            <textarea
              id="pac-descricao"
              value={form.descricao}
              onChange={(e) => setForm((prev) => ({ ...prev, descricao: e.target.value }))}
              rows={3}
              placeholder="Objetivo do procedimento — o que ele garante e onde se aplica."
              className={`${inputCls} leading-relaxed`}
            />
          </div>

          <div>
            <label htmlFor="pac-campo-aplicacao" className={labelCls}>
              Campo de aplicação
            </label>
            <input
              id="pac-campo-aplicacao"
              type="text"
              value={form.campoAplicacao}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, campoAplicacao: e.target.value }))
              }
              placeholder="Ex.: Áreas de manipulação, câmaras frias e utensílios"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pac-versao" className={labelCls}>
                Revisão (ex.: 00)
              </label>
              <input
                id="pac-versao"
                type="text"
                value={form.versao}
                onChange={(e) => setForm((prev) => ({ ...prev, versao: e.target.value }))}
                placeholder="Ex.: 00"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pac-data-elaboracao" className={labelCls}>
                Data de elaboração
              </label>
              <input
                id="pac-data-elaboracao"
                type="text"
                inputMode="numeric"
                placeholder="DD/MM/AAAA"
                value={datasBR.dataElaboracao}
                onChange={(e) => handleDataChange('dataElaboracao', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pac-data-revisao" className={labelCls}>
                Data de revisão
              </label>
              <input
                id="pac-data-revisao"
                type="text"
                inputMode="numeric"
                placeholder="DD/MM/AAAA"
                value={datasBR.dataRevisao}
                onChange={(e) => handleDataChange('dataRevisao', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pac-freq-monitoramento" className={labelCls}>
                Frequência de monitoramento
              </label>
              <input
                id="pac-freq-monitoramento"
                type="text"
                value={form.frequenciaMonitoramento}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, frequenciaMonitoramento: e.target.value }))
                }
                placeholder="Ex.: Diário, semanal"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pac-freq-verificacao" className={labelCls}>
                Frequência de verificação
              </label>
              <input
                id="pac-freq-verificacao"
                type="text"
                value={form.frequenciaVerificacao}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, frequenciaVerificacao: e.target.value }))
                }
                placeholder="Ex.: Mensal, trimestral"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pac-responsavel" className={labelCls}>
                Responsável pelo monitoramento
              </label>
              <input
                id="pac-responsavel"
                type="text"
                value={form.responsavelMonitoramento}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, responsavelMonitoramento: e.target.value }))
                }
                placeholder="Ex.: Responsável pela produção"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pac-prazo-arquivamento" className={labelCls}>
                Prazo de arquivamento (meses)
              </label>
              <input
                id="pac-prazo-arquivamento"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={form.prazoArquivamentoMeses}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, prazoArquivamentoMeses: e.target.value }))
                }
                placeholder="12"
                className={inputCls}
              />
              <p className="text-xs text-[#8C7B6E] mt-1">
                Registros arquivados por no mínimo 1 ano (12 meses).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pac-status" className={labelCls}>
                Status
              </label>
              <select
                id="pac-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value as PacStatus }))
                }
                className={inputCls}
              >
                {PAC_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pac-anexo" className={labelCls}>
                Documento vinculado (anexo)
              </label>
              <div className="flex gap-2">
                <select
                  id="pac-anexo"
                  value={form.anexoId}
                  onChange={(e) => setForm((prev) => ({ ...prev, anexoId: e.target.value }))}
                  className={`${inputCls} flex-1`}
                >
                  <option value="">Nenhum documento vinculado</option>
                  {anexoOptions.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome} ({a.pasta})
                    </option>
                  ))}
                </select>
                {selectedAnexo && onOpenAnexo && (
                  <button
                    type="button"
                    onClick={() => onOpenAnexo(selectedAnexo)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap shrink-0"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Abrir</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-[#8C7B6E] mt-1">
                Vincula um arquivo já enviado aos anexos — sem novo upload.
              </p>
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
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Registrar PAC'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
