import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Plus,
  RefreshCw,
  Scale,
  Search,
} from 'lucide-react';
import type { Estab, MonitorNorma, MonitorStatus, StatusFonte, Verificacao, VerificacaoResultado } from '../types/domain';
import { VigilanciaPanel } from '../components/VigilanciaPanel';
import type { AcaoSugerida } from '../services/alertaRotaLogic';
import { formatDateBR, formatDateTimeBR } from '../utils/date';
import { matchesAccentInsensitive } from '../utils/search';
import {
  LIMITE_VERIFICACAO_HORAS,
  alertaJobAtrasado,
  formatarNomeNorma,
  resumoVerificacaoHonesto,
  rotuloResultado,
  statusFontePorNorma,
} from '../services/legislacaoLogic';
import { notaEscopoNorma, rotuloVigencia } from '../services/escoposNormativos';
import { urlSegura } from '../services/segurancaLogic';

interface LegislacaoPageProps {
  normas: MonitorNorma[];
  verificacoes: Verificacao[];
  loading: boolean;
  monitorTableMissing?: boolean;
  verificacoesTableMissing?: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onNewNorma: () => void;
  onRegistrarVerificacao: (norma?: MonitorNorma) => void;
  onDecidirStatus: (norma: MonitorNorma) => void;
  // Onda §81 (vigilância/rota): opcionais para não quebrar outros
  // usos; sem eles o painel mostra fila/vigências, mas não monta a
  // rota por cliente.
  estabs?: Estab[];
  documentosPorCliente?: Record<
    string,
    Array<{ titulo: string; corpo?: string | null }>
  >;
  /** §98 — rota de ação de 1 clique da vigilância (opcional). */
  onAcaoAlerta?: (acao: AcaoSugerida) => void;
}

type StatusFilter = 'todos' | MonitorStatus;

const STATUS_CLASS: Record<MonitorStatus, string> = {
  'a conferir': 'bg-[#F6ECE6] text-[#8A5641]',
  vigente: 'bg-[#4A7A60] text-[#FAF7F1]',
  revogada: 'bg-[#F7E8E6] text-[#8F2D2D]',
};

const RESULTADO_CLASS: Record<VerificacaoResultado, string> = {
  sem_mudanca: 'bg-[#4A7A60] text-[#FAF7F1]',
  mudanca: 'bg-[#F6ECE6] text-[#8A5641]',
  falha: 'bg-[#F7E8E6] text-[#8F2D2D]',
};

// Selo de status da FONTE (CONTRATO §2 — badges: verde em dia, Rose
// Gold mudança pendente, vermelho suave falha/atraso, cinza sem fonte
// ou sem verificação).
const STATUS_FONTE_CLASS: Record<StatusFonte, string> = {
  em_dia: 'bg-[#4A7A60] text-[#FAF7F1]',
  atrasada: 'bg-[#F7E8E6] text-[#8F2D2D]',
  sem_verificacao: 'bg-[#EFE4D6] text-[#6E5E52]',
  falha: 'bg-[#F7E8E6] text-[#8F2D2D]',
  sem_fonte: 'bg-[#EFE4D6] text-[#6E5E52]',
  mudanca_pendente: 'bg-[#F6ECE6] text-[#8A5641]',
};

const ROTULO_STATUS_FONTE: Record<StatusFonte, string> = {
  em_dia: 'Em dia',
  atrasada: 'Atrasada',
  sem_verificacao: 'Sem verificação',
  falha: 'Falha',
  sem_fonte: 'Sem fonte automática',
  mudanca_pendente: 'Mudança pendente',
};

// Intervalo esperado entre verificações do job diário (24h); o alerta
// de atraso dispara após LIMITE_VERIFICACAO_HORAS (36h, legislacaoLogic).
const INTERVALO_VERIFICACAO_ESPERADO_HORAS = 24;

// Ordem de prioridade para cadastro das normas — fonte:
// sim-module/base-conhecimento.md §3 (que remete ao CONTRATO §8).
// É só a lista de prioridade; nenhuma norma entra no monitor sem
// conferência na fonte oficial.
const PRIORIDADE_CADASTRO: string[] = [
  'Lei Municipal nº 1.132/2017 + Decreto Municipal nº 028/2024 (Rio dos Índios/RS)',
  'Portaria SDA/MAPA 1.712/2026 (DOU 24/11/2026)',
  'RIISPOA (Decreto 9.013/2017) e Lei 14.515/2022',
  'RDC ANVISA 216/2004; RDC ANVISA 275/2002; Portaria SVS/MS 326/1997',
  'RDC 429/2020 e IN 75/2020 (rotulagem)',
  'Portarias SES/RS 78/2009 e 799/2023',
  'Resolução CFMV 1.562/2023 (verificar se vale para RT em alimentos)',
  'LGPD (Lei 13.709/2018)',
];

export function LegislacaoPage({
  normas,
  verificacoes,
  loading,
  monitorTableMissing,
  verificacoesTableMissing,
  loadError,
  onRetryLoad,
  onNewNorma,
  onRegistrarVerificacao,
  onDecidirStatus,
  estabs,
  documentosPorCliente,
  onAcaoAlerta,
}: LegislacaoPageProps) {
  const [busca, setBusca] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');

  const verificacoesPorNorma = useMemo(() => {
    const map = new Map<string, Verificacao[]>();
    for (const v of verificacoes) {
      const lista = map.get(v.norma) ?? [];
      lista.push(v);
      map.set(v.norma, lista);
    }
    for (const lista of map.values()) {
      lista.sort((a, b) => b.verificadoEm.localeCompare(a.verificadoEm));
    }
    return map;
  }, [verificacoes]);

  // Auditoria de UX (F02/F28): estado honesto da verificação — o selo
  // só é "Em dia" quando TODAS as normas têm conferência válida.
  const resumoHonesto = useMemo(
    () => resumoVerificacaoHonesto(normas, verificacoes, new Date()),
    [normas, verificacoes]
  );

  // Faixa de status do job (CONTRATO §3 regra 9; DECISOES-ONDA2 §29 Q9:
  // o job diário NÃO está ativado — decisão aberta. A faixa é honesta
  // sobre isso e nunca insinua que o job está rodando). alertaJob é
  // null quando em dia; não-null = atraso ou nunca verificado.
  const alertaJob = useMemo(() => alertaJobAtrasado(verificacoes, new Date()), [verificacoes]);
  const ultimaVerificacaoGeral = useMemo(() => {
    let ultima: Verificacao | null = null;
    for (const v of verificacoes) {
      if (ultima === null || v.verificadoEm.localeCompare(ultima.verificadoEm) > 0) {
        ultima = v;
      }
    }
    return ultima;
  }, [verificacoes]);
  const proximaVerificacaoEsperada = useMemo(() => {
    if (!ultimaVerificacaoGeral) return null;
    const ultima = new Date(ultimaVerificacaoGeral.verificadoEm);
    if (Number.isNaN(ultima.getTime())) return null;
    return new Date(
      ultima.getTime() + INTERVALO_VERIFICACAO_ESPERADO_HORAS * 3_600_000
    ).toISOString();
  }, [ultimaVerificacaoGeral]);

  const filtered = useMemo(() => {
    return normas
      .filter((n) => {
        if (statusFilter !== 'todos' && n.status !== statusFilter) return false;
        if (busca.trim() && !matchesAccentInsensitive(busca, [n.norma, formatarNomeNorma(n.norma)])) return false;
        return true;
      })
      .sort((a, b) => a.norma.localeCompare(b.norma, 'pt-BR'));
  }, [normas, busca, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Verificação diária · Conferir na fonte oficial
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Legislação</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Normas acompanhadas com conferência na fonte oficial. A verificação
            detecta mudanças; nenhuma mudança jurídica é aplicada sozinha — a
            decisão é sempre da RT.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewNorma}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nova norma</span>
        </button>
      </div>

      {/* Regra de ouro da tela */}
      <div
        role="note"
        className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex items-start gap-3"
      >
        <Scale className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
        <p>
          <strong className="text-[#1B3A2E]">
            Nenhuma norma entra sem conferência na fonte oficial
          </strong>{' '}
          — e nenhuma mudança jurídica é aplicada sozinha: a verificação aponta
          o que mudou, com o link, e a RT decide o novo status.
        </p>
      </div>

      {monitorTableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
        >
          <p className="font-semibold">Tabela do monitor ainda não criada no Supabase</p>
          <p className="text-xs leading-relaxed mt-1">
            Execute a migração{' '}
            <code className="font-mono">supabase/migrations/004_onda1_monitor.sql</code>{' '}
            no SQL Editor do Supabase para começar a acompanhar as normas.
          </p>
        </div>
      )}

      {verificacoesTableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
        >
          <p className="font-semibold">
            Tabela de verificações ainda não criada no Supabase
          </p>
          <p className="text-xs leading-relaxed mt-1">
            Execute a migração{' '}
            <code className="font-mono">
              supabase/migrations/007_onda2c_legislacao_precificacao_portfolio.sql
            </code>{' '}
            no SQL Editor do Supabase para registrar as verificações das normas.
          </p>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border-2 border-[#A63D3D] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Erro ao carregar a legislação</p>
              <p className="text-xs leading-relaxed">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Recarregando...' : 'Tentar novamente'}</span>
          </button>
        </div>
      )}

      {/* Faixa de status da verificação — uma linha honesta (auditoria
        de UX, F02/F13/#20/F28): enquanto houver falha ou norma nunca
        verificada, o status é "Verificação pendente", nunca "Em dia".
        Os detalhes (quais normas) ficam no corpo da faixa, não em
        banners empilhados antes da lista. */}
      {!loading && (
        <div
          role="status"
          className={`p-4 rounded-lg border text-sm flex flex-col gap-2 ${
            !resumoHonesto.emDia
              ? 'bg-[#F7E8E6] border-[#A63D3D] text-[#8F2D2D]'
              : 'bg-[#FAF7F1] border-[#E8D5CC] text-[#1B3A2E]'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="font-semibold">Status da verificação diária</p>
            <span
              className={`text-xs px-2 py-0.5 rounded font-medium ${
                resumoHonesto.emDia
                  ? 'bg-[#4A7A60] text-[#FAF7F1]'
                  : 'bg-[#F7E8E6] text-[#8F2D2D]'
              }`}
            >
              {resumoHonesto.emDia ? 'Em dia' : 'Verificação pendente'}
            </span>
            <span className="text-xs">{resumoHonesto.linhaStatus}</span>
          </div>
          {!resumoHonesto.emDia && normas.length > 0 && (
            <p className="text-xs leading-relaxed">
              {resumoHonesto.comFalha.length > 0 && (
                <>
                  Falha na última verificação:{' '}
                  {resumoHonesto.comFalha.map((n) => formatarNomeNorma(n.norma)).join(', ')}.{' '}
                </>
              )}
              {resumoHonesto.nuncaVerificadas.length > 0 && (
                <>
                  Sem nenhuma verificação:{' '}
                  {resumoHonesto.nuncaVerificadas.map((n) => formatarNomeNorma(n.norma)).join(', ')}.
                </>
              )}
              {alertaJob !== null &&
                !alertaJob.nuncaVerificado &&
                ` Há ${Math.floor(alertaJob.horasDesdeUltima)}h sem verificação.`}
            </p>
          )}
          <p className="text-xs leading-relaxed">
            Última verificação geral:{' '}
            <span className="tabular-nums font-medium">
              {ultimaVerificacaoGeral
                ? formatDateTimeBR(ultimaVerificacaoGeral.verificadoEm)
                : 'nenhuma verificação registrada'}
            </span>
            {' · '}Próxima verificação:{' '}
            <span className="tabular-nums font-medium">
              {proximaVerificacaoEsperada
                ? `${formatDateTimeBR(proximaVerificacaoEsperada)} (${INTERVALO_VERIFICACAO_ESPERADO_HORAS}h após a última)`
                : 'após a primeira verificação'}
            </span>
            {' · '}Alerta de atraso quando passar de{' '}
            {LIMITE_VERIFICACAO_HORAS}h sem verificação.
          </p>
          <p className="text-xs leading-relaxed">
            <strong>Verificação automática diária: não ativada</strong> — a
            verificação automática ainda não foi ligada. As verificações
            abaixo foram registradas manualmente.
          </p>
        </div>
      )}

      {/* Onda §81 — vigilância: fila a conferir, vigências futuras e
          rota de adequação por cliente (aviso só em rascunho copiável,
          nunca envio automático). */}
      {!loading && (
        <VigilanciaPanel
          normas={normas}
          verificacoes={verificacoes}
          estabs={estabs}
          documentosPorCliente={documentosPorCliente}
          onAcao={onAcaoAlerta}
        />
      )}

      {/* Busca e filtro */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <label htmlFor="legislacao-busca" className="sr-only">
            Buscar norma
          </label>
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7B6E] pointer-events-none" />
          <input
            id="legislacao-busca"
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar norma (sem acento)..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
          />
        </div>

        <div>
          <label htmlFor="legislacao-status-filter" className="sr-only">
            Filtrar por status
          </label>
          <select
            id="legislacao-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">Todos os status</option>
            <option value="a conferir">A conferir</option>
            <option value="vigente">Vigente</option>
            <option value="revogada">Revogada</option>
          </select>
        </div>
      </div>

      {/* Lista de normas */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando normas...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              {normas.length === 0
                ? 'Nenhuma norma cadastrada.'
                : 'Nenhuma norma encontrada.'}
            </p>
            <p className="text-xs text-[#8C7B6E]">
              {normas.length === 0
                ? 'Cadastre uma norma com a URL da fonte oficial para começar o acompanhamento.'
                : 'Ajuste a busca ou o filtro acima.'}
            </p>
            {normas.length === 0 && (
              <div className="pt-4 text-left max-w-xl mx-auto">
                <p className="text-xs font-medium text-[#1B3A2E]">
                  Ordem de prioridade para cadastro (base-conhecimento.md §3):
                </p>
                <ol className="mt-2 space-y-1 text-xs text-[#6E5E52] list-decimal list-inside">
                  {PRIORIDADE_CADASTRO.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
                <p className="mt-2 text-xs text-[#8C7B6E]">
                  Nada entra sem conferência na fonte oficial.
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={onNewNorma}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova norma</span>
            </button>
          </div>
        ) : (
          filtered.map((norma) => {
            const historico = verificacoesPorNorma.get(norma.norma) ?? [];
            const ultima = historico[0];
            const mudancaPendente = ultima?.resultado === 'mudanca';
            const statusFonte = statusFontePorNorma(norma, verificacoes, new Date());
            const ultimaTentativa = ultima ?? null;
            return (
              <div
                key={norma.id}
                className="p-5 flex flex-col gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold text-[#1B3A2E] break-all">
                        {formatarNomeNorma(norma.norma)}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_CLASS[norma.status]}`}
                      >
                        {rotuloVigencia(norma.status, norma.verificadaEm)}
                      </span>
                      <span
                        title="Status da fonte oficial desta norma"
                        className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_FONTE_CLASS[statusFonte]}`}
                      >
                        Fonte: {ROTULO_STATUS_FONTE[statusFonte]}
                      </span>
                      {!norma.urlFonte && (
                        <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#EFE4D6] text-[#6E5E52]">
                          Sem fonte automática — verificação manual
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52]">
                      {norma.urlFonte ? (
                        <a
                          href={urlSegura(norma.urlFonte) ?? '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#2F5240] underline underline-offset-2 hover:text-[#B07A63] break-all"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span>Fonte oficial</span>
                        </a>
                      ) : (
                        <span className="text-[#8A5641]">
                          Sem URL da fonte oficial — fica &ldquo;a conferir&rdquo;
                        </span>
                      )}
                      <span className="tabular-nums">
                        {norma.verificadaEm
                          ? `Verificada em: ${formatDateBR(norma.verificadaEm)}`
                          : 'Nunca verificada'}
                      </span>
                      {ultimaTentativa && (
                        <span className="tabular-nums">
                          Última tentativa em {formatDateBR(ultimaTentativa.verificadoEm)}
                        </span>
                      )}
                      {norma.por && <span>Por: {norma.por}</span>}
                      {norma.hashConteudo && (
                        <span title={norma.hashConteudo} className="font-mono">
                          Hash da fonte: {norma.hashConteudo.slice(0, 12)}
                          {norma.hashConteudo.length > 12 ? '…' : ''}
                        </span>
                      )}
                    </div>

                    {notaEscopoNorma(norma.norma) && (
                      <p className="text-xs text-[#5C554D] leading-relaxed">
                        <strong>Escopo:</strong> {notaEscopoNorma(norma.norma)!.escopo}{' '}
                        <span className="text-[#8C7B6E]">
                          (Fonte: {notaEscopoNorma(norma.norma)!.fonte} — conferida em{' '}
                          {notaEscopoNorma(norma.norma)!.conferidoEm}.)
                        </span>
                      </p>
                    )}

                    {mudancaPendente && (
                      <div
                        role="alert"
                        className="p-3 rounded-md bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex flex-wrap items-center gap-3"
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0 text-[#B07A63]" />
                        <p className="flex-1">
                          <strong>Mudança detectada — aguardando decisão da RT.</strong>{' '}
                          O status não muda sozinho; decida com o link da fonte oficial.
                        </p>
                        <button
                          type="button"
                          onClick={() => onDecidirStatus(norma)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                        >
                          <Scale className="w-3.5 h-3.5" />
                          <span>Decidir status</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {norma.urlFonte && (
                      <a
                        href={urlSegura(norma.urlFonte) ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Abrir fonte oficial</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onRegistrarVerificacao(norma)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Registrar verificação</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecidirStatus(norma)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>Decidir status</span>
                    </button>
                  </div>
                </div>

                {/* Histórico — últimas verificações da norma */}
                <div className="border-t border-[#E8D5CC] pt-3">
                  <p className="text-xs font-medium text-[#1B3A2E] mb-2">
                    Histórico de verificações
                  </p>
                  {historico.length === 0 ? (
                    <p className="text-xs text-[#8C7B6E]">
                      Nenhuma verificação registrada para esta norma.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {historico.slice(0, 3).map((v) => (
                        <li
                          key={v.id}
                          className="text-xs leading-relaxed text-[#1A1A18] flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
                        >
                          <span
                            className={`px-2 py-0.5 rounded font-medium ${RESULTADO_CLASS[v.resultado]}`}
                          >
                            {rotuloResultado(v.resultado)}
                          </span>
                          <span className="tabular-nums text-[#6E5E52]">
                            {formatDateBR(v.verificadoEm)}
                          </span>
                          {v.por && <span className="text-[#6E5E52]">por {v.por}</span>}
                          {v.detalhe && <span>{v.detalhe}</span>}
                          {v.link && (
                            <a
                              href={urlSegura(v.link) ?? '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-[#2F5240] underline underline-offset-2 hover:text-[#B07A63] break-all"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" />
                              <span>Fonte oficial</span>
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Registrar verificação: um só ponto de ação por norma, no cartão dela
          (o botão global no fim da lista foi removido por duplicar a ação). */}
    </div>
  );
}
