import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, RotateCcw } from 'lucide-react';
import {
  PLANO_ACAO_STATUS,
  PLANO_ACAO_STATUS_LABEL,
  type PlanoAcaoStatus,
  type VisitaNc,
} from '../types/domain';
import { formatDateBR } from '../utils/date';
import {
  aplicarTransicaoPlano,
  pendenciasPlano,
  prazoPlanoInfo,
  statusEfetivoPlano,
} from '../services/planoAcaoLogic';

// Onda 3 — ciclo de evidência do plano de ação (status / evidência /
// prazo / verificado) no card da NC: usado no formulário da visita e
// no detalhe da RNC. Transição inválida (ex.: verificar sem
// evidência) mostra o motivo — nunca fecha em silêncio.

const STATUS_CLASS: Record<PlanoAcaoStatus, string> = {
  aberta: 'bg-[#F7E8E6] text-[#8F2D2D]',
  'em-andamento': 'bg-[#F6ECE6] text-[#8A5641]',
  'aguardando-evidencia': 'bg-[#F6ECE6] text-[#8A5641]',
  'aguardando-verificacao': 'bg-[#EFE4D6] text-[#5C4F44]',
  'verificada-eficaz': 'bg-[#4A7A60] text-[#FAF7F1]',
  'nao-eficaz': 'bg-[#8F2D2D] text-[#FAF7F1]',
};

export function PlanoStatusBadge({ nc, visitaData }: { nc: VisitaNc; visitaData?: string | null }) {
  const status = statusEfetivoPlano(nc, visitaData);
  return (
    <span
      className={`px-1.5 py-0.5 rounded font-medium text-[10px] whitespace-nowrap ${STATUS_CLASS[status]}`}
    >
      {PLANO_ACAO_STATUS_LABEL[status]}
    </span>
  );
}

interface PlanoAcaoPanelProps {
  nc: VisitaNc;
  visitaData: string | null;
  /** Quem verifica por padrão (ex.: e-mail da RT / "RT"). */
  verificadoPorPadrao?: string | null;
  /** Recebe a NC inteira atualizada (form: estado local; RNC: salva). */
  onChange: (nc: VisitaNc) => void | Promise<void>;
  salvando?: boolean;
  /** 'blur' p/ telas que salvam no banco (RNC): texto só grava ao sair
   *  do campo, nunca a cada tecla. Padrão 'imediato' (formulário). */
  commitTexto?: 'imediato' | 'blur';
}

export function PlanoAcaoPanel({
  nc,
  visitaData,
  verificadoPorPadrao,
  onChange,
  salvando = false,
  commitTexto = 'imediato',
}: PlanoAcaoPanelProps) {
  const [erro, setErro] = useState<string | null>(null);
  const [evidenciaDraft, setEvidenciaDraft] = useState(nc.evidenciaPlano ?? '');
  const [verificadoPorDraft, setVerificadoPorDraft] = useState(nc.verificadoPor ?? '');
  const [obsDraft, setObsDraft] = useState(nc.verificacaoObs ?? '');
  useEffect(() => {
    setEvidenciaDraft(nc.evidenciaPlano ?? '');
    setVerificadoPorDraft(nc.verificadoPor ?? '');
    setObsDraft(nc.verificacaoObs ?? '');
    setErro(null);
    // Só troca de NC ressincroniza — digitar não pode ser sobrescrito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nc.id]);
  const ncComDrafts: VisitaNc = {
    ...nc,
    evidenciaPlano: evidenciaDraft.trim() || null,
    verificadoPor: verificadoPorDraft.trim() || null,
    verificacaoObs: obsDraft.trim() || null,
  };
  const commitDrafts = () => {
    if (
      ncComDrafts.evidenciaPlano !== (nc.evidenciaPlano ?? null) ||
      ncComDrafts.verificadoPor !== (nc.verificadoPor ?? null) ||
      ncComDrafts.verificacaoObs !== (nc.verificacaoObs ?? null)
    ) {
      void onChange(ncComDrafts);
    }
  };
  const status = statusEfetivoPlano(nc, visitaData);
  const prazo = prazoPlanoInfo(nc, visitaData);
  const pendencias = pendenciasPlano(nc);
  const historico = [...(nc.historicoPlano ?? [])].slice(-3).reverse();

  const transitar = (novo: PlanoAcaoStatus) => {
    const resultado = aplicarTransicaoPlano(ncComDrafts, novo, {
      verificadoPor: verificadoPorDraft.trim() || verificadoPorPadrao || null,
      verificacaoObs: obsDraft.trim() || null,
      evidenciaPlano: evidenciaDraft.trim() || null,
      evidenciaAnexoId: nc.evidenciaAnexoId ?? null,
    });
    if (!resultado.ok) {
      setErro(resultado.erro);
      return;
    }
    setErro(null);
    void onChange(resultado.nc);
  };

  return (
    <div className="rounded border border-[#E8D5CC] bg-[#FAF7F1] p-2.5 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 font-semibold text-[#1B3A2E]">
          <ClipboardCheck className="w-3.5 h-3.5" />
          Plano de ação
        </span>
        <PlanoStatusBadge nc={nc} visitaData={visitaData} />
        <span
          className={`text-[11px] tabular-nums ${
            prazo.estado === 'vencido' ? 'font-semibold text-[#8F2D2D]' : 'text-[#6E5E52]'
          }`}
        >
          {prazo.rotulo}
        </span>
        {pendencias.length > 0 && (
          <span className="text-[11px] text-[#8A5641]">Falta: {pendencias.join(', ')}</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-6">
          <label htmlFor={`plano-evidencia-${nc.id}`} className="block text-[#6E5E52] mb-1">
            Evidência da correção
            {nc.evidenciaEm ? ` (registrada em ${formatDateBR(nc.evidenciaEm)})` : ''}
          </label>
          <input
            id={`plano-evidencia-${nc.id}`}
            type="text"
            value={evidenciaDraft}
            onChange={(e) => {
              setErro(null);
              setEvidenciaDraft(e.target.value);
              if (commitTexto === 'imediato') {
                void onChange({ ...nc, evidenciaPlano: e.target.value || null });
              }
            }}
            onBlur={() => commitTexto === 'blur' && commitDrafts()}
            placeholder="Ex.: foto da tela nova arquivada no dossiê"
            className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
          />
          {nc.evidenciaAnexoId && (
            <p className="mt-0.5 text-[11px] text-[#6E5E52]">Anexo de evidência vinculado ao dossiê.</p>
          )}
        </div>
        <div className="sm:col-span-3">
          <label htmlFor={`plano-verificado-por-${nc.id}`} className="block text-[#6E5E52] mb-1">
            Verificado por
          </label>
          <input
            id={`plano-verificado-por-${nc.id}`}
            type="text"
            value={verificadoPorDraft}
            onChange={(e) => {
              setVerificadoPorDraft(e.target.value);
              if (commitTexto === 'imediato') {
                void onChange({ ...nc, verificadoPor: e.target.value || null });
              }
            }}
            onBlur={() => commitTexto === 'blur' && commitDrafts()}
            placeholder={verificadoPorPadrao ?? 'RT'}
            className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
          />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor={`plano-verificacao-obs-${nc.id}`} className="block text-[#6E5E52] mb-1">
            Obs. da verificação
          </label>
          <input
            id={`plano-verificacao-obs-${nc.id}`}
            type="text"
            value={obsDraft}
            onChange={(e) => {
              setObsDraft(e.target.value);
              if (commitTexto === 'imediato') {
                void onChange({ ...nc, verificacaoObs: e.target.value || null });
              }
            }}
            onBlur={() => commitTexto === 'blur' && commitDrafts()}
            placeholder="O que foi conferido"
            className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
          />
        </div>
      </div>

      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label={`Status do plano de ação: ${nc.descricao}`}
      >
        {PLANO_ACAO_STATUS.map((s) => {
          const atual = s === status;
          const reabrir =
            s === 'em-andamento' && (status === 'verificada-eficaz' || status === 'nao-eficaz');
          return (
            <button
              key={s}
              type="button"
              disabled={atual || salvando}
              aria-pressed={atual}
              onClick={() => transitar(s)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors disabled:opacity-60 ${
                atual
                  ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                  : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
              }`}
            >
              {s === 'verificada-eficaz' && <CheckCircle2 className="w-3.5 h-3.5" />}
              {reabrir && <RotateCcw className="w-3.5 h-3.5" />}
              {reabrir ? 'Reabrir (em andamento)' : PLANO_ACAO_STATUS_LABEL[s]}
            </button>
          );
        })}
      </div>

      {erro && <p className="text-xs font-medium text-[#8F2D2D]">{erro}</p>}
      {status === 'verificada-eficaz' && nc.verificadoEm && (
        <p className="text-[11px] text-[#2F5240]">
          Verificada eficaz em {formatDateBR(nc.verificadoEm)}
          {nc.verificadoPor ? ` por ${nc.verificadoPor}` : ''}.
        </p>
      )}
      {historico.length > 0 && (
        <ul className="text-[11px] text-[#8C7B6E] space-y-0.5">
          {historico.map((h, i) => (
            <li key={`${h.em}-${h.para}-${i}`} className="tabular-nums">
              {formatDateBR(h.em)}: {h.de ? `${PLANO_ACAO_STATUS_LABEL[h.de]} → ` : ''}
              {PLANO_ACAO_STATUS_LABEL[h.para]}
              {h.nota ? ` — ${h.nota}` : ''}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
