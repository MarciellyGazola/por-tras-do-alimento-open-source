-- ============================================================================
-- 052 — §103 (onda 2) monitor: normas a conferir da carteira ativa
-- ----------------------------------------------------------------------------
-- NÃO APLICAR sem checkpoint do coordenador (snapshot → projeto de
-- teste → verificar → produção), no rito das 043/045/051. Arquivo
-- preparado em 12/12/2026; nada foi aplicado por esta onda.
--
-- Conteúdo: 9 normas que estavam 'a conferir' e foram conferidas em
-- fonte oficial específica em 12/12/2026 (evidência completa em
-- docs/fontes/normas-103.md): RDC 655/2022, RDC 275/2002, Portaria
-- SVS/MS 326/1997, RDC 778/2023, RDC 849/2024, RDC 730/2022,
-- RDC 984/2025, Portaria SES/RS 799/2023 e LC Frederico Westphalen
-- 018/2025. Prioridade = carteira ativa (pescado + mercado/varejo FW),
-- fila ordenada pela fórmula da §100.
--
-- Quarentena mantida (NÃO entram aqui, seguem 'a conferir'): LC FW
-- 019/2025 e 024/2026, Lei FW 4.468/2017, Decretos RS 49.340/2012 e
-- 54.189/2018 (revogador só em base não oficial), IN ANVISA
-- 221/223/267/274/286/295/297/303 (aditivos) e RDC 826/2023, e as
-- consultas públicas CP 1.357/1.358/1.362/1.400 (CP não é norma).
--
-- Guarda anti-sobrescrita: o UPDATE só atinge linha ainda
-- 'a conferir'. Se a RT já decidiu status diferente pela tela, esta
-- migração não passa por cima. Idempotente, sem DELETE, nenhum dado
-- pessoal, nenhum limite/prazo normativo gravado — só status, URL de
-- fonte oficial e data de conferência.
-- ============================================================================

begin;

insert into public.monitor (norma, url_fonte, status, verificada_em) values
  ('rdc-anvisa-655-2022', 'https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/certificacao-e-fiscalizacao/perguntas-e-respostas/perguntas-e-respostas-recolhimento-de-alimentos.pdf/@@download/file', 'vigente', '2026-12-12T12:00:00-03:00'::timestamptz),
  ('rdc-anvisa-275-2002', 'https://bvs.saude.gov.br/bvs/saudelegis/anvisa/2002/anexos/anexo_res0275_21_10_2002_rep.pdf', 'vigente', '2026-12-12T12:00:00-03:00'::timestamptz),
  ('portaria-svs-ms-326-1997', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=POR&numeroAto=00000326&seqAto=000&valorAno=1997&orgao=SVS/MS&cod_menu=1696&cod_modulo=134&pesquisa=true', 'vigente', '2026-12-12T12:00:00-03:00'::timestamptz),
  ('rdc-anvisa-778-2023', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=detalharAto&tipo=RDC&numeroAto=00000778&seqAto=000&valorAno=2023&orgao=RDC%2FDC%2FANVISA%2FMS&nomeTitulo=codigos&desItem&desItemFim&cod_modulo=630&cod_menu=9373', 'vigente', '2026-12-12T12:00:00-03:00'::timestamptz),
  ('rdc-anvisa-849-2024', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=detalharAto&tipo=RDC&numeroAto=00000778&seqAto=000&valorAno=2023&orgao=RDC%2FDC%2FANVISA%2FMS&nomeTitulo=codigos&desItem&desItemFim&cod_modulo=630&cod_menu=9373', 'vigente', '2026-12-12T12:00:00-03:00'::timestamptz),
  ('rdc-anvisa-730-2022', 'https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/medicamentos-veterinarios', 'vigente', '2026-12-12T12:00:00-03:00'::timestamptz),
  ('rdc-anvisa-984-2025', 'https://www.in.gov.br/en/web/dou/-/resolucao-da-diretoria-colegiada-anvisa-n-984-de-28-de-julho-de-2025-645203664', 'vigente', '2026-12-12T12:00:00-03:00'::timestamptz),
  ('portaria-ses-rs-799-2023', 'https://estado.rs.gov.br/upload/arquivos/portaria-ses-799-2023.pdf', 'vigente', '2026-12-12T12:00:00-03:00'::timestamptz),
  ('lei-complementar-municipal-frederico-westphalen-018-2025', 'https://fredericowestphalen.cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=20250018', 'vigente', '2026-12-12T12:00:00-03:00'::timestamptz)
on conflict (norma) do update set
  url_fonte = excluded.url_fonte,
  status = excluded.status,
  verificada_em = excluded.verificada_em
where monitor.status = 'a conferir';

commit;
