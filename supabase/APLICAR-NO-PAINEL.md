# Aplicar o banco no Supabase — briefing de execução no painel

**Projeto:** "Por Trás do Alimento" — sistema de gestão de consultoria/RT de alimentos
**Projeto Supabase:** `MarciellyGazola's Project` — ID `luaoktnigqvqhqmtjmtx`
**Painel:** https://supabase.com/dashboard/project/luaoktnigqvqhqmtjmtx
**Data do briefing:** 09/12/2026 (revisão ~21:15 — blocos renumerados: 1 arquivo = 1 bloco)
**Responsável pelo SQL:** trabalhador SQL (revisão + blocos abaixo) — execução no navegador é do agente pai.

> **Regra dura:** NUNCA copiar valores de chaves de arquivos do Drive (há uma
> `service_role` em texto claro num arquivo de 26/11 — não abrir, não copiar,
> não usar). URL do projeto e chave `anon`/`publishable` são copiadas **do
> painel** (Settings → API). NUNCA anotar senhas neste briefing, no relatório
> final nem no chat — senhas só existem na cabeça da Marci / no gerenciador
> de senhas dela / nas Propriedades do Apps Script (digitado direto lá).

## 0. Pré-requisitos — antes de qualquer SQL

1. Abrir o painel do projeto (link acima) e confirmar o **status do projeto**.
   - O e-mail de 09/12/2026 avisou pausa por inatividade (>7 dias). A Marci
     fez login hoje e vai reativar.
   - Se o painel mostrar **Paused / Pausado**: clicar em **Resume / Restore
     project** e aguardar até o status voltar a **Active**. **Não rodar SQL
     nenhum enquanto estiver pausado.**
   - Se já estiver **Active**, seguir direto.
2. Copiar do painel e **guardar num lugar seguro (fora deste briefing)**:
   - **Project URL** — Settings (Project Settings) → API → `Project URL`
   - **Anon / publishable key** — Settings → API → `anon public`
   - Esses dois valores serão usados no deploy da prévia (seção 4), na
     importação do backup (seção 5) e nas Propriedades do Apps Script
     (fora deste briefing).
3. Confirmar que está no projeto certo: o nome no topo do painel deve ser
   `MarciellyGazola's Project` (ID `luaoktnigqvqhqmtjmtx`).

## 1. Ordem de aplicação (SQL Editor)

Para cada bloco: **SQL Editor → New query → colar o bloco inteiro → Run →
rodar a query de verificação logo abaixo → conferir o resultado esperado**.
Aplicar **nesta ordem**. Todos os blocos são idempotentes (reaplicação
segura: `if not exists` / `drop ... if exists` / `on conflict do update` /
bloco `do $$` com guarda) — se um bloco falhar no meio, corrigir a causa e
rodar o bloco de novo, sem medo de duplicar nada. Se um erro persistir,
**parar e reportar o erro exato** (seção 6) em vez de tentar contornar.

| # | Bloco | Fonte | O que cria |
|---|-------|-------|------------|
| 1 | BLOCO 1 — schema base | `supabase/schema.sql` | Funções + tabelas `estab`, `anexos`, `checklist` + índices + triggers + RLS + bucket privado `anexos` |
| 2 | BLOCO 2 — Onda 2 | `supabase/migrations/002_onda2_exigencias_respostas.sql` | Tabelas `exigencias`, `respostas` + constraint de aprovação + RLS + bucket privado `exigencias` |
| 3 | BLOCO 3 — Onda 1 | `supabase/migrations/003_onda1_modelos_precos.sql` | Tabelas `modelos`, `precos` + RLS (sem DELETE) |
| 4 | BLOCO 4 — Onda 1 | `supabase/migrations/004_onda1_monitor.sql` | Tabela `monitor` + RLS (sem DELETE) |

> **Dependências:** o BLOCO 2 depende do BLOCO 1 (tabela `estab` e função
> `set_atualizado_em()`). O BLOCO 3 depende do BLOCO 1 (só da função
> `set_atualizado_em()`). O BLOCO 4 depende só do BLOCO 1 (idem) — ele é
> o BLOCO 4 por numeração, não por dependência. A importação do backup
> (seção 5) depende dos BLOCOS 1–3. Não inverter a ordem 1 → 2 → 3 → 4.

---

## BLOCO 1 — schema base (`supabase/schema.sql`)

```sql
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
-- 4. Segurança (RLS) — Acesso restrito à RT autenticada (Teste 1 semana / Onda 1)
-- IMPORTANTE (Supabase Dashboard):
--   Desativar cadastro público (Authentication -> Providers -> Email ->
--   desmarcar "Allow new users to sign up") para que apenas a conta da RT exista.
-- Nota: sem política de DELETE em public.estab para impedir exclusão física.
-- ----------------------------------------------------------------------------
alter table public.estab enable row level security;
alter table public.anexos enable row level security;
alter table public.checklist enable row level security;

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

```

**Verificação do BLOCO 1** (rodar no SQL Editor após o Run):

```sql
select table_name from information_schema.tables
where table_schema = 'public'
  and table_name in ('estab', 'anexos', 'checklist')
order by table_name;

select proname from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and proname in ('set_atualizado_em', 'sync_estab_arquivamento');

select indexname from pg_indexes
where schemaname = 'public'
  and tablename in ('estab', 'anexos', 'checklist')
order by 1;

select tablename, rowsecurity from pg_tables
where schemaname = 'public'
  and tablename in ('estab', 'anexos', 'checklist');

select tablename, policyname, cmd from pg_policies
where schemaname = 'public'
  and tablename in ('estab', 'anexos', 'checklist')
order by tablename, cmd;

select count(*) as delete_em_estab from pg_policies
where schemaname = 'public' and tablename = 'estab' and cmd = 'DELETE';

select id, public, file_size_limit from storage.buckets where id = 'anexos';

select policyname, cmd from pg_policies
where schemaname = 'storage' and tablename = 'objects'
  and policyname like 'storage_anexos%';
```

**Resultado esperado:**
- 1ª query: **3 linhas** — `anexos`, `checklist`, `estab`.
- 2ª query: **2 linhas** — `set_atualizado_em`, `sync_estab_arquivamento`.
- 3ª query: os índices `estab_cnpj_digits_unique`, `estab_arquivado_idx`,
  `anexos_estab_pasta_idx`, `anexos_validade_idx`, `checklist_estab_idx`,
  `checklist_validade_idx` (além das PKs/unique).
- 4ª query: **3 linhas**, todas com `rowsecurity = true`.
- 5ª query: **11 policies** — `estab`: SELECT/INSERT/UPDATE (**sem
  DELETE**); `anexos` e `checklist`: SELECT/INSERT/UPDATE/DELETE.
- 6ª query: **`delete_em_estab = 0`** (cliente nunca é excluído fisicamente —
  regra do CONTRATO.md §3.3).
- 7ª query: **1 linha** — `id = anexos`, `public = false`,
  `file_size_limit = 52428800` (50 MB).
- 8ª query: **4 linhas** — SELECT/INSERT/UPDATE/DELETE em `storage.objects`
  para o bucket `anexos`.

---

## BLOCO 2 — Onda 2 (`supabase/migrations/002_onda2_exigencias_respostas.sql`)

```sql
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

```

**Verificação do BLOCO 2:**

```sql
select table_name from information_schema.tables
where table_schema = 'public'
  and table_name in ('exigencias', 'respostas')
order by table_name;

select tablename, rowsecurity from pg_tables
where schemaname = 'public'
  and tablename in ('exigencias', 'respostas');

select tablename, policyname, cmd from pg_policies
where schemaname = 'public'
  and tablename in ('exigencias', 'respostas')
order by tablename, cmd;

select count(*) as delete_em_exigencias_respostas from pg_policies
where schemaname = 'public'
  and tablename in ('exigencias', 'respostas') and cmd = 'DELETE';

select conname from pg_constraint
where conrelid = 'public.respostas'::regclass
  and conname = 'respostas_aprovacao_check';

select id, public, file_size_limit from storage.buckets where id = 'exigencias';

select policyname, cmd from pg_policies
where schemaname = 'storage' and tablename = 'objects'
  and policyname like 'storage_exigencias%';
```

**Resultado esperado:**
- 1ª query: **2 linhas** — `exigencias`, `respostas`.
- 2ª query: **2 linhas**, ambas com `rowsecurity = true`.
- 3ª query: **6 policies** — SELECT/INSERT/UPDATE em cada tabela
  (**sem DELETE** — exigências e respostas são registro permanente).
- 4ª query: **`delete_em_exigencias_respostas = 0`**.
- 5ª query: **1 linha** — `respostas_aprovacao_check` (aprovado/enviado
  exige `aprovado_por`; enviado exige `enviado_em`).
- 6ª query: **1 linha** — `id = exigencias`, `public = false`,
  `file_size_limit = 52428800` (50 MB).
- 7ª query: **4 linhas** — SELECT/INSERT/UPDATE/DELETE em `storage.objects`
  para o bucket `exigencias`.

---

## BLOCO 3 — Onda 1 (`supabase/migrations/003_onda1_modelos_precos.sql`)

Arquivo escrito pelo trabalhador de importação e **revisado pelo
responsável SQL com o mesmo rigor** (corretude, idempotência, RLS) —
nenhuma correção necessária (ver Anexo).

```sql
-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 1: tabelas modelos e precos
-- Arquivo: supabase/migrations/003_onda1_modelos_precos.sql
-- Referência: docs/CONTRATO.md (v1.3 — §7 modelo de dados)
--
-- COMO APLICAR (não aplicado — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS de supabase/schema.sql e de
--   supabase/migrations/002_onda2_exigencias_respostas.sql
--   (depende da função public.set_atualizado_em() criada no schema base).
--
-- ORIGEM DOS DADOS:
--   Os registros destas duas tabelas vêm do backup v17
--   (backup-por-tras-do-alimento-2026-12-09.json):
--   - modelos: 27 modelos de documento da v17 (ids são os slugs da v17,
--     ex.: '5w2h', 'pop01', 'manual'). A v17 só tem atualizadoEm; na
--     importação, criado_em recebe o mesmo valor de atualizado_em.
--   - precos: 6 registros da v17 — 5 serviços (tipo 'servico') + 1 registro
--     de premissas (id 'premissas', tipo 'premissas'). O registro de
--     premissas da v17 NÃO tem criadoEm/atualizadoEm; na importação ambos
--     recebem o instante da importação. O campo 'confirmadas' (CONTRATO §7)
--     não existe na v17 e entra como false até a Marci confirmar as
--     premissas (CONTRATO §3, item 5: bloquear valores de exemplo enquanto
--     as premissas não forem confirmadas).
--
-- REGRAS:
--   1. Uma única tabela 'precos' com discriminador 'tipo'
--      ('servico' | 'premissas'), preservando os ids originais da v17.
--   2. Só pode existir UM registro de premissas (índice único parcial).
--   3. Sem política de DELETE em 'modelos' nem em 'precos': modelos e
--      premissas de preço são registro de trabalho permanente, no mesmo
--      padrão de 'estab', 'exigencias' e 'respostas'. Se um dia for preciso
--      excluir, criar a política por decisão explícita.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela: modelos (modelos de documento — Manual, POPs, relatórios, etc.)
--    CONTRATO §7: titulo, categoria, corpo, pastaPadrao (+ id, criadoEm,
--    atualizadoEm, como todo registro).
--    A v17 NÃO tem 'criadoEm' nos modelos: só 'atualizadoEm'.
-- ----------------------------------------------------------------------------
create table if not exists public.modelos (
  id text primary key,
  titulo text not null,
  categoria text,
  corpo text,
  pasta_padrao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists modelos_categoria_idx
  on public.modelos (categoria);

drop trigger if exists trg_modelos_atualizado_em on public.modelos;
create trigger trg_modelos_atualizado_em
  before update on public.modelos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 2. Tabela: precos (serviços precificados + premissas de cálculo)
--    CONTRATO §7:
--      premissas: hora, horaDesl, km, horaDoc, margem, imposto, desconto,
--                 contato, confirmadas
--      servicos:  nome, pacote, th, tdesl, km, tdoc, entrega
--    Mapeamento (SQL snake_case <-> v17 camelCase):
--      hora_desl <-> horaDesl
--      hora_doc  <-> horaDoc
--      criado_em / atualizado_em <-> criadoEm / atualizadoEm
--    Campos de serviço ficam null no registro de premissas e vice-versa.
--    Valores monetários e de horas usam numeric (ex.: km = 1.2 na v17).
-- ----------------------------------------------------------------------------
create table if not exists public.precos (
  id text primary key,
  tipo text not null
    constraint precos_tipo_check
    check (tipo in ('servico', 'premissas')),
  -- -- campos de serviço (tipo = 'servico') --
  nome text,
  pacote text,
  th numeric check (th is null or th >= 0),
  tdesl numeric check (tdesl is null or tdesl >= 0),
  km numeric check (km is null or km >= 0),
  tdoc numeric check (tdoc is null or tdoc >= 0),
  entrega text,
  -- -- campos de premissas (tipo = 'premissas') --
  hora numeric check (hora is null or hora >= 0),
  hora_desl numeric check (hora_desl is null or hora_desl >= 0),
  hora_doc numeric check (hora_doc is null or hora_doc >= 0),
  margem numeric check (margem is null or margem >= 0),
  imposto numeric check (imposto is null or imposto >= 0),
  desconto numeric check (desconto is null or desconto >= 0),
  contato text,
  confirmadas boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  -- Serviço sempre tem nome; premissas nunca têm campos de serviço.
  constraint precos_servico_nome_check
    check (tipo <> 'servico' or nome is not null)
);

-- Só pode existir um registro de premissas (id 'premissas' na v17).
create unique index if not exists precos_premissas_unico
  on public.precos (tipo)
  where tipo = 'premissas';

create index if not exists precos_tipo_idx
  on public.precos (tipo);

drop trigger if exists trg_precos_atualizado_em on public.precos;
create trigger trg_precos_atualizado_em
  before update on public.precos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 3. RLS — acesso restrito à RT autenticada (mesmo padrão do schema base)
--    SELECT / INSERT / UPDATE para authenticated. Sem DELETE (registro
--    permanente — ver regra 3 do cabeçalho).
-- ----------------------------------------------------------------------------
alter table public.modelos enable row level security;
alter table public.precos enable row level security;

-- modelos
drop policy if exists "modelos_select_authenticated" on public.modelos;
create policy "modelos_select_authenticated"
  on public.modelos for select to authenticated using (true);

drop policy if exists "modelos_insert_authenticated" on public.modelos;
create policy "modelos_insert_authenticated"
  on public.modelos for insert to authenticated with check (true);

drop policy if exists "modelos_update_authenticated" on public.modelos;
create policy "modelos_update_authenticated"
  on public.modelos for update to authenticated using (true) with check (true);

-- precos
drop policy if exists "precos_select_authenticated" on public.precos;
create policy "precos_select_authenticated"
  on public.precos for select to authenticated using (true);

drop policy if exists "precos_insert_authenticated" on public.precos;
create policy "precos_insert_authenticated"
  on public.precos for insert to authenticated with check (true);

drop policy if exists "precos_update_authenticated" on public.precos;
create policy "precos_update_authenticated"
  on public.precos for update to authenticated using (true) with check (true);

```

**Verificação do BLOCO 3:**

```sql
select table_name from information_schema.tables
where table_schema = 'public'
  and table_name in ('modelos', 'precos')
order by table_name;

select table_name, column_name
from information_schema.columns
where table_schema = 'public'
  and table_name in ('modelos', 'precos')
order by table_name, ordinal_position;

select tablename, rowsecurity from pg_tables
where schemaname = 'public'
  and tablename in ('modelos', 'precos');

select tablename, policyname, cmd from pg_policies
where schemaname = 'public'
  and tablename in ('modelos', 'precos')
order by tablename, cmd;

select count(*) as delete_em_modelos_precos from pg_policies
where schemaname = 'public'
  and tablename in ('modelos', 'precos') and cmd = 'DELETE';

select indexname from pg_indexes
where schemaname = 'public' and indexname = 'precos_premissas_unico';
```

**Resultado esperado:**
- 1ª query: **2 linhas** — `modelos`, `precos`.
- 2ª query: `modelos` com **7 colunas** (`id`, `titulo`, `categoria`,
  `corpo`, `pasta_padrao`, `criado_em`, `atualizado_em`); `precos` com
  **19 colunas** (`id`, `tipo`, `nome`, `pacote`, `th`, `tdesl`, `km`,
  `tdoc`, `entrega`, `hora`, `hora_desl`, `hora_doc`, `margem`, `imposto`,
  `desconto`, `contato`, `confirmadas`, `criado_em`, `atualizado_em`).
- 3ª query: **2 linhas**, ambas com `rowsecurity = true`.
- 4ª query: **6 policies** — SELECT/INSERT/UPDATE em cada tabela
  (**sem DELETE** — modelos e preços são registro permanente).
- 5ª query: **`delete_em_modelos_precos = 0`**.
- 6ª query: **1 linha** — `precos_premissas_unico` (só pode existir um
  registro de premissas).

---

## BLOCO 4 — Onda 1 (`supabase/migrations/004_onda1_monitor.sql`)

Tabela `monitor` (legislação / verificação de normas). O Apps Script
`verificarLegislacao()` (módulo SIM) faz `select` e `patch` nela (colunas
`norma`, `url_fonte`, `hash_conteudo`, `verificada_em`, `status`; o
`fluxo-sim.md` menciona ainda `por`), mas a tabela **não existia** no
`schema.sql`. O backup da v17 tem **0 itens** de monitor — é só
estrutura, sem dados para importar.

```sql
-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 1: tabela monitor (legislação)
-- Arquivo: supabase/migrations/004_onda1_monitor.sql
-- Referência: docs/CONTRATO.md (v1.3 — §7 modelo de dados) +
-- sim-module/fluxo-sim.md §5 + sim-module/base-conhecimento.md §4
--
-- COMO APLICAR (não aplicado — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS de supabase/schema.sql (depende só da função
--   public.set_atualizado_em()). Na ordem do briefing é o BLOCO 4
--   (após 002 e 003), por numeração — não por dependência.
--
-- ORIGEM DOS DADOS:
--   O backup da v17 tem 0 itens de monitor — é só estrutura, sem dados.
--   As normas são cadastradas depois, uma por uma, com URL da fonte
--   oficial (lista priorizada em sim-module/base-conhecimento.md §3),
--   e NADA entra sem conferência na fonte oficial (CONTRATO §3 regra 7).
--
-- REGRAS:
--   1. `norma` é o slug da norma e é UNIQUE — o Apps Script
--      verificarLegislacao() faz patch por norma=eq.<slug>, então o
--      patch tem que atingir exatamente uma linha.
--   2. `status` em ('a conferir', 'vigente', 'revogada') — vocabulário
--      de sim-module/base-conhecimento.md §4; padrão 'a conferir'.
--   3. Sem política de DELETE: o monitor é o registro de verificação
--      (qual norma, quando, por quem, hash da fonte) — tirar uma norma
--      do acompanhamento é mudar o status, não apagar o registro.
--      Mesmo padrão de estab, exigencias, respostas, modelos e precos.
-- ============================================================================

create table if not exists public.monitor (
  id text primary key default gen_random_uuid()::text,
  norma text not null unique,
  url_fonte text,
  hash_conteudo text,
  verificada_em timestamptz,
  status text not null default 'a conferir'
    constraint monitor_status_check
    check (status in ('a conferir', 'vigente', 'revogada')),
  por text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists trg_monitor_atualizado_em on public.monitor;
create trigger trg_monitor_atualizado_em
  before update on public.monitor
  for each row execute function public.set_atualizado_em();

alter table public.monitor enable row level security;

drop policy if exists "monitor_select_authenticated" on public.monitor;
create policy "monitor_select_authenticated"
  on public.monitor for select to authenticated using (true);

drop policy if exists "monitor_insert_authenticated" on public.monitor;
create policy "monitor_insert_authenticated"
  on public.monitor for insert to authenticated with check (true);

drop policy if exists "monitor_update_authenticated" on public.monitor;
create policy "monitor_update_authenticated"
  on public.monitor for update to authenticated using (true) with check (true);

```

**Verificação do BLOCO 4:**

```sql
select table_name from information_schema.tables
where table_schema = 'public' and table_name = 'monitor';

select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'monitor'
order by ordinal_position;

select tablename, rowsecurity from pg_tables
where schemaname = 'public' and tablename = 'monitor';

select policyname, cmd from pg_policies
where schemaname = 'public' and tablename = 'monitor'
order by cmd;

select conname, contype from pg_constraint
where conrelid = 'public.monitor'::regclass and contype = 'u';
```

**Resultado esperado:**
- 1ª query: **1 linha** — `monitor`.
- 2ª query: **9 colunas**, nesta ordem: `id`, `norma`, `url_fonte`,
  `hash_conteudo`, `verificada_em`, `status`, `por`, `criado_em`,
  `atualizado_em`.
- 3ª query: **1 linha**, `rowsecurity = true`.
- 4ª query: **3 linhas** — SELECT/INSERT/UPDATE (**sem DELETE**).
- 5ª query: **1 linha** — unique em `norma` (o patch do Apps Script por
  `norma=eq.<slug>` atinge exatamente uma linha).

---

## Verificação final consolidada (após os 4 blocos)

```sql
select table_name from information_schema.tables
where table_schema = 'public'
  and table_name in ('estab', 'anexos', 'checklist', 'exigencias', 'respostas', 'modelos', 'precos', 'monitor')
order by table_name;

select tablename, rowsecurity from pg_tables
where schemaname = 'public'
  and tablename in ('estab', 'anexos', 'checklist', 'exigencias', 'respostas', 'modelos', 'precos', 'monitor');

select id, public, file_size_limit from storage.buckets
where id in ('anexos', 'exigencias') order by id;

select count(*) as delete_proibido from pg_policies
where schemaname = 'public'
  and tablename in ('estab', 'exigencias', 'respostas', 'modelos', 'precos', 'monitor')
  and cmd = 'DELETE';
```

**Resultado esperado:** **8 tabelas**; RLS `true` em todas; **2 buckets**
privados de 50 MB; `delete_proibido = 0`.

---

## 2. Desabilitar o cadastro público (obrigatório antes de subir)

CONTRATO.md §5: como as policies RLS permitem acesso a qualquer usuário
`authenticated`, o cadastro público tem que ficar **desativado**, senão
qualquer pessoa pode criar conta e ler o banco.

1. No painel: **Authentication → Providers → Email**.
2. **Desmarcar** `Allow new users to sign up`.
3. **Save**.
4. Conferir: voltar na tela e confirmar que continua desmarcado.

## 3. Criar os usuários (Authentication → Users → Add user → Create new user)

Criar **dois** usuários, um de cada vez, marcando **"Auto Confirm User"**
(confirmação automática) nos dois. **NUNCA anotar as senhas** — a Marci
define as senhas na hora e guarda no gerenciador de senhas dela. Anotar
**só os e-mails** (abaixo) no relatório de volta.

| # | Usuário | E-mail | Uso |
|---|---------|--------|-----|
| 1 | **Marci (RT)** | `contato@example.com` | Login dela no app (única conta humana) — é com este usuário que o script de importação faz login |
| 2 | **Automação (módulo SIM)** | e-mail dedicado só para isso — a Marci define qual na hora (pode ser um e-mail só para isso; ver RELATORIO-DESENVOLVIMENTO.md §3.3.6) | Login que o Apps Script usa para gravar exigências/respostas via REST — **nunca `service_role`** |

> A senha do usuário de automação será digitada depois, direto nas
> Propriedades do Apps Script (`SUPABASE_AUTO_EMAIL` /
> `SUPABASE_AUTO_SENHA`), junto com `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
> `GEMINI_API_KEY`, `EMAIL_RT` e `TOKEN_WEBAPP` — passo fora deste
> briefing (RELATORIO-DESENVOLVIMENTO.md §3.5).

## 4. Deploy da prévia (Vercel) — briefing pronto, execução do pai

1. Entrar na Vercel com a conta do GitHub (mesma do repositório
   `por-tras-do-alimento`).
2. **Add New → Project → Import** o repositório `por-tras-do-alimento`.
3. Configurar: **Root Directory = `app`**; Framework = Vite.
4. Em **Environment Variables**, adicionar com os valores copiados do
   painel na seção 0 (nunca de arquivo do Drive):
   - `VITE_SUPABASE_URL` = a URL do projeto (Settings → API → Project URL)
   - `VITE_SUPABASE_ANON_KEY` = a chave `anon`/`publishable` do projeto
5. **Deploy**.
6. Abrir a URL gerada e entrar com a conta da RT (usuário 1 da seção 3).

## 5. Importação do backup v17 + envio dos 21 anexos

### 5A. Importar os registros — script `scripts/import-v17.mjs` (terminal)

> Este passo roda no **terminal** (não no painel do navegador) — ver
> `scripts/README-IMPORT.md` para o detalhe. O dry-run já foi verificado
> pelo coordenador (exit 0, contagens 1/21/18/27/6).

**Pré-requisitos:** BLOCOS 1–3 aplicados; cadastro público desativado
(seção 2); usuário da RT criado (seção 3); Node.js instalado e
dependências do app instaladas (`cd app && npm install` — o script usa o
`@supabase/supabase-js` de `app/node_modules`); backup original intacto
em `~/workspace/user/files/claude-historico/por-tras-do-alimento/backup-por-tras-do-alimento-2026-12-09.json` (o script nunca o altera).

```bash
cd ~/workspace/user/files/por-tras-do-alimento/scripts

# 1. Validar tudo sem escrever nada (não precisa de credenciais nem de rede)
node import-v17.mjs --dry-run

# 2. Importar de verdade (variáveis de ambiente abaixo)
export SUPABASE_URL="https://<projeto>.supabase.co"
export SUPABASE_ANON_KEY="<chave anon/publishable do painel>"
export RT_EMAIL="contato@example.com"
export RT_PASSWORD="<senha da RT — digitada na hora pela Marci, nunca escrita em arquivo>"
node import-v17.mjs
```

- As variáveis também aceitam os nomes `VITE_SUPABASE_URL` /
  `VITE_SUPABASE_ANON_KEY`. **Nunca** coloque credenciais dentro do
  script nem em arquivos do projeto.
- **Não importar pelo app (navegador):** a importação do app
  (`BackupPage`) cobre só `estab`/`anexos`/`checklist` — importar só por
  ela deixaria `modelos` e `precos` de fora. Use o script para a
  importação completa.
- O upsert é idempotente (por `id`, na ordem `estab → anexos →
  checklist → modelos → precos`); rodar 2x não duplica.

**Verificação da importação** (SQL Editor do painel):

```sql
-- Contagens esperadas: 1, 21, 18, 27, 6 (5 serviços + 1 premissas)
select 'estab'     as tabela, count(*) as total from public.estab
union all select 'anexos',    count(*) from public.anexos
union all select 'checklist', count(*) from public.checklist
union all select 'modelos',   count(*) from public.modelos
union all select 'precos',    count(*) from public.precos;

-- Premissas: 1 linha, confirmadas = false até a Marci confirmar
select id, tipo, hora, hora_desl, hora_doc, km, margem, imposto, desconto, contato, confirmadas
from public.precos where tipo = 'premissas';

-- Serviços de precificação: 5 linhas
select id, nome from public.precos where tipo = 'servico' order by nome;
```

### 5B. Enviar os 21 PDFs dos anexos — Storage do painel (manual)

> ⚠️ **NÃO usar o botão de upload do app para estes 21 arquivos.** O
> `uploadAnexo` do app gera um `assetId` NOVO e criaria um registro
> duplicado. O envio com o `assetId` original da v17 só é possível pelo
> **Storage do painel do Supabase**.

**Pré-requisitos:**
1. BLOCOS 1–3 aplicados e importação da seção 5A concluída — os
   registros `bal-00`…`bal-20` já existem no banco com os `assetId`s.
2. Os 21 PDFs em mãos. **Atenção: nenhum dos 21 existe neste computador**
   (busca local em 09/12/2026 encontrou 0 de 21 — ver
   `scripts/ANEXOS-V17-CHECKLIST.md`). É preciso **baixar os PDFs do
   painel v17** (artefato do Claude) **ou dos originais no Drive**,
   conferindo o tamanho em bytes de cada um contra a tabela da checklist.
   Cuidado com as duplicatas conhecidas no Drive (PAC_02, PAC_03, PAC_04
   e o Manual BPF aparecem duas vezes — conferir o tamanho para garantir
   que é a versão certa).

**Envio (um arquivo por vez, no painel do Supabase):**
1. Abrir o projeto no painel → **Storage** → bucket **`anexos`**.
2. Clicar em **Upload file** (ou arrastar o arquivo).
3. **Na hora de confirmar o caminho do objeto, apagar o nome sugerido e
   colar o `assetId`** da tabela em `scripts/ANEXOS-V17-CHECKLIST.md`
   (**32 caracteres hexadecimais, sem pasta, sem extensão**). O objeto no
   bucket deve se chamar exatamente `68c9b815a0280c1f2c183fb910eeb537`, e
   não `00_Manual_....pdf`.
4. Repetir para os 21 arquivos. Lista completa (nome, `assetId`, tamanho
   em bytes, pasta): `scripts/ANEXOS-V17-CHECKLIST.md`.
5. Conferir no próprio Storage: **21 objetos na raiz** do bucket
   `anexos`, cada um com o tamanho em bytes igual ao da tabela.

**Conferência no app (depois do envio):**
1. Abrir o app → **Backup e conferência** → **"Conferir Storage agora"**.
2. **Esperado: Registros no banco: 21 · Arquivos no Storage: 21 ·
   Íntegros: 21 · Ausentes/divergentes: 0 · Total: 1.712.484 bytes.**
3. Se algum item aparecer como "Ausente no Storage" ou "Tamanho
   divergente": conferir se o caminho do objeto é exatamente o `assetId`
   (sem pasta, sem nome de arquivo) e se o tamanho em bytes bate com a
   tabela. Corrigir reenviando o objeto com o caminho certo.
4. Atualizar a checklist marcando cada linha como ✅ conferido (com data).

> **Pendente (não trava o envio manual):** ainda não existe um fluxo de
> "repor arquivo" no app — DECISÃO ABERTA nº 3 do relatório do
> trabalhador de importação. Até existir, o envio manual pelo painel é
> o único caminho para os arquivos da v17.

## 6. O que reportar de volta (para o coordenador)

- [ ] Status do projeto no início: pausado ou ativo? Se pausado, foi
      despausado com sucesso?
- [ ] URL do projeto e anon key: **coletadas do painel? (sim/não)** — sem
      colar os valores no relatório, só confirmar que foram coletadas.
- [ ] Blocos aplicados: 1, 2, 3, 4 — com o resultado de cada verificação
      (nº de tabelas, RLS, buckets) ou o **erro exato** de cada falha
      (copiar a mensagem do SQL Editor).
- [ ] Cadastro público desativado? (sim/não)
- [ ] Usuários criados: **só os e-mails** (RT + automação) — nunca senhas.
- [ ] Deploy Vercel: URL gerada + login da RT funcionou? (sim/não + erro,
      se houver)
- [ ] Importação (seção 5A): dry-run ok? Importação real ok? Contagens no
      banco: 1 / 21 / 18 / 27 / 6? Premissas: 1 linha, `confirmadas=false`?
- [ ] Anexos (seção 5B): 21 PDFs baixados? 21 objetos no bucket `anexos`?
      Conferência no app: 21/21 íntegros, 1.712.484 bytes? (Se algum
      arquivo ainda não foi baixado, dizer qual falta.)

## 7. Decisões abertas — estado após a instrução do coordenador (09/12 ~21:14)

O método da Marci (revezar Claude ↔ Gemini até conclusão conjunta) vale
para decisões importantes não fechadas no material. As duas decisões
abertas registradas pelo trabalhador SQL foram **fechadas por instrução
do coordenador** — ficam aqui registradas, com a possibilidade de
reabertura na rodada de consultas se o coordenador ou a Marci quiserem:

- **DECISÃO ABERTA nº 1 — onde entra a tabela `monitor`? → FECHADA.**
  Opções eram: (a) junto com a 002 (o `fluxo-sim.md` §5 dizia isso);
  (b) junto com a 003 (sugestão inicial do coordenador); (c) bloco
  próprio após a 002 (opinião do trabalhador SQL). **Decisão do
  coordenador (09/12 ~21:14): migração própria `004_onda1_monitor.sql`,
  BLOCO 4.** O que destravava: a verificação semanal de legislação do
  módulo SIM e o cadastro das normas na `monitor` — agora destravado.
- **DECISÃO ABERTA nº 2 — a `monitor` tem policy de DELETE? → FECHADA.**
  Opções eram: (a) sem DELETE (registro permanente, como
  `exigencias`/`respostas`/`modelos`/`precos`); (b) com DELETE para
  `authenticated` (como `anexos`/`checklist`). **Decisão do coordenador
  (09/12 ~21:14): "RLS mesmo padrão"** — aplicado o padrão das demais
  tabelas de registro permanente da Onda 1/2, **sem DELETE**. Se a
  rodada de consultas decidir o contrário, basta acrescentar a policy
  (o arquivo 004 é idempotente — ver Anexo).

**Fora deste briefing (não são do trabalhador SQL):** as perguntas da
Rodada 1 em `docs/DECISOES-ONDA2.md` (checklist, primeiro bloco da
Onda 2, medição duplicada, visita de teste, código da Onda 1) e a
DECISÃO ABERTA nº 3 do trabalhador de importação (fluxo "repor arquivo"
no app — ver seção 5B).

## Anexo — revisão do SQL (09/12/2026)

Arquivos alterados/criados pelo trabalhador SQL (commits locais, sem
push — o push final é do coordenador): `supabase/schema.sql`,
`supabase/migrations/002_onda2_exigencias_respostas.sql`,
`supabase/migrations/004_onda1_monitor.sql` (novo) e este briefing.
A 003 foi escrita pelo trabalhador de importação — revisada, não alterada.

1. **`schema.sql` — removido `create extension if not exists pgcrypto;`.**
   Motivo: extensão não usada em nada — `gen_random_uuid()` é nativo do
   PostgreSQL 13+ e nenhuma função do pgcrypto aparece no projeto.
2. **`schema.sql` — trigger `sync_estab_arquivamento` preserva
   `arquivado_em` explícito.** Antes, ao arquivar, o trigger sempre
   sobrescrevia `arquivado_em` com `now()`, perdendo uma data explícita
   (ex.: importação histórica). Agora usa
   `coalesce(new.arquivado_em, now())` na transição para arquivado;
   comportamento idêntico no uso normal pelo app (que não passa a data).
3. **`002` — nova constraint `respostas_aprovacao_check`** (bloco `do $$`
   idempotente). Motivo: aplica no banco a regra já declarada como não
   negociável no cabeçalho da 002 — nenhuma resposta sai sem aprovação
   humana: `aprovado`/`enviado` exige `aprovado_por` preenchido e
   `enviado` exige `enviado_em`.
4. **`002` — cosmético:** `default 'gemini' ,` → `default 'gemini',`.
5. **`003` — revisada com o mesmo rigor, nenhuma correção.** Evidência:
   `create table if not exists` + `create index if not exists` + `drop
   trigger if exists` (idempotente); RLS habilitado nas 2 tabelas, 6
   policies SELECT/INSERT/UPDATE, **nenhum DELETE** (conforme a regra 3
   do cabeçalho do arquivo); índice único parcial
   `precos_premissas_unico` (só um registro de premissas); CHECKs de
   `tipo`, de valores `numeric >= 0` e de `nome` obrigatório para
   serviço; depende só de `set_atualizado_em()` do schema base; colunas
   conferidas contra CONTRATO.md §7 e contra o mapeamento do script de
   importação (`scripts/import-v17.mjs`); contagens do cabeçalho (27
   modelos, 6 precos) conferem com o dry-run verificado (1/21/18/27/6).
6. **`004` — criada (tabela `monitor`)**, conforme a instrução do
   coordenador: colunas `norma` (UNIQUE — o patch do Apps Script por
   `norma=eq.` exige unicidade), `url_fonte`, `hash_conteudo`,
   `verificada_em`, `status` (CHECK `'a conferir'/'vigente'/'revogada'`,
   vocabulário de `sim-module/base-conhecimento.md` §4), `por`, mais
   `id`/`criado_em`/`atualizado_em` (CONTRATO §7: todo registro tem os
   três); trigger `set_atualizado_em()`; RLS no mesmo padrão das demais
   (SELECT/INSERT/UPDATE, sem DELETE). Depende só do BLOCO 1.

**Verificado e mantido (sem alteração):** idempotência dos arquivos
(`if not exists` / `drop ... if exists` / `on conflict do update`);
dependência da 002 ao `estab` + `set_atualizado_em()`; ausência de DELETE
em `estab`, `exigencias`, `respostas`, `modelos`, `precos` e `monitor`;
buckets privados de 50 MB com MIME types PDF/JPEG/PNG/WebP; índices (CNPJ
por dígitos, validade, `estab_id`); nomes de tabelas/colunas conferidos
contra o app (`app/src/services/repository.ts`, `mappers.ts`) e o Apps
Script (`sim-module/apps-script/Code.gs` — inserts em
`exigencias`/`respostas` e `select`/`patch` em `monitor` batem com as
colunas do SQL).

**Propostas NÃO aplicadas (mudam escopo — para o coordenador decidir):**
- (a) CHECK em `precos` impondo que campos de serviço fiquem nulos no
  registro de premissas e vice-versa (regra declarada no cabeçalho da
  003, hoje só garantida pelo script de importação). Não aplicada porque
  a 003 já foi verificada em dry-run pelo trabalhador de importação e
  pelo coordenador — alterar o arquivo depois da verificação invalidaria
  o dry-run; se for incluída, revalidar o dry-run.
- (b) CHECKs de transição de status em `exigencias`/`respostas` (ex.:
  `respondida` exigir uma resposta `enviado`) — validação entre tabelas,
  fora do escopo da revisão; o fluxo hoje é garantido pelo app/Apps
  Script.
