-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 1: tabela monitor (legislação)
-- Arquivo: supabase/migrations/004_onda1_monitor.sql
-- Referência: docs/CONTRATO.md (v1.3 — §7 modelo de dados) +
-- sim-module/fluxo-sim.md §5 + sim-module/base-conhecimento.md §4
--
-- COMO APLICAR (não aplicado — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS de supabase/schema.sql (depende só da função
--   public.set_atualizado_em()). Na ordem do briefing é o BLOCO 4
--   (após 002 e 003), por numeração — não por dependência.
--
-- ORIGEM DOS DADOS:
--   O backup da v17 tem 0 itens de monitor — é só estrutura, sem dados.
--   As normas são cadastradas depois, uma por uma, com URL da fonte
--   oficial (lista priorizada em sim-module/base-conhecimento.md §3),
--   e NADA entra sem conferência na fonte oficial (CONTRATO §3 regra 7).
--
-- REGRAS:
--   1. `norma` é o slug da norma e é UNIQUE — o Apps Script
--      verificarLegislacao() faz patch por norma=eq.<slug>, então o
--      patch tem que atingir exatamente uma linha.
--   2. `status` em ('a conferir', 'vigente', 'revogada') — vocabulário
--      de sim-module/base-conhecimento.md §4; padrão 'a conferir'.
--   3. Sem política de DELETE: o monitor é o registro de verificação
--      (qual norma, quando, por quem, hash da fonte) — tirar uma norma
--      do acompanhamento é mudar o status, não apagar o registro.
--      Mesmo padrão de estab, exigencias, respostas, modelos e precos.
-- ============================================================================

create table if not exists public.monitor (
  id text primary key default gen_random_uuid()::text,
  norma text not null unique,
  url_fonte text,
  hash_conteudo text,
  verificada_em timestamptz,
  status text not null default 'a conferir'
    constraint monitor_status_check
    check (status in ('a conferir', 'vigente', 'revogada')),
  por text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists trg_monitor_atualizado_em on public.monitor;
create trigger trg_monitor_atualizado_em
  before update on public.monitor
  for each row execute function public.set_atualizado_em();

alter table public.monitor enable row level security;

drop policy if exists "monitor_select_authenticated" on public.monitor;
create policy "monitor_select_authenticated"
  on public.monitor for select to authenticated using (true);

drop policy if exists "monitor_insert_authenticated" on public.monitor;
create policy "monitor_insert_authenticated"
  on public.monitor for insert to authenticated with check (true);

drop policy if exists "monitor_update_authenticated" on public.monitor;
create policy "monitor_update_authenticated"
  on public.monitor for update to authenticated using (true) with check (true);
