// §92 — Painéis KPIs da consultoria (Início) e camada GFSI (PACs).
// Só exibição: cálculo em kpisConsultoriaLogic.ts / gfsiLogic.ts.
import { useMemo, useState } from 'react';
import type {
  Anexo,
  Caso,
  ChecklistItem,
  Estab,
  Exigencia,
  Financeiro,
  Pac,
  VerificacaoEficacia,
  Visita,
} from '../types/domain';
import {
  calcularKpisConsultoria,
  formatarReais,
} from '../services/kpisConsultoriaLogic';
import {
  ESQUEMAS_GFSI,
  avaliarCoberturaGfsi,
  type EsquemaGfsi,
} from '../services/gfsiLogic';

const cartao =
  'p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]';
const rotulo = 'text-xs text-[#8C7B6E]';
const numero = 'mt-2 text-3xl font-semibold tabular-nums text-[#1B3A2E]';
const detalhe = 'mt-1 text-xs text-[#8C7B6E] tabular-nums';

export function KpisConsultoriaPanel(props: {
  estabs: Estab[];
  visitas: Visita[];
  exigencias: Exigencia[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  financeiro: Financeiro[];
  casos?: Caso[];
  verificacoesEficacia?: VerificacaoEficacia[];
}) {
  const kpis = useMemo(() => calcularKpisConsultoria(props), [props]);
  return (
    <section aria-label="KPIs da consultoria" className="space-y-3">
      <div>
        <h2 className="text-xl font-semibold text-[#1B3A2E]">KPIs da consultoria</h2>
        <p className="text-xs text-[#8C7B6E]">
          Só dados do sistema, competência {kpis.competenciaAtual} — sem meta
          inventada; número sem base aparece zerado.
        </p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={cartao}>
          <p className={rotulo}>Clientes ativos</p>
          <p className={numero}>{kpis.clientes.ativos}</p>
          <p className={detalhe}>
            {kpis.clientes.novosNoMes} novo(s) no mês · {kpis.clientes.arquivados} arquivado(s)
          </p>
        </div>
        <div className={cartao}>
          <p className={rotulo}>Visitas no mês</p>
          <p className={numero}>{kpis.visitas.mesAtual}</p>
          <p className={detalhe}>
            {kpis.visitas.concluidasMesAtual} concluída(s) · mês anterior: {kpis.visitas.mesAnterior} ·{' '}
            {kpis.visitas.ativosSemVisita30d} cliente(s) sem visita há 30 dias
          </p>
        </div>
        <div className={cartao}>
          <p className={rotulo}>NC abertas por prazo</p>
          <p className={`${numero} ${kpis.nc.prazoVencido > 0 ? 'text-[#8F2D2D]' : ''}`}>
            {kpis.nc.abertas}
          </p>
          <p className={detalhe}>
            {kpis.nc.prazoVencido} vencida(s) · {kpis.nc.prazoVencendo7d} vence(m) em 7 dias ·{' '}
            {kpis.nc.dentroDoPrazo} no prazo · {kpis.nc.semPrazo} sem prazo · {kpis.nc.fechadas} fechada(s)
          </p>
        </div>
        <div className={cartao}>
          <p className={rotulo}>Documentos vencendo</p>
          <p className={`${numero} ${kpis.documentos.vencidos > 0 ? 'text-[#8F2D2D]' : ''}`}>
            {kpis.documentos.vencidos + kpis.documentos.vencendo30d}
          </p>
          <p className={detalhe}>
            {kpis.documentos.vencidos} vencido(s) · {kpis.documentos.vencendo30d} em 30 dias ·{' '}
            {kpis.documentos.vencendo60d} em 31–60 dias (base: {kpis.documentos.baseComValidade} com validade)
          </p>
        </div>
        <div className={cartao}>
          <p className={rotulo}>Receita recorrente do mês</p>
          <p className={numero}>{formatarReais(kpis.receita.recorrenteMes)}</p>
          <p className={detalhe}>
            {kpis.receita.contratosRecorrentesMes} contrato(s) · recebido{' '}
            {formatarReais(kpis.receita.recorrenteRecebidoMes)} · aberto{' '}
            {formatarReais(kpis.receita.recorrenteAbertoMes)}
          </p>
        </div>
        <div className={cartao}>
          <p className={rotulo}>Recebido no mês (tudo)</p>
          <p className={numero}>{formatarReais(kpis.receita.recebidoMes)}</p>
          <p className={detalhe}>
            A receber vencido: {formatarReais(kpis.receita.aReceberVencido)}
          </p>
        </div>
        <div className={cartao}>
          <p className={rotulo}>Ticket recorrente / cliente ativo</p>
          <p className={numero}>
            {kpis.receita.ticketRecorrentePorClienteAtivo === null
              ? '—'
              : formatarReais(kpis.receita.ticketRecorrentePorClienteAtivo)}
          </p>
          <p className={detalhe}>Recorrente do mês ÷ clientes ativos</p>
        </div>
        <div className={cartao}>
          <p className={rotulo}>NC vencidas entre as com prazo</p>
          <p className={numero}>
            {kpis.nc.pctVencidasEntreComPrazo === null
              ? '—'
              : `${kpis.nc.pctVencidasEntreComPrazo}%`}
          </p>
          <p className={detalhe}>Sem prazo registrado não entra na conta</p>
        </div>
      </div>
    </section>
  );
}

export function GfsiPanel({ pacs, estabId }: { pacs: Pac[]; estabId?: string }) {
  const [esquema, setEsquema] = useState<EsquemaGfsi>('FSSC 22000');
  const cobertura = useMemo(
    () => avaliarCoberturaGfsi(pacs, estabId),
    [pacs, estabId]
  );
  const info = ESQUEMAS_GFSI.find((e) => e.nome === esquema);
  return (
    <section
      aria-label="Camada GFSI"
      className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#1B3A2E]">
            Preparação GFSI — temas × PACs
          </h2>
          <p className="text-xs text-[#8C7B6E] mt-0.5 max-w-2xl">{cobertura.aviso}</p>
        </div>
        <p className="text-3xl font-semibold tabular-nums text-[#1B3A2E] shrink-0">
          {cobertura.pctCoberto ?? '—'}%
          <span className="block text-xs font-normal text-[#8C7B6E]">
            {cobertura.cobertos}/{cobertura.totalTemas} temas com PAC vigente ·{' '}
            {cobertura.parciais} parcial(is) · {cobertura.semPac} sem PAC
          </span>
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Esquema">
        {ESQUEMAS_GFSI.map((e) => (
          <button
            key={e.nome}
            type="button"
            role="tab"
            aria-selected={esquema === e.nome}
            onClick={() => setEsquema(e.nome)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
              esquema === e.nome
                ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                : 'bg-transparent text-[#1B3A2E] border-[#CDA08C]'
            }`}
          >
            {e.nome}
          </button>
        ))}
      </div>
      {info && (
        <p className="text-sm text-[#1A1A18]">
          {info.descricao} <span className="text-[#6E5E52]">{info.ondeAparece} Ênfase: {info.enfase}</span>
        </p>
      )}

      <ul className="divide-y divide-[#E8D5CC]">
        {cobertura.temas.map(({ tema, pacs: casados, coberto, parcial }) => (
          <li key={tema.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-[#1B3A2E]">{tema.titulo}</p>
              <p className="text-xs text-[#6E5E52] mt-0.5 max-w-2xl">{tema.oQueEvidenciar}</p>
              {casados.length > 0 && (
                <p className="text-xs text-[#8C7B6E] mt-1">
                  {casados.map((p) => `${p.numero} — ${p.titulo} (${p.status})`).join(' · ')}
                </p>
              )}
            </div>
            <span
              className={`shrink-0 px-2 py-1 text-xs font-medium rounded-md ${
                coberto
                  ? 'bg-[#4A7A60] text-[#FAF7F1]'
                  : parcial
                    ? 'bg-[#F6ECE6] text-[#8A5641]'
                    : 'bg-[#F7E8E6] text-[#8F2D2D]'
              }`}
            >
              {coberto ? 'PAC vigente' : parcial ? 'PAC não vigente' : 'Sem PAC'}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-[#8C7B6E]">
        Casamento por termo no título/descrição do PAC (heurística): PAC mal
        titulado pode não aparecer, e aparecer não prova atendimento ao
        requisito do esquema.
      </p>
    </section>
  );
}
