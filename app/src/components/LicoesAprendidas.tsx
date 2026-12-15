import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, RotateCcw, TrendingUp } from 'lucide-react';
import {
  TIPO_DESVIO_LABEL,
  type Caso,
  type TipoDesvio,
  type VerificacaoEficacia,
  type Visita,
} from '../types/domain';
import { toISODateLocal } from '../utils/date';
import {
  licoesAprendidas,
  type PeriodoIndicadores,
} from '../services/indicadoresQualidade';

function periodoUltimosDias(dias: number, hojeIso: string): PeriodoIndicadores {
  const fim = hojeIso;
  const inicio = toISODateLocal(
    new Date(Date.parse(`${hojeIso}T00:00:00.000Z`) - (dias - 1) * 86_400_000)
  );
  return { inicio, fim };
}

function rotuloDesvio(tipo: TipoDesvio | null): string {
  return tipo ? TIPO_DESVIO_LABEL[tipo] : 'Sem classificação';
}

/**
 * Cartão compacto "Lições — últimos 90 dias" (onda §59, InicioPage):
 * Top 3 desvios + 1 linha de ações que funcionaram + 1 linha de
 * reincidências. Cálculo puro em tempo real, sem tabela de resumo.
 * Sem dados, texto honesto — nunca zeros fingindo análise.
 */
export function LicoesResumoCard({
  casos,
  verificacoes,
  visitas,
  hoje,
}: {
  casos: Caso[];
  verificacoes: VerificacaoEficacia[];
  // Onda §62 (item 5): com as visitas, o cartão declara quantas NCs
  // ficaram fora da conta por não terem caso técnico vinculado (a
  // seção do cliente já declarava; o cartão da Início, não).
  visitas?: Visita[];
  hoje?: string;
}) {
  const hojeIso = hoje ?? toISODateLocal(new Date());
  const periodo = periodoUltimosDias(90, hojeIso);
  const licoes = useMemo(
    () => licoesAprendidas(casos, verificacoes, undefined, undefined, periodo),
    // periodo é derivado de hojeIso a cada render; a dependência real é hojeIso.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [casos, verificacoes, hojeIso]
  );
  // `licoesAprendidas` só conta `ncsSemCaso` no escopo de um cliente
  // (visitas + estabId); o total da Início é a soma dessa mesma conta
  // por cliente, no mesmo período — mesma regra, sem duplicá-la aqui.
  const ncsSemCaso = useMemo(() => {
    if (!visitas || visitas.length === 0) return 0;
    const estabIds = [...new Set(visitas.map((v) => v.estabId))];
    return estabIds.reduce(
      (soma, estabId) =>
        soma + licoesAprendidas(casos, verificacoes, visitas, estabId, periodo).ncsSemCaso,
      0
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [casos, verificacoes, visitas, hojeIso]);

  const semDados = licoes.casosConsiderados === 0 && licoes.baseVerificacoes === 0;

  return (
    <section
      aria-label="Lições aprendidas — últimos 90 dias"
      className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3"
    >
      <div className="flex items-start gap-3">
        <BookOpen className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
        <div>
          <h2 className="text-xl font-semibold text-[#1B3A2E]">
            Lições aprendidas — últimos 90 dias
          </h2>
          <p className="text-xs text-[#8C7B6E] mt-0.5">
            Calculado de {licoes.baseVerificacoes} verificaç
            {licoes.baseVerificacoes === 1 ? 'ão' : 'ões'} ·{' '}
            {licoes.casosConsiderados} caso{licoes.casosConsiderados === 1 ? '' : 's'} no
            período
            {ncsSemCaso > 0 &&
              ` · ${ncsSemCaso} NC${ncsSemCaso === 1 ? '' : 's'} fora da conta por não ter${ncsSemCaso === 1 ? '' : 'em'} caso técnico vinculado`}
            .
          </p>
        </div>
      </div>

      {semDados ? (
        <p className="text-sm text-[#8C7B6E]">
          Sem verificações registradas no período — as lições aparecem quando as
          verificações forem feitas.
        </p>
      ) : (
        <div className="space-y-3 text-sm">
          <div>
            <p className="text-xs font-medium text-[#1B3A2E] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#B07A63]" />
              <span>Desvios que mais se repetem</span>
            </p>
            {licoes.desviosMaisFrequentes.length === 0 ? (
              <p className="mt-1 text-xs text-[#8C7B6E]">
                Nenhum caso no período.
              </p>
            ) : (
              <ul className="mt-1 space-y-1">
                {licoes.desviosMaisFrequentes.slice(0, 3).map((d) => (
                  <li key={d.tipoDesvio ?? 'sem-classificacao'} className="tabular-nums">
                    {rotuloDesvio(d.tipoDesvio)} — <strong>{d.total}</strong>
                    {d.reincidencias > 0 &&
                      ` (${d.reincidencias} reincidência${d.reincidencias === 1 ? '' : 's'})`}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#4A7A60]" />
            <span>
              Ações que funcionaram: <strong>{licoes.acoesQueFuncionaram.length}</strong>
            </span>
          </p>
          <p className="flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-[#B07A63]" />
            <span>
              Reincidências:{' '}
              <strong>
                {licoes.oQueReincidiu.reduce((s, r) => s + r.reincidencias, 0)}
              </strong>
            </span>
          </p>
        </div>
      )}
    </section>
  );
}

type PeriodoSelecao = 30 | 90 | 365;

/**
 * Seção completa "Lições deste cliente" (onda §59, ClienteDetailPage):
 * Top 5 desvios, ações que funcionaram com nº de "Eficaz",
 * reincidências; seletor 30/90/12 meses. Declara quantas NCs ficaram
 * de fora por não terem caso vinculado.
 */
export function LicoesClienteSection({
  clientNome,
  casos,
  verificacoes,
  visitas,
  estabId,
  hoje,
}: {
  clientNome: string;
  casos: Caso[];
  verificacoes: VerificacaoEficacia[];
  visitas: Visita[];
  estabId: string;
  hoje?: string;
}) {
  const hojeIso = hoje ?? toISODateLocal(new Date());
  const [periodoDias, setPeriodoDias] = useState<PeriodoSelecao>(90);

  const licoes = useMemo(
    () =>
      licoesAprendidas(
        casos,
        verificacoes,
        visitas,
        estabId,
        periodoUltimosDias(periodoDias, hojeIso)
      ),
    [casos, verificacoes, visitas, estabId, periodoDias, hojeIso]
  );

  const semDados = licoes.casosConsiderados === 0 && licoes.baseVerificacoes === 0;
  const rotuloPeriodo = periodoDias === 365 ? '12 meses' : `${periodoDias} dias`;

  return (
    <section
      aria-label={`Lições deste cliente — ${clientNome}`}
      className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#1B3A2E]">Lições deste cliente</h2>
          <p className="text-xs text-[#8C7B6E] mt-0.5">
            Calculado de {licoes.baseVerificacoes} verificaç
            {licoes.baseVerificacoes === 1 ? 'ão' : 'ões'} ·{' '}
            {licoes.casosConsiderados} caso{licoes.casosConsiderados === 1 ? '' : 's'} no
            período
            {licoes.ncsSemCaso > 0 &&
              ` · ${licoes.ncsSemCaso} NC${licoes.ncsSemCaso === 1 ? '' : 's'} fora da conta por não ter${licoes.ncsSemCaso === 1 ? '' : 'em'} caso técnico vinculado`}
            .
          </p>
        </div>
        <div className="flex gap-2" role="group" aria-label="Período das lições">
          {([30, 90, 365] as PeriodoSelecao[]).map((dias) => (
            <button
              key={dias}
              type="button"
              onClick={() => setPeriodoDias(dias)}
              aria-pressed={periodoDias === dias}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                periodoDias === dias
                  ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                  : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
              }`}
            >
              {dias === 365 ? '12 meses' : `${dias} dias`}
            </button>
          ))}
        </div>
      </div>

      {semDados ? (
        <p className="text-sm text-[#8C7B6E]">
          Sem verificações registradas neste cliente nos últimos {rotuloPeriodo} — as
          lições aparecem quando as verificações forem feitas.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-xs font-medium text-[#1B3A2E] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#B07A63]" />
              <span>Top 5 desvios</span>
            </p>
            {licoes.desviosMaisFrequentes.length === 0 ? (
              <p className="mt-1 text-xs text-[#8C7B6E]">Nenhum caso no período.</p>
            ) : (
              <ul className="mt-1 space-y-1 text-sm">
                {licoes.desviosMaisFrequentes.slice(0, 5).map((d) => (
                  <li key={d.tipoDesvio ?? 'sem-classificacao'} className="tabular-nums">
                    {rotuloDesvio(d.tipoDesvio)} — <strong>{d.total}</strong>
                    {d.reincidencias > 0 &&
                      ` (${d.reincidencias} reincidência${d.reincidencias === 1 ? '' : 's'})`}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="text-xs font-medium text-[#1B3A2E] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#4A7A60]" />
              <span>Ações que funcionaram</span>
            </p>
            {licoes.acoesQueFuncionaram.length === 0 ? (
              <p className="mt-1 text-xs text-[#8C7B6E]">
                Nenhuma ação marcada como eficaz no período.
              </p>
            ) : (
              <ul className="mt-1 space-y-2 text-sm">
                {licoes.acoesQueFuncionaram.slice(0, 5).map((a) => (
                  <li key={a.casoId}>
                    <p className="leading-snug">{a.problema}</p>
                    <p className="text-xs text-[#6E5E52] tabular-nums">
                      Eficaz {a.eficazes}×
                      {a.solucao ? ` · ${a.solucao}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="text-xs font-medium text-[#1B3A2E] flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5 text-[#B07A63]" />
              <span>Reincidências</span>
            </p>
            {licoes.oQueReincidiu.length === 0 ? (
              <p className="mt-1 text-xs text-[#8C7B6E]">
                Nenhuma reincidência no período.
              </p>
            ) : (
              <ul className="mt-1 space-y-2 text-sm">
                {licoes.oQueReincidiu.slice(0, 5).map((r) => (
                  <li key={r.casoId}>
                    <p className="leading-snug">{r.problema}</p>
                    <p className="text-xs text-[#6E5E52] tabular-nums">
                      Voltou {r.reincidencias}×
                      {r.solucao ? ` · ${r.solucao}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
