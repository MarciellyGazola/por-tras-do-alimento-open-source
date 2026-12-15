-- ============================================================================
-- 027 — RNC inteligente (§59)
-- (onda §59, 10–11/12/2026)
-- ----------------------------------------------------------------------------
-- NÃO aplicar sem o agente pai conferir no painel do Supabase (só ele aplica).
--
-- CONTEÚDO:
--   1. Colunas novas na tabela `casos` (criada na 006): classificação do
--      desvio, criticidade, produto, PAC e norma vinculados, cadeia dos
--      5 porquês, causa raiz e prazo de verificação. Tudo anulável,
--      exceto `porques` (jsonb NOT NULL DEFAULT '[]'). Casos existentes
--      continuam válidos com tudo null/[] — nada é classificado por
--      inferência (os 2 casos do seed demo ficam sem classificação até
--      a RT registrar).
--      CONTRATO §3 regra 6: casos NUNCA registram nome de cliente —
--      nenhuma coluna de cliente é adicionada aqui.
--   2. Tabela nova `verificacoes_eficacia`: registro da verificação de
--      eficácia de um caso (FK casos, on delete restrict). Várias por
--      caso são permitidas; a mais recente decide. O estado pendente é
--      DERIVADO no app, não armazenado (ver `statusEficacia` em
--      app/src/services/similaridadeRnc.ts). NÃO reuse `verificacoes`
--      (migração 007) — aquela é o log de verificação de fontes de
--      normas.
--   3. Tabela nova `perigos`: biblioteca de perigos (biológico, químico,
--      físico, alergênico). `limites_legais` e `parametros_laudo` NASCEM
--      VAZIOS e só entram com o que a RT confirmar;
--      `referencias_cientificas` nasce [] e fica [] nesta onda (onda de
--      pesquisa futura). Seed: ZERO linhas de perigo.
--      ATENÇÃO (fato confirmado, §58): a IN MAPA 21/2017 está REVOGADA
--      pela Portaria SDA/MAPA 1.712/2026 — NUNCA citar limites dela.
--
-- REGRAS:
--   1. Idempotente: ADD COLUMN IF NOT EXISTS / CREATE TABLE IF NOT
--      EXISTS / DROP POLICY IF EXISTS — reaplicar não muda nada.
--   2. SEM DELETE: RLS authenticated SELECT/INSERT/UPDATE, sem DELETE
--      (mesmo padrão das migrações 002–014).
--   3. `porques` é jsonb de strings (no máximo 5, ordem = ordem da
--      pergunta); `setores`, `limites_legais`, `parametros_laudo`,
--      `referencias_cientificas` e `fontes_oficiais` são jsonb com
--      DEFAULT '[]'.
-- ============================================================================

-- --- 1. Colunas novas em `casos` -------------------------------------------

alter table public.casos
  add column if not exists tipo_desvio text
    constraint casos_tipo_desvio_check
    check (tipo_desvio is null or tipo_desvio in (
      'temperatura', 'higiene_pessoal', 'higienizacao', 'controle_pragas',
      'rastreabilidade', 'rotulagem', 'documentacao', 'estrutura',
      'agua', 'residuos', 'fornecedor', 'processo', 'outro'
    ));

alter table public.casos
  add column if not exists criticidade text
    constraint casos_criticidade_check
    check (criticidade is null or criticidade in (
      'baixa', 'media', 'alta', 'critica'
    ));

alter table public.casos
  add column if not exists produto text;

alter table public.casos
  add column if not exists pac_numero text;

alter table public.casos
  add column if not exists pac_titulo text;

alter table public.casos
  add column if not exists norma_slug text;

alter table public.casos
  add column if not exists porques jsonb not null default '[]';

alter table public.casos
  add column if not exists causa_raiz text;

alter table public.casos
  add column if not exists prazo_verificacao date;

create index if not exists casos_tipo_desvio_idx
  on public.casos (tipo_desvio);

-- --- 2. Tabela `verificacoes_eficacia` --------------------------------------
-- resultado: 'eficaz' | 'ineficaz' | 'reincidiu'.
-- `verificado_em` é a data da verificação (YYYY-MM-DD); `por` é quem
-- verificou (texto livre, ex.: e-mail da RT).

create table if not exists public.verificacoes_eficacia (
  id text primary key default gen_random_uuid()::text,
  caso_id text not null references public.casos(id) on delete restrict,
  verificado_em date not null,
  resultado text not null
    constraint verificacoes_eficacia_resultado_check
    check (resultado in ('eficaz', 'ineficaz', 'reincidiu')),
  obs text,
  por text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists verificacoes_eficacia_caso_idx
  on public.verificacoes_eficacia (caso_id);

drop trigger if exists trg_verificacoes_eficacia_atualizado_em
  on public.verificacoes_eficacia;
create trigger trg_verificacoes_eficacia_atualizado_em
  before update on public.verificacoes_eficacia
  for each row execute function public.set_atualizado_em();

-- --- 3. Tabela `perigos` ----------------------------------------------------
-- categoria: 'biologico' | 'quimico' | 'fisico' | 'alergenico'.
-- `limite` dentro de `limites_legais` / `parametros_laudo` é TEXTO
-- qualitativo (ex.: "ausência em 25 g"), nunca número.
-- `referencias_cientificas` nasce [] e permanece [] nesta onda.

create table if not exists public.perigos (
  id text primary key default gen_random_uuid()::text,
  nome text not null,
  categoria text not null
    constraint perigos_categoria_check
    check (categoria in ('biologico', 'quimico', 'fisico', 'alergenico')),
  onde_aparece text,
  setores jsonb not null default '[]',
  limites_legais jsonb not null default '[]',
  parametros_laudo jsonb not null default '[]',
  controles text,
  referencias_cientificas jsonb not null default '[]',
  fontes_oficiais jsonb not null default '[]',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists perigos_categoria_idx
  on public.perigos (categoria);

drop trigger if exists trg_perigos_atualizado_em on public.perigos;
create trigger trg_perigos_atualizado_em
  before update on public.perigos
  for each row execute function public.set_atualizado_em();

-- --- 4. RLS — acesso restrito à RT autenticada (mesmo padrão das
-- migrações 002–014): SELECT / INSERT / UPDATE para authenticated.
-- Sem DELETE em nenhuma das tabelas novas (registro permanente). -----

alter table public.verificacoes_eficacia enable row level security;
alter table public.perigos enable row level security;

drop policy if exists "verificacoes_eficacia_select_authenticated"
  on public.verificacoes_eficacia;
create policy "verificacoes_eficacia_select_authenticated"
  on public.verificacoes_eficacia for select
  to authenticated using (true);

drop policy if exists "verificacoes_eficacia_insert_authenticated"
  on public.verificacoes_eficacia;
create policy "verificacoes_eficacia_insert_authenticated"
  on public.verificacoes_eficacia for insert
  to authenticated with check (true);

drop policy if exists "verificacoes_eficacia_update_authenticated"
  on public.verificacoes_eficacia;
create policy "verificacoes_eficacia_update_authenticated"
  on public.verificacoes_eficacia for update
  to authenticated using (true) with check (true);

drop policy if exists "perigos_select_authenticated"
  on public.perigos;
create policy "perigos_select_authenticated"
  on public.perigos for select
  to authenticated using (true);

drop policy if exists "perigos_insert_authenticated"
  on public.perigos;
create policy "perigos_insert_authenticated"
  on public.perigos for insert
  to authenticated with check (true);

drop policy if exists "perigos_update_authenticated"
  on public.perigos;
create policy "perigos_update_authenticated"
  on public.perigos for update
  to authenticated using (true) with check (true);
