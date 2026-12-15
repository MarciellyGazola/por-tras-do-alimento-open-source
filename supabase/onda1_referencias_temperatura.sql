-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração incremental da Onda 1:
-- tabela public.referencias_temperatura
-- Arquivo: supabase/onda1_referencias_temperatura.sql
--
-- Seguro para executar diretamente no SQL Editor do Supabase sem alterar
-- nenhuma tabela existente (estab, anexos, checklist, visitas) e sem DROP TABLE.
-- Reutiliza a função public.set_atualizado_em() já existente no banco.
--
-- Mapeamento explícito (SQL snake_case <-> src/services/mappers.ts camelCase):
--   id            <-> id
--   local         <-> local
--   operador      <-> operador
--   limite_ref    <-> limiteRef
--   norma_origem  <-> normaOrigem
--   confirmada    <-> confirmada
--   criado_em     <-> criadoEm
--   atualizado_em <-> atualizadoEm
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tabela: public.referencias_temperatura
-- ----------------------------------------------------------------------------
create table if not exists public.referencias_temperatura (
  id text primary key default gen_random_uuid()::text,
  local text not null,
  operador text not null default '<=' check (operador in ('<=', '>=')),
  limite_ref numeric null,
  norma_origem text null,
  confirmada boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Índices para listagem ordenada por local e filtragem por confirmação
create index if not exists referencias_temperatura_local_idx
  on public.referencias_temperatura (local);

create index if not exists referencias_temperatura_confirmada_idx
  on public.referencias_temperatura (confirmada);

-- Trigger usando a função public.set_atualizado_em() já existente
drop trigger if exists trg_referencias_temperatura_atualizado_em on public.referencias_temperatura;
create trigger trg_referencias_temperatura_atualizado_em
  before update on public.referencias_temperatura
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- Segurança (RLS) — Acesso restrito à RT autenticada (role authenticated)
-- ----------------------------------------------------------------------------
alter table public.referencias_temperatura enable row level security;

drop policy if exists "referencias_temperatura_select_authenticated" on public.referencias_temperatura;
create policy "referencias_temperatura_select_authenticated"
  on public.referencias_temperatura for select
  to authenticated
  using (true);

drop policy if exists "referencias_temperatura_insert_authenticated" on public.referencias_temperatura;
create policy "referencias_temperatura_insert_authenticated"
  on public.referencias_temperatura for insert
  to authenticated
  with check (true);

drop policy if exists "referencias_temperatura_update_authenticated" on public.referencias_temperatura;
create policy "referencias_temperatura_update_authenticated"
  on public.referencias_temperatura for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "referencias_temperatura_delete_authenticated" on public.referencias_temperatura;
create policy "referencias_temperatura_delete_authenticated"
  on public.referencias_temperatura for delete
  to authenticated
  using (true);
