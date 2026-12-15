import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Archive,
  RotateCcw,
  Upload,
  Folder,
  FileText,
  Image as ImageIcon,
  Eye,
  Sparkles,
  Trash2,
  Search,
  ClipboardList,
  ClipboardCheck,
  FolderOpen,
  Wallet,
  Plus,
} from 'lucide-react';
import {
  PASTAS_ANEXOS,
  type Anexo,
  type Caso,
  type ChecklistItem,
  type Doc,
  type Estab,
  type Financeiro,
  type Modelo,
  OPERACAO_TIPO_LABEL,
  type OperacaoRegistro,
  type TempReferenciaLocal,
  type VerificacaoEficacia,
  type Visita,
  type VisitaNc,
} from '../types/domain';
import type { SaveChecklistItemParams } from '../services/repository';
import { CAT_DOCS } from '../utils/catDocs';
import {
  daysUntilValidade,
  describeDaysDelta,
  formatDateBR,
  getValidadeStatus,
} from '../utils/date';
import { formatBytes } from '../utils/format';
import { formatarValorBRL } from '../services/financeiroLogic';
import { matchesAccentInsensitive } from '../utils/search';
import { ArquivadoBadge, SituacaoLabel, ValidadeBadge } from '../components/StatusText';
import { AnexoUploadModal } from '../components/AnexoUploadModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ClientChecklistPanel } from '../components/ClientChecklistPanel';
import { CadeiaDocumentalPanel } from '../components/CadeiaDocumentalPanel';
import { calcularProgressoChecklist } from '../services/interacaoPlanilhas';
import { ClientVisitasPanel } from '../components/ClientVisitasPanel';
import { LicoesClienteSection } from '../components/LicoesAprendidas';
import {
  alertasCadastro,
  formatarCnae,
  participantesTreinamento,
  pendenciasCadastro,
} from '../services/dossieLogic';
import { alertasMockRecall, alertasOperacao } from '../services/operacaoLogic';
import { alertasFilaPos87 } from '../services/filaPos87Logic';
import { toISODateLocal } from '../utils/date';

// §76 (A8): dossiê do cliente em abas. 'anexos'/'checklist' seguem
// aceitos como entrada (links antigos) e caem em Documentos.
export type ClientDetailTab =
  | 'resumo'
  | 'visitas'
  | 'documentos'
  | 'operacao'
  | 'financeiro'
  | 'treinamentos'
  | 'anexos'
  | 'checklist';

interface ClienteDetailPageProps {
  client: Estab;
  anexos: Anexo[];
  checklist: ChecklistItem[];
  visitas: Visita[];
  initialTab?: ClientDetailTab;
  onBack: () => void;
  onEditClient: (client: Estab) => void;
  onToggleArchive: (client: Estab, arquivado: boolean) => Promise<void>;
  onUploadAnexo: (payload: {
    estabId: string;
    pasta: string;
    nome: string;
    validade: string | null;
    obs: string | null;
    file: File;
  }) => Promise<void>;
  onOpenAnexo: (anexo: Anexo) => void;
  onDeleteAnexo: (anexo: Anexo) => Promise<void>;
  onClassificarAnexo: (anexo: Anexo) => Promise<void>;
  // Ids dos anexos em classificação automática (em segundo plano, logo
  // após o upload): a linha exibe "Classificando automaticamente…" e o
  // botão manual fica desabilitado enquanto o id estiver aqui.
  classificandoIds: ReadonlySet<string>;
  onSaveChecklistItem: (params: SaveChecklistItemParams) => Promise<void>;
  // Onda "planilhas como aplicativo": referências cadastradas
  // (denominador do progresso do dia no painel de visitas).
  referenciasTemperatura?: TempReferenciaLocal[];
  onNewVisita: (estabId: string) => void;
  onEditVisita: (visita: Visita) => void;
  onDeleteVisita: (visita: Visita) => Promise<void>;
  onGenerateVisitaPdf: (visita: Visita, estab: Estab) => void;
  onOpenPacotePosVisita?: (visita: Visita) => void;
  // Aba Financeiro (auditoria de UX, A9): lançamentos do cliente.
  financeiro: Financeiro[];
  onNewLancamento: (estabId: string) => void;
  onEditLancamento: (lancamento: Financeiro) => void;
  onVerRecibo: (lancamento: Financeiro) => void;
  onOpenFinanceiro: () => void;
  // Onda §59 — RNC inteligente: casos globais + verificações de
  // eficácia alimentam a seção "Lições deste cliente" na aba visitas.
  casos?: Caso[];
  verificacoesEficacia?: VerificacaoEficacia[];
  onOpenRnc?: (visita: Visita, nc: VisitaNc) => void;
  // §76 dossiê: operação/treinamentos do cliente (mesma coleção da
  // página Operação, filtrada — sem duplicar fonte de verdade) e
  // links para as páginas plenas.
  operacao?: OperacaoRegistro[];
  onOpenOperacao?: () => void;
  onOpenDocumentos?: () => void;
  onOpenModelos?: () => void;
  // §81 (frente C): cadeia documental — docs/modelos alimentam estado,
  // fila de pedidos e geração de rascunho (nada grava/finaliza).
  docs?: Doc[];
  modelos?: Modelo[];
}

export function ClienteDetailPage({
  client,
  anexos,
  checklist,
  visitas,
  initialTab = 'anexos',
  onBack,
  onEditClient,
  onToggleArchive,
  onUploadAnexo,
  onOpenAnexo,
  onDeleteAnexo,
  onClassificarAnexo,
  classificandoIds,
  onSaveChecklistItem,
  referenciasTemperatura,
  onNewVisita,
  onEditVisita,
  onDeleteVisita,
  onGenerateVisitaPdf,
  onOpenPacotePosVisita,
  financeiro,
  onNewLancamento,
  onEditLancamento,
  onVerRecibo,
  onOpenFinanceiro,
  casos,
  verificacoesEficacia,
  onOpenRnc,
  operacao,
  onOpenOperacao,
  onOpenDocumentos,
  onOpenModelos,
  docs,
  modelos,
}: ClienteDetailPageProps) {
  const normalizarAba = (t: ClientDetailTab): ClientDetailTab =>
    t === 'anexos' || t === 'checklist' ? 'documentos' : t;
  const [activeTab, setActiveTab] = useState<ClientDetailTab>(normalizarAba(initialTab));
  const [docSubTab, setDocSubTab] = useState<'anexos' | 'checklist' | 'cadeia'>(
    initialTab === 'checklist' ? 'checklist' : 'anexos'
  );
  const [selectedPasta, setSelectedPasta] = useState<string>('__todas__');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Anexo | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Classificação de conteúdo (CONTRATO §3 regra 1): um anexo por vez,
  // com o botão desabilitado durante a leitura (§4: sem duplo envio).
  const [classificandoId, setClassificandoId] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(normalizarAba(initialTab));
    if (initialTab === 'anexos' || initialTab === 'checklist')
      setDocSubTab(initialTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.id, initialTab]);

  const clientAnexos = useMemo(
    () => anexos.filter((a) => a.estabId === client.id),
    [anexos, client.id]
  );

  const clientVisitasCount = useMemo(
    () => visitas.filter((v) => v.estabId === client.id).length,
    [visitas, client.id]
  );

  const clientFinanceiro = useMemo(
    () => financeiro.filter((l) => l.estabId === client.id),
    [financeiro, client.id]
  );

  // §76 dossiê: derivados (nada duplicado — mesmas coleções).
  const hojeISO = toISODateLocal(new Date());
  const operacaoCliente = useMemo(
    () => (operacao ?? []).filter((r) => r.estabId === client.id && r.ativo),
    [operacao, client.id]
  );
  const treinamentosCliente = operacaoCliente.filter(
    (r) => r.tipo === 'treinamento-ministrado'
  );
  const alertasCliente = useMemo(
    () => [
      ...alertasCadastro([client], hojeISO).map((a) => ({
        chave: `cad-${a.estabId}`,
        texto: `${a.item} — ${a.estado === 'vencido' ? `vencido há ${Math.abs(a.dias)} dia(s)` : `vence em ${a.dias} dia(s)`} (${formatDateBR(a.data)})`,
      })),
      ...[...alertasOperacao(operacaoCliente, hojeISO), ...alertasMockRecall(operacaoCliente, hojeISO), ...alertasFilaPos87(operacaoCliente, hojeISO)].map(
        (a) => ({
          chave: `op-${a.registroId}-${a.item}`,
          texto: `${a.item} — ${a.titulo}: ${a.estado === 'vencido' ? `vencido há ${Math.abs(a.dias)} dia(s)` : `vence em ${a.dias} dia(s)`} (${formatDateBR(a.data)})`,
        })
      ),
    ],
    [client, operacaoCliente, hojeISO]
  );
  const ncsCliente = useMemo(
    () =>
      visitas
        .filter((v) => v.estabId === client.id)
        .reduce((soma, v) => soma + v.ncs.length, 0),
    [visitas, client.id]
  );
  const pendencias = pendenciasCadastro(client);

  const financeiroTotais = useMemo(() => {
    let aReceberAberto = 0;
    let aPagarAberto = 0;
    let recebido = 0;
    let pago = 0;
    for (const l of clientFinanceiro) {
      if (l.tipo === 'receber') {
        if (l.pago) recebido += l.valor;
        else aReceberAberto += l.valor;
      } else {
        if (l.pago) pago += l.valor;
        else aPagarAberto += l.valor;
      }
    }
    return { aReceberAberto, aPagarAberto, recebido, pago };
  }, [clientFinanceiro]);

  // Auditoria de UX (A2/C5): o selo mostra "tem de aplicáveis"
  // (N.A. fora do denominador) — sem registro, o item é "A conferir",
  // nunca "Falta".
  const checklistProgresso = useMemo(() => {
    const byKey = new Map(
      checklist.filter((c) => c.estabId === client.id).map((c) => [c.key, c.status])
    );
    return calcularProgressoChecklist(
      CAT_DOCS.map((d) => ({ status: byKey.get(d.key) ?? 'a_conferir' }))
    );
  }, [checklist, client.id]);

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of PASTAS_ANEXOS) counts.set(p, 0);
    for (const a of clientAnexos) {
      counts.set(a.pasta, (counts.get(a.pasta) ?? 0) + 1);
    }
    return counts;
  }, [clientAnexos]);

  const extraFolders = useMemo(() => {
    const standard = new Set<string>(PASTAS_ANEXOS);
    const extras = new Set<string>();
    for (const a of clientAnexos) {
      if (!standard.has(a.pasta)) extras.add(a.pasta);
    }
    return Array.from(extras);
  }, [clientAnexos]);

  const visibleAnexos = useMemo(() => {
    return clientAnexos.filter((a) => {
      if (selectedPasta !== '__todas__' && a.pasta !== selectedPasta) return false;
      return matchesAccentInsensitive(searchQuery, [a.nome, a.pasta, a.obs]);
    });
  }, [clientAnexos, selectedPasta, searchQuery]);

  const handleConfirmArchive = async () => {
    if (archiving) return;
    setArchiving(true);
    try {
      await onToggleArchive(client, !client.arquivado);
      setArchiveConfirmOpen(false);
    } finally {
      setArchiving(false);
    }
  };

  const handleConfirmDeleteAnexo = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await onDeleteAnexo(deleteTarget);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleClassificarAnexo = async (anexo: Anexo) => {
    if (classificandoId || classificandoIds.has(anexo.id)) return;
    setClassificandoId(anexo.id);
    try {
      await onClassificarAnexo(anexo);
    } finally {
      setClassificandoId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb + Top Actions */}
      <div className="pb-6 border-b border-[#E8D5CC] space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C7B6E] hover:text-[#1B3A2E] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Voltar para Clientes</span>
        </button>

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-3xl font-semibold text-[#1B3A2E]">{client.nome}</h1>
              {client.arquivado && <ArquivadoBadge />}
            </div>

            {client.razao && <p className="text-sm text-[#6E5E52]">{client.razao}</p>}

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6E5E52]">
              <span>
                Estágio do trabalho: <SituacaoLabel situacao={client.situacao} />
              </span>
              {client.cnpj && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">CNPJ {client.cnpj}</span>
                </>
              )}
              {client.arquivado && client.arquivadoEm && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Arquivado em {formatDateBR(client.arquivadoEm)}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEditClient(client)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Editar ficha</span>
            </button>
            <button
              type="button"
              onClick={() => setArchiveConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#5C4F44] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap"
            >
              {client.arquivado ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reativar</span>
                </>
              ) : (
                <>
                  <Archive className="w-3.5 h-3.5" />
                  <span>Arquivar</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Enviar anexo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Registration Details Strip */}
      <section
        aria-label="Dados cadastrais do cliente"
        className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm"
      >
        <div>
          <p className="text-xs text-[#8C7B6E]">Segmento</p>
          <p className="mt-0.5 text-[#1A1A18]">{client.segmento ?? '—'}</p>
        </div>
        <div>
          <p className="text-xs text-[#8C7B6E]">Cidade / Endereço</p>
          <p className="mt-0.5 text-[#1A1A18]">
            {[client.cidade, client.endereco].filter(Boolean).join(' · ') || '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#8C7B6E]">Responsável no local</p>
          <p className="mt-0.5 text-[#1A1A18]">{client.responsavel ?? '—'}</p>
        </div>
        <div>
          <p className="text-xs text-[#8C7B6E]">Contato</p>
          <p className="mt-0.5 text-[#1A1A18] tabular-nums">{client.contato ?? '—'}</p>
        </div>
        {client.obs && (
          <div className="sm:col-span-2 lg:col-span-4 pt-3 border-t border-[#E8D5CC]">
            <p className="text-xs text-[#8C7B6E]">Observações técnicas</p>
            <p className="mt-1 text-sm text-[#4A433D] leading-relaxed">{client.obs}</p>
          </div>
        )}
      </section>

      {/* §76 (A8) Dossiê do cliente em abas */}
      <div
        role="tablist"
        aria-label="Dossiê do estabelecimento"
        className="flex gap-2 border-b border-[#E8D5CC] pb-3 overflow-x-auto"
      >
        {(
          [
            ['resumo', 'Resumo'],
            ['visitas', `Visitas/NCs (${clientVisitasCount})`],
            ['documentos', `Documentos/Modelos (${clientAnexos.length})`],
            ['operacao', `Operação (${operacaoCliente.length})`],
            ['financeiro', `Financeiro (${clientFinanceiro.length})`],
            ['treinamentos', `Treinamentos (${treinamentosCliente.length})`],
          ] as Array<[ClientDetailTab, string]>
        ).map(([aba, rotulo]) => (
          <button
            key={aba}
            type="button"
            role="tab"
            aria-selected={activeTab === aba}
            onClick={() => setActiveTab(aba)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === aba
                ? 'bg-[#1B3A2E] text-[#FAF7F1]'
                : 'bg-[#FAF7F1] border border-[#CDA08C] text-[#5C4F44] hover:bg-[#EFE4D6]'
            }`}
          >
            <span>{rotulo}</span>
          </button>
        ))}
      </div>

      {/* ABA Resumo: cadastro estruturado, alertas, vencimentos */}
      {activeTab === 'resumo' && (
        <section aria-label="Resumo do cliente" className="space-y-4">
          <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#8C7B6E]">Alvará sanitário</p>
              <p className="mt-0.5 text-[#1A1A18]">
                {client.alvaraNumero ?? '—'}
                {client.alvaraValidade
                  ? ` · validade ${formatDateBR(client.alvaraValidade)}`
                  : ''}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8C7B6E]">Registro de inspeção</p>
              <p className="mt-0.5 text-[#1A1A18]">
                {[client.inspecaoTipo, client.inspecaoNumero].filter(Boolean).join(' ') || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8C7B6E]">CNAE principal</p>
              <p className="mt-0.5 text-[#1A1A18] tabular-nums">
                {formatarCnae(client.cnaePrincipal) ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8C7B6E]">Responsável legal</p>
              <p className="mt-0.5 text-[#1A1A18]">{client.responsavelLegal ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs text-[#8C7B6E]">Visitas / NCs registradas</p>
              <p className="mt-0.5 text-[#1A1A18] tabular-nums">
                {clientVisitasCount} visita(s) · {ncsCliente} NC(s)
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8C7B6E]">Checklist documental</p>
              <p className="mt-0.5 text-[#1A1A18] tabular-nums">
                {checklistProgresso.tem} de {checklistProgresso.aplicaveis} itens
              </p>
            </div>
          </div>

          {pendencias.length > 0 && (
            <p className="p-3 rounded-lg border border-amber-300 bg-amber-50 text-sm text-amber-900">
              Cadastro estruturado incompleto — falta: {pendencias.join(', ')}.
              Preencher em &ldquo;Editar ficha&rdquo;.
            </p>
          )}

          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-4">
            <h3 className="text-base font-semibold text-[#1B3A2E]">
              Alertas e vencimentos ({alertasCliente.length})
            </h3>
            {alertasCliente.length === 0 ? (
              <p className="mt-1 text-sm text-[#8C7B6E]">
                Nada vencido ou vencendo (alvará, ASO, calibração, iscas,
                certificado de fornecedor em até 60 dias, lotes, mock recall;
                demais em 30 dias).
              </p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm text-[#8F2D2D]">
                {alertasCliente.map((a) => (
                  <li key={a.chave}>{a.texto}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* ABA Operação: registros §75 deste cliente (fonte única) */}
      {activeTab === 'operacao' && (
        <section aria-label="Operação do cliente" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-[#1B3A2E]">
              Manipuladores, instrumentos, lotes e fornecedores
            </h3>
            {onOpenOperacao && (
              <button
                type="button"
                onClick={onOpenOperacao}
                className="px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
              >
                Abrir página de Operação
              </button>
            )}
          </div>
          {operacaoCliente.filter((r) => r.tipo !== 'treinamento-ministrado').length === 0 ? (
            <p className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E] text-center">
              Nenhum registro operacional deste cliente ainda — cadastrar na
              página de Operação.
            </p>
          ) : (
            <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
              {operacaoCliente
                .filter((r) => r.tipo !== 'treinamento-ministrado')
                .map((r) => (
                  <div key={r.id} className="p-3 text-sm">
                    <span className="font-semibold text-[#1B3A2E]">{r.titulo}</span>{' '}
                    <span className="text-xs text-[#8C7B6E]">
                      {OPERACAO_TIPO_LABEL[r.tipo]}
                      {r.vencimento ? ` · vence ${formatDateBR(r.vencimento)}` : ''}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      {/* ABA Treinamentos ministrados pela RT neste cliente */}
      {activeTab === 'treinamentos' && (
        <section aria-label="Treinamentos ministrados" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-[#1B3A2E]">
              Cursos ministrados pela RT
            </h3>
            {onOpenOperacao && (
              <button
                type="button"
                onClick={onOpenOperacao}
                className="px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
              >
                Registrar / gerar certificados na Operação
              </button>
            )}
          </div>
          {treinamentosCliente.length === 0 ? (
            <p className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E] text-center">
              Nenhum treinamento ministrado registrado para este cliente.
            </p>
          ) : (
            <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
              {treinamentosCliente.map((r) => (
                <div key={r.id} className="p-3 text-sm">
                  <span className="font-semibold text-[#1B3A2E]">{r.titulo}</span>{' '}
                  <span className="text-xs text-[#8C7B6E]">
                    {participantesTreinamento(r.dados).length} participante(s)
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ABA Documentos/Modelos: anexos + checklist + links plenos */}
      {activeTab === 'documentos' && (
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['anexos', `Anexos (${clientAnexos.length})`],
              ['checklist', `Checklist (${checklistProgresso.tem} de ${checklistProgresso.aplicaveis})`],
              ['cadeia', 'Cadeia documental'],
            ] as Array<['anexos' | 'checklist' | 'cadeia', string]>
          ).map(([sub, rotulo]) => (
            <button
              key={sub}
              type="button"
              onClick={() => setDocSubTab(sub)}
              className={`px-3 py-1.5 text-sm font-medium rounded-full ${
                docSubTab === sub
                  ? 'bg-[#1B3A2E] text-[#FAF7F1]'
                  : 'bg-[#FAF7F1] border border-[#CDA08C] text-[#5C4F44]'
              }`}
            >
              {rotulo}
            </button>
          ))}
          {onOpenDocumentos && (
            <button type="button" onClick={onOpenDocumentos} className="px-3 py-1.5 text-sm rounded-full border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]">
              Documentos gerados
            </button>
          )}
          {onOpenModelos && (
            <button type="button" onClick={onOpenModelos} className="px-3 py-1.5 text-sm rounded-full border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]">
              Modelos
            </button>
          )}
        </div>
      )}
      {activeTab === 'documentos' && docSubTab === 'anexos' && (
        <section
          aria-label="Anexos e pastas documentais"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* Left Folder Tree (9 standard folders) */}
          <aside className="lg:col-span-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-3 space-y-1">
            <div className="px-2.5 py-2 border-b border-[#E8D5CC] mb-1">
              <h2 className="text-xl font-semibold text-[#1B3A2E]">Pastas de documentos</h2>
              <p className="text-xs text-[#8C7B6E]">9 pastas padrão da consultoria</p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedPasta('__todas__')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded text-left text-sm transition-colors ${
                selectedPasta === '__todas__'
                  ? 'bg-[#1B3A2E] text-[#FAF7F1] font-medium'
                  : 'text-[#1A1A18] hover:bg-[#EFE4D6]/60'
              }`}
            >
              <span className="truncate">Todas as pastas</span>
              <span className="text-xs tabular-nums opacity-85 ml-2 shrink-0">
                {clientAnexos.length}
              </span>
            </button>

            {PASTAS_ANEXOS.map((pasta) => {
              const count = folderCounts.get(pasta) ?? 0;
              const active = selectedPasta === pasta;
              return (
                <button
                  key={pasta}
                  type="button"
                  onClick={() => setSelectedPasta(pasta)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded text-left text-sm transition-colors ${
                    active
                      ? 'bg-[#1B3A2E] text-[#FAF7F1] font-medium'
                      : 'text-[#1A1A18] hover:bg-[#EFE4D6]/60'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Folder
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#CDA08C]' : 'text-[#B07A63]'
                      }`}
                    />
                    <span className="truncate">{pasta}</span>
                  </span>
                  <span className="text-xs tabular-nums opacity-85 ml-2 shrink-0">{count}</span>
                </button>
              );
            })}

            {extraFolders.map((pasta) => {
              const count = folderCounts.get(pasta) ?? 0;
              const active = selectedPasta === pasta;
              return (
                <button
                  key={pasta}
                  type="button"
                  onClick={() => setSelectedPasta(pasta)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded text-left text-sm transition-colors ${
                    active
                      ? 'bg-[#1B3A2E] text-[#FAF7F1] font-medium'
                      : 'text-[#1A1A18] hover:bg-[#EFE4D6]/60'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Folder className="w-3.5 h-3.5 shrink-0 text-[#8C7B6E]" />
                    <span className="truncate">{pasta}</span>
                  </span>
                  <span className="text-xs tabular-nums opacity-85 ml-2 shrink-0">{count}</span>
                </button>
              );
            })}
          </aside>

          {/* Right Document List */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-[#1B3A2E]">
                  {selectedPasta === '__todas__' ? 'Todos os anexos' : selectedPasta}
                </h2>
                <p className="text-xs text-[#8C7B6E] tabular-nums">
                  {visibleAnexos.length} arquivo{visibleAnexos.length === 1 ? '' : 's'}
                </p>
              </div>

              <div className="relative sm:w-64">
                <Search className="w-4 h-4 text-[#8C7B6E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <label htmlFor="cliente-anexos-search" className="sr-only">
                  Buscar anexos deste cliente
                </label>
                <input
                  id="cliente-anexos-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar anexos..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/75"
                />
              </div>
            </div>

            <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
              {visibleAnexos.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm font-medium text-[#1B3A2E]">
                    Nenhum anexo nesta pasta.
                  </p>
                  <p className="text-xs text-[#8C7B6E]">
                    Envie documentos PDF (até 50 MB) ou registros fotográficos (comprimidos
                    automaticamente no navegador).
                  </p>
                  <button
                    type="button"
                    onClick={() => setUploadOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Enviar primeiro anexo</span>
                  </button>
                </div>
              ) : (
                visibleAnexos.map((anexo) => {
                  const isPdf =
                    anexo.tipo === 'application/pdf' ||
                    anexo.nome.toLowerCase().endsWith('.pdf');
                  // Classificação em andamento: manual (classificandoId)
                  // ou automática em segundo plano (classificandoIds).
                  const isClassificando =
                    classificandoId === anexo.id || classificandoIds.has(anexo.id);
                  const isClassificandoAuto = classificandoIds.has(anexo.id);
                  const valStatus = getValidadeStatus(anexo.validade);
                  const daysDelta = daysUntilValidade(anexo.validade);

                  return (
                    <div
                      key={anexo.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF7F1]/70 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="mt-0.5 p-2 rounded bg-[#EFE4D6]/70 text-[#1B3A2E] shrink-0">
                          {isPdf ? (
                            <FileText className="w-4 h-4" />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-[#B07A63]" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onOpenAnexo(anexo)}
                            className="text-left text-sm font-semibold text-[#1A1A18] hover:text-[#1B3A2E] hover:underline truncate block max-w-full"
                          >
                            {anexo.nome}
                          </button>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8C7B6E]">
                            <span>{anexo.pasta}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatBytes(anexo.tamanho)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              Enviado em {formatDateBR(anexo.enviadoEm)}
                            </span>
                            {anexo.validade && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  Validade {formatDateBR(anexo.validade)}
                                </span>
                              </>
                            )}
                          </div>
                          {anexo.obs && (
                            <p className="mt-1 text-xs text-[#6E5E52] line-clamp-1">{anexo.obs}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {anexo.validade && (
                          <ValidadeBadge
                            status={valStatus}
                            detailText={describeDaysDelta(daysDelta)}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenAnexo(anexo)}
                          aria-label={`Visualizar ${anexo.nome}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Abrir</span>
                        </button>
                        <button
                          type="button"
                          disabled={isClassificando}
                          onClick={() => void handleClassificarAnexo(anexo)}
                          aria-label={`Classificar conteúdo de ${anexo.nome}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap disabled:opacity-50"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {isClassificandoAuto
                              ? 'Classificando automaticamente…'
                              : isClassificando
                                ? 'Lendo conteúdo…'
                                : 'Classificar conteúdo'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(anexo)}
                          aria-label={`Excluir anexo ${anexo.nome}`}
                          title={`Excluir anexo ${anexo.nome}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded border border-[#E8D5CC] text-[#8F2D2D] hover:border-[#D8B4B0] hover:bg-[#F7E8E6] transition-colors whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'documentos' && docSubTab === 'cadeia' && (
        <CadeiaDocumentalPanel
          client={client}
          checklist={checklist}
          anexos={anexos}
          docs={docs}
          modelos={modelos}
        />
      )}

      {activeTab === 'documentos' && docSubTab === 'checklist' && (
        <ClientChecklistPanel
          client={client}
          anexos={anexos}
          checklist={checklist}
          onSaveChecklistItem={onSaveChecklistItem}
          onOpenAnexo={onOpenAnexo}
        />
      )}

      {/* TAB 4: Financeiro do cliente (auditoria de UX, A9) */}
      {activeTab === 'financeiro' && (
        <section aria-label="Financeiro do cliente" className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">A receber em aberto</p>
              <p className="text-base font-semibold tabular-nums text-[#1B3A2E]">
                {formatarValorBRL(financeiroTotais.aReceberAberto)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">A pagar em aberto</p>
              <p className="text-base font-semibold tabular-nums text-[#1B3A2E]">
                {formatarValorBRL(financeiroTotais.aPagarAberto)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Recebido</p>
              <p className="text-base font-semibold tabular-nums text-[#4A7A60]">
                {formatarValorBRL(financeiroTotais.recebido)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Pago</p>
              <p className="text-base font-semibold tabular-nums text-[#1B3A2E]">
                {formatarValorBRL(financeiroTotais.pago)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-[#1B3A2E]">
              Lançamentos ({clientFinanceiro.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenFinanceiro}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
              >
                Abrir no Financeiro
              </button>
              <button
                type="button"
                onClick={() => onNewLancamento(client.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo lançamento</span>
              </button>
            </div>
          </div>

          {clientFinanceiro.length === 0 ? (
            <p className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E] text-center">
              Nenhum lançamento para este cliente. Use &ldquo;Novo
              lançamento&rdquo; — o cliente já vem fixo.
            </p>
          ) : (
            <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
              {clientFinanceiro.map((lancamento) => (
                <div
                  key={lancamento.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#1B3A2E]">
                        {lancamento.descricao}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${
                          lancamento.pago
                            ? 'bg-[#4A7A60] text-[#FAF7F1]'
                            : lancamento.tipo === 'receber'
                              ? 'bg-[#4A7A60] text-[#FAF7F1]'
                              : 'bg-[#F6ECE6] text-[#8A5641]'
                        }`}
                      >
                        {lancamento.pago
                          ? lancamento.tipo === 'receber'
                            ? 'Recebido'
                            : 'Pago'
                          : lancamento.tipo === 'receber'
                            ? 'A receber'
                            : 'A pagar'}
                      </span>
                      {lancamento.numero && (
                        <span className="text-xs font-medium text-[#1B3A2E]">
                          Recibo {lancamento.numero}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6E5E52] tabular-nums">
                      {formatarValorBRL(lancamento.valor)} · Vencimento:{' '}
                      {formatDateBR(lancamento.vencimento)}
                      {lancamento.pagoEm &&
                        ` · ${lancamento.tipo === 'receber' ? 'Recebido' : 'Pago'} em ${formatDateBR(lancamento.pagoEm)}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {lancamento.pago && lancamento.numero && (
                      <button
                        type="button"
                        onClick={() => onVerRecibo(lancamento)}
                        className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
                      >
                        Ver recibo
                      </button>
                    )}
                    {!lancamento.pago && (
                      <button
                        type="button"
                        onClick={() => onEditLancamento(lancamento)}
                        className="px-3 py-1.5 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
                      >
                        Editar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Client Technical Visits */}
      {activeTab === 'visitas' && (
        <div className="space-y-6">
          <ClientVisitasPanel
            client={client}
            visitas={visitas}
            referenciasTemperatura={referenciasTemperatura}
            onNewVisita={onNewVisita}
            onEditVisita={onEditVisita}
            onDeleteVisita={onDeleteVisita}
            onGeneratePdf={onGenerateVisitaPdf}
            onOpenPacotePosVisita={onOpenPacotePosVisita}
            onOpenRnc={onOpenRnc}
          />
          {/* Onda §59 — Lições deste cliente (aba visitas, abaixo do painel). */}
          <LicoesClienteSection
            clientNome={client.nome}
            casos={casos ?? []}
            verificacoes={verificacoesEficacia ?? []}
            visitas={visitas}
            estabId={client.id}
          />
        </div>
      )}

      <AnexoUploadModal
        open={uploadOpen}
        defaultPasta={
          selectedPasta === '__todas__' ? PASTAS_ANEXOS[0] : selectedPasta
        }
        estabNome={client.nome}
        onUpload={async (payload) => {
          await onUploadAnexo({
            estabId: client.id,
            ...payload,
          });
        }}
        onClose={() => setUploadOpen(false)}
      />

      <ConfirmDialog
        open={archiveConfirmOpen}
        title={
          client.arquivado
            ? `Reativar "${client.nome}"?`
            : `Arquivar "${client.nome}"?`
        }
        description={
          client.arquivado
            ? `O cliente retornará à lista de Ativos mantendo o estágio "${client.situacao}" e todos os anexos vinculados.`
            : `O cliente será movido para Arquivados mantendo o estágio "${client.situacao}" e preservando todos os anexos vinculados.`
        }
        confirmLabel={client.arquivado ? 'Reativar cliente' : 'Confirmar arquivamento'}
        loading={archiving}
        onConfirm={handleConfirmArchive}
        onCancel={() => !archiving && setArchiveConfirmOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir anexo permanentemente?"
        description={`Deseja remover "${deleteTarget?.nome ?? ''}" do acervo de ${client.nome}? Esta ação remove o arquivo do Storage e não pode ser desfeita.`}
        confirmLabel="Excluir anexo"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDeleteAnexo}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}
