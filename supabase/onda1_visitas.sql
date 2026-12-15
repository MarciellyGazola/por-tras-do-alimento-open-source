-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração incremental da Onda 1: tabela public.visitas
-- Arquivo: supabase/onda1_visitas.sql
--
-- Seguro para executar diretamente no SQL Editor do Supabase sem alterar
-- as tabelas existentes (estab, anexos, checklist) nem o bucket de Storage.
--
-- Mapeamento explícito (SQL snake_case <-> src/services/mappers.ts camelCase):
--   estab_id      <-> estabId
--   criado_em     <-> criadoEm
--   atualizado_em <-> atualizadoEm
--   (data, tipo, status, itens, nc, ncs, temps, setores, obs, pct idênticos)
-- ============================================================================

create extension if not exists pgcrypto;

-- Garante a função auxiliar de atualização de timestamp sem interferir em tabelas existentes
create or replace function public.set_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Tabela: public.visitas
-- ----------------------------------------------------------------------------
create table if not exists public.visitas (
  id text primary key default gen_random_uuid()::text,
  estab_id text not null references public.estab(id) on delete restrict,
  data date not null,
  tipo text not null default 'Rotina',
  status text not null default 'Rascunho' check (status in ('Rascunho', 'Concluída')),
  itens jsonb not null default '[]'::jsonb,
  nc integer not null default 0 check (nc >= 0),
  ncs jsonb not null default '[]'::jsonb,
  temps jsonb not null default '[]'::jsonb,
  setores jsonb not null default '[]'::jsonb,
  obs text,
  pct numeric(5,2) not null default 0 check (pct >= 0 and pct <= 100),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Índices para listagem por cliente e agenda/calendário
create index if not exists visitas_estab_data_idx
  on public.visitas (estab_id, data desc);

create index if not exists visitas_data_idx
  on public.visitas (data desc);

drop trigger if exists trg_visitas_atualizado_em on public.visitas;
create trigger trg_visitas_atualizado_em
  before update on public.visitas
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- Segurança (RLS) — Acesso restrito à RT autenticada (role authenticated)
-- ----------------------------------------------------------------------------
alter table public.visitas enable row level security;

drop policy if exists "visitas_select_authenticated" on public.visitas;
create policy "visitas_select_authenticated"
  on public.visitas for select
  to authenticated
  using (true);

drop policy if exists "visitas_insert_authenticated" on public.visitas;
create policy "visitas_insert_authenticated"
  on public.visitas for insert
  to authenticated
  with check (true);

drop policy if exists "visitas_update_authenticated" on public.visitas;
create policy "visitas_update_authenticated"
  on public.visitas for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "visitas_delete_authenticated" on public.visitas;
create policy "visitas_delete_authenticated"
  on public.visitas for delete
  to authenticated
  using (true);
