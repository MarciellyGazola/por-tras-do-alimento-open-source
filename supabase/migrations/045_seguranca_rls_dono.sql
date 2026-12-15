-- ============================================================================
-- 045 — §83 SEGURANÇA: RLS por dono (anti-invasão / 2º usuário)
-- NÃO APLICADA. Aplicar só no checkpoint (snapshot → aplicar → verificar
-- → merge), depois de 037–044 conferidas, com revisão do relay (Claude).
-- Depois dela, reaplicar a 043 (idempotente) p/ cerca da automação.
--
-- PROBLEMA: toda policy permissiva era `to authenticated using (true)` —
-- qualquer conta Auth lia/escrevia TUDO (financeiro, anexos de cliente).
-- A cerca era só operacional (signup desligado + 1 conta).
--
-- DESENHO:
--  * 30 tabelas privadas: owner_id uuid default auth.uid() (app atual
--    funciona sem mudança), backfill p/ a única usuária não-automação
--    (FAIL-CLOSED: se houver ≠1 candidata e linhas sem dono, ABORTA sem
--    tocar em nada), NOT NULL, policies owner_* (select/insert/update;
--    delete só onde já havia; assistente_acoes sem update).
--  * Catálogo (monitor, perigos, checklist_setor, treinamentos,
--    referencias_temperatura, verificacoes): leitura p/ autenticados,
--    escrita só da dona; monitor UPDATE também p/ automação (043 cerca
--    as colunas por trigger); owner_id nullable (linha null = sistema,
--    editável só via SQL — seed futuro de catálogo pode ficar null).
--  * produtos_padrao: intocada (já era só SELECT).
--  * Vínculo pai: restritiva impede filho apontando p/ estab de outra.
--  * Storage: objeto só da dona (dono gravado ou linha vinculada);
--    INSERT amarrado à dona (dono nulo — preenchido pelo Storage — ou
--    a própria usuária; nunca objeto em nome de outra conta). Tipo da
--    coluna de dono resolvido em tempo de aplicação (§84): owner_id
--    (text, Supabase novo) ou owner (uuid, antigo), sempre com cast
--    ::text dos dois lados — funciona nos dois esquemas. Bucket ganha
--    MIME docx (app já aceita .docx, bucket não listava).
--  * anon: revoke em public (defesa em profundidade; sem policy já
--    barrava, agora nem grant tem).
--  * Policies automacao_* da 043 NÃO são tocadas.
--
-- REGRAS NOVAS: seed via SQL Editor em tabela PRIVADA precisa de
-- owner_id explícito (uid é null no painel; scripts/import-v17-to-sql.mjs
-- parametriza via env IMPORT_OWNER_ID, sem UUID no repo — §84).
-- Backup do app NÃO inclui owner_id e o restore não precisa reescrever
-- nada: insere logado, owner_id omitido cai no default auth.uid() e a
-- policy owner_insert confere — restore em conta nova nasce da conta
-- nova. Só restore via SQL Editor (uid null) exige owner_id explícito.
-- Idempotente: reaplicar é seguro (backfill só onde null; se já tudo
-- tem dono, não exige usuária única).
-- ============================================================================

begin;

-- Independência de ordem vs 043 (mesma definição).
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

do $$
declare
  privadas text[] := array[
    'estab','anexos','checklist','visitas','exigencias','respostas',
    'financeiro','tempo','agenda','rotina','contadores','docs','versoes',
    'casos','arts','pacs','insumos','produtos','produto_insumos',
    'produto_rotulos','revisao_classificacao','assistente_recebidos',
    'assistente_acoes','operacao_registros','auditorias',
    'treinamento_progresso','verificacoes_eficacia','modelos','precos',
    'portfolio'];
  catalogo text[] := array[
    'monitor','perigos','checklist_setor','treinamentos',
    'referencias_temperatura','verificacoes'];
  com_delete text[] := array['anexos','checklist','visitas','assistente_recebidos'];
  com_estab text[] := array[
    'anexos','checklist','visitas','exigencias','financeiro','tempo',
    'docs','arts','pacs','insumos','produtos','revisao_classificacao',
    'operacao_registros','auditorias','assistente_recebidos',
    'assistente_acoes','treinamento_progresso'];
  t text;
  dona uuid;
  candidatas int;
  sem_dono boolean := false;
  n bigint;
begin
  -- Colunas primeiro (sem backfill ainda) p/ saber se há linha sem dono.
  foreach t in array privadas || catalogo loop
    execute format(
      'alter table public.%I add column if not exists owner_id uuid '
      || 'references auth.users(id) on delete restrict', t);
    execute format(
      'alter table public.%I alter column owner_id set default auth.uid()', t);
    execute format('select count(*) from public.%I where owner_id is null', t)
      into n;
    if n > 0 and t = any(privadas) then sem_dono := true; end if;
  end loop;

  if sem_dono then
    select count(*), (array_agg(id))[1] into candidatas, dona
    from auth.users
    where coalesce(raw_app_meta_data ->> 'papel', '') <> 'automacao_vigilancia';
    if candidatas <> 1 then
      raise exception
        '§83/045 ABORTADA: % usuárias candidatas a dona (esperado 1). '
        'Nada foi alterado. Defina a dona manualmente e reaplique.',
        candidatas;
    end if;
    foreach t in array privadas || catalogo loop
      execute format(
        'update public.%I set owner_id = %L where owner_id is null', t, dona);
    end loop;
  end if;

  foreach t in array privadas loop
    execute format('alter table public.%I alter column owner_id set not null', t);
    execute format('create index if not exists %I on public.%I (owner_id)',
      t || '_owner_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I',
      t || '_select_authenticated', t);
    execute format('drop policy if exists %I on public.%I',
      t || '_insert_authenticated', t);
    execute format('drop policy if exists %I on public.%I',
      t || '_update_authenticated', t);
    execute format('drop policy if exists %I on public.%I',
      t || '_delete_authenticated', t);
    execute format('drop policy if exists owner_select on public.%I', t);
    execute format(
      'create policy owner_select on public.%I for select to authenticated '
      || 'using (owner_id = (select auth.uid()))', t);
    execute format('drop policy if exists owner_insert on public.%I', t);
    execute format(
      'create policy owner_insert on public.%I for insert to authenticated '
      || 'with check (owner_id = (select auth.uid()))', t);
    if t <> 'assistente_acoes' then
      execute format('drop policy if exists owner_update on public.%I', t);
      execute format(
        'create policy owner_update on public.%I for update to authenticated '
        || 'using (owner_id = (select auth.uid())) '
        || 'with check (owner_id = (select auth.uid()))', t);
    end if;
    if t = any(com_delete) then
      execute format('drop policy if exists owner_delete on public.%I', t);
      execute format(
        'create policy owner_delete on public.%I for delete to authenticated '
        || 'using (owner_id = (select auth.uid()))', t);
    end if;
    -- Filho não aponta p/ cliente de outra dona (FK não respeita RLS).
    if t = any(com_estab) then
      execute format('drop policy if exists vinculo_estab_dona on public.%I', t);
      execute format(
        'create policy vinculo_estab_dona on public.%I as restrictive '
        || 'for all to authenticated '
        || 'using (estab_id is null or exists (select 1 from public.estab e '
        || 'where e.id = estab_id and e.owner_id = (select auth.uid()))) '
        || 'with check (estab_id is null or exists (select 1 from public.estab e '
        || 'where e.id = estab_id and e.owner_id = (select auth.uid())))', t);
    end if;
  end loop;

  foreach t in array catalogo loop
    execute format('create index if not exists %I on public.%I (owner_id)',
      t || '_owner_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I',
      t || '_select_authenticated', t);
    execute format('drop policy if exists %I on public.%I',
      t || '_insert_authenticated', t);
    execute format('drop policy if exists %I on public.%I',
      t || '_update_authenticated', t);
    execute format('drop policy if exists %I on public.%I',
      t || '_delete_authenticated', t);
    execute format('drop policy if exists catalogo_select on public.%I', t);
    execute format(
      'create policy catalogo_select on public.%I for select '
      || 'to authenticated using (true)', t);
    execute format('drop policy if exists catalogo_insert on public.%I', t);
    execute format(
      'create policy catalogo_insert on public.%I for insert '
      || 'to authenticated with check (owner_id = (select auth.uid()))', t);
    execute format('drop policy if exists catalogo_update on public.%I', t);
    if t = 'monitor' then
      execute format(
        'create policy catalogo_update on public.%I for update '
        || 'to authenticated '
        || 'using (owner_id = (select auth.uid()) or public.eh_usuario_automacao()) '
        || 'with check (owner_id = (select auth.uid()) or public.eh_usuario_automacao())', t);
    else
      execute format(
        'create policy catalogo_update on public.%I for update '
        || 'to authenticated using (owner_id = (select auth.uid())) '
        || 'with check (owner_id = (select auth.uid()))', t);
    end if;
    if t = 'referencias_temperatura' then
      execute format('drop policy if exists catalogo_delete on public.%I', t);
      execute format(
        'create policy catalogo_delete on public.%I for delete '
        || 'to authenticated using (owner_id = (select auth.uid()))', t);
    end if;
  end loop;
end $$;

-- Storage: objeto só da dona (dono gravado ou linha vinculada cobre
-- objetos antigos com dono null). INSERT amarrado (§84): dono nulo
-- (o Storage preenche) ou a própria usuária — nunca em nome de outra
-- conta; órfão de outra conta não é legível nem gravável por cima.
-- Coluna de dono resolvida dinamicamente: owner_id (text, Supabase
-- novo) tem precedência; owner (uuid, antigo) como fallback; cast
-- ::text dos dois lados torna a policy válida nos dois tipos. Sem
-- nenhuma das colunas, só a linha vinculada libera leitura/exclusão.
do $$
declare
  dono text;        -- predicado "objeto é da usuária logada"
  dono_insert text; -- predicado de INSERT (nulo ou própria)
begin
  if exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'storage' and c.relname = 'objects'
  ) then
    if exists (select 1 from information_schema.columns
               where table_schema = 'storage' and table_name = 'objects'
                 and column_name = 'owner_id') then
      dono := 'owner_id::text = (select auth.uid())::text';
      dono_insert := '(owner_id is null or owner_id::text = (select auth.uid())::text)';
    elsif exists (select 1 from information_schema.columns
                  where table_schema = 'storage' and table_name = 'objects'
                    and column_name = 'owner') then
      dono := 'owner::text = (select auth.uid())::text';
      dono_insert := '(owner is null or owner::text = (select auth.uid())::text)';
    else
      dono := 'false';
      dono_insert := 'true';
    end if;
    execute 'drop policy if exists "storage_anexos_select_authenticated" on storage.objects';
    execute 'drop policy if exists "storage_anexos_insert_authenticated" on storage.objects';
    execute 'drop policy if exists "storage_anexos_update_authenticated" on storage.objects';
    execute 'drop policy if exists "storage_anexos_delete_authenticated" on storage.objects';
    execute 'drop policy if exists "storage_exigencias_select_authenticated" on storage.objects';
    execute 'drop policy if exists "storage_exigencias_insert_authenticated" on storage.objects';
    execute 'drop policy if exists "storage_exigencias_update_authenticated" on storage.objects';
    execute 'drop policy if exists "storage_exigencias_delete_authenticated" on storage.objects';
    execute 'drop policy if exists "dona_anexos_select" on storage.objects';
    execute format($p$create policy "dona_anexos_select" on storage.objects
      for select to authenticated using (
        bucket_id = 'anexos' and (
          %s
          or exists (select 1 from public.anexos a
                     where a.asset_id = name and a.owner_id = (select auth.uid()))
          or exists (select 1 from public.assistente_recebidos r
                     where r.asset_id = name and r.owner_id = (select auth.uid()))
        ))$p$, dono);
    execute 'drop policy if exists "dona_anexos_insert" on storage.objects';
    execute format($p$create policy "dona_anexos_insert" on storage.objects
      for insert to authenticated
      with check (bucket_id = 'anexos' and %s)$p$, dono_insert);
    execute 'drop policy if exists "dona_anexos_update" on storage.objects';
    execute format($p$create policy "dona_anexos_update" on storage.objects
      for update to authenticated
      using (bucket_id = 'anexos' and %s)
      with check (bucket_id = 'anexos' and %s)$p$, dono, dono);
    execute 'drop policy if exists "dona_anexos_delete" on storage.objects';
    execute format($p$create policy "dona_anexos_delete" on storage.objects
      for delete to authenticated using (
        bucket_id = 'anexos' and (
          %s
          or exists (select 1 from public.anexos a
                     where a.asset_id = name and a.owner_id = (select auth.uid()))
          or exists (select 1 from public.assistente_recebidos r
                     where r.asset_id = name and r.owner_id = (select auth.uid()))
        ))$p$, dono);
    execute 'drop policy if exists "dona_exigencias_select" on storage.objects';
    execute format($p$create policy "dona_exigencias_select" on storage.objects
      for select to authenticated using (
        bucket_id = 'exigencias' and (
          %s
          or exists (select 1 from public.exigencias e
                     where e.arquivo_asset_id = name
                       and e.owner_id = (select auth.uid()))
        ))$p$, dono);
    execute 'drop policy if exists "dona_exigencias_insert" on storage.objects';
    execute format($p$create policy "dona_exigencias_insert" on storage.objects
      for insert to authenticated
      with check (bucket_id = 'exigencias' and %s)$p$, dono_insert);
    execute 'drop policy if exists "dona_exigencias_update" on storage.objects';
    execute format($p$create policy "dona_exigencias_update" on storage.objects
      for update to authenticated
      using (bucket_id = 'exigencias' and %s)
      with check (bucket_id = 'exigencias' and %s)$p$, dono, dono);
    execute 'drop policy if exists "dona_exigencias_delete" on storage.objects';
    execute format($p$create policy "dona_exigencias_delete" on storage.objects
      for delete to authenticated using (
        bucket_id = 'exigencias' and (
          %s
          or exists (select 1 from public.exigencias e
                     where e.arquivo_asset_id = name
                       and e.owner_id = (select auth.uid()))
        ))$p$, dono);
    -- Bucket aceita .docx (app já valida; sem isso upload docx falha).
    execute $p$update storage.buckets
      set allowed_mime_types = array[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg', 'image/png', 'image/webp']
      where id in ('anexos', 'exigencias')$p$;
  end if;
end $$;

-- anon sem grant em public (job usa login = authenticated, não anon).
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

commit;

-- VERIFICAÇÃO (rodar depois, fora da transação):
-- select tablename, rowsecurity from pg_tables where schemaname='public';
-- select tablename, policyname, qual, with_check from pg_policies
--  where schemaname in ('public','storage')
--    and (qual = 'true' or with_check = 'true');
--   → esperado: só catalogo_select (leitura de catálogo).
-- ROLLBACK: restaurar snapshot do checkpoint (policies antigas estão
-- nas migrações 002–038; owner_id pode ficar, é inofensivo).
