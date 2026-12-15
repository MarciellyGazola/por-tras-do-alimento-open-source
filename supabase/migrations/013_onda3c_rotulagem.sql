-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 3C: rotulagem
-- Arquivo: supabase/migrations/013_onda3c_rotulagem.sql
-- Referência: docs/CONTRATO.md (v1.5 — §3 regras 7 e 10; §7 `insumos`,
-- `produtos`; §8) + docs/PLANO-ONDA3.md §3.3 (Onda 3C — rotulagem) +
-- docs/DECISOES-ONDA2.md §29 (Q1, Q4, Q5, Q6, Q13).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 009 (depende das tabelas public.insumos
--   e public.produtos, da tabela public.monitor e da função
--   public.set_atualizado_em()).
--
-- CONTEÚDO:
--   - `insumos`: 12 colunas nut_* (numeric, nullable — null = dado
--     ausente na fonte, nunca 0 inventado) + `alergenicos` (text[],
--     Anexo III da RDC 727/2022) + `contem_gluten` (boolean — Lei
--     10.674/2003) + `lactose_mg_por_100g` (numeric — RDC 727/2022,
--     art. 18). A nutrição por 100 g alimenta a tabela nutricional
--     (RDC 429/2020 + IN 75/2020); os valores de referência vivem em
--     app/src/services/dadosRotulagem.ts (TACO 4ª ed., 2011).
--   - `produtos`: `registro_sim` (text — carimbo/registro do SIM,
--     Q6; texto livre informado pela RT; null até ela preencher).
--   - Tabela nova `produto_rotulos`: snapshot do rótulo calculado
--     pela tela (rotulagemLogic.ts) — o banco só persiste, nunca
--     recalcula (CONTRATO §3 regra 10). Status 'rascunho' |
--     'revisado' | 'aprovado'; 'aprovado' exige aprovado_por /
--     aprovado_em (regra da aplicação — mesma das respostas do SIM).
--   - Registro no `monitor` (status 'a conferir', ON CONFLICT DO
--     NOTHING): RDC 429/2020, IN 75/2020 e Lei 10.674/2003 — as 3
--     normas de base da rotulagem. As 3 ALTERADORAS da RDC 429/2020
--     (RDC 729/2022, RDC 819/2023 e Res. 976/2025) NÃO ganham registro
--     próprio aqui — o agente pai trata essas separadamente; elas
--     aparecem só no comentário do registro da RDC 429/2020, como as
--     alteradoras incorporadas ao texto consolidado. A RDC 460/2020
--     também alterou a RDC 429/2020 e foi REVOGADA POR INTEIRO pela
--     Res. 976/2025 (art. 56, XV) — mas as alterações já incorporadas
--     à RDC 429/2020 continuam no texto consolidado (art. 5º §9º,
--     art. 7º §2º, art. 8º §6º, art. 12 §5º I–II, art. 24 §1º), assim
--     como o item 19 do Anexo XVI da IN 75/2020 por ela incluído
--     (correção da revisão de normas, 10/12/2026).
--   - ACOMPANHAMENTO (Rodada 6, 10/12/2026): 3 consultas públicas
--     registradas no `monitor` com status 'a conferir' — NÃO são
--     normas vigentes e NÃO mudam o status de nenhuma norma:
--       * CP Anvisa 1.358/2025 — minuta de revisão da rotulagem
--         nutricional (RDC 429/2020 + IN 75/2020);
--       * CP Anvisa 1.362/2025 — minuta de BPF/APPCC/POP (revisão da
--         RDC 275/2002). CORREÇÃO: não é rotulagem nutricional — a
--         CP 1.362 trata de boas práticas, não de rótulo;
--       * CP Anvisa 1.400/2026 — minuta de revisão da RDC 727/2022
--         (rotulagem GERAL: DQI, QR code, irradiados) — também não é
--         a revisão nutricional (429/75).
--     Os slugs começam com `cp-anvisa-` para deixar claro que é
--     consulta pública em acompanhamento, não norma vigente.
--
-- REGRAS:
--   1. Sem política de DELETE em `produto_rotulos`: rótulo é registro
--      de trabalho da RT — tirar um rótulo de uso é gerar outro
--      (rascunho), não apagar a linha. Sem novas policies em
--      `insumos`/`produtos`/`monitor`: o RLS já existe (migrações
--      003, 004 e 009) e não muda — só colunas são acrescentadas.
--   2. Idempotente: cada ALTER usa `if not exists`; a tabela nova
--      usa `if not exists`; os registros no `monitor` usam
--      `ON CONFLICT (norma) DO NOTHING`.
--   3. Nenhum dado real de cliente é semeado aqui: sem INSERT de
--      insumo, produto ou rótulo — só os registros no `monitor`,
--      que são dados públicos de legislação / acompanhamento.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. `insumos`: nutrição por 100 g + alergênicos + glúten + lactose
--    CONTRATO §3 regra 10 + PLANO-ONDA3 §3.3 + DECISOES-ONDA2 §29
--    (Q4/Q5). `nut_*` numeric sem precisão fixa (os valores vão de
--    0,1 mg a 39.943 mg de sódio); null = dado ausente na fonte.
--    `alergenicos` NOT NULL DEFAULT '{}' (array vazio = nenhum
--    alergênico declarado); `contem_gluten` e `lactose_mg_por_100g`
--    aceitam null (não declarado).
-- ----------------------------------------------------------------------------
alter table public.insumos
  add column if not exists nut_energia_kcal numeric,
  add column if not exists nut_carboidratos numeric,
  add column if not exists nut_acucares_totais numeric,
  add column if not exists nut_acucares_adicionados numeric,
  add column if not exists nut_proteinas numeric,
  add column if not exists nut_gorduras_totais numeric,
  add column if not exists nut_gorduras_saturadas numeric,
  add column if not exists nut_gorduras_trans numeric,
  add column if not exists nut_fibra numeric,
  add column if not exists nut_sodio_mg numeric,
  add column if not exists nut_umidade numeric,
  add column if not exists nut_calcio_mg numeric,
  add column if not exists alergenicos text[] not null default '{}',
  add column if not exists contem_gluten boolean,
  add column if not exists lactose_mg_por_100g numeric;

-- ----------------------------------------------------------------------------
-- 2. `produtos`: registro do SIM (Q6) + subtipo da linguiça (3C)
--    Carimbo/registro do SIM — texto livre informado pela RT; null
--    até ela preencher. Vai para o rótulo.
--    Subtipo da linguiça (frescal/cozida/dessecada) — os limites
--    centesimais do RTIQ (IN MAPA 4/2000, Anexo III) dependem dele;
--    null até ela informar (sem subtipo não há validação centesimal).
-- ----------------------------------------------------------------------------
alter table public.produtos
  add column if not exists registro_sim text,
  add column if not exists linguica_subtipo text
    constraint produtos_linguica_subtipo_check
    check (linguica_subtipo in ('frescal', 'cozida', 'dessecada'));

-- ----------------------------------------------------------------------------
-- 3. Tabela: produto_rotulos (snapshot do rótulo calculado pela tela)
--    CONTRATO §3 regra 10 (cálculo determinístico em código, nunca
--    por IA — o banco só guarda o snapshot) + §29 (Q1/Q13: nada é
--    "aprovado" sem a RT). `tabela_nutricional` e `lupa` são jsonb
--    (o JSON passa direto no mapper); `instrucoes_preparo` é jsonb
--    (array de strings — RDC 727/2022, art. 34 e Anexo IV) ou null
--    quando não se aplica. `produto_id` com ON DELETE CASCADE: o
--    rótulo pertence à ficha; sem ficha, sem rótulo.
-- ----------------------------------------------------------------------------
create table if not exists public.produto_rotulos (
  id text primary key default gen_random_uuid()::text,
  produto_id text not null references public.produtos(id) on delete cascade,
  porcao_gramas numeric,
  porcao_origem text
    constraint produto_rotulos_porcao_origem_check
    check (porcao_origem in ('anexo-v', 'manual')),
  porcao_item text,
  tabela_nutricional jsonb,
  lupa jsonb,
  ingredientes_texto text,
  advertencias_texto text,
  instrucoes_preparo jsonb,
  status text not null default 'rascunho'
    constraint produto_rotulos_status_check
    check (status in ('rascunho', 'revisado', 'aprovado')),
  aprovado_por text,
  aprovado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists produto_rotulos_produto_id_idx
  on public.produto_rotulos (produto_id);

drop trigger if exists trg_produto_rotulos_atualizado_em on public.produto_rotulos;
create trigger trg_produto_rotulos_atualizado_em
  before update on public.produto_rotulos
  for each row execute function public.set_atualizado_em();

alter table public.produto_rotulos enable row level security;

drop policy if exists "produto_rotulos_select_authenticated" on public.produto_rotulos;
create policy "produto_rotulos_select_authenticated"
  on public.produto_rotulos for select to authenticated using (true);

drop policy if exists "produto_rotulos_insert_authenticated" on public.produto_rotulos;
create policy "produto_rotulos_insert_authenticated"
  on public.produto_rotulos for insert to authenticated with check (true);

drop policy if exists "produto_rotulos_update_authenticated" on public.produto_rotulos;
create policy "produto_rotulos_update_authenticated"
  on public.produto_rotulos for update to authenticated using (true) with check (true);

-- Sem política de DELETE, por desenho (ver regra 1 do cabeçalho).

-- ----------------------------------------------------------------------------
-- 4. Registro das 3 normas de base da rotulagem no monitor (Rodada 5,
--    Q1; DECISOES-ONDA2 §29)
--    Status 'a conferir' — o status 'vigente' continua sendo decisão
--    da RT pela tela de Legislação (CONTRATO §3 regras 7 e 9: nenhuma
--    norma vira vigente sem conferência e aprovação dela).
--    As 3 alteradoras da RDC 429/2020 (RDC 729/2022, RDC 819/2023 e
--    Res. 976/2025) NÃO ganham registro próprio — o agente pai trata
--    essas separadamente. A RDC 460/2020 também alterou a RDC
--    429/2020 e foi revogada POR INTEIRO pela Res. 976/2025 (art. 56,
--    XV) — mas as alterações já incorporadas à RDC 429/2020 continuam
--    no texto consolidado (correção da revisão de normas, 10/12/2026).
-- ----------------------------------------------------------------------------

-- RDC Anvisa nº 429/2020 — rotulagem nutricional dos alimentos
-- embalados. Texto CONSOLIDADO (não o texto-base de 2020), conferido
-- em 10/12/2026 em anvisalegis; alteradoras incorporadas ao
-- consolidado: RDC 729/2022, RDC 819/2023 e Res. 976/2025.
insert into public.monitor (norma, url_fonte, status)
values (
  'rdc-anvisa-429-2020',
  'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RDC&numeroAto=00000429&seqAto=000&valorAno=2020&orgao=RDC%2FDC%2FANVISA%2FMS&cod_modulo=310&cod_menu=9431',
  'a conferir'
)
on conflict (norma) do nothing;

-- IN Anvisa nº 75/2020 — requisitos técnicos para declaração da
-- rotulagem nutricional dos alimentos embalados (DOU 09/10/2020,
-- Ed. 195, Seção 1, p. 113; em vigor desde 09/10/2022).
insert into public.monitor (norma, url_fonte, status)
values (
  'in-anvisa-75-2020',
  'https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-75-de-8-de-outubro-de-2020-282071143',
  'a conferir'
)
on conflict (norma) do nothing;

-- Lei nº 10.674/2003 — "contém Glúten" ou "não contém Glúten"
-- (art. 1º). Texto conferido em 10/12/2026 no Planalto.
insert into public.monitor (norma, url_fonte, status)
values (
  'lei-10674-2003',
  'https://www.planalto.gov.br/ccivil_03/leis/2003/l10.674.htm',
  'a conferir'
)
on conflict (norma) do nothing;

-- ----------------------------------------------------------------------------
-- 5. ACOMPANHAMENTO — consultas públicas (Rodada 6, 10/12/2026)
--    Estes 3 registros NÃO são normas vigentes e NÃO mudam o status
--    de nenhuma norma: são itens de acompanhamento, com status
--    'a conferir' e slug com prefixo `cp-anvisa-` para deixar claro
--    que é consulta pública. A verificação diária (CONTRATO §3
--    regra 9) os acompanha como as demais fontes; qualquer mudança
--    de status continua exigindo aprovação da RT.
-- ----------------------------------------------------------------------------

-- CP Anvisa nº 1.358, de 31/10/2025 (DOU) — proposta de revisão da
-- regulamentação sobre rotulagem nutricional de alimentos embalados
-- (revisão integral e consolidação da RDC 429/2020 e da IN 75/2020;
-- processo 25351.919438/2023-17; tema 3.25 da Agenda Regulatória).
-- Prazo de 120 dias para comentários, a partir de 7 dias após a
-- publicação no DOU. Texto da CP conferido em 10/12/2026 no DOU.
insert into public.monitor (norma, url_fonte, status)
values (
  'cp-anvisa-1358-2025-rotulagem-nutricional',
  'https://www.in.gov.br/en/web/dou/-/consulta-publica-n-1.358-de-31-de-outubro-de-2025-666145289',
  'a conferir'
)
on conflict (norma) do nothing;

-- CP Anvisa nº 1.362, de 11/12/2025 (DOU 16/12/2025, Seção 1,
-- p. 184) — minuta de Resolução sobre requisitos de Boas Práticas,
-- APPCC e POP na cadeia produtiva de alimentos (revisão da RDC
-- 275/2002; processo 25351.907256/2019-17). CORREÇÃO (Rodada 6):
-- esta CP NÃO é de rotulagem nutricional — trata de BPF/APPCC/POP;
-- entra no acompanhamento porque a revisão da base de BPF afeta o
-- trabalho da RT, não porque revise rótulo. URL oficial: notícia
-- da Anvisa sobre os diálogos setoriais das CPs 1.362–1.368/2025
-- (o texto da CP está no portal Participa + Brasil).
insert into public.monitor (norma, url_fonte, status)
values (
  'cp-anvisa-1362-2025-bpf-appcc-pop',
  'https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-promove-dialogos-setoriais-sobre-propostas-regulatorias-de-boas-praticas-de-fabricacao-de-alimentos',
  'a conferir'
)
on conflict (norma) do nothing;

-- CP Anvisa nº 1.400/2026 — proposta de alteração da RDC 727/2022
-- (rotulagem GERAL de alimentos embalados): declaração quantitativa
-- de ingredientes (DQI), uso de QR code para informações
-- complementares e rotulagem de alimentos irradiados. Aberta em
-- 20/07/2026, comentários até 19/10/2026. CORREÇÃO (Rodada 6):
-- esta CP revisa a RDC 727/2022 (rotulagem geral), NÃO a RDC
-- 429/2020 + IN 75/2020 (rotulagem nutricional — essa é a CP
-- 1.358/2025, acima). URL: portal oficial Participa + Brasil, onde
-- a CP é publicada (o texto da CP está no portal).
insert into public.monitor (norma, url_fonte, status)
values (
  'cp-anvisa-1400-2026-rdc-727-2022',
  'https://www.gov.br/participamaisbrasil/consultas-publicas',
  'a conferir'
)
on conflict (norma) do nothing;
