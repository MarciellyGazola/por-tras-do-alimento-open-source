import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  Link2,
  Link2Off,
  Search,
  Sparkles,
  Save,
} from 'lucide-react';
import type {
  Anexo,
  ChecklistItem,
  ChecklistStatus,
  Estab,
  OrigemTem,
} from '../types/domain';
import type { SaveChecklistItemParams } from '../services/repository';
import { montarPlanilhaChecklist } from '../services/planilhaLogic';
import {
  calcularProgressoChecklist,
  resumoCopiavelChecklist,
} from '../services/interacaoPlanilhas';
import { exportarPlanilhaXlsx, gerarBlobPlanilhaXlsx } from '../utils/exportarXlsx';
import { copiarTextoParaAreaTransferencia } from '../utils/copiarTexto';
import { DocumentoGeradoViewerModal } from './DocumentoGeradoViewerModal';
import { useDocumentoGeradoViewer } from '../hooks/useDocumentoGeradoViewer';
import { CAT_DOCS, suggestAnexoForChecklistItem } from '../utils/catDocs';
import {
  daysUntilValidade,
  describeDaysDelta,
  formatDateBR,
  getValidadeStatus,
  maskDateBR,
  parseDateBRToISO,
} from '../utils/date';
import { matchesAccentInsensitive } from '../utils/search';
import { ValidadeBadge } from './StatusText';

interface ClientChecklistPanelProps {
  client: Estab;
  anexos: Anexo[];
  checklist: ChecklistItem[];
  onSaveChecklistItem: (params: SaveChecklistItemParams) => Promise<void>;
  onOpenAnexo: (anexo: Anexo) => void;
}

type StatusFilter = 'todos' | ChecklistStatus;

export function ClientChecklistPanel({
  client,
  anexos,
  checklist,
  onSaveChecklistItem,
  onOpenAnexo,
}: ClientChecklistPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [savingKey, setSavingKey] = useState<string | null>(null);
  // Onda "planilhas como aplicativo": feedback imediato — o toque em
  // "Tem"/"Falta" marca na tela na hora (estado otimista) enquanto o
  // salvamento roda em segundo plano; quando o dado persistido chega,
  // o otimista é descartado. Se o salvamento falhar, volta ao anterior.
  const [otimista, setOtimista] = useState<Record<string, ChecklistStatus>>({});
  const [copiado, setCopiado] = useState(false);
  const [dateDrafts, setDateDrafts] = useState<Record<string, string>>({});
  const [dateErrors, setDateErrors] = useState<Record<string, string | null>>({});
  // Onda 3D — exportação .xlsx do checklist: erro amigável, sem travar
  // a tela quando a geração falha.
  const [exportError, setExportError] = useState<string | null>(null);
  // Onda do visualizador: a planilha gerada abre no próprio sistema
  // (DocumentoGeradoViewerModal, tipo 'planilha') — mesmo blob do
  // download; a URL é revogada ao fechar.
  const { viewer, abrirViewer, fecharViewer } = useDocumentoGeradoViewer();

  const clientAnexos = useMemo(
    () => anexos.filter((a) => a.estabId === client.id),
    [anexos, client.id]
  );

  const anexoById = useMemo(
    () => new Map(clientAnexos.map((a) => [a.id, a])),
    [clientAnexos]
  );

  const checklistByKey = useMemo(() => {
    const map = new Map<string, ChecklistItem>();
    for (const item of checklist) {
      if (item.estabId === client.id) {
        map.set(item.key, item);
      }
    }
    return map;
  }, [checklist, client.id]);

  // Status efetivo = persistido + marcação otimista (feedback imediato).
  const checklistEfetivo = useMemo(() => {
    const map = new Map(checklistByKey);
    for (const [key, status] of Object.entries(otimista)) {
      const atual = map.get(key);
      if (status === 'tem') {
        map.set(key, {
          ...(atual ?? {
            id: `otimista-${key}`,
            estabId: client.id,
            key,
            anexoId: null,
            validade: null,
            criadoEm: '',
            atualizadoEm: '',
          }),
          status,
          origemTem: 'confirmado_rt',
          temEm: new Date().toISOString(),
          temArquivoId: atual?.anexoId ?? null,
        });
      } else {
        map.set(key, {
          ...(atual ?? {
            id: `otimista-${key}`,
            estabId: client.id,
            key,
            anexoId: null,
            validade: null,
            criadoEm: '',
            atualizadoEm: '',
          }),
          status,
          origemTem: null,
          temEm: null,
          temArquivoId: null,
        });
      }
    }
    return map;
  }, [checklistByKey, otimista, client.id]);

  // Descarta o otimista assim que o dado persistido confirma a marcação.
  useEffect(() => {
    setOtimista((prev) => {
      const next = { ...prev };
      let mudou = false;
      for (const [key, status] of Object.entries(next)) {
        if ((checklistByKey.get(key)?.status ?? 'a_conferir') === status) {
          delete next[key];
          mudou = true;
        }
      }
      return mudou ? next : prev;
    });
  }, [checklistByKey]);

  const linkedAnexoIds = useMemo(() => {
    const set = new Set<string>();
    checklistEfetivo.forEach((item) => {
      if (item.anexoId) set.add(item.anexoId);
    });
    return set;
  }, [checklistEfetivo]);

  const stats = useMemo(() => {
    let falta = 0;
    let naCount = 0;
    let aConferir = 0;
    for (const doc of CAT_DOCS) {
      // Auditoria de UX (A1/A2): sem registro, o item NÃO foi avaliado
      // — "A conferir", nunca "Falta".
      const status = checklistEfetivo.get(doc.key)?.status ?? 'a_conferir';
      if (status === 'falta') falta += 1;
      else if (status === 'n.a.') naCount += 1;
      else if (status === 'a_conferir') aConferir += 1;
    }
    const progresso = calcularProgressoChecklist(
      CAT_DOCS.map((doc) => ({ status: checklistEfetivo.get(doc.key)?.status ?? 'a_conferir' })),
    );
    return {
      tem: progresso.tem,
      falta,
      na: naCount,
      aConferir,
      aplicaveis: progresso.aplicaveis,
      pct: progresso.pct,
      rotulo: progresso.rotulo,
    };
  }, [checklistEfetivo]);

  const titulosFaltando = useMemo(
    () =>
      CAT_DOCS.filter((doc) => (checklistEfetivo.get(doc.key)?.status ?? 'a_conferir') === 'falta').map(
        (doc) => doc.titulo,
      ),
    [checklistEfetivo],
  );

  const handleCopiarResumo = async () => {
    const texto = resumoCopiavelChecklist(client.nome, { tem: stats.tem, aplicaveis: stats.aplicaveis, pct: stats.pct, rotulo: stats.rotulo }, titulosFaltando);
    try {
      await copiarTextoParaAreaTransferencia(texto);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  };

  const visibleDocs = useMemo(() => {
    return CAT_DOCS.filter((doc) => {
      const current = checklistEfetivo.get(doc.key);
      const status: ChecklistStatus = current?.status ?? 'a_conferir';
      if (statusFilter !== 'todos' && status !== statusFilter) return false;
      const linkedAnexo = current?.anexoId ? anexoById.get(current.anexoId) : null;
      return matchesAccentInsensitive(searchQuery, [
        doc.titulo,
        doc.categoria,
        doc.pastaPadrao,
        linkedAnexo?.nome,
      ]);
    });
  }, [checklistEfetivo, statusFilter, searchQuery, anexoById]);

  // Onda 3D — monta a planilha do checklist do cliente com os dados
  // reais da tela: os 18 itens do CAT_DOCS — o item sem registro no
  // banco sai como 'a_conferir', igual ao padrão de exibição do painel
  // (`?? 'a_conferir'` acima). O objeto transitório só alimenta a planilha,
  // nunca é persistido. Exportar e visualizar usam a mesma montagem.
  const planilhaExportacao = () => {
    const itensExportacao: ChecklistItem[] = CAT_DOCS.map((doc) => {
      const atual = checklistByKey.get(doc.key);
      if (atual) return atual;
      return {
        id: `export-${doc.key}`,
        estabId: client.id,
        key: doc.key,
        status: 'a_conferir',
        anexoId: null,
        validade: null,
        origemTem: null,
        temEm: null,
        temArquivoId: null,
        criadoEm: '',
        atualizadoEm: '',
      };
    });
    return montarPlanilhaChecklist(client, itensExportacao);
  };

  const handleExportarXlsx = () => {
    setExportError(null);
    try {
      exportarPlanilhaXlsx(planilhaExportacao());
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o arquivo .xlsx.'
      );
    }
  };

  // Onda do visualizador: em vez de só baixar, abre a planilha gerada
  // no visualizador, no próprio sistema. O "Exportar .xlsx" continua.
  const handleVisualizarXlsx = () => {
    setExportError(null);
    try {
      const planilha = planilhaExportacao();
      const { blob, nomeArquivo } = gerarBlobPlanilhaXlsx(planilha);
      abrirViewer(blob, nomeArquivo, 'Checklist documental', 'planilha');
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o arquivo .xlsx.'
      );
    }
  };

  const persistItem = async (
    key: string,
    patch: Partial<{ status: ChecklistStatus; anexoId: string | null; validade: string | null }>
  ) => {
    if (savingKey === key) return;
    const current = checklistByKey.get(key);
    const nextStatus: ChecklistStatus = patch.status ?? current?.status ?? 'a_conferir';
    const nextAnexoId = patch.anexoId !== undefined ? patch.anexoId : (current?.anexoId ?? null);
    const nextValidade =
      patch.validade !== undefined ? patch.validade : (current?.validade ?? null);

    // Auditoria do "tem" (CONTRATO §3 regra 1): a marcação manual da RT
    // confirma o item — origem 'confirmado_rt', data de agora e o anexo
    // vinculado; ao sair de "tem", os campos são zerados; nas demais
    // edições (vínculo ou validade), a origem é preservada. O repositório
    // aplica a mesma regra quando os campos não são informados.
    let nextOrigemTem: OrigemTem | null = current?.origemTem ?? null;
    let nextTemEm: string | null = current?.temEm ?? null;
    let nextTemArquivoId: string | null = current?.temArquivoId ?? null;
    if (patch.status === 'tem') {
      nextOrigemTem = 'confirmado_rt';
      nextTemEm = new Date().toISOString();
      nextTemArquivoId = nextAnexoId;
    } else if (patch.status === 'falta' || patch.status === 'n.a.' || patch.status === 'a_conferir') {
      nextOrigemTem = null;
      nextTemEm = null;
      nextTemArquivoId = null;
    }

    setSavingKey(key);
    try {
      await onSaveChecklistItem({
        estabId: client.id,
        key,
        status: nextStatus,
        anexoId: nextAnexoId,
        validade: nextValidade,
        origemTem: nextOrigemTem,
        temEm: nextTemEm,
        temArquivoId: nextTemArquivoId,
      });
    } finally {
      setSavingKey(null);
    }
  };

  // Toque em "Tem"/"Falta": marca na tela na hora e salva em seguida.
  // Se o salvamento falhar, a marcação otimista é desfeita.
  const handleMarcarStatus = async (key: string, status: ChecklistStatus) => {
    setOtimista((prev) => ({ ...prev, [key]: status }));
    try {
      await persistItem(key, { status });
    } catch {
      setOtimista((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSaveValidade = async (key: string) => {
    const current = checklistByKey.get(key);
    const rawText =
      dateDrafts[key] !== undefined
        ? dateDrafts[key]
        : current?.validade
          ? formatDateBR(current.validade)
          : '';

    const parsed = parseDateBRToISO(rawText);
    if (parsed.error) {
      setDateErrors((prev) => ({ ...prev, [key]: parsed.error ?? null }));
      return;
    }

    setDateErrors((prev) => ({ ...prev, [key]: null }));
    await persistItem(key, { validade: parsed.iso });
    setDateDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  return (
    <section aria-label="Checklist documental completo (18 itens)" className="space-y-5">
      {/* Summary Header Strip */}
      <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-[#1B3A2E]">
            Checklist documental padrão ({CAT_DOCS.length} itens)
          </h2>
          <p className="text-xs text-[#6E5E52]">
            Marque Tem quando conferir o documento — o sistema sugere o arquivo
            correspondente para você confirmar.
          </p>
          <details className="text-xs text-[#6E5E52]">
            <summary className="cursor-pointer font-medium text-[#1B3A2E]">
              Saiba mais
            </summary>
            <p className="mt-1 leading-relaxed">
              O &ldquo;Tem&rdquo; pode vir da leitura do conteúdo do anexo (automático,
              com arquivo de origem e data para auditoria) ou da confirmação manual
              da RT. Sugestões por nome de arquivo apenas auxiliam no vínculo do
              anexo e nunca marcam &ldquo;Tem&rdquo; automaticamente.
            </p>
          </details>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums shrink-0">
          <span className="px-2.5 py-1 rounded bg-[#4A7A60] text-[#FAF7F1] font-medium">
            {stats.tem} tem
          </span>
          <span className="px-2.5 py-1 rounded bg-[#EFE4D6] text-[#5C4F44] font-medium">
            {stats.aConferir} a conferir
          </span>
          <span className="px-2.5 py-1 rounded bg-[#F6ECE6] text-[#8A5641] font-medium">
            {stats.falta} falta{stats.falta === 1 ? '' : 'm'}
          </span>
          <span className="px-2.5 py-1 rounded bg-[#EFE4D6] text-[#5C4F44] font-medium">
            {stats.na} N.A.
          </span>
          <span className="font-semibold text-[#1B3A2E]">{stats.rotulo}</span>
          <button
            type="button"
            onClick={() => void handleCopiarResumo()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
          >
            {copiado ? <Check className="w-3.5 h-3.5 text-[#4A7A60]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiado ? 'Resumo copiado ✓' : 'Copiar resumo'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportarXlsx}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar .xlsx</span>
          </button>
          <button
            type="button"
            onClick={handleVisualizarXlsx}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Visualizar</span>
          </button>
          {exportError && (
            <span role="alert" className="text-xs text-[#8F2D2D] font-normal">
              {exportError}
            </span>
          )}
        </div>
      </div>

      {/* Barra de progresso do checklist ("x de y com tem"). */}
      <div className="px-1">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#1B3A2E]">{stats.rotulo}</span>
          <span className="tabular-nums font-semibold text-[#1B3A2E]">{stats.pct}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Progresso do checklist documental"
          aria-valuenow={stats.pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-1 h-2.5 rounded-full bg-[#EFE4D6] overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-[#4A7A60] transition-all"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filtrar itens do checklist por situação"
          className="inline-flex rounded-md border border-[#CDA08C] bg-[#FAF7F1] p-0.5 self-start"
        >
          {(
            [
              { id: 'todos', label: `Todos (${CAT_DOCS.length})` },
              { id: 'a_conferir', label: `A conferir (${stats.aConferir})` },
              { id: 'falta', label: `Falta (${stats.falta})` },
              { id: 'tem', label: `Tem (${stats.tem})` },
              { id: 'n.a.', label: `N.A. (${stats.na})` },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1B3A2E] text-[#FAF7F1]'
                    : 'text-[#5C4F44] hover:text-[#1B3A2E]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-[#8C7B6E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="checklist-search" className="sr-only">
            Buscar item do checklist
          </label>
          <input
            id="checklist-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar item ou categoria..."
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/75"
          />
        </div>
      </div>

      {/* 18-item Checklist List */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {visibleDocs.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6E5E52]">
            Nenhum item do checklist corresponde ao filtro atual.
          </div>
        ) : (
          visibleDocs.map((doc) => {
            const current = checklistEfetivo.get(doc.key);
            const status: ChecklistStatus = current?.status ?? 'a_conferir';
            const linkedAnexo = current?.anexoId ? anexoById.get(current.anexoId) ?? null : null;
            const suggestedAnexo =
              !linkedAnexo && status !== 'n.a.'
                ? suggestAnexoForChecklistItem(doc, clientAnexos, linkedAnexoIds)
                : null;
            const isSaving = savingKey === doc.key;

            const validadeISO = current?.validade ?? null;
            const validadeStatus = getValidadeStatus(validadeISO);
            const daysDelta = daysUntilValidade(validadeISO);
            const savedValidadeBR = validadeISO ? formatDateBR(validadeISO) : '';
            const draftValidade =
              dateDrafts[doc.key] !== undefined ? dateDrafts[doc.key] : savedValidadeBR;
            const dateDirty =
              dateDrafts[doc.key] !== undefined && dateDrafts[doc.key] !== savedValidadeBR;
            const dateError = dateErrors[doc.key];

            return (
              <div
                key={doc.key}
                data-checklist-key={doc.key}
                className={`p-4 space-y-3 transition-colors ${
                  status === 'tem' ? 'bg-[#EFF5F0] hover:bg-[#E9F1EA]' : 'hover:bg-[#FAF7F1]/60'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  {/* Title & Category */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold tabular-nums text-[#B07A63]">
                        {String(doc.ordem).padStart(2, '0')}
                      </span>
                      <h3 className="text-lg font-semibold text-[#1A1A18]">{doc.titulo}</h3>
                      {validadeISO && status !== 'n.a.' && (
                        <ValidadeBadge
                          status={validadeStatus}
                          detailText={describeDaysDelta(daysDelta)}
                        />
                      )}
                      {/* Distinção visual do "tem" (CONTRATO §3 regra 1). */}
                      {status === 'tem' && (
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${
                            current?.origemTem === 'automatico'
                              ? 'bg-[#EFE4D6] text-[#8A5641]'
                              : 'bg-[#4A7A60] text-[#FAF7F1]'
                          }`}
                        >
                          {current?.origemTem === 'automatico'
                            ? 'Tem (automático)'
                            : 'Tem (confirmado pela RT)'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#8C7B6E]">
                      {doc.categoria} · Pasta sugerida: {doc.pastaPadrao}
                    </p>
                    {/* Origem do "tem" para auditoria — sempre junto ao
                      selo (auditoria de UX, A1): nunca "Tem" sem dizer de
                      onde veio. */}
                    {status === 'tem' && (
                      <p className="text-xs text-[#8C7B6E]">
                        {current?.temArquivoId ? (
                          <>
                            Tem — arquivo{' '}
                            {anexoById.get(current.temArquivoId)?.nome ?? 'anexo removido'}
                            {validadeISO
                              ? `, validade ${formatDateBR(validadeISO)}`
                              : ', sem validade registrada'}
                          </>
                        ) : current?.temEm ? (
                          <>Tem — confirmado por você em {formatDateBR(current.temEm)}</>
                        ) : (
                          <span className="text-[#8A5641] font-medium">
                            Tem — origem não registrada: confira o documento
                            antes de usar
                          </span>
                        )}
                      </p>
                    )}
                    {/* ASO é dado sensível (DECISOES-ONDA2 §29 Q8): nunca automática. */}
                    {doc.key === 'aso_manipuladores' && (
                      <p className="inline-flex items-start gap-1.5 rounded border border-[#CDA08C] bg-[#F6ECE6] px-2 py-1 text-xs text-[#8A5641]">
                        Dado sensível — ASOs nunca são classificadas automaticamente; só a RT
                        marca.
                      </p>
                    )}
                  </div>

                  {/* Cartões tocáveis: botões grandes "Tem" / "Falta" — um
                      toque marca, com feedback imediato (estado otimista).
                      "A conferir" e "N.A." seguem como opções secundárias,
                      menores (auditoria de UX, A2: "Falta" é só para o
                      documento confirmado como ausente/vencido). */}
                  <div className="shrink-0 self-start space-y-1">
                    <div
                      role="group"
                      aria-label={`Situação de ${doc.titulo}`}
                      className="inline-flex rounded-lg border border-[#CDA08C] bg-[#FAF7F1] p-1 gap-1"
                    >
                      {(
                        [
                          { id: 'tem', label: 'Tem', activeCls: 'bg-[#2F5240] text-[#FAF7F1]' },
                          { id: 'falta', label: 'Falta', activeCls: 'bg-[#B07A63] text-[#FAF7F1]' },
                        ] as const
                      ).map((opt) => {
                        const active = status === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={isSaving}
                            aria-pressed={active}
                            onClick={() => {
                              if (status !== opt.id) {
                                void handleMarcarStatus(doc.key, opt.id);
                              }
                            }}
                            className={`min-w-[76px] px-4 py-2.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap disabled:opacity-50 ${
                              active
                                ? opt.activeCls
                                : 'text-[#5C4F44] hover:text-[#1B3A2E] hover:bg-[#EFE4D6]'
                            }`}
                          >
                            {active && opt.id === 'tem' && (
                              <Check className="w-4 h-4 inline mr-1 -mt-0.5" />
                            )}
                            {opt.label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        disabled={isSaving}
                        aria-pressed={status === 'a_conferir'}
                        onClick={() => {
                          if (status !== 'a_conferir') {
                            void handleMarcarStatus(doc.key, 'a_conferir');
                          }
                        }}
                        className={`px-3 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-50 ${
                          status === 'a_conferir'
                            ? 'bg-[#6E5E52] text-[#FAF7F1]'
                            : 'text-[#5C4F44] hover:text-[#1B3A2E] hover:bg-[#EFE4D6]'
                        }`}
                      >
                        A conferir
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        aria-pressed={status === 'n.a.'}
                        onClick={() => {
                          if (status !== 'n.a.') {
                            void handleMarcarStatus(doc.key, 'n.a.');
                          }
                        }}
                        className={`px-3 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-50 ${
                          status === 'n.a.'
                            ? 'bg-[#6E5E52] text-[#FAF7F1]'
                            : 'text-[#5C4F44] hover:text-[#1B3A2E] hover:bg-[#EFE4D6]'
                        }`}
                      >
                        N.A.
                      </button>
                    </div>
                    {isSaving && (
                      <p aria-live="polite" className="text-[11px] text-[#8C7B6E] text-center">
                        Salvando…
                      </p>
                    )}
                  </div>
                </div>

                {/* Linked Attachment + Validade Row */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1 items-start">
                  {/* Attachment Link Selector */}
                  <div className="md:col-span-7 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={`chk-anexo-${doc.key}`}
                        className="text-xs text-[#6E5E52] inline-flex items-center gap-1"
                      >
                        <Link2 className="w-3.5 h-3.5 text-[#B07A63]" />
                        <span>Anexo vinculado:</span>
                      </label>

                      <select
                        id={`chk-anexo-${doc.key}`}
                        value={linkedAnexo?.id ?? ''}
                        disabled={isSaving}
                        onChange={(e) => {
                          const nextAnexoId = e.target.value || null;
                          // NEVER change status automatically when linking/unlinking an attachment!
                          void persistItem(doc.key, { anexoId: nextAnexoId });
                        }}
                        className="flex-1 min-w-[200px] px-2.5 py-1.5 text-xs rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] disabled:opacity-50"
                      >
                        <option value="">Nenhum anexo vinculado</option>
                        {clientAnexos.map((anexo) => (
                          <option key={anexo.id} value={anexo.id}>
                            {anexo.nome} ({anexo.pasta})
                          </option>
                        ))}
                      </select>

                      {linkedAnexo && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenAnexo(linkedAnexo)}
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs rounded border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Abrir</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => void persistItem(doc.key, { anexoId: null })}
                            aria-label={`Desvincular anexo de ${doc.titulo}`}
                            title={`Desvincular anexo de ${doc.titulo}`}
                            className="p-1.5 rounded border border-[#E8D5CC] text-[#8C7B6E] hover:text-[#8F2D2D] hover:bg-[#F7E8E6]"
                          >
                            <Link2Off className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>

                    {/* Pure Filename Suggestion (NEVER auto-marks "tem") */}
                    {suggestedAnexo && (
                      <div className="p-2.5 rounded-md bg-[#EFE4D6]/65 border border-[#CDA08C] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-start gap-1.5 min-w-0 flex-1 text-[#5C4F44]">
                          <Sparkles className="w-3.5 h-3.5 text-[#B07A63] shrink-0 mt-0.5" />
                          <span className="break-all">
                            Sugestão pelo nome do arquivo:{' '}
                            <strong className="text-[#1B3A2E]">{suggestedAnexo.nome}</strong>
                            <span className="text-[#8C7B6E]">
                              {' '}
                              (vincular não marca &ldquo;Tem&rdquo; sozinho)
                            </span>
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => {
                            // Explicitly preserves current status; ONLY links anexoId
                            void persistItem(doc.key, { anexoId: suggestedAnexo.id });
                          }}
                          className="px-2.5 py-1 rounded bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] font-medium whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          Vincular sugestão
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Validade DD/MM/AAAA */}
                  <div className="md:col-span-5">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`chk-val-${doc.key}`}
                        className="text-xs text-[#6E5E52] whitespace-nowrap"
                      >
                        Validade:
                      </label>
                      <input
                        id={`chk-val-${doc.key}`}
                        type="text"
                        inputMode="numeric"
                        value={draftValidade}
                        disabled={isSaving || status === 'n.a.'}
                        onChange={(e) => {
                          setDateDrafts((prev) => ({
                            ...prev,
                            [doc.key]: maskDateBR(e.target.value),
                          }));
                          setDateErrors((prev) => ({ ...prev, [doc.key]: null }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && dateDirty) {
                            e.preventDefault();
                            void handleSaveValidade(doc.key);
                          }
                        }}
                        placeholder="DD/MM/AAAA"
                        className="w-32 px-2.5 py-1.5 text-xs tabular-nums rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 disabled:opacity-50"
                      />
                      {dateDirty && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleSaveValidade(doc.key)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap disabled:opacity-50"
                        >
                          <Save className="w-3 h-3" />
                          <span>Salvar</span>
                        </button>
                      )}
                    </div>
                    {dateError && (
                      <p className="mt-1 text-xs text-[#8F2D2D]">{dateError}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Onda do visualizador: a planilha gerada abre no próprio sistema. */}
      <DocumentoGeradoViewerModal
        open={viewer !== null}
        titulo={viewer?.titulo ?? 'Checklist documental'}
        blobUrl={viewer?.blobUrl ?? null}
        fileName={viewer?.fileName ?? ''}
        tipo="planilha"
        onClose={fecharViewer}
      />
    </section>
  );
}
