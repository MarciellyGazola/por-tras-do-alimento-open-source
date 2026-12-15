import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
} from 'lucide-react';
import type { Treinamento, TreinamentoProgresso } from '../types/domain';
import { formatDateBR } from '../utils/date';
import { pluralizar } from '../utils/pluralizar';
import {
  licoesConcluidas,
  moduloConcluido,
  percentualModulo,
  proximaLicao,
} from '../services/treinamentosLogic';

/**
 * Parâmetros de `repository.concluirLicao` — método criado por outro
 * trabalhador da Onda 3D (tabelas `treinamentos` / `treinamento_progresso`,
 * migração 011). O App.tsx deve ligar `onConcluirLicao` a ele, com o nome
 * e os campos exatos abaixo:
 *   repository.concluirLicao({ treinamentoId, licaoId, estabId, por })
 */
export interface ConcluirLicaoParams {
  treinamentoId: string;
  licaoId: string;
  estabId: string | null;
  por: string;
}

interface TreinamentoDetailPageProps {
  treinamento: Treinamento;
  progresso: TreinamentoProgresso[];
  /** Cliente em contexto (null = treinamento geral, sem vínculo com cliente). */
  estabId: string | null;
  /** Quem conclui a lição (ex.: nome da RT). */
  por: string;
  /** Id da lição cuja conclusão está sendo gravada (null quando nenhuma). */
  savingLicaoId?: string | null;
  onConcluirLicao: (params: ConcluirLicaoParams) => Promise<void>;
  onVoltar: () => void;
}

export function TreinamentoDetailPage({
  treinamento,
  progresso,
  estabId,
  por,
  savingLicaoId,
  onConcluirLicao,
  onVoltar,
}: TreinamentoDetailPageProps) {
  const licoesOrdenadas = useMemo(
    () => [...treinamento.licoes].sort((a, b) => a.ordem - b.ordem),
    [treinamento],
  );
  const concluidas = useMemo(
    () => new Set(licoesConcluidas(treinamento, progresso)),
    [treinamento, progresso],
  );
  const percentual = percentualModulo(treinamento, progresso);
  const concluido = moduloConcluido(treinamento, progresso);

  // Abre na próxima lição pendente (ou na primeira, quando nada feito).
  const [licaoAtualId, setLicaoAtualId] = useState<string | null>(() => {
    const proxima = proximaLicao(treinamento, progresso);
    return proxima ? proxima.id : (licoesOrdenadas[0]?.id ?? null);
  });
  const [erroConcluir, setErroConcluir] = useState<string | null>(null);

  const indiceAtual = licoesOrdenadas.findIndex((l) => l.id === licaoAtualId);
  const licaoAtual =
    indiceAtual >= 0 ? licoesOrdenadas[indiceAtual] : licoesOrdenadas[0] ?? null;
  const licaoAtualConcluida = licaoAtual ? concluidas.has(licaoAtual.id) : false;
  const registroConclusao = licaoAtual
    ? progresso.find(
        (p) => p.treinamentoId === treinamento.id && p.licaoId === licaoAtual.id,
      )
    : undefined;

  async function handleConcluir() {
    if (!licaoAtual || licaoAtualConcluida || savingLicaoId) return;
    setErroConcluir(null);
    try {
      await onConcluirLicao({
        treinamentoId: treinamento.id,
        licaoId: licaoAtual.id,
        estabId,
        por,
      });
    } catch (err) {
      setErroConcluir(
        err instanceof Error ? err.message : 'Não foi possível registrar a conclusão.',
      );
    }
  }

  if (!licaoAtual) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={onVoltar}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B3A2E] hover:text-[#2F5240]"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar aos treinamentos
        </button>
        <p className="text-sm text-[#8C7B6E]">
          Este módulo ainda não tem lições.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Voltar + header */}
      <div>
        <button
          type="button"
          onClick={onVoltar}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B3A2E] hover:text-[#2F5240]"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar aos treinamentos
        </button>
        <div className="mt-4 pb-6 border-b border-[#E8D5CC]">
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Treinamento · {pluralizar(licoesOrdenadas.length, 'lição', 'lições')}
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">
            {treinamento.titulo}
          </h1>
          <p className="mt-1 text-sm text-[#6E5E52]">{treinamento.descricao}</p>
          <div className="flex items-center gap-2 pt-3">
            <div
              className="h-2 flex-1 max-w-xs rounded-full bg-[#EFE4D6] overflow-hidden"
              role="progressbar"
              aria-valuenow={percentual}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Progresso de ${treinamento.titulo}`}
            >
              <div
                className="h-full rounded-full bg-[#4A7A60]"
                style={{ width: `${percentual}%` }}
              />
            </div>
            <span className="text-xs font-medium text-[#1B3A2E]">{percentual}%</span>
            {concluido && (
              <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded font-medium bg-[#4A7A60] text-[#FAF7F1]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Módulo concluído
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
        {/* Índice de lições */}
        <nav
          aria-label="Lições do módulo"
          className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC] lg:sticky lg:top-4"
        >
          {licoesOrdenadas.map((licao, i) => {
            const feita = concluidas.has(licao.id);
            const ativa = licao.id === licaoAtual.id;
            return (
              <button
                key={licao.id}
                type="button"
                onClick={() => setLicaoAtualId(licao.id)}
                aria-current={ativa ? 'true' : undefined}
                className={`w-full text-left px-4 py-3 flex items-start gap-2.5 text-sm transition-colors ${
                  ativa ? 'bg-[#FAF7F1]' : 'hover:bg-[#FAF7F1]/75'
                }`}
              >
                {feita ? (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#4A7A60]" />
                ) : (
                  <Circle className="w-4 h-4 mt-0.5 shrink-0 text-[#8C7B6E]" />
                )}
                <span className="min-w-0">
                  <span
                    className={`block font-medium ${
                      ativa ? 'text-[#1B3A2E]' : 'text-[#6E5E52]'
                    }`}
                  >
                    {i + 1}. {licao.titulo}
                  </span>
                  {feita && (
                    <span className="block text-xs text-[#4A7A60]">Concluída</span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Lição atual */}
        <article className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs tracking-wide text-[#B07A63] font-medium">
              Lição {indiceAtual + 1} de {licoesOrdenadas.length}
            </p>
            {licaoAtualConcluida && (
              <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded font-medium bg-[#4A7A60] text-[#FAF7F1]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Concluída
                {registroConclusao
                  ? ` em ${formatDateBR(registroConclusao.concluidoEm.slice(0, 10))}`
                  : ''}
                {registroConclusao?.por ? ` · por ${registroConclusao.por}` : ''}
              </span>
            )}
          </div>

          <h2 className="text-xl font-semibold text-[#1B3A2E]">
            {licaoAtual.titulo}
          </h2>

          <div className="space-y-3">
            {licaoAtual.paragrafos.map((paragrafo, i) => (
              <p key={i} className="text-sm leading-relaxed text-[#1A1A18]">
                {paragrafo}
              </p>
            ))}
          </div>

          {erroConcluir && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
            >
              {erroConcluir}
            </div>
          )}

          {/* Ações */}
          <div className="pt-4 border-t border-[#E8D5CC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={indiceAtual <= 0}
                onClick={() =>
                  setLicaoAtualId(licoesOrdenadas[indiceAtual - 1]?.id ?? null)
                }
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#FAF7F1] disabled:opacity-50"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Anterior
              </button>
              <button
                type="button"
                disabled={indiceAtual >= licoesOrdenadas.length - 1}
                onClick={() =>
                  setLicaoAtualId(licoesOrdenadas[indiceAtual + 1]?.id ?? null)
                }
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#FAF7F1] disabled:opacity-50"
              >
                Próxima
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {licaoAtualConcluida ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A7A60]">
                <CheckCircle2 className="w-4 h-4" />
                Lição concluída
              </span>
            ) : (
              <button
                type="button"
                onClick={handleConcluir}
                disabled={savingLicaoId === licaoAtual.id}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {savingLicaoId === licaoAtual.id
                  ? 'Registrando...'
                  : 'Marcar lição como concluída'}
              </button>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
