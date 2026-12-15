-- ============================================================================
-- 041 — Correções da revisão independente do Claude (§78, 11/12/2026)
-- Idempotente, sem DELETE. Aplicar depois da 040, na ordem do
-- checkpoint: snapshot/export completo → 037 corrigida → verificar →
-- 038 → verificar → 039 → verificar → 040 → 041 → verificar → merge.
-- (1) RDC 655/2022 rebaixada a a_conferir (fonte P&R sem DOU).
-- (2) LME BPA robusto: trata limites_legais nulo/texto (036 podia
--     falhar silencioso); 036 já aplicada com limites_bpa=3 conferido.
-- (3) Texto de modelos: revogação IN 21/2017 pela 1.712/2026 vira
--     "a conferir". §82 checkpoint Claude: SEM guarda de datas — a
--     040 dispara trg_modelos_atualizado_em e atualizado_em=criado_em
--     falharia (item inócuo); o where casa só a frase exata da
--     revogação, então edição da RT fora dessa frase não é tocada.
-- ============================================================================
begin;

update public.monitor
   set status = 'a conferir', verificada_em = null
 where norma = 'rdc-anvisa-655-2022';

-- BPA: garante o limite mesmo se limites_legais for nulo ou texto.
update public.perigos
   set limites_legais = coalesce(
         case when jsonb_typeof(limites_legais) = 'array' then limites_legais else '[]'::jsonb end,
         '[]'::jsonb)
       || '[{"parametro":"Migração específica de BPA (bisfenol A) de materiais plásticos em contato com alimentos — LME","limite":"0,05","unidade":"mg/kg de simulante","norma_slug":"rdc-anvisa-56-2012","norma":"RDC ANVISA nº 56/2012 c/ RDC 589/2021 (lista positiva de monômeros)","verificado_em":"2026-12-11"}]'::jsonb
 where id = 'migracao-embalagem-bpa-plasticos'
   and not exists (
     select 1 from jsonb_array_elements(
       case when jsonb_typeof(limites_legais) = 'array' then limites_legais else '[]'::jsonb end
     ) e where e->>'limite' = '0,05' and e->>'norma_slug' = 'rdc-anvisa-56-2012');

update public.modelos
   set corpo = replace(corpo,
     'a Portaria SDA/MAPA nº 1.712/2026 revogou a IN MAPA 21/2017 e o texto integral segue a conferir',
     'a revogação da IN MAPA 21/2017 pela Portaria SDA/MAPA nº 1.712/2026 está a conferir (DOU integral não lido)')
 where corpo like '%a Portaria SDA/MAPA nº 1.712/2026 revogou a IN MAPA 21/2017 e o texto integral segue a conferir%';

commit;
