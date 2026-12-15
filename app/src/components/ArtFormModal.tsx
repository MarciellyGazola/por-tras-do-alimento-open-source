import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { FileText, X } from 'lucide-react';
import {
  ART_MOTIVOS_BAIXA,
  ART_MOTIVO_BAIXA_LABEL,
  ART_STATUSES,
  ART_TAXA_STATUSES,
  ART_TAXA_STATUS_LABEL,
  ART_TIPOS,
  ART_TIPO_LABEL,
  type Anexo,
  type Art,
  type ArtInput,
  type ArtMotivoBaixa,
  type ArtStatus,
  type ArtTaxaStatus,
  type ArtTipo,
  type Estab,
} from '../types/domain';
import { validateArtInput } from '../services/artLogic';
import { formatDateBR, maskDateBR, parseDateBRToISO } from '../utils/date';

interface ArtFormModalProps {
  open: boolean;
  editing: Art | null;
  estabs: Estab[];
  anexos: Anexo[];
  onSave: (input: ArtInput, editingId?: string) => Promise<void>;
  onClose: () => void;
  onOpenAnexo?: (anexo: Anexo) => void;
}

const STATUS_LABEL: Record<ArtStatus, string> = {
  rascunho: 'Rascunho',
  aguardando_homologacao: 'Aguardando homologação',
  emitida: 'Emitida',
  vencida: 'Vencida',
  baixada: 'Baixada',
  cancelada: 'Cancelada',
};

interface FormState {
  estabId: string;
  tomadorNome: string;
  tomadorCpfCnpj: string;
  numero: string;
  tipoArt: ArtTipo;
  subtipo: string;
  artTitularNumero: string;
  ramoAtividade: string;
  atividade: string;
  dataInicio: string;
  dataEmissao: string;
  dataValidade: string;
  dataHomologacao: string;
  localAtuacao: string;
  cargaHoraria: string;
  remuneracao: string;
  taxaValor: string;
  taxaStatus: '' | ArtTaxaStatus;
  taxaPagamentoEm: string;
  status: ArtStatus;
  motivoBaixa: '' | ArtMotivoBaixa;
  dataBaixa: string;
  anexoId: string;
  obs: string;
}

function buildInitialState(editing: Art | null, estabs: Estab[]): FormState {
  if (!editing) {
    return {
      estabId: '', // Auditoria de UX (A5): vazio por padrão — a validação exige cliente OU nome do tomador.
      tomadorNome: '',
      tomadorCpfCnpj: '',
      numero: '',
      tipoArt: 'estabelecimento',
      subtipo: '',
      artTitularNumero: '',
      ramoAtividade: '',
      atividade: '',
      dataInicio: '',
      dataEmissao: '',
      dataValidade: '',
      dataHomologacao: '',
      localAtuacao: '',
      cargaHoraria: '',
      remuneracao: '',
      taxaValor: '',
      taxaStatus: '',
      taxaPagamentoEm: '',
      status: 'rascunho',
      motivoBaixa: '',
      dataBaixa: '',
      anexoId: '',
      obs: '',
    };
  }
  return {
    estabId: editing.estabId ?? '',
    tomadorNome: editing.tomadorNome ?? '',
    tomadorCpfCnpj: editing.tomadorCpfCnpj ?? '',
    numero: editing.numero ?? '',
    tipoArt: editing.tipoArt,
    subtipo: editing.subtipo ?? '',
    artTitularNumero: editing.artTitularNumero ?? '',
    ramoAtividade: editing.ramoAtividade ?? '',
    atividade: editing.atividade,
    dataInicio: editing.dataInicio ?? '',
    dataEmissao: editing.dataEmissao ?? '',
    dataValidade: editing.dataValidade ?? '',
    dataHomologacao: editing.dataHomologacao ?? '',
    localAtuacao: editing.localAtuacao ?? '',
    cargaHoraria: editing.cargaHoraria ?? '',
    remuneracao: editing.remuneracao === null ? '' : String(editing.remuneracao),
    taxaValor: editing.taxaValor === null ? '' : String(editing.taxaValor),
    taxaStatus: editing.taxaStatus ?? '',
    taxaPagamentoEm: editing.taxaPagamentoEm ?? '',
    status: editing.status,
    motivoBaixa: editing.motivoBaixa ?? '',
    dataBaixa: editing.dataBaixa ?? '',
    anexoId: editing.anexoId ?? '',
    obs: editing.obs ?? '',
  };
}

function parseMoney(value: string): number | null {
  const trimmed = value.trim().replace(',', '.');
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

/**
 * Auditoria de UX (B3): datas com máscara DD/MM/AAAA. O `form` continua
 * guardando ISO (YYYY-MM-DD); o texto digitado vive em `datasBR` e é
 * convertido a cada tecla — texto inválido zera o ISO, e a validação
 * avisa em vez de salvar a data antiga.
 */
const CAMPOS_DATA_ART = [
  'dataInicio',
  'dataValidade',
  'dataEmissao',
  'taxaPagamentoEm',
  'dataHomologacao',
  'dataBaixa',
] as const;
type CampoDataArt = (typeof CAMPOS_DATA_ART)[number];
const ROTULO_CAMPO_DATA_ART: Record<CampoDataArt, string> = {
  dataInicio: 'Início da vigência',
  dataValidade: 'Fim da vigência',
  dataEmissao: 'Data de emissão',
  taxaPagamentoEm: 'Data do pagamento da taxa',
  dataHomologacao: 'Data de homologação',
  dataBaixa: 'Data da baixa',
};
function buildDatasBR(editing: Art | null): Record<CampoDataArt, string> {
  const br = (v: string | null | undefined) => (v ? formatDateBR(v) : '');
  return {
    dataInicio: br(editing?.dataInicio),
    dataValidade: br(editing?.dataValidade),
    dataEmissao: br(editing?.dataEmissao),
    taxaPagamentoEm: br(editing?.taxaPagamentoEm),
    dataHomologacao: br(editing?.dataHomologacao),
    dataBaixa: br(editing?.dataBaixa),
  };
}

/**
 * ARTs — Anotações de Responsabilidade Técnica (Res. CFMV nº 1.562/2023).
 * O número da ART é informado pela RT (CRMV) — o sistema não gera número
 * de ART; enquanto rascunho, o campo fica vazio (null no banco).
 * O cadastro da ART é no Siscad; o app é só registro/controle.
 */
export function ArtFormModal({
  open,
  editing,
  estabs,
  anexos,
  onSave,
  onClose,
  onOpenAnexo,
}: ArtFormModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(editing, estabs));
  const [datasBR, setDatasBR] = useState<Record<CampoDataArt, string>>(() =>
    buildDatasBR(editing)
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  // Auditoria de UX (A10): ART em 2 passos — 1 identificação, 2 contrato
  // e taxa/opcional. Edição abre no passo 1.
  const [passo, setPasso] = useState<1 | 2>(1);

  // Inicializa apenas ao abrir ou trocar a ART editada — nunca sobrescreve
  // o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing, estabs));
    setDatasBR(buildDatasBR(editing));
    setErrors([]);
    setSaving(false);
    setPasso(1);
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

  // Anexos do cliente selecionado (ou todos, sem cliente); o anexo já
  // vinculado continua visível mesmo que seja de outro cliente.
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

  const isEmissaoDocumento = form.tipoArt === 'emissao_documento';
  const needsSubtipo =
    form.tipoArt === 'servico_setor' || form.tipoArt === 'emissao_documento';
  const isSuplencia = form.tipoArt === 'suplencia';
  const isBaixa = form.status === 'baixada' || form.status === 'cancelada';

  if (!open) return null;

  /** Texto digitado (DD/MM/AAAA) → ISO no form; texto inválido zera o ISO. */
  const handleDataChange = (campo: CampoDataArt, valorBR: string) => {
    const mascarado = maskDateBR(valorBR);
    setDatasBR((prev) => ({ ...prev, [campo]: mascarado }));
    const parsed = parseDateBRToISO(mascarado);
    setForm((prev) => ({ ...prev, [campo]: parsed.iso ?? '' }));
  };

  /** Datas digitadas mas inválidas (ex.: 31/02/2026) — não podem ir ao save. */
  const validarDatasBR = (campos: readonly CampoDataArt[]): string[] =>
    campos
      .filter((campo) => datasBR[campo].trim() !== '' && !form[campo])
      .map(
        (campo) =>
          `Data inválida em "${ROTULO_CAMPO_DATA_ART[campo]}" — use DD/MM/AAAA.`
      );

  const handleTipoChange = (tipo: ArtTipo) => {
    setForm((prev) => ({
      ...prev,
      tipoArt: tipo,
      // ART de emissão de documento não tem vigência (art. 10, §2º).
      dataInicio: tipo === 'emissao_documento' ? '' : prev.dataInicio,
      dataValidade: tipo === 'emissao_documento' ? '' : prev.dataValidade,
    }));
    if (tipo === 'emissao_documento') {
      setDatasBR((prev) => ({ ...prev, dataInicio: '', dataValidade: '' }));
    }
  };

  /** Erros de validateArtInput que pertencem ao passo 1 (identificação). */
  const ERROS_PASSO_1 = new Set([
    'Informe a atividade da ART.',
    'Informe o cliente ou o nome do tomador da ART.',
    'Selecione o tipo da ART.',
    'ART de emissão de documento não tem vigência (art. 10, §2º) — deixe início e fim em branco.',
    'Informe o subtipo da ART de emissão de documento.',
    'Informe o número da ART do titular (suplência).',
    'Informe datas de vigência válidas.',
    'O fim da vigência não pode ser anterior ao início.',
    'A vigência máxima da ART é de 12 meses (art. 10, §1º).',
  ]);

  const handleAvancar = () => {
    const input = montarInput();
    const errosPasso1 = [
      ...validateArtInput(input).filter((e) => ERROS_PASSO_1.has(e)),
      ...validarDatasBR(['dataInicio', 'dataValidade', 'dataEmissao']),
    ];
    setErrors(errosPasso1);
    if (errosPasso1.length === 0) setPasso(2);
  };

  const montarInput = (): ArtInput => ({
      estabId: form.estabId || null,
      tomadorNome: form.tomadorNome.trim() || null,
      tomadorCpfCnpj: form.tomadorCpfCnpj.trim() || null,
      numero: form.numero.trim() || null,
      tipoArt: form.tipoArt,
      subtipo: form.subtipo.trim() || null,
      artTitularNumero: form.artTitularNumero.trim() || null,
      ramoAtividade: form.ramoAtividade.trim() || null,
      atividade: form.atividade.trim(),
      dataInicio: form.dataInicio || null,
      dataEmissao: form.dataEmissao || null,
      dataValidade: form.dataValidade || null,
      dataHomologacao: form.dataHomologacao || null,
      localAtuacao: form.localAtuacao.trim() || null,
      cargaHoraria: form.cargaHoraria.trim() || null,
      remuneracao: parseMoney(form.remuneracao),
      taxaValor: parseMoney(form.taxaValor),
      taxaStatus: form.taxaStatus || null,
      taxaPagamentoEm: form.taxaPagamentoEm || null,
      status: form.status,
      motivoBaixa: form.motivoBaixa || null,
      dataBaixa: form.dataBaixa || null,
      renovacaoDeId: editing?.renovacaoDeId ?? null,
      anexoId: form.anexoId || null,
      obs: form.obs.trim() || null,
    });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const input = montarInput();
    const nextErrors = [
      ...validateArtInput(input),
      ...validarDatasBR(CAMPOS_DATA_ART),
    ];
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave(input, editing?.id);
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar ART.']);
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
      aria-labelledby="art-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="art-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar ART' : 'Nova ART'}{' '}
              <span className="text-sm font-normal text-[#8C7B6E]">
                — passo {passo} de 2 ({passo === 1 ? 'Identificação' : 'Contrato e taxa'})
              </span>
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              O número da ART é informado pela RT (CRMV) — o sistema não gera número
              de ART.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de ART"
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

          {passo === 1 && (
            <>
              {/* Passo 1 — Identificação */}
              <p className="text-sm font-semibold text-[#1B3A2E]">
                Passo 1 — Identificação
              </p>
              {/* Tomador: cliente cadastrado ou nome avulso */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="art-estab" className={labelCls}>
                Cliente
              </label>
              <select
                id="art-estab"
                value={form.estabId}
                onChange={(e) => {
                  const next = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    estabId: next,
                    // Com cliente selecionado, o tomador é o cliente —
                    // o nome avulso some junto com o campo.
                    tomadorNome: next ? '' : prev.tomadorNome,
                    tomadorCpfCnpj: next ? '' : prev.tomadorCpfCnpj,
                  }));
                }}
                className={inputCls}
              >
                <option value="">Sem cliente — tomador avulso</option>
                {estabs.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nome}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[#8C7B6E] mt-1">
                Sem cliente cadastrado, informe o nome do tomador abaixo.
              </p>
            </div>

            <div>
              <label htmlFor="art-numero" className={labelCls}>
                Número da ART
              </label>
              <input
                id="art-numero"
                type="text"
                value={form.numero}
                onChange={(e) => setForm((prev) => ({ ...prev, numero: e.target.value }))}
                placeholder="Preenchido pela RT após a emissão"
                className={inputCls}
              />
              <p className="text-xs text-[#8C7B6E] mt-1">
                Deixe em branco enquanto rascunho — o número vem do CRMV.
              </p>
            </div>
          </div>

          {!form.estabId && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="art-tomador-nome" className={labelCls}>
                  Nome do tomador
                </label>
              <input
                id="art-tomador-nome"
                type="text"
                value={form.tomadorNome}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, tomadorNome: e.target.value }))
                }
                placeholder="Nome do tomador (sem cliente cadastrado)"
                className={inputCls}
              />
            </div>

              <div>
                <label htmlFor="art-tomador-cpf-cnpj" className={labelCls}>
                  CPF/CNPJ do tomador
                </label>
                <input
                  id="art-tomador-cpf-cnpj"
                  type="text"
                  value={form.tomadorCpfCnpj}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, tomadorCpfCnpj: e.target.value }))
                  }
                  placeholder="CPF ou CNPJ do tomador"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {/* Tipo de ART */}
          <div className="rounded-md border border-[#E8D5CC] bg-[#FAF7F1] p-4 space-y-4">
            <p className="text-sm font-medium text-[#1B3A2E]">
              Tipo de ART <span className="text-[#8F2D2D]">*</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="art-tipo" className={labelCls}>
                  Tipo
                </label>
                <select
                  id="art-tipo"
                  value={form.tipoArt}
                  onChange={(e) => handleTipoChange(e.target.value as ArtTipo)}
                  className={inputCls}
                >
                  {ART_TIPOS.map((t) => (
                    <option key={t} value={t}>
                      {ART_TIPO_LABEL[t]}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-[#8C7B6E] mt-1">
                  Res. CFMV nº 1.562/2023, art. 2º, VI–XI.
                </p>
              </div>

              <div>
                <label htmlFor="art-ramo" className={labelCls}>
                  Ramo de atividade
                </label>
                <input
                  id="art-ramo"
                  type="text"
                  value={form.ramoAtividade}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, ramoAtividade: e.target.value }))
                  }
                  placeholder="Ex.: Agroindústria de pescados"
                  className={inputCls}
                />
              </div>
            </div>

            {needsSubtipo && (
              <div>
                <label htmlFor="art-subtipo" className={labelCls}>
                  Subtipo{' '}
                  {isEmissaoDocumento && <span className="text-[#8F2D2D]">*</span>}
                </label>
                <input
                  id="art-subtipo"
                  type="text"
                  value={form.subtipo}
                  onChange={(e) => setForm((prev) => ({ ...prev, subtipo: e.target.value }))}
                  placeholder={
                    isEmissaoDocumento
                      ? 'Ex.: Laudo técnico, atestado, parecer'
                      : 'Ex.: Setor de qualidade, serviço de inspeção'
                  }
                  className={inputCls}
                />
              </div>
            )}

            {isSuplencia && (
              <div>
                <label htmlFor="art-titular" className={labelCls}>
                  Número da ART do titular <span className="text-[#8F2D2D]">*</span>
                </label>
                <input
                  id="art-titular"
                  type="text"
                  value={form.artTitularNumero}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, artTitularNumero: e.target.value }))
                  }
                  placeholder="Número da ART do RT titular"
                  className={inputCls}
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="art-atividade" className={labelCls}>
              Atividade <span className="text-[#8F2D2D]">*</span>
            </label>
            <textarea
              id="art-atividade"
              required
              value={form.atividade}
              onChange={(e) => setForm((prev) => ({ ...prev, atividade: e.target.value }))}
              rows={2}
              placeholder="Ex.: Responsabilidade Técnica — agroindústria de pescados (BPF, POPs e controle de temperatura)."
              className={`${inputCls} leading-relaxed`}
            />
          </div>

          <div>
            <label htmlFor="art-local" className={labelCls}>
              Local de atuação
            </label>
            <input
              id="art-local"
              type="text"
              value={form.localAtuacao}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, localAtuacao: e.target.value }))
              }
              placeholder="Só quando diferente do endereço do cliente"
              className={inputCls}
            />
          </div>

          {/* Vigência */}
          {isEmissaoDocumento ? (
            <p className="text-sm text-[#6E5E52] rounded-md bg-[#4A7A60] border border-[#4A7A60] px-3 py-2">
              ART de emissão de documento — sem vigência (art. 10, §2º).
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="art-data-inicio" className={labelCls}>
                  Início da vigência
                </label>
                <input
                  id="art-data-inicio"
                  type="text"
                  inputMode="numeric"
                  placeholder="DD/MM/AAAA"
                  value={datasBR.dataInicio}
                  onChange={(e) => handleDataChange('dataInicio', e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="art-data-validade" className={labelCls}>
                  Fim da vigência
                </label>
                <input
                  id="art-data-validade"
                  type="text"
                  inputMode="numeric"
                  placeholder="DD/MM/AAAA"
                  value={datasBR.dataValidade}
                  onChange={(e) => handleDataChange('dataValidade', e.target.value)}
                  className={inputCls}
                />
                <p className="text-xs text-[#8C7B6E] mt-1">
                  Vigência máxima de 12 meses (art. 10, §1º).
                </p>
              </div>

              <div>
                <label htmlFor="art-data-emissao" className={labelCls}>
                  Data de emissão
                </label>
                <input
                  id="art-data-emissao"
                  type="text"
                  inputMode="numeric"
                  placeholder="DD/MM/AAAA"
                  value={datasBR.dataEmissao}
                  onChange={(e) => handleDataChange('dataEmissao', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {isEmissaoDocumento && (
            <div>
              <label htmlFor="art-data-emissao-doc" className={labelCls}>
                Data de emissão
              </label>
              <input
                id="art-data-emissao-doc"
                  type="text"
                  inputMode="numeric"
                  placeholder="DD/MM/AAAA"
                  value={datasBR.dataEmissao}
                  onChange={(e) => handleDataChange('dataEmissao', e.target.value)}
                className={inputCls}
              />
            </div>
          )}

            </>
          )}

          {passo === 2 && (
            <>
              {/* Passo 2 — Contrato e taxa (opcional) */}
              <p className="text-sm font-semibold text-[#1B3A2E]">
                Passo 2 — Contrato e taxa
              </p>
              {/* Contrato e taxa */}
          <div className="rounded-md border border-[#E8D5CC] bg-[#FAF7F1] p-4 space-y-4">
            <p className="text-sm font-medium text-[#1B3A2E]">Contrato e taxa</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="art-carga-horaria" className={labelCls}>
                  Carga horária
                </label>
                <input
                  id="art-carga-horaria"
                  type="text"
                  value={form.cargaHoraria}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, cargaHoraria: e.target.value }))
                  }
                  placeholder="Ex.: 20 h/semana"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="art-remuneracao" className={labelCls}>
                  Remuneração (R$)
                </label>
                <input
                  id="art-remuneracao"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={form.remuneracao}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, remuneracao: e.target.value }))
                  }
                  placeholder="Ex.: 1500,00"
                  className={inputCls}
                />
                <p className="text-xs text-[#8C7B6E] mt-1">
                  Só você vê este campo — não aparece na listagem de ARTs.
                </p>
              </div>

              <div>
                <label htmlFor="art-taxa-valor" className={labelCls}>
                  Valor da taxa (R$)
                </label>
                <input
                  id="art-taxa-valor"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={form.taxaValor}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, taxaValor: e.target.value }))
                  }
                  placeholder="Valor pago ao CRMV"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="art-taxa-status" className={labelCls}>
                  Status do boleto
                </label>
                <select
                  id="art-taxa-status"
                  value={form.taxaStatus}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      taxaStatus: e.target.value as '' | ArtTaxaStatus,
                    }))
                  }
                  className={inputCls}
                >
                  <option value="">Não informado</option>
                  {ART_TAXA_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {ART_TAXA_STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="art-taxa-pagamento" className={labelCls}>
                  Data do pagamento da taxa
                </label>
                <input
                  id="art-taxa-pagamento"
                  type="text"
                  inputMode="numeric"
                  placeholder="DD/MM/AAAA"
                  value={datasBR.taxaPagamentoEm}
                  onChange={(e) => handleDataChange('taxaPagamentoEm', e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="art-data-homologacao" className={labelCls}>
                  Data de homologação
                </label>
                <input
                  id="art-data-homologacao"
                  type="text"
                  inputMode="numeric"
                  placeholder="DD/MM/AAAA"
                  value={datasBR.dataHomologacao}
                  onChange={(e) => handleDataChange('dataHomologacao', e.target.value)}
                  className={inputCls}
                />
                <p className="text-xs text-[#8C7B6E] mt-1">
                  Homologação só após o pagamento da taxa (art. 15).
                </p>
              </div>
            </div>
          </div>

          {/* Status e baixa */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="art-status" className={labelCls}>
                Status
              </label>
              <select
                id="art-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value as ArtStatus }))
                }
                className={inputCls}
              >
                {ART_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>

            {isBaixa && (
              <>
                <div>
                  <label htmlFor="art-motivo-baixa" className={labelCls}>
                    Motivo da baixa <span className="text-[#8F2D2D]">*</span>
                  </label>
                  <select
                    id="art-motivo-baixa"
                    value={form.motivoBaixa}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        motivoBaixa: e.target.value as '' | ArtMotivoBaixa,
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="">Selecione o motivo</option>
                    {ART_MOTIVOS_BAIXA.map((m) => (
                      <option key={m} value={m}>
                        {ART_MOTIVO_BAIXA_LABEL[m]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="art-data-baixa" className={labelCls}>
                    Data da baixa <span className="text-[#8F2D2D]">*</span>
                  </label>
                  <input
                    id="art-data-baixa"
                  type="text"
                  inputMode="numeric"
                  placeholder="DD/MM/AAAA"
                  value={datasBR.dataBaixa}
                  onChange={(e) => handleDataChange('dataBaixa', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </>
            )}
          </div>

          {isBaixa && (
            <p className="text-sm text-[#8A5641] rounded-md bg-[#F6ECE6] border border-[#CDA08C] px-3 py-2">
              Lembrete: comunicar o encerramento ao CRMV-RS (art. 5º, V).
            </p>
          )}

          {/* PDF homologado vinculado */}
          <div>
            <label htmlFor="art-anexo" className={labelCls}>
              PDF homologado (anexo vinculado)
            </label>
            <div className="flex gap-2">
              <select
                id="art-anexo"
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

          <div>
            <label htmlFor="art-obs" className={labelCls}>
              Observações
            </label>
            <textarea
              id="art-obs"
              value={form.obs}
              onChange={(e) => setForm((prev) => ({ ...prev, obs: e.target.value }))}
              rows={3}
              placeholder="Observações sobre a ART."
              className={`${inputCls} leading-relaxed`}
            />
          </div>
            </>
          )}

          <div className="pt-4 border-t border-[#E8D5CC] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              Cancelar
            </button>
            {passo === 1 ? (
              <button
                type="button"
                onClick={handleAvancar}
                className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
              >
                Avançar
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setPasso(1)}
                  disabled={saving}
                  className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Registrar ART'}
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
