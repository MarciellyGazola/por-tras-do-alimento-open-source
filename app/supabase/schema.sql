-- ============================================================================
-- POR TRÁS DO ALIMENTO — Schema Supabase (Teste de 1 semana + base Onda 1)
-- Arquivo de destino no repositório: supabase/schema.sql
-- Referência: docs/CONTRATO.md (v1.3 — 26/11/2026)
--
-- Mapeamento de convenção (SQL snake_case <-> Contrato / v17 camelCase):
--   criado_em     <-> criadoEm
--   atualizado_em <-> atualizadoEm
--   arquivado_em  <-> arquivadoEm
--   estab_id      <-> estabId
--   visita_id     <-> visitaId
--   asset_id      <-> assetId
--   enviado_em    <-> enviadoEm
--   anexo_id      <-> anexoId
--   (situacao é idêntica nos dois lados: 'Em diagnóstico', 'Ativo', 'Pausado', 'Encerrado')
-- ============================================================================

-- NOTA: nenhuma extensão é necessária — gen_random_uuid() é nativo do
-- PostgreSQL 13+ (o pgcrypto, antes listado aqui, não é usado em nada).

-- ----------------------------------------------------------------------------
-- Funções auxiliares de auditoria e integridade
-- ----------------------------------------------------------------------------
create or replace function public.set_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create or replace function public.sync_estab_arquivamento()
returns trigger
language plpgsql
as $$
begin
  -- Controla apenas arquivado e arquivado_em; nunca altera situacao (estágio do trabalho)
  if tg_op = 'INSERT' then
    new.arquivado_em := case
      when new.arquivado then coalesce(new.arquivado_em, now())
      else null
    end;
  elsif tg_op = 'UPDATE' then
    if new.arquivado is distinct from old.arquivado then
      -- Ao arquivar, preserva uma data explícita (ex.: importação histórica);
      -- sem data explícita, grava agora. Ao reativar, limpa.
      new.arquivado_em := case when new.arquivado then coalesce(new.arquivado_em, now()) else null end;
    elsif new.arquivado and new.arquivado_em is null then
      new.arquivado_em := now();
    end if;
  end if;

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Tabela: estab (Clientes / Estabelecimentos)
-- Regras de negócio:
--   - Cliente NUNCA é excluído fisicamente (apenas arquivado).
--   - situacao guarda o estágio do trabalho da v17 (independente de arquivado).
-- ----------------------------------------------------------------------------
create table if not exists public.estab (
  id text primary key default gen_random_uuid()::text,
  nome text not null,
  razao text,
  cnpj text,
  segmento text,
  cidade text,
  endereco text,
  responsavel text,
  contato text,
  situacao text not null default 'Em diagnóstico'
    constraint estab_situacao_check
    check (situacao in ('Em diagnóstico', 'Ativo', 'Pausado', 'Encerrado')),
  arquivado boolean not null default false,
  arquivado_em timestamptz,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Bloqueio de duplicidade de CNPJ (ignora pontuação e valores vazios/nulos)
create unique index if not exists estab_cnpj_digits_unique
  on public.estab (regexp_replace(cnpj, '\D', '', 'g'))
  where cnpj is not null and regexp_replace(cnpj, '\D', '', 'g') <> '';

create index if not exists estab_arquivado_idx
  on public.estab (arquivado, nome);

drop trigger if exists trg_estab_sync_arquivamento on public.estab;
create trigger trg_estab_sync_arquivamento
  before insert or update on public.estab
  for each row execute function public.sync_estab_arquivamento();

drop trigger if exists trg_estab_atualizado_em on public.estab;
create trigger trg_estab_atualizado_em
  before update on public.estab
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 2. Tabela: anexos (Documentos e imagens nas 9 pastas padrão)
-- Regra de negócio: limite 50 MB (52.428.800 bytes), asset_id preservado na migração v17.
-- ----------------------------------------------------------------------------
create table if not exists public.anexos (
  id text primary key default gen_random_uuid()::text,
  estab_id text not null references public.estab(id) on delete restrict,
  visita_id text,
  pasta text not null,
  nome text not null,
  tipo text,
  tamanho bigint not null default 0 check (tamanho >= 0 and tamanho <= 52428800),
  asset_id text not null unique,
  url text,
  validade date,
  obs text,
  enviado_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists anexos_estab_pasta_idx
  on public.anexos (estab_id, pasta);

create index if not exists anexos_validade_idx
  on public.anexos (validade)
  where validade is not null;

drop trigger if exists trg_anexos_atualizado_em on public.anexos;
create trigger trg_anexos_atualizado_em
  before update on public.anexos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 3. Tabela: checklist (18 itens padrão CAT_DOCS — base pronta para Onda 1)
-- Regra de negócio: chave lógica estabId__key; status 'tem' só por ação humana.
-- ----------------------------------------------------------------------------
create table if not exists public.checklist (
  id text primary key,
  estab_id text not null references public.estab(id) on delete restrict,
  key text not null,
  status text not null default 'falta' check (status in ('tem', 'falta', 'n.a.')),
  anexo_id text references public.anexos(id) on delete set null,
  validade date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint checklist_estab_key_unique unique (estab_id, key)
);

create index if not exists checklist_estab_idx
  on public.checklist (estab_id);

create index if not exists checklist_validade_idx
  on public.checklist (validade)
  where validade is not null;

drop trigger if exists trg_checklist_atualizado_em on public.checklist;
create trigger trg_checklist_atualizado_em
  before update on public.checklist
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 3B. Tabela: visitas (Visitas técnicas — Onda 1)
-- Campos conforme CONTRATO.md v1.3 seção 7:
--   estab_id, data, tipo, status, itens, nc, ncs, temps, setores, obs, pct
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

create index if not exists visitas_estab_data_idx
  on public.visitas (estab_id, data desc);

create index if not exists visitas_data_idx
  on public.visitas (data desc);

drop trigger if exists trg_visitas_atualizado_em on public.visitas;
create trigger trg_visitas_atualizado_em
  before update on public.visitas
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 4. Segurança (RLS) — Acesso restrito à RT autenticada (Teste 1 semana / Onda 1)
-- IMPORTANTE (Supabase Dashboard):
--   Desativar cadastro público (Authentication -> Providers -> Email ->
--   desmarcar "Allow new users to sign up") para que apenas a conta da RT exista.
-- Nota: sem política de DELETE em public.estab para impedir exclusão física.
-- ----------------------------------------------------------------------------
alter table public.estab enable row level security;
alter table public.anexos enable row level security;
alter table public.checklist enable row level security;
alter table public.visitas enable row level security;

-- Políticas para estab (SELECT, INSERT, UPDATE — sem DELETE)
drop policy if exists "estab_select_authenticated" on public.estab;
create policy "estab_select_authenticated"
  on public.estab for select
  to authenticated
  using (true);

drop policy if exists "estab_insert_authenticated" on public.estab;
create policy "estab_insert_authenticated"
  on public.estab for insert
  to authenticated
  with check (true);

drop policy if exists "estab_update_authenticated" on public.estab;
create policy "estab_update_authenticated"
  on public.estab for update
  to authenticated
  using (true)
  with check (true);

-- Políticas para anexos (SELECT, INSERT, UPDATE, DELETE com confirmação no app)
drop policy if exists "anexos_select_authenticated" on public.anexos;
create policy "anexos_select_authenticated"
  on public.anexos for select
  to authenticated
  using (true);

drop policy if exists "anexos_insert_authenticated" on public.anexos;
create policy "anexos_insert_authenticated"
  on public.anexos for insert
  to authenticated
  with check (true);

drop policy if exists "anexos_update_authenticated" on public.anexos;
create policy "anexos_update_authenticated"
  on public.anexos for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "anexos_delete_authenticated" on public.anexos;
create policy "anexos_delete_authenticated"
  on public.anexos for delete
  to authenticated
  using (true);

-- Políticas para checklist (SELECT, INSERT, UPDATE, DELETE)
drop policy if exists "checklist_select_authenticated" on public.checklist;
create policy "checklist_select_authenticated"
  on public.checklist for select
  to authenticated
  using (true);

drop policy if exists "checklist_insert_authenticated" on public.checklist;
create policy "checklist_insert_authenticated"
  on public.checklist for insert
  to authenticated
  with check (true);

drop policy if exists "checklist_update_authenticated" on public.checklist;
create policy "checklist_update_authenticated"
  on public.checklist for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "checklist_delete_authenticated" on public.checklist;
create policy "checklist_delete_authenticated"
  on public.checklist for delete
  to authenticated
  using (true);

-- Políticas para visitas (SELECT, INSERT, UPDATE, DELETE com confirmação no app)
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

-- ----------------------------------------------------------------------------
-- 5. Storage Bucket: anexos (privado, até 50 MB por arquivo)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'anexos',
  'anexos',
  false,
  52428800,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "storage_anexos_select_authenticated" on storage.objects;
create policy "storage_anexos_select_authenticated"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'anexos');

drop policy if exists "storage_anexos_insert_authenticated" on storage.objects;
create policy "storage_anexos_insert_authenticated"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'anexos');

drop policy if exists "storage_anexos_update_authenticated" on storage.objects;
create policy "storage_anexos_update_authenticated"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'anexos')
  with check (bucket_id = 'anexos');

drop policy if exists "storage_anexos_delete_authenticated" on storage.objects;
create policy "storage_anexos_delete_authenticated"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'anexos');