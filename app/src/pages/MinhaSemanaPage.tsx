// Onda §79 (frente A) — painel "minha semana".
// Próximos 7 dias numa lista única por dia + atrasados destacados
// (minhaSemanaLogic). Sem modo concurso (vetado) e sem dispensar:
// item some quando o registro muda de estado (padrão §74).

import {
  AlertTriangle,
  CalendarDays,
  ClipboardCheck,
  FileWarning,
  HandCoins,
  ListTodo,
  ShieldCheck,
} from 'lucide-react';
import {
  montarMinhaSemana,
  type FontesMinhaSemana,
  type ItemSemana,
  type TipoItemSemana,
} from '../services/minhaSemanaLogic';
import { formatarBRL } from '../services/precificacaoLogic';
import { formatDateBR } from '../utils/date';

export interface MinhaSemanaPageProps extends FontesMinhaSemana {
  /** Hoje YYYY-MM-DD; padrão: data local do navegador. */
  hoje?: string;
  onAbrirCliente?: (estabId: string) => void;
}

const ROTULO_TIPO: Record<TipoItemSemana, string> = {
  agenda: 'Agenda',
  visita: 'Visita',
  nc: 'Prazo NC',
  exigencia: 'Exigência',
  auditoria: 'Auditoria',
  receber: 'A receber',
  vencimento: 'Vencimento',
};

function IconeTipo({ tipo }: { tipo: TipoItemSemana }) {
  const classe = 'w-4 h-4 shrink-0';
  switch (tipo) {
    case 'visita':
      return <ClipboardCheck className={classe} />;
    case 'auditoria':
      return <ShieldCheck className={classe} />;
    case 'receber':
      return <HandCoins className={classe} />;
    case 'nc':
    case 'exigencia':
      return <FileWarning className={classe} />;
    case 'vencimento':
      return <AlertTriangle className={classe} />;
    default:
      return <ListTodo className={classe} />;
  }
}

function rotuloDia(dataISO: string, hojeISO: string): string {
  if (dataISO === hojeISO) return `Hoje · ${formatDateBR(dataISO)}`;
  const diaSemana = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
  }).format(new Date(`${dataISO}T12:00:00`));
  return `${diaSemana} · ${formatDateBR(dataISO)}`;
}

function hojeLocalISO(): string {
  const agora = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())}`;
}

export function MinhaSemanaPage(props: MinhaSemanaPageProps) {
  const { hoje, onAbrirCliente, ...fontes } = props;
  const hojeISO = hoje ?? hojeLocalISO();
  // Agregação pura e barata: derivada a cada render, sem estado.
  const semana = montarMinhaSemana(fontes, hojeISO);
  const { resumo } = semana;

  const linha = (item: ItemSemana) => (
    <li
      key={item.id}
      className={`flex items-start gap-3 rounded-md border px-3 py-2.5 text-sm ${
        item.atrasado
          ? 'bg-[#F7E8E6] border-[#D8B4B0] text-[#8F2D2D]'
          : item.urgente
            ? 'bg-[#F6ECE6] border-[#CDA08C] text-[#1B3A2E]'
            : 'bg-[#FAF7F1] border-[#E8D5CC] text-[#1B3A2E]'
      }`}
    >
      <IconeTipo tipo={item.tipo} />
      <div className="flex-1 min-w-0">
        <p className="font-medium">
          {item.hora ? `${item.hora} · ` : ''}
          {item.titulo}
          <span className="ml-2 text-xs font-normal opacity-70">
            {ROTULO_TIPO[item.tipo]}
          </span>
        </p>
        {(item.clienteNome || item.detalhe) && (
          <p className="text-xs opacity-80 truncate">
            {[item.clienteNome, item.detalhe].filter(Boolean).join(' — ')}
          </p>
        )}
      </div>
      <div className="text-right shrink-0">
        {item.valor !== null && (
          <p className="font-medium">{formatarBRL(item.valor)}</p>
        )}
        <p className="text-xs opacity-80">
          {item.atrasado
            ? `${formatDateBR(item.data)} · há ${Math.abs(item.dias)} dia(s)`
            : item.dias === 0
              ? 'hoje'
              : `em ${item.dias} dia(s)`}
        </p>
        {item.estabId && onAbrirCliente && (
          <button
            type="button"
            onClick={() => onAbrirCliente(item.estabId as string)}
            className="text-xs font-medium underline underline-offset-2"
          >
            Abrir cliente
          </button>
        )}
      </div>
    </li>
  );

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-[#E8D5CC]">
        <p className="text-xs tracking-wide text-[#B07A63] font-medium flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5" />
          {formatDateBR(semana.hoje)} a {formatDateBR(semana.fim)}
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">
          Minha semana
        </h1>
        <p className="mt-1 text-sm text-[#6E5E52]">
          Visitas, auditorias, prazos, vencimentos e contas a receber dos
          próximos 7 dias — com os atrasados em destaque.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-full border border-[#D8B4B0] bg-[#F7E8E6] text-[#8F2D2D] px-2.5 py-1">
            {resumo.totalAtrasados} atrasado(s)
          </span>
          <span className="rounded-full border border-[#E8D5CC] bg-[#FAF7F1] text-[#1B3A2E] px-2.5 py-1">
            {resumo.visitas} visita(s) · {resumo.auditorias} auditoria(s)
          </span>
          <span className="rounded-full border border-[#E8D5CC] bg-[#FAF7F1] text-[#1B3A2E] px-2.5 py-1">
            {resumo.prazos} prazo(s) NC/exigência
          </span>
          <span className="rounded-full border border-[#E8D5CC] bg-[#FAF7F1] text-[#1B3A2E] px-2.5 py-1">
            A receber: {formatarBRL(resumo.receberSemana)} na semana
            {resumo.receberAtrasado > 0
              ? ` · ${formatarBRL(resumo.receberAtrasado)} atrasado`
              : ''}
          </span>
        </div>
      </div>

      {semana.atrasados.length > 0 && (
        <section aria-labelledby="semana-atrasados" className="space-y-2">
          <h2
            id="semana-atrasados"
            className="text-lg font-semibold text-[#8F2D2D] flex items-center gap-2"
          >
            <AlertTriangle className="w-5 h-5" />
            Atrasados
          </h2>
          <ul className="space-y-2">{semana.atrasados.map(linha)}</ul>
        </section>
      )}

      {semana.dias.map((dia) => (
        <section key={dia.data} aria-label={rotuloDia(dia.data, semana.hoje)} className="space-y-2">
          <h2 className="text-lg font-semibold text-[#1B3A2E] capitalize">
            {rotuloDia(dia.data, semana.hoje)}
          </h2>
          {dia.itens.length === 0 ? (
            <p className="text-sm text-[#8C7B6E]">Nada agendado.</p>
          ) : (
            <ul className="space-y-2">{dia.itens.map(linha)}</ul>
          )}
        </section>
      ))}
    </div>
  );
}
