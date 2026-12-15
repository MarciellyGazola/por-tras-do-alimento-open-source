import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  ClipboardCopy,
  ExternalLink,
  ListChecks,
  Route,
} from 'lucide-react';
import type { Estab, MonitorNorma, Verificacao } from '../types/domain';
import { formatDateBR } from '../utils/date';
import { formatarNomeNorma } from '../services/legislacaoLogic';
import {
  classificarFonteOficial,
  estadoVigencia,
  filaAConferir,
  rotaAdequacaoCliente,
} from '../services/vigilanciaLogic';
import { urlSegura } from '../services/segurancaLogic';
import {
  ordenarPorPrioridade,
  prioridadeNormaQuarentena,
} from '../services/quarentenaFilaLogic';
import {
  acaoParaItemFila,
  acaoParaRotaCliente,
  alertaDeadManVigilancia,
  type AcaoSugerida,
} from '../services/alertaRotaLogic';

// Onda §81 (frente B) — painel Vigilância na Legislação: fila a
// conferir, vigências futuras (contagem regressiva 90/30/7) e rota de
// adequação por cliente afetado, com aviso em RASCUNHO copiável.
//
// Regras que este painel nunca quebra:
// - nenhuma norma/data é inventada aqui: tudo vem de `normas`,
//   `verificacoes` e da lógica de `vigilanciaLogic` (frente principal);
// - o aviso ao cliente é só rascunho para a RT revisar e copiar —
//   NUNCA há envio automático a partir daqui;
// - enquanto a lógica real não estiver integrada (stub §81B), o painel
//   diz isso explicitamente em vez de fingir fila vazia/"em dia".

/** Bundle da lógica de vigilância — seam para teste (smoke injeta um
 *  fake) e para a integração trocar o stub pela implementação real
 *  sem tocar neste componente. */
export interface VigilanciaLogic {
  classificarFonteOficial: typeof classificarFonteOficial;
  filaAConferir: typeof filaAConferir;
  estadoVigencia: typeof estadoVigencia;
  rotaAdequacaoCliente: typeof rotaAdequacaoCliente;
}

const LOGICA_PADRAO: VigilanciaLogic = {
  classificarFonteOficial,
  filaAConferir,
  estadoVigencia,
  rotaAdequacaoCliente,
};

/** A lógica real já está integrada? (No stub §81B as funções são
 *  `undefined` tipado — ver services/vigilanciaLogic.ts.) */
export function vigilanciaDisponivel(logic: VigilanciaLogic = LOGICA_PADRAO): boolean {
  return (
    typeof logic.classificarFonteOficial === 'function' &&
    typeof logic.filaAConferir === 'function' &&
    typeof logic.estadoVigencia === 'function' &&
    typeof logic.rotaAdequacaoCliente === 'function'
  );
}

export interface ResumoAlertaVigilancia {
  /** Quantas normas estão na fila a conferir. */
  fila: number;
  /** Vigências futuras em até 30 dias, da mais próxima para a mais longe. */
  futuras30: Array<{
    norma: MonitorNorma;
    diasRestantes: number | null;
    rotulo: string;
  }>;
}

/** Resumo derivado para o alerta da Início (§81B): fila a conferir > 0
 *  ou vigência futura em até 30 dias. Devolve null enquanto a lógica
 *  real não estiver integrada — sem lógica, sem alerta inventado. */
export function resumoAlertaVigilancia(
  normas: MonitorNorma[],
  verificacoes: Verificacao[],
  agora: Date,
  logic: VigilanciaLogic = LOGICA_PADRAO
): ResumoAlertaVigilancia | null {
  if (!vigilanciaDisponivel(logic)) return null;
  const fila = logic.filaAConferir(normas, verificacoes, agora).length;
  const futuras30 = normas
    .map((norma) => ({ norma, estado: logic.estadoVigencia(norma, agora) }))
    .filter(
      ({ estado }) =>
        estado.tipo === 'futura' &&
        estado.diasRestantes !== null &&
        estado.diasRestantes <= 30
    )
    .sort((a, b) => (a.estado.diasRestantes ?? 0) - (b.estado.diasRestantes ?? 0))
    .map(({ norma, estado }) => ({
      norma,
      diasRestantes: estado.diasRestantes,
      rotulo: estado.rotulo,
    }));
  return { fila, futuras30 };
}

export interface VigilanciaPanelProps {
  normas: MonitorNorma[];
  verificacoes: Verificacao[];
  /** Clientes para a rota de adequação; sem eles, a rota não é montada. */
  estabs?: Estab[];
  /** Documentos por cliente (chave = id do estabelecimento). */
  documentosPorCliente?: Record<
    string,
    Array<{ titulo: string; corpo?: string | null }>
  >;
  /** Seam de teste; em produção é sempre a data de hoje. */
  agora?: Date;
  /** Seam de teste/integração; em produção é a lógica real. */
  logic?: VigilanciaLogic;
  /** §98 — rota de ação de 1 clique (fila/rota/dead-man). Sem este
   *  callback, os botões de ação não aparecem (o alerta crítico do
   *  dead-man aparece sempre). */
  onAcao?: (acao: AcaoSugerida) => void;
}

type EstadoVigencia = ReturnType<VigilanciaLogic['estadoVigencia']>;
type RotaCliente = ReturnType<VigilanciaLogic['rotaAdequacaoCliente']>;

// Faixa da contagem regressiva: quanto mais perto, mais quente.
const FAIXA_CLASS: Record<NonNullable<EstadoVigencia['faixa']>, string> = {
  '90': 'bg-[#EFE4D6] text-[#6E5E52]',
  '30': 'bg-[#F6ECE6] text-[#8A5641]',
  '7': 'bg-[#F7E8E6] text-[#8F2D2D]',
  vencida: 'bg-[#F7E8E6] text-[#8F2D2D]',
};

const FAIXA_ROTULO: Record<NonNullable<EstadoVigencia['faixa']>, string> = {
  '90': 'Faixa de 90 dias',
  '30': 'Faixa de 30 dias',
  '7': 'Faixa de 7 dias',
  vencida: 'Vigência já alcançada',
};

function ehUrl(valor: string): boolean {
  return /^https?:\/\//i.test(valor.trim());
}

export function VigilanciaPanel({
  normas,
  verificacoes,
  estabs = [],
  documentosPorCliente = {},
  agora,
  logic = LOGICA_PADRAO,
  onAcao,
}: VigilanciaPanelProps) {
  const [copiado, setCopiado] = useState<string | null>(null);
  const [falhaCopia, setFalhaCopia] = useState<string | null>(null);
  const disponivel = vigilanciaDisponivel(logic);
  const hoje = useMemo(() => agora ?? new Date(), [agora]);

  // §100 onda 8 — fila a conferir ordenada pela fórmula do consenso
  // (carteira×3 + fonte-mãe×2 + fonte identificada×1). Só ordena a
  // conferência humana; status de norma não muda por aqui.
  const fila = useMemo(
    () =>
      disponivel
        ? ordenarPorPrioridade(
            logic.filaAConferir(normas, verificacoes, hoje),
            (item) => prioridadeNormaQuarentena(item.norma, estabs),
            (item) => item.norma.norma
          ).map(({ item }) => item)
        : [],
    [disponivel, logic, normas, verificacoes, hoje, estabs]
  );

  const futuras = useMemo(() => {
    if (!disponivel) return [];
    return normas
      .map((norma) => ({ norma, estado: logic.estadoVigencia(norma, hoje) }))
      .filter(({ estado }) => estado.tipo === 'futura')
      .sort(
        (a, b) =>
          (a.estado.diasRestantes ?? Number.MAX_SAFE_INTEGER) -
          (b.estado.diasRestantes ?? Number.MAX_SAFE_INTEGER)
      );
  }, [disponivel, logic, normas, hoje]);

  // Rota: norma futura OU alterada (na fila a conferir), sem repetir.
  const normasRota = useMemo(() => {
    const porId = new Map<string, MonitorNorma>();
    for (const { norma } of futuras) porId.set(norma.id, norma);
    for (const item of fila) porId.set(item.norma.id, item.norma);
    return [...porId.values()];
  }, [futuras, fila]);

  const clientesAtivos = useMemo(() => estabs.filter((e) => !e.arquivado), [estabs]);

  // §98 — dead-man switch: >36h sem verificação (ou nunca) = crítico.
  const deadMan = useMemo(
    () => (disponivel ? alertaDeadManVigilancia(verificacoes, hoje) : null),
    [disponivel, verificacoes, hoje]
  );

  const rotas = useMemo(() => {
    if (!disponivel) return [];
    const lista: Array<{ norma: MonitorNorma; estab: Estab; rota: RotaCliente }> = [];
    for (const norma of normasRota) {
      for (const estab of clientesAtivos) {
        const rota = logic.rotaAdequacaoCliente(
          norma,
          estab,
          documentosPorCliente[estab.id] ?? []
        );
        if (rota.afetado || rota.incerto) lista.push({ norma, estab, rota });
      }
    }
    return lista;
  }, [disponivel, logic, normasRota, clientesAtivos, documentosPorCliente]);

  const copiarAviso = async (chave: string, texto: string) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard indisponível');
      await navigator.clipboard.writeText(texto);
      setCopiado(chave);
      setFalhaCopia(null);
    } catch {
      setCopiado(null);
      setFalhaCopia(chave);
    }
  };

  const seloFonte = (url: string | null) => {
    if (!disponivel || !url) return null;
    const fonte = logic.classificarFonteOficial(url);
    return (
      <span
        className={`text-xs px-2 py-0.5 rounded font-medium ${
          fonte.oficial
            ? 'bg-[#4A7A60] text-[#FAF7F1]'
            : 'bg-[#F7E8E6] text-[#8F2D2D]'
        }`}
      >
        {fonte.oficial ? `Fonte oficial: ${fonte.orgao}` : `Fonte não oficial: ${fonte.orgao}`}
      </span>
    );
  };

  return (
    <section
      aria-label="Vigilância de normas"
      className="rounded-lg bg-[#FAF7F1] border border-[#CDA08C]"
    >
      <div className="p-5 border-b border-[#E8D5CC]">
        <h2 className="text-xl font-semibold text-[#1B3A2E]">Vigilância</h2>
        <p className="mt-1 text-sm text-[#6E5E52]">
          Fila a conferir na fonte oficial, vigências futuras com contagem
          regressiva e rota de adequação por cliente. O aviso ao cliente é
          sempre um rascunho para revisar e copiar — nada é enviado
          automaticamente.
        </p>
      </div>

      {!disponivel ? (
        <p role="note" className="p-5 text-sm text-[#8A5641]">
          Painel de vigilância aguardando a lógica da onda §81
          (vigilanciaLogic): por enquanto nada é calculado aqui — fila,
          contagem regressiva e rota só aparecem quando a lógica estiver
          integrada. Nenhuma norma ou data é presumida.
        </p>
      ) : (
        <div className="divide-y divide-[#E8D5CC]">
          {deadMan && (
            <div
              role="alert"
              className="p-5 bg-[#F7E8E6] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-sm text-[#8F2D2D] inline-flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{deadMan.mensagem}</span>
              </p>
              {onAcao && (
                <button
                  type="button"
                  onClick={() => onAcao(deadMan.acao)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323] whitespace-nowrap shrink-0"
                >
                  <span>{deadMan.acao.rotulo}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
          {/* Fila a conferir */}
          <div className="p-5 space-y-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#1B3A2E]">
              <ListChecks className="w-4 h-4 text-[#B07A63]" />
              Fila a conferir
              <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641] tabular-nums">
                {fila.length}
              </span>
            </h3>
            {fila.length === 0 ? (
              <p className="text-sm text-[#6E5E52]">
                Nenhuma norma na fila a conferir.
              </p>
            ) : (
              <ul className="space-y-3">
                {fila.map((item, indice) => (
                  <li
                    key={`${item.norma.id}-${indice}`}
                    className="rounded-md border border-[#E8D5CC] bg-[#FAF7F1] p-3 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#1B3A2E] break-all">
                        {formatarNomeNorma(item.norma.norma)}
                      </span>
                      {seloFonte(item.fonte ?? item.norma.urlFonte)}
                      <span
                        className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6F0DC] text-[#7A5C14]"
                        title={`Prioridade de conferência (§100): ${prioridadeNormaQuarentena(item.norma, estabs).rotulo}. Ordena a fila; confirmar é só na fonte oficial.`}
                      >
                        prioridade {prioridadeNormaQuarentena(item.norma, estabs).pontos}
                      </span>
                    </div>
                    <p className="text-sm text-[#1A1A18]">{item.motivo}</p>
                    {onAcao && (
                      <button
                        type="button"
                        onClick={() => onAcao(acaoParaItemFila(item))}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                      >
                        <span>{acaoParaItemFila(item).rotulo}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52]">
                      {item.data && (
                        <span className="tabular-nums">
                          Data: {formatDateBR(item.data)}
                        </span>
                      )}
                      {item.fonte &&
                        (ehUrl(item.fonte) ? (
                          <a
                            href={urlSegura(item.fonte) ?? '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#2F5240] underline underline-offset-2 hover:text-[#B07A63] break-all"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span>Fonte: {item.fonte}</span>
                          </a>
                        ) : (
                          <span>Fonte: {item.fonte}</span>
                        ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Vigências futuras */}
          <div className="p-5 space-y-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#1B3A2E]">
              <CalendarClock className="w-4 h-4 text-[#B07A63]" />
              Vigências futuras
              <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641] tabular-nums">
                {futuras.length}
              </span>
            </h3>
            {futuras.length === 0 ? (
              <p className="text-sm text-[#6E5E52]">
                Nenhuma norma com vigência futura cadastrada. Sem data de
                vigência conferida na fonte oficial, nenhuma contagem é
                presumida.
              </p>
            ) : (
              <ul className="space-y-3">
                {futuras.map(({ norma, estado }) => (
                  <li
                    key={norma.id}
                    className="rounded-md border border-[#E8D5CC] bg-[#FAF7F1] p-3 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#1B3A2E] break-all">
                        {formatarNomeNorma(norma.norma)}
                      </span>
                      {estado.faixa && (
                        <span
                          className={`text-xs px-2 py-0.5 rounded font-medium ${FAIXA_CLASS[estado.faixa]}`}
                        >
                          {FAIXA_ROTULO[estado.faixa]}
                        </span>
                      )}
                      {seloFonte(norma.urlFonte)}
                    </div>
                    <p className="text-sm text-[#1A1A18]">
                      {estado.rotulo}
                      {estado.diasRestantes !== null && (
                        <span className="tabular-nums">
                          {' '}
                          — faltam {estado.diasRestantes}{' '}
                          {estado.diasRestantes === 1 ? 'dia' : 'dias'}
                        </span>
                      )}
                      {norma.vigenciaInicio && (
                        <span className="tabular-nums">
                          {' '}
                          (vigência a partir de {formatDateBR(norma.vigenciaInicio)})
                        </span>
                      )}
                    </p>
                    {norma.resumoMudanca && (
                      <p className="text-sm text-[#6E5E52]">{norma.resumoMudanca}</p>
                    )}
                    {(norma.escopoSegmentos || norma.escopoJurisdicoes) && (
                      <p className="text-xs text-[#6E5E52]">
                        {norma.escopoSegmentos && (
                          <span>Segmentos: {norma.escopoSegmentos}. </span>
                        )}
                        {norma.escopoJurisdicoes && (
                          <span>Jurisdições: {norma.escopoJurisdicoes}.</span>
                        )}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Rota de adequação por cliente */}
          <div className="p-5 space-y-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#1B3A2E]">
              <Route className="w-4 h-4 text-[#B07A63]" />
              Rota de adequação por cliente
            </h3>
            {normasRota.length === 0 ? (
              <p className="text-sm text-[#6E5E52]">
                Nenhuma norma futura ou alterada para montar rota de
                adequação.
              </p>
            ) : clientesAtivos.length === 0 ? (
              <p className="text-sm text-[#6E5E52]">
                Sem clientes carregados nesta tela — a rota por cliente não
                pode ser montada aqui.
              </p>
            ) : rotas.length === 0 ? (
              <p className="text-sm text-[#6E5E52]">
                Nenhum cliente afetado ou incerto para as normas acima, com
                os dados cadastrados.
              </p>
            ) : (
              <ul className="space-y-3">
                {rotas.map(({ norma, estab, rota }) => {
                  const chave = `${norma.id}:${estab.id}`;
                  return (
                    <li
                      key={chave}
                      className="rounded-md border border-[#E8D5CC] bg-[#FAF7F1] p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#1B3A2E]">
                          {estab.nome}
                        </span>
                        <span className="text-xs text-[#6E5E52] break-all">
                          {formatarNomeNorma(norma.norma)}
                        </span>
                        {rota.afetado ? (
                          <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                            Afetado
                          </span>
                        ) : (
                          <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#EFE4D6] text-[#6E5E52]">
                            Incerto — confirmar
                          </span>
                        )}
                      </div>

                      {rota.motivos.length > 0 && (
                        <ul className="list-disc list-inside space-y-0.5 text-sm text-[#1A1A18]">
                          {rota.motivos.map((motivo, i) => (
                            <li key={i}>{motivo}</li>
                          ))}
                        </ul>
                      )}

                      {rota.passos.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-[#1B3A2E]">
                            Passos de adequação
                          </p>
                          <ol className="mt-1 list-decimal list-inside space-y-0.5 text-sm text-[#1A1A18]">
                            {rota.passos.map((passo, i) => (
                              <li key={i}>{passo}</li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {rota.documentosAfetados.length > 0 && (
                        <p className="text-sm text-[#1A1A18]">
                          <span className="text-xs font-medium text-[#1B3A2E]">
                            Documentos afetados:{' '}
                          </span>
                          {rota.documentosAfetados.join(', ')}
                        </p>
                      )}

                      <div className="rounded-md bg-[#F6ECE6] border border-[#CDA08C] p-3 space-y-2">
                        <p className="flex items-start gap-2 text-xs text-[#7D4D39]">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B07A63]" />
                          <span>
                            <strong>Rascunho de aviso ao cliente.</strong>{' '}
                            Revise o texto antes de enviar — nada é enviado
                            automaticamente a partir daqui.
                          </span>
                        </p>
                        <pre className="whitespace-pre-wrap break-words text-sm text-[#1A1A18] font-sans">
                          {rota.avisoRascunho}
                        </pre>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void copiarAviso(chave, rota.avisoRascunho)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                          >
                            <ClipboardCopy className="w-3.5 h-3.5" />
                            <span>Copiar rascunho</span>
                          </button>
                          {onAcao && (
                            <button
                              type="button"
                              onClick={() => onAcao(acaoParaRotaCliente(estab.id, rota))}
                              title={acaoParaRotaCliente(estab.id, rota).motivo}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6] whitespace-nowrap"
                            >
                              <span>{acaoParaRotaCliente(estab.id, rota).rotulo}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {copiado === chave && (
                            <span role="status" className="text-xs text-[#2F5240]">
                              Copiado — revise antes de enviar.
                            </span>
                          )}
                          {falhaCopia === chave && (
                            <span role="alert" className="text-xs text-[#8F2D2D]">
                              Não foi possível copiar automaticamente — selecione
                              o texto acima e copie manualmente.
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
