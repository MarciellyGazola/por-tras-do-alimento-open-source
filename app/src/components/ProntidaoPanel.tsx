// Onda §98 — painel de prontidão pré-produção (consenso §96/§97).
//
// Gates MANUAIS: só a Marci marca, um a um, e a marcação fica neste
// aparelho (localStorage). Nada aqui afirma "feito" sem a marcação
// dela — estado ausente/corrompido volta a pendente
// (prontidaoLogic.normalizarEstadoProntidao).
//
// Medidor de cota é estimativa local (storage dos anexos, tamanho do
// JSON exportável como proxy do banco, egress informado à mão) contra
// limites de referência — não é medição oficial do provedor.

import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Gauge, ShieldCheck } from 'lucide-react';
import {
  alertasCota,
  alternarGate,
  avaliarCota,
  GATES_PRONTIDAO,
  normalizarEstadoProntidao,
  resumoProntidao,
  type EstadoProntidao,
  type GrupoGate,
  type NivelCota,
} from '../services/prontidaoLogic';
import { formatBytes } from '../utils/format';
import { formatDateTimeBR } from '../utils/date';

const CHAVE_GATES = 'pta-prontidao-gates-v1';
const CHAVE_EGRESS_MB = 'pta-prontidao-egress-mb-v1';

function carregarGates(): EstadoProntidao {
  try {
    const bruto = window.localStorage.getItem(CHAVE_GATES);
    return normalizarEstadoProntidao(bruto ? JSON.parse(bruto) : null);
  } catch {
    return normalizarEstadoProntidao(null);
  }
}

function carregarEgressMb(): string {
  try {
    return window.localStorage.getItem(CHAVE_EGRESS_MB) ?? '';
  } catch {
    return '';
  }
}

const TITULO_GRUPO: Record<GrupoGate, string> = {
  'bloqueia-qualquer-dado': 'Bloqueia qualquer dado de cliente',
  'bloqueia-segundo-cliente': 'Bloqueia só o segundo cliente',
};

const CLASSE_NIVEL: Record<NivelCota, string> = {
  'sem-dado': 'bg-[#EFE4D6] text-[#6E5E52]',
  ok: 'bg-[#4A7A60] text-[#FAF7F1]',
  atencao: 'bg-[#F6ECE6] text-[#8A5641]',
  critico: 'bg-[#F7E8E6] text-[#8F2D2D]',
  estourado: 'bg-[#8F2D2D] text-[#FAF7F1]',
};

export interface ProntidaoPanelProps {
  mode: 'supabase' | 'demo';
  /** Soma do tamanho dos anexos (estimativa de storage). */
  storageBytes: number | null;
  /** Tamanho do JSON exportável (proxy/estimativa do banco). */
  dbBytesEstimado: number | null;
}

export function ProntidaoPanel({ mode, storageBytes, dbBytesEstimado }: ProntidaoPanelProps) {
  const [gates, setGates] = useState<EstadoProntidao>(carregarGates);
  const [egressMb, setEgressMb] = useState<string>(carregarEgressMb);

  const resumo = useMemo(() => resumoProntidao(gates), [gates]);

  const egressBytes = useMemo(() => {
    const mb = Number(egressMb.replace(',', '.'));
    return egressMb.trim() && Number.isFinite(mb) && mb >= 0
      ? mb * 1_000_000
      : null;
  }, [egressMb]);

  const cota = useMemo(
    () =>
      avaliarCota({
        storageBytes,
        dbBytes: dbBytesEstimado,
        egressBytesMes: egressBytes,
      }),
    [storageBytes, dbBytesEstimado, egressBytes]
  );
  const alertas = alertasCota(cota);

  const alternar = (gateId: string) => {
    const proximo = alternarGate(gates, gateId, new Date().toISOString());
    setGates(proximo);
    try {
      window.localStorage.setItem(CHAVE_GATES, JSON.stringify(proximo));
    } catch {
      // Sem persistência, a marcação vale só nesta sessão.
    }
  };

  const atualizarEgress = (valor: string) => {
    setEgressMb(valor);
    try {
      window.localStorage.setItem(CHAVE_EGRESS_MB, valor);
    } catch {
      // idem: só nesta sessão.
    }
  };

  return (
    <section
      aria-label="Prontidão pré-produção"
      className="p-6 rounded-lg bg-[#FAF7F1] border border-[#CDA08C] space-y-5"
    >
      <div>
        <h2 className="text-xl font-semibold text-[#1B3A2E] inline-flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#B07A63]" />
          <span>Prontidão pré-produção</span>
        </h2>
        <p className="text-sm text-[#6E5E52] leading-relaxed mt-1">
          Pré-requisitos antes de dado real de cliente (consenso §96/§97).
          Cada item só conta como feito quando você marca aqui — a marcação
          fica neste aparelho e nada é presumido.
          {mode === 'demo' &&
            ' Você está no ambiente demo (dados fictícios); a importação de backup real está bloqueada aqui.'}
        </p>
        <p className="text-sm mt-2 tabular-nums">
          <strong className="text-[#1B3A2E]">
            {resumo.totalFeitos}/{resumo.totalGates} gates marcados.
          </strong>{' '}
          {resumo.podeReceberSegundoCliente
            ? 'Primeiro e segundo cliente liberados pelos gates.'
            : resumo.podeReceberPrimeiroDado
              ? 'Primeiro dado liberado; segundo cliente ainda bloqueado pelos itens abaixo.'
              : 'Ainda não pode receber dado real de cliente.'}
        </p>
      </div>

      {resumo.grupos.map((grupo) => (
        <div key={grupo.grupo} className="space-y-2">
          <h3 className="text-sm font-semibold text-[#1B3A2E]">
            {TITULO_GRUPO[grupo.grupo]}{' '}
            <span className="text-xs font-normal text-[#6E5E52] tabular-nums">
              ({grupo.feitos}/{grupo.total})
            </span>
          </h3>
          <ul className="space-y-2">
            {GATES_PRONTIDAO.filter((g) => g.grupo === grupo.grupo).map((gate) => {
              const marcacao = gates[gate.id];
              const feito = marcacao?.feito === true;
              return (
                <li
                  key={gate.id}
                  className="flex items-start gap-3 p-3 rounded-md border border-[#E8D5CC] bg-[#FFFDF9]"
                >
                  <input
                    id={`gate-${gate.id}`}
                    type="checkbox"
                    checked={feito}
                    onChange={() => alternar(gate.id)}
                    className="mt-1 w-4 h-4 shrink-0 accent-[#1B3A2E]"
                  />
                  <label htmlFor={`gate-${gate.id}`} className="text-sm cursor-pointer">
                    <span className="font-medium text-[#1B3A2E]">{gate.titulo}</span>
                    <span className="block text-xs text-[#6E5E52] leading-relaxed mt-0.5">
                      {gate.descricao}
                    </span>
                    {feito && marcacao.marcadoEm ? (
                      <span className="block text-xs text-[#2F5240] mt-0.5 tabular-nums">
                        Marcado por você em {formatDateTimeBR(marcacao.marcadoEm)}.
                      </span>
                    ) : (
                      <span className="block text-xs text-[#8A5641] mt-0.5">
                        Pendente — não marcado.
                      </span>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <div className="space-y-3 border-t border-[#E8D5CC] pt-4">
        <h3 className="text-sm font-semibold text-[#1B3A2E] inline-flex items-center gap-2">
          <Gauge className="w-4 h-4 text-[#B07A63]" />
          <span>Cota estimada (plano gratuito)</span>
        </h3>
        <p className="text-xs text-[#6E5E52] leading-relaxed">
          Estimativa local contra limites de referência — não é a medição
          oficial do provedor; confira no painel dele. Storage = soma dos
          anexos; banco = tamanho do JSON exportável (proxy); egress =
          valor que você informar do painel do provedor. Alertas em 70% e
          85%.
        </p>
        {alertas.length > 0 && (
          <div
            role="alert"
            className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-xs text-[#8F2D2D] space-y-1"
          >
            {alertas.map((item) => (
              <p key={item.recurso} className="inline-flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{item.mensagem}</span>
              </p>
            ))}
          </div>
        )}
        <ul className="space-y-2">
          {cota.map((item) => (
            <li key={item.recurso} className="text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-[#1B3A2E]">{item.rotulo}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded font-medium tabular-nums ${CLASSE_NIVEL[item.nivel]}`}
                >
                  {item.percentual === null
                    ? 'sem dado'
                    : `${item.percentual.toFixed(1).replace('.', ',')}%`}
                </span>
                <span className="text-xs text-[#6E5E52] tabular-nums">
                  {item.usoBytes === null
                    ? 'uso não informado'
                    : `${formatBytes(item.usoBytes)} de ~${formatBytes(item.limiteBytes)} (referência)`}
                </span>
                {item.nivel === 'ok' && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4A7A60]" />
                )}
              </div>
              {item.percentual !== null && (
                <div
                  className="mt-1 h-2 rounded bg-[#EFE4D6] overflow-hidden"
                  role="progressbar"
                  aria-label={`${item.rotulo}: ${item.percentual.toFixed(1)}% do limite de referência`}
                  aria-valuenow={Math.min(100, Math.round(item.percentual))}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full ${
                      item.nivel === 'critico' || item.nivel === 'estourado'
                        ? 'bg-[#8F2D2D]'
                        : item.nivel === 'atencao'
                          ? 'bg-[#B07A63]'
                          : 'bg-[#4A7A60]'
                    }`}
                    style={{ width: `${Math.min(100, item.percentual)}%` }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
        <label className="block text-xs text-[#6E5E52]">
          Egress do mês (MB, do painel do provedor — opcional)
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={egressMb}
            onChange={(e) => atualizarEgress(e.target.value)}
            placeholder="Ex.: 320"
            className="mt-1 w-40 px-3 py-2 text-sm rounded-md bg-[#FFFDF9] border border-[#CDA08C] text-[#1A1A18] block"
          />
        </label>
      </div>
    </section>
  );
}
