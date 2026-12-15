-- ============================================================================
-- 039 — Dossiê do cliente (§76 frente C, 11/12/2026)
-- ----------------------------------------------------------------------------
-- NÃO aplicar sem o agente pai conferir no painel do Supabase (só ele
-- aplica; aplicar depois da 037 — CHECK de tipos é a união das
-- frentes A+C da §76; 038 é da frente B).
--
-- CONTEÚDO:
--   1. Cadastro estruturado (A7): alvará sanitário (número/validade),
--      registro de inspeção (SIM/SIE/SIF/SISBI + número), CNAE
--      principal e responsável legal como COLUNAS novas em `estab`
--      (padrão do schema: campo consultável/alerta = coluna tipada;
--      `estab` não tem JSONB de extensão). A validade do alvará
--      alimenta o alerta derivado na Início/dossiê (30 dias, sem
--      botão dispensar). Antes desta migração, o app salva o cliente
--      sem essas colunas (fallback no repository) — nada trava.
--   2. Treinamento ministrado pela RT (A12): novo tipo
--      'treinamento-ministrado' em `operacao_registros` (036),
--      reusando RLS (select/insert/update authenticated, sem
--      DELETE), paginação e backup. Participantes só nome/função em
--      `dados` (JSONB) — CPF nunca (LGPD). Lista de presença e
--      certificado são gerados no app (sem preço, sem CPF).
--
-- REGRAS: idempotente (ADD COLUMN IF NOT EXISTS / DROP CONSTRAINT IF
-- EXISTS + ADD), sem DELETE, nenhum dado pessoal ou de cliente real.
-- ============================================================================

begin;

-- --- 1. Cadastro estruturado em `estab` (A7) --------------------------------
alter table public.estab
  add column if not exists alvara_numero text,
  add column if not exists alvara_validade date,
  add column if not exists inspecao_tipo text,
  add column if not exists inspecao_numero text,
  add column if not exists cnae_principal text,
  add column if not exists responsavel_legal text;

create index if not exists estab_alvara_validade_idx
  on public.estab (alvara_validade);

-- --- 2. Treinamento ministrado em `operacao_registros` (A12) ----------------
alter table public.operacao_registros
  drop constraint if exists operacao_registros_tipo_check;

alter table public.operacao_registros
  add constraint operacao_registros_tipo_check
  check (tipo in (
    'manipulador', 'instrumento', 'isca-pragas', 'fornecedor',
    'lote', 'mock-recall', 'contrato-recorrente',
    -- §76 frente A (037): registros diários — lista é a UNIÃO das
    -- frentes A+C; aplicar a 039 depois da 037 nunca remove tipo.
    'equipamento', 'registro-temperatura', 'registro-recebimento',
    'registro-higienizacao', 'registro-estoque', 'registro-expedicao',
    'registro-maos', 'registro-potabilidade', 'proposta-nc',
    'treinamento-ministrado'
  ));

commit;
