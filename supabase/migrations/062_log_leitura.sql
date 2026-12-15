-- ============================================================================
-- 062 — Log de leitura mínimo (Bloco 0, consenso relay 13/12/2026, 4x1)
-- ----------------------------------------------------------------------------
-- PREPARADA, NÃO APLICAR sem checkpoint (snapshot → teste → verificar
-- → produção). Não aplicada nesta onda (13/12/2026).
--
-- Escopo: tabela append-only `public.log_leitura` registrando QUEM leu
-- O QUÊ (recurso + id) e QUANDO — nunca o conteúdo do documento.
-- ASO/dado sensível: registra-se só o id do anexo, jamais nome/CPF.
--
-- Desenho (mesmo padrão da 045):
--  * owner_id uuid default auth.uid(), NOT NULL.
--  * RLS: dono SELECT + INSERT apenas. Sem UPDATE/DELETE (append-only;
--    nem o dono apaga o próprio rastro pelo app).
--  * anon: revoke explícito nesta migração (defesa em profundidade).
--  * CHECK de recurso em allowlist e acao em allowlist — texto livre
--    não entra (não vira canal de vazamento de conteúdo).
-- Idempotente: create if not exists + policies recriadas.
-- ============================================================================

begin;

create table if not exists public.log_leitura (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  recurso text not null check (recurso in (
    'anexo', 'estab', 'visita', 'checklist', 'documento',
    'exigencia', 'financeiro', 'backup', 'exportacao'
  )),
  recurso_id text check (recurso_id is null or char_length(recurso_id) <= 128),
  acao text not null default 'leitura' check (acao in (
    'leitura', 'download', 'exportacao', 'impressao'
  )),
  criado_em timestamptz not null default now()
);

create index if not exists log_leitura_owner_criado_idx
  on public.log_leitura (owner_id, criado_em desc);

alter table public.log_leitura enable row level security;

revoke all on public.log_leitura from anon;
revoke update, delete on public.log_leitura from authenticated;
grant select, insert on public.log_leitura to authenticated;

drop policy if exists log_leitura_owner_select on public.log_leitura;
create policy log_leitura_owner_select on public.log_leitura
  for select to authenticated
  using (owner_id = auth.uid());

drop policy if exists log_leitura_owner_insert on public.log_leitura;
create policy log_leitura_owner_insert on public.log_leitura
  for insert to authenticated
  with check (owner_id = auth.uid());

commit;
