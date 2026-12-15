-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 2: módulo de resposta a exigências
-- Arquivo: supabase/migrations/002_onda2_exigencias_respostas.sql
-- Referência: docs/CONTRATO.md (v1.3) + parecer 09/12/2026 (seção 4.4)
--
-- COMO APLICAR (não aplicado — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS de supabase/schema.sql (depende de public.estab e da
--   função public.set_atualizado_em()).
--
-- REGRAS DESTE MÓDULO (não negociáveis):
--   1. Nenhuma resposta sai sem aprovação humana (status 'rascunho' →
--      'aprovado' → 'enviado', sempre com aprovado_por preenchido).
--   2. Dados identificáveis de cliente NUNCA vão para a IA: o Apps Script
--      anonimiza antes de chamar o Gemini (ver sim-module/apps-script).
--   3. Sem política de DELETE em public.exigencias nem em public.respostas:
--      o histórico de exigências e respostas é registro permanente.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela: exigencias (RNC, ofício, auto de infração, etc.)
--    origem: SIM / SUSAF / Vigilância Sanitária / MAPA / outro
--    status: recebida → em_analise → rascunho_pronto → respondida → encerrada
-- ----------------------------------------------------------------------------
create table if not exists public.exigencias (
  id text primary key default gen_random_uuid()::text,
  estab_id text not null references public.estab(id) on delete restrict,
  origem text not null default 'SIM'
    constraint exigencias_origem_check
    check (origem in ('SIM', 'SUSAF', 'Vigilância Sanitária', 'MAPA', 'Outro')),
  numero text,
  titulo text,
  arquivo_nome text,
  arquivo_asset_id text unique,
  arquivo_url text,
  texto_extraido text,
  classificacao text,
  prazo date,
  data_recebimento date,
  status text not null default 'recebida'
    constraint exigencias_status_check
    check (status in ('recebida', 'em_analise', 'rascunho_pronto', 'respondida', 'encerrada')),
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists exigencias_estab_idx
  on public.exigencias (estab_id, status);

create index if not exists exigencias_prazo_idx
  on public.exigencias (prazo)
  where prazo is not null;

drop trigger if exists trg_exigencias_atualizado_em on public.exigencias;
create trigger trg_exigencias_atualizado_em
  before update on public.exigencias
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 2. Tabela: respostas (minutas geradas pela IA + revisão humana)
--    status: rascunho → aprovado → enviado
--    Uma exigência pode ter várias minutas (histórico de versões); a enviada
--    é a que tem status = 'enviado' e enviado_em preenchido.
-- ----------------------------------------------------------------------------
create table if not exists public.respostas (
  id text primary key default gen_random_uuid()::text,
  exigencia_id text not null references public.exigencias(id) on delete restrict,
  minuta text not null,
  normas_citadas text,
  plano_acao text,
  status text not null default 'rascunho'
    constraint respostas_status_check
    check (status in ('rascunho', 'aprovado', 'enviado')),
  gerada_por text not null default 'gemini',
  aprovado_por text,
  aprovado_em timestamptz,
  enviado_em timestamptz,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists respostas_exigencia_idx
  on public.respostas (exigencia_id, criado_em);

drop trigger if exists trg_respostas_atualizado_em on public.respostas;
create trigger trg_respostas_atualizado_em
  before update on public.respostas
  for each row execute function public.set_atualizado_em();

-- Regra da Onda 2 (ver cabeçalho deste arquivo): nenhuma resposta sai sem
-- aprovação humana — status 'aprovado' ou 'enviado' exige aprovado_por
-- preenchido, e 'enviado' exige enviado_em. Bloco idempotente: só cria a
-- constraint se ela ainda não existir (reaplicação segura).
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'respostas_aprovacao_check'
      and conrelid = 'public.respostas'::regclass
  ) then
    alter table public.respostas add constraint respostas_aprovacao_check
      check (
        (status not in ('aprovado', 'enviado')
          or (aprovado_por is not null and aprovado_por <> ''))
        and (status <> 'enviado' or enviado_em is not null)
      );
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 3. RLS — acesso restrito à RT autenticada (mesmo padrão do schema base)
--    Sem DELETE em exigencias nem em respostas (registro permanente).
-- ----------------------------------------------------------------------------
alter table public.exigencias enable row level security;
alter table public.respostas enable row level security;

-- exigencias
drop policy if exists "exigencias_select_authenticated" on public.exigencias;
create policy "exigencias_select_authenticated"
  on public.exigencias for select to authenticated using (true);

drop policy if exists "exigencias_insert_authenticated" on public.exigencias;
create policy "exigencias_insert_authenticated"
  on public.exigencias for insert to authenticated with check (true);

drop policy if exists "exigencias_update_authenticated" on public.exigencias;
create policy "exigencias_update_authenticated"
  on public.exigencias for update to authenticated using (true) with check (true);

-- respostas
drop policy if exists "respostas_select_authenticated" on public.respostas;
create policy "respostas_select_authenticated"
  on public.respostas for select to authenticated using (true);

drop policy if exists "respostas_insert_authenticated" on public.respostas;
create policy "respostas_insert_authenticated"
  on public.respostas for insert to authenticated with check (true);

drop policy if exists "respostas_update_authenticated" on public.respostas;
create policy "respostas_update_authenticated"
  on public.respostas for update to authenticated using (true) with check (true);

-- ----------------------------------------------------------------------------
-- 4. Storage Bucket: exigencias (privado, até 50 MB por arquivo)
--    Fotos/PDFs das exigências do SIM. Separado do bucket 'anexos'.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'exigencias',
  'exigencias',
  false,
  52428800,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "storage_exigencias_select_authenticated" on storage.objects;
create policy "storage_exigencias_select_authenticated"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'exigencias');

drop policy if exists "storage_exigencias_insert_authenticated" on storage.objects;
create policy "storage_exigencias_insert_authenticated"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'exigencias');

drop policy if exists "storage_exigencias_update_authenticated" on storage.objects;
create policy "storage_exigencias_update_authenticated"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'exigencias')
  with check (bucket_id = 'exigencias');

drop policy if exists "storage_exigencias_delete_authenticated" on storage.objects;
create policy "storage_exigencias_delete_authenticated"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'exigencias');
