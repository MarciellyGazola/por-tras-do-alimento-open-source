// Rótulo em linguagem da RT para a confiança da leitura de conteúdo
// (fila "A revisar", auditoria de UX A7/C3). A tela nunca mostra o número
// ("Confiança 85%") nem o limiar interno (0,90): mostra o quanto o sistema
// tem certeza e que a RT precisa conferir.
// A lógica pontua de 0,70 a 0,95; aceita 0–100 por segurança, como antes.

/**
 * Devolve o rótulo de certeza da leitura, ou null quando não há leitura.
 * "Quase certo — confira" é o caso típico da fila (ex.: 0,85).
 */
export function rotuloConfianca(
  confianca: number | null | undefined
): string | null {
  if (confianca === null || confianca === undefined) return null;
  const pct = confianca > 1 ? confianca : confianca * 100;
  if (pct >= 85) return 'Quase certo — confira';
  if (pct >= 70) return 'Pouco certo — confira com atenção';
  return 'Sem certeza — confira o documento';
}
