-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda base ampliada (Implementação C):
-- alinhar a tabela pacs com o tipo Pac do app + coluna do texto integral
-- Arquivo: supabase/migrations/024_pacs_campos.sql
-- Referência: docs/DECISOES-ONDA2.md §58 (onda da base de conhecimento
-- ampliada, frente de carga); app/src/types/domain.ts (tipo Pac, PacRow);
-- supabase/migrations/006_onda2b_documentos_casos_art.sql (criação da
-- tabela pacs) e 008_onda2b_ajuste_campos_art_pac.sql (campos do PAC).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar ANTES da migração 025 (a carga referencia estas colunas).
--
-- CONTEÚDO:
--   1. Reafirmação idempotente dos 7 campos do tipo Pac que a tabela não
--      tinha na criação (006) e que a migração 008 já introduziu — a 008
--      FOI APLICADA E VERIFICADA em 10/12/2026 (pacs com 17 colunas, 0
--      linhas). Estes ALTERs existem aqui como rede de segurança: se a 008
--      não tivesse sido aplicada num ambiente, a 024 deixa a tabela no
--      mesmo estado; se já foi, são no-op (add column if not exists).
--        data_elaboracao date              — "Estabelecido em" dos PACs
--        frequencia_monitoramento text     — texto livre (ex.: "Diário")
--        frequencia_verificacao text       — texto livre (ex.: "Mensal")
--        responsavel_monitoramento text    — papel do monitor (ex.:
--                                            "Monitor do MBPF")
--        campo_aplicacao text              — escopo do procedimento
--        prazo_arquivamento_meses integer not null default 12
--                                            — registros guardados ≥ 1 ano
--                                            (seção 10 dos PACs)
--        anexo_id text references public.anexos(id) on delete set null
--                                            — documento do PAC vinculado
--                                            (sem novo upload)
--   2. Coluna nova `corpo text`: texto integral do procedimento. A tabela
--      pacs não tinha nenhuma coluna para o corpo — só `descricao`, que o
--      app usa como objetivo curto (rótulo "Objetivo" no modal e texto
--      exibido na lista da PacsPage). A carga 025 grava o objetivo em
--      `descricao` e o texto integral em `corpo`; o app ignora a coluna
--      nova até uma frente futura ligá-la ao modal de detalhe (sem
--      mudança de código nesta onda).
--
-- REGRAS:
--   1. SOMENTE ALTERs idempotentes (add column if not exists). Nada de
--      CREATE TABLE, nada de seed de dados, nada de DELETE, nenhuma perda
--      de dados (a tabela está vazia — 0 linhas — mas a regra vale igual).
--   2. RLS já existe na tabela (migração 006). SEM política de DELETE:
--      pacs é registro permanente.
--   3. Nenhum valor é inventado: sem datas, frequências ou responsáveis
--      padrão além do default 12 meses de arquivamento, já decidido na
--      008 (seção 10 dos PACs da Balbinotti — no mínimo 1 ano).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela: pacs — reafirmação idempotente dos campos do tipo Pac
--    (introduzidos pela 008; no-op se a 008 já foi aplicada).
-- ----------------------------------------------------------------------------
alter table public.pacs
  add column if not exists data_elaboracao date,
  add column if not exists frequencia_monitoramento text,
  add column if not exists frequencia_verificacao text,
  add column if not exists responsavel_monitoramento text,
  add column if not exists campo_aplicacao text,
  add column if not exists prazo_arquivamento_meses integer not null default 12,
  add column if not exists anexo_id text
    references public.anexos(id) on delete set null;

create index if not exists pacs_anexo_idx
  on public.pacs (anexo_id);

-- ----------------------------------------------------------------------------
-- 2. Tabela: pacs — coluna nova `corpo` (texto integral do procedimento).
-- ----------------------------------------------------------------------------
alter table public.pacs
  add column if not exists corpo text;

-- Verificação (só leitura — rodar depois de aplicar e conferir):
--   select column_name, data_type, is_nullable, column_default
--     from information_schema.columns
--    where table_schema = 'public' and table_name = 'pacs'
--    order by ordinal_position;
--   -- esperado: 18 colunas (10 da 006 + 7 da 008 + corpo).
