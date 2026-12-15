-- ============================================================================
-- 038 — Módulo Auditorias (§76 frente B, 11/12/2026)
-- ----------------------------------------------------------------------------
-- NÃO aplicar sem o agente pai conferir no painel do Supabase (só ele
-- aplica; aplicar depois da 037).
--
-- CONTEÚDO: tabela nova `auditorias` — auditoria externa de esquema
-- (granja avícola p/ exportação, Saudi G.A.P.), auditoria interna BPF
-- em cliente RT e diagnóstico. Tabela própria (não operacao_registros):
-- o auditado nem sempre é cliente RT (estab_id null + auditado_nome
-- livre), o ciclo é próprio e checklist/achados vivem em JSONB tipado
-- (auditoriasLogic.ts). `esquema` é texto configurável: nenhum texto
-- de esquema privado (GlobalG.A.P./Saudi G.A.P./FSSC/IFS/BRCGS) entra
-- no sistema. LGPD/precificação: nenhum CPF e nenhum valor/diaria
-- nesta tabela — o relatório gerável PT/EN nasce limpo.
--
-- REGRAS: idempotente (IF NOT EXISTS / DROP POLICY IF EXISTS), sem
-- DELETE. RLS: SELECT/INSERT/UPDATE para authenticated; sem policy de
-- DELETE (arquivar = ativo=false). FK estab_id ON DELETE SET NULL
-- (apagar cliente não apaga o histórico de auditoria).
-- ============================================================================

begin;

create table if not exists public.auditorias (
  id text primary key,
  estab_id text
    references public.estab(id) on delete set null,
  auditado_nome text not null,
  tipo text not null
    constraint auditorias_tipo_check
    check (tipo in ('externa-esquema', 'interna-bpf', 'diagnostico')),
  esquema text not null,
  template_id text not null default 'geral-auditoria',
  data_campo date,
  data_relatorio date,
  local text,
  cidade text,
  contato text,
  escopo text,
  status text not null default 'agendada'
    constraint auditorias_status_check
    check (status in (
      'agendada', 'em-campo', 'relatorio', 'plano-acao', 'concluida'
    )),
  itens jsonb not null default '[]'::jsonb,
  achados jsonb not null default '[]'::jsonb,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists auditorias_estab_idx
  on public.auditorias (estab_id);
create index if not exists auditorias_status_idx
  on public.auditorias (status);
create index if not exists auditorias_data_campo_idx
  on public.auditorias (data_campo);

alter table public.auditorias enable row level security;

drop policy if exists "auditorias_select_authenticated"
  on public.auditorias;
create policy "auditorias_select_authenticated"
  on public.auditorias for select
  to authenticated using (true);

drop policy if exists "auditorias_insert_authenticated"
  on public.auditorias;
create policy "auditorias_insert_authenticated"
  on public.auditorias for insert
  to authenticated with check (true);

drop policy if exists "auditorias_update_authenticated"
  on public.auditorias;
create policy "auditorias_update_authenticated"
  on public.auditorias for update
  to authenticated using (true) with check (true);

commit;
