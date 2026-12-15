import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copiarTextoParaAreaTransferencia } from '../utils/copiarTexto';
import { pluralizar } from '../utils/pluralizar';
import type { DiaFaixa, ProgressoTemperaturasDia } from '../services/interacaoPlanilhas';

interface FaixaDiasProps {
  dias: DiaFaixa[];
  /** Data selecionada (AAAA-MM-DD) ou null = todos os dias. */
  selecionado: string | null;
  onSelecionar: (iso: string | null) => void;
  /** Progresso de temperaturas do dia selecionado (null = nenhum dia). */
  progresso: ProgressoTemperaturasDia | null;
  /** Texto do resumo copiável do dia selecionado (null = sem resumo). */
  resumoCopiavel: string | null;
}

/**
 * Faixa de dias clicável (7 dias, com marcador "HOJE") + progresso do
 * dia + resumo copiável. Padrão de interação da referência: a faixa
 * marca o dia, o toque dá feedback imediato e o resumo sai pronto
 * para copiar. Só desenha o que `interacaoPlanilhas.ts` calcula.
 */
export function FaixaDias({ dias, selecionado, onSelecionar, progresso, resumoCopiavel }: FaixaDiasProps) {
  const [copiado, setCopiado] = useState(false);

  const handleCopiar = async () => {
    if (!resumoCopiavel) return;
    try {
      await copiarTextoParaAreaTransferencia(resumoCopiavel);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Sem acesso à área de transferência: o botão só não confirma.
      setCopiado(false);
    }
  };

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Filtrar por dia"
        className="flex items-stretch gap-1.5 overflow-x-auto px-0.5 pt-2.5 pb-1"
      >
        <button
          type="button"
          onClick={() => onSelecionar(null)}
          aria-pressed={selecionado === null}
          className={`shrink-0 px-3 py-2 text-xs font-medium rounded-md border transition-colors ${
            selecionado === null
              ? 'bg-[#1B3A2E] border-[#1B3A2E] text-[#FAF7F1]'
              : 'bg-[#FAF7F1] border-[#CDA08C] text-[#5C4F44] hover:bg-[#EFE4D6]'
          }`}
        >
          Todos
        </button>
        {dias.map((dia) => {
          const ativo = selecionado === dia.iso;
          return (
            <button
              key={dia.iso}
              type="button"
              onClick={() => onSelecionar(ativo ? null : dia.iso)}
              aria-pressed={ativo}
              aria-label={`${dia.diaSemana}, ${dia.rotulo}${dia.ehHoje ? ', hoje' : ''}`}
              className={`relative shrink-0 min-w-[52px] px-2 pt-2 pb-1.5 rounded-md border text-center transition-colors ${
                ativo
                  ? 'bg-[#1B3A2E] border-[#1B3A2E] text-[#FAF7F1]'
                  : dia.ehHoje
                    ? 'bg-[#FAF7F1] border-[#B07A63] text-[#1A1A18] hover:bg-[#EFE4D6]'
                    : 'bg-[#FAF7F1] border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
              }`}
            >
              {dia.ehHoje && (
                <span
                  className={`absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 rounded text-[9px] font-bold tracking-wide ${
                    ativo ? 'bg-[#FAF7F1] text-[#1B3A2E]' : 'bg-[#B07A63] text-[#FAF7F1]'
                  }`}
                >
                  HOJE
                </span>
              )}
              <span className="block text-[10px] uppercase tracking-wide opacity-75">
                {dia.diaSemana}
              </span>
              <span className="block text-base font-semibold tabular-nums leading-tight">
                {dia.dia}
              </span>
            </button>
          );
        })}
      </div>

      {progresso && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#1B3A2E]">{progresso.rotulo}</span>
              {progresso.pct !== null && (
                <span className="tabular-nums font-semibold text-[#1B3A2E]">{progresso.pct}%</span>
              )}
            </div>
            {progresso.pct !== null && (
              <div
                role="progressbar"
                aria-label="Progresso das medições do dia"
                aria-valuenow={progresso.pct}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-1 h-2 rounded-full bg-[#EFE4D6] overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-[#4A7A60] transition-all"
                  style={{ width: `${progresso.pct}%` }}
                />
              </div>
            )}
            <p className="mt-1 text-[11px] text-[#6E5E52] tabular-nums">
              {pluralizar(progresso.totalMedicoes, 'medição', 'medições')} ·{' '}
              {progresso.conformes} conforme{progresso.conformes === 1 ? '' : 's'} ·{' '}
              {progresso.naoConformes} fora do limite · {progresso.aConferir} a conferir
            </p>
          </div>
          {resumoCopiavel && (
            <button
              type="button"
              onClick={() => void handleCopiar()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap shrink-0"
            >
              {copiado ? <Check className="w-3.5 h-3.5 text-[#4A7A60]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiado ? 'Resumo copiado ✓' : 'Copiar resumo do dia'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
