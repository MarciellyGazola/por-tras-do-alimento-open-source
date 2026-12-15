-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração 043: usuário técnico de automação (Q9)
-- Arquivo: supabase/migrations/043_automacao_vigilancia.sql
-- Referência: docs/VERIFICACAO-DIARIA-DEPLOY.md (Q9 — proposta fechada
-- na onda §81) + CONTRATO (v1.5) §3 regra 9 e §5 (nunca service_role).
--
-- COMO APLICAR (NÃO aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   ORDEM: aplicar DEPOIS da 042 (vigilância, onda §81) e reaplicar
--   depois da 045 (RLS por dono — ela pede a 043 por cima; idempotente),
--   depois de criar o usuário de automação (passo único da Marci).
--
-- PROBLEMA QUE ELA RESOLVE:
--   Hoje as políticas são `to authenticated using (true)` em tudo: QUALQUER
--   usuário autenticado lê/escreve QUALQUER tabela, inclusive dado de
--   cliente. Criar um usuário de automação sem esta migração daria ao job
--   acesso total — inaceitável (LGPD). Esta migração cerca o usuário de
--   automação SEM mexer no acesso da RT:
--
--   - Identidade: `app_metadata.papel = 'automacao_vigilancia'` no JWT
--     (só quem tem acesso ao painel/SQL define app_metadata — o próprio
--     usuário NÃO consegue se promover; user_metadata não é usado).
--   - Políticas RESTRITIVAS (as permissivas atuais continuam valendo para
--     a RT; restritiva é AND por cima): para o usuário de automação,
--     TODAS as tabelas de `public` são negadas, EXCETO:
--       * `monitor`: SELECT + UPDATE (colunas cercadas por trigger);
--       * `verificacoes`: INSERT (só com por = 'job-verificacao-diaria').
--   - Trigger em `monitor`: LISTA DE PERMISSÃO (§86, correção do
--     Claude). A automação só altera `hash_conteudo`, `verificada_em`,
--     `ultima_tentativa`, `status_fonte` e `atualizado_em`; QUALQUER
--     outra coluna alterada levanta exceção. A comparação é da linha
--     inteira (jsonb menos as colunas permitidas), então coluna nova
--     de migração futura nasce protegida por construção — a lista de
--     bloqueio anterior deixava passar as colunas da 042
--     (`vigencia_inicio`, `escopo_segmentos`, `escopo_jurisdicoes`,
--     `resumo_mudanca`), que são decisão jurídica da RT.
--   - `verificacoes`: INSERT só assinado pelo job, para norma que
--     existe no monitor, com `verificado_em` recente e tamanhos
--     limitados (sem histórico forjado nem abuso de armazenamento).
--   - `storage.objects` e `storage.buckets`: automação negada
--     (job não toca anexo nem lista bucket).
--
-- LIMITES CONHECIDOS (documentados no doc):
--   - Tabela NOVA criada depois desta migração nasce SEM a cerca:
--     toda migração futura que criar tabela deve repetir a política
--     restritiva `automacao_negada` nela (ou reaplicar esta migração,
--     que é idempotente e varre `public` de novo).
--   - SELECT em `monitor` devolve a linha inteira (RLS não filtra
--     coluna): `monitor` não tem dado de cliente, então é aceitável;
--     o job pede só id,norma,url_fonte,hash_conteudo.
--   - Tabela com RLS DESLIGADA ignora políticas: conferir no painel que
--     nenhuma tabela de `public` está sem RLS (esta migração NÃO liga
--     RLS em massa para não quebrar tabela que dependa disso — se
--     alguma estiver desligada, ligar é decisão separada, com teste).
--
-- REGRAS:
--   1. Idempotente: create or replace / drop policy if exists + create /
--      drop trigger if exists + create. Reaplicar é seguro.
--   2. Sem DELETE de dado, sem mudança nas políticas permissivas da RT.
--   3. Rollback no fim do arquivo (comentado).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Quem é o usuário de automação (app_metadata — só o painel/SQL define)
-- ----------------------------------------------------------------------------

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

comment on function public.eh_usuario_automacao() is
  'Q9 (§81): true só para o usuário técnico de automação da verificação diária (app_metadata.papel = automacao_vigilancia). Base das políticas restritivas da migração 043.';

-- ----------------------------------------------------------------------------
-- 2. monitor: automação só SELECT + UPDATE cercado; sem INSERT/DELETE
-- ----------------------------------------------------------------------------

drop policy if exists "automacao_monitor_sem_insert" on public.monitor;
create policy "automacao_monitor_sem_insert"
  on public.monitor as restrictive for insert to authenticated
  with check (not public.eh_usuario_automacao());

drop policy if exists "automacao_monitor_sem_delete" on public.monitor;
create policy "automacao_monitor_sem_delete"
  on public.monitor as restrictive for delete to authenticated
  using (not public.eh_usuario_automacao());

-- Colunas: RLS não filtra coluna, então quem cerca é o trigger.
-- LISTA DE PERMISSÃO (§86): compara a linha inteira menos as 5 colunas
-- que o job pode tocar. Coluna nova (ex.: as da 042) ou futura fica
-- protegida sem precisar editar este trigger.
create or replace function public.cercar_update_automacao_monitor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.eh_usuario_automacao() then
    if (to_jsonb(new)
          - 'hash_conteudo' - 'verificada_em' - 'ultima_tentativa'
          - 'status_fonte' - 'atualizado_em')
       is distinct from
       (to_jsonb(old)
          - 'hash_conteudo' - 'verificada_em' - 'ultima_tentativa'
          - 'status_fonte' - 'atualizado_em') then
      raise exception 'usuário de automação só pode atualizar hash_conteudo, verificada_em, ultima_tentativa, status_fonte e atualizado_em em monitor (Q9/§86)';
    end if;
    -- Sanidade dos valores permitidos: nada de frescor forjado no
    -- futuro nem hash gigante (o job grava sha256 hex e horário atual).
    if new.verificada_em > now() + interval '1 day'
       or new.ultima_tentativa > now() + interval '1 day'
       or length(coalesce(new.hash_conteudo, '')) > 128 then
      raise exception 'usuário de automação: verificada_em/ultima_tentativa no futuro ou hash_conteudo inválido em monitor (Q9/§86)';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_monitor_cerca_automacao on public.monitor;
create trigger trg_monitor_cerca_automacao
  before update on public.monitor
  for each row execute function public.cercar_update_automacao_monitor();

-- ----------------------------------------------------------------------------
-- 3. verificacoes: automação só INSERT assinado pelo job; sem ler/editar
-- ----------------------------------------------------------------------------

drop policy if exists "automacao_verificacoes_sem_select" on public.verificacoes;
create policy "automacao_verificacoes_sem_select"
  on public.verificacoes as restrictive for select to authenticated
  using (not public.eh_usuario_automacao());

drop policy if exists "automacao_verificacoes_insert_do_job" on public.verificacoes;
create policy "automacao_verificacoes_insert_do_job"
  on public.verificacoes as restrictive for insert to authenticated
  with check (
    not public.eh_usuario_automacao()
    or (
      por = 'job-verificacao-diaria'
      -- §86: sem histórico forjado — norma precisa existir no monitor,
      -- horário recente (job roda diário) e tamanhos limitados.
      and exists (
        select 1 from public.monitor m where m.norma = verificacoes.norma
      )
      and verificado_em between now() - interval '2 days'
                            and now() + interval '10 minutes'
      and length(coalesce(detalhe, '')) <= 2000
      and (link is null or (link like 'https://%' and length(link) <= 2048))
    )
  );

drop policy if exists "automacao_verificacoes_sem_update" on public.verificacoes;
create policy "automacao_verificacoes_sem_update"
  on public.verificacoes as restrictive for update to authenticated
  using (not public.eh_usuario_automacao())
  with check (not public.eh_usuario_automacao());

drop policy if exists "automacao_verificacoes_sem_delete" on public.verificacoes;
create policy "automacao_verificacoes_sem_delete"
  on public.verificacoes as restrictive for delete to authenticated
  using (not public.eh_usuario_automacao());

-- ----------------------------------------------------------------------------
-- 4. Todas as OUTRAS tabelas de public: automação negada por completo.
--    (Dado de cliente, financeiro, documentos — o job não lê nada disso.)
-- ----------------------------------------------------------------------------

do $$
declare
  tabela record;
begin
  for tabela in
    select tablename
    from pg_tables
    where schemaname = 'public'
      and tablename not in ('monitor', 'verificacoes')
  loop
    execute format(
      'drop policy if exists "automacao_negada" on public.%I', tabela.tablename
    );
    execute format(
      'create policy "automacao_negada" on public.%I '
      || 'as restrictive for all to authenticated '
      || 'using (not public.eh_usuario_automacao()) '
      || 'with check (not public.eh_usuario_automacao())',
      tabela.tablename
    );
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Storage: automação não toca anexo de cliente nem lista bucket.
-- ----------------------------------------------------------------------------

do $$
declare
  alvo text;
begin
  foreach alvo in array array['objects', 'buckets']
  loop
    if exists (
      select 1 from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'storage' and c.relname = alvo
    ) then
      execute format('drop policy if exists "automacao_negada" on storage.%I', alvo);
      execute format(
        'create policy "automacao_negada" on storage.%I '
        || 'as restrictive for all to authenticated '
        || 'using (not public.eh_usuario_automacao()) '
        || 'with check (not public.eh_usuario_automacao())',
        alvo
      );
    end if;
  end loop;
end;
$$;

-- ============================================================================
-- ROLLBACK (manual, se precisar desfazer — NÃO rodar junto):
--   drop trigger if exists trg_monitor_cerca_automacao on public.monitor;
--   drop function if exists public.cercar_update_automacao_monitor();
--   drop policy if exists "automacao_monitor_sem_insert" on public.monitor;
--   drop policy if exists "automacao_monitor_sem_delete" on public.monitor;
--   drop policy if exists "automacao_verificacoes_sem_select" on public.verificacoes;
--   drop policy if exists "automacao_verificacoes_insert_do_job" on public.verificacoes;
--   drop policy if exists "automacao_verificacoes_sem_update" on public.verificacoes;
--   drop policy if exists "automacao_verificacoes_sem_delete" on public.verificacoes;
--   -- e "automacao_negada" em cada tabela de public +
--   -- storage.objects/storage.buckets (mesmo loop do bloco 4, drop),
--   drop function if exists public.eh_usuario_automacao();
-- ============================================================================
