// ============================================================================
// ASSISTENTE v1 — respostas determinísticas dos chips e da busca
// (onda §63, passo 2 do §61; SEM camada de IA nesta onda).
//
// Painel com chips determinísticos: sem LLM, sem texto livre gerado —
// cada resposta é montada por código a partir dos registros já
// carregados, com números/prazos calculados aqui e CADA item citando o
// registro de origem (`fonte`), para a UI navegar até ele. Nada aqui
// grava: é leitura pura sobre `AssistenteDados`.
//
// CRITÉRIO DE NC ABERTA (decisão documentada da frente A, §63):
// `VisitaNc` não tem campo de status/fechamento — o fechamento é
// DERIVADO (§59): a NC fecha quando o caso vinculado (`casoId`) tem
// verificação de eficácia eficaz com `verificadoEm` >= data da visita
// (ver `resumoNaoConformidades` em indicadoresQualidade.ts). Como
// `AssistenteDados` NÃO recebe casos nem verificações, vale o mesmo
// comportamento que `resumoNaoConformidades` adota sem esses dados:
// TODA NC registrada em `visita.ncs` conta como aberta. Itens do
// checklist da visita marcados 'NC' sem NC vinculada não entram aqui
// (não têm id de NC nem prazo — a fonte seria inventada); eles já
// aparecem na própria visita. Se um dia os casos/verificações forem
// passados ao assistente, o critério deve convergir para o §59.
// ============================================================================

import type {
  Anexo,
  AssistenteFonteRef,
  AssistenteRecebido,
  ChecklistItem,
  Estab,
  Exigencia,
  RevisaoClassificacao,
  Visita,
} from '../types/domain';
import { getCatDocByKey } from '../utils/catDocs';
import { daysUntilValidade, describeDaysDelta, formatDateBR } from '../utils/date';
import { searchGlobal } from '../utils/globalSearch';
import { pluralizar } from '../utils/pluralizar';
import { collectValidadeAlerts } from '../utils/validadeAlerts';
import { statusEfetivoPlano } from './planoAcaoLogic';

export interface AssistenteRespostaItem {
  texto: string;
  detalhe?: string;
  fonte: AssistenteFonteRef;
}

export interface AssistenteResposta {
  titulo: string;
  resumo: string;
  itens: AssistenteRespostaItem[];
}

/** Dados já carregados pelo App que o assistente lê (nunca busca nada
 *  sozinho). `revisoes`/`recebidos` são opcionais: sem eles, as
 *  pendências do cliente simplesmente não listam essas filas. */
export interface AssistenteDados {
  estabs: Estab[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  visitas: Visita[];
  exigencias: Exigencia[];
  revisoes?: RevisaoClassificacao[];
  recebidos?: AssistenteRecebido[];
}

/** Janela do chip "vencem em 30 dias" (vencidos entram sempre). */
export const JANELA_VENCIMENTO_DIAS = 30;

function nomeCliente(dados: AssistenteDados, estabId: string): string {
  return dados.estabs.find((e) => e.id === estabId)?.nome ?? 'Cliente não localizado';
}

function tituloChecklist(item: ChecklistItem): string {
  const catDoc = getCatDocByKey(item.key);
  return catDoc ? `${catDoc.ordem}. ${catDoc.titulo}` : item.key;
}

// ---------------------------------------------------------------------------
// Chip: o que vence em até 30 dias (e o que já venceu)
// ---------------------------------------------------------------------------

export function responderVencemEm30Dias(
  dados: AssistenteDados,
  hoje: Date
): AssistenteResposta {
  const titulo = 'Vencimentos em até 30 dias';
  // collectValidadeAlerts já unifica anexos + checklist (exclui 'n.a.'),
  // calcula os dias com daysUntilValidade (UTC sobre a data local —
  // padrão anti-fuso do §59) e ordena por urgência.
  const alertas = collectValidadeAlerts(
    dados.estabs,
    dados.anexos,
    dados.checklist,
    hoje
  ).filter((a) => a.days <= JANELA_VENCIMENTO_DIAS);

  const vencidos = alertas.filter((a) => a.days < 0).length;
  const vencendo = alertas.length - vencidos;

  if (alertas.length === 0) {
    return {
      titulo,
      resumo: 'Nada vencido e nada vencendo nos próximos 30 dias.',
      itens: [],
    };
  }

  const itens: AssistenteRespostaItem[] = alertas.map((alerta) => ({
    texto: `${alerta.titulo} — ${alerta.estabNome}`,
    detalhe: `${describeDaysDelta(alerta.days)} (validade ${formatDateBR(alerta.validade)})`,
    fonte:
      alerta.origem === 'anexo' && alerta.anexo
        ? {
            tipo: 'anexo',
            id: alerta.anexo.id,
            estabId: alerta.estabId,
            rotulo: alerta.anexo.nome,
          }
        : {
            tipo: 'checklist',
            id: alerta.checklistItem?.id ?? alerta.alertId,
            estabId: alerta.estabId,
            rotulo: alerta.titulo,
          },
  }));

  return {
    titulo,
    resumo: `${pluralizar(vencidos, 'vencido', 'vencidos')}, ${pluralizar(
      vencendo,
      'vence',
      'vencem'
    )} em até 30 dias.`,
    itens,
  };
}

// ---------------------------------------------------------------------------
// Chip: NCs abertas
// ---------------------------------------------------------------------------

interface NcAberta {
  visita: Visita;
  ncId: string;
  setor: string;
  descricao: string;
  prazo: string | null;
  diasPrazo: number | null;
}

/** NCs abertas segundo o critério documentado no cabeçalho: toda NC de
 *  `visita.ncs` (o fechamento §59 depende de casos/verificações, que o
 *  assistente não recebe). Ordenadas por prazo (vencidas primeiro;
 *  sem prazo por último), depois por data da visita. */
function coletarNcsAbertas(dados: AssistenteDados, hoje: Date): NcAberta[] {
  const abertas: NcAberta[] = [];
  for (const visita of dados.visitas) {
    for (const nc of visita.ncs) {
      // Onda 3: verificada eficaz no ciclo do plano não é NC aberta.
      if (statusEfetivoPlano(nc, visita.data) === 'verificada-eficaz') continue;
      abertas.push({
        visita,
        ncId: nc.id,
        setor: nc.setor,
        descricao: nc.descricao,
        prazo: nc.prazo,
        diasPrazo: nc.prazo ? daysUntilValidade(nc.prazo, hoje) : null,
      });
    }
  }
  return abertas.sort((a, b) => {
    if (a.diasPrazo === null && b.diasPrazo !== null) return 1;
    if (a.diasPrazo !== null && b.diasPrazo === null) return -1;
    if (a.diasPrazo !== null && b.diasPrazo !== null && a.diasPrazo !== b.diasPrazo) {
      return a.diasPrazo - b.diasPrazo;
    }
    return a.visita.data.localeCompare(b.visita.data);
  });
}

function itemNc(dados: AssistenteDados, aberta: NcAberta): AssistenteRespostaItem {
  const cliente = nomeCliente(dados, aberta.visita.estabId);
  const partes: string[] = [
    `Visita de ${formatDateBR(aberta.visita.data)}`,
  ];
  if (aberta.setor) partes.push(aberta.setor);
  if (aberta.prazo && aberta.diasPrazo !== null) {
    partes.push(
      aberta.diasPrazo < 0
        ? `prazo vencido há ${pluralizar(Math.abs(aberta.diasPrazo), 'dia', 'dias')} (${formatDateBR(aberta.prazo)})`
        : aberta.diasPrazo === 0
          ? `prazo vence hoje (${formatDateBR(aberta.prazo)})`
          : `prazo em ${pluralizar(aberta.diasPrazo, 'dia', 'dias')} (${formatDateBR(aberta.prazo)})`
    );
  } else {
    partes.push('sem prazo registrado');
  }
  return {
    texto: `${aberta.descricao} — ${cliente}`,
    detalhe: partes.join(' · '),
    fonte: {
      tipo: 'nc',
      id: aberta.ncId,
      estabId: aberta.visita.estabId,
      rotulo: aberta.descricao,
    },
  };
}

export function responderNcsAbertas(
  dados: AssistenteDados,
  hoje: Date
): AssistenteResposta {
  const titulo = 'Não conformidades abertas';
  const abertas = coletarNcsAbertas(dados, hoje);
  if (abertas.length === 0) {
    return { titulo, resumo: 'Nenhuma NC aberta registrada nas visitas.', itens: [] };
  }
  const prazoVencido = abertas.filter(
    (a) => a.diasPrazo !== null && a.diasPrazo < 0
  ).length;
  const clientes = new Set(abertas.map((a) => a.visita.estabId)).size;
  const resumo =
    `${pluralizar(abertas.length, 'NC aberta', 'NCs abertas')} em ${pluralizar(
      clientes,
      'cliente',
      'clientes'
    )}` +
    (prazoVencido > 0
      ? `, ${pluralizar(prazoVencido, 'com prazo vencido', 'com prazo vencido')}.`
      : '.');
  return { titulo, resumo, itens: abertas.map((a) => itemNc(dados, a)) };
}

// ---------------------------------------------------------------------------
// Chip: pendências de um cliente
// ---------------------------------------------------------------------------

const STATUS_CHECKLIST_PENDENTE: Record<string, string> = {
  falta: 'Falta',
  a_conferir: 'A conferir',
};

export function responderPendenciasCliente(
  dados: AssistenteDados,
  estabId: string,
  hoje: Date
): AssistenteResposta {
  const cliente = dados.estabs.find((e) => e.id === estabId);
  if (!cliente) {
    return {
      titulo: 'Pendências do cliente',
      resumo: 'Não encontrei esse cliente nos registros carregados.',
      itens: [],
    };
  }
  const titulo = `Pendências — ${cliente.nome}`;
  const itens: AssistenteRespostaItem[] = [];

  // 1. Checklist 'falta' / 'a_conferir'.
  for (const item of dados.checklist) {
    if (item.estabId !== estabId) continue;
    const rotuloStatus = STATUS_CHECKLIST_PENDENTE[item.status];
    if (!rotuloStatus) continue;
    itens.push({
      texto: `${tituloChecklist(item)} — ${rotuloStatus.toLowerCase()} no checklist`,
      detalhe: item.validade
        ? `Validade registrada: ${formatDateBR(item.validade)}`
        : undefined,
      fonte: {
        tipo: 'checklist',
        id: item.id,
        estabId,
        rotulo: tituloChecklist(item),
      },
    });
  }

  // 2. Anexos e itens de checklist vencidos / vencendo em até 30 dias.
  //    Item de checklist que já entrou como 'falta'/'a_conferir' não
  //    duplica: a pendência dele já está listada acima.
  const checklistJaListado = new Set(
    itens.filter((i) => i.fonte.tipo === 'checklist').map((i) => i.fonte.id)
  );
  const alertas = collectValidadeAlerts(
    dados.estabs,
    dados.anexos.filter((a) => a.estabId === estabId),
    dados.checklist.filter((c) => c.estabId === estabId),
    hoje
  ).filter((a) => a.days <= JANELA_VENCIMENTO_DIAS);
  for (const alerta of alertas) {
    if (
      alerta.origem === 'checklist' &&
      alerta.checklistItem &&
      checklistJaListado.has(alerta.checklistItem.id)
    ) {
      continue;
    }
    itens.push({
      texto: `${alerta.titulo} — ${describeDaysDelta(alerta.days).toLowerCase()}`,
      detalhe: `Validade ${formatDateBR(alerta.validade)}`,
      fonte:
        alerta.origem === 'anexo' && alerta.anexo
          ? { tipo: 'anexo', id: alerta.anexo.id, estabId, rotulo: alerta.anexo.nome }
          : {
              tipo: 'checklist',
              id: alerta.checklistItem?.id ?? alerta.alertId,
              estabId,
              rotulo: alerta.titulo,
            },
    });
  }

  // 3. NCs abertas do cliente (mesmo critério do chip de NCs).
  for (const aberta of coletarNcsAbertas(dados, hoje)) {
    if (aberta.visita.estabId !== estabId) continue;
    itens.push(itemNc(dados, aberta));
  }

  // 4. Exigências não encerradas.
  for (const exigencia of dados.exigencias) {
    if (exigencia.estabId !== estabId || exigencia.status === 'encerrada') continue;
    const nome =
      exigencia.titulo?.trim() ||
      (exigencia.numero ? `Exigência ${exigencia.numero}` : 'Exigência sem título');
    const diasPrazo = exigencia.prazo ? daysUntilValidade(exigencia.prazo, hoje) : null;
    itens.push({
      texto: `${nome} — ${exigencia.origem}, não encerrada`,
      detalhe:
        exigencia.prazo && diasPrazo !== null
          ? diasPrazo < 0
            ? `Prazo vencido há ${pluralizar(Math.abs(diasPrazo), 'dia', 'dias')} (${formatDateBR(exigencia.prazo)})`
            : `Prazo ${formatDateBR(exigencia.prazo)} (${pluralizar(diasPrazo, 'dia', 'dias')})`
          : 'Sem prazo registrado',
      fonte: { tipo: 'exigencia', id: exigencia.id, estabId, rotulo: nome },
    });
  }

  // 5. Revisões de classificação pendentes. A fonte aponta o anexo
  //    quando houver; sem anexo, aponta o cliente (a fila de revisão
  //    não tem tipo próprio em AssistenteFonteRef).
  for (const revisao of dados.revisoes ?? []) {
    if (revisao.estabId !== estabId || revisao.status !== 'pendente') continue;
    const sugestao = revisao.classificacaoSugerida
      ? (getCatDocByKey(revisao.classificacaoSugerida)?.titulo ??
        revisao.classificacaoSugerida)
      : null;
    itens.push({
      texto: sugestao
        ? `Classificação a revisar — sugestão: ${sugestao}`
        : 'Classificação a revisar — sem sugestão',
      detalhe: `Motivo: ${revisao.motivo}`,
      fonte: revisao.anexoId
        ? { tipo: 'anexo', id: revisao.anexoId, estabId, rotulo: 'Documento a revisar' }
        : { tipo: 'cliente', id: estabId, estabId, rotulo: cliente.nome },
    });
  }

  // 6. Arquivos do "Anexe" aguardando revisão deste cliente.
  for (const recebido of dados.recebidos ?? []) {
    if (recebido.estabId !== estabId || recebido.status !== 'a_revisar') continue;
    itens.push({
      texto: `${recebido.nome} — aguardando revisão no Anexe`,
      detalhe: recebido.ehAso
        ? 'Possível ASO (dado sensível) — revisar e decidir'
        : (recebido.motivo ?? undefined),
      fonte: { tipo: 'recebido', id: recebido.id, estabId, rotulo: recebido.nome },
    });
  }

  if (itens.length === 0) {
    return {
      titulo,
      resumo: `Nenhuma pendência registrada para ${cliente.nome}.`,
      itens: [],
    };
  }
  return {
    titulo,
    resumo: `${pluralizar(itens.length, 'pendência', 'pendências')} para ${cliente.nome}.`,
    itens,
  };
}

// ---------------------------------------------------------------------------
// Busca estruturada (sem texto livre gerado — só registros que casam)
// ---------------------------------------------------------------------------

/**
 * Reutiliza `searchGlobal` (busca sem acento + expansão por conceito)
 * e mapeia para `AssistenteFonteRef`. Resultados 'financeiro', 'caso'
 * e 'perigo' são OMITIDOS: `AssistenteFonteRef` não tem tipo para
 * eles (decisão da fundação §63) e inventar um destino seria mentir
 * sobre a fonte. `searchGlobal` exige financeiro/casos/perigos na
 * entrada — aqui entram vazios, então esses tipos nem são gerados.
 */
export function buscarEstruturado(
  query: string,
  dados: AssistenteDados
): AssistenteResposta {
  const titulo = 'Busca';
  if (query.trim().length < 2) {
    return {
      titulo,
      resumo: 'Digite pelo menos 2 letras para buscar (cliente, documento, visita ou item do checklist).',
      itens: [],
    };
  }

  const resultados = searchGlobal(query, {
    estabs: dados.estabs,
    anexos: dados.anexos,
    visitas: dados.visitas,
    checklist: dados.checklist,
    financeiro: [],
  });

  const itens: AssistenteRespostaItem[] = [];
  for (const resultado of resultados) {
    // O id do searchGlobal vem prefixado ("cliente:<id>"); a fonte
    // guarda o id puro do registro.
    const idPuro = resultado.id.slice(resultado.tipo.length + 1);
    if (
      resultado.tipo !== 'cliente' &&
      resultado.tipo !== 'anexo' &&
      resultado.tipo !== 'visita' &&
      resultado.tipo !== 'checklist'
    ) {
      continue; // financeiro/caso/perigo: sem tipo na fonte (ver acima)
    }
    itens.push({
      texto: resultado.titulo,
      detalhe: resultado.subtitulo,
      fonte: {
        tipo: resultado.tipo,
        id: idPuro,
        estabId: resultado.estabId || null,
        rotulo: resultado.titulo,
      },
    });
  }

  if (itens.length === 0) {
    return {
      titulo,
      resumo: `Nada encontrado para "${query.trim()}".`,
      itens: [],
    };
  }
  return {
    titulo,
    resumo: `${pluralizar(itens.length, 'resultado', 'resultados')} para "${query.trim()}".`,
    itens,
  };
}
