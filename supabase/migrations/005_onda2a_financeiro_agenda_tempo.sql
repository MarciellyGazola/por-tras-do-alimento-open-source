-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração Onda 2A: financeiro, agenda, rotina,
-- tempo e contadores
-- Arquivo: supabase/migrations/005_onda2a_financeiro_agenda_tempo.sql
-- Referência: docs/CONTRATO.md (v1.5 — §7 modelo de dados; §3 regra 4,
-- financeiro e recibos)
--
-- COMO APLICAR (não aplicado — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS de supabase/schema.sql e das migrações 002, 003 e 004
--   (depende de public.estab e da função public.set_atualizado_em()
--   criadas no schema base).
--
-- CONTEÚDO DO BLOCO 2A (CONTRATO §9 — Onda 2, ordem 2A → 2B → 2C):
--   financeiro e recibos (campos a confirmar com o contador; nenhum
--   recibo real antes da confirmação), agenda/rotina e controle de tempo.
--
-- REGRAS:
--   1. Número do recibo REC-AAAA-NNNN gerado só ao marcar como paga
--      (CONTRATO §3 regra 4). O contador de recibos NUNCA diminui nem
--      reutiliza número: a tabela 'contadores' guarda a linha única
--      'recibos' e o número só cresce.
--   2. 'financeiro.numero' é unique e fica NULL até o pagamento; no
--      Postgres, unique permite vários NULL, então vários lançamentos
--      em aberto convivem sem conflito.
--   3. Sem política de DELETE em nenhuma das 5 tabelas: financeiro,
--      agenda, rotina, tempo e contadores são registro permanente,
--      no mesmo padrão de estab, exigencias, respostas, modelos e precos.
--      Se um dia for preciso excluir, criar a política por decisão
--      explícita.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela: financeiro (contas a receber / a pagar + recibos)
--    CONTRATO §7: tipo (receber / pagar), estabId, descricao, valor,
--    vencimento, pago, pagoEm, numero, formaPagamento, cpfCnpjPagador
--    (+ id, criadoEm, atualizadoEm, como todo registro).
--    CONTRATO §3 regra 4: numero só é gerado ao marcar como paga;
--    o contador nunca diminui nem reutiliza número (ver 'contadores').
-- ----------------------------------------------------------------------------
create table if not exists public.financeiro (
  id text primary key default gen_random_uuid()::text,
  estab_id text not null references public.estab(id) on delete restrict,
  tipo text not null
    constraint financeiro_tipo_check
    check (tipo in ('receber', 'pagar')),
  descricao text not null,
  valor numeric(12,2) not null check (valor >= 0),
  vencimento date,
  pago boolean not null default false,
  pago_em date,
  numero text unique,
  forma_pagamento text,
  cpf_cnpj_pagador text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists financeiro_estab_vencimento_idx
  on public.financeiro (estab_id, vencimento);

drop trigger if exists trg_financeiro_atualizado_em on public.financeiro;
create trigger trg_financeiro_atualizado_em
  before update on public.financeiro
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 2. Tabela: rotina (rotina mensal / recorrente — base dos compromissos
--    repetidos da agenda)
--    CONTRATO §7: titulo, inicio, area, obs (+ id, criadoEm, atualizadoEm).
-- ----------------------------------------------------------------------------
create table if not exists public.rotina (
  id text primary key default gen_random_uuid()::text,
  titulo text not null,
  inicio time,
  area text,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists trg_rotina_atualizado_em on public.rotina;
create trigger trg_rotina_atualizado_em
  before update on public.rotina
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 3. Tabela: agenda (compromissos — visitas, prazos, reuniões)
--    CONTRATO §7: titulo, dia, inicio, fim, area, obs, feito, rotinaId
--    (+ id, criadoEm, atualizadoEm, como todo registro).
--    rotina_id é opcional: compromisso avulso não tem rotina; apagar a
--    rotina não apaga os compromissos já gerados (on delete set null).
-- ----------------------------------------------------------------------------
create table if not exists public.agenda (
  id text primary key default gen_random_uuid()::text,
  titulo text not null,
  dia date not null,
  inicio time,
  fim time,
  area text,
  obs text,
  feito boolean not null default false,
  rotina_id text references public.rotina(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists agenda_dia_idx
  on public.agenda (dia);

create index if not exists agenda_rotina_idx
  on public.agenda (rotina_id);

drop trigger if exists trg_agenda_atualizado_em on public.agenda;
create trigger trg_agenda_atualizado_em
  before update on public.agenda
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 4. Tabela: tempo (controle de tempo por cliente — horas, km e valor)
--    CONTRATO §7: estabId, data, atividade, horas, km, valor
--    (+ id, criadoEm, atualizadoEm, como todo registro).
-- ----------------------------------------------------------------------------
create table if not exists public.tempo (
  id text primary key default gen_random_uuid()::text,
  estab_id text not null references public.estab(id) on delete restrict,
  data date not null,
  atividade text not null,
  horas numeric(6,2) not null default 0 check (horas >= 0),
  km numeric(8,2) not null default 0 check (km >= 0),
  valor numeric(12,2) not null default 0 check (valor >= 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists tempo_estab_data_idx
  on public.tempo (estab_id, data);

drop trigger if exists trg_tempo_atualizado_em on public.tempo;
create trigger trg_tempo_atualizado_em
  before update on public.tempo
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 5. Tabela: contadores (contador de recibos — linha única 'recibos')
--    CONTRATO §7: n (recibos; nunca diminui).
--    CONTRATO §3 regra 4: o número REC-AAAA-NNNN é gerado só ao marcar
--    como paga, e o contador nunca diminui nem reutiliza número — o app
--    lê 'n', soma 1 e grava de volta; nunca grava valor menor.
--    A linha 'recibos' é semeada abaixo com n = 0 (idempotente).
-- ----------------------------------------------------------------------------
create table if not exists public.contadores (
  id text primary key,
  n integer not null default 0 check (n >= 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

insert into public.contadores (id, n)
values ('recibos', 0)
on conflict (id) do nothing;

drop trigger if exists trg_contadores_atualizado_em on public.contadores;
create trigger trg_contadores_atualizado_em
  before update on public.contadores
  for each row execute function public.set_atualizado_em();

-- ----------------------------------------------------------------------------
-- 6. RLS — acesso restrito à RT autenticada (mesmo padrão do schema base
--    e das migrações 002, 003 e 004)
--    SELECT / INSERT / UPDATE para authenticated. Sem DELETE em nenhuma
--    das 5 tabelas (registro permanente — ver regra 3 do cabeçalho).
-- ----------------------------------------------------------------------------
alter table public.financeiro enable row level security;
alter table public.rotina enable row level security;
alter table public.agenda enable row level security;
alter table public.tempo enable row level security;
alter table public.contadores enable row level security;

-- financeiro
drop policy if exists "financeiro_select_authenticated" on public.financeiro;
create policy "financeiro_select_authenticated"
  on public.financeiro for select to authenticated using (true);

drop policy if exists "financeiro_insert_authenticated" on public.financeiro;
create policy "financeiro_insert_authenticated"
  on public.financeiro for insert to authenticated with check (true);

drop policy if exists "financeiro_update_authenticated" on public.financeiro;
create policy "financeiro_update_authenticated"
  on public.financeiro for update to authenticated using (true) with check (true);

-- rotina
drop policy if exists "rotina_select_authenticated" on public.rotina;
create policy "rotina_select_authenticated"
  on public.rotina for select to authenticated using (true);

drop policy if exists "rotina_insert_authenticated" on public.rotina;
create policy "rotina_insert_authenticated"
  on public.rotina for insert to authenticated with check (true);

drop policy if exists "rotina_update_authenticated" on public.rotina;
create policy "rotina_update_authenticated"
  on public.rotina for update to authenticated using (true) with check (true);

-- agenda
drop policy if exists "agenda_select_authenticated" on public.agenda;
create policy "agenda_select_authenticated"
  on public.agenda for select to authenticated using (true);

drop policy if exists "agenda_insert_authenticated" on public.agenda;
create policy "agenda_insert_authenticated"
  on public.agenda for insert to authenticated with check (true);

drop policy if exists "agenda_update_authenticated" on public.agenda;
create policy "agenda_update_authenticated"
  on public.agenda for update to authenticated using (true) with check (true);

-- tempo
drop policy if exists "tempo_select_authenticated" on public.tempo;
create policy "tempo_select_authenticated"
  on public.tempo for select to authenticated using (true);

drop policy if exists "tempo_insert_authenticated" on public.tempo;
create policy "tempo_insert_authenticated"
  on public.tempo for insert to authenticated with check (true);

drop policy if exists "tempo_update_authenticated" on public.tempo;
create policy "tempo_update_authenticated"
  on public.tempo for update to authenticated using (true) with check (true);

-- contadores
drop policy if exists "contadores_select_authenticated" on public.contadores;
create policy "contadores_select_authenticated"
  on public.contadores for select to authenticated using (true);

drop policy if exists "contadores_insert_authenticated" on public.contadores;
create policy "contadores_insert_authenticated"
  on public.contadores for insert to authenticated with check (true);

drop policy if exists "contadores_update_authenticated" on public.contadores;
create policy "contadores_update_authenticated"
  on public.contadores for update to authenticated using (true) with check (true);
