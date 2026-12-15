-- ============================================================================
-- 048 — §89 APPCC + amostragem: novos tipos em operacao_registros
-- ----------------------------------------------------------------------------
-- NÃO aplicar sem checkpoint do coordenador (snapshot → aplicar →
-- verificar). Sem tabela nova: estende o CHECK de tipos da coleção
-- tipada (036/037/047) com estudo-appcc (equipe, produto/uso,
-- fluxograma §72, perigos por etapa PCC/PPRO, limites com fonte,
-- monitoramento, ação corretiva, verificação, registros) e
-- plano-amostragem (categoria IN ANVISA 161/2022, n/c/m/M no app).
-- Campos em `dados` (JSONB), validados por appccLogic.ts.
-- Idempotente, sem DELETE, RLS inalterada. Nenhum dado pessoal.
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
      'grsc-dossie',
      'estudo-appcc',
      'plano-amostragem'
    ));

create index if not exists operacao_registros_appcc89_idx
  on public.operacao_registros (tipo, vencimento)
  where tipo in ('estudo-appcc', 'plano-amostragem');

commit;
