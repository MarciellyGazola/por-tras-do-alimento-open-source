/**
 * Paginação completa de cargas Supabase/PostgREST (onda §75, frente C —
 * achado C4 da auditoria).
 *
 * O PostgREST corta qualquer resposta no teto configurado (1000 linhas
 * por padrão) SEM avisar: um `select` sem `.range()` numa tabela que
 * passou de 1000 registros volta truncado em silêncio e o app passa a
 * enxergar só parte dos dados. Este helper busca página a página até
 * esgotar, e qualquer corte que reste é DECLARADO (`truncado: true`),
 * nunca silencioso.
 *
 * Uso típico:
 *   const { data, truncado } = await buscarTodasPaginas((de, ate) =>
 *     supabase.from('financeiro').select('*').order('id').range(de, ate)
 *   );
 *   if (truncado) { ...avisar/logar: teto de segurança atingido... }
 *
 * IMPORTANTE p/ o chamador: a consulta precisa de ordenação estável
 * (`.order(...)` por chave única, ex.: id) — sem isso o PostgREST pode
 * repetir ou pular linhas entre páginas.
 *
 * Lógica pura: não importa Supabase; recebe a função de buscar página.
 */

export interface PaginaResultado<T> {
  data: T[] | null;
  error: unknown;
}

export interface BuscaPaginadaResultado<T> {
  data: T[];
  /** Páginas efetivamente buscadas (inclui a última, curta ou vazia). */
  paginas: number;
  /**
   * true somente quando o teto de segurança foi atingido com a última
   * página cheia — pode haver mais linhas não buscadas. Conservador de
   * propósito: se a tabela tem exatamente maxPaginas*tamanhoPagina
   * linhas, não dá p/ saber sem buscar mais uma página, então declara
   * truncado em vez de fingir que está completo.
   */
  truncado: boolean;
}

/** Teto padrão de segurança: 100 páginas × 1000 = 100 mil linhas. */
export const MAX_PAGINAS_PADRAO = 100;

/**
 * Busca todas as páginas via `buscarPagina(de, ate)` (intervalo
 * inclusivo, como o `.range(de, ate)` do PostgREST), parando na
 * primeira página curta (< tamanhoPagina) ou vazia.
 *
 * - Erro de qualquer página PROPAGA (throw): página parcial nunca é
 *   devolvida como se fosse o todo. Erros que não são `Error` (o
 *   PostgREST devolve objeto simples) são embrulhados num `Error` com
 *   a mensagem original e o objeto em `cause`.
 * - `data: null` sem erro conta como página vazia (fim da busca).
 * - Teto de segurança `maxPaginas`: atingido com página cheia,
 *   retorna o que tem com `truncado: true` p/ o chamador avisar.
 */
export async function buscarTodasPaginas<T>(
  buscarPagina: (de: number, ate: number) => Promise<PaginaResultado<T>>,
  tamanhoPagina = 1000,
  maxPaginas = MAX_PAGINAS_PADRAO
): Promise<BuscaPaginadaResultado<T>> {
  if (!Number.isInteger(tamanhoPagina) || tamanhoPagina < 1) {
    throw new RangeError(
      `tamanhoPagina deve ser inteiro >= 1 (recebido: ${tamanhoPagina}).`
    );
  }
  if (!Number.isInteger(maxPaginas) || maxPaginas < 1) {
    throw new RangeError(
      `maxPaginas deve ser inteiro >= 1 (recebido: ${maxPaginas}).`
    );
  }

  const data: T[] = [];
  let paginas = 0;
  while (paginas < maxPaginas) {
    const de = paginas * tamanhoPagina;
    const ate = de + tamanhoPagina - 1;
    const pagina = await buscarPagina(de, ate);
    paginas++;
    if (pagina.error) {
      if (pagina.error instanceof Error) throw pagina.error;
      const mensagem =
        typeof pagina.error === 'object' &&
        pagina.error !== null &&
        'message' in pagina.error &&
        typeof (pagina.error as { message: unknown }).message === 'string'
          ? (pagina.error as { message: string }).message
          : 'Erro ao buscar página de dados.';
      throw new Error(mensagem, { cause: pagina.error });
    }
    const linhas = pagina.data ?? [];
    data.push(...linhas);
    if (linhas.length < tamanhoPagina) {
      return { data, paginas, truncado: false };
    }
  }
  // Teto atingido e a última página veio cheia: pode haver mais.
  return { data, paginas, truncado: true };
}
