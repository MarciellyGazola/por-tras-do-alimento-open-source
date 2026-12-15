import type { ExigenciaStatus, RespostaStatus } from '../types/domain';
import {
  EXIGENCIA_STATUS_LABELS,
  RESPOSTA_STATUS_LABELS,
  describePrazo,
  getPrazoStatus,
  type PrazoStatus,
} from '../utils/exigencias';

// Badges do módulo SIM — paleta do CONTRATO §2:
// verde (em dia), Rose Gold (vencendo), vermelho suave (vencido), cinza (neutro).

const EXIGENCIA_STATUS_STYLES: Record<ExigenciaStatus, string> = {
  recebida: 'border-[#D6C7B8] bg-[#EFE4D6] text-[#5C4F44]',
  em_analise: 'border-[#CDA08C] bg-[#F6ECE6] text-[#7D4D39]',
  rascunho_pronto: 'border-[#CDA08C] bg-[#F6ECE6] text-[#7D4D39]',
  respondida: 'border-[#4A7A60] bg-[#4A7A60] text-[#FAF7F1]',
  encerrada: 'border-[#D6C7B8] bg-[#EFE4D6] text-[#5C4F44]',
};

export function ExigenciaStatusBadge({ status }: { status: ExigenciaStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${EXIGENCIA_STATUS_STYLES[status]}`}
    >
      {EXIGENCIA_STATUS_LABELS[status]}
    </span>
  );
}

const RESPOSTA_STATUS_STYLES: Record<RespostaStatus, string> = {
  rascunho: 'border-[#D6C7B8] bg-[#EFE4D6] text-[#5C4F44]',
  aprovado: 'border-[#CDA08C] bg-[#F6ECE6] text-[#7D4D39]',
  enviado: 'border-[#4A7A60] bg-[#4A7A60] text-[#FAF7F1]',
};

export function RespostaStatusBadge({ status }: { status: RespostaStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${RESPOSTA_STATUS_STYLES[status]}`}
    >
      {RESPOSTA_STATUS_LABELS[status]}
    </span>
  );
}

const PRAZO_STYLES: Record<PrazoStatus, string> = {
  vencido: 'border-[#D8B4B0] bg-[#F7E8E6] text-[#8F2D2D]',
  vence_hoje: 'border-[#CDA08C] bg-[#F6ECE6] text-[#7D4D39]',
  vencendo: 'border-[#CDA08C] bg-[#F6ECE6] text-[#7D4D39]',
  em_dia: 'border-[#4A7A60] bg-[#4A7A60] text-[#FAF7F1]',
  sem_prazo: 'text-[#8C7B6E]',
};

export function PrazoBadge({ prazo }: { prazo: string | null | undefined }) {
  const status = getPrazoStatus(prazo);
  if (status === 'sem_prazo') {
    return <span className="text-xs text-[#8C7B6E] whitespace-nowrap">Sem prazo</span>;
  }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${PRAZO_STYLES[status]}`}
    >
      {describePrazo(prazo)}
    </span>
  );
}
