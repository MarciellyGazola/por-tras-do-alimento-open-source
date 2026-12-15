import type { EstabSituacao, ValidadeStatus } from '../types/domain';

interface ValidadeLabelProps {
  status: ValidadeStatus;
  detailText?: string;
}

export function ValidadeBadge({ status, detailText }: ValidadeLabelProps) {
  if (status === 'vencido') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border border-[#D8B4B0] bg-[#F7E8E6] text-[#8F2D2D] whitespace-nowrap shrink-0">
        {detailText ?? 'Vencido'}
      </span>
    );
  }

  if (status === 'vencendo') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border border-[#CDA08C] bg-[#F6ECE6] text-[#7D4D39] whitespace-nowrap shrink-0">
        {detailText ?? 'Vence em até 60 dias'}
      </span>
    );
  }

  if (status === 'em_dia') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border border-[#4A7A60] bg-[#4A7A60] text-[#FAF7F1] whitespace-nowrap shrink-0">
        {detailText ?? 'Em dia'}
      </span>
    );
  }

  return (
    <span className="text-xs text-[#8C7B6E] whitespace-nowrap shrink-0">
      {detailText ?? 'Sem validade'}
    </span>
  );
}

export function ArquivadoBadge() {
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border border-[#D6C7B8] bg-[#EFE4D6] text-[#5C4F44] whitespace-nowrap shrink-0">
      Arquivado
    </span>
  );
}

export function SituacaoLabel({ situacao }: { situacao: EstabSituacao }) {
  const colorMap: Record<EstabSituacao, string> = {
    Ativo: 'text-[#2F5240]',
    'Em diagnóstico': 'text-[#8A5641]',
    Pausado: 'text-[#6E5E52]',
    Encerrado: 'text-[#5C4F44]',
  };

  return (
    <span className={`text-xs font-medium whitespace-nowrap ${colorMap[situacao]}`}>
      {situacao}
    </span>
  );
}
