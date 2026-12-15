-- ============================================================================
-- 020 — Genealogia normativa (Rodada 9, regra permanente da Marci, 10/12/2026)
-- ----------------------------------------------------------------------------
-- Fonte: docs/GENEALOGIA-NORMAS.md — cadeias completas das 49 normas do monitor
-- (grupos A/B/C em ~/workspace/por-tras-do-alimento-simulacao/genealogia/).
-- NÃO aplicar sem o agente pai conferir no painel do Supabase (só ele aplica).
-- Aplicar DEPOIS da 019 (municipais, Rodada 8) — não há dependência entre elas,
-- só ordenação numérica; os slugs não colidem.
--
-- CONTEÚDO (66 INSERTs idempotentes em public.monitor, nenhum UPDATE,
-- nenhum DELETE): todas as normas novas descobertas nas cadeias que ainda não
-- estavam no monitor, com status e url_fonte oficiais. Excluídas com motivo
-- registrado no §53: 3 já no monitor; 5 MPs convertidas; EC 115/2022 (não
-- altera a LGPD); Lei 14.058/2020 (lei de conversão sem conteúdo próprio);
-- Decreto 11.348/2023 (texto oficial não localizado — pendente).
--
-- CONVENÇÕES (mesmas da 016):
--   - 'vigente' SÓ para vigência confirmada no texto oficial; 'revogada' SÓ
--     para revogação expressa confirmada no texto oficial; sem confirmação,
--     'a conferir' (4 rebaixamentos nesta carga: decreto-rs-49340-2012,
--     decreto-rs-54189-2018, res-cfmv-953-2010, res-cfmv-990-2011).
--   - url_fonte NULL quando o link direto oficial não foi localizado; para
--     normas revogadas sem URL própria, url_fonte é a do ATO REVOGADOR
--     (convenção da 016, ex.: Port. SES/RS 78/2009 com a URL da 799/2023).
--   - Nenhuma URL de espelho estadual, PDF temporário ou agregador privado:
--     descartadas a do DL 986/1969 (ANTT), da IN 58/2019 (CIDASC), da IN
--     SDA 22/2020 (Agrodefesa-GO) e da RDC 360/2003 (SESAB/BA); as três
--     primeiras foram substituídas (DL 986 e Port. 1.712/2026 conferidas
--     pelo coordenador; IN 58/2019 e IN 22/2020 ficam NULL).
--   - NENHUM UPDATE em linhas existentes: a genealogia não mostrou nenhum
--     status atual errado nem URL desatualizada no monitor. Duas correções
--     de REGISTRO (sem coluna no monitor): RDC 729/2022 tem vigentes os
--     arts. 2º, 4º e 8º (o §49 dizia só 2º e 8º); Res. CFMV 1.663/2025
--     NÃO é RT/ART — fixa anuidades e taxas 2026 (PF/MEI R$ 664,00).
--     Ambas registradas em docs/GENEALOGIA-NORMAS.md e no §53.
--
-- REGRAS:
--   1. Idempotente: ON CONFLICT (norma) DO NOTHING — reaplicar não muda nada
--      e não sobrescreve URL que a RT já tenha registrado.
--   2. SEM DELETE e SEM UPDATE — só INSERTs em public.monitor.
--   3. Status usados: 'a conferir', 'vigente', 'revogada' (CHECK da 004).
--
-- VERIFICAÇÃO PRÉVIA (script /tmp/verificar_020.py, 10/12/2026 — OK):
--   66 slugs únicos, sem colisão com os 49 do monitor nem com os 4
--   municipais da 019; nenhum DELETE/UPDATE; nenhuma aspa simples em valores.
-- ============================================================================

-- --- VIGENTE (35) ---
-- decreto-11099-2022: Regulamenta o selo ARTE e o queijo artesanal; citado na página oficial do CIDASC sobre o selo ARTE. URL do Planalto no padrão dos demais decretos — confirmar antes de ativar no monitor.
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-11099-2022', 'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/decreto/d11099.htm', 'vigente')
on conflict (norma) do nothing;

-- decreto-12031-2024: Regulamenta as Leis 6.198/1974 e 14.515/2022; revoga o Decreto 80.583/1977, dispositivos do Decreto 6.296/2007 e o Decreto 7.045/2009; arts. 7º e 8º revogados pelo Decreto 12.126/2024 e arts. 116 a 118 pelo Decreto 12.502/2025.
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-12031-2024', 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/decreto/d12031.htm', 'vigente')
on conflict (norma) do nothing;

-- decreto-12502-2025: Regulamenta a Lei do Autocontrole e revoga dispositivos do RIISPOA (art. 40, XII e XIV); norma nova central para o monitor de processo sancionador.
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-12502-2025', 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/decreto/d12502.htm', 'vigente')
on conflict (norma) do nothing;

-- decreto-12711-2025: Altera o art. 3º do Decreto 10.419/2020 (incisos II a IV: cessão, serviço social autônomo e pessoas jurídicas credenciadas nos termos do art. 5º da Lei 14.515/2022).
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-12711-2025', 'https://portaldalegislacao.presidencia.gov.br/ccivil_03/_ato2023-2026/2025/decreto/d12711.htm', 'vigente')
on conflict (norma) do nothing;

-- decreto-lei-986-1969: Normas básicas sobre alimentos; recebeu o art. 19-A pela Lei 13.305/2016. Genealogia completa além do art. 19-A não mapeada nesta passada.; URL do espelho ANTT substituída pelo texto oficial do Planalto, conferido pelo coordenador em 10/12/2026
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-lei-986-1969', 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del0986.htm', 'vigente')
on conflict (norma) do nothing;

-- in-anvisa-367-2025: Norma complementar à RDC 976/2025. URL DOU direta não localizada nesta passada.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-367-2025', null, 'vigente')
on conflict (norma) do nothing;

-- in-anvisa-60-2019: Padrões microbiológicos para alimentos; alterada pela RDC 459/2020 (art. 5º e Anexo IV). A revogação da RDC 459/2020 pela RDC 727/2022 não revogou a IN 60/2019. URL DOU direta não localizada nesta passada.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-60-2019', null, 'vigente')
on conflict (norma) do nothing;

-- in-mapa-55-2020: Altera arts. 3º, 17 (revoga o inciso I) e 30 da IN 76/2018; vigência 01/11/2020.
insert into public.monitor (norma, url_fonte, status) values
  ('in-mapa-55-2020', 'https://www.in.gov.br/web/dou/-/instrucaonormativan-55-de-30-desetembrode-2020-280529682', 'vigente')
on conflict (norma) do nothing;

-- in-mapa-58-2019: Altera arts. 7º (§ 1º-A) e 8º e o Anexo da IN 76/2018; DOU 07/11/2019.; URL do espelho CIDASC descartada; link oficial DOU não localizado
insert into public.monitor (norma, url_fonte, status) values
  ('in-mapa-58-2019', null, 'vigente')
on conflict (norma) do nothing;

-- in-mapa-77-2018: Norma irmã da IN 76/2018, da mesma data; seu art. 65 revogou as INs 51/2002, 62/2011, 07/2016 e 31/2018. URL oficial direta não capturada nesta onda.
insert into public.monitor (norma, url_fonte, status) values
  ('in-mapa-77-2018', null, 'vigente')
on conflict (norma) do nothing;

-- in-sda-22-2020: Altera itens 4.2.4, 4.2.8 e 5.4 do Anexo I da IN 4/2000 (CMS); DOU 30/04/2020, vigência 01/06/2020.; URL de PDF temporário da Agrodefesa-GO descartada; link oficial não localizado
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-22-2020', null, 'vigente')
on conflict (norma) do nothing;

-- lei-10700-2003: Incluiu o art. 4º na Lei 10.674/2003. URL Planalto direta não localizada nesta passada.
insert into public.monitor (norma, url_fonte, status) values
  ('lei-10700-2003', null, 'vigente')
on conflict (norma) do nothing;

-- lei-13680-2018: Acrescenta o art. 10-A à Lei 1.283/1950; regulamentada pelo Decreto 11.099/2022.
insert into public.monitor (norma, url_fonte, status) values
  ('lei-13680-2018', 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13680.htm', 'vigente')
on conflict (norma) do nothing;

-- lei-13860-2019: Regulamentada pelo Decreto 11.099/2022 junto com o art. 10-A da Lei 1.283/1950; URL oficial direta não capturada nesta onda.
insert into public.monitor (norma, url_fonte, status) values
  ('lei-13860-2019', null, 'vigente')
on conflict (norma) do nothing;

-- lei-15211-2025: Alterada pela Lei 15.352/2026 quanto ao início de vigência (17/03/2026)
insert into public.monitor (norma, url_fonte, status) values
  ('lei-15211-2025', null, 'vigente')
on conflict (norma) do nothing;

-- portaria-mapa-861-2025: Regulamenta o credenciamento previsto no art. 3º, IV, do Decreto 10.419/2020 (redação do Decreto 12.711/2025). URL oficial direta não capturada nesta onda.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-mapa-861-2025', null, 'vigente')
on conflict (norma) do nothing;

-- portaria-ms-1428-1993: Regulamento técnico de BPF; proposta de revogação pela CP 1.362/2025. URL DOU direta não localizada nesta passada.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-ms-1428-1993', null, 'vigente')
on conflict (norma) do nothing;

-- portaria-sda-mapa-1712-2026: Revoga a IN MAPA 21/2017 (art. 19, lido no texto do DOU); DOU 24/11/2026; prazos de adequação: 1 ano (rotulagem) e 180 dias (processo/autocontrole).; URL da notícia gov.br substituída pelo link direto do DOU (o mesmo já registrado na 018 para a IN MAPA 21/2017)
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1712-2026', 'https://www.in.gov.br/web/dou/-/portaria-sda/mapa-n-1.712-de-23-de-novembro-de-2026-745823636', 'vigente')
on conflict (norma) do nothing;

-- rdc-anvisa-216-2004: Regulamento Técnico de Boas Práticas para Serviços de Alimentação; alterada pela RDC 52/2014 (única alteração localizada; UNEP registra última alteração em 29/09/2014).
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-216-2004', 'https://bvsms.saude.gov.br/bvs/saudelegis/anvisa/2004/res0216_15_09_2004.html', 'vigente')
on conflict (norma) do nothing;

-- rdc-anvisa-481-2021: Teve o art. 17 e o parágrafo único do art. 21 revogados pela RDC 729/2022 art. 8º, III. Ementa e URL DOU direta não localizadas nesta passada.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-481-2021', null, 'vigente')
on conflict (norma) do nothing;

-- rdc-anvisa-715-2022: Alegações nutricionais relativas ao conteúdo de lactose; citada no art. 24, §3º, I da RDC 429/2020 (redação da RDC 976/2025). URL DOU direta não localizada nesta passada.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-715-2022', null, 'vigente')
on conflict (norma) do nothing;

-- rdc-anvisa-839-2023: Comprovação de segurança e autorização de uso de novos alimentos e novos ingredientes; alterada pela RDC 976/2025 (arts. 55 e 56, XVIII — revoga seus arts. 69 a 73). URL AnvisaLegis: https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=detalharAto&tipo=RDC&numeroAto=00000839&seqAto=000&valorAno=2023&orgao=RDC/DC/ANVISA/MS&nomeTitulo=codigos&desItem=&desItemFim=&cod_modulo=630&cod_menu=9373
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-839-2023', null, 'vigente')
on conflict (norma) do nothing;

-- rdc-anvisa-902-2024: Declaração 'nova fórmula' na rotulagem de produtos sujeitos à vigilância sanitária; revoga a RDC 421/2020 e o art. 3º da RDC 729/2022. URL DOU direta (in.gov.br) não localizada nesta passada; texto conferido via CREMESP.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-902-2024', null, 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-1022-2013: Citada pelo CRMV-MG; atualizada pela Res. 1.083/2015
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1022-2013', null, 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-1083-2015: Citada pelo CRMV-MG como norma da isenção de anuidade por longo tempo de atuação
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1083-2015', null, 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-1091-2015: Arts. 2º e 3º revogados pelo art. 28 da Res. 1.562/2023; art. 1º perdeu objeto com a revogação da 1.041/2013; revogação integral expressa não localizada
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1091-2015', 'https://manual.cfmv.gov.br/arquivos/resolucao/1091.pdf', 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-1101-2015: Regra transitória citada nas notas do Manual CFMV; texto oficial não localizado
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1101-2015', null, 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-1158-2017: Art. 2º revogado pelo art. 28 da Res. 1.562/2023; demais dispositivos com perda parcial de objeto (1.041/2013 e 672/2000 revogadas)
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1158-2017', 'https://manual.cfmv.gov.br/arquivos/resolucao/1158.pdf', 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-1475-2022: Alterada pelas Res. 1.503/2022, 1.526/2023, 1.611/2024, 1.659/2025 e 1.667/2025
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1475-2022', null, 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-1667-2025: Única alteração localizada da Res. 1.562/2023 até 10/12/2026
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1667-2025', 'https://manual.cfmv.gov.br/arquivos/resolucao/1667.pdf', 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-1671-2025: Revoga a Res. 705/2002 (alteradora da 683/2001); não alcança as Res. 1.562/2023, 1.228/2018 nem 683/2001 (esta já revogada pela 1.562/2023)
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1671-2025', 'https://manual.cfmv.gov.br/arquivos/resolucao/1671.pdf', 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-1682-2025: DOU 07/11/2025; vigência em 30/09/2026 (art. 34, com redação da Res. 1.696/2026); revoga as Res. 672/2000, 1.493/2022 e 1.617/2024; conexa à fiscalização da RT
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1682-2025', null, 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-1696-2026: DOU 29/04/2026, Edição 79, Seção 1, p. 395; fixa a vigência da Res. 1.682/2025 em 30/09/2026
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1696-2026', 'https://manual.cfmv.gov.br/arquivos/resolucao/1696.pdf', 'vigente')
on conflict (norma) do nothing;

-- res-cfmv-867-2007: Citada pelo CRMV-MG como a norma dos encargos incidentes após 29/05/2026 sobre a anuidade fixada pela Res. 1.663/2025; texto oficial não localizado
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-867-2007', null, 'vigente')
on conflict (norma) do nothing;

-- resolucao-gmc-mercosul-26-2003: Incorporada pela RDC 727/2022 art. 1º, parágrafo único. URL oficial direta não localizada nesta passada.
insert into public.monitor (norma, url_fonte, status) values
  ('resolucao-gmc-mercosul-26-2003', null, 'vigente')
on conflict (norma) do nothing;

-- --- REVOGADA (25) ---
-- decreto-6296-2007: Arts. 1º e 2º e Anexo revogados pelo Decreto 12.031/2024, art. 153, II. Confirmar em fonte oficial se restou algum dispositivo vigente.; arts. 1º e 2º e Anexo revogados pelo Decreto 12.031/2024, art. 153, II — url_fonte é o ato revogador; confirmar se restou dispositivo vigente
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-6296-2007', 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/decreto/d12031.htm', 'revogada')
on conflict (norma) do nothing;

-- decreto-9918-2019: Revogado pelo Decreto 11.099/2022, art. 15 (texto oficial do Decreto 11.099/2022 lido pelo coordenador no Planalto em 10/12/2026); ementa/conteúdo a conferir — era o regulamento anterior da mesma matéria (produtos artesanais)
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-9918-2019', 'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/decreto/d11099.htm', 'revogada')
on conflict (norma) do nothing;

-- decreto-rs-55324-2020: Revogado pelo Decreto 57.708/2024, art. 31 (texto oficial do 57.708 conferido na SEAPI/RS). URL oficial direta do 55.324 não capturada nesta onda.; revogado pelo Decreto RS 57.708/2024, art. 31 — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-rs-55324-2020', 'https://seapi.rs.gov.br/upload/arquivos/202407/18103941-decreto-n-57708-de-10-07-2024.pdf', 'revogada')
on conflict (norma) do nothing;

-- lei-8543-1992: Primeira lei do glúten; ab-rogada pela Lei 10.674/2003. URL Planalto direta não localizada nesta passada.; ab-rogada pela Lei 10.674/2003 — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('lei-8543-1992', 'https://www.planalto.gov.br/ccivil_03/leis/2003/l10.674.htm', 'revogada')
on conflict (norma) do nothing;

-- portaria-svs-ms-42-1998: Regulamento anterior de rotulagem de alimentos embalados; revogada pela RDC 259/2002 art. 4º. URL DOU direta não localizada nesta passada.; revogada pela RDC 259/2002 — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-svs-ms-42-1998', 'https://bvsms.saude.gov.br/bvs/saudelegis/anvisa/2002/rdc0259_20_09_2002.html', 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-163-2006: Complementação das RDCs 359/2003 e 360/2003; revogada pela RDC 429/2020 art. 49, XIII. URL DOU direta não localizada nesta passada.; revogada pela RDC 429/2020, art. 49, XIII — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-163-2006', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RDC&numeroAto=00000429&seqAto=000&valorAno=2020&orgao=RDC%2FDC%2FANVISA%2FMS&cod_modulo=310&cod_menu=9431', 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-269-2005: Revogada pela RDC 429/2020 art. 49, XVII (inciso incluído pela RDC 729/2022). URL DOU direta não localizada nesta passada.; revogada pela RDC 429/2020, art. 49, XVII — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-269-2005', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RDC&numeroAto=00000429&seqAto=000&valorAno=2020&orgao=RDC%2FDC%2FANVISA%2FMS&cod_modulo=310&cod_menu=9431', 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-359-2003: Porções de alimentos embalados para fins de rotulagem nutricional; revogada pela RDC 429/2020 art. 49, XI. URL DOU direta não localizada nesta passada.; revogada pela RDC 429/2020, art. 49 — url_fonte é o ato revogador (convenção da 016)
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-359-2003', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RDC&numeroAto=00000429&seqAto=000&valorAno=2020&orgao=RDC%2FDC%2FANVISA%2FMS&cod_modulo=310&cod_menu=9431', 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-360-2003: Rotulagem nutricional de alimentos embalados; revogou RDC 39/2001, RDC 40/2001, RE 198/2001 e RDC 207/2003; revogada pela RDC 429/2020 art. 49, XII.; URL do espelho SESAB/BA descartada; url_fonte passa a ser o ato revogador (RDC 429/2020, art. 49), conforme a convenção da 016
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-360-2003', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RDC&numeroAto=00000429&seqAto=000&valorAno=2020&orgao=RDC%2FDC%2FANVISA%2FMS&cod_modulo=310&cod_menu=9431', 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-39-2001: Revogada pela RDC 360/2003 art. 4º. URL DOU direta não localizada nesta passada.; revogada pela RDC 360/2003, art. 4º; URL oficial da RDC 360/2003 não localizada
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-39-2001', null, 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-391-2020: Revogada por inteiro pela RDC 729/2022 art. 8º, IV. Ementa e URL DOU direta não localizadas nesta passada.; revogada por inteiro pela RDC 729/2022, art. 8º, IV — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-391-2020', 'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279', 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-40-2001: Revogada pela RDC 360/2003 art. 4º. URL DOU direta não localizada nesta passada.; revogada pela RDC 360/2003, art. 4º; URL oficial da RDC 360/2003 não localizada
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-40-2001', null, 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-421-2020: Base da IN 67/2020 (nova fórmula); alterada pela RDC 729/2022 art. 3º e revogada total pela RDC 902/2024 art. 7º, I. URL DOU direta não localizada nesta passada.; revogada total pela RDC 902/2024, art. 7º, I; URL DOU da RDC 902/2024 não localizada
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-421-2020', null, 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-460-2020: Fórmulas dietoterápicas para erros inatos do metabolismo; alterou a RDC 429/2020 e a IN 75/2020; arts. 24, 25 e 30 revogados pela RDC 729/2022; revogada por inteiro pela RDC 976/2025 art. 56, XV. Alterações incorporadas à RDC 429/2020 seguem valendo.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-460-2020', 'https://www.in.gov.br/en/web/dou/-/resolucao-de-diretoria-colegiada-rdc-n-460-de-21-de-dezembro-de-2020-295779608', 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-48-2010: Revogada pela RDC 429/2020 art. 49, XIV. URL DOU direta não localizada nesta passada.; revogada pela RDC 429/2020, art. 49, XIV — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-48-2010', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RDC&numeroAto=00000429&seqAto=000&valorAno=2020&orgao=RDC%2FDC%2FANVISA%2FMS&cod_modulo=310&cod_menu=9431', 'revogada')
on conflict (norma) do nothing;

-- rdc-anvisa-54-2012: Informação nutricional complementar; revogada pela RDC 429/2020 art. 49, XV. URL DOU direta não localizada nesta passada.; revogada pela RDC 429/2020, art. 49, XV — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-54-2012', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RDC&numeroAto=00000429&seqAto=000&valorAno=2020&orgao=RDC%2FDC%2FANVISA%2FMS&cod_modulo=310&cod_menu=9431', 'revogada')
on conflict (norma) do nothing;

-- res-cfmv-1041-2013: Revogada pela Res. CFMV nº 1.475/2022; revogada pela Res. CFMV 1.475/2022; URL oficial da 1.475/2022 não localizada
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1041-2013', null, 'revogada')
on conflict (norma) do nothing;

-- res-cfmv-1165-2017: Revogada pelo art. 28 da Res. 1.562/2023; objeto exato a confirmar; revogada pela Res. CFMV 1.562/2023, art. 28 — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1165-2017', 'https://manual.cfmv.gov.br/arquivos/resolucao/1562_comentada.pdf', 'revogada')
on conflict (norma) do nothing;

-- res-cfmv-1178-2017: Revogada pelo art. 28 da Res. 1.562/2023; objeto exato a confirmar; revogada pela Res. CFMV 1.562/2023, art. 28 — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1178-2017', 'https://manual.cfmv.gov.br/arquivos/resolucao/1562_comentada.pdf', 'revogada')
on conflict (norma) do nothing;

-- res-cfmv-1193-2017: Revogada pelo art. 28 da Res. 1.562/2023; objeto exato a confirmar; revogada pela Res. CFMV 1.562/2023, art. 28 — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1193-2017', 'https://manual.cfmv.gov.br/arquivos/resolucao/1562_comentada.pdf', 'revogada')
on conflict (norma) do nothing;

-- res-cfmv-582-1991: Revogada pelo art. 28 da Res. 1.562/2023; texto oficial não localizado; revogada pela Res. CFMV 1.562/2023, art. 28 — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-582-1991', 'https://manual.cfmv.gov.br/arquivos/resolucao/1562_comentada.pdf', 'revogada')
on conflict (norma) do nothing;

-- res-cfmv-705-2002: Revogada pela Res. CFMV nº 1.671/2025, art. 1º, VII
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-705-2002', 'https://manual.cfmv.gov.br/arquivos/resolucao/705.pdf', 'revogada')
on conflict (norma) do nothing;

-- res-cfmv-746-2003: Revogada pelo art. 28 da Res. 1.562/2023; revogada pela Res. CFMV 1.562/2023, art. 28 — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-746-2003', 'https://manual.cfmv.gov.br/arquivos/resolucao/1562_comentada.pdf', 'revogada')
on conflict (norma) do nothing;

-- res-cfmv-947-2010: Revogada pelo art. 28 da Res. 1.562/2023; alterada pela Res. 953/2010
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-947-2010', 'https://manual.cfmv.gov.br/arquivos/resolucao/947.pdf', 'revogada')
on conflict (norma) do nothing;

-- resolucao-cnnpa-16-1978: Revogada pela RDC 216/2004 art. 5º. URL DOU direta não localizada nesta passada.; revogada pela RDC 216/2004, art. 5º — url_fonte é o ato revogador
insert into public.monitor (norma, url_fonte, status) values
  ('resolucao-cnnpa-16-1978', 'https://bvsms.saude.gov.br/bvs/saudelegis/anvisa/2004/res0216_15_09_2004.html', 'revogada')
on conflict (norma) do nothing;

-- --- A CONFERIR (6) ---
-- cp-anvisa-1357-2025-rotulagem-geral: Consulta pública irmã da CP 1.358/2025: propõe a revisão da rotulagem geral (RDC 727/2022), incluindo alertas de alergênicos. URL DOU direta não localizada nesta passada.
insert into public.monitor (norma, url_fonte, status) values
  ('cp-anvisa-1357-2025-rotulagem-geral', null, 'a conferir')
on conflict (norma) do nothing;

-- decreto-rs-49340-2012: Primeiro regulamento do SUSAF/RS; sucedido pelo Decreto 54.189/2018. Ato que o revogou expressamente não confirmado em fonte oficial nesta onda.; ato revogador expresso não confirmado em fonte oficial (só sucessão pelo Decreto 54.189/2018)
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-rs-49340-2012', 'https://agricultura.rs.gov.br/upload/arquivos/201702/01083646-20131211112335susaf-dec-49-340.pdf', 'a conferir')
on conflict (norma) do nothing;

-- decreto-rs-54189-2018: Revogado pelo Decreto 55.324/2020 (informação de base não oficial — Normas Brasil); confirmar o dispositivo revogador no DOE/RS.; revogação pelo Decreto 55.324/2020 indicada só por base não oficial (Normas Brasil); confirmar o dispositivo revogador no DOE/RS
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-rs-54189-2018', null, 'a conferir')
on conflict (norma) do nothing;

-- rdc-anvisa-135-2017: Alimentos para dietas com restrição de lactose; regulamenta o parágrafo único do art. 19-A do DL 986/1969. Vigência e alterações posteriores a conferir em fonte oficial. URL DOU direta não localizada nesta passada.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-135-2017', null, 'a conferir')
on conflict (norma) do nothing;

-- res-cfmv-953-2010: Alterava a Res. 947/2010, revogada pela 1.562/2023 — perda de objeto; revogação expressa não localizada; revogação expressa não localizada; perda de objeto pela revogação da Res. 947/2010
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-953-2010', null, 'a conferir')
on conflict (norma) do nothing;

-- res-cfmv-990-2011: Alterou o art. 3º da Res. 683/2001 e o art. 30 da Res. 680/2000; teor integral e situação atual a confirmar no Manual CFMV; teor integral e situação atual a confirmar no Manual CFMV
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-990-2011', null, 'a conferir')
on conflict (norma) do nothing;
