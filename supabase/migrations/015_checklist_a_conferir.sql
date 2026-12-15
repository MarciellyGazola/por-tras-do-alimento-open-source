-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração 015: estado "A conferir" no checklist
-- Arquivo: supabase/migrations/015_checklist_a_conferir.sql
-- Referência: docs/CONTRATO.md (v1.5 — §3 regra 1; §7 `checklist`) +
-- onda de correção dos achados da auditoria de UX (10/12/2026 —
-- achados A1, A2, C5, B5): o checklist nascia dizendo que faltavam 14
-- de 18 documentos que ninguém nunca avaliou, e o "Tem" aparecia sem
-- dizer de onde veio.
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 014. NÃO aplicar no painel do app: o
--   agente pai aplica.
--
-- CONTEÚDO:
--   1. O status do checklist ganha o valor 'a_conferir' (não avaliado):
--      a checagem passa a aceitar ('tem', 'falta', 'n.a.', 'a_conferir')
--      e o padrão de novas linhas passa de 'falta' para 'a_conferir'.
--   2. Linhas existentes marcadas 'falta' sem nenhum indício de
--      avaliação (sem anexo vinculado e sem validade registrada) viram
--      'a_conferir': no modelo antigo, 'falta' era o padrão automático
--      de tudo que nunca foi olhado — inclusive as 18 linhas importadas
--      da v17, todas 'falta' sem anexo nem validade. Linhas 'falta' COM
--      anexo ou validade são mantidas: alguém registrou alguma coisa
--      nelas, e só a RT pode dizer se continuam faltando.
--   3. 'falta' fica reservado para o documento confirmado como ausente
--      ou vencido, marcado pela RT (ou pela leitura, quando vencer).
--
-- REGRAS:
--   1. Idempotente: pode rodar mais de uma vez sem mudar nada na
--      segunda vez (o UPDATE só toca linhas ainda 'falta' sem anexo
--      nem validade; a checagem é recriada).
--   2. Sem DELETE, sem tocar em `estab`/`anexos`: só o status e o
--      padrão da coluna `checklist.status`.
--   3. Nenhum dado real de cliente é semeado aqui.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Checagem: aceitar 'a_conferir' como status válido.
--    A checagem inline do schema.sql vira a constraint
--    `checklist_status_check` (nome automático do Postgres:
--    <tabela>_<coluna>_check). O bloco DO abaixo derruba qualquer
--    constraint de checagem sobre `checklist.status` que mencione os
--    valores antigos, seja qual for o nome que ela tenha no banco.
-- ----------------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.checklist'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%status%'
      and pg_get_constraintdef(oid) like '%tem%'
  loop
    execute format('alter table public.checklist drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.checklist
  add constraint checklist_status_check
  check (status in ('tem', 'falta', 'n.a.', 'a_conferir'));

-- ----------------------------------------------------------------------------
-- 2. Padrão de novas linhas: 'a_conferir' em vez de 'falta'.
-- ----------------------------------------------------------------------------
alter table public.checklist
  alter column status set default 'a_conferir';

-- ----------------------------------------------------------------------------
-- 3. Linhas 'falta' sem indício de avaliação viram 'a_conferir'.
--    Só as que não têm anexo vinculado nem validade registrada: no
--    modelo antigo, 'falta' era o padrão automático — essas linhas
--    nunca foram avaliadas por ninguém.
-- ----------------------------------------------------------------------------
update public.checklist
set status = 'a_conferir'
where status = 'falta'
  and anexo_id is null
  and validade is null;
