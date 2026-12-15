-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 3D: treinamentos
-- Arquivo: supabase/migrations/014_onda3d_treinamentos.sql
-- Referência: docs/CONTRATO.md (v1.5) + docs/PLANO-ONDA3.md §3.4
-- (Onda 3D — planilhas/treinamentos nos dois formatos) +
-- docs/DECISOES-ONDA2.md §29 (Q10) e §38.
--
-- Decisão da Marci (09/12/2026 ~21:51): planilhas E treinamentos, os
-- dois juntos. Q10 (§29): `.xlsx` client-side + módulos interativos
-- no app; sem certificado na v1.
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 013 (não depende de nenhuma tabela
--   dela — só segue a mesma função public.set_atualizado_em() das
--   migrações 009–013).
--
-- CONTEÚDO:
--   - Tabela nova `treinamentos`: módulos interativos dentro do app
--     (ex.: BPF na prática). `conteudo` é jsonb (array de lições em
--     blocos — cada lição: { id, titulo, ordem, paragrafos: string[] }
--     — o banco só persiste, nunca interpreta o conteúdo). `ordem`
--     define a sequência de exibição; `ativo` = false tira o módulo
--     da lista sem apagar o registro.
--   - Tabela nova `treinamento_progresso`: um registro por lição
--     concluída. `estab_id` é text NULLABLE e SEM foreign key: pode
--     ser null quando quem conclui é a própria RT sem cliente
--     vinculado (o progresso é dela, não de um estabelecimento).
--     `por` registra quem concluiu (nome da RT / usuário). Sem
--     DELETE nas duas tabelas: o progresso é registro permanente de
--     conclusão; tirar um treinamento de uso é desativá-lo (`ativo` =
--     false), não apagar a linha.
--   - Nenhum dado real de cliente é semeado aqui: sem INSERT de
--     treinamento ou progresso — o conteúdo piloto (BPF na prática,
--     material próprio da RT) vive em
--     app/src/services/conteudoTreinamentos.ts e só é semeado no modo
--     demonstração do app.
--
-- REGRAS:
--   1. Sem política de DELETE em `treinamentos` nem em
--      `treinamento_progresso`: progresso é registro permanente e
--      treinamento se desativa, não se apaga.
--   2. Idempotente: as tabelas usam `if not exists`; os índices e os
--      triggers usam `if not exists` / `drop trigger if exists`;
--      as policies usam `drop policy if exists` antes do create.
--   3. RLS `authenticated` (select/insert/update) nas duas tabelas,
--      mesmo padrão das migrações 009–013.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela: treinamentos (módulos interativos)
--    PLANO-ONDA3 §3.4 + DECISOES-ONDA2 §29 (Q10). `conteudo` jsonb
--    not null default '[]' (array de lições em blocos); `descricao`
--    aceita null (módulo sem descrição exibe só o título).
-- ----------------------------------------------------------------------------
create table if not exists public.treinamentos (
  id text primary key default gen_random_uuid()::text,
  titulo text not null,
  descricao text,
  conteudo jsonb not null default '[]'::jsonb,
  ordem integer not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists treinamentos_ordem_idx
  on public.treinamentos (ordem);

drop trigger if exists trg_treinamentos_atualizado_em on public.treinamentos;
create trigger trg_treinamentos_atualizado_em
  before update on public.treinamentos
  for each row execute function public.set_atualizado_em();

alter table public.treinamentos enable row level security;

drop policy if exists "treinamentos_select_authenticated" on public.treinamentos;
create policy "treinamentos_select_authenticated"
  on public.treinamentos for select to authenticated using (true);

drop policy if exists "treinamentos_insert_authenticated" on public.treinamentos;
create policy "treinamentos_insert_authenticated"
  on public.treinamentos for insert to authenticated with check (true);

drop policy if exists "treinamentos_update_authenticated" on public.treinamentos;
create policy "treinamentos_update_authenticated"
  on public.treinamentos for update to authenticated using (true) with check (true);

-- Sem política de DELETE, por desenho (ver regra 1 do cabeçalho).

-- ----------------------------------------------------------------------------
-- 2. Tabela: treinamento_progresso (registro de lição concluída)
--    PLANO-ONDA3 §3.4 + DECISOES-ONDA2 §29 (Q10). Um registro por
--    lição concluída; a idempotência (mesma lição + mesmo treinamento
--    + mesmo estab_id + mesmo `por` não duplica) é garantida pela
--    aplicação (repository.concluirLicao verifica antes de inserir).
--    `treinamento_id` com ON DELETE CASCADE: o progresso pertence ao
--    módulo; sem módulo, sem progresso. `estab_id` sem FK e nullable
--    (ver cabeçalho). `concluido_em` carimba a conclusão; `por` é
--    quem concluiu — nunca vazio.
-- ----------------------------------------------------------------------------
create table if not exists public.treinamento_progresso (
  id text primary key default gen_random_uuid()::text,
  treinamento_id text not null references public.treinamentos(id) on delete cascade,
  licao_id text not null,
  estab_id text,
  concluido_em timestamptz not null default now(),
  por text not null
);

create index if not exists treinamento_progresso_treinamento_licao_idx
  on public.treinamento_progresso (treinamento_id, licao_id);

create index if not exists treinamento_progresso_estab_idx
  on public.treinamento_progresso (estab_id);

alter table public.treinamento_progresso enable row level security;

drop policy if exists "treinamento_progresso_select_authenticated" on public.treinamento_progresso;
create policy "treinamento_progresso_select_authenticated"
  on public.treinamento_progresso for select to authenticated using (true);

drop policy if exists "treinamento_progresso_insert_authenticated" on public.treinamento_progresso;
create policy "treinamento_progresso_insert_authenticated"
  on public.treinamento_progresso for insert to authenticated with check (true);

drop policy if exists "treinamento_progresso_update_authenticated" on public.treinamento_progresso;
create policy "treinamento_progresso_update_authenticated"
  on public.treinamento_progresso for update to authenticated using (true) with check (true);

-- Sem política de DELETE, por desenho (ver regra 1 do cabeçalho).
