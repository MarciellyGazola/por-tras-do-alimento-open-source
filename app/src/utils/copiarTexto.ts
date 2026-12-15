/**
 * Copia texto para a área de transferência — helper único da onda
 * "planilhas como aplicativo" (§44): usado pelos três botões de
 * copiar resumo do app (ficha/custo, checklist e faixa de dias), para
 * o comportamento ser o mesmo em todos.
 *
 * Clipboard API quando disponível, com fallback via textarea +
 * execCommand('copy') para navegadores sem a API. Rejeita quando a
 * cópia falha, para a tela mostrar o erro em vez de fingir que
 * copiou.
 */
export async function copiarTextoParaAreaTransferencia(
  texto: string,
): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texto);
    return;
  }
  if (typeof document === 'undefined') {
    throw new Error('Área de transferência indisponível.');
  }
  const area = document.createElement('textarea');
  area.value = texto;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(area);
  if (!ok) {
    throw new Error('Não foi possível copiar.');
  }
}
