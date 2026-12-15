-- ============================================================================
-- 047 — §87 fila pós: novos tipos em operacao_registros
-- ----------------------------------------------------------------------------
-- NÃO aplicar sem checkpoint do coordenador (snapshot → aplicar →
-- verificar). Sem tabela nova: estende o CHECK de tipos da coleção
-- tipada (036/037) com auto-infracao (prazo do órgão), antimicrobiano-
-- lote (carência calculada, sem dose) e grsc-dossie (evidência GRSC).
-- Campos específicos em `dados` (JSONB), validados pela lógica pura
-- (filaPos87Logic.ts / operacaoLogic.ts). Idempotente, sem DELETE,
-- RLS inalterada. Nenhum dado pessoal ou de cliente real neste arquivo.
-- ============================================================================

begin;

alter table public.operacao_registros
  drop constraint if exists operacao_registros_tipo_check;
alter table public.operacao_registros
  add constraint operacao_registros_tipo_check
  check (tipo in (
      'manipulador',
      'instrumento',
      'isca-pragas',
      'fornecedor',
      'lote',
      'mock-recall',
      'contrato-recorrente',
      'equipamento',
      'registro-temperatura',
      'registro-recebimento',
      'registro-higienizacao',
      'registro-estoque',
      'registro-expedicao',
      'registro-maos',
      'registro-potabilidade',
      'proposta-nc',
      'treinamento-ministrado',
      'auto-infracao',
      'antimicrobiano-lote',
      'grsc-dossie'
    ));

create index if not exists operacao_registros_fila87_idx
  on public.operacao_registros (tipo, vencimento)
  where tipo in ('auto-infracao', 'antimicrobiano-lote', 'grsc-dossie');

commit;
