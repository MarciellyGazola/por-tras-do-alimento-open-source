-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 2C: verificações de legislação e
-- portfólio (precificação de serviços)
-- Arquivo: supabase/migrations/007_onda2c_legislacao_precificacao_portfolio.sql
-- Referência: docs/CONTRATO.md (v1.5 — §3 regras 5, 7, 9 e 10; §7
-- `monitor`, `precos`; §8; §9 Onda 2C) + docs/DECISOES-ONDA2.md §§16–19
-- (Rodada 2, verificação diária) e §25 (Onda 2B, padrão de trabalho).
--
-- COMO APLICAR (não aplicado — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS das migrações 002–006 (depende só da função
--   public.set_atualizado_em() criada no schema base).
--
-- ORIGEM DOS DADOS:
--   As tabelas `monitor` (004) e `precos` (003) JÁ EXISTEM — esta migração
--   NÃO as recria. O que nasce aqui:
--   - `verificacoes`: log de cada conferência de norma feita pela rotina
--     diária (CONTRATO §3 regra 9 — detectar × aplicar). Cada linha é um
--     registro de verificação: qual norma, qual resultado, com link da
--     fonte oficial quando houve mudança ou falha, quando e por quem.
--     A ligação com `monitor` é pelo slug da norma (`verificacoes.norma`
--     = `monitor.norma`); NÃO há FK — o Apps Script
--     `verificarLegislacao()` faz patch por norma=eq.<slug> e o
--     front-end apenas registra e exibe as verificações.
--   - `portfolio`: vitrine de serviços SEM nomes de clientes (CONTRATO
--     §3 regras 5 e 6). É o que um cliente novo vê: título, descrição e
--     área do serviço, ordem de exibição e visibilidade. NENHUMA coluna
--     de cliente (nada de estab_id) — portfólio nunca registra cliente.
--
-- REGRAS:
--   1. Sem política de DELETE em `verificacoes` nem em `portfolio`:
--      o log de verificação é registro permanente (como `monitor`,
--      `exigencias`, `respostas` e `precos`); tirar um item do portfólio
--      é marcar `visivel = false`, não apagar a linha.
--   2. Nenhuma norma vira vigente sem fonte oficial (CONTRATO §3
--      regras 7 e 9): o campo `url_fonte` em `monitor` é a prova da
--      conferência, e `verificacoes.link` é obrigatório quando o
--      resultado é `mudanca` ou `falha` (regra aplicada no front-end,
--      ver app/src/services/legislacaoLogic.ts). Sem link, não entra.
--   3. Verificação é determinística primeiro (RSS/feeds oficiais como
--      o DOU, hash/diff de páginas oficiais cadastradas); o resultado é
--      alerta, não mudança — mudar o status de uma norma exige
--      aprovação da Marci (CONTRATO §3 regra 9).
--   4. Precificação é fórmula de gestão, sem norma (CONTRATO §3
--      regra 10): a fórmula vive em app/src/services/precificacaoLogic.ts
--      (fórmula da v17, conferida com os números da v17) e NÃO nesta
--      migração. Nenhum valor é inventado aqui: os únicos números de
--      preço do sistema são os da v17, já importados em `precos`.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela: verificacoes (log de cada conferência de norma)
--    CONTRATO §7 `monitor` + §3 regra 9 (verificação diária).
--    `norma` é o slug da norma em `monitor` (sem FK — ver cabeçalho).
--    `resultado`: 'sem_mudanca' | 'mudanca' | 'falha'.
--    `link`: URL da fonte oficial — obrigatório para 'mudanca' e 'falha'.
-- ----------------------------------------------------------------------------
create table if not exists public.verificacoes (
  id text primary key default gen_random_uuid()::text,
  norma text not null,
  resultado text not null
    constraint verificacoes_resultado_check
    check (resultado in ('sem_mudanca', 'mudanca', 'falha')),
  detalhe text,
  link text,
  verificado_em timestamptz not null default now(),
  por text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists verificacoes_norma_verificado_em_idx
  on public.verificacoes (norma, verificado_em);

drop trigger if exists trg_verificacoes_atualizado_em on public.verificacoes;
create trigger trg_verificacoes_atualizado_em
  before update on public.verificacoes
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 2. Tabela: portfolio (vitrine de serviços, SEM nomes de clientes)
--    CONTRATO §3 regras 5 e 6 + §9 (Onda 2C — portfólio protegido).
--    `ordem` define a exibição; `visivel = false` tira da vitrine sem
--    apagar o registro. Nenhuma coluna de cliente nesta tabela.
-- ----------------------------------------------------------------------------
create table if not exists public.portfolio (
  id text primary key default gen_random_uuid()::text,
  titulo text not null,
  descricao text,
  area text,
  ordem integer not null default 0,
  visivel boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists portfolio_visivel_ordem_idx
  on public.portfolio (visivel, ordem);

drop trigger if exists trg_portfolio_atualizado_em on public.portfolio;
create trigger trg_portfolio_atualizado_em
  before update on public.portfolio
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 3. RLS — acesso restrito à RT autenticada (mesmo padrão do schema base
--    e das migrações 003/004/005/006)
--    SELECT / INSERT / UPDATE para authenticated. Sem DELETE (registro
--    permanente — ver regra 1 do cabeçalho).
-- ----------------------------------------------------------------------------
alter table public.verificacoes enable row level security;
alter table public.portfolio enable row level security;

-- verificacoes
drop policy if exists "verificacoes_select_authenticated" on public.verificacoes;
create policy "verificacoes_select_authenticated"
  on public.verificacoes for select to authenticated using (true);

drop policy if exists "verificacoes_insert_authenticated" on public.verificacoes;
create policy "verificacoes_insert_authenticated"
  on public.verificacoes for insert to authenticated with check (true);

drop policy if exists "verificacoes_update_authenticated" on public.verificacoes;
create policy "verificacoes_update_authenticated"
  on public.verificacoes for update to authenticated using (true) with check (true);

-- portfolio
drop policy if exists "portfolio_select_authenticated" on public.portfolio;
create policy "portfolio_select_authenticated"
  on public.portfolio for select to authenticated using (true);

drop policy if exists "portfolio_insert_authenticated" on public.portfolio;
create policy "portfolio_insert_authenticated"
  on public.portfolio for insert to authenticated with check (true);

drop policy if exists "portfolio_update_authenticated" on public.portfolio;
create policy "portfolio_update_authenticated"
  on public.portfolio for update to authenticated using (true) with check (true);
