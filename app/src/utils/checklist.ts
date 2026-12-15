import type { ChecklistItem } from '../types/domain';

// Reversão do checklist ao excluir o anexo que sustenta um "Tem"
// (achado 9 — integração entre abas; CONTRATO §3 regra 1):
// - item 'tem' vinculado ao anexo → volta para 'falta', limpando
//   anexoId, validade, origemTem, temEm e temArquivoId (a validade e a
//   auditoria do "tem" vieram daquele documento; sem ele, não há o que
//   sustentar o "tem");
// - item 'falta'/'n.a.' que porventura referencie o anexo → só limpa
//   o anexoId (a validade manual, se houver, é da RT e se mantém);
// - item de outro anexo → intocado.
// Mesma regra no SupabaseRepository, no DemoRepository e no estado
// local do App (handleDeleteAnexo). Função pura, sem acesso a banco —
// por isso vive aqui (repository.ts importa supabaseClient e não pode
// ser importado pelos testes node).
export function reverterChecklistItemAposExcluirAnexo(
  item: ChecklistItem,
  anexoId: string
): ChecklistItem {
  if (item.anexoId !== anexoId) return item;
  if (item.status === 'tem') {
    return {
      ...item,
      status: 'falta',
      anexoId: null,
      validade: null,
      origemTem: null,
      temEm: null,
      temArquivoId: null,
    };
  }
  return { ...item, anexoId: null };
}
