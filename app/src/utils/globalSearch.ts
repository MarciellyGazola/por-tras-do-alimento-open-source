import type {
  Anexo,
  Caso,
  ChecklistItem,
  Estab,
  Financeiro,
  Perigo,
  Visita,
} from '../types/domain';
import { PERIGO_CATEGORIA_LABEL } from '../types/domain';
import { getCatDocByKey } from './catDocs';
import { matchesAccentInsensitive } from './search';
import { expandirConsulta } from '../services/conceitosRnc';

// Busca global (CONTRATO §4 — "Busca (Lupa): sem acento, cobrindo
// clientes, anexos, visitas, checklist e financeiro").
// Achado 20 (integração entre abas): a busca vive no Layout e cada
// resultado navega ao seu contexto — cliente, anexo (visualizador),
// visita e checklist (ficha do cliente na aba pertinente) e financeiro
// (seção Financeiro). Não altera dado nenhum; só navega.
//
// Onda §59: a busca global também acha casos técnicos e perigos, com
// expansão por conceito (§4): "frio" acha casos de temperatura, cadeia
// do frio e refrigeração. Caso abre a seção Casos; perigo abre Perigos.

export type GlobalSearchResultTipo =
  | 'cliente'
  | 'anexo'
  | 'visita'
  | 'checklist'
  | 'financeiro'
  | 'caso'
  | 'perigo';

export interface GlobalSearchResult {
  id: string;
  tipo: GlobalSearchResultTipo;
  titulo: string;
  subtitulo: string;
  estabId: string;
  /** Anexo do resultado (só tipo 'anexo'): o App abre o visualizador. */
  anexo?: Anexo;
}

export interface GlobalSearchData {
  estabs: Estab[];
  anexos: Anexo[];
  visitas: Visita[];
  checklist: ChecklistItem[];
  financeiro: Financeiro[];
  /** Onda §59: opcionais para não quebrar outros usos. */
  casos?: Caso[];
  perigos?: Perigo[];
}

export const GLOBAL_SEARCH_TIPO_LABEL: Record<GlobalSearchResultTipo, string> = {
  cliente: 'Cliente',
  anexo: 'Anexo',
  visita: 'Visita',
  checklist: 'Checklist',
  financeiro: 'Financeiro',
  caso: 'Caso técnico',
  perigo: 'Perigo',
};

/** Máximo de resultados por busca — a lista é navegação, não relatório. */
export const GLOBAL_SEARCH_MAX_RESULTS = 10;

/**
 * Busca sem acento (matchesAccentInsensitive) nas cinco fontes do
 * CONTRATO §4 + casos técnicos e perigos (onda §59, com expansão por
 * conceito). Query com menos de 2 caracteres não busca. A ordem é
 * clientes → anexos → visitas → checklist → financeiro → casos →
 * perigos, limitada a GLOBAL_SEARCH_MAX_RESULTS.
 */
export function searchGlobal(query: string, data: GlobalSearchData): GlobalSearchResult[] {
  if (query.trim().length < 2) return [];
  // Onda §59: a expansão por conceito vale para todas as fontes — um
  // termo expandido casa em qualquer campo pesquisado.
  const termos = expandirConsulta(query);
  const results: GlobalSearchResult[] = [];
  const estabMap = new Map(data.estabs.map((e) => [e.id, e]));
  // Um termo expandido casa em qualquer campo pesquisado.
  const casa = (fields: Array<string | null | undefined>): boolean =>
    termos.some((t) => matchesAccentInsensitive(t, fields));

  for (const estab of data.estabs) {
    if (results.length >= GLOBAL_SEARCH_MAX_RESULTS) break;
    if (
      casa([
        estab.nome,
        estab.razao,
        estab.cnpj,
        estab.cidade,
        estab.segmento,
      ])
    ) {
      results.push({
        id: `cliente:${estab.id}`,
        tipo: 'cliente',
        titulo: estab.nome,
        subtitulo: [estab.cidade, estab.segmento].filter(Boolean).join(' · ') || 'Cliente',
        estabId: estab.id,
      });
    }
  }

  for (const anexo of data.anexos) {
    if (results.length >= GLOBAL_SEARCH_MAX_RESULTS) break;
    const cliente = estabMap.get(anexo.estabId);
    if (casa([anexo.nome, anexo.pasta, cliente?.nome])) {
      results.push({
        id: `anexo:${anexo.id}`,
        tipo: 'anexo',
        titulo: anexo.nome,
        subtitulo: `${anexo.pasta} · ${cliente?.nome ?? 'Cliente não localizado'}`,
        estabId: anexo.estabId,
        anexo,
      });
    }
  }

  for (const visita of data.visitas) {
    if (results.length >= GLOBAL_SEARCH_MAX_RESULTS) break;
    const cliente = estabMap.get(visita.estabId);
    if (casa([visita.tipo, cliente?.nome, visita.obs])) {
      results.push({
        id: `visita:${visita.id}`,
        tipo: 'visita',
        titulo: `${visita.tipo} · ${cliente?.nome ?? 'Cliente não localizado'}`,
        subtitulo: `Visita em ${visita.data.split('-').reverse().join('/')}`,
        estabId: visita.estabId,
      });
    }
  }

  for (const item of data.checklist) {
    if (results.length >= GLOBAL_SEARCH_MAX_RESULTS) break;
    const cliente = estabMap.get(item.estabId);
    const catDoc = getCatDocByKey(item.key);
    const titulo = catDoc ? `${catDoc.ordem}. ${catDoc.titulo}` : item.key;
    if (casa([titulo, item.key, cliente?.nome])) {
      results.push({
        id: `checklist:${item.id}`,
        tipo: 'checklist',
        titulo,
        subtitulo: `Checklist · ${cliente?.nome ?? 'Cliente não localizado'} · ${
          item.status === 'tem' ? 'Tem' : item.status === 'n.a.' ? 'N.a.' : 'Falta'
        }`,
        estabId: item.estabId,
      });
    }
  }

  for (const lancamento of data.financeiro) {
    if (results.length >= GLOBAL_SEARCH_MAX_RESULTS) break;
    const cliente = estabMap.get(lancamento.estabId);
    if (
      casa([
        lancamento.descricao,
        lancamento.numero,
        cliente?.nome,
      ])
    ) {
      results.push({
        id: `financeiro:${lancamento.id}`,
        tipo: 'financeiro',
        titulo: lancamento.descricao,
        subtitulo: `${lancamento.tipo === 'receber' ? 'A receber' : 'A pagar'} · ${
          cliente?.nome ?? 'Cliente não localizado'
        }${lancamento.numero ? ` · Recibo ${lancamento.numero}` : ''}`,
        estabId: lancamento.estabId,
      });
    }
  }

  // Onda §59: casos técnicos (base global, sem cliente) e perigos.
  for (const caso of data.casos ?? []) {
    if (results.length >= GLOBAL_SEARCH_MAX_RESULTS) break;
    if (casa([caso.problema, caso.setor, caso.solucao, caso.produto])) {
      results.push({
        id: `caso:${caso.id}`,
        tipo: 'caso',
        titulo: caso.problema,
        subtitulo: `Caso técnico${caso.setor ? ` · ${caso.setor}` : ''}`,
        estabId: '',
      });
    }
  }

  for (const perigo of data.perigos ?? []) {
    if (results.length >= GLOBAL_SEARCH_MAX_RESULTS) break;
    if (casa([perigo.nome, perigo.ondeAparece, ...perigo.setores])) {
      results.push({
        id: `perigo:${perigo.id}`,
        tipo: 'perigo',
        titulo: perigo.nome,
        subtitulo: `Perigo · ${PERIGO_CATEGORIA_LABEL[perigo.categoria]}`,
        estabId: '',
      });
    }
  }

  return results;
}
