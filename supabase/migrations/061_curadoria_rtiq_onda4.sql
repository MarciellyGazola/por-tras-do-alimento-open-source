-- ============================================================================
-- 061 — Onda 4: fonte direta das revisões + monitor IN 10/2017 e 20/2016
-- ----------------------------------------------------------------------------
-- PREPARADA, NÃO APLICAR sem checkpoint (snapshot → teste → verificar
-- → produção). Evidência DOU/MAPA + genealogia + fonte estruturada
-- (URL, órgão, ato, DOU, verificado_em, reconferir até 2027-03-13;
-- hash_conteudo não calculado nesta onda — vigilância diária
-- preenche ao baixar, nunca inventar): docs/fontes/rtiq-onda4.md
-- (verificado 2026-12-13). Curadoria:
-- scripts/catalogo-riispoa/curadoria-rtiq-onda4.json
-- (aplicar-curadoria-rtiq-onda4.py gera este arquivo + o seed demo).
--
-- RESULTADO: catálogo 173 = 126 confirmado + 47 quarentena (pescado
-- 24 + 13), números inalterados — 8 linhas em revisão que apontavam
-- para a lista genérica/NT ganham PDF oficial direto MAPA (peixe
-- fresco Portaria 185/1997; atuns/bonitos IN 46/2011; carne maturada
-- Portaria 723/2022; presunto cru/Parma/linguiça colonial IN 22/2000;
-- leite aromatizado IN 26/2007) e SEGUEM quarentena por revisão em
-- tramitação. Monitor: 2 normas a conferir → vigente (IN SDA
-- 10/2017 PNCEBT — página oficial MAPA atualizada 10/12/2026;
-- IN MAPA 20/2016 Salmonella avícola/SIF — PDF oficial SISLEGIS na
-- lista MAPA + página Salmonella atualizada 11/11/2026).
--
-- GUARDA: troca de fonte_url só se ainda for a URL antiga conhecida;
-- monitor só atinge linha ainda 'a conferir'. Linha já curada/editada
-- no banco NÃO é sobrescrita — conferir na verificação abaixo e
-- mesclar à mão se divergir. Idempotente (reaplicar é no-op). Só
-- UPDATE nas colunas nascidas na 028 + upsert guardado no monitor;
-- sem DELETE, sem tabela nova, RLS inalterada. rtiq_status (050)
-- segue derivado no app (catalogoNivel3Logic.ts).
-- ============================================================================

begin;

update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port7232022RTcarnematuradabovino.pdf', observacao = 'Revisão em tramitação (Nota Técnica nº 1/2025/DINRI/CGPE/DIPOA/SDA/MAPA, proc. 21000.027025/2026-78); RTIQ atual segue vigente até a publicação do novo ato. Onda 4 (13/12/2026): PDF oficial direto capturado na lista MAPA — Portaria SDA nº 723/2022 (DOU 26/12/2022; art. 1º RTIQ carne maturada de bovino, art. 14 vigência 02/01/2023); vigente na lista oficial MAPA (13/12/2026). Segue quarentena pela revisão — cobrar pelo texto vigente.', verificado_em = '2026-12-13' where id = 'carne-maturada-de-bovino' and fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao';
update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN462011RTAtumeBonito.pdf', observacao = 'Denominação nos arts. 7º–8º; formas art. 5º, I–III. Onda 1 (12/12/2026): fonte oficial confirmada (IN nº 46, de 15/12/2011, DOU 16/12/2011, nº 241, Seção 1, p. 25; vigente na lista oficial MAPA), MAS revisão em tramitação — Nota Técnica nº 28/2026/DINRI/CGPE/DIPOA/SDA/MAPA (proc. 21000.035651/2026-38) propõe atualizar o RTIQ (amostragem/Codex CXS 70-1981). Segue em quarentena até a publicação do novo ato; cobrar pelo texto vigente. Onda 4 (13/12/2026): PDF oficial direto capturado na lista MAPA (IN nº 46/2011, art. 1º RTIQ conservas de atuns e bonitos; art. 10, I remete a matéria-prima à Portaria 185/1997); vigente na lista oficial MAPA (13/12/2026). Segue quarentena pela NT 28/2026 — cobrar pelo texto vigente.', verificado_em = '2026-12-13' where id = 'conserva-de-atuns' and fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao';
update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN462011RTAtumeBonito.pdf', observacao = 'Onda 1 (12/12/2026): fonte oficial confirmada (IN nº 46/2011, DOU 16/12/2011, nº 241, p. 25; vigente na lista oficial MAPA), MAS revisão em tramitação (NT nº 28/2026/DINRI, proc. 21000.035651/2026-38). Segue em quarentena até a publicação do novo ato; cobrar pelo texto vigente. Onda 4 (13/12/2026): PDF oficial direto capturado na lista MAPA (IN nº 46/2011); vigente na lista oficial MAPA (13/12/2026). Segue quarentena pela NT 28/2026 — cobrar pelo texto vigente.', verificado_em = '2026-12-13' where id = 'conserva-de-bonitos' and fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao';
update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN262007RTleitearomatizado.pdf', observacao = 'Revisão em andamento (Nota Técnica 42/2025, proc. 21000.059769/2023-17). Onda 4 (13/12/2026): PDF oficial direto capturado na lista MAPA — texto SISLEGIS da IN MAPA nº 26/2007 (DOU 15/06/2007; art. 1º RTIQ leite aromatizado, art. 4º vigência na publicação); vigente na lista oficial MAPA (13/12/2026). Segue quarentena pela revisão — cobrar pelo texto vigente.', verificado_em = '2026-12-13' where id = 'leite-aromatizado' and fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao';
update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN222000RTsalamesalaminhocopaprescrupresparmalingcolpepperoni.pdf', observacao = 'Linha própria, distinta da linguiça genérica (IN 4/2000, Anexo III). Incluída na revisão da linguiça em tramitação (NT 11/2026, item 3). Onda 4 (13/12/2026): fonte_url deixa de apontar para a NT da revisão e passa ao PDF oficial direto da IN SDA nº 22/2000 (DOU 03/08/2000; Anexo XIV — Linguiça Colonial; art. 1º com redação da IN nº 92/2020), vigente na lista oficial MAPA (13/12/2026). Segue quarentena pela revisão NT 11/2026 — cobrar pelo texto vigente.', verificado_em = '2026-12-13' where id = 'linguica-colonial' and fonte_url = 'https://www.gov.br/agricultura/pt-br/acesso-a-informacao/bpr/analise-de-impacto-regulatorio/nota-tecnica-de-dispensa-de-analise-impacto-regulatorio/sda/2026/21000-0174922026-90.pdf';
update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port1851997RTpeixefresco.pdf', observacao = 'Internaliza a Resolução Mercosul GMC 40/94. Atualização em elaboração (Nota Técnica 14/2026/DINRI/CGPE/DIPOA/SDA/MAPA, proc. 21000.017557/2026-05; proposta RTIQ peixe fresco/resfriado/descongelado também no proc. 21000.059079/2024-31, CSPES 10/12/2025 — GTT previsto jan/2026; alteração depende de discussão no Mercosul). RTIQ atual (Portaria MAPA nº 185, de 13/05/1997) segue vigente na lista oficial MAPA. Onda 1 (12/12/2026): segue em quarentena por revisão em tramitação. Onda 4 (13/12/2026): PDF oficial direto capturado na lista MAPA — texto SISLEGIS da Portaria nº 185/1997 (DOU 19/05/1997; art. 1º aprova o RTIQ de Peixe Fresco inteiro/eviscerado, art. 2º vigência 60 dias após publicação, internaliza a Resolução Mercosul GMC 40/94); vigente na lista oficial MAPA (13/12/2026). Segue quarentena pela revisão em tramitação — cobrar pelo texto vigente.', verificado_em = '2026-12-13' where id = 'peixe-fresco' and fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao';
update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN222000RTsalamesalaminhocopaprescrupresparmalingcolpepperoni.pdf', observacao = 'Anexo conferido no texto integral da IN 22/2000 (DOU 03/08/2000): a ordem dos anexos segue a ordem do art. 1º (I Copa, II Jerked Beef, XIV Lingüiça Colonial, XV Pepperoni confirmados nos títulos). Onda 2 (13/12/2026, achado de genealogia): revisão em tramitação — Nota Técnica nº 4/2026/DINRI/CGPE/DIPOA/SDA/MAPA (proc. 21000.016853/2026-81) propõe revisão/atualização/modernização do RTIQ de presunto cru (Anexo IV da IN 22/2000), com consulta pública prevista. Volta à quarentena por coerência; cobrar pelo texto vigente, que segue na lista oficial MAPA. Onda 4 (13/12/2026): PDF oficial direto capturado na lista MAPA — texto SISLEGIS da IN SDA nº 22/2000 (DOU 03/08/2000; art. 1º com redação da IN nº 92/2020); vigente na lista oficial MAPA (13/12/2026). Segue quarentena pela revisão NT 4/2026 — cobrar pelo texto vigente.', verificado_em = '2026-12-13' where id = 'presunto-cru' and fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao';
update public.produtos_padrao set fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN222000RTsalamesalaminhocopaprescrupresparmalingcolpepperoni.pdf', observacao = 'Anexo conferido no texto integral da IN 22/2000 (DOU 03/08/2000): a ordem dos anexos segue a ordem do art. 1º (I Copa, II Jerked Beef, XIV Lingüiça Colonial, XV Pepperoni confirmados nos títulos). Onda 2 (13/12/2026, achado de genealogia): revisão em tramitação — Nota Técnica nº 1/2025/DINRI/CGPE/DIPOA/SDA/MAPA (proc. 21000.016780/2026-27, assinada em 10/02/2026) propõe revisão/atualização/modernização do RTIQ de presunto tipo Parma (Anexo III da IN 22/2000), com consulta pública prevista. Volta à quarentena por coerência; cobrar pelo texto vigente, que segue na lista oficial MAPA. Onda 4 (13/12/2026): PDF oficial direto capturado na lista MAPA — IN SDA nº 22/2000 (DOU 03/08/2000; art. 1º com redação da IN nº 92/2020); vigente na lista oficial MAPA (13/12/2026). Segue quarentena pela revisão — cobrar pelo texto vigente.', verificado_em = '2026-12-13' where id = 'presunto-tipo-parma' and fonte_url = 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao';

insert into public.monitor (norma, url_fonte, status, verificada_em) values
  ('in-sda-mapa-10-2017', 'https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/saude-animal/programas-de-saude-animal/pncebt/controle-e-erradicacao-da-brucelose-e-tuberculose-pncebt', 'vigente', '2026-12-13T12:00:00-03:00'::timestamptz),
  ('in-mapa-20-2016', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN202016SalmonelaemavesPNCP.pdf', 'vigente', '2026-12-13T12:00:00-03:00'::timestamptz)
on conflict (norma) do update set
  url_fonte = excluded.url_fonte,
  status = excluded.status,
  verificada_em = excluded.verificada_em
where monitor.status = 'a conferir';

commit;

-- Verificação pós-aplicação (rodar à mão, não faz parte da migração):
-- select count(*) filter (where fonte_oficial = false) as espelho,
--        count(*) filter (where revisao_em_tramitacao) as revisao,
--        count(*) filter (where revisao_em_tramitacao
--          and fonte_url not like '%.pdf') as revisao_sem_pdf_direto
--   from public.produtos_padrao;
-- esperado: espelho = 0, revisao = 11, revisao_sem_pdf_direto = 0.
-- select norma, status from public.monitor where norma in
--   ('in-sda-mapa-10-2017','in-mapa-20-2016');
-- esperado: 2 vigentes.
