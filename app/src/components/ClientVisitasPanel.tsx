import { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Edit3,
  FileText,
  PackageCheck,
  Plus,
  Thermometer,
  Trash2,
} from 'lucide-react';
import type {
  Criticidade,
  Estab,
  TempReferenciaLocal,
  Visita,
  VisitaNc,
} from '../types/domain';
import { CRITICIDADE_LABEL } from '../types/domain';
import { formatDateBR } from '../utils/date';
import {
  contarNcs,
  getVisitaTempStatus,
  temReferenciaParaAvaliar,
} from '../utils/visitaRules';
import { pluralizar } from '../utils/pluralizar';
import {
  gerarFaixaDias,
  progressoTemperaturasDia,
  resumoCopiavelTemperaturasDia,
} from '../services/interacaoPlanilhas';
import { FaixaDias } from './FaixaDias';
import { ConfirmDialog } from './ConfirmDialog';
import { PlanoStatusBadge } from './PlanoAcaoPanel';
import { resumoPlanoAcao } from '../services/planoAcaoLogic';
import {
  formatarConformidadeChecklist,
  resumoAvaliacaoChecklist,
} from '../services/checklistSegmento';
import {
  compararComVisitaAnterior,
  type TransicaoItemChecklist,
} from '../services/comparativoVisitaLogic';

/** Lista curta de transições do comparativo (máx. 5 + "+n"). */
function listaTransicoes(
  rotulo: string,
  itens: TransicaoItemChecklist[]
): string | null {
  if (itens.length === 0) return null;
  const nomes = itens.slice(0, 5).map((i) => i.descricao);
  const resto = itens.length > 5 ? ` (+${itens.length - 5})` : '';
  return `${rotulo}: ${nomes.join('; ')}${resto}`;
}

interface ClientVisitasPanelProps {
  client: Estab;
  visitas: Visita[];
  // Onda 3D — referências cadastradas (denominador do progresso do
  // dia); opcional: sem elas o progresso mostra só a contagem.
  referenciasTemperatura?: TempReferenciaLocal[];
  onNewVisita: (estabId: string) => void;
  onEditVisita: (visita: Visita) => void;
  onDeleteVisita: (visita: Visita) => Promise<void>;
  onGeneratePdf: (visita: Visita, estab: Estab) => void;
  /** Onda 4 — pacote pós-visita em 1 clique (manifesto/plano/dossiê). */
  onOpenPacotePosVisita?: (visita: Visita) => void;
  /** Onda §59 — abre o detalhe da RNC de uma NC da visita. */
  onOpenRnc?: (visita: Visita, nc: VisitaNc) => void;
}

export function ClientVisitasPanel({
  client,
  visitas,
  referenciasTemperatura = [],
  onNewVisita,
  onEditVisita,
  onDeleteVisita,
  onGeneratePdf,
  onOpenPacotePosVisita,
  onOpenRnc,
}: ClientVisitasPanelProps) {
  const [deleteTarget, setDeleteTarget] = useState<Visita | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Onda "planilhas como aplicativo": faixa de dias clicável (7 dias,
  // com HOJE) que filtra as visitas do cliente pelo dia.
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null);
  const dias = useMemo(() => gerarFaixaDias(), []);

  const clientVisitas = visitas
    .filter((v) => v.estabId === client.id)
    .sort((a, b) => b.data.localeCompare(a.data));

  const progressoDia = useMemo(
    () =>
      diaSelecionado
        ? progressoTemperaturasDia(clientVisitas, diaSelecionado, referenciasTemperatura)
        : null,
    [clientVisitas, diaSelecionado, referenciasTemperatura],
  );
  const resumoDia = diaSelecionado
    ? resumoCopiavelTemperaturasDia(clientVisitas, diaSelecionado, client.nome)
    : null;

  const visitasFiltradas = diaSelecionado
    ? clientVisitas.filter((v) => v.data === diaSelecionado)
    : clientVisitas;

  return (
    <section aria-label="Visitas técnicas do cliente" className="space-y-4">
      <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#1B3A2E]">
            Visitas técnicas ({clientVisitas.length})
          </h2>
          <p className="text-xs text-[#6E5E52]">
            Registros de inspeção em Boas Práticas, medições de temperatura e geração do
            relatório oficial em PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNewVisita(client.id)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Registrar visita</span>
        </button>
      </div>

      {/* Faixa de dias clicável + progresso do dia (planilhas como app). */}
      <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
        <FaixaDias
          dias={dias}
          selecionado={diaSelecionado}
          onSelecionar={setDiaSelecionado}
          progresso={progressoDia}
          resumoCopiavel={resumoDia}
        />
        {diaSelecionado && (
          <p className="mt-2 text-xs text-[#6E5E52]">
            Mostrando só as visitas de {formatDateBR(diaSelecionado)} — toque no dia de novo
            ou em &ldquo;Todos&rdquo; para voltar a ver tudo.
          </p>
        )}
      </div>

      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {visitasFiltradas.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            {diaSelecionado ? (
              <>
                <p className="text-sm font-medium text-[#1B3A2E]">
                  Nenhuma visita técnica em {formatDateBR(diaSelecionado)} para {client.nome}.
                </p>
                <p className="text-xs text-[#8C7B6E]">
                  Toque em outro dia da faixa ou em &ldquo;Todos&rdquo; para ver as demais visitas.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-[#1B3A2E]">
                  Nenhuma visita técnica registrada para {client.nome}.
                </p>
                <p className="text-xs text-[#8C7B6E]">
                  Cadastre a primeira visita para registrar medições de temperatura, não
                  conformidades e emitir o relatório em PDF.
                </p>
              </>
            )}
            <button
              type="button"
              onClick={() => onNewVisita(client.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{diaSelecionado ? 'Registrar visita' : 'Registrar primeira visita'}</span>
            </button>
          </div>
        ) : (
          visitasFiltradas.map((visita) => {
            // Onda §62: recalcular — visita.nc legado pode estar defasado.
            const ncsRegistradas = contarNcs(visita);
            const tempsFora = visita.temps.filter(
              (t) => getVisitaTempStatus(t) === 'nao_conforme'
            ).length;
            const tempsAConferir = visita.temps.filter(
              (t) =>
                getVisitaTempStatus(t) === 'a_conferir' && temReferenciaParaAvaliar(t)
            ).length;
            const tempsSemReferencia = visita.temps.filter(
              (t) =>
                getVisitaTempStatus(t) === 'a_conferir' && !temReferenciaParaAvaliar(t)
            ).length;
            // Conformidade recalculada dos itens (N/A fora do
            // denominador) — o pct gravado pode ser legado.
            const conformidade = formatarConformidadeChecklist(
              resumoAvaliacaoChecklist(visita.itens)
            );
            const comparativo = compararComVisitaAnterior(visita, clientVisitas);
            const detalhesComparativo = comparativo
              ? [
                  listaTransicoes('Melhoraram', comparativo.melhoraram),
                  listaTransicoes('Pioraram', comparativo.pioraram),
                  listaTransicoes('Reincidentes', comparativo.reincidentes),
                  listaTransicoes('Viraram N/A', comparativo.viraramNaoSeAplica),
                ].filter(Boolean)
              : [];
            return (
              <div
                key={visita.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#FAF7F1]/70 transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#1A1A18] tabular-nums">
                      {formatDateBR(visita.data)}
                    </span>
                    <span className="text-xs font-medium text-[#1B3A2E]">{visita.tipo}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${
                        visita.status === 'Concluída'
                          ? 'bg-[#4A7A60] text-[#FAF7F1]'
                          : 'bg-[#F6ECE6] text-[#8A5641]'
                      }`}
                    >
                      {visita.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <ClipboardCheck className="w-3.5 h-3.5 text-[#4A7A60]" />
                      Conformidade: <strong>{conformidade}</strong>
                    </span>
                    <span>
                      {ncsRegistradas === 1
                        ? 'NC registrada'
                        : 'NCs registradas'}
                      :{' '}
                      <strong
                        className={ncsRegistradas > 0 ? 'text-[#8F2D2D]' : 'text-[#2F5240]'}
                      >
                        {ncsRegistradas}
                      </strong>
                    </span>
                    {visita.ncs.length > 0 &&
                      (() => {
                        const plano = resumoPlanoAcao([visita]);
                        return (
                          <span>
                            Plano: {plano.abertas} aberta(s) · {plano.verificadas}{' '}
                            verificada(s)
                            {plano.vencidas > 0 && (
                              <strong className="text-[#8F2D2D]">
                                {' '}
                                · {plano.vencidas} vencida(s)
                              </strong>
                            )}
                          </span>
                        );
                      })()}
                    <span className="inline-flex items-center gap-1">
                      <Thermometer className="w-3.5 h-3.5 text-[#B07A63]" />
                      {pluralizar(visita.temps.length, 'medição', 'medições')}
                      {tempsFora > 0 && (
                        <strong className="text-[#8F2D2D]">
                          ({tempsFora} fora do limite)
                        </strong>
                      )}
                      {tempsAConferir > 0 && (
                        <strong className="text-[#8A5641]">
                          ({tempsAConferir} a conferir)
                        </strong>
                      )}
                      {tempsSemReferencia > 0 && (
                        <strong className="text-[#8C7B6E]">
                          ({tempsSemReferencia} sem referência)
                        </strong>
                      )}
                    </span>
                  </div>

                  {visita.obs && (
                    <p className="text-xs text-[#6E5E52] line-clamp-2">{visita.obs}</p>
                  )}

                  {/* Comparativo com a visita anterior concluída do
                      mesmo cliente (N/A fora do denominador). */}
                  {comparativo && (
                    <div className="text-xs text-[#4A433D] bg-[#F6ECE6]/60 border border-[#E8D5CC] rounded-md px-2.5 py-2 space-y-1">
                      <p className="tabular-nums">{comparativo.textoResumo}</p>
                      {detalhesComparativo.map((linha) => (
                        <p key={linha} className="text-[#6E5E52]">
                          {linha}
                        </p>
                      ))}
                    </div>
                  )}

                  {/* Onda §59 — NCs da visita com acesso ao detalhe da RNC. */}
                  {visita.ncs.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {visita.ncs.map((nc) => (
                        <li
                          key={nc.id}
                          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4A433D]"
                        >
                          <span className="font-medium text-[#8F2D2D]">[{nc.setor}]</span>
                          <span className="min-w-0 flex-1 truncate">{nc.descricao}</span>
                          {nc.criticidade && (
                            <span className="px-1.5 py-0.5 rounded font-medium text-[10px] bg-[#F6ECE6] text-[#8A5641]">
                              {CRITICIDADE_LABEL[nc.criticidade as Criticidade]}
                            </span>
                          )}
                          <PlanoStatusBadge nc={nc} visitaData={visita.data} />
                          {nc.prazo && (
                            <span className="text-[#8C7B6E] tabular-nums">
                              prazo {formatDateBR(nc.prazo)}
                            </span>
                          )}
                          {onOpenRnc && (
                            <button
                              type="button"
                              onClick={() => onOpenRnc(visita, nc)}
                              className="px-2 py-0.5 rounded border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                            >
                              Ver RNC
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onOpenPacotePosVisita && (
                    <button
                      type="button"
                      onClick={() => onOpenPacotePosVisita(visita)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#B07A63] text-[#FAF7F1] hover:bg-[#8A5641] whitespace-nowrap"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      <span>Pacote pós-visita</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onGeneratePdf(visita, client)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Gerar PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditVisita(visita)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(visita)}
                    aria-label={`Excluir visita de ${formatDateBR(visita.data)}`}
                            title={`Excluir visita de ${formatDateBR(visita.data)}`}
                    className="p-1.5 rounded border border-[#E8D5CC] text-[#8C7B6E] hover:text-[#8F2D2D] hover:border-[#D8B4B0] hover:bg-[#F7E8E6]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir visita técnica?"
        description={`Deseja remover o registro da visita de ${
          deleteTarget ? formatDateBR(deleteTarget.data) : ''
        } (${deleteTarget?.tipo ?? ''}) em ${client.nome}? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir visita"
        variant="danger"
        loading={deleting}
        onConfirm={async () => {
          if (!deleteTarget || deleting) return;
          setDeleting(true);
          try {
            await onDeleteVisita(deleteTarget);
            setDeleteTarget(null);
          } finally {
            setDeleting(false);
          }
        }}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </section>
  );
}
