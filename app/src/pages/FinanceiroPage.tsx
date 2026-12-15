import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Edit3, FileText, Plus, RefreshCw } from 'lucide-react';
import type { Estab, Financeiro, OperacaoRegistro, OperacaoRegistroInput, Tempo } from '../types/domain';
import { formatDateBR, toISODateLocal } from '../utils/date';
import {
  exportarFinanceiroCsv,
  resumoPeriodo,
  type ContratoRecorrente,
} from '../services/financeiroRecorrente';
import { dadoNumero, dadoTexto } from '../services/operacaoLogic';
import { cruzarHorasFaturado } from '../services/dossieLogic';
import {
  formatarValorBRL,
  preverProximoNumeroRecibo,
  validarFormaPagamentoNoPagamento,
} from '../services/financeiroLogic';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface FinanceiroPageProps {
  estabs: Estab[];
  financeiro: Financeiro[];
  /** Contador de recibos (somente leitura aqui): alimenta a prévia do
   *  próximo número REC exibida no diálogo de confirmação. */
  contadorRecibos: number;
  loading: boolean;
  financeiroTableMissing: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  /** Achado 3: recebe o cliente do filtro atual (undefined = todos) para
   *  pré-preencher o cliente do novo lançamento. */
  onNewLancamento: (estabId?: string) => void;
  onEditLancamento: (lancamento: Financeiro) => void;
  /** Chamado só após a confirmação no diálogo (com a forma de
   *  pagamento informada no ato). Resolve quando o pagamento gravar. */
  onMarcarPago: (id: string, formaPagamento: string) => Promise<void>;
  onVerRecibo: (lancamento: Financeiro) => void;
  /** Achado 5: o nome do cliente em cada lançamento abre a ficha dele. */
  onOpenClient?: (
    estabId: string,
    initialTab?: 'anexos' | 'checklist' | 'visitas'
  ) => void;
  // Onda §75 — contratos recorrentes (coleção operacional) + geração
  // de cobranças mensais. Opcionais p/ não quebrar outros usos.
  operacao?: OperacaoRegistro[];
  // §76 (A31): horas registradas p/ cruzar com faturado/recebido.
  tempo?: Tempo[];
  onCreateContrato?: (input: OperacaoRegistroInput) => Promise<void>;
  onGerarRecorrentes?: (contrato: OperacaoRegistro) => Promise<number>;
}

type StatusFilter = 'todos' | 'aberto' | 'pago' | 'vencido';
type TipoFilter = 'todos' | 'receber' | 'pagar';

function isVencido(lancamento: Financeiro, hoje: string): boolean {
  return (
    !lancamento.pago &&
    lancamento.vencimento !== null &&
    lancamento.vencimento < hoje
  );
}

export function FinanceiroPage({
  estabs,
  financeiro,
  contadorRecibos,
  loading,
  financeiroTableMissing,
  loadError,
  onRetryLoad,
  onNewLancamento,
  onEditLancamento,
  onMarcarPago,
  onVerRecibo,
  onOpenClient,
  operacao,
  tempo,
  onCreateContrato,
  onGerarRecorrentes,
}: FinanceiroPageProps) {
  const [clientFilter, setClientFilter] = useState('__todos__');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [tipoFilter, setTipoFilter] = useState<TipoFilter>('todos');
  // Achado 3: o novo lançamento já nasce com o cliente do filtro atual.
  const handleNewLancamento = () =>
    onNewLancamento(clientFilter === '__todos__' ? undefined : clientFilter);
  // Confirmação de pagamento (bug 1 da simulação): o botão "Marcar como
  // pago" só abre o diálogo — o número de recibo só é gerado na
  // confirmação, nunca na abertura do diálogo.
  const [pagamentoPendente, setPagamentoPendente] = useState<Financeiro | null>(null);
  const [formaPagamentoConfirmacao, setFormaPagamentoConfirmacao] = useState('');
  const [confirmandoPagamento, setConfirmandoPagamento] = useState(false);

  // Prévia somente-leitura do número REC que será gerado (só para
  // "receber"; "pagar" não gera recibo). Não avança o contador.
  const numeroReciboPrevisto = useMemo(() => {
    if (!pagamentoPendente || pagamentoPendente.tipo !== 'receber') return null;
    return preverProximoNumeroRecibo(
      contadorRecibos,
      new Date().getFullYear(),
      financeiro.map((l) => l.numero)
    );
  }, [pagamentoPendente, contadorRecibos, financeiro]);

  const erroFormaPagamento = validarFormaPagamentoNoPagamento(formaPagamentoConfirmacao);

  // Onda §75 — contratos recorrentes + CSV do contador + resumo.
  const contratos = (operacao ?? []).filter(
    (r) => r.tipo === 'contrato-recorrente'
  );
  const [contratoFormAberto, setContratoFormAberto] = useState(false);
  const [contratoTitulo, setContratoTitulo] = useState('');
  const [contratoEstabId, setContratoEstabId] = useState('');
  const [contratoValor, setContratoValor] = useState('');
  const [contratoDia, setContratoDia] = useState('10');
  const [contratoInicio, setContratoInicio] = useState(() =>
    toISODateLocal(new Date()).slice(0, 7)
  );
  const [contratoErro, setContratoErro] = useState<string | null>(null);
  const [gerandoId, setGerandoId] = useState<string | null>(null);
  const [geracaoMsg, setGeracaoMsg] = useState<string | null>(null);
  const hojeMes = toISODateLocal(new Date()).slice(0, 7);
  const [csvDe, setCsvDe] = useState(`${hojeMes}-01`);
  const [csvAte, setCsvAte] = useState(toISODateLocal(new Date()));
  const resumo = resumoPeriodo(financeiro, csvDe || null, csvAte || null);
  // §76 (A31): mesmo período do CSV/resumo acima.
  const horasFaturado = cruzarHorasFaturado(
    tempo ?? [], financeiro, estabs, csvDe || null, csvAte || null
  );

  const salvarContrato = async () => {
    if (!onCreateContrato) return;
    const valor = Number(contratoValor.replace(',', '.'));
    if (!contratoTitulo.trim() || !contratoEstabId || !Number.isFinite(valor) || valor <= 0) {
      setContratoErro('Informe título, cliente e valor mensal válido.');
      return;
    }
    const dia = Math.min(31, Math.max(1, Number(contratoDia) || 10));
    try {
      await onCreateContrato({
        estabId: contratoEstabId,
        tipo: 'contrato-recorrente',
        titulo: contratoTitulo.trim(),
        dados: {
          tipo: 'receber',
          descricao: contratoTitulo.trim(),
          valor,
          diaVencimento: dia,
          inicio: contratoInicio,
          fim: null,
          ativo: true,
          formaPagamento: null,
          obs: null,
        },
        vencimento: null,
        ativo: true,
      });
      setContratoFormAberto(false);
      setContratoTitulo('');
      setContratoValor('');
      setContratoErro(null);
    } catch (err) {
      setContratoErro(err instanceof Error ? err.message : 'Não foi possível salvar o contrato.');
    }
  };

  const gerarDoContrato = async (contrato: OperacaoRegistro) => {
    if (!onGerarRecorrentes) return;
    setGerandoId(contrato.id);
    setGeracaoMsg(null);
    try {
      const n = await onGerarRecorrentes(contrato);
      setGeracaoMsg(
        n === 0
          ? 'Nenhuma cobrança nova: as competências até hoje já estavam geradas.'
          : `${n} cobrança(s) mensal(is) gerada(s) a partir do contrato.`
      );
    } catch (err) {
      setGeracaoMsg(err instanceof Error ? err.message : 'Não foi possível gerar as cobranças.');
    } finally {
      setGerandoId(null);
    }
  };

  const baixarCsv = () => {
    const csv = exportarFinanceiroCsv(
      financeiro,
      { de: csvDe || null, ate: csvAte || null },
      (id) => estabs.find((e) => e.id === id)?.nome
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financeiro-${csvDe || 'inicio'}-a-${csvAte || 'hoje'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fecharConfirmacaoPagamento = () => {
    if (confirmandoPagamento) return;
    setPagamentoPendente(null);
    setFormaPagamentoConfirmacao('');
  };

  const confirmarPagamento = async () => {
    if (!pagamentoPendente || erroFormaPagamento || confirmandoPagamento) return;
    setConfirmandoPagamento(true);
    try {
      await onMarcarPago(pagamentoPendente.id, formaPagamentoConfirmacao.trim());
      setPagamentoPendente(null);
      setFormaPagamentoConfirmacao('');
    } finally {
      setConfirmandoPagamento(false);
    }
  };

  const hoje = new Date();
  const hojeISO = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(
    hoje.getDate()
  ).padStart(2, '0')}`;

  const estabMap = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);

  const filtered = useMemo(() => {
    return financeiro
      .filter((l) => {
        if (clientFilter !== '__todos__' && l.estabId !== clientFilter) return false;
        if (tipoFilter !== 'todos' && l.tipo !== tipoFilter) return false;
        if (statusFilter === 'aberto' && l.pago) return false;
        if (statusFilter === 'pago' && !l.pago) return false;
        if (statusFilter === 'vencido' && !isVencido(l, hojeISO)) return false;
        return true;
      })
      .sort((a, b) => {
        const va = a.vencimento ?? '9999-12-31';
        const vb = b.vencimento ?? '9999-12-31';
        return va.localeCompare(vb);
      });
    // hojeISO é estável dentro do dia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [financeiro, clientFilter, statusFilter, tipoFilter]);

  const totais = useMemo(() => {
    let aReceberAberto = 0;
    let aPagarAberto = 0;
    let recebido = 0;
    let pago = 0;
    for (const l of financeiro) {
      if (l.tipo === 'receber') {
        if (l.pago) recebido += l.valor;
        else aReceberAberto += l.valor;
      } else {
        if (l.pago) pago += l.valor;
        else aPagarAberto += l.valor;
      }
    }
    return { aReceberAberto, aPagarAberto, recebido, pago };
  }, [financeiro]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Contas a receber e a pagar · Recibos
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Financeiro</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Lançamentos por cliente, com vencimento, status e recibo gerado ao
            marcar como recebido (contas a pagar não geram recibo).
          </p>
        </div>

        <button
          type="button"
          onClick={handleNewLancamento}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo lançamento</span>
        </button>
      </div>

      {/* Aviso do contador — CONTRATO §3.4 */}
      <div
        role="note"
        className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex items-start gap-3"
      >
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
        <p>
          <strong className="text-[#1B3A2E]">Campos do recibo a confirmar com o contador</strong>{' '}
          — nenhum recibo real deve ser emitido.
        </p>
      </div>

      {!financeiroTableMissing && loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Erro ao carregar o financeiro</p>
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

      {financeiroTableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
            <div className="space-y-1">
              <p className="font-semibold text-[#1B3A2E]">
                Tabelas do Bloco 2A ainda não criadas no banco
              </p>
              <p className="text-xs leading-relaxed">
                Aplique a migração{' '}
                <code className="px-1 py-0.5 rounded bg-[#FAF7F1] text-[#1B3A2E]">
                  supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql
                </code>{' '}
                no SQL Editor do Supabase e clique em &ldquo;Tentar novamente&rdquo;.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Recarregando...' : 'Tentar novamente'}</span>
          </button>
        </div>
      )}

      {/* Totais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
          <p className="text-xs text-[#8C7B6E]">A receber em aberto</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#2F5240]">
            {formatarValorBRL(totais.aReceberAberto)}
          </p>
        </div>
        <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
          <p className="text-xs text-[#8C7B6E]">A pagar em aberto</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#A63D3D]">
            {formatarValorBRL(totais.aPagarAberto)}
          </p>
        </div>
        <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
          <p className="text-xs text-[#8C7B6E]">Recebido</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#4A7A60]">
            {formatarValorBRL(totais.recebido)}
          </p>
        </div>
        <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
          <p className="text-xs text-[#8C7B6E]">Pago</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#8C7B6E]">
            {formatarValorBRL(totais.pago)}
          </p>
        </div>
      </div>

      {/* Onda §75 — contratos recorrentes + exportação p/ contador */}
      <section className="rounded-lg bg-white border border-[#E8D5CC] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#1B3A2E]">Contratos recorrentes</h2>
            <p className="text-xs text-[#8C7B6E]">
              Cobrança mensal fixa (ex.: RT 10h/mês) sem redigitar: gere as
              competências vencidas quando quiser — gerar de novo não duplica.
            </p>
          </div>
          {onCreateContrato && (
            <button
              type="button"
              onClick={() => setContratoFormAberto((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1]"
            >
              <Plus className="w-4 h-4" /> Novo contrato
            </button>
          )}
        </div>
        {contratoFormAberto && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            <input value={contratoTitulo} onChange={(e) => setContratoTitulo(e.target.value)} placeholder="Descrição (ex.: RT mensal 10h)" className="px-2 py-1.5 text-sm rounded-md border border-[#CDA08C]" />
            <select value={contratoEstabId} onChange={(e) => setContratoEstabId(e.target.value)} className="px-2 py-1.5 text-sm rounded-md border border-[#CDA08C]" aria-label="Cliente do contrato">
              <option value="">Cliente…</option>
              {estabs.filter((e) => !e.arquivado).map((e) => (
                <option key={e.id} value={e.id}>{e.nome}</option>
              ))}
            </select>
            <input value={contratoValor} onChange={(e) => setContratoValor(e.target.value)} placeholder="Valor mensal (R$)" inputMode="decimal" className="px-2 py-1.5 text-sm rounded-md border border-[#CDA08C]" />
            <label className="text-xs text-[#5C554D]">Dia do vencimento
              <input type="number" min={1} max={31} value={contratoDia} onChange={(e) => setContratoDia(e.target.value)} className="mt-0.5 w-full px-2 py-1.5 text-sm rounded-md border border-[#CDA08C]" />
            </label>
            <label className="text-xs text-[#5C554D]">Início (mês)
              <input type="month" value={contratoInicio} onChange={(e) => setContratoInicio(e.target.value)} className="mt-0.5 w-full px-2 py-1.5 text-sm rounded-md border border-[#CDA08C]" />
            </label>
            <button type="button" onClick={() => void salvarContrato()} className="px-3 py-1.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1]">Salvar contrato</button>
            {contratoErro && <p className="text-sm text-red-700 sm:col-span-2">{contratoErro}</p>}
          </div>
        )}
        {contratos.length === 0 ? (
          <p className="text-sm text-[#5C554D]">Nenhum contrato recorrente cadastrado.</p>
        ) : (
          <ul className="divide-y divide-[#E8D5CC]">
            {contratos.map((c) => (
              <li key={c.id} className="py-2 flex flex-wrap items-center gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1A1A18]">{c.titulo}</p>
                  <p className="text-xs text-[#8C7B6E]">
                    {estabs.find((e) => e.id === c.estabId)?.nome ?? 'Sem cliente'} ·{' '}
                    {formatarValorBRL(dadoNumero(c.dados, 'valor') ?? 0)}/mês · vence dia{' '}
                    {dadoNumero(c.dados, 'diaVencimento') ?? '—'} · desde{' '}
                    {dadoTexto(c.dados, 'inicio') ?? '—'}
                    {c.ativo ? '' : ' · inativo'}
                  </p>
                </div>
                {onGerarRecorrentes && c.ativo && (
                  <button
                    type="button"
                    disabled={gerandoId === c.id}
                    onClick={() => void gerarDoContrato(c)}
                    className="ml-auto px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] disabled:opacity-60"
                  >
                    {gerandoId === c.id ? 'Gerando…' : 'Gerar cobranças até hoje'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {geracaoMsg && <p className="text-sm text-[#2F5240]">{geracaoMsg}</p>}
        <div className="flex flex-wrap items-end gap-2 border-t border-[#E8D5CC] pt-3">
          <label className="text-xs text-[#5C554D]">Período — de
            <input type="date" value={csvDe} onChange={(e) => setCsvDe(e.target.value)} className="mt-0.5 block px-2 py-1.5 text-sm rounded-md border border-[#CDA08C]" />
          </label>
          <label className="text-xs text-[#5C554D]">até
            <input type="date" value={csvAte} onChange={(e) => setCsvAte(e.target.value)} className="mt-0.5 block px-2 py-1.5 text-sm rounded-md border border-[#CDA08C]" />
          </label>
          <button type="button" onClick={baixarCsv} className="px-3 py-1.5 text-sm font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E]">
            Exportar CSV p/ contador
          </button>
          <p className="text-xs text-[#5C554D]">
            No período: recebido {formatarValorBRL(resumo.recebido)} · a receber{' '}
            {formatarValorBRL(resumo.aReceber)} · pago {formatarValorBRL(resumo.pago)} ·
            a pagar {formatarValorBRL(resumo.aPagar)} · saldo realizado{' '}
            {formatarValorBRL(resumo.saldoRealizado)}
          </p>
        </div>
      </section>

      {/* §76 (A31) Horas × faturado × recebido — visão interna da RT.
          Semântica: horas pela data do registro; faturado pelo
          vencimento; recebido pela data do pagamento; aberto é a
          foto atual. Sem hora registrada, R$/h não é calculado. */}
      <section className="rounded-lg bg-white border border-[#E8D5CC] p-4 space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-[#1B3A2E]">
            Horas × faturado × recebido
          </h2>
          <p className="text-xs text-[#8C7B6E]">
            Por cliente, no período acima. Leitura interna — não vai para
            recibo nem documento do cliente.
          </p>
        </div>
        {horasFaturado.length === 0 ? (
          <p className="text-sm text-[#5C554D]">
            Sem horas nem cobranças no período.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[#8C7B6E] border-b border-[#E8D5CC]">
                  <th className="py-1 pr-2">Cliente</th>
                  <th className="py-1 pr-2 tabular-nums">Horas</th>
                  <th className="py-1 pr-2 tabular-nums">Faturado</th>
                  <th className="py-1 pr-2 tabular-nums">Recebido</th>
                  <th className="py-1 pr-2 tabular-nums">Em aberto</th>
                  <th className="py-1 pr-2 tabular-nums">Faturado/h</th>
                  <th className="py-1 tabular-nums">Recebido/h</th>
                </tr>
              </thead>
              <tbody>
                {horasFaturado.map((l) => (
                  <tr key={l.estabId} className="border-b border-[#EFE9DA] align-top">
                    <td className="py-2 pr-2">
                      <span className="font-medium text-[#1A1A18]">{l.estabNome}</span>
                      <span className="block text-xs text-[#8C7B6E]">{l.leitura}</span>
                    </td>
                    <td className="py-2 pr-2 tabular-nums">
                      {l.horas.toLocaleString('pt-BR')} h
                      <span className="block text-xs text-[#8C7B6E]">{l.registrosTempo} registro(s)</span>
                    </td>
                    <td className="py-2 pr-2 tabular-nums">{formatarValorBRL(l.faturado)}</td>
                    <td className="py-2 pr-2 tabular-nums">{formatarValorBRL(l.recebido)}</td>
                    <td className="py-2 pr-2 tabular-nums">{formatarValorBRL(l.aberto)}</td>
                    <td className="py-2 pr-2 tabular-nums">
                      {l.faturadoPorHora === null ? '—' : formatarValorBRL(l.faturadoPorHora)}
                    </td>
                    <td className="py-2 tabular-nums">
                      {l.recebidoPorHora === null ? '—' : formatarValorBRL(l.recebidoPorHora)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label htmlFor="financeiro-client-filter" className="sr-only">
            Filtrar por cliente
          </label>
          <select
            id="financeiro-client-filter"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="__todos__">Todos os clientes</option>
            {estabs.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="financeiro-status-filter" className="sr-only">
            Filtrar por status
          </label>
          <select
            id="financeiro-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">Todos os status</option>
            <option value="aberto">Em aberto</option>
            <option value="pago">Pagos</option>
            <option value="vencido">Vencidos</option>
          </select>
        </div>

        <div>
          <label htmlFor="financeiro-tipo-filter" className="sr-only">
            Filtrar por tipo
          </label>
          <select
            id="financeiro-tipo-filter"
            value={tipoFilter}
            onChange={(e) => setTipoFilter(e.target.value as TipoFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">Todos os tipos</option>
            <option value="receber">A receber</option>
            <option value="pagar">A pagar</option>
          </select>
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando lançamentos...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhum lançamento encontrado.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Registre um novo lançamento ou ajuste os filtros acima.
            </p>
            <button
              type="button"
              onClick={handleNewLancamento}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo lançamento</span>
            </button>
          </div>
        ) : (
          filtered.map((lancamento) => {
            const cliente = estabMap.get(lancamento.estabId);
            const vencido = isVencido(lancamento, hojeISO);
            // Auditoria de UX (#4/A3): lançamento pago mostra UM selo —
            // "Recebido" ou "Pago" — e o selo de tipo ("A receber")
            // some; em aberto, o tipo e o status aparecem separados.
            const pagoLabel = lancamento.tipo === 'receber' ? 'Recebido' : 'Pago';
            const statusLabel = vencido ? 'Vencido' : 'Em aberto';
            const statusClass = vencido
              ? 'bg-[#F7E8E6] text-[#8F2D2D]'
              : 'bg-[#F6ECE6] text-[#8A5641]';
            return (
              <div
                key={lancamento.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-[#1B3A2E]">
                      {lancamento.descricao}
                    </span>
                    {lancamento.pago ? (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#4A7A60] text-[#FAF7F1]">
                        {pagoLabel}
                      </span>
                    ) : (
                      <>
                        <span
                          className={`text-xs px-2 py-0.5 rounded font-medium ${
                            lancamento.tipo === 'receber'
                              ? 'bg-[#4A7A60] text-[#FAF7F1]'
                              : 'bg-[#F6ECE6] text-[#8A5641]'
                          }`}
                        >
                          {lancamento.tipo === 'receber' ? 'A receber' : 'A pagar'}
                        </span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded font-medium ${statusClass}`}
                        >
                          {statusLabel}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52] tabular-nums">
                    {cliente && onOpenClient ? (
                      <button
                        type="button"
                        onClick={() => onOpenClient(cliente.id, 'anexos')}
                        title={`Abrir ficha de ${cliente.nome}`}
                        className="font-medium text-[#1A1A18] hover:text-[#1B3A2E] hover:underline"
                      >
                        {cliente.nome}
                      </button>
                    ) : (
                      <span className="font-medium text-[#1A1A18]">
                        {cliente?.nome ?? 'Cliente não localizado'}
                      </span>
                    )}
                    <span>
                      Valor:{' '}
                      <strong className="text-[#1B3A2E]">
                        {formatarValorBRL(lancamento.valor)}
                      </strong>
                    </span>
                    <span>Vencimento: {formatDateBR(lancamento.vencimento)}</span>
                    {lancamento.pagoEm && (
                      <span>
                        {lancamento.tipo === 'receber' ? 'Recebido' : 'Pago'} em:{' '}
                        {formatDateBR(lancamento.pagoEm)}
                      </span>
                    )}
                    {lancamento.numero && (
                      <span className="font-medium text-[#1B3A2E]">
                        Recibo {lancamento.numero}
                      </span>
                    )}
                    {lancamento.formaPagamento && (
                      <span>{lancamento.formaPagamento}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {lancamento.pago && lancamento.numero && (
                    <button
                      type="button"
                      onClick={() => onVerRecibo(lancamento)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Ver recibo</span>
                    </button>
                  )}
                  {!lancamento.pago && (
                    <button
                      type="button"
                      onClick={() => {
                        setPagamentoPendente(lancamento);
                        setFormaPagamentoConfirmacao(
                          lancamento.formaPagamento ?? ''
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {lancamento.tipo === 'receber'
                          ? 'Marcar como recebido'
                          : 'Marcar como pago'}
                      </span>
                    </button>
                  )}
                  {!lancamento.pago && (
                    <button
                      type="button"
                      onClick={() => onEditLancamento(lancamento)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Confirmação de pagamento (bugs 1 e 4 da simulação): mostra o
          número REC que será gerado e pede a forma de pagamento no ato,
          porque o lançamento pago não pode ser editado depois. O número
          só é gerado ao confirmar — cancelar não queima número nenhum. */}
      {pagamentoPendente && (
        <ConfirmDialog
          open
          title={
            pagamentoPendente.tipo === 'receber'
              ? 'Marcar como recebido?'
              : 'Marcar como pago?'
          }
          description={
            pagamentoPendente.tipo === 'receber'
              ? `O lançamento "${pagamentoPendente.descricao}" (${formatarValorBRL(pagamentoPendente.valor)}) será marcado como recebido e o recibo ${numeroReciboPrevisto ?? '—'} será gerado. O número não pode ser reutilizado nem alterado depois.`
              : `O lançamento "${pagamentoPendente.descricao}" (${formatarValorBRL(pagamentoPendente.valor)}) será marcado como pago. Contas a pagar não geram recibo. Lançamentos pagos não podem ser editados.`
          }
          confirmLabel={
            pagamentoPendente.tipo === 'receber'
              ? 'Confirmar recebimento'
              : 'Confirmar pagamento'
          }
          confirmDisabled={erroFormaPagamento !== null}
          loading={confirmandoPagamento}
          onConfirm={() => void confirmarPagamento()}
          onCancel={fecharConfirmacaoPagamento}
        >
          <div>
            <label
              htmlFor="confirmar-pagamento-forma"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Forma de pagamento *
            </label>
            <input
              id="confirmar-pagamento-forma"
              type="text"
              value={formaPagamentoConfirmacao}
              onChange={(e) => setFormaPagamentoConfirmacao(e.target.value)}
              placeholder="Ex.: Pix, boleto, transferência"
              disabled={confirmandoPagamento}
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 disabled:opacity-60"
            />
            <p className="mt-1 text-xs text-[#8C7B6E]">
              Obrigatória: é a forma que vai constar no recibo e não dá para
              completar depois.
            </p>
          </div>
        </ConfirmDialog>
      )}
    </div>
  );
}
