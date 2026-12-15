/**
 * Lógica pura de listas curtas — cartão "Próximo passo".
 *
 * Auditoria de UX, #13 (média): telas com um único item terminavam num
 * vazio enorme (60% da tela em branco), parecendo que a página não carregou
 * o resto. O cartão "Próximo passo" preenche o espaço com o passo seguinte
 * útil. Regra de apresentação, igual nas duas telas que a usam (Produtos e
 * Modelos): mostrar quando a lista filtrada tem de 1 a 3 itens; lista vazia
 * já tem o estado vazio próprio, e lista longa não precisa do cartão.
 */
export function deveMostrarProximoPasso(totalItens: number): boolean {
  return totalItens > 0 && totalItens <= 3;
}
