// ============================================================================
// §100 onda 8 — Fila de quarentena ordenada pela fórmula do consenso
// §96/§97: prioridade = (carteira × 3) + (fonte-mãe × 2) +
// (fonte identificada × 1). Pescado da carteira ativa primeiro é
// consequência da fórmula (carteira pesa 3), não exceção hardcoded.
//
// O que cada termo significa aqui (derivado, nunca presumido):
//   - carteira: o item toca segmento de cliente ATIVO da carteira
//     (não arquivado, situação Ativo/Em diagnóstico). Sem cliente ativo
//     daquele segmento, termo = 0 — não se inventa relevância.
//   - fonte-mãe: norma estruturante que sustenta várias outras
//     (lei/decreto/RIISPOA/regulamento) — conferir ela destrava a fila
//     inteira. No catálogo, linha cuja referência é o próprio decreto/
//     regulamento; no monitor, slug de lei/decreto/regulamento.
//   - fonte identificada: já se sabe ONDE conferir (URL de fonte
//     cadastrada) — conferência rápida, sobe na fila.
//
// A fórmula só ORDENA a conferência humana na fonte oficial. Nada aqui
// confirma norma, muda status ou cobra parâmetro: quarentena continua
// "a conferir" até a RT conferir (§96: verificação oficial, sem IA).
// ============================================================================

import type {
  Estab,
  MonitorNorma,
  ProdutoPadrao,
  ProdutoPadraoCategoria,
} from '../types/domain';
import { enriquecerProdutoPadraoNivel3 } from './catalogoNivel3Logic';
import { normalizeSearch } from '../utils/search';

export interface TermosPrioridadeQuarentena {
  carteira: boolean;
  fonteMae: boolean;
  fonteIdentificada: boolean;
}

export interface PrioridadeQuarentena extends TermosPrioridadeQuarentena {
  /** (carteira×3) + (fonte-mãe×2) + (fonte identificada×1) — 0..6. */
  pontos: number;
  /** Explicação curta para a UI, ex.: "carteira ativa ×3 + fonte identificada ×1". */
  rotulo: string;
}

export function prioridadeQuarentena(
  termos: TermosPrioridadeQuarentena
): PrioridadeQuarentena {
  const pontos =
    (termos.carteira ? 3 : 0) +
    (termos.fonteMae ? 2 : 0) +
    (termos.fonteIdentificada ? 1 : 0);
  const partes: string[] = [];
  if (termos.carteira) partes.push('carteira ativa ×3');
  if (termos.fonteMae) partes.push('fonte-mãe ×2');
  if (termos.fonteIdentificada) partes.push('fonte identificada ×1');
  return {
    ...termos,
    pontos,
    rotulo: partes.length > 0 ? partes.join(' + ') : 'sem termo de prioridade',
  };
}

/** Ordena cópia por pontos desc; empate estável pelo nome (pt-BR). */
export function ordenarPorPrioridade<T>(
  itens: T[],
  prioridadeDe: (item: T) => PrioridadeQuarentena,
  nomeDe: (item: T) => string
): Array<{ item: T; prioridade: PrioridadeQuarentena }> {
  return itens
    .map((item) => ({ item, prioridade: prioridadeDe(item) }))
    .sort(
      (a, b) =>
        b.prioridade.pontos - a.prioridade.pontos ||
        nomeDe(a.item).localeCompare(nomeDe(b.item), 'pt-BR')
    );
}

// ---------------------------------------------------------------------------
// Carteira ativa: segmentos dos clientes que a RT atende hoje.
// ---------------------------------------------------------------------------

const TERMOS_POR_CATEGORIA: Record<ProdutoPadraoCategoria, string[]> = {
  carnes: ['carne', 'acougue', 'embutido', 'frigorifico', 'suino', 'bovino', 'aves', 'charcutaria'],
  leite: ['leite', 'laticinio', 'queijo', 'iogurte'],
  ovos: ['ovo', 'ovos', 'granja de postura', 'postura'],
  pescado: ['pescado', 'peixe', 'tilapia', 'camarao', 'frutos do mar'],
  mel_apicolas: ['mel', 'apicola', 'apicultura', 'abelha'],
};

/** Cliente conta para a carteira se não arquivado e não encerrado/pausado. */
export function clienteNaCarteiraAtiva(estab: Estab): boolean {
  return !estab.arquivado && (estab.situacao === 'Ativo' || estab.situacao === 'Em diagnóstico');
}

/**
 * Categorias do catálogo presentes na carteira ativa, pelo segmento (e
 * nome) dos clientes ativos. Pescado com cliente ativo de pescado entra
 * — e pela fórmula (×3) essas linhas sobem primeiro na quarentena.
 */
export function categoriasCarteiraAtiva(
  estabs: Estab[]
): Set<ProdutoPadraoCategoria> {
  const categorias = new Set<ProdutoPadraoCategoria>();
  for (const estab of estabs) {
    if (!clienteNaCarteiraAtiva(estab)) continue;
    const texto = normalizeSearch(`${estab.segmento ?? ''} ${estab.nome}`);
    for (const [categoria, termos] of Object.entries(TERMOS_POR_CATEGORIA) as Array<
      [ProdutoPadraoCategoria, string[]]
    >) {
      if (termos.some((t) => texto.includes(t))) categorias.add(categoria);
    }
  }
  return categorias;
}

/** Termos livres da carteira ativa (segmentos) p/ casar com escopo de norma. */
export function termosCarteiraAtiva(estabs: Estab[]): string[] {
  const termos = new Set<string>();
  for (const estab of estabs) {
    if (!clienteNaCarteiraAtiva(estab)) continue;
    for (const parte of normalizeSearch(estab.segmento ?? '').split(/[^a-z0-9]+/)) {
      if (parte.length >= 4) termos.add(parte);
    }
  }
  for (const categoria of categoriasCarteiraAtiva(estabs)) {
    for (const t of TERMOS_POR_CATEGORIA[categoria]) termos.add(t);
  }
  return [...termos];
}

// ---------------------------------------------------------------------------
// Fonte-mãe: norma estruturante (lei/decreto/regulamento), não portaria
// específica de um produto. Detecção por vocabulário do slug/referência.
// ---------------------------------------------------------------------------

const PADRAO_FONTE_MAE =
  /\b(lei|decreto|regulamento|riispoa|constituicao|codigo)\b/;

export function ehFonteMae(textoNorma: string | null | undefined): boolean {
  if (!textoNorma) return false;
  return PADRAO_FONTE_MAE.test(normalizeSearch(textoNorma).replace(/[-_/]/g, ' '));
}

// ---------------------------------------------------------------------------
// Catálogo (quarentena nível 3) e monitor (fila a conferir).
// ---------------------------------------------------------------------------

export function prioridadeCatalogoQuarentena(
  produto: ProdutoPadrao,
  categoriasCarteira: Set<ProdutoPadraoCategoria>
): PrioridadeQuarentena {
  return prioridadeQuarentena({
    carteira: categoriasCarteira.has(produto.categoria),
    fonteMae: ehFonteMae(`${produto.normaRef} ${produto.normaSlug}`),
    fonteIdentificada: !!produto.fonteUrl?.trim(),
  });
}

/**
 * Só as linhas em quarentena do catálogo, ordenadas pela fórmula.
 * Linha confirmada não entra: a fila é de conferência, não ranking geral.
 */
export function filaQuarentenaCatalogo(
  catalogo: ProdutoPadrao[],
  estabs: Estab[]
): Array<{ item: ProdutoPadrao; prioridade: PrioridadeQuarentena }> {
  const categorias = categoriasCarteiraAtiva(estabs);
  const emQuarentena = catalogo.filter(
    (p) => enriquecerProdutoPadraoNivel3(p).emQuarentena
  );
  return ordenarPorPrioridade(
    emQuarentena,
    (p) => prioridadeCatalogoQuarentena(p, categorias),
    (p) => p.nomePadrao
  );
}

export function prioridadeNormaQuarentena(
  norma: MonitorNorma,
  estabs: Estab[]
): PrioridadeQuarentena {
  const termos = termosCarteiraAtiva(estabs);
  const escopo = normalizeSearch(
    `${norma.escopoSegmentos ?? ''} ${norma.norma}`
  );
  return prioridadeQuarentena({
    // Sem escopo declarado, carteira NÃO é presumida (quarentena §81):
    // só casa se o escopo/slug mencionar termo da carteira ativa.
    carteira: termos.length > 0 && termos.some((t) => escopo.includes(t)),
    fonteMae: ehFonteMae(norma.norma),
    fonteIdentificada: !!norma.urlFonte?.trim(),
  });
}
