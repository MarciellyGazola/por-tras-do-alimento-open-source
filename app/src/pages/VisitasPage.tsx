import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ClipboardCheck,
  Download,
  Edit3,
  Eye,
  FileText,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Thermometer,
  Trash2,
} from 'lucide-react';
import {
  VISITA_STATUSES,
  type Estab,
  type TempReferenciaLocal,
  type Visita,
} from '../types/domain';
import { formatDateBR } from '../utils/date';
import { matchesAccentInsensitive } from '../utils/search';
import { pluralizar } from '../utils/pluralizar';
import {
  contarNcs,
  getVisitaTempStatus,
  temReferenciaParaAvaliar,
} from '../utils/visitaRules';
import {
  gerarFaixaDias,
  progressoTemperaturasDia,
  resumoCopiavelTemperaturasDia,
} from '../services/interacaoPlanilhas';
import { FaixaDias } from '../components/FaixaDias';
import { montarPlanilhaTemperatura } from '../services/planilhaLogic';
import { exportarPlanilhaXlsx, gerarBlobPlanilhaXlsx } from '../utils/exportarXlsx';
import { DocumentoGeradoViewerModal } from '../components/DocumentoGeradoViewerModal';
import { useDocumentoGeradoViewer } from '../hooks/useDocumentoGeradoViewer';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { resumoPlanoAcao } from '../services/planoAcaoLogic';
import {
  formatarConformidadeChecklist,
  resumoAvaliacaoChecklist,
} from '../services/checklistSegmento';
import { compararComVisitaAnterior } from '../services/comparativoVisitaLogic';
import { rotuloAssinaturaVisita } from '../services/nc5w2hAssinaturaLogic';

interface VisitasPageProps {
  estabs: Estab[];
  visitas: Visita[];
  loading: boolean;
  visitasTableMissing?: boolean;
  referenciasTableMissing?: boolean;
  // Onda 3D — referências de temperatura cadastradas (para a planilha
  // de registro de temperatura em .xlsx); opcional para não quebrar
  // outros usos, se houver.
  referenciasTemperatura?: TempReferenciaLocal[];
  onRetryLoad?: () => void;
  onNewVisita: (estabId?: string) => void;
  onEditVisita: (visita: Visita) => void;
  onDeleteVisita: (visita: Visita) => Promise<void>;
  onGeneratePdf: (visita: Visita, estab: Estab) => void;
  onOpenPacotePosVisita?: (visita: Visita) => void;
  onOpenClient: (estabId: string) => void;
}

export function VisitasPage({
  estabs,
  visitas,
  loading,
  visitasTableMissing,
  referenciasTableMissing,
  referenciasTemperatura = [],
  onRetryLoad,
  onNewVisita,
  onEditVisita,
  onDeleteVisita,
  onGeneratePdf,
  onOpenPacotePosVisita,
  onOpenClient,
}: VisitasPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [clientFilter, setClientFilter] = useState('__todos__');
  const [statusFilter, setStatusFilter] = useState('__todos__');
  // Onda "planilhas como aplicativo": faixa de dias clicável (7 dias,
  // com HOJE) que filtra as visitas pelo dia e mostra o progresso
  // das medições daquele dia.
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null);
  const dias = useMemo(() => gerarFaixaDias(), []);
  const progressoDia = useMemo(
    () =>
      diaSelecionado
        ? progressoTemperaturasDia(visitas, diaSelecionado, referenciasTemperatura)
        : null,
    [visitas, diaSelecionado, referenciasTemperatura],
  );
  const resumoDia = diaSelecionado
    ? resumoCopiavelTemperaturasDia(visitas, diaSelecionado)
    : null;
  const [deleteTarget, setDeleteTarget] = useState<Visita | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Onda 3D — exportação .xlsx do registro de temperatura: erro
  // amigável, sem travar a tela quando a geração falha.
  const [exportError, setExportError] = useState<string | null>(null);
  // Onda do visualizador: a planilha gerada abre no próprio sistema
  // (DocumentoGeradoViewerModal, tipo 'planilha') — mesmo blob do
  // download; a URL é revogada ao fechar.
  const { viewer, abrirViewer, fecharViewer } = useDocumentoGeradoViewer();

  // Onda 3D — exporta a planilha de registro de temperatura (tabela
  // das referências cadastradas + linhas em branco para preenchimento
  // manual) com os dados reais da tela.
  const handleExportarTemperaturaXlsx = () => {
    setExportError(null);
    try {
      exportarPlanilhaXlsx(montarPlanilhaTemperatura(referenciasTemperatura));
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o arquivo .xlsx.'
      );
    }
  };

  // Onda do visualizador: em vez de só baixar, abre a planilha gerada
  // no visualizador, no próprio sistema. O "Exportar temperaturas .xlsx"
  // continua.
  const handleVisualizarTemperaturaXlsx = () => {
    setExportError(null);
    try {
      const planilha = montarPlanilhaTemperatura(referenciasTemperatura);
      const { blob, nomeArquivo } = gerarBlobPlanilhaXlsx(planilha);
      abrirViewer(blob, nomeArquivo, 'Registro de temperatura', 'planilha');
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o arquivo .xlsx.'
      );
    }
  };

  const estabMap = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);

  const filteredVisitas = useMemo(() => {
    return visitas
      .filter((v) => {
        if (diaSelecionado && v.data !== diaSelecionado) return false;
        if (clientFilter !== '__todos__' && v.estabId !== clientFilter) return false;
        if (statusFilter !== '__todos__' && v.status !== statusFilter) return false;
        const cliente = estabMap.get(v.estabId);
        return matchesAccentInsensitive(searchQuery, [
          cliente?.nome,
          cliente?.cidade,
          v.tipo,
          v.status,
          v.obs,
          v.setores.join(' '),
          formatDateBR(v.data),
        ]);
      })
      .sort((a, b) => b.data.localeCompare(a.data));
  }, [visitas, diaSelecionado, clientFilter, statusFilter, searchQuery, estabMap]);

  const totalConcluidas = visitas.filter((v) => v.status === 'Concluída').length;
  const totalRascunhos = visitas.filter((v) => v.status === 'Rascunho').length;
  // Onda §62: recalcular com contarNcs — o visita.nc gravado pode
  // estar defasado em visitas legadas (bug 2×1×1, §61g).
  const totalNcs = visitas.reduce((acc, v) => acc + contarNcs(v), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Acompanhamento em Campo e Relatórios Técnicos
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Visitas técnicas</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Registre inspeções de Boas Práticas, temperaturas medidas por ponto e emita
            relatórios diagramados em PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportarTemperaturaXlsx}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Exportar temperaturas .xlsx</span>
          </button>
          <button
            type="button"
            onClick={handleVisualizarTemperaturaXlsx}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap shrink-0"
          >
            <Eye className="w-4 h-4" />
            <span>Visualizar temperaturas</span>
          </button>
          <button
            type="button"
            onClick={() => onNewVisita(clientFilter !== '__todos__' ? clientFilter : undefined)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nova visita técnica</span>
          </button>
        </div>
      </div>

      {exportError && (
        <p role="alert" className="text-sm text-[#8F2D2D]">
          {exportError}
        </p>
      )}

      {visitasTableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
            <div className="space-y-1">
              <p className="font-semibold text-[#1B3A2E]">
                Tabela &ldquo;visitas&rdquo; ainda não criada no Supabase
              </p>
              <p className="text-xs leading-relaxed">
                Execute o script incremental{' '}
                <code className="px-1 py-0.5 rounded bg-[#FAF7F1] text-[#1B3A2E]">
                  supabase/onda1_visitas.sql
                </code>{' '}
                no SQL Editor do Supabase (sem alterar as tabelas existentes) e clique em
                &ldquo;Tentar novamente&rdquo;.
              </p>
            </div>
          </div>
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Recarregando...' : 'Tentar novamente'}</span>
            </button>
          )}
        </div>
      )}

      {referenciasTableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
            <div className="space-y-1">
              <p className="font-semibold text-[#1B3A2E]">
                Tabela &ldquo;referencias_temperatura&rdquo; ainda não criada no Supabase
              </p>
              <p className="text-xs leading-relaxed">
                Execute o script incremental{' '}
                <code className="px-1 py-0.5 rounded bg-[#FAF7F1] text-[#1B3A2E]">
                  supabase/onda1_referencias_temperatura.sql
                </code>{' '}
                no SQL Editor do Supabase (sem alterar as tabelas existentes) e clique em
                &ldquo;Tentar novamente&rdquo;. Enquanto isso, as medições seguem operando em modo
                &ldquo;A conferir&rdquo;.
              </p>
            </div>
          </div>
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Recarregando...' : 'Tentar novamente'}</span>
            </button>
          )}
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
          <p className="text-xs text-[#8C7B6E]">Visitas concluídas</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#2F5240]">
            {totalConcluidas}
          </p>
        </div>
        <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
          <p className="text-xs text-[#8C7B6E]">Em rascunho</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#B07A63]">
            {totalRascunhos}
          </p>
        </div>
        <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
          <p className="text-xs text-[#8C7B6E]">NCs registradas</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#8F2D2D]">
            {totalNcs}
          </p>
        </div>
      </div>

      {/* Faixa de dias clicável + progresso do dia (planilhas como app). */}
      <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
        <FaixaDias
          dias={dias}
          selecionado={diaSelecionado}
          onSelecionar={setDiaSelecionado}
          progresso={progressoDia}
          resumoCopiavel={resumoDia}
        />
        {diaSelecionado && (
          <p className="mt-2 text-xs text-[#6E5E52]">
            Mostrando só as visitas de {formatDateBR(diaSelecionado)} — toque no dia de novo
            ou em &ldquo;Todos&rdquo; para voltar a ver tudo.
          </p>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#8C7B6E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="visitas-search" className="sr-only">
            Buscar visitas técnicas
          </label>
          <input
            id="visitas-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por cliente, tipo, setor ou observação..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/75"
          />
        </div>

        <div className="md:col-span-4">
          <label htmlFor="visitas-client-filter" className="sr-only">
            Filtrar por cliente
          </label>
          <select
            id="visitas-client-filter"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="__todos__">Todos os estabelecimentos</option>
            {estabs.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="visitas-status-filter" className="sr-only">
            Filtrar por status
          </label>
          <select
            id="visitas-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="__todos__">Todos os status</option>
            {VISITA_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Visits List */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando visitas técnicas...</div>
        ) : filteredVisitas.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhuma visita técnica encontrada.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Registre uma nova visita técnica ou ajuste os filtros acima.
            </p>
            <button
              type="button"
              onClick={() => onNewVisita()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Registrar visita</span>
            </button>
          </div>
        ) : (
          filteredVisitas.map((visita) => {
            const cliente = estabMap.get(visita.estabId);
            const ncsRegistradas = contarNcs(visita);
            const tempsFora = visita.temps.filter(
              (t) => getVisitaTempStatus(t) === 'nao_conforme'
            ).length;
            const tempsAConferir = visita.temps.filter(
              (t) =>
                getVisitaTempStatus(t) === 'a_conferir' && temReferenciaParaAvaliar(t)
            ).length;
            const tempsSemReferencia = visita.temps.filter(
              (t) =>
                getVisitaTempStatus(t) === 'a_conferir' && !temReferenciaParaAvaliar(t)
            ).length;
            // Recalculado dos itens (N/A fora do denominador) +
            // comparativo com a visita anterior concluída do cliente.
            const conformidade = formatarConformidadeChecklist(
              resumoAvaliacaoChecklist(visita.itens)
            );
            const comparativo = compararComVisitaAnterior(visita, visitas);
            return (
              <div
                key={visita.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => cliente && onOpenClient(cliente.id)}
                      className="text-base font-semibold text-[#1B3A2E] hover:underline text-left"
                    >
                      {cliente?.nome ?? 'Cliente não localizado'}
                    </button>
                    <span className="text-xs text-[#8C7B6E]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-[#1A1A18]">
                      {formatDateBR(visita.data)}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${
                        visita.status === 'Concluída'
                          ? 'bg-[#4A7A60] text-[#FAF7F1]'
                          : 'bg-[#F6ECE6] text-[#8A5641]'
                      }`}
                    >
                      {visita.status}
                    </span>
                    {visita.assinatura && (
                      <span
                        title={rotuloAssinaturaVisita(visita.assinatura)}
                        className={`text-xs px-2 py-0.5 rounded font-medium ${
                          visita.assinatura.situacao === 'assinada'
                            ? 'bg-[#EFE4D6] text-[#2F5240]'
                            : visita.assinatura.situacao === 'recusada'
                              ? 'bg-[#8F2D2D] text-[#FAF7F1]'
                              : 'bg-[#F6ECE6] text-[#8A5641]'
                        }`}
                      >
                        {visita.assinatura.situacao === 'assinada'
                          ? 'Assinada'
                          : visita.assinatura.situacao === 'recusada'
                            ? 'Assinatura recusada'
                            : 'Responsável ausente'}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52] tabular-nums">
                    <span className="font-medium text-[#5C4F44]">{visita.tipo}</span>
                    <span className="inline-flex items-center gap-1">
                      <ClipboardCheck className="w-3.5 h-3.5 text-[#4A7A60]" />
                      Conformidade: <strong>{conformidade}</strong>
                    </span>
                    <span>
                      {ncsRegistradas === 1 ? 'NC registrada' : 'NCs registradas'}:{' '}
                      <strong
                        className={ncsRegistradas > 0 ? 'text-[#8F2D2D]' : 'text-[#2F5240]'}
                      >
                        {ncsRegistradas}
                      </strong>
                    </span>
                    {visita.ncs.length > 0 &&
                      (() => {
                        const plano = resumoPlanoAcao([visita]);
                        return (
                          <span>
                            Plano: {plano.abertas} aberta(s) · {plano.verificadas}{' '}
                            verificada(s)
                            {plano.aguardandoVerificacao > 0 &&
                              ` · ${plano.aguardandoVerificacao} aguardando verificação`}
                            {plano.vencidas > 0 && (
                              <strong className="text-[#8F2D2D]">
                                {' '}
                                · {plano.vencidas} vencida(s)
                              </strong>
                            )}
                          </span>
                        );
                      })()}
                    <span className="inline-flex items-center gap-1">
                      <Thermometer className="w-3.5 h-3.5 text-[#B07A63]" />
                      {pluralizar(visita.temps.length, 'medição', 'medições')}
                      {tempsFora > 0 && (
                        <strong className="text-[#8F2D2D]">({tempsFora} fora)</strong>
                      )}
                      {tempsAConferir > 0 && (
                        <strong className="text-[#8A5641]">({tempsAConferir} a conferir)</strong>
                      )}
                      {tempsSemReferencia > 0 && (
                        <strong className="text-[#8C7B6E]">
                          ({tempsSemReferencia} sem referência)
                        </strong>
                      )}
                    </span>
                  </div>

                  {visita.obs && (
                    <p className="text-xs text-[#6E5E52] line-clamp-2">{visita.obs}</p>
                  )}

                  {comparativo && (
                    <p className="text-xs text-[#4A433D] bg-[#F6ECE6]/60 border border-[#E8D5CC] rounded-md px-2.5 py-2 tabular-nums">
                      {comparativo.textoResumo}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {cliente && onOpenPacotePosVisita && (
                    <button
                      type="button"
                      onClick={() => onOpenPacotePosVisita(visita)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#B07A63] text-[#FAF7F1] hover:bg-[#8A5641] whitespace-nowrap"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      <span>Pacote pós-visita</span>
                    </button>
                  )}
                  {cliente && (
                    <button
                      type="button"
                      onClick={() => onGeneratePdf(visita, cliente)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Gerar PDF</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditVisita(visita)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(visita)}
                    aria-label={`Excluir visita de ${formatDateBR(visita.data)}`}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#E8D5CC] text-[#8F2D2D] hover:border-[#D8B4B0] hover:bg-[#F7E8E6] whitespace-nowrap"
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir visita técnica?"
        description={`Deseja excluir a visita registrada em ${
          deleteTarget ? formatDateBR(deleteTarget.data) : ''
        }? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir visita"
        variant="danger"
        loading={deleting}
        onConfirm={async () => {
          if (!deleteTarget || deleting) return;
          setDeleting(true);
          try {
            await onDeleteVisita(deleteTarget);
            setDeleteTarget(null);
          } finally {
            setDeleting(false);
          }
        }}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      {/* Onda do visualizador: a planilha gerada abre no próprio sistema. */}
      <DocumentoGeradoViewerModal
        open={viewer !== null}
        titulo={viewer?.titulo ?? 'Registro de temperatura'}
        blobUrl={viewer?.blobUrl ?? null}
        fileName={viewer?.fileName ?? ''}
        tipo="planilha"
        onClose={fecharViewer}
      />
    </div>
  );
}
