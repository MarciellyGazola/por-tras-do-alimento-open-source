-- ============================================================================
-- 057 — Onda 3: espelhos zerados + paleta/1.712 fonte direta + monitor
-- ----------------------------------------------------------------------------
-- PREPARADA, NÃO APLICAR sem checkpoint (snapshot → teste → verificar
-- → produção). Evidência DOU/MAPA/Anvisa + genealogia:
-- docs/fontes/rtiq-onda3.md (verificado 2026-12-13).
-- Curadoria: scripts/catalogo-riispoa/curadoria-rtiq-onda3.json
-- (aplicar-curadoria-rtiq-onda3.py gera este arquivo + o seed demo).
--
-- RESULTADO: catálogo 173 = 126 confirmado + 47 quarentena (pescado
-- 24 + 13), números inalterados; fonte_oficial=false 2→0 (linguiça
-- IN 4/2000 Anexo III e bebida láctea Portaria 1.174/2024 confirmadas
-- no texto oficial MAPA, seguem quarentena por revisão); paleta
-- cozida com PDF oficial da IN 6/2001; 4 linhas da Portaria
-- SDA/MAPA nº 1.712/2026 com link direto do DOU (art. 19 revoga a
-- IN MAPA 21/2017). Monitor: 5 normas a conferir → vigente
-- (Portaria 210/1998, Portaria 365/2021, RDC 216/2004, RIISPOA
-- Decreto 9.013/2017, RDC 727/2022) — as 3 últimas já vigentes no
-- banco pelas migrações 018/020, a guarda as torna no-op lá.
--
-- GUARDA: espelho só atualiza linha ainda em fonte_oficial=false;
-- troca de fonte_url só se ainda for a URL antiga conhecida; monitor
-- só atinge linha ainda 'a conferir'. Linha já curada/editada no
-- banco NÃO é sobrescrita — conferir na verificação abaixo e mesclar
-- à mão se divergir. Idempotente (reaplicar é no-op). Só UPDATE nas
-- colunas nascidas na 028 + upsert guardado no monitor; sem DELETE,
-- RLS inalterada. rtiq_status (050) segue derivado no app
-- (catalogoNivel3Logic.ts).
-- ============================================================================

begin;

update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port11742024RTBebidaLctea2.pdf', fonte_oficial = true, observacao = 'Com ou sem adição. DOU 05/09/2024; alterada pela Portaria SDA/MAPA nº 1.333/2025; nova alteração em consulta pública (Portaria SDA/MAPA nº 1.469/2025, 24/11/2025–08/01/2026): https://www.in.gov.br/web/dou/-/portaria-sda/mapa-n-1.469-de-21-de-novembro-de-2025-*-670727842. Onda 3 (13/12/2026): sai do espelho — confirmado no texto oficial MAPA da Portaria SDA/MAPA nº 1.174, de 03/09/2024 (DOU 05/09/2024, Ed. 172, Seção 1, p. 6; arts. 1º–5º, 15–16 conferidos); genealogia: art. 18 (prazo de adequação) alterado pela Portaria nº 1.333, de 21/07/2025 (DOU 23/07/2025; até 01/06/2026) e pela Portaria nº 1.628, de 15/05/2026 (DOU 18/05/2026; até 01/06/2027); vigente na lista oficial MAPA (13/12/2026). Segue quarentena pela consulta pública da Portaria nº 1.469/2025 — cobrar pelo texto vigente.', verificado_em = '2026-12-13' where id = 'bebida-lactea' and fonte_oficial = false;
update public.produtos_padrao set fonte_url = 'https://www.in.gov.br/web/dou/-/portaria-sda/mapa-n-1.712-de-23-de-novembro-de-2026-745823636', observacao = 'Imersão/aspersão, máx. 5% de solução de tratamento (art. 11, §§ 4º–5º); formas limitadas aos itens XIII, XIV, XV, XVI, XVIII, XXI e XXV do Anexo I (art. 5º, parágrafo único). Prazos de adequação do art. 18; art. 19 revoga a IN MAPA nº 21/2017. Onda 3 (13/12/2026): link direto do DOU capturado (DOU 24/11/2026, Ed. 220, Seção 1, p. 7) e texto integral relido no PDF oficial MAPA da Portaria SDA/MAPA nº 1.712, de 23/11/2026; vigente na lista oficial MAPA (13/12/2026).', verificado_em = '2026-12-13' where id = 'file-de-peixe-congelado-com-aditivos' and fonte_url = 'https://www.gov.br/mpa/pt-br/assuntos/noticias/o-pescado-e-uma-proteina-que-nao-nasceu-para-ser-coadjuvante-e-protagonista-afirma-edipo-araujo-ao-assinar-portaria-que-atualiza-regras-para-produtos-de-peixe-congelado';
update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy_of_IN042000RTcmssalsichamortadelalinguia.pdf', fonte_oficial = true, observacao = 'Revisão/modernização em tramitação em 2026 (Nota Técnica nº 11/2026/DINRI/CGPE/DIPOA/SDA/MAPA, proc. 21000.017492/2026-90; consulta pública prevista; RTIQ atual segue vigente até a publicação do novo ato). ''Linguiça Blumenau'' NÃO consta como designação própria no item 2.3 do Anexo III (a nota do item 4.1.2 a cita entre as que não admitem proteína não cárnica) — não virou subtipo. Onda 3 (13/12/2026): sai do espelho — confirmado no texto oficial MAPA da IN SDA nº 4, de 31/03/2000 (DOU 05/04/2000), Anexo III — RTIQ de Linguiça (calabresa/portuguesa/toscana/paio no item 2.2); genealogia: notas do item 4.1.2 com redação da IN nº 44/2011 e subitem 4.1.2 alterado pela IN nº 33, de 05/09/2017 (DOU 15/09/2017); vigente na lista oficial MAPA (13/12/2026). Segue quarentena pela revisão NT 11/2026 — cobrar pelo texto vigente.', verificado_em = '2026-12-13' where id = 'linguica' and fonte_oficial = false;
update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN62001RTcarneospaletasalgadosempanadospresserranopratopronto.pdf', observacao = 'Onda 2 (13/12/2026): IN SDA nº 6, de 15/02/2001, vigente na lista oficial MAPA. Onda 3 (13/12/2026): PDF oficial capturado — texto MAPA/SISLEGIS da IN SDA nº 6, de 15/02/2001 (DOU 19/02/2001), art. 1º e Anexo I — RTIQ de Paleta Cozida conferidos; o cabeçalho do texto registra alteração pela IN nº 17, de 29/05/2018 (produto cárneo temperado), sem revogação do Anexo I localizada; vigente na lista oficial MAPA (13/12/2026). Nenhuma revisão localizada nas fontes consultadas.', verificado_em = '2026-12-13' where id = 'paleta-cozida' and fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao';
update public.produtos_padrao set fonte_url = 'https://www.in.gov.br/web/dou/-/portaria-sda/mapa-n-1.712-de-23-de-novembro-de-2026-745823636', observacao = 'DOU 24/11/2026, Ed. 220, Seção 1, p. 7; art. 20 vigência na publicação; art. 18: 1 ano para rotulagem, 180 dias para processo/autocontrole; art. 19 revoga a IN MAPA nº 21/2017. Onda 3 (13/12/2026): link direto do DOU capturado e texto integral relido no PDF oficial MAPA da Portaria SDA/MAPA nº 1.712, de 23/11/2026 — glaciamento até 12% do peso líquido declarado e água do glaciamento fora do peso líquido (art. 7º, caput e § 2º); congelamento concluído a −18 °C ou inferior no centro térmico (art. 3º, § 2º) e manutenção a temperatura não superior a −18 °C (art. 13, I); Anexo I com 26 formas (I–XXVI); vigente na lista oficial MAPA (13/12/2026). Carteira Balbinotti: filé de tilápia congelado glaciado reembalado com rótulo próprio.', verificado_em = '2026-12-13' where id = 'peixe-congelado' and fonte_url = 'https://www.gov.br/mpa/pt-br/assuntos/noticias/o-pescado-e-uma-proteina-que-nao-nasceu-para-ser-coadjuvante-e-protagonista-afirma-edipo-araujo-ao-assinar-portaria-que-atualiza-regras-para-produtos-de-peixe-congelado';
update public.produtos_padrao set fonte_url = 'https://www.in.gov.br/web/dou/-/portaria-sda/mapa-n-1.712-de-23-de-novembro-de-2026-745823636', observacao = 'Prazos de adequação do art. 18 (1 ano rotulagem, 180 dias processo/autocontrole); art. 19 revoga a IN MAPA nº 21/2017. Onda 3 (13/12/2026): link direto do DOU capturado (DOU 24/11/2026, Ed. 220, Seção 1, p. 7) e texto integral relido no PDF oficial MAPA da Portaria SDA/MAPA nº 1.712, de 23/11/2026; vigente na lista oficial MAPA (13/12/2026).', verificado_em = '2026-12-13' where id = 'peixe-salmourado-congelado' and fonte_url = 'https://www.gov.br/mpa/pt-br/assuntos/noticias/o-pescado-e-uma-proteina-que-nao-nasceu-para-ser-coadjuvante-e-protagonista-afirma-edipo-araujo-ao-assinar-portaria-que-atualiza-regras-para-produtos-de-peixe-congelado';
update public.produtos_padrao set fonte_url = 'https://www.in.gov.br/web/dou/-/portaria-sda/mapa-n-1.712-de-23-de-novembro-de-2026-745823636', observacao = 'Conservação a bordo em salmoura, manutenção a temperatura não superior a −9 °C (art. 13, II). Prazos de adequação do art. 18 (1 ano rotulagem, 180 dias processo/autocontrole); art. 19 revoga a IN MAPA nº 21/2017. Onda 3 (13/12/2026): link direto do DOU capturado (DOU 24/11/2026, Ed. 220, Seção 1, p. 7) e texto integral relido no PDF oficial MAPA da Portaria SDA/MAPA nº 1.712, de 23/11/2026; vigente na lista oficial MAPA (13/12/2026).', verificado_em = '2026-12-13' where id = 'peixe-salmourado-congelado-para-conserva' and fonte_url = 'https://www.gov.br/mpa/pt-br/assuntos/noticias/o-pescado-e-uma-proteina-que-nao-nasceu-para-ser-coadjuvante-e-protagonista-afirma-edipo-araujo-ao-assinar-portaria-que-atualiza-regras-para-produtos-de-peixe-congelado';

insert into public.monitor (norma, url_fonte, status, verificada_em) values
  ('portaria-mapa-210-1998', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port2101998abatedeaves.pdf', 'vigente', '2026-12-13T12:00:00-03:00'::timestamptz),
  ('portaria-mapa-365-2021', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port3652021Abatehumanitrio.pdf', 'vigente', '2026-12-13T12:00:00-03:00'::timestamptz),
  ('rdc-anvisa-216-2004', 'https://bvsms.saude.gov.br/bvs/saudelegis/anvisa/2004/res0216_15_09_2004.html', 'vigente', '2026-12-13T12:00:00-03:00'::timestamptz),
  ('riispoa-decreto-9013-2017', 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm', 'vigente', '2026-12-13T12:00:00-03:00'::timestamptz),
  ('rdc-anvisa-727-2022', 'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279', 'vigente', '2026-12-13T12:00:00-03:00'::timestamptz)
on conflict (norma) do update set
  url_fonte = excluded.url_fonte,
  status = excluded.status,
  verificada_em = excluded.verificada_em
where monitor.status = 'a conferir';

commit;

-- Verificação pós-aplicação (rodar à mão, não faz parte da migração):
-- select count(*) filter (where fonte_oficial = false) as espelho,
--        count(*) filter (where revisao_em_tramitacao) as revisao
--   from public.produtos_padrao;
-- esperado: espelho = 0, revisao = 11.
-- select norma, status from public.monitor where norma in
--   ('portaria-mapa-210-1998','portaria-mapa-365-2021',
--    'rdc-anvisa-216-2004','riispoa-decreto-9013-2017',
--    'rdc-anvisa-727-2022');
-- esperado: 5 vigentes.
