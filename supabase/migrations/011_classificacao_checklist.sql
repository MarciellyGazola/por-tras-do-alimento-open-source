-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda classificação: revisão de
-- classificação do checklist + checklist por setor + auditoria do "tem"
-- Arquivo: supabase/migrations/011_classificacao_checklist.sql
-- Referência: docs/CONTRATO.md (v1.5 — §3 regra 1; §7 `checklist`) +
-- docs/PLANO-ONDA3.md §4 (follow-through Onda 2 — classificação de
-- checklist por conteúdo) + docs/DECISOES-ONDA2.md §29 (Rodada 5, Q7/Q8).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 010 (depende das tabelas public.estab e
--   public.anexos e da função public.set_atualizado_em()).
--
-- CONTEÚDO:
--   - `revisao_classificacao`: fila de "a revisar" da regra 1 do §3.
--     Quando a leitura do conteúdo não marca o "tem" sozinha — falha em
--     qualquer uma das 4 checagens, confiança abaixo do limiar, ou
--     documento sem item correspondente — o arquivo vai para esta fila
--     com a classificação sugerida e o trecho lido, e a Marci decide
--     com um clique (aceitar marca "Tem (confirmado pela RT)";
--     rejeitar só registra a decisão). O registro é permanente: sem
--     DELETE, como `exigencias`/`respostas` (migração 002).
--   - `checklist_setor`: extras por ramo do checklist (base de 18 itens
--     + extras por ramo, CONTRATO §3 regra 1 e §7 `CAT_DOCS`). Cada
--     extra entra como 'a_conferir' até a Marci confirmar, e só entra
--     vindo de norma específica conferida na fonte oficial — por isso
--     esta migração NÃO semeia nenhuma linha aqui.
--   - `checklist`: colunas de auditoria do "tem" (CONTRATO §3 regra 1):
--     `origem_tem` ('automatico' | 'confirmado_rt') distingue
--     "Tem (automático)" de "Tem (confirmado pela RT)"; `tem_em` é
--     quando o "tem" foi marcado; `tem_arquivo_id` é o arquivo de
--     origem. As três só têm valor enquanto o status é 'tem'.
--
-- REGRAS:
--   1. Sem política de DELETE nas duas tabelas novas: a revisão é
--      registro permanente de decisão da RT (aceitar/rejeitar fica
--      guardado com quem decidiu e quando).
--   2. Idempotente: `create table if not exists`, `add column if not
--      exists`, policies com `drop policy if exists`, triggers com
--      `drop trigger if exists`, índices com `if not exists`.
--   3. Nenhum dado real de cliente é semeado aqui: sem INSERT em
--      `revisao_classificacao` (o seed demo vive em
--      app/src/services/demoData.ts, com dado fictício) e sem INSERT
--      em `checklist_setor` (nenhum extra por ramo foi conferido
--      norma a norma em fonte oficial até agora).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela: revisao_classificacao (fila de "a revisar")
--    CONTRATO §3 regra 1 (reescrita na Rodada 2, 09/12/2026) + PLANO-ONDA3
--    §4. `estab_id` é restrict — a revisão pertence ao cliente e não
--    sobrevive sem ele; `anexo_id` é set null — o arquivo pode sair
--    sem apagar o registro da decisão. `classificacao_sugerida` é a
--    chave do item do checklist (ex.: 'manual_bpf'); null quando o
--    documento não bateu com nenhum item. `confianca` é 0–1 (limiar
--    ≥ 0,90, DECISOES-ONDA2 §29, Q7); null quando a leitura não
--    pontuou (ex.: sem leitura possível). `motivo` registra por que
--    foi para a fila (ex.: 'confianca_baixa'). `fonte_leitura` diz
--    de onde veio a leitura: 'local' (PDF nativo no navegador, sem
--    envio de dado) ou 'gemini' (visão por IA — só com dado
--    anonimizado e só após a cláusula LGPD assinada, portão (d)).
--    `status` é 'pendente' até a RT decidir; aceitar exige
--    `classificacao_sugerida` preenchida (o app barra aceitar sem
--    item escolhido) e marca o checklist como "Tem (confirmado pela
--    RT)" — ver app/src/services/repository.ts `decidirRevisao`.
-- ----------------------------------------------------------------------------
create table if not exists public.revisao_classificacao (
  id text primary key default gen_random_uuid()::text,
  estab_id text not null references public.estab(id) on delete restrict,
  anexo_id text references public.anexos(id) on delete set null,
  classificacao_sugerida text,
  confianca numeric(3, 2),
  trecho_lido text,
  motivo text not null,
  fonte_leitura text not null
    constraint revisao_classificacao_fonte_leitura_check
    check (fonte_leitura in ('local', 'gemini')),
  status text not null default 'pendente'
    constraint revisao_classificacao_status_check
    check (status in ('pendente', 'aceito', 'rejeitado')),
  decidido_por text,
  decidido_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists revisao_classificacao_estab_id_status_idx
  on public.revisao_classificacao (estab_id, status);

drop trigger if exists trg_revisao_classificacao_atualizado_em
  on public.revisao_classificacao;
create trigger trg_revisao_classificacao_atualizado_em
  before update on public.revisao_classificacao
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 2. Tabela: checklist_setor (extras por ramo do checklist)
--    CONTRATO §3 regra 1 e §7 `CAT_DOCS` + PLANO-ONDA3 §4. A base é de
--    18 itens + extras por ramo; cada extra precisa vir de norma
--    específica, conferida na fonte oficial (`norma_slug` aponta para
--    a norma no `monitor`), e entra como 'a_conferir' até a Marci
--    confirmar. `segmento` é o ramo do cliente (ex.: o `segmento` do
--    `estab`); `checklist_key` é a chave do item extra. A dupla
--    (segmento, checklist_key) é única — o mesmo item extra não se
--    repete no mesmo ramo. Sem seed: nenhum extra foi conferido
--    norma a norma em fonte oficial até agora (ver regra 3 do
--    cabeçalho).
-- ----------------------------------------------------------------------------
create table if not exists public.checklist_setor (
  id text primary key default gen_random_uuid()::text,
  segmento text not null,
  checklist_key text not null,
  norma_slug text,
  status text not null default 'a_conferir'
    constraint checklist_setor_status_check
    check (status in ('a_conferir', 'confirmado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint checklist_setor_segmento_key_unique
    unique (segmento, checklist_key)
);

create index if not exists checklist_setor_segmento_idx
  on public.checklist_setor (segmento);

drop trigger if exists trg_checklist_setor_atualizado_em
  on public.checklist_setor;
create trigger trg_checklist_setor_atualizado_em
  before update on public.checklist_setor
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 3. `checklist`: colunas de auditoria do "tem" (CONTRATO §3 regra 1)
--    `origem_tem`: 'automatico' = "Tem (automático)" (o sistema marcou
--    sozinho após as 4 checagens) | 'confirmado_rt' = "Tem (confirmado
--    pela RT)" (marcação manual no painel ou aceite na fila de
--    revisão). `tem_em`: quando o "tem" foi marcado. `tem_arquivo_id`:
--    o arquivo de origem (id em `anexos`, sem FK para não travar a
--    exclusão de anexo — o registro da auditoria sobrevive ao arquivo).
--    As três só têm valor enquanto o status é 'tem' — ver
--    app/src/services/repository.ts `saveChecklistItem`: ao sair de
--    'tem' elas são zeradas; ao atualizar um item que já era 'tem'
--    sem informar os campos, os valores atuais são preservados.
-- ----------------------------------------------------------------------------
alter table public.checklist
  add column if not exists origem_tem text
    constraint checklist_origem_tem_check
    check (origem_tem in ('automatico', 'confirmado_rt')),
  add column if not exists tem_em timestamptz,
  add column if not exists tem_arquivo_id text;

-- ----------------------------------------------------------------------------
-- 4. RLS — acesso restrito à RT autenticada (mesmo padrão do schema base
--    e das migrações 003/004/005/006/007/009)
--    SELECT / INSERT / UPDATE para authenticated. Sem DELETE (registro
--    permanente — ver regra 1 do cabeçalho).
-- ----------------------------------------------------------------------------
alter table public.revisao_classificacao enable row level security;
alter table public.checklist_setor enable row level security;

-- revisao_classificacao
drop policy if exists "revisao_classificacao_select_authenticated"
  on public.revisao_classificacao;
create policy "revisao_classificacao_select_authenticated"
  on public.revisao_classificacao for select to authenticated using (true);

drop policy if exists "revisao_classificacao_insert_authenticated"
  on public.revisao_classificacao;
create policy "revisao_classificacao_insert_authenticated"
  on public.revisao_classificacao for insert to authenticated with check (true);

drop policy if exists "revisao_classificacao_update_authenticated"
  on public.revisao_classificacao;
create policy "revisao_classificacao_update_authenticated"
  on public.revisao_classificacao for update to authenticated using (true) with check (true);

-- checklist_setor
drop policy if exists "checklist_setor_select_authenticated"
  on public.checklist_setor;
create policy "checklist_setor_select_authenticated"
  on public.checklist_setor for select to authenticated using (true);

drop policy if exists "checklist_setor_insert_authenticated"
  on public.checklist_setor;
create policy "checklist_setor_insert_authenticated"
  on public.checklist_setor for insert to authenticated with check (true);

drop policy if exists "checklist_setor_update_authenticated"
  on public.checklist_setor;
create policy "checklist_setor_update_authenticated"
  on public.checklist_setor for update to authenticated using (true) with check (true);
