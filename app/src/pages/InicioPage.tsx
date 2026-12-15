import { AlertTriangle, Plus, ArrowRight, Eye, ClipboardList, Paperclip, MessageCircle } from 'lucide-react';
import type { Anexo, Art, Caso, ChecklistItem, Estab, Exigencia, Financeiro, MonitorNorma, Auditoria, NavSection, OperacaoRegistro, Pac, Resposta, Verificacao, VerificacaoEficacia, Visita, VisitaNc } from '../types/domain';
import { KpisConsultoriaPanel } from '../components/KpisGfsiPanels';
import { daysUntilValidade, describeDaysDelta, formatDateBR, toISODateLocal } from '../utils/date';
import { alertasMockRecall, alertasOperacao } from '../services/operacaoLogic';
import { alertasFilaPos87 } from '../services/filaPos87Logic';
import { equipamentosSemRegistro, filaPropostasNc } from '../services/registrosLogic';
import { alertasAuditorias } from '../services/auditoriasLogic';
import { alertasCadastro } from '../services/dossieLogic';
import { describePrazo, getPrazoStatus } from '../utils/exigencias';
import { collectValidadeAlerts } from '../utils/validadeAlerts';
import {
  alertaJobAtrasado,
  formatarNomeNorma,
  resumoFontes,
} from '../services/legislacaoLogic';
import { resumoAlertaVigilancia } from '../components/VigilanciaPanel';
import {
  alertasArtVencendo,
  alertasPrazoAcaoCorretiva,
  alertasVerificacaoEficacia,
  resumoNaoConformidades,
  resumoPacsPorStatus,
  tempoMedioRespostaExigencias,
  treinamentosVencidosPorCliente,
} from '../services/indicadoresQualidade';
import {
  acaoPrimariaDoAlerta,
  type DestinoAcaoPrimaria,
} from '../services/inicioAlertasLogic';
import { alertaDeadManVigilancia } from '../services/alertaRotaLogic';
import { SituacaoLabel, ValidadeBadge } from '../components/StatusText';
import { ExigenciaStatusBadge } from '../components/ExigenciaBadges';
import { LicoesResumoCard } from '../components/LicoesAprendidas';
import { RadarCarteiraPanel } from '../components/RadarCarteiraPanel';
import { montarRadarCarteira } from '../services/radarCarteiraLogic';

interface InicioPageProps {
  estabs: Estab[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  visitas: Visita[];
  exigencias: Exigencia[];
  loading: boolean;
  // Verificação diária (opcionais para não quebrar outros usos): quando
  // ausentes, o cartão "Verificação diária" simplesmente não aparece.
  normas?: MonitorNorma[];
  verificacoes?: Verificacao[];
  // Indicadores de qualidade (base ampliada — Implementação B, §58):
  // opcionais para não quebrar outros usos; sem eles a seção mostra
  // os indicadores que dá para calcular com o que foi passado.
  pacs?: Pac[];
  respostas?: Resposta[];
  // Onda §59 — RNC inteligente: casos globais + verificações de
  // eficácia alimentam o bloco de cobrança e o cartão de lições.
  casos?: Caso[];
  // §74 A6 — ARTs p/ alerta de vencimento na Início.
  arts?: Art[];
  // §75 — operação do cliente (manipuladores, calibração, iscas,
  // fornecedores, lotes, mock recall) p/ alertas de vencimento.
  operacao?: OperacaoRegistro[];
  // §76 — auditorias (campo/relatório/plano de ação) p/ alertas.
  auditorias?: Auditoria[];
  // §92 — KPIs da consultoria (receita recorrente vem do financeiro).
  financeiro?: Financeiro[];
  verificacoesEficacia?: VerificacaoEficacia[];
  onOpenRnc?: (visita: Visita, nc: VisitaNc) => void;
  // Onda §63 — cartão "Anexe" no topo: sem esta prop, o cartão não
  // aparece e nada muda na Início.
  onOpenAssistente?: (modo?: 'anexe' | 'perguntar') => void;
  onNewClient: () => void;
  onNewVisita: () => void;
  onOpenClient: (estabId: string, initialTab?: 'anexos' | 'checklist' | 'visitas') => void;
  onOpenAnexo: (anexo: Anexo) => void;
  onOpenExigencia: (exigenciaId: string) => void;
  // 'legislacao' não está no NavSection do domain (só no NavSection2B
  // do Layout); o App passa o handleNavigate, que aceita a união.
  onNavigate: (section: NavSection | 'legislacao' | 'arts' | 'operacao' | 'auditorias') => void;
}

export function InicioPage({
  estabs,
  anexos,
  checklist,
  visitas,
  exigencias,
  loading,
  normas,
  verificacoes,
  pacs,
  respostas,
  casos,
  arts,
  operacao,
  auditorias,
  financeiro,
  verificacoesEficacia,
  onOpenRnc,
  onOpenAssistente,
  onNewClient,
  onNewVisita,
  onOpenClient,
  onOpenAnexo,
  onOpenExigencia,
  onNavigate,
}: InicioPageProps) {
  const activeClients = estabs.filter((e) => !e.arquivado);
  const archivedClients = estabs.filter((e) => e.arquivado);
  const estabMap = new Map(estabs.map((e) => [e.id, e] as const));

  const alertas = collectValidadeAlerts(estabs, anexos, checklist).filter(
    (item) =>
      !item.estabArquivado &&
      (item.status === 'vencido' || item.status === 'vencendo')
  );

  const vencidosCount = alertas.filter((a) => a.status === 'vencido').length;
  const vencendoCount = alertas.filter((a) => a.status === 'vencendo').length;

  // Exigências abertas com prazo vencido ou vencendo em até 7 dias.
  const alertasExigencias = exigencias
    .map((exigencia) => {
      const prazoStatus = getPrazoStatus(exigencia.prazo);
      const cliente = estabMap.get(exigencia.estabId);
      return { exigencia, prazoStatus, cliente };
    })
    .filter(
      (item) =>
        item.exigencia.status !== 'encerrada' &&
        !item.cliente?.arquivado &&
        (item.prazoStatus === 'vencido' ||
          item.prazoStatus === 'vence_hoje' ||
          item.prazoStatus === 'vencendo')
    )
    .sort((a, b) => {
      const daysA = daysUntilValidade(a.exigencia.prazo) ?? 9999;
      const daysB = daysUntilValidade(b.exigencia.prazo) ?? 9999;
      return daysA - daysB;
    });

  // Verificação diária (CONTRATO §3 regra 9; DECISOES-ONDA2 §29 Q9 — o
  // job diário NÃO está ativado, decisão aberta). O cartão só aparece
  // quando há algo que precisa de atenção; quando não há nada, não
  // aparece — nada de "tudo certo" permanente ocupando espaço.
  const normasMonitoradas = normas ?? [];
  const verificacoesMonitoradas = verificacoes ?? [];
  // alertaJobAtrasado devolve null quando em dia; não-null = atraso ou
  // nunca verificado (horasDesdeUltima fracionárias; Infinity quando
  // nunca houve verificação).
  const alertaJob = alertaJobAtrasado(verificacoesMonitoradas, new Date());
  // §98 — dead-man switch da vigilância: >36h sem verificação (ou
  // nunca) é alerta CRÍTICO, não só "atraso".
  const deadMan = alertaDeadManVigilancia(verificacoesMonitoradas, new Date());
  const resumoVerificacao = resumoFontes(normasMonitoradas, verificacoesMonitoradas, new Date());
  // Onda §81 (vigilância): alerta derivado das mesmas props de normas/
  // verificações — fila a conferir > 0 ou vigência futura em até 30
  // dias. Null enquanto a lógica de vigilância não estiver integrada:
  // sem lógica, nenhum alerta é inventado.
  const alertaVigilancia = resumoAlertaVigilancia(
    normasMonitoradas,
    verificacoesMonitoradas,
    new Date()
  );
  const mostrarCartaoVerificacao =
    !loading &&
    normasMonitoradas.length > 0 &&
    (deadMan !== null ||
      alertaJob !== null ||
      resumoVerificacao.mudancaPendente.length > 0 ||
      resumoVerificacao.falha.length > 0 ||
      (alertaVigilancia !== null &&
        (alertaVigilancia.fila > 0 || alertaVigilancia.futuras30.length > 0)));

  // Indicadores de qualidade (base ampliada — Implementação B, §58):
  // calculados só de dados que o sistema já tem (indicadoresQualidade.ts).
  // NC de visita não tem status de fechamento — conta como aberta; o
  // fechamento é medido pelas exigências encerradas.
  const indicadoresNc = resumoNaoConformidades(visitas, exigencias);
  const indicadoresPac = resumoPacsPorStatus(pacs ?? []);
  const indicadoresTempo = tempoMedioRespostaExigencias(
    exigencias,
    respostas ?? []
  );
  const indicadoresTreinamentos = treinamentosVencidosPorCliente(checklist);
  const totalTreinamentosVencidos = indicadoresTreinamentos.reduce(
    (s, c) => s + c.vencidos.length,
    0
  );

  // Onda §59 — cobrança da verificação de eficácia: vencidas primeiro,
  // depois as que vencem em até 3 dias. Sem verificações registradas,
  // o bloco nem aparece.
  const alertasVerificacao = alertasVerificacaoEficacia(
    visitas,
    verificacoesEficacia ?? []
  );

  // §74 A3/A6 — prazo da ação corretiva da NC e ART vencendo: antes
  // não alertavam em lugar nenhum.
  const alertasNcPrazo = alertasPrazoAcaoCorretiva(
    visitas,
    verificacoesEficacia ?? []
  ).filter((a) => !estabMap.get(a.estabId)?.arquivado);
  const alertasArt = alertasArtVencendo(arts ?? []);
  // §75 — vencimentos da operação (ASO, capacitação, calibração,
  // inspeção de isca, certificado de fornecedor — janela de 60 dias,
  // validade de lote, mock recall antigo): derivados, sem dispensar.
  const hojeISO = toISODateLocal(new Date());
  // Radar da carteira: sinais por cliente, sem nota única.
  const radarCarteira = montarRadarCarteira(
    { estabs, visitas, exigencias, anexos, checklist, pacs: pacs ?? [] },
    hojeISO
  );
  const alertasOp = [
    ...alertasOperacao(operacao ?? [], hojeISO),
    ...alertasMockRecall(operacao ?? [], hojeISO),
    ...alertasFilaPos87(operacao ?? [], hojeISO),
  ].filter((a) => !a.estabId || !estabMap.get(a.estabId)?.arquivado);
  // §76 — registros diários: equipamento sem lançamento F01 em dia já
  // fechado + NC propostas aguardando decisão. Derivados, sem
  // dispensar: somem quando o lançamento/decisão entra.
  const alertasSemRegistro = equipamentosSemRegistro(operacao ?? [], hojeISO).filter(
    (a) => !a.estabId || !estabMap.get(a.estabId)?.arquivado
  );
  const propostasNc = filaPropostasNc(operacao ?? []).filter(
    (a) => !a.estabId || !estabMap.get(a.estabId)?.arquivado
  );
  // §76 — prazos de auditoria derivados, sem dispensar.
  const alertasAud = alertasAuditorias(auditorias ?? [], hojeISO);
  // §76 (A7): alvará sanitário vencendo — derivado, sem dispensar.
  const alertasCad = alertasCadastro(estabs, hojeISO);

  // Onda §62 (item 5) — ação primária em cada alerta: o botão sugere o
  // passo que resolve, em 1 toque, usando só os callbacks que a página
  // já recebe. NÃO há "dispensar/visto" nem estado local de "oculto":
  // os alertas são derivados dos dados e só somem quando o registro
  // muda de estado (renovado, encerrado, verificado, revisado).
  const executarAcaoPrimaria = (destino: DestinoAcaoPrimaria) => {
    switch (destino.acao) {
      case 'abrir-cliente':
        onOpenClient(destino.estabId, destino.aba);
        break;
      case 'abrir-exigencia':
        onOpenExigencia(destino.exigenciaId);
        break;
      case 'abrir-rnc': {
        const visita = visitas.find((v) => v.id === destino.visitaId);
        const nc = visita?.ncs.find((n) => n.id === destino.ncId);
        if (onOpenRnc && visita && nc) onOpenRnc(visita, nc);
        break;
      }
      case 'navegar':
        onNavigate(destino.secao);
        break;
    }
  };
  const classeBotaoPrimario =
    'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap shrink-0';
  // Verificação diária: UM botão primário do cartão ("Revisar normas"),
  // sem repetir "Ver legislação" em cada linha.
  const acaoRevisarNormas = acaoPrimariaDoAlerta({
    tipo: 'verificacao-normas',
    motivo:
      resumoVerificacao.mudancaPendente.length > 0
        ? 'mudanca-pendente'
        : resumoVerificacao.falha.length > 0
          ? 'falha'
          : alertaJob?.nuncaVerificado
            ? 'nunca-verificado'
            : 'atraso',
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Consultoria de Alimentos &amp; Responsabilidade Técnica
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Visão geral</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Acompanhamento de estabelecimentos, checklist documental, visitas técnicas e prazos de
            validade.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNewVisita}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Nova visita</span>
          </button>
          <button
            type="button"
            onClick={onNewClient}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Novo cliente</span>
          </button>
        </div>
      </div>

      {/* Onda §63 — "Anexe" universal em destaque, antes dos alertas:
          a RT entrega a foto/documento e confirma o plano proposto. */}
      {onOpenAssistente && (
        <section
          aria-label="Anexe foto ou documento"
          className="rounded-lg bg-[#1B3A2E] text-[#FAF7F1] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4"
        >
          <div className="flex-1 min-w-0">
            <h2 className="flex items-center gap-2 text-2xl font-semibold">
              <Paperclip className="w-6 h-6 text-[#CDA08C]" />
              Anexe
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#E8D5CC]">
              Foto ou documento — eu proponho onde arquivar, você confirma.
            </p>
          </div>
          <div className="flex flex-col sm:items-stretch gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAssistente('anexe')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-base font-semibold rounded-md bg-[#FAF7F1] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap"
            >
              <Paperclip className="w-5 h-5" />
              <span>Anexe foto ou documento</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAssistente('perguntar')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md border border-[#CDA08C] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Perguntar ao assistente</span>
            </button>
          </div>
        </section>
      )}

      {/* 4-column Summary Strip */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 rounded-lg bg-[#EFE4D6]/50 border border-[#E8D5CC] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <section
          aria-label="Resumo da consultoria"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
            <p className="text-xs text-[#8C7B6E]">Clientes ativos</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-[#1B3A2E]">
              {activeClients.length}
            </p>
            <p className="mt-1 text-xs text-[#8C7B6E] tabular-nums">
              {archivedClients.length} arquivado{archivedClients.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
            <p className="text-xs text-[#8C7B6E]">Visitas técnicas</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-[#1B3A2E]">
              {visitas.length}
            </p>
            <p className="mt-1 text-xs text-[#8C7B6E] tabular-nums">
              {anexos.length} anexo{anexos.length === 1 ? '' : 's'} no acervo
            </p>
          </div>

          <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
            <p className="text-xs text-[#8C7B6E]">
              <span className="sm:hidden">Vencidos</span>
              <span className="hidden sm:inline">Vencidos (anexos + checklist)</span>
            </p>
            <p
              className={`mt-2 text-3xl font-semibold tabular-nums ${
                vencidosCount > 0 ? 'text-[#8F2D2D]' : 'text-[#2F5240]'
              }`}
            >
              {vencidosCount}
            </p>
            <p className="mt-1 text-xs text-[#8C7B6E]">Requerem renovação</p>
          </div>

          <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
            <p className="text-xs text-[#8C7B6E]">Vencendo em até 60 dias</p>
            <p
              className={`mt-2 text-3xl font-semibold tabular-nums ${
                vencendoCount > 0 ? 'text-[#B07A63]' : 'text-[#2F5240]'
              }`}
            >
              {vencendoCount}
            </p>
            <p className="mt-1 text-xs text-[#8C7B6E]">Anexos e checklist</p>
          </div>
        </section>
      )}

      {!loading && (
        <RadarCarteiraPanel
          radar={radarCarteira}
          onOpenClient={(estabId) => onOpenClient(estabId)}
        />
      )}

      {/* Indicadores de qualidade (base ampliada — Implementação B, §58):
          4 KPIs calculados só de dados que o sistema já tem. Exibição
          mínima: totais, sem redesenhar a página. */}
      {!loading && (
        <section
          aria-label="Indicadores de qualidade"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
            <p className="text-xs text-[#8C7B6E]">Não conformidades abertas</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-[#1B3A2E]">
              {indicadoresNc.abertas}
            </p>
            <p className="mt-1 text-xs text-[#8C7B6E] tabular-nums">
              {indicadoresNc.fechadas} fechada{indicadoresNc.fechadas === 1 ? '' : 's'} (exigências encerradas)
            </p>
          </div>

          <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
            <p className="text-xs text-[#8C7B6E]">PACs vigentes</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-[#1B3A2E]">
              {indicadoresPac.pctVigente === null
                ? '—'
                : `${indicadoresPac.pctVigente}%`}
            </p>
            <p className="mt-1 text-xs text-[#8C7B6E] tabular-nums">
              {indicadoresPac.vigente} de {indicadoresPac.total} ·{' '}
              {indicadoresPac.emRevisao} em revisão · {indicadoresPac.desatualizado}{' '}
              desatualizado{indicadoresPac.desatualizado === 1 ? '' : 's'}
            </p>
          </div>

          <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
            <p className="text-xs text-[#8C7B6E]">Tempo médio de resposta a exigências</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-[#1B3A2E]">
              {indicadoresTempo.mediaDias === null
                ? '—'
                : `${indicadoresTempo.mediaDias} dias`}
            </p>
            <p className="mt-1 text-xs text-[#8C7B6E] tabular-nums">
              {indicadoresTempo.pares} resposta{indicadoresTempo.pares === 1 ? '' : 's'} enviada{indicadoresTempo.pares === 1 ? '' : 's'}
            </p>
          </div>

          <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
            <p className="text-xs text-[#8C7B6E]">Treinamentos vencidos</p>
            <p
              className={`mt-2 text-3xl font-semibold tabular-nums ${
                totalTreinamentosVencidos > 0 ? 'text-[#8F2D2D]' : 'text-[#2F5240]'
              }`}
            >
              {totalTreinamentosVencidos}
            </p>
            <p className="mt-1 text-xs text-[#8C7B6E] tabular-nums">
              {indicadoresTreinamentos.length} cliente{indicadoresTreinamentos.length === 1 ? '' : 's'} com capacitação ou ASO vencido
            </p>
          </div>
        </section>
      )}

      {/* §92 KPIs da consultoria */}
      {!loading && (
        <KpisConsultoriaPanel
          estabs={estabs}
          visitas={visitas}
          exigencias={exigencias}
          anexos={anexos}
          checklist={checklist}
          financeiro={financeiro ?? []}
          casos={casos}
          verificacoesEficacia={verificacoesEficacia}
        />
      )}

      {/* Verificação diária — SÓ aparece quando há algo que precisa de
          atenção (job atrasado/nunca verificado, mudança aguardando
          decisão da RT, ou falha na última verificação). */}
      {mostrarCartaoVerificacao && (
        <section
          aria-label="Verificação diária de normas"
          className="rounded-lg bg-[#FAF7F1] border border-[#CDA08C]"
        >
          <div className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#E8D5CC]">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
              <div>
                <h2 className="text-xl font-semibold text-[#1B3A2E]">Verificação diária</h2>
                <p className="text-xs text-[#8C7B6E] mt-0.5">
                  Legislação — a verificação aponta o que mudou; a decisão é
                  sempre da RT.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => executarAcaoPrimaria(acaoRevisarNormas.destino)}
              className={classeBotaoPrimario}
            >
              <span>{acaoRevisarNormas.rotulo}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <ul className="divide-y divide-[#E8D5CC]">
            {deadMan !== null && (
              <li className="p-4 bg-[#F7E8E6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p role="alert" className="text-sm text-[#8F2D2D]">
                  {deadMan.mensagem}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('legislacao')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323] whitespace-nowrap shrink-0"
                >
                  <span>{deadMan.acao.rotulo}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </li>
            )}
            {resumoVerificacao.mudancaPendente.length > 0 && (
              <li className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#1A1A18]">
                  <strong>
                    Mudança detectada em {resumoVerificacao.mudancaPendente.length}{' '}
                    norma{resumoVerificacao.mudancaPendente.length === 1 ? '' : 's'}
                  </strong>{' '}
                  aguardando decisão da RT: {resumoVerificacao.mudancaPendente.map((n) => n.norma).join(', ')}.
                </p>
              </li>
            )}
            {resumoVerificacao.falha.length > 0 && (
              <li className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#1A1A18]">
                  <strong>
                    Falha na última verificação de {resumoVerificacao.falha.length}{' '}
                    fonte{resumoVerificacao.falha.length === 1 ? '' : 's'}
                  </strong>
                  : {resumoVerificacao.falha.map((n) => n.norma).join(', ')}.
                  Silêncio não significa &ldquo;nada mudou&rdquo;.
                </p>
              </li>
            )}
            {alertaVigilancia !== null && alertaVigilancia.fila > 0 && (
              <li className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#1A1A18]">
                  <strong>
                    Vigilância: {alertaVigilancia.fila} norma
                    {alertaVigilancia.fila === 1 ? '' : 's'} na fila a conferir
                  </strong>{' '}
                  — conferir na fonte oficial antes de aplicar qualquer
                  mudança.
                </p>
              </li>
            )}
            {alertaVigilancia !== null && alertaVigilancia.futuras30.length > 0 && (
              <li className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#1A1A18]">
                  <strong>Vigência futura em até 30 dias:</strong>{' '}
                  {alertaVigilancia.futuras30
                    .map(
                      (item) =>
                        `${formatarNomeNorma(item.norma.norma)} — ${item.rotulo}`
                    )
                    .join('; ')}
                  . Veja a rota de adequação por cliente na Legislação.
                </p>
              </li>
            )}
          </ul>

          <p className="px-5 py-3 text-xs text-[#8C7B6E] border-t border-[#E8D5CC]">
            Verificação automática diária: ainda não ativada — as verificações
            foram registradas manualmente.
          </p>
        </section>
      )}

      {/* Main Editorial Split: Unified Alerts + Active Clients */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Urgent Expirations (Anexos + Checklist) */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
            <div>
              <h2 className="text-xl font-semibold text-[#1B3A2E]">
                Alertas de validade (anexos e checklist)
              </h2>
              <p className="text-xs text-[#8C7B6E] mt-0.5">
                Itens vencidos e a vencer em até 60 dias de clientes ativos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendario')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3A2E] hover:text-[#B07A63] whitespace-nowrap shrink-0"
            >
              <span>Abrir calendário</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {loading ? (
              <div className="p-6 text-sm text-[#8C7B6E]">Carregando vencimentos...</div>
            ) : alertas.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-base font-medium text-[#2F5240]">
                  Todos os anexos e itens do checklist estão em dia.
                </p>
                <p className="mt-1 text-xs text-[#8C7B6E]">
                  Nenhum documento vencido ou com prazo nos próximos 60 dias.
                </p>
              </div>
            ) : (
              alertas.slice(0, 8).map((item) => {
                const acao = acaoPrimariaDoAlerta({
                  tipo: item.origem === 'anexo' ? 'validade-anexo' : 'validade-checklist',
                  estabId: item.estabId,
                  status: item.status === 'vencido' ? 'vencido' : 'vencendo',
                });
                return (
                <div
                  key={item.alertId}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF7F1]/80 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-medium px-1.5 py-0.5 rounded shrink-0 ${
                          item.origem === 'anexo'
                            ? 'bg-[#EFE4D6] text-[#1B3A2E]'
                            : 'bg-[#4A7A60] text-[#FAF7F1]'
                        }`}
                      >
                        {item.origem === 'anexo' ? 'Anexo' : 'Checklist'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          item.origem === 'anexo' && item.anexo
                            ? onOpenAnexo(item.anexo)
                            : onOpenClient(item.estabId, 'checklist')
                        }
                        className="text-left text-sm font-semibold text-[#1A1A18] hover:text-[#1B3A2E] hover:underline truncate block max-w-full"
                      >
                        {item.titulo}
                      </button>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8C7B6E]">
                      <span>{item.estabNome}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.subtitulo}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Validade {formatDateBR(item.validade)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <ValidadeBadge
                      status={item.status}
                      detailText={describeDaysDelta(item.days)}
                    />
                    {/* Ação primária (§62): renovar/atualizar no checklist
                        do cliente; o olho ao lado segue secundário. */}
                    <button
                      type="button"
                      onClick={() => executarAcaoPrimaria(acao.destino)}
                      className={classeBotaoPrimario}
                    >
                      <span>{acao.rotulo}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        item.origem === 'anexo' && item.anexo
                          ? onOpenAnexo(item.anexo)
                          : onOpenClient(item.estabId, 'checklist')
                      }
                      aria-label={
                        item.origem === 'anexo'
                          ? `Visualizar ${item.titulo}`
                          : `Abrir checklist de ${item.estabNome}`
                      }
                      title={
                        item.origem === 'anexo'
                          ? `Visualizar ${item.titulo}`
                          : `Abrir checklist de ${item.estabNome}`
                      }
                      className="p-1.5 rounded border border-[#E8D5CC] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors"
                    >
                      {item.origem === 'anexo' ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <ClipboardList className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                );
              })
            )}
          </div>
        </section>

        {/* Active Clients List */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold text-[#1B3A2E]">Clientes ativos</h2>
              <p className="text-xs text-[#8C7B6E] mt-0.5">
                Acesso rápido às fichas, checklist e visitas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('clientes')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3A2E] hover:text-[#B07A63] whitespace-nowrap shrink-0"
            >
              <span>Abrir carteira</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {loading ? (
              <div className="p-6 text-sm text-[#8C7B6E]">Carregando clientes...</div>
            ) : activeClients.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-[#6E5E52]">
                  Nenhum cliente ativo cadastrado ainda.
                </p>
                <button
                  type="button"
                  onClick={onNewClient}
                  className="px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
                >
                  Cadastrar primeiro cliente
                </button>
              </div>
            ) : (
              activeClients.slice(0, 6).map((client) => {
                const countAnexos = anexos.filter((a) => a.estabId === client.id).length;
                const countVisitas = visitas.filter((v) => v.estabId === client.id).length;
                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => onOpenClient(client.id, 'anexos')}
                    className="w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-[#FAF7F1]/80 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1A1A18] truncate">
                        {client.nome}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#8C7B6E]">
                        <SituacaoLabel situacao={client.situacao} />
                        {client.cidade && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{client.cidade}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <span className="text-xs text-[#8C7B6E] tabular-nums whitespace-nowrap shrink-0">
                      {countAnexos} anexo{countAnexos === 1 ? '' : 's'} · {countVisitas} visita
                      {countVisitas === 1 ? '' : 's'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Onda §59 — Verificações de eficácia: cobrança (vencidas primeiro). */}
      {!loading && alertasVerificacao.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1B3A2E]">
              Verificações de eficácia
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              RNCs com verificação vencida ou vencendo em até 3 dias — a RNC só pode ser
              resolvida com a verificação registrada.
            </p>
          </div>

          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {alertasVerificacao.slice(0, 6).map((alerta) => {
              const cliente = estabMap.get(alerta.estabId);
              const visita = visitas.find((v) => v.id === alerta.visitaId);
              const nc = visita?.ncs.find((n) => n.id === alerta.ncId);
              const vencida = alerta.estado === 'vencida';
              const acaoVerificacao = acaoPrimariaDoAlerta({
                tipo: 'verificacao-eficacia',
                visitaId: alerta.visitaId,
                ncId: alerta.ncId,
                estado: alerta.estado,
              });
              return (
                <div
                  key={`${alerta.visitaId}-${alerta.ncId}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF7F1]/80 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[11px] font-medium px-1.5 py-0.5 rounded shrink-0 ${
                          vencida
                            ? 'bg-[#F7E8E6] text-[#8F2D2D]'
                            : 'bg-[#F6ECE6] text-[#8A5641]'
                        }`}
                      >
                        {vencida
                          ? 'Verificação vencida'
                          : alerta.diasRestantes === 0
                            ? 'Vence hoje'
                            : `Vence em ${alerta.diasRestantes} dia${alerta.diasRestantes === 1 ? '' : 's'}`}
                      </span>
                      <p className="text-sm font-semibold text-[#1A1A18] truncate">
                        {alerta.descricao}
                      </p>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8C7B6E]">
                      <span>{cliente?.nome ?? 'Cliente'}</span>
                      <span aria-hidden="true">·</span>
                      <span>Visita de {formatDateBR(alerta.visitaData)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Prazo {formatDateBR(alerta.prazoVerificacao)}
                      </span>
                    </div>
                  </div>
                  {onOpenRnc && visita && nc && (
                    <button
                      type="button"
                      onClick={() => executarAcaoPrimaria(acaoVerificacao.destino)}
                      className={classeBotaoPrimario}
                    >
                      <span>{acaoVerificacao.rotulo}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}


      {/* §74 A3 — Prazos de ação corretiva das NCs (vencidos primeiro). */}
      {!loading && alertasNcPrazo.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1B3A2E]">
              Ações corretivas com prazo
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Não conformidades abertas com prazo de correção vencido ou vencendo em até 7 dias.
            </p>
          </div>
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {alertasNcPrazo.slice(0, 6).map((alerta) => {
              const cliente = estabMap.get(alerta.estabId);
              const visita = visitas.find((v) => v.id === alerta.visitaId);
              const nc = visita?.ncs.find((n) => n.id === alerta.ncId);
              const vencido = alerta.estado === 'vencido';
              const acao = acaoPrimariaDoAlerta({
                tipo: 'nc-prazo',
                visitaId: alerta.visitaId,
                ncId: alerta.ncId,
                estado: alerta.estado,
              });
              return (
                <div
                  key={`nc-${alerta.visitaId}-${alerta.ncId}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF7F1]/80 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded shrink-0 ${vencido ? 'bg-[#F7E8E6] text-[#8F2D2D]' : 'bg-[#F6ECE6] text-[#8A5641]'}`}>
                        {vencido
                          ? `Prazo vencido há ${Math.abs(alerta.diasRestantes)} dia${Math.abs(alerta.diasRestantes) === 1 ? '' : 's'}`
                          : alerta.diasRestantes === 0
                            ? 'Vence hoje'
                            : `Vence em ${alerta.diasRestantes} dia${alerta.diasRestantes === 1 ? '' : 's'}`}
                      </span>
                      <p className="text-sm font-semibold text-[#1A1A18] truncate">{alerta.descricao}</p>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8C7B6E]">
                      <span>{cliente?.nome ?? 'Cliente'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{alerta.setor}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Prazo {formatDateBR(alerta.prazo)}</span>
                    </div>
                  </div>
                  {onOpenRnc && visita && nc && (
                    <button type="button" onClick={() => executarAcaoPrimaria(acao.destino)} className={classeBotaoPrimario}>
                      <span>{acao.rotulo}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* §74 A6 — ARTs vencidas/vencendo em até 60 dias. */}
      {!loading && alertasArt.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1B3A2E]">ARTs vencendo</h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              ART vencida é atuar sem cobertura de responsabilidade técnica — renove antes do fim da vigência.
            </p>
          </div>
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {alertasArt.slice(0, 6).map((alerta) => {
              const cliente = alerta.estabId ? estabMap.get(alerta.estabId) : undefined;
              const vencida = alerta.estado === 'vencida';
              const acao = acaoPrimariaDoAlerta({
                tipo: 'art-vencendo',
                artId: alerta.artId,
                estado: alerta.estado,
              });
              return (
                <div
                  key={`art-${alerta.artId}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF7F1]/80 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded shrink-0 ${vencida ? 'bg-[#F7E8E6] text-[#8F2D2D]' : 'bg-[#F6ECE6] text-[#8A5641]'}`}>
                        {vencida
                          ? `ART vencida há ${Math.abs(alerta.diasRestantes)} dia${Math.abs(alerta.diasRestantes) === 1 ? '' : 's'}`
                          : alerta.diasRestantes === 0
                            ? 'Vence hoje'
                            : `Vence em ${alerta.diasRestantes} dia${alerta.diasRestantes === 1 ? '' : 's'}`}
                      </span>
                      <p className="text-sm font-semibold text-[#1A1A18] truncate">
                        {alerta.numero ? `ART ${alerta.numero}` : 'ART (sem número)'} — {alerta.atividade}
                      </p>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8C7B6E]">
                      {cliente && <span>{cliente.nome}</span>}
                      {cliente && <span aria-hidden="true">·</span>}
                      <span className="tabular-nums">Validade {formatDateBR(alerta.dataValidade)}</span>
                    </div>
                  </div>
                  <button type="button" onClick={() => executarAcaoPrimaria(acao.destino)} className={classeBotaoPrimario}>
                    <span>{acao.rotulo}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* §75 — vencimentos da operação do cliente. */}
      {!loading && (alertasOp.length > 0 || alertasCad.length > 0) && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1B3A2E]">Operação do cliente vencendo</h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Alvará sanitário, ASO, capacitação, calibração, iscas, certificado de fornecedor, lotes e mock recall — vencidos ou vencendo (certificado de fornecedor: até 60 dias; demais: 30 dias).
            </p>
          </div>
          {alertasCad.length > 0 && (
            <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
              {alertasCad.map((alerta) => (
                <div key={`cad-${alerta.estabId}`} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded shrink-0 ${alerta.estado === 'vencido' ? 'bg-[#F7E8E6] text-[#8F2D2D]' : 'bg-[#F6ECE6] text-[#8A5641]'}`}>
                        {alerta.estado === 'vencido'
                          ? `Vencido há ${Math.abs(alerta.dias)} dia${Math.abs(alerta.dias) === 1 ? '' : 's'}`
                          : alerta.dias === 0
                            ? 'Vence hoje'
                            : `Vence em ${alerta.dias} dia${alerta.dias === 1 ? '' : 's'}`}
                      </span>
                      <p className="text-sm font-semibold text-[#1A1A18] truncate">
                        {alerta.item} — {alerta.estabNome}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-[#8C7B6E] tabular-nums">
                      Validade {formatDateBR(alerta.data)}
                    </p>
                  </div>
                  <button type="button" onClick={() => onOpenClient(alerta.estabId, 'anexos')} className={classeBotaoPrimario}>
                    <span>Abrir dossiê</span>
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {alertasOp.slice(0, 8).map((alerta) => {
              const cliente = alerta.estabId ? estabMap.get(alerta.estabId) : undefined;
              const vencido = alerta.estado === 'vencido';
              return (
                <div
                  key={`op-${alerta.registroId}-${alerta.item}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded shrink-0 ${vencido ? 'bg-[#F7E8E6] text-[#8F2D2D]' : 'bg-[#F6ECE6] text-[#8A5641]'}`}>
                        {vencido
                          ? `Vencido há ${Math.abs(alerta.dias)} dia${Math.abs(alerta.dias) === 1 ? '' : 's'}`
                          : alerta.dias === 0
                            ? 'Vence hoje'
                            : `Vence em ${alerta.dias} dia${alerta.dias === 1 ? '' : 's'}`}
                      </span>
                      <p className="text-sm font-semibold text-[#1A1A18] truncate">
                        {alerta.item} — {alerta.titulo}
                      </p>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8C7B6E]">
                      {cliente && <span>{cliente.nome}</span>}
                      {cliente && <span aria-hidden="true">·</span>}
                      <span className="tabular-nums">{formatDateBR(alerta.data)}</span>
                    </div>
                  </div>
                  <button type="button" onClick={() => onNavigate('operacao')} className={classeBotaoPrimario}>
                    <span>Abrir operação</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* §76 — registros diários: sem lançamento F01 / NC proposta. */}
      {!loading && (alertasSemRegistro.length > 0 || propostasNc.length > 0) && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1B3A2E]">Registros diários pendentes</h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Equipamento sem lançamento de temperatura em dia já fechado e NC propostas aguardando sua decisão.
            </p>
          </div>
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {propostasNc.slice(0, 5).map((p) => (
              <div key={`nc-${p.origemId}`} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#1A1A18]">
                  NC proposta — {p.descricao}
                </p>
                <button type="button" onClick={() => onNavigate('operacao')} className={classeBotaoPrimario}>
                  <span>Decidir na operação</span>
                </button>
              </div>
            ))}
            {alertasSemRegistro.slice(0, 8).map((a) => {
              const cliente = a.estabId ? estabMap.get(a.estabId) : undefined;
              return (
                <div key={`sem-reg-${a.equipamentoId}`} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1A1A18] truncate">
                      Sem registro F01 — {a.titulo}
                    </p>
                    <p className="mt-1 text-xs text-[#8C7B6E]">
                      {cliente ? `${cliente.nome} · ` : ''}
                      {a.ultimoRegistro
                        ? `último lançamento em ${formatDateBR(a.ultimoRegistro)}`
                        : 'nenhum lançamento ainda'}
                    </p>
                  </div>
                  <button type="button" onClick={() => onNavigate('operacao')} className={classeBotaoPrimario}>
                    <span>Abrir operação</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* §76 — prazos de auditoria (campo, relatório, plano de ação). */}
      {!loading && alertasAud.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1B3A2E]">Auditorias — prazos</h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Campo, entrega de relatório e plano de ação dos achados — vencidos ou vencendo.
            </p>
          </div>
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {alertasAud.slice(0, 8).map((alerta, i) => {
              const vencido = alerta.estado === 'vencido';
              return (
                <div key={`aud-${alerta.auditoriaId}-${i}`} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded shrink-0 ${vencido ? 'bg-[#F7E8E6] text-[#8F2D2D]' : 'bg-[#F6ECE6] text-[#8A5641]'}`}>
                        {vencido
                          ? `Vencido há ${Math.abs(alerta.dias)} dia${Math.abs(alerta.dias) === 1 ? '' : 's'}`
                          : alerta.dias === 0
                            ? 'Vence hoje'
                            : `Vence em ${alerta.dias} dia${alerta.dias === 1 ? '' : 's'}`}
                      </span>
                      <p className="text-sm font-semibold text-[#1A1A18] truncate">
                        {alerta.item} — {alerta.auditadoNome}
                      </p>
                    </div>
                    <div className="mt-1 text-xs text-[#8C7B6E] tabular-nums">{formatDateBR(alerta.data)}</div>
                  </div>
                  <button type="button" onClick={() => onNavigate('auditorias')} className={classeBotaoPrimario}>
                    <span>Abrir auditorias</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Onda §59 — Lições aprendidas (últimos 90 dias). */}
      <LicoesResumoCard
        casos={casos ?? []}
        verificacoes={verificacoesEficacia ?? []}
        visitas={visitas}
      />

      {/* Prazos de exigências (módulo SIM) — só aparece quando há alerta */}
      {!loading && alertasExigencias.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold text-[#1B3A2E]">
                Prazos de exigências
              </h2>
              <p className="text-xs text-[#8C7B6E] mt-0.5">
                Exigências em aberto com prazo vencido ou vencendo em até 7 dias.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('exigencias')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3A2E] hover:text-[#B07A63] whitespace-nowrap shrink-0"
            >
              <span>Ver exigências</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {alertasExigencias.slice(0, 4).map(({ exigencia, cliente, prazoStatus }) => {
              const acao = acaoPrimariaDoAlerta({
                tipo: 'exigencia-prazo',
                exigenciaId: exigencia.id,
                status:
                  prazoStatus === 'vencido' || prazoStatus === 'vence_hoje'
                    ? prazoStatus
                    : 'vencendo',
              });
              return (
              <div
                key={exigencia.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF7F1]/80 transition-colors"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenExigencia(exigencia.id)}
                    className="text-left text-sm font-semibold text-[#1A1A18] hover:text-[#1B3A2E] hover:underline truncate block max-w-full"
                  >
                    {exigencia.titulo ?? exigencia.numero ?? 'Exigência sem título'}
                  </button>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8C7B6E]">
                    <span>{cliente?.nome ?? 'Cliente'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exigencia.origem}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Prazo {formatDateBR(exigencia.prazo)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <ExigenciaStatusBadge status={exigencia.status} />
                  <span className="text-xs font-medium text-[#7D4D39] whitespace-nowrap">
                    {describePrazo(exigencia.prazo)}
                  </span>
                  {/* Ação primária (§62): antes só o título era clicável. */}
                  <button
                    type="button"
                    onClick={() => executarAcaoPrimaria(acao.destino)}
                    className={classeBotaoPrimario}
                  >
                    <span>{acao.rotulo}</span>
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
