-- ============================================================================
-- 050 — §91 catálogo nível 3 + RTIQ (produtos_padrao)
-- ----------------------------------------------------------------------------
-- NÃO aplicar sem checkpoint do coordenador (snapshot → aplicar →
-- verificar) e relay. A camada nível 3 é derivada no app
-- (catalogoNivel3Logic.ts) a partir da curadoria §60: RTIQ aplicável
-- confirmado × quarentena, jurisdição SIF/SIE/SIM e temas de PAC por
-- categoria. Estas colunas só preparam a persistência futura da
-- curadoria nível 3 — nascem NULL/vazias, sem backfill inventado:
-- linha sem curadoria nível 3 gravada continua derivada no app e
-- quarentena nunca vira fato por migração.
-- Idempotente, sem DELETE, RLS inalterada (só SELECT p/ authenticated,
-- escrita só via migração — §60). Nenhum dado pessoal neste arquivo.
-- Base: RIISPOA art. 273 (RTIQ) e art. 74 (PAC); Lei nº 7.889/1989
-- art. 4º (competência SIF/SIE/SIM) — conferido 2026-12-11.
-- ============================================================================

begin;

alter table public.produtos_padrao
  add column if not exists rtiq_status text,
  add column if not exists pac_temas jsonb not null default '[]'::jsonb,
  add column if not exists jurisdicao_esfera text,
  add column if not exists jurisdicao_obs text;

-- §93 (relay Gemini): jurisdição com domínio fechado, não texto
-- livre solto. jurisdicao_esfera = esfera normativa do RTIQ de
-- REFERÊNCIA da linha (não o serviço de inspeção do cliente, que
-- pode ser múltiplo: SIF/SIE/SIM/vigilância conforme âmbito de
-- comércio — Lei 7.889/1989 art. 4º). NULL = ainda não curado:
-- a UI mostra "A conferir", nunca "Conforme"/"Não se aplica".
alter table public.produtos_padrao
  drop constraint if exists produtos_padrao_jurisdicao_esfera_check;
alter table public.produtos_padrao
  add constraint produtos_padrao_jurisdicao_esfera_check
  check (
    jurisdicao_esfera is null
    or jurisdicao_esfera in (
      'federal-mapa', 'estadual', 'municipal',
      'vigilancia-sanitaria', 'multipla'
    )
  );

alter table public.produtos_padrao
  drop constraint if exists produtos_padrao_rtiq_status_check;
alter table public.produtos_padrao
  add constraint produtos_padrao_rtiq_status_check
  check (
    rtiq_status is null
    or rtiq_status in ('confirmado', 'quarentena', 'sem-rtiq-parametros')
  );

comment on column public.produtos_padrao.rtiq_status is
  '§91 nível 3: confirmado | quarentena | sem-rtiq-parametros; null = ainda derivado no app (catalogoNivel3Logic.ts), nunca fato cobrado.';
comment on column public.produtos_padrao.pac_temas is
  '§91 nível 3: temas de PAC ligados (vocabulário pacTemas dos perigos); PAC é termo do MAPA/RIISPOA (art. 74), não da Anvisa; vazio = sugestão por categoria derivada no app.';
comment on column public.produtos_padrao.jurisdicao_esfera is
  '§91/§93 nível 3: esfera normativa do RTIQ de referência (federal-mapa|estadual|municipal|vigilancia-sanitaria|multipla); não é o serviço de inspeção do cliente. Null = a conferir na UI, nunca conforme/não se aplica.';
comment on column public.produtos_padrao.jurisdicao_obs is
  '§91 nível 3: observação livre complementar à jurisdicao_esfera; null = regra geral derivada no app (Lei 7.889/1989 art. 4º).';

commit;
