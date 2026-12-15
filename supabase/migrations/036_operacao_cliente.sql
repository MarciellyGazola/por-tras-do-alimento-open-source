-- ============================================================================
-- 036 — Operação do dia a dia do cliente (§75, 11/12/2026)
-- ----------------------------------------------------------------------------
-- NÃO aplicar sem o agente pai conferir no painel do Supabase (só ele
-- aplica; aplicar depois da 035).
--
-- CONTEÚDO:
--   1. Tabela nova `operacao_registros`: coleção única tipada dos
--      registros operacionais que faltavam (auditoria §74 A13–A17) —
--      manipuladores (só metadados/validades; ASO em si é dado de
--      saúde e nunca entra aqui; nenhum CPF), instrumentos e
--      calibração, iscas/armadilhas de pragas, fornecedores
--      homologados, lotes/rastreabilidade, mock recall e contratos
--      recorrentes. Campos específicos em `dados` (JSONB), validados
--      pela lógica pura do app (operacaoLogic.ts).
--   2. Monitor de normas: RDC ANVISA 655/2022 (recolhimento de
--      alimentos; art. 38 revoga a RDC 24/2015; plano em POP art. 4º,
--      comunicação imediata art. 21, relatório inicial 48h arts.
--      22–23), IN MAPA 9/2009 (Listeria em POA prontos p/ consumo —
--      Gabinete do Ministro, vigente na lista oficial do MAPA) e
--      Portaria SDA/MAPA 1.485/2025 (nomenclatura/categoria de POA p/
--      registro no DIPOA; revoga NI DIPOA 6/2014 e 2/2016) como
--      VIGENTES com URL oficial; RDC 56/2012 e RDC 589/2021 (BPA).
--      Conferido em fonte oficial em 11/12/2026 (frente B da §75;
--      relatório normas-75.md). Link direto do DOU da RDC 655 não
--      localizado — URL é o perguntas-e-respostas oficial da ANVISA.
--   3. Perigos: LME de migração específica de BPA = 0,05 mg/kg na
--      ficha `migracao-embalagem-bpa-plasticos` (RDC 56/2012 c/ RDC
--      589/2021; 0,6 é histórico revogado; RDC 854/2024 é metálicos e
--      não altera; Lei 15.566/2026 mamadeiras/bicos/chupetas não muda
--      o LME) + observação atualizada. Append idempotente.
--
-- REGRAS: idempotente (IF NOT EXISTS / DROP POLICY IF EXISTS / ON
-- CONFLICT / guarda NOT EXISTS), sem DELETE. RLS: SELECT/INSERT/UPDATE
-- para authenticated; sem policy de DELETE (desativar = ativo=false).
-- FK estab_id ON DELETE SET NULL (apagar cliente não apaga o histórico
-- operacional). Nenhum dado pessoal ou de cliente real neste arquivo.
-- ============================================================================

begin;

-- --- 1. Tabela `operacao_registros` -----------------------------------------
create table if not exists public.operacao_registros (
  id text primary key,
  estab_id text
    references public.estab(id) on delete set null,
  tipo text not null
    constraint operacao_registros_tipo_check
    check (tipo in (
      'manipulador', 'instrumento', 'isca-pragas', 'fornecedor',
      'lote', 'mock-recall', 'contrato-recorrente'
    )),
  titulo text not null,
  dados jsonb not null default '{}'::jsonb,
  vencimento date,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists operacao_registros_estab_tipo_idx
  on public.operacao_registros (estab_id, tipo);
create index if not exists operacao_registros_vencimento_idx
  on public.operacao_registros (vencimento);

alter table public.operacao_registros enable row level security;

drop policy if exists "operacao_registros_select_authenticated"
  on public.operacao_registros;
create policy "operacao_registros_select_authenticated"
  on public.operacao_registros for select
  to authenticated using (true);

drop policy if exists "operacao_registros_insert_authenticated"
  on public.operacao_registros;
create policy "operacao_registros_insert_authenticated"
  on public.operacao_registros for insert
  to authenticated with check (true);

drop policy if exists "operacao_registros_update_authenticated"
  on public.operacao_registros;
create policy "operacao_registros_update_authenticated"
  on public.operacao_registros for update
  to authenticated using (true) with check (true);

-- Sem policy de DELETE de propósito: registro operacional não se apaga
-- pela aplicação; desativar é ativo=false.

-- --- 2. Monitor de normas (vigentes, fonte oficial §75) ---------------------
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-655-2022', 'https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/certificacao-e-fiscalizacao/perguntas-e-respostas/perguntas-e-respostas-recolhimento-de-alimentos.pdf/@@download/file', 'vigente'),
  ('in-mapa-9-2009', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao', 'vigente'),
  ('portaria-sda-mapa-1485-2025', 'https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=76&data=19/12/2025&captchafield=firstAccess', 'vigente'),
  ('rdc-anvisa-56-2012', 'https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/bisfenol-a', 'vigente'),
  ('rdc-anvisa-589-2021', 'https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/bisfenol-a', 'vigente')
on conflict (norma) do update set
  url_fonte = excluded.url_fonte,
  status = excluded.status;

-- --- 3. Perigos: LME de BPA 0,05 mg/kg (append idempotente) ------------------
update public.perigos
set limites_legais = limites_legais || '[{"parametro": "Migração específica de BPA (bisfenol A) de materiais plásticos em contato com alimentos — LME", "limite": "0,05", "unidade": "mg/kg de simulante", "norma_slug": "rdc-anvisa-56-2012", "norma": "RDC ANVISA nº 56/2012 c/ RDC 589/2021 (lista positiva de monômeros)", "artigo": "Lista positiva — BPA (conferir item na lista consolidada)", "fonte_url": "https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/bisfenol-a", "verificado_em": "2026-12-11", "genealogia": "LME era 0,6 mg/kg e caiu para 0,05 mg/kg pela RDC 589/2021 (internalização GMC 19/2021), confirmado na página oficial da ANVISA sobre BPA (§75). Genealogia: RDC 40/2011 → RDC 56/2012 (proibido em artigos p/ lactentes/<3 anos) → RDC 326/2019 (excluído como aditivo). RDC 854/2024 é de materiais metálicos e NÃO altera este LME. Proibição geral em plásticos é só proposta BR no Mercosul (2025), não vigente. Lei 15.566/2026 proíbe mamadeiras/bicos/chupetas com BPA (DOU 04/12/2026, vigor em 180 dias), sem mexer no LME."}]'::jsonb,
    observacao = '§75: LME de BPA fechado em fonte oficial ANVISA — 0,05 mg/kg (RDC 56/2012 c/ RDC 589/2021; 0,6 é histórico revogado). Migração total 10 mg/dm² / 60 mg/kg já fechada. RDC 854/2024 (metálicos) não altera o LME; proibição geral em plásticos ainda é proposta Mercosul (2025), não vigente; Lei 15.566/2026 (mamadeiras/bicos/chupetas, vigor em 180 dias do DOU 04/12/2026) não muda o LME. Genealogia: RDC 51/2010 (migração), RDC 56/2012 (monômeros), RDC 326/2019 (aditivos, substituiu RDC 17/2008), RDC 52/2010 (corantes), RDC 88/2016 (celulósicos).',
    atualizado_em = now()
where id = 'migracao-embalagem-bpa-plasticos'
  and not exists (
    select 1
    from jsonb_array_elements(limites_legais) as elem
    where elem->>'parametro' like '%Migração específica de BPA%'
  );

-- Observação também atualiza se o limite já tiver entrado (reaplicação).
update public.perigos
set observacao = '§75: LME de BPA fechado em fonte oficial ANVISA — 0,05 mg/kg (RDC 56/2012 c/ RDC 589/2021; 0,6 é histórico revogado). Migração total 10 mg/dm² / 60 mg/kg já fechada. RDC 854/2024 (metálicos) não altera o LME; proibição geral em plásticos ainda é proposta Mercosul (2025), não vigente; Lei 15.566/2026 (mamadeiras/bicos/chupetas, vigor em 180 dias do DOU 04/12/2026) não muda o LME. Genealogia: RDC 51/2010 (migração), RDC 56/2012 (monômeros), RDC 326/2019 (aditivos, substituiu RDC 17/2008), RDC 52/2010 (corantes), RDC 88/2016 (celulósicos).',
    atualizado_em = now()
where id = 'migracao-embalagem-bpa-plasticos'
  and observacao is distinct from '§75: LME de BPA fechado em fonte oficial ANVISA — 0,05 mg/kg (RDC 56/2012 c/ RDC 589/2021; 0,6 é histórico revogado). Migração total 10 mg/dm² / 60 mg/kg já fechada. RDC 854/2024 (metálicos) não altera o LME; proibição geral em plásticos ainda é proposta Mercosul (2025), não vigente; Lei 15.566/2026 (mamadeiras/bicos/chupetas, vigor em 180 dias do DOU 04/12/2026) não muda o LME. Genealogia: RDC 51/2010 (migração), RDC 56/2012 (monômeros), RDC 326/2019 (aditivos, substituiu RDC 17/2008), RDC 52/2010 (corantes), RDC 88/2016 (celulósicos).';

commit;
