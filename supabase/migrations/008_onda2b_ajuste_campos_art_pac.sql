-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 2B: ajuste de campos de ART e PAC
-- Arquivo: supabase/migrations/008_onda2b_ajuste_campos_art_pac.sql
-- Referência: docs/CONTRATO.md (v1.5 — §7 modelo de dados) e
-- docs/DECISOES-ONDA2.md seção 26 (decisões campo a campo com as fontes).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 006 (as tabelas public.arts e public.pacs
--   já existem e a 006 JÁ FOI APLICADA no Supabase ao vivo).
--
-- CONTEÚDO:
--   ART (Res. CFMV nº 1.562/2023, em vigor desde 01/01/2024; Res. CFMV
--   nº 1.228/2018; Manual de Uso Siscad v2.0):
--     - 6 tipos de ART (art. 2º, VI–XI): estabelecimento, eventos,
--       emissão de documento, proprietário, serviço/setor, suplência.
--     - Tomador sem estabelecimento: estab_id passa a aceitar NULL e
--       vale o CHECK (estab_id OU tomador_nome).
--     - Vigência máxima de 12 meses (art. 10, §1º); ART de emissão de
--       documento NÃO tem vigência (art. 10, §2º) — o app esconde as
--       datas nesse tipo; o banco só limita a 12 meses.
--     - Status novos: aguardando_homologacao (homologação só após o
--       pagamento da taxa, art. 15), vencida (dado armazenado — NÃO há
--       transição automática) e cancelada (motivo obrigatório, art. 19).
--     - Renovação (art. 17): renovacao_de_id aponta para a ART anterior.
--     - O número da ART vem do CRMV; o sistema NUNCA gera número.
--     - anexo_id vincula o PDF homologado já existente em anexos
--       (sem novo upload).
--   PAC (RIISPOA, Decreto 9.013/2017, art. 74, alterado pelo Decreto
--   10.468/2020 — programas de autocontrole com registros sistematizados
--   e auditáveis; sem lista de conteúdo mínimo no RIISPOA):
--     - Campos do modelo padrão de 13 seções dos PACs reais da
--       Pescados Balbinotti (ex.: "Estabelecido em: 08/07/2026 —
--       Revisão: 00") e do guia Barbosa et al. (2025): objetivo/escopo,
--       monitoramento, registros mínimos, periodicidade de verificação,
--       responsáveis e plano de ação para NCs.
--     - Prazo de arquivamento dos registros: 12 meses por padrão
--       (seção 10 dos PACs da Balbinotti — no mínimo 1 ano).
--     - anexo_id vincula o documento do PAC já existente em anexos.
--
-- REGRAS:
--   1. SOMENTE ALTERs idempotentes (add column if not exists; drop
--      constraint if exists antes de recriar; alter column drop not
--      null). Nada de CREATE TABLE, nada de seed de dados.
--   2. RLS já existe nas tabelas (migração 006). SEM política de
--      DELETE: arts e pacs são registro permanente.
--   3. Nenhum valor é inventado: sem número de ART, CPF/CNPJ ou valor
--      de taxa do CRMV-RS (o CRMV-RS não publica o valor).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela: arts — colunas novas
-- ----------------------------------------------------------------------------
alter table public.arts
  add column if not exists tomador_nome text,
  add column if not exists tomador_cpf_cnpj text,
  add column if not exists tipo_art text not null default 'estabelecimento',
  add column if not exists subtipo text,
  add column if not exists art_titular_numero text,
  add column if not exists ramo_atividade text,
  add column if not exists data_inicio date,
  add column if not exists data_homologacao date,
  add column if not exists local_atuacao text,
  add column if not exists carga_horaria text,
  add column if not exists remuneracao numeric(12, 2),
  add column if not exists taxa_valor numeric(10, 2),
  add column if not exists taxa_status text,
  add column if not exists taxa_pagamento_em date,
  add column if not exists motivo_baixa text,
  add column if not exists data_baixa date,
  add column if not exists renovacao_de_id text
    references public.arts(id) on delete restrict,
  add column if not exists anexo_id text
    references public.anexos(id) on delete set null;

-- estab_id passa a aceitar NULL (tomador sem estabelecimento cadastrado).
alter table public.arts
  alter column estab_id drop not null;

-- CHECK: sempre há um tomador — cliente cadastrado ou nome informado.
alter table public.arts
  drop constraint if exists arts_tomador_check;
alter table public.arts
  add constraint arts_tomador_check
  check (estab_id is not null or tomador_nome is not null);

-- Tipo de ART — Res. CFMV nº 1.562/2023, art. 2º, VI–XI.
alter table public.arts
  drop constraint if exists arts_tipo_art_check;
alter table public.arts
  add constraint arts_tipo_art_check
  check (tipo_art in (
    'estabelecimento',
    'eventos',
    'emissao_documento',
    'proprietario',
    'servico_setor',
    'suplencia'
  ));

-- Status ampliado: aguardando_homologacao (art. 15), vencida (dado
-- armazenado, sem transição automática) e cancelada (art. 19).
alter table public.arts
  drop constraint if exists arts_status_check;
alter table public.arts
  add constraint arts_status_check
  check (status in (
    'rascunho',
    'aguardando_homologacao',
    'emitida',
    'vencida',
    'baixada',
    'cancelada'
  ));

-- Status da taxa (boleto): aguardando_boleto / paga / isenta.
alter table public.arts
  drop constraint if exists arts_taxa_status_check;
alter table public.arts
  add constraint arts_taxa_status_check
  check (taxa_status is null or taxa_status in (
    'aguardando_boleto',
    'paga',
    'isenta'
  ));

-- Motivo da baixa/cancelamento (art. 19 — cancelamento com motivo
-- obrigatório).
alter table public.arts
  drop constraint if exists arts_motivo_baixa_check;
alter table public.arts
  add constraint arts_motivo_baixa_check
  check (motivo_baixa is null or motivo_baixa in (
    'conclusao',
    'distrato',
    'substituicao',
    'outro'
  ));

-- Vigência máxima de 12 meses (art. 10, §1º).
alter table public.arts
  drop constraint if exists arts_vigencia_12_meses_check;
alter table public.arts
  add constraint arts_vigencia_12_meses_check
  check (
    data_validade is null
    or data_inicio is null
    or data_validade <= data_inicio + interval '12 months'
  );

-- Índices das chaves novas (consulta por tomador, renovação e anexo).
create index if not exists arts_tomador_nome_idx
  on public.arts (tomador_nome);
create index if not exists arts_renovacao_de_idx
  on public.arts (renovacao_de_id);
create index if not exists arts_anexo_idx
  on public.arts (anexo_id);

-- ----------------------------------------------------------------------------
-- 2. Tabela: pacs — colunas novas
--    Modelo padrão de 13 seções dos PACs reais da Pescados Balbinotti;
--    registros arquivados por no mínimo 1 ano (seção 10) — default 12.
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
