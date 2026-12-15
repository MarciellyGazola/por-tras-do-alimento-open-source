// Onda §79 (frente A) — página do modo primeira visita.
// Roteiro diagnóstico guiado por segmento (primeiraVisitaLogic +
// checklist §75): ela marca C/NC/NA/NE no percurso, os itens NC
// viram achados com criticidade editável e o relatório + plano de
// ação (prazos §59) sai pronto para imprimir. Salvar é opcional e
// do pai (onSalvar) — nenhuma NC automática (§63).
// Impressão: incluir #primeira-visita-relatorio no CSS de impressão
// na integração (index.css), padrão §69/§76.

import { useMemo, useState } from 'react';
import { ClipboardList, Printer, Save } from 'lucide-react';
import type { Criticidade, Estab, VisitaItem, VisitaItemSituacao } from '../types/domain';
import { CRITICIDADES, CRITICIDADE_LABEL } from '../types/domain';
import {
  montarItensVisita,
  SEGMENTOS_VISITA,
  type SegmentoVisitaId,
} from '../services/checklistSegmento';
import {
  montarRelatorioPrimeiraVisita,
  roteiroPrimeiraVisita,
  segmentoDoCliente,
  type AchadoPrimeiraVisita,
  type RelatorioPrimeiraVisita,
} from '../services/primeiraVisitaLogic';
import { formatDateBR } from '../utils/date';

export interface PrimeiraVisitaResultado {
  clienteId: string | null;
  clienteNome: string;
  segmentoId: SegmentoVisitaId;
  dataVisita: string;
  acompanhante: string | null;
  itens: VisitaItem[];
  achados: AchadoPrimeiraVisita[];
  relatorio: RelatorioPrimeiraVisita;
}

export interface PrimeiraVisitaPageProps {
  clientes: Estab[];
  /** Hoje YYYY-MM-DD; padrão: data local do navegador. */
  hoje?: string;
  /** Salvar (visita/relatório) é decisão da integração; sem ele, só imprime. */
  onSalvar?: (resultado: PrimeiraVisitaResultado) => void | Promise<void>;
}

const SITUACOES: Array<{ valor: VisitaItemSituacao; rotulo: string }> = [
  { valor: 'C', rotulo: 'Conforme' },
  { valor: 'NC', rotulo: 'Não conforme' },
  { valor: 'NA', rotulo: 'Não se aplica' },
  { valor: 'NE', rotulo: 'Não avaliado' },
];

function hojeLocalISO(): string {
  const agora = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())}`;
}

let contadorId = 0;
function gerarId(): string {
  contadorId += 1;
  return `primeira-visita-item-${contadorId}`;
}

export function PrimeiraVisitaPage({ clientes, hoje, onSalvar }: PrimeiraVisitaPageProps) {
  const ativos = useMemo(() => clientes.filter((c) => !c.arquivado), [clientes]);
  const [clienteId, setClienteId] = useState<string>('');
  const [nomeLivre, setNomeLivre] = useState('');
  const [segmentoId, setSegmentoId] = useState<SegmentoVisitaId>('geral');
  const [dataVisita, setDataVisita] = useState(hoje ?? hojeLocalISO());
  const [acompanhante, setAcompanhante] = useState('');
  const [itens, setItens] = useState<VisitaItem[]>(() =>
    montarItensVisita('geral', gerarId)
  );
  const [criticidadePorItem, setCriticidadePorItem] = useState<
    Record<string, Criticidade>
  >({});
  const [acaoPorItem, setAcaoPorItem] = useState<Record<string, string>>({});
  const [responsavelPorItem, setResponsavelPorItem] = useState<
    Record<string, string>
  >({});
  const [salvando, setSalvando] = useState(false);

  const cliente = ativos.find((c) => c.id === clienteId) ?? null;
  const clienteNome = cliente?.nome ?? nomeLivre.trim();

  const trocarSegmento = (novo: SegmentoVisitaId) => {
    setSegmentoId(novo);
    setItens(montarItensVisita(novo, gerarId));
    setCriticidadePorItem({});
    setAcaoPorItem({});
    setResponsavelPorItem({});
  };

  const trocarCliente = (id: string) => {
    setClienteId(id);
    const selecionado = ativos.find((c) => c.id === id);
    if (selecionado) trocarSegmento(segmentoDoCliente(selecionado));
  };

  const marcar = (itemId: string, situacao: VisitaItemSituacao) => {
    setItens((atuais) =>
      atuais.map((item) => (item.id === itemId ? { ...item, situacao } : item))
    );
  };

  const achados: AchadoPrimeiraVisita[] = itens
    .filter((item) => item.situacao === 'NC')
    .map((item) => ({
      setor: item.setor,
      descricao: item.descricao,
      criticidade: criticidadePorItem[item.id] ?? 'media',
      acaoCorretiva: acaoPorItem[item.id]?.trim() || null,
      responsavel: responsavelPorItem[item.id]?.trim() || null,
    }));

  const relatorio =
    clienteNome && dataVisita
      ? montarRelatorioPrimeiraVisita({
          clienteNome,
          segmentoId,
          dataVisita,
          acompanhante: acompanhante.trim() || null,
          itens,
          achados,
        })
      : null;

  const salvar = async () => {
    if (!onSalvar || !relatorio) return;
    setSalvando(true);
    try {
      await onSalvar({
        clienteId: cliente?.id ?? null,
        clienteNome,
        segmentoId,
        dataVisita,
        acompanhante: acompanhante.trim() || null,
        itens,
        achados,
        relatorio,
      });
    } finally {
      setSalvando(false);
    }
  };

  const etapas = roteiroPrimeiraVisita(segmentoId);
  const setores = [...new Set(itens.map((i) => i.setor))];

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-[#E8D5CC]">
        <p className="text-xs tracking-wide text-[#B07A63] font-medium flex items-center gap-1.5">
          <ClipboardList className="w-3.5 h-3.5" />
          Diagnóstico guiado por segmento
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">
          Primeira visita
        </h1>
        <p className="mt-1 text-sm text-[#6E5E52]">
          Roteiro de abertura, documentos, percurso, manipuladores e
          encerramento. Item não conforme vira achado com prazo do plano
          de ação — você revisa antes de salvar ou imprimir.
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm space-y-1">
          <span className="font-medium text-[#1B3A2E]">Cliente</span>
          <select
            value={clienteId}
            onChange={(e) => trocarCliente(e.target.value)}
            className="w-full rounded-md border border-[#CDA08C] bg-[#FAF7F1] px-3 py-2.5"
          >
            <option value="">Estabelecimento ainda não cadastrado…</option>
            {ativos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
        {!cliente && (
          <label className="text-sm space-y-1">
            <span className="font-medium text-[#1B3A2E]">
              Nome do estabelecimento
            </span>
            <input
              value={nomeLivre}
              onChange={(e) => setNomeLivre(e.target.value)}
              className="w-full rounded-md border border-[#CDA08C] bg-[#FAF7F1] px-3 py-2.5"
              placeholder="Nome para o relatório"
            />
          </label>
        )}
        <label className="text-sm space-y-1">
          <span className="font-medium text-[#1B3A2E]">Segmento</span>
          <select
            value={segmentoId}
            onChange={(e) => trocarSegmento(e.target.value as SegmentoVisitaId)}
            className="w-full rounded-md border border-[#CDA08C] bg-[#FAF7F1] px-3 py-2.5"
          >
            {SEGMENTOS_VISITA.map((s) => (
              <option key={s.id} value={s.id}>
                {s.rotulo}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm space-y-1">
          <span className="font-medium text-[#1B3A2E]">Data da visita</span>
          <input
            type="date"
            value={dataVisita}
            onChange={(e) => setDataVisita(e.target.value)}
            className="w-full rounded-md border border-[#CDA08C] bg-[#FAF7F1] px-3 py-2.5"
          />
        </label>
        <label className="text-sm space-y-1">
          <span className="font-medium text-[#1B3A2E]">
            Acompanhado por (opcional)
          </span>
          <input
            value={acompanhante}
            onChange={(e) => setAcompanhante(e.target.value)}
            className="w-full rounded-md border border-[#CDA08C] bg-[#FAF7F1] px-3 py-2.5"
          />
        </label>
      </section>

      {etapas
        .filter((etapa) => etapa.id !== 'percurso')
        .map((etapa) => (
          <section
            key={etapa.id}
            className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] px-4 py-4 space-y-2"
          >
            <h2 className="font-semibold text-[#1B3A2E]">{etapa.titulo}</h2>
            <p className="text-sm text-[#6E5E52]">{etapa.orientacao}</p>
            <ul className="list-disc pl-5 text-sm space-y-1">
              {etapa.itens.map((item) => (
                <li key={item.descricao}>{item.descricao}</li>
              ))}
            </ul>
          </section>
        ))}

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[#1B3A2E]">
            Percurso — checklist do segmento
          </h2>
          <p className="text-sm text-[#6E5E52]">
            {etapas.find((e) => e.id === 'percurso')?.orientacao}
          </p>
        </div>
        {setores.map((setor) => (
          <div key={setor} className="space-y-2">
            <h3 className="font-semibold text-[#2F5240]">{setor}</h3>
            {itens
              .filter((item) => item.setor === setor)
              .map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] px-4 py-3 space-y-2"
                >
                  <p className="text-sm">{item.descricao}</p>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Situação do item">
                    {SITUACOES.map((situacao) => (
                      <button
                        key={situacao.valor}
                        type="button"
                        aria-pressed={item.situacao === situacao.valor}
                        onClick={() => marcar(item.id, situacao.valor)}
                        className={`min-h-11 px-3 py-2 text-xs font-medium rounded-md border transition-colors ${
                          item.situacao === situacao.valor
                            ? situacao.valor === 'NC'
                              ? 'bg-[#8F2D2D] text-[#FAF7F1] border-[#8F2D2D]'
                              : 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                            : 'border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6]'
                        }`}
                      >
                        {situacao.rotulo}
                      </button>
                    ))}
                  </div>
                  {item.situacao === 'NC' && (
                    <div className="grid gap-2 sm:grid-cols-3">
                      <label className="text-xs space-y-1">
                        <span className="font-medium">Criticidade</span>
                        <select
                          value={criticidadePorItem[item.id] ?? 'media'}
                          onChange={(e) =>
                            setCriticidadePorItem((atual) => ({
                              ...atual,
                              [item.id]: e.target.value as Criticidade,
                            }))
                          }
                          className="w-full rounded-md border border-[#CDA08C] bg-white px-2 py-2 text-sm"
                        >
                          {CRITICIDADES.map((c) => (
                            <option key={c} value={c}>
                              {CRITICIDADE_LABEL[c]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs space-y-1">
                        <span className="font-medium">Ação corretiva</span>
                        <input
                          value={acaoPorItem[item.id] ?? ''}
                          onChange={(e) =>
                            setAcaoPorItem((atual) => ({
                              ...atual,
                              [item.id]: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-[#CDA08C] bg-white px-2 py-2 text-sm"
                          placeholder="[a definir com o responsável]"
                        />
                      </label>
                      <label className="text-xs space-y-1">
                        <span className="font-medium">Responsável</span>
                        <input
                          value={responsavelPorItem[item.id] ?? ''}
                          onChange={(e) =>
                            setResponsavelPorItem((atual) => ({
                              ...atual,
                              [item.id]: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-[#CDA08C] bg-white px-2 py-2 text-sm"
                          placeholder="[a definir]"
                        />
                      </label>
                    </div>
                  )}
                </div>
              ))}
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-[#1B3A2E]">
            Relatório e plano de ação
          </h2>
          <div className="flex gap-2 print:hidden">
            <button
              type="button"
              disabled={!relatorio}
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-50 transition-colors"
            >
              <Printer className="w-4 h-4" />
              Imprimir / salvar em PDF
            </button>
            {onSalvar && (
              <button
                type="button"
                disabled={!relatorio || salvando}
                onClick={salvar}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] disabled:opacity-50 transition-colors"
              >
                <Save className="w-4 h-4" />
                {salvando ? 'Salvando…' : 'Salvar'}
              </button>
            )}
          </div>
        </div>
        {relatorio ? (
          <article
            id="primeira-visita-relatorio"
            className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] px-6 py-6 space-y-4 text-[#1B3A2E]"
          >
            <header className="space-y-1 border-b border-[#E8D5CC] pb-3">
              <h3 className="text-xl font-semibold">{relatorio.titulo}</h3>
              <p className="text-sm text-[#6E5E52]">
                {relatorio.clienteNome} · {relatorio.segmentoRotulo} ·{' '}
                {formatDateBR(relatorio.dataVisita)}
                {relatorio.acompanhante
                  ? ` · acompanhado por ${relatorio.acompanhante}`
                  : ''}
              </p>
              {relatorio.resumoChecklist && (
                <p className="text-sm text-[#6E5E52]">
                  Checklist: {relatorio.resumoChecklist}
                </p>
              )}
            </header>
            {relatorio.planoAcao.length === 0 ? (
              <p className="text-sm">Nenhum achado registrado nesta visita.</p>
            ) : (
              <ol className="space-y-3 text-sm">
                {relatorio.planoAcao.map((item) => (
                  <li key={item.ordem} className="border-b border-[#EFE4D6] pb-2">
                    <p>
                      <span className="font-semibold">
                        {item.ordem}. [{item.criticidadeRotulo}] {item.setor}
                      </span>{' '}
                      — {item.descricao}
                    </p>
                    <p className="text-[#6E5E52]">
                      Ação: {item.acaoCorretiva} · Responsável:{' '}
                      {item.responsavel} · Prazo: {formatDateBR(item.prazoData)}{' '}
                      ({item.prazoDias} dias)
                    </p>
                  </li>
                ))}
              </ol>
            )}
            <footer className="text-sm pt-2">
              <p className="font-semibold">{relatorio.assinatura.nome}</p>
              <p className="text-[#6E5E52]">
                {relatorio.assinatura.registro} · {relatorio.assinatura.telefone}{' '}
                · {relatorio.assinatura.email}
              </p>
            </footer>
          </article>
        ) : (
          <p className="text-sm text-[#6E5E52] bg-[#FAF7F1] border border-[#E8D5CC] rounded-lg px-4 py-3">
            Selecione o cliente (ou informe o nome) para montar o relatório.
          </p>
        )}
      </section>
    </div>
  );
}
