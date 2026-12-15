import { useMemo, useState } from 'react';
import { AlertTriangle, Calculator, CheckCircle2, Edit3, Plus, RefreshCw } from 'lucide-react';
import type { Preco } from '../types/domain';
import { formatDateBR } from '../utils/date';
import { parseValorDecimal } from '../services/financeiroLogic';
import {
  calcularPrecoPacote,
  calcularPrecoServico,
  formatarBRL,
} from '../services/precificacaoLogic';

interface PrecificacaoPageProps {
  precos: Preco[];
  loading: boolean;
  precosTableMissing?: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onEditarPremissas: () => void;
  onConfirmarPremissas: () => void;
}

interface SimuladorState {
  nome: string;
  th: string;
  tdesl: string;
  km: string;
  tdoc: string;
}

function formatPercentual(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—';
  return `${String(valor).replace('.', ',')}%`;
}

function formatHoras(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—';
  return `${String(valor).replace('.', ',')} h`;
}

function formatKm(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—';
  return `${String(valor).replace('.', ',')} km`;
}

export function PrecificacaoPage({
  precos,
  loading,
  precosTableMissing,
  loadError,
  onRetryLoad,
  onEditarPremissas,
  onConfirmarPremissas,
}: PrecificacaoPageProps) {
  const [simulador, setSimulador] = useState<SimuladorState>({
    nome: '',
    th: '',
    tdesl: '',
    km: '',
    tdoc: '',
  });
  // Simulador em modo pacote: serviços cadastrados selecionados por
  // checkbox; o total com desconto é calculado por calcularPrecoPacote
  // (desconto só com 2+ serviços, como na v17).
  const [modoSimulador, setModoSimulador] = useState<'avulso' | 'pacote'>('avulso');
  const [servicosPacote, setServicosPacote] = useState<string[]>([]);

  const premissas = useMemo(
    () => precos.find((p) => p.tipo === 'premissas') ?? null,
    [precos]
  );

  const servicos = useMemo(
    () =>
      precos
        .filter((p) => p.tipo === 'servico')
        .sort((a, b) => (a.nome ?? '').localeCompare(b.nome ?? '', 'pt-BR')),
    [precos]
  );

  const premissasConfirmadas = premissas?.confirmadas === true;

  const simulacao = useMemo(() => {
    if (!premissas) return null;
    const th = parseValorDecimal(simulador.th);
    const tdesl = parseValorDecimal(simulador.tdesl);
    const km = parseValorDecimal(simulador.km);
    const tdoc = parseValorDecimal(simulador.tdoc);
    if (th === null || tdesl === null || km === null || tdoc === null) return null;
    const servicoSimulado: Preco = {
      id: 'simulador',
      tipo: 'servico',
      nome: simulador.nome.trim() || 'Serviço simulado',
      pacote: null,
      th,
      tdesl,
      km,
      tdoc,
      entrega: null,
      hora: null,
      horaDesl: null,
      horaDoc: null,
      margem: null,
      imposto: null,
      desconto: null,
      arredondamento: null,
      contato: null,
      confirmadas: false,
      criadoEm: '',
      atualizadoEm: '',
    };
    return calcularPrecoServico(servicoSimulado, premissas);
  }, [premissas, simulador]);

  const simulacaoPacote = useMemo(() => {
    if (!premissas) return null;
    const selecionados = servicos
      .filter((s) => servicosPacote.includes(s.id))
      .map((s) => ({
        nome: s.nome ?? 'Serviço sem nome',
        th: s.th,
        tdesl: s.tdesl,
        km: s.km,
        tdoc: s.tdoc,
      }));
    return calcularPrecoPacote(selecionados, premissas);
  }, [premissas, servicos, servicosPacote]);

  const toggleServicoPacote = (id: string) =>
    setServicosPacote((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );

  const limparSimulador = () => {
    setSimulador({ nome: '', th: '', tdesl: '', km: '', tdoc: '' });
    setServicosPacote([]);
  };

  const setSimField = (field: keyof SimuladorState) => (value: string) =>
    setSimulador((prev) => ({ ...prev, [field]: value }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Precificação de serviços · Preços a partir das premissas
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Precificação</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Preços dos serviços calculados a partir das premissas — hora
            técnica, deslocamento, documentação, quilômetro, margem, imposto e
            desconto.
          </p>
        </div>
      </div>

      {precosTableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
        >
          <p className="font-semibold">Tabela de preços ainda não criada no Supabase</p>
          <p className="text-xs leading-relaxed mt-1">
            Execute a migração{' '}
            <code className="font-mono">
              supabase/migrations/003_onda1_modelos_precos.sql
            </code>{' '}
            no SQL Editor do Supabase para começar a precificar os serviços.
          </p>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Erro ao carregar a precificação</p>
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

      {/* Aviso de premissas não confirmadas — CONTRATO §3 regra 5 */}
      {!loading && premissas && !premissasConfirmadas && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex flex-col sm:flex-row sm:items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
            <p>
              <strong className="text-[#1B3A2E]">
                Confira as premissas antes de confirmar o preço.
              </strong>{' '}
              Veja se margem ({formatPercentual(premissas.margem)}), imposto (
              {formatPercentual(premissas.imposto)}) e desconto (
              {formatPercentual(premissas.desconto)}) estão certos e toque em
              &ldquo;Confirmar premissas&rdquo; — só então o preço vale como
              final.
            </p>
          </div>
          <button
            type="button"
            onClick={onConfirmarPremissas}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Confirmar premissas</span>
          </button>
        </div>
      )}

      {!loading && premissas && premissasConfirmadas && (
        <div
          role="note"
          className="p-4 rounded-lg bg-[#4A7A60] border border-[#4A7A60] text-sm text-[#FAF7F1] flex items-start gap-3"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <p>
            <strong>Premissas confirmadas pela RT.</strong> Os valores abaixo
            valem como preço final.
            <span className="text-xs text-[#6E5E52]">
              {' '}
              Última atualização: {formatDateBR(premissas.atualizadoEm)}.
            </span>
          </p>
        </div>
      )}

      {/* Premissas */}
      <section aria-labelledby="premissas-titulo" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2
            id="premissas-titulo"
            className="text-xl font-semibold text-[#1B3A2E]"
          >
            Premissas de cálculo
          </h2>
          {premissas && (
            <button
              type="button"
              onClick={onEditarPremissas}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Editar premissas</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E]">
            Carregando premissas...
          </div>
        ) : !premissas ? (
          <div className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E]">
            Premissas ainda não cadastradas no banco (registro de premissas da
            tabela de preços). Sem elas, os preços não podem ser calculados.
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Hora técnica</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#2F5240]">
                {premissas.hora !== null && premissas.hora !== undefined
                  ? formatarBRL(premissas.hora)
                  : '—'}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Hora de deslocamento</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#2F5240]">
                {premissas.horaDesl !== null && premissas.horaDesl !== undefined
                  ? formatarBRL(premissas.horaDesl)
                  : '—'}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Hora de documentação</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#2F5240]">
                {premissas.horaDoc !== null && premissas.horaDoc !== undefined
                  ? formatarBRL(premissas.horaDoc)
                  : '—'}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Quilômetro</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#2F5240]">
                {premissas.km !== null && premissas.km !== undefined
                  ? formatarBRL(premissas.km)
                  : '—'}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Margem</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#2F5240]">
                {formatPercentual(premissas.margem)}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Imposto</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#2F5240]">
                {formatPercentual(premissas.imposto)}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Desconto</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#2F5240]">
                {formatPercentual(premissas.desconto)}
              </p>
            </div>
            {premissas.contato?.trim() ? (
              <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
                <p className="text-xs text-[#8C7B6E]">Contato</p>
                <p className="mt-1.5 text-base font-medium text-[#1B3A2E] break-all">
                  {premissas.contato}
                </p>
              </div>
            ) : null}
          </div>
        )}
      </section>

      {/* Tabela de serviços */}
      <section aria-labelledby="servicos-titulo" className="space-y-3">
        <h2
          id="servicos-titulo"
          className="text-xl font-semibold text-[#1B3A2E]"
        >
          Serviços
          {premissas && !premissasConfirmadas && (
            <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded bg-[#F6ECE6] text-[#8A5641] align-middle">
              valores de exemplo
            </span>
          )}
        </h2>

        <ul className="text-xs text-[#8C7B6E] leading-relaxed space-y-1 list-disc pl-5">
          <li>Preço de tabela = custo direto + margem.</li>
          <li>Imposto por gross-up: tabela ÷ (1 − imposto).</li>
          <li>Preço final arredondado para cima, para a dezena de real.</li>
          <li>
            O desconto só se aplica ao total do pacote com mais de um serviço —
            no serviço avulso, o desconto é R$ 0,00. O preço “em pacote” de
            cada serviço abaixo é o preço dele com o desconto aplicado, válido
            dentro de um pacote com mais de um serviço (veja o total no
            Simulador, modo pacote).
          </li>
        </ul>

        <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
          {loading ? (
            <div className="p-8 text-sm text-[#8C7B6E]">Carregando serviços...</div>
          ) : servicos.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Calculator className="w-8 h-8 text-[#B07A63] mx-auto" />
              <p className="text-base font-medium text-[#1B3A2E]">
                Nenhum serviço cadastrado.
              </p>
              <p className="text-xs text-[#8C7B6E]">
                Os serviços vêm da tabela de preços (importação da v17).
              </p>
            </div>
          ) : (
            servicos.map((servico) => {
              const calculo = premissas ? calcularPrecoServico(servico, premissas) : null;
              // Preço do serviço dentro de um pacote (desconto aplicado):
              // só vale com mais de um serviço no pacote (v17).
              const calculoEmPacote = premissas
                ? calcularPrecoServico(servico, premissas, { aplicarDesconto: true })
                : null;
              return (
                <div key={servico.id} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-[#1B3A2E]">
                        {servico.nome ?? 'Serviço sem nome'}
                      </p>
                      {servico.pacote && (
                        <p className="text-xs text-[#8C7B6E] mt-0.5">
                          Pacote: {servico.pacote}
                        </p>
                      )}
                      {servico.entrega && (
                        <p className="text-sm text-[#1A1A18] mt-1 leading-relaxed">
                          {servico.entrega}
                        </p>
                      )}
                    </div>
                    <div className="text-xs text-[#6E5E52] tabular-nums shrink-0">
                      <span>{formatHoras(servico.th)} técnicas</span>
                      {' · '}
                      <span>{formatHoras(servico.tdesl)} deslocamento</span>
                      {' · '}
                      <span>{formatKm(servico.km)}</span>
                      {' · '}
                      <span>{formatHoras(servico.tdoc)} documentação</span>
                    </div>
                  </div>

                  {calculo ? (
                    <dl className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-3 border-t border-[#E8D5CC]">
                      <div>
                        <dt className="text-xs text-[#8C7B6E]">Custo direto</dt>
                        <dd className="mt-0.5 text-sm font-medium tabular-nums text-right text-[#1A1A18]">
                          {formatarBRL(calculo.custoDireto)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#8C7B6E]">
                          + Margem ({formatPercentual(premissas?.margem)})
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium tabular-nums text-right text-[#1A1A18]">
                          {formatarBRL(calculo.margemValor)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#8C7B6E]">
                          + Imposto ({formatPercentual(premissas?.imposto)} por
                          dentro)
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium tabular-nums text-right text-[#1A1A18]">
                          {formatarBRL(calculo.impostoValor)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#8C7B6E]">
                          − Desconto ({formatPercentual(premissas?.desconto)})
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium tabular-nums text-right text-[#1A1A18]">
                          {formatarBRL(calculo.descontoValor)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#8C7B6E]">
                          + Arredondamento (para a dezena)
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium tabular-nums text-right text-[#1A1A18]">
                          {formatarBRL(calculo.arredondamentoValor)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#8C7B6E]">
                          Preço final
                          {!premissasConfirmadas && (
                            <span className="text-[#8A5641]"> (exemplo)</span>
                          )}
                        </dt>
                        <dd className="mt-0.5 text-base font-semibold tabular-nums text-right text-[#1B3A2E]">
                          {formatarBRL(calculo.precoFinal)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#8C7B6E]">
                          Em pacote
                          {!premissasConfirmadas && (
                            <span className="text-[#8A5641]"> (exemplo)</span>
                          )}
                        </dt>
                        <dd className="mt-0.5 text-base font-semibold tabular-nums text-right text-[#1B3A2E]">
                          {calculoEmPacote
                            ? formatarBRL(calculoEmPacote.precoFinal)
                            : '—'}
                        </dd>
                        <dd className="text-xs text-right text-[#8C7B6E]">
                          Desconto de {formatPercentual(premissas?.desconto)}{' '}
                          aplicado sobre o valor sem arredondamento (
                          {formatarBRL(calculo.precoComImposto)})
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="text-xs text-[#8C7B6E] pt-3 border-t border-[#E8D5CC]">
                      Sem premissas cadastradas, o preço não pode ser calculado.
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Simulador */}
      <section aria-labelledby="simulador-titulo" className="space-y-3">
        <h2
          id="simulador-titulo"
          className="text-xl font-semibold text-[#1B3A2E]"
        >
          Simulador
        </h2>
        <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-4">
          <p className="text-sm text-[#6E5E52]">
            Simule um serviço avulso ou um pacote com mais de um serviço — o
            preço é calculado na hora com as premissas atuais.
            {premissas && !premissasConfirmadas && (
              <>
                {' '}
                <strong className="text-[#8A5641]">
                  Enquanto as premissas não forem confirmadas, o resultado é
                  exemplo, não preço final.
                </strong>
              </>
            )}
          </p>

          {premissas && (
            <div
              className="flex gap-2"
              role="group"
              aria-label="Modo do simulador"
            >
              <button
                type="button"
                onClick={() => setModoSimulador('avulso')}
                aria-pressed={modoSimulador === 'avulso'}
                className={`px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  modoSimulador === 'avulso'
                    ? 'bg-[#1B3A2E] text-[#FAF7F1]'
                    : 'border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
                }`}
              >
                Serviço avulso
              </button>
              <button
                type="button"
                onClick={() => setModoSimulador('pacote')}
                aria-pressed={modoSimulador === 'pacote'}
                className={`px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  modoSimulador === 'pacote'
                    ? 'bg-[#1B3A2E] text-[#FAF7F1]'
                    : 'border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
                }`}
              >
                Pacote (2+ serviços)
              </button>
            </div>
          )}

          {!premissas ? (
            <p className="text-sm text-[#8C7B6E]">
              Cadastre as premissas para usar o simulador.
            </p>
          ) : modoSimulador === 'avulso' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="lg:col-span-1">
                  <label
                    htmlFor="sim-nome"
                    className="block text-sm font-medium text-[#1B3A2E] mb-1"
                  >
                    Serviço
                  </label>
                  <input
                    id="sim-nome"
                    type="text"
                    value={simulador.nome}
                    onChange={(e) => setSimField('nome')(e.target.value)}
                    placeholder="Nome do serviço"
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sim-th"
                    className="block text-sm font-medium text-[#1B3A2E] mb-1"
                  >
                    Horas técnicas
                  </label>
                  <input
                    id="sim-th"
                    type="text"
                    inputMode="decimal"
                    value={simulador.th}
                    onChange={(e) => setSimField('th')(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sim-tdesl"
                    className="block text-sm font-medium text-[#1B3A2E] mb-1"
                  >
                    Horas deslocamento
                  </label>
                  <input
                    id="sim-tdesl"
                    type="text"
                    inputMode="decimal"
                    value={simulador.tdesl}
                    onChange={(e) => setSimField('tdesl')(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sim-km"
                    className="block text-sm font-medium text-[#1B3A2E] mb-1"
                  >
                    Quilômetros
                  </label>
                  <input
                    id="sim-km"
                    type="text"
                    inputMode="decimal"
                    value={simulador.km}
                    onChange={(e) => setSimField('km')(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sim-tdoc"
                    className="block text-sm font-medium text-[#1B3A2E] mb-1"
                  >
                    Horas documentação
                  </label>
                  <input
                    id="sim-tdoc"
                    type="text"
                    inputMode="decimal"
                    value={simulador.tdoc}
                    onChange={(e) => setSimField('tdoc')(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                  />
                </div>
              </div>

              {simulacao ? (
                <dl className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-4 border-t border-[#E8D5CC]">
                  <div>
                    <dt className="text-xs text-[#8C7B6E]">Custo direto</dt>
                    <dd className="mt-0.5 text-sm font-medium tabular-nums text-[#1A1A18]">
                      {formatarBRL(simulacao.custoDireto)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#8C7B6E]">+ Margem</dt>
                    <dd className="mt-0.5 text-sm font-medium tabular-nums text-[#1A1A18]">
                      {formatarBRL(simulacao.margemValor)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#8C7B6E]">
                      + Imposto ({formatPercentual(premissas?.imposto)} por
                      dentro)
                    </dt>
                    <dd className="mt-0.5 text-sm font-medium tabular-nums text-[#1A1A18]">
                      {formatarBRL(simulacao.impostoValor)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#8C7B6E]">− Desconto</dt>
                    <dd className="mt-0.5 text-sm font-medium tabular-nums text-[#1A1A18]">
                      {formatarBRL(simulacao.descontoValor)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#8C7B6E]">
                      + Arredondamento (para a dezena)
                    </dt>
                    <dd className="mt-0.5 text-sm font-medium tabular-nums text-[#1A1A18]">
                      {formatarBRL(simulacao.arredondamentoValor)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#8C7B6E]">
                      Preço final
                      {!premissasConfirmadas && (
                        <span className="text-[#8A5641]"> (exemplo)</span>
                      )}
                    </dt>
                    <dd className="mt-0.5 text-base font-semibold tabular-nums text-[#1B3A2E]">
                      {formatarBRL(simulacao.precoFinal)}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-xs text-[#8C7B6E] pt-4 border-t border-[#E8D5CC]">
                  Preencha as horas e os quilômetros (números, com ponto ou
                  vírgula) para ver o preço simulado.
                </p>
              )}

            </>
          ) : (
            <>
              {servicos.length === 0 ? (
                <p className="text-sm text-[#8C7B6E]">
                  Nenhum serviço cadastrado para montar o pacote.
                </p>
              ) : (
                <>
                  <fieldset>
                    <legend className="text-sm font-medium text-[#1B3A2E] mb-2">
                      Serviços do pacote
                    </legend>
                    <div className="space-y-2">
                      {servicos.map((servico) => {
                        const calculo = premissas
                          ? calcularPrecoServico(servico, premissas)
                          : null;
                        const selecionado = servicosPacote.includes(servico.id);
                        return (
                          <label
                            key={servico.id}
                            className="flex items-center justify-between gap-3 px-3 py-2 rounded-md border border-[#E8D5CC] bg-[#FAF7F1] cursor-pointer text-sm"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={selecionado}
                                onChange={() => toggleServicoPacote(servico.id)}
                                className="accent-[#1B3A2E] shrink-0"
                              />
                              <span className="text-[#1A1A18] truncate">
                                {servico.nome ?? 'Serviço sem nome'}
                              </span>
                            </span>
                            <span className="tabular-nums text-[#6E5E52] shrink-0">
                              {calculo ? formatarBRL(calculo.precoFinal) : '—'}{' '}
                              avulso
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  {simulacaoPacote && simulacaoPacote.itens.length > 0 ? (
                    <>
                      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#E8D5CC]">
                        <div>
                          <dt className="text-xs text-[#8C7B6E]">
                            Serviços selecionados
                          </dt>
                          <dd className="mt-0.5 text-sm font-medium tabular-nums text-[#1A1A18]">
                            {simulacaoPacote.itens.length}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#8C7B6E]">
                            Total sem desconto
                          </dt>
                          <dd className="mt-0.5 text-sm font-medium tabular-nums text-[#1A1A18]">
                            {formatarBRL(simulacaoPacote.totalSemDesconto)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#8C7B6E]">
                            − Desconto ({formatPercentual(premissas?.desconto)})
                          </dt>
                          <dd className="mt-0.5 text-sm font-medium tabular-nums text-[#1A1A18]">
                            {formatarBRL(simulacaoPacote.descontoValor)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#8C7B6E]">
                            Total do pacote
                            {!premissasConfirmadas && (
                              <span className="text-[#8A5641]"> (exemplo)</span>
                            )}
                          </dt>
                          <dd className="mt-0.5 text-base font-semibold tabular-nums text-[#1B3A2E]">
                            {formatarBRL(simulacaoPacote.totalPacote)}
                          </dd>
                        </div>
                      </dl>
                      <p className="text-xs text-[#8C7B6E] pt-2">
                        Total = soma dos preços “Em pacote” de cada serviço
                        acima; total sem desconto = soma dos preços finais
                        avulsos.
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-[#8C7B6E] pt-4 border-t border-[#E8D5CC]">
                      Selecione os serviços do pacote para ver o total com
                      desconto.
                    </p>
                  )}

                  {simulacaoPacote && simulacaoPacote.itens.length === 1 && (
                    <p className="text-xs text-[#8C7B6E]">
                      Com apenas 1 serviço o desconto não se aplica — o total
                      é o preço avulso dele. Selecione mais um serviço para
                      aplicar o desconto de pacote.
                    </p>
                  )}
                </>
              )}
            </>
          )}

          {premissas && (
            <button
              type="button"
              onClick={limparSimulador}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5 rotate-45" />
              <span>Limpar simulador</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
