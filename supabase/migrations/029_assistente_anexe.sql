-- ============================================================================
-- 029 — Assistente v1 determinístico + "Anexe" universal (§63)
-- (onda §63, passo 2 do §61; SEM camada de IA nesta onda)
-- ----------------------------------------------------------------------------
-- NÃO aplicar sem o agente pai conferir no painel do Supabase (só ele aplica).
--
-- CONTEÚDO:
--   1. Tabela nova `assistente_recebidos`: arquivos que entram pelo
--      "Anexe" universal. Status 'recebido' é gravado ANTES de qualquer
--      leitura/classificação (nada se perde se falhar depois);
--      'a_revisar' aguarda a RT (autonomia v1: NADA grava
--      automaticamente, nem checklist — o pipeline propõe um plano e a
--      RT confirma em 1 toque); 'arquivado' virou Anexo de um cliente;
--      'descartado' foi descartado pela RT (o arquivo é removido na
--      limpeza, o registro e o log sombra permanecem).
--   2. Tabela nova `assistente_acoes`: log do modo sombra (§61),
--      APPEND-ONLY, só metadados derivados (tipo do documento, campos
--      checados, score e decisão) — NUNCA trecho lido, CNPJ ou payload.
--      Sobrevive a descarte/expurgo do arquivo (FK ON DELETE SET NULL).
--
-- ARQUIVOS: nenhum bucket novo. Os recebidos vivem no bucket privado
-- `anexos` já existente, sob o prefixo `recebidos/` enquanto não
-- arquivados; `asset_id` guarda o caminho no bucket. Nunca URL
-- pública — só signed URL, como nos demais anexos.
--
-- ASO: `eh_aso` marca dado sensível de saúde — sempre 'a_revisar',
-- nunca classificação automática, expurgo explícito disponível.
--
-- REGRAS:
--   1. Idempotente: CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT
--      EXISTS / DROP POLICY IF EXISTS antes de CREATE POLICY —
--      reaplicar não muda nada.
--   2. RLS habilitada nas duas. `assistente_recebidos`: SELECT/INSERT/
--      UPDATE/DELETE para authenticated. `assistente_acoes`: SÓ
--      SELECT/INSERT para authenticated (append-only — sem policy de
--      UPDATE/DELETE, o log não se reescreve pela aplicação).
--   3. FKs com ON DELETE SET NULL: apagar cliente/anexo/recebido não
--      apaga o histórico do assistente.
-- ============================================================================

-- --- 1. Tabela `assistente_recebidos` ---------------------------------------
-- classificacao_sugerida/confianca/motivo/validade_sugerida/pasta_sugerida:
-- sugestão determinística, só metadados — NUNCA trecho lido nem CNPJ.
-- estab_id null = ainda não se sabe de quem é (a RT escolhe ao confirmar).
-- anexo_id null até arquivar.

create table if not exists public.assistente_recebidos (
  id text primary key,
  estab_id text
    references public.estab(id) on delete set null,
  nome text not null,
  tipo text,
  tamanho bigint not null default 0,
  asset_id text not null default '',
  status text not null default 'recebido'
    constraint assistente_recebidos_status_check
    check (status in ('recebido', 'a_revisar', 'arquivado', 'descartado')),
  classificacao_sugerida text,
  confianca numeric,
  motivo text,
  validade_sugerida date,
  pasta_sugerida text,
  eh_aso boolean not null default false,
  anexo_id text
    references public.anexos(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists assistente_recebidos_status_idx
  on public.assistente_recebidos (status);

create index if not exists assistente_recebidos_estab_id_idx
  on public.assistente_recebidos (estab_id);

create index if not exists assistente_recebidos_criado_em_idx
  on public.assistente_recebidos (criado_em);

drop trigger if exists trg_assistente_recebidos_atualizado_em
  on public.assistente_recebidos;
create trigger trg_assistente_recebidos_atualizado_em
  before update on public.assistente_recebidos
  for each row execute function public.set_atualizado_em();

-- --- 2. Tabela `assistente_acoes` (log sombra, append-only) -----------------
-- campos_checados: só NOMES dos campos (ex.: 'cnpj', 'legibilidade',
-- 'validade', 'final') — nunca os valores. decisao: ex.: 'a_revisar',
-- 'confirmado_rt', 'descartado_rt', 'expurgado_rt', 'proposto'.

create table if not exists public.assistente_acoes (
  id text primary key,
  recebido_id text
    references public.assistente_recebidos(id) on delete set null,
  estab_id text
    references public.estab(id) on delete set null,
  tipo_acao text not null
    constraint assistente_acoes_tipo_acao_check
    check (tipo_acao in (
      'anexo_recebido',
      'plano_proposto',
      'plano_confirmado',
      'plano_descartado',
      'expurgo',
      'limpeza_descartados',
      'classificacao_proposta'
    )),
  tipo_documento text,
  campos_checados text[] not null default '{}',
  score numeric,
  decisao text not null,
  criado_em timestamptz not null default now()
);

create index if not exists assistente_acoes_recebido_id_idx
  on public.assistente_acoes (recebido_id);

create index if not exists assistente_acoes_estab_id_idx
  on public.assistente_acoes (estab_id);

create index if not exists assistente_acoes_criado_em_idx
  on public.assistente_acoes (criado_em);

-- --- 3. RLS ------------------------------------------------------------------
-- Recebidos: leitura e escrita completas para authenticated (a fila é
-- operada pela RT). Ações: só SELECT/INSERT (append-only).

alter table public.assistente_recebidos enable row level security;
alter table public.assistente_acoes enable row level security;

drop policy if exists "assistente_recebidos_select_authenticated"
  on public.assistente_recebidos;
create policy "assistente_recebidos_select_authenticated"
  on public.assistente_recebidos for select
  to authenticated using (true);

drop policy if exists "assistente_recebidos_insert_authenticated"
  on public.assistente_recebidos;
create policy "assistente_recebidos_insert_authenticated"
  on public.assistente_recebidos for insert
  to authenticated with check (true);

drop policy if exists "assistente_recebidos_update_authenticated"
  on public.assistente_recebidos;
create policy "assistente_recebidos_update_authenticated"
  on public.assistente_recebidos for update
  to authenticated using (true) with check (true);

drop policy if exists "assistente_recebidos_delete_authenticated"
  on public.assistente_recebidos;
create policy "assistente_recebidos_delete_authenticated"
  on public.assistente_recebidos for delete
  to authenticated using (true);

drop policy if exists "assistente_acoes_select_authenticated"
  on public.assistente_acoes;
create policy "assistente_acoes_select_authenticated"
  on public.assistente_acoes for select
  to authenticated using (true);

drop policy if exists "assistente_acoes_insert_authenticated"
  on public.assistente_acoes;
create policy "assistente_acoes_insert_authenticated"
  on public.assistente_acoes for insert
  to authenticated with check (true);

-- Sem policy de UPDATE/DELETE em assistente_acoes de propósito:
-- o log sombra é append-only e não se reescreve pela aplicação.
