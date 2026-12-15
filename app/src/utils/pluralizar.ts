// Pluralização em português para textos visíveis (auditoria de UX, B1/B2).
// Nada de "módulo(s)", "lição(ões)" ou "3 mediçãoões" na tela: o número e a
// palavra concordam ("1 lição", "5 lições", "3 módulos ativos").
// Recebe as duas formas prontas porque o adjetivo também concorda
// ("1 módulo ativo" × "3 módulos ativos").

/**
 * Devolve "N palavra" com a palavra no singular (N === 1) ou no plural.
 * Zero usa o plural ("0 lições"), como em português.
 */
export function pluralizar(
  quantidade: number,
  singular: string,
  plural: string
): string {
  return `${quantidade} ${quantidade === 1 ? singular : plural}`;
}
