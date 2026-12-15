-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 3A: ficha técnica do produto
-- Arquivo: supabase/migrations/009_onda3a_ficha_tecnica.sql
-- Referência: docs/CONTRATO.md (v1.5 — §3 regra 10; §7 `insumos`,
-- `produtos`) + docs/PLANO-ONDA3.md §3.1 (Onda 3A — ficha técnica) +
-- docs/DECISOES-ONDA2.md §29 (Rodada 5, Q1–Q4).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS das migrações 002–008 (depende da tabela public.estab
--   e da função public.set_atualizado_em() criadas no schema base).
--
-- CONTEÚDO:
--   - `insumos`: cadastro de ingredientes com custo unitário e fonte
--     nutricional (TBCA/USP é o padrão — Rodada 5, Q4; TACO/UNICAMP é
--     a alternativa; ficha do fornecedor para ingredientes
--     industrializados/compostos). `estab_id` é nullable: o insumo
--     pode ser genérico da RT, sem cliente vinculado.
--   - `produtos`: fichas técnicas do cliente — nome, descrição,
--     rendimento (peso final / nº de porções), unidade do rendimento
--     e status (`rascunho`/`final`/`arquivada`).
--   - `produto_insumos`: composição da ficha — quantidade bruta,
--     quantidade líquida e fator de correção (FC = bruta ÷ líquida,
--     ≥ 1). O custo usa a quantidade BRUTA (Rodada 5, Q2/Q3 —
--     CORREÇÃO CRÍTICA: usar a líquida subestima o CMV); o cálculo
--     vive em app/src/services/fichaTecnicaLogic.ts, NÃO nesta
--     migração. A fonte nutricional de cada ingrediente vem do
--     insumo — não é digitada na ficha (CONTRATO §3 regra 10).
--   - Registro da RDC ANVISA 727/2022 no `monitor` (Rodada 5, Q1):
--     consolida a RDC 26/2015 (verificado no texto da RDC + Q&A
--     Anvisa 6ª ed., 13/05/2024). URL oficial do DOU verificada em
--     10/12/2026. Status 'a conferir' — 'vigente' continua sendo
--     decisão da RT pela tela de Legislação.
--
-- REGRAS:
--   1. Sem política de DELETE nas três tabelas: ficha técnica é
--      registro de trabalho da RT — tirar um insumo/produto de uso é
--      arquivar (`produtos.status = 'arquivada'`), não apagar a linha.
--   2. FC é fórmula de gestão, sem norma (CONTRATO §3 regra 10):
--      a fórmula vive em app/src/services/fichaTecnicaLogic.ts e
--      tem suíte de testes determinísticos; o banco só guarda o
--      valor e impõe as invariantes (líquida > 0, bruta ≥ líquida,
--      FC ≥ 1).
--   3. Nenhum dado real de cliente é semeado aqui: sem INSERT de
--      insumo, produto ou composição — só o registro da norma no
--      `monitor`, que é dado público de legislação.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela: insumos (ingredientes com custo e fonte nutricional)
--    CONTRATO §3 regra 10 + PLANO-ONDA3 §3.1.
--    `estab_id` nullable — insumo genérico da RT (sem cliente).
--    `fonte_nutricional`: 'tbca' (TBCA/USP, padrão — Rodada 5, Q4) |
--    'taco' (TACO/UNICAMP) | 'fornecedor' (ficha do fornecedor) |
--    'outra'. `fonte_detalhe` guarda a versão da tabela ou a
--    identificação da ficha do fornecedor.
-- ----------------------------------------------------------------------------
create table if not exists public.insumos (
  id text primary key default gen_random_uuid()::text,
  estab_id text references public.estab(id) on delete restrict,
  nome text not null,
  unidade text not null
    constraint insumos_unidade_check
    check (unidade in ('g', 'ml', 'un')),
  custo_unitario numeric(12, 4) not null
    constraint insumos_custo_unitario_check
    check (custo_unitario >= 0),
  fornecedor text,
  fonte_nutricional text not null
    constraint insumos_fonte_nutricional_check
    check (fonte_nutricional in ('tbca', 'taco', 'fornecedor', 'outra')),
  fonte_detalhe text,
  categoria text
    constraint insumos_categoria_check
    check (categoria in ('carne', 'sal', 'gordura', 'agua', 'proteina',
      'acucar', 'plasma', 'aditivo', 'aroma', 'especiaria', 'condimento',
      'cms', 'outra')),
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists insumos_estab_id_idx
  on public.insumos (estab_id);

drop trigger if exists trg_insumos_atualizado_em on public.insumos;
create trigger trg_insumos_atualizado_em
  before update on public.insumos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 2. Tabela: produtos (fichas técnicas)
--    CONTRATO §7 `produtos` + PLANO-ONDA3 §3.1.
--    `rendimento`: peso final / nº de porções; `unidade_rendimento`
--    diz o que o rendimento mede (ex.: 'g', 'kg', 'porções').
--    `status`: 'rascunho' | 'final' | 'arquivada' — arquivar nunca
--    apaga a ficha (ver regra 1 do cabeçalho).
-- ----------------------------------------------------------------------------
create table if not exists public.produtos (
  id text primary key default gen_random_uuid()::text,
  estab_id text not null references public.estab(id) on delete restrict,
  nome text not null,
  tipo_produto text
    constraint produtos_tipo_produto_check
    check (tipo_produto in ('linguica', 'outro')),
  descricao text,
  rendimento numeric(12, 3),
  unidade_rendimento text,
  status text not null default 'rascunho'
    constraint produtos_status_check
    check (status in ('rascunho', 'final', 'arquivada')),
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists produtos_estab_id_idx
  on public.produtos (estab_id);

drop trigger if exists trg_produtos_atualizado_em on public.produtos;
create trigger trg_produtos_atualizado_em
  before update on public.produtos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 3. Tabela: produto_insumos (composição da ficha técnica)
--    PLANO-ONDA3 §3.1 + DECISOES-ONDA2 §29 (Rodada 5, Q2/Q3).
--    `quantidade_bruta`: o que entra (o que se compra/pesa);
--    `quantidade_liquida`: o que sobra após o pré-preparo;
--    `fator_correcao` = bruta ÷ líquida (≥ 1). O custo da ficha usa
--    a quantidade BRUTA (ver fichaTecnicaLogic.custoIngredientes).
--    `produto_id` apaga em cascata com a ficha; `insumo_id` é
--    restrict — insumo em uso numa ficha não é apagado.
-- ----------------------------------------------------------------------------
create table if not exists public.produto_insumos (
  id text primary key default gen_random_uuid()::text,
  produto_id text not null references public.produtos(id) on delete cascade,
  insumo_id text not null references public.insumos(id) on delete restrict,
  quantidade_bruta numeric(12, 3) not null
    constraint produto_insumos_quantidade_bruta_check
    check (quantidade_bruta > 0),
  quantidade_liquida numeric(12, 3) not null
    constraint produto_insumos_quantidade_liquida_check
    check (quantidade_liquida > 0),
  fator_correcao numeric(8, 4) not null
    constraint produto_insumos_fator_correcao_check
    check (fator_correcao >= 1),
  ordem integer not null default 0,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint produto_insumos_bruta_maior_liquida_check
    check (quantidade_bruta >= quantidade_liquida)
);

create index if not exists produto_insumos_produto_id_idx
  on public.produto_insumos (produto_id);

create index if not exists produto_insumos_insumo_id_idx
  on public.produto_insumos (insumo_id);

drop trigger if exists trg_produto_insumos_atualizado_em on public.produto_insumos;
create trigger trg_produto_insumos_atualizado_em
  before update on public.produto_insumos
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 4. RLS — acesso restrito à RT autenticada (mesmo padrão do schema base
--    e das migrações 003/004/005/006/007)
--    SELECT / INSERT / UPDATE para authenticated. Sem DELETE (registro
--    de trabalho da RT — ver regra 1 do cabeçalho).
-- ----------------------------------------------------------------------------
alter table public.insumos enable row level security;
alter table public.produtos enable row level security;
alter table public.produto_insumos enable row level security;

-- insumos
drop policy if exists "insumos_select_authenticated" on public.insumos;
create policy "insumos_select_authenticated"
  on public.insumos for select to authenticated using (true);

drop policy if exists "insumos_insert_authenticated" on public.insumos;
create policy "insumos_insert_authenticated"
  on public.insumos for insert to authenticated with check (true);

drop policy if exists "insumos_update_authenticated" on public.insumos;
create policy "insumos_update_authenticated"
  on public.insumos for update to authenticated using (true) with check (true);

-- produtos
drop policy if exists "produtos_select_authenticated" on public.produtos;
create policy "produtos_select_authenticated"
  on public.produtos for select to authenticated using (true);

drop policy if exists "produtos_insert_authenticated" on public.produtos;
create policy "produtos_insert_authenticated"
  on public.produtos for insert to authenticated with check (true);

drop policy if exists "produtos_update_authenticated" on public.produtos;
create policy "produtos_update_authenticated"
  on public.produtos for update to authenticated using (true) with check (true);

-- produto_insumos
drop policy if exists "produto_insumos_select_authenticated" on public.produto_insumos;
create policy "produto_insumos_select_authenticated"
  on public.produto_insumos for select to authenticated using (true);

drop policy if exists "produto_insumos_insert_authenticated" on public.produto_insumos;
create policy "produto_insumos_insert_authenticated"
  on public.produto_insumos for insert to authenticated with check (true);

drop policy if exists "produto_insumos_update_authenticated" on public.produto_insumos;
create policy "produto_insumos_update_authenticated"
  on public.produto_insumos for update to authenticated using (true) with check (true);

-- ----------------------------------------------------------------------------
-- 5. Registro da RDC ANVISA 727/2022 no monitor (Rodada 5, Q1)
--    DOU nº 126, 06/07/2022, em vigor 01/09/2022; consolida a
--    RDC 26/2015 (texto da RDC + Documento de Perguntas e Respostas
--    da Anvisa, 6ª ed., 13/05/2024). URL oficial verificada em
--    10/12/2026. Status 'a conferir' — o status 'vigente' continua
--    sendo decisão da RT pela tela de Legislação (CONTRATO §3
--    regras 7 e 9: nenhuma norma vira vigente sem conferência e
--    aprovação dela).
-- ----------------------------------------------------------------------------
insert into public.monitor (norma, url_fonte, status)
values (
  'rdc-anvisa-727-2022',
  'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279',
  'a conferir'
)
on conflict (norma) do nothing;
