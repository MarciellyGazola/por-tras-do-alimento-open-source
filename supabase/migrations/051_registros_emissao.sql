-- ============================================================================
-- 051 — §99 registro de emissão de documento (hash + versão do
-- conhecimento + jurisdição + selo de rascunho)
-- ----------------------------------------------------------------------------
-- NÃO APLICAR. Arquivo preparado na onda 3 (§99) e aguardando relay
-- (consenso §96/§97) + checkpoint do coordenador (snapshot → projeto
-- de teste → verificar), no mesmo rito das 043/045. Enquanto não
-- aplicada, o app guarda o registro LOCAL no aparelho
-- (localStorage `pta-registros-emissao-v1`, services/emissaoLogic.ts)
-- e imprime a marcação no documento gerado — nenhum dado de emissão
-- vai ao banco por esta onda.
--
-- Desenho (espelha RegistroEmissao em emissaoLogic.ts):
--   * hash_sha256: SHA-256 hex do conteúdo canônico emitido
--     (título + texto final + cliente + jurisdição + versão do
--     conhecimento + normas citadas). Reexportar o mesmo conteúdo
--     gera o mesmo hash — unique (hash_sha256) torna a gravação
--     idempotente (upsert), sem duplicar trilha.
--   * versao_conhecimento: 'vc-<12 hex>' do conjunto de normas
--     citadas (status + fonte oficial + data de conferência no
--     monitor na emissão); normas_citadas guarda o detalhe.
--   * jurisdicao_regime: domínio fechado SIF/SIE/SIM/SISBI/Anvisa/
--     municipal/nao-declarada (Lei nº 7.889/1989, art. 4º).
--   * selo_rascunho: true quando item em quarentena/a conferir foi
--     usado ("Rascunho — em conferência normativa"); motivos em jsonb.
--   * Registro de emissão é trilha: sem DELETE pela aplicação
--     (policy de delete ausente de propósito).
-- RLS: nasce com RLS ligada e SEM policy pública; as policies de dono
-- seguem o padrão da 045 (owner_id default auth.uid()) e só entram
-- junto com a aplicação verificada em projeto de teste — por isso
-- owner_id já nasce aqui, mas nenhuma policy permissiva é criada
-- neste arquivo.
-- Cerca da automação (correção Claude, padrão 043): tabela nova
-- criada depois da 043 nasce SEM a cerca se não repetir a policy
-- restritiva `automacao_negada` — ela entra NESTA migração, para o
-- usuário técnico de vigilância nunca ler/escrever a trilha de
-- emissão, mesmo quando as policies permissivas de dono entrarem.
-- Selo × motivos (correção Claude): CHECK garante selo_rascunho =
-- true sempre que motivos_selo não está vazio — documento com item
-- em quarentena nunca grava como final por esquecimento do app.
-- anon sem grant (§102, achado do projeto de teste 12/12/2026):
-- tabela criada DEPOIS da 045 nasce com os default privileges do
-- Supabase (REFERENCES/TRIGGER/TRUNCATE p/ anon) — o `revoke all
-- ... from anon` da 045 só alcança tabelas existentes nela. Esta
-- migração revoga na própria tabela E ajusta os default privileges
-- do schema public p/ tabelas futuras não nascerem com grant anon
-- (grant explícito continua possível se um dia for decisão).
-- Idempotente, sem DELETE, nenhum dado pessoal neste arquivo.
-- ============================================================================

begin;

create table if not exists public.registros_emissao (
  id text primary key,
  doc_id text references public.docs(id) on delete set null,
  estab_id text references public.estab(id) on delete set null,
  titulo text not null,
  cliente_nome text,
  versao_doc integer check (versao_doc is null or versao_doc >= 1),
  algoritmo text not null default 'SHA-256'
    constraint registros_emissao_algoritmo_check
    check (algoritmo = 'SHA-256'),
  hash_sha256 text not null
    constraint registros_emissao_hash_check
    check (hash_sha256 ~ '^[0-9a-f]{64}$'),
  versao_conhecimento text not null,
  normas_citadas jsonb not null default '[]'::jsonb,
  jurisdicao_regime text not null
    constraint registros_emissao_jurisdicao_check
    check (jurisdicao_regime in (
      'SIF', 'SIE', 'SIM', 'SISBI', 'Anvisa', 'municipal',
      'nao-declarada'
    )),
  jurisdicao_rotulo text not null,
  base_competencia text not null,
  selo_rascunho boolean not null default false,
  motivos_selo jsonb not null default '[]'::jsonb,
  emitido_em timestamptz not null default now(),
  owner_id uuid default auth.uid(),
  criado_em timestamptz not null default now(),
  constraint registros_emissao_hash_unico unique (hash_sha256),
  constraint registros_emissao_selo_motivos_check
    check (
      jsonb_typeof(motivos_selo) = 'array'
      and (selo_rascunho or jsonb_array_length(motivos_selo) = 0)
    )
);

create index if not exists registros_emissao_doc_idx
  on public.registros_emissao (doc_id);
create index if not exists registros_emissao_estab_idx
  on public.registros_emissao (estab_id);
create index if not exists registros_emissao_emitido_idx
  on public.registros_emissao (emitido_em desc);

alter table public.registros_emissao enable row level security;

-- §102: anon sem grant (padrão 045) — revoga os default privileges
-- com que a tabela nasceu e fecha a porta p/ tabelas futuras.
revoke all on public.registros_emissao from anon;
alter default privileges in schema public
  revoke references, trigger, truncate on tables from anon;

-- Cerca da automação (padrão 043): função idêntica à da 043,
-- recriada aqui para a 051 não depender da ordem de aplicação —
-- reaplicar a 043 depois só substitui pela mesma definição.
create or replace function public.eh_usuario_automacao()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'papel') = 'automacao_vigilancia',
    false
  );
$$;

drop policy if exists "automacao_negada" on public.registros_emissao;
create policy "automacao_negada"
  on public.registros_emissao
  as restrictive for all to authenticated
  using (not public.eh_usuario_automacao())
  with check (not public.eh_usuario_automacao());

comment on table public.registros_emissao is
  '§99 trilha de emissão de documento: hash SHA-256 do conteúdo emitido, versão do conhecimento (normas citadas fonte+data), jurisdição (Lei 7.889/1989 art. 4º) e selo de rascunho em conferência normativa. Migração preparada e NÃO aplicada — relay pendente; até lá o registro vive local no aparelho (emissaoLogic.ts).';

commit;
