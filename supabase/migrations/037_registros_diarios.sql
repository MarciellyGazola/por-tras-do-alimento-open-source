-- ============================================================================
-- 037 — Registros diários estruturados F01/F04/F05 (§76 frente A, 11/12/2026)
-- ----------------------------------------------------------------------------
-- NÃO aplicar sem o coordenador conferir no painel do Supabase (só ele
-- aplica; aplicar depois da 036).
--
-- CONTEÚDO: sem tabela nova. Estende a coleção tipada
-- `operacao_registros` da §75 com os tipos dos registros diários do
-- índice mestre F01–F22: equipamento (limite configurável + fonte),
-- registro-temperatura (F01), registro-recebimento (F04),
-- registro-higienizacao (F05), registro-estoque (F18),
-- registro-expedicao (F19), registro-maos (F20),
-- registro-potabilidade (F21) e proposta-nc (decisão da RT sobre NC
-- proposta derivada de lançamento fora do limite/recusa — §63:
-- nenhuma NC nasce automática). Campos específicos em `dados`
-- (JSONB), validados pela lógica pura (registrosLogic.ts); o
-- lançamento F01 guarda snapshot de limite/fonte/avaliação.
-- Índices de expressão sobre dados->>'data' e
-- dados->>'equipamentoId' para o volume diário.
--
-- REGRAS: idempotente (DROP CONSTRAINT IF EXISTS + ADD CONSTRAINT;
-- CREATE INDEX IF NOT EXISTS), sem DELETE, RLS da 036 inalterada
-- (SELECT/INSERT/UPDATE authenticated; sem policy de DELETE —
-- desativar é ativo=false). Nenhum dado pessoal ou de cliente real
-- neste arquivo (LGPD: sem CPF, ASO nunca).
-- ============================================================================

begin;

-- --- 1. CHECK de tipos ampliado (§75 + §76) ---------------------------------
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
      'treinamento-ministrado'
    ));

-- --- 2. Índices do volume diário --------------------------------------------
create index if not exists operacao_registros_tipo_data_idx
  on public.operacao_registros (tipo, (dados->>'data'));
create index if not exists operacao_registros_equipamento_idx
  on public.operacao_registros ((dados->>'equipamentoId'))
  where tipo = 'registro-temperatura';

commit;
