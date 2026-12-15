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
