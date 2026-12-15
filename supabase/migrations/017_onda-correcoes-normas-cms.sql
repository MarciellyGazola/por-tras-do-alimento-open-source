-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração 017: correção de normas (Rodada 6)
-- Arquivo: supabase/migrations/017_onda-correcoes-normas-cms.sql
-- Referência: docs/DECISOES-ONDA2.md §45; ~/workspace/
-- por-tras-do-alimento-simulacao/achados-normas.md (itens graves 1 e 2).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 013 (depende da tabela public.produtos
--   e da tabela public.monitor).
--
-- CONTEÚDO:
--   - `produtos`: `linguica_tipo_especial` (text, CHECK em 7 valores —
--     toscana, calabresa, portuguesa, blumenau, colonial, paio, outra;
--     null até a RT informar). Decide duas regras do RTIQ da linguiça
--     (IN MAPA 4/2000, Anexo III): CMS sempre proibida na toscana
--     (frescal/crua) e proteína não cárnea proibida em toscana,
--     calabresa, portuguesa, blumenau e colonial (IN SDA 33/2017).
--   - Os registros no `monitor` de `in-sda-33-2017` ('a conferir') e
--     `in-mapa-44-2011` ('revogada') vivem na migração 016 (carga
--     normativa da Rodada 6), aplicada antes desta por ordem numérica
--     — NÃO duplicados aqui para haver uma só fonte da carga.
--
-- REGRAS:
--   1. Sem política de DELETE e sem novas policies em `produtos` /
--      `monitor`: o RLS já existe (migrações 003, 004 e 009) e não
--      muda — só uma coluna é acrescentada.
--   2. Idempotente: o ALTER usa `if not exists`; os registros no
--      `monitor` usam `ON CONFLICT (norma) DO NOTHING`.
-- ============================================================================

-- 1. Tipo especial da linguiça em `produtos`.
alter table public.produtos
  add column if not exists linguica_tipo_especial text
    constraint produtos_linguica_tipo_especial_check
    check (linguica_tipo_especial in ('toscana', 'calabresa', 'portuguesa', 'blumenau', 'colonial', 'paio', 'outra'));
