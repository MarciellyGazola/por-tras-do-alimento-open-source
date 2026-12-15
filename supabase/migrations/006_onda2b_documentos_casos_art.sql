-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 2B: documentos, versões, casos
-- técnicos, ARTs e PACs
-- Arquivo: supabase/migrations/006_onda2b_documentos_casos_art.sql
-- Referência: docs/CONTRATO.md (v1.5 — §7 modelo de dados; §3 regras 3,
-- 5 e 6; §9 Onda 2B)
--
-- COMO APLICAR (não aplicado — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS de supabase/schema.sql e das migrações 002, 003, 004
--   e 005 (depende de public.estab, public.modelos e da função
--   public.set_atualizado_em() criadas no schema base e nas migrações
--   anteriores).
--
-- CONTEÚDO DO BLOCO 2B (CONTRATO §9 — Onda 2, ordem 2A → 2B → 2C):
--   documentos e modelos em .docx, casos técnicos, ARTs e PACs.
--
-- REGRAS:
--   1. Sem política de DELETE em nenhuma das 5 tabelas: docs, versoes,
--      casos, arts e pacs são registro permanente, no mesmo padrão de
--      estab, exigencias, respostas, modelos e precos. Se um dia for
--      preciso excluir, criar a política por decisão explícita.
--   2. Casos técnicos NUNCA registram nome de cliente (CONTRATO §3
--      regra 6 e §7): a tabela 'casos' não tem coluna estab_id nem
--      nenhuma outra coluna de cliente.
--   3. ART e PAC têm campos preenchidos pela RT: 'arts.numero' fica
--      NULL enquanto rascunho (o número da ART só existe depois de
--      emitida) e nada aqui inventa número de ART, CNPJ, CPF ou valor.
--      'pacs.numero' é o número interno do procedimento (ex.: 'PAC 01'),
--      único por cliente.
--   4. Portfólio sem nomes de clientes (CONTRATO §3 regra 5): nada
--      desta migração expõe dado de cliente fora do acesso da RT.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela: docs (documentos gerados a partir de um modelo ou avulsos)
--    CONTRATO §7: titulo, corpo, versao, estabId, status
--    (+ id, criadoEm, atualizadoEm, como todo registro).
--    modelo_id é opcional: documento avulso não tem modelo; apagar o
--    modelo não apaga os documentos já gerados (on delete set null).
--    status: 'rascunho' (em edição) ou 'final' (fechado para o cliente).
-- ----------------------------------------------------------------------------
create table if not exists public.docs (
  id text primary key default gen_random_uuid()::text,
  estab_id text not null references public.estab(id) on delete restrict,
  modelo_id text references public.modelos(id) on delete set null,
  titulo text not null,
  corpo text,
  versao integer not null default 1 check (versao >= 1),
  status text not null default 'rascunho'
    constraint docs_status_check
    check (status in ('rascunho', 'final')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists docs_estab_idx
  on public.docs (estab_id);

create index if not exists docs_modelo_idx
  on public.docs (modelo_id);

drop trigger if exists trg_docs_atualizado_em on public.docs;
create trigger trg_docs_atualizado_em
  before update on public.docs
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 2. Tabela: versoes (histórico de versões de um documento)
--    CONTRATO §7: docId, versao, titulo, corpo, salvoEm
--    (+ id, criadoEm, atualizadoEm, como todo registro).
--    Apagar o documento apaga o seu histórico (on delete cascade).
--    unique(doc_id, versao): cada versão de um documento existe uma só vez.
-- ----------------------------------------------------------------------------
create table if not exists public.versoes (
  id text primary key default gen_random_uuid()::text,
  doc_id text not null references public.docs(id) on delete cascade,
  versao integer not null check (versao >= 1),
  titulo text,
  corpo text,
  salvo_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint versoes_doc_versao_unique unique (doc_id, versao)
);

create index if not exists versoes_doc_idx
  on public.versoes (doc_id);

drop trigger if exists trg_versoes_atualizado_em on public.versoes;
create trigger trg_versoes_atualizado_em
  before update on public.versoes
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 3. Tabela: casos (casos técnicos — base de conhecimento da RT)
--    CONTRATO §7: problema, setor, solucao, status (sem nome de cliente).
--    CONTRATO §3 regra 6: casos NUNCA registram nome de cliente — não
--    há coluna estab_id nem nenhuma outra coluna de cliente nesta tabela.
--    status: 'aberto' → 'em_andamento' → 'resolvido'.
-- ----------------------------------------------------------------------------
create table if not exists public.casos (
  id text primary key default gen_random_uuid()::text,
  problema text not null,
  setor text,
  solucao text,
  status text not null default 'aberto'
    constraint casos_status_check
    check (status in ('aberto', 'em_andamento', 'resolvido')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists trg_casos_atualizado_em on public.casos;
create trigger trg_casos_atualizado_em
  before update on public.casos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 4. Tabela: arts (Anotações de Responsabilidade Técnica)
--    Prevista no CONTRATO §7 (Onda 2B). Campos preenchidos pela RT:
--    'numero' é o número da ART e fica NULL enquanto rascunho — no
--    Postgres, unique permite vários NULL, então vários rascunhos
--    convivem sem conflito; 'data_emissao' e 'data_validade' também
--    são preenchidas pela RT (a validade segue o prazo da ART).
--    status: 'rascunho' → 'emitida' → 'baixada'.
-- ----------------------------------------------------------------------------
create table if not exists public.arts (
  id text primary key default gen_random_uuid()::text,
  estab_id text not null references public.estab(id) on delete restrict,
  numero text unique,
  atividade text not null,
  data_emissao date,
  data_validade date,
  status text not null default 'rascunho'
    constraint arts_status_check
    check (status in ('rascunho', 'emitida', 'baixada')),
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists arts_estab_idx
  on public.arts (estab_id);

drop trigger if exists trg_arts_atualizado_em on public.arts;
create trigger trg_arts_atualizado_em
  before update on public.arts
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 5. Tabela: pacs (Procedimentos de Autocontrole — ex.: PAC 01, PAC 02)
--    Prevista no CONTRATO §7 (Onda 2B). 'numero' é o número interno do
--    procedimento dentro do cliente (ex.: 'PAC 01'); 'versao' é texto
--    livre (ex.: '1.0'), não número. unique(estab_id, numero): cada
--    cliente tem cada PAC uma só vez.
--    status: 'vigente' (em uso) / 'em_revisao' / 'desatualizado'.
-- ----------------------------------------------------------------------------
create table if not exists public.pacs (
  id text primary key default gen_random_uuid()::text,
  estab_id text not null references public.estab(id) on delete restrict,
  numero text not null,
  titulo text not null,
  descricao text,
  versao text,
  status text not null default 'vigente'
    constraint pacs_status_check
    check (status in ('vigente', 'em_revisao', 'desatualizado')),
  data_revisao date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint pacs_estab_numero_unique unique (estab_id, numero)
);

create index if not exists pacs_estab_idx
  on public.pacs (estab_id);

drop trigger if exists trg_pacs_atualizado_em on public.pacs;
create trigger trg_pacs_atualizado_em
  before update on public.pacs
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 6. RLS — acesso restrito à RT autenticada (mesmo padrão do schema base
--    e das migrações 002, 003, 004 e 005)
--    SELECT / INSERT / UPDATE para authenticated. Sem DELETE em nenhuma
--    das 5 tabelas (registro permanente — ver regra 1 do cabeçalho).
-- ----------------------------------------------------------------------------
alter table public.docs enable row level security;
alter table public.versoes enable row level security;
alter table public.casos enable row level security;
alter table public.arts enable row level security;
alter table public.pacs enable row level security;

-- docs
drop policy if exists "docs_select_authenticated" on public.docs;
create policy "docs_select_authenticated"
  on public.docs for select to authenticated using (true);

drop policy if exists "docs_insert_authenticated" on public.docs;
create policy "docs_insert_authenticated"
  on public.docs for insert to authenticated with check (true);

drop policy if exists "docs_update_authenticated" on public.docs;
create policy "docs_update_authenticated"
  on public.docs for update to authenticated using (true) with check (true);

-- versoes
drop policy if exists "versoes_select_authenticated" on public.versoes;
create policy "versoes_select_authenticated"
  on public.versoes for select to authenticated using (true);

drop policy if exists "versoes_insert_authenticated" on public.versoes;
create policy "versoes_insert_authenticated"
  on public.versoes for insert to authenticated with check (true);

drop policy if exists "versoes_update_authenticated" on public.versoes;
create policy "versoes_update_authenticated"
  on public.versoes for update to authenticated using (true) with check (true);

-- casos
drop policy if exists "casos_select_authenticated" on public.casos;
create policy "casos_select_authenticated"
  on public.casos for select to authenticated using (true);

drop policy if exists "casos_insert_authenticated" on public.casos;
create policy "casos_insert_authenticated"
  on public.casos for insert to authenticated with check (true);

drop policy if exists "casos_update_authenticated" on public.casos;
create policy "casos_update_authenticated"
  on public.casos for update to authenticated using (true) with check (true);

-- arts
drop policy if exists "arts_select_authenticated" on public.arts;
create policy "arts_select_authenticated"
  on public.arts for select to authenticated using (true);

drop policy if exists "arts_insert_authenticated" on public.arts;
create policy "arts_insert_authenticated"
  on public.arts for insert to authenticated with check (true);

drop policy if exists "arts_update_authenticated" on public.arts;
create policy "arts_update_authenticated"
  on public.arts for update to authenticated using (true) with check (true);

-- pacs
drop policy if exists "pacs_select_authenticated" on public.pacs;
create policy "pacs_select_authenticated"
  on public.pacs for select to authenticated using (true);

drop policy if exists "pacs_insert_authenticated" on public.pacs;
create policy "pacs_insert_authenticated"
  on public.pacs for insert to authenticated with check (true);

drop policy if exists "pacs_update_authenticated" on public.pacs;
create policy "pacs_update_authenticated"
  on public.pacs for update to authenticated using (true) with check (true);
