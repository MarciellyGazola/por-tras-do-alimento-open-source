-- ============================================================================
-- 054 — §104 veredito Claude: CP 1.362/2025 rebaixada + auditoria
-- ----------------------------------------------------------------------------
-- PREPARADA, NÃO APLICAR sem checkpoint (snapshot → teste → verificar
-- → produção). CP é consulta pública (proposta), não norma vigente:
-- modelos não podem citá-la como base/obrigação. Idempotente.
--
-- CORREÇÃO 12/12/2026 (aplicação devolveu erro/0 linhas):
--   * NÃO existe tabela `monitor_legislativo`. A tabela real é
--     `public.monitor` (004+012): id, norma (slug UNIQUE), url_fonte,
--     hash_conteudo, verificada_em, status ('a conferir'|'vigente'|
--     'revogada'), por, criado_em, atualizado_em, ultima_tentativa,
--     status_fonte. O slug da CP é
--     'cp-anvisa-1362-2025-bpf-appcc-pop' e o status correto é
--     'a conferir' — consulta pública nunca entra como 'vigente'.
--   * Modelos: a busca antiga era exata ('CP 1.362/2025') e quebrava
--     com corpo NULL / variantes ('CP ANVISA nº 1.362/2025',
--     'Consulta Pública ANVISA nº 1.362/2025', 'pós-CP 1.362/2025').
--     Na origem (025) são 70 linhas citando 1.362/2025, todas em
--     `modelos.corpo` (0 em pacs) — a busca agora é por
--     '%1.362/2025%' com coalesce, e o sufixo não duplica em
--     reaplicação. Se mesmo assim der 0 linhas, o NOTICE abaixo
--     registra a contagem: corpo vazio/ausente no banco, não erro
--     de sintaxe — conferir com a query de verificação no fim.
-- ============================================================================

begin;

-- 1) Monitor: slug da CP existe e fica 'a conferir' (nunca vigente).
insert into public.monitor (norma, url_fonte, status, por)
values (
  'cp-anvisa-1362-2025-bpf-appcc-pop',
  'https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-promove-dialogos-setoriais-sobre-propostas-regulatorias-de-boas-praticas-de-fabricacao-de-alimentos',
  'a conferir',
  '§104 — CP é consulta pública, não norma vigente'
)
on conflict (norma) do update
  set status = 'a conferir',
      url_fonte = coalesce(public.monitor.url_fonte, excluded.url_fonte),
      por = excluded.por
  where public.monitor.status is distinct from 'a conferir';

-- 2) Modelos: nota §104 + título rebaixado, sem duplicar em rerun.
do $$
declare
  n integer;
begin
  select count(*) into n
  from public.modelos
  where coalesce(titulo, '') ilike '%1.362/2025%'
     or coalesce(corpo, '') ilike '%1.362/2025%';
  raise notice '054: modelos citando 1.362/2025 = %', n;
end $$;

update public.modelos
set titulo = case
      when titulo ilike '%consulta pública%' then titulo
      else replace(replace(titulo,
        'NOVO — CP 1.362/2025', 'ANTECIPAÇÃO (consulta pública) — CP 1.362/2025'),
        'CP 1.362/2025', 'CP 1.362/2025 (consulta pública — proposta, não norma vigente)')
    end,
    corpo = case
      when coalesce(corpo, '') like '%NOTA §104: CP 1.362/2025%' then corpo
      else 'NOTA §104: CP 1.362/2025 é consulta pública — proposta, não norma vigente; não fundamenta obrigação, NC nem cobrança. Cobrar pelas normas vigentes citadas.'
        || E'\n\n' || coalesce(corpo, '')
    end
where coalesce(titulo, '') ilike '%1.362/2025%'
   or coalesce(corpo, '') ilike '%1.362/2025%';

update public.modelos
set corpo = replace(replace(replace(replace(corpo,
      'NOVO — CP', 'ANTECIPAÇÃO (consulta pública) — CP'),
      'NOVOS EXIGIDOS PELA', 'NOVOS PROPOSTOS NA'),
      'NOVO REQUISITO CP', 'REQUISITO PROPOSTO NA CP'),
      'passa a ser REQUISITO DE PROCESSO obrigatório', 'é proposto como requisito de processo (ainda não vigente)')
where coalesce(corpo, '') ilike '%1.362/2025%';

-- 3) Auditoria: nome/registro da auditora + metodologia marcável.
alter table public.auditorias
  add column if not exists auditora_nome text,
  add column if not exists auditora_registro text,
  add column if not exists metodologia_marcada jsonb not null default '[]'::jsonb;

commit;

-- Verificação (rodar depois, só leitura):
--   select norma, status, url_fonte from public.monitor
--    where norma = 'cp-anvisa-1362-2025-bpf-appcc-pop';
--   -- esperado: 1 linha, status 'a conferir'
--   select count(*) as modelos_cp,
--          count(*) filter (where corpo like '%NOTA §104%') as com_nota,
--          count(*) filter (where corpo is null or corpo = '') as corpo_vazio
--     from public.modelos
--    where coalesce(titulo,'') ilike '%1.362/2025%'
--       or coalesce(corpo,'') ilike '%1.362/2025%';
--   -- esperado: modelos_cp = com_nota (>0 se a 025 entrou);
--   -- modelos_cp = 0 => corpo/título sem a citação no banco
--   -- (conferir count(*) total de modelos e ids pop03–pop22).
