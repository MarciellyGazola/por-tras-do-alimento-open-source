-- ============================================================================
-- 016 — Carga normativa da Rodada 6 (consenso Gemini + Claude)
-- ----------------------------------------------------------------------------
-- Fonte: SQL final do Gemini em 10/12/2026 ~19:31 (conversa "Fase 0:
-- contrato de dados e regras"), fechando a Rodada 6 após as respostas do
-- Claude (19:23 e 19:25). Aprovação da Marci em 10/12/2026 ~15:30:
-- "Corrige as normas". NÃO aplicar sem o agente pai conferir no painel
-- do Supabase (só ele aplica migrações).
--
-- REGRAS DESTA CARGA (CONTRATO §3 regras 7 e 9):
--   - Status inicial 'a conferir' para normas vigentes/ativas — a RT
--     confirma o status 'vigente' pela tela de Legislação, nunca o SQL.
--   - Status 'revogada' SÓ para revogações expressas confirmadas no
--     texto oficial (art. 40 da RDC 727/2022; art. 3º da Port. SES/RS
--     799/2023; art. 19 da Port. SDA/MAPA 1.712/2026; art. 4º da
--     IN SDA 33/2017; art. 28 da Res. CFMV 1.562/2023).
--   - Nenhuma URL inventada: url_fonte NULL até localizar o link
--     direto do ato oficial (DOU / anvisalegis / Planalto). Nenhuma
--     URL de agregador privado ou de notícia.
--   - Consultas públicas (CPs) NÃO entram no monitor: CP é proposta,
--     não norma. O acompanhamento das CPs 1.358/2025, 1.362/2025 e
--     1.400/2026 já existe na migração 013 (slugs cp-anvisa-*).
--   - Leis municipais de Rio dos Índios/RS (Lei 1.132/2017 e Decreto
--     028/2024) NÃO entram: textos não localizados — só com o texto
--     enviado pela Marci/prefeitura.
--
-- POR QUE NÃO HÁ ALTER TABLE NESTA MIGRAÇÃO:
--   A CHECK de public.monitor.status na migração 004 já aceita
--   ('a conferir', 'vigente', 'revogada') — grafia exata 'a conferir'
--   com espaço. Nenhum status usado aqui sai desse vocabulário.
--
-- NUMERAÇÃO 016 (DESVIO REGISTRADO):
--   A 015 pertence à onda das planilhas interativas
--   (015_onda_planilhas_ficha_delete_item.sql, branch
--   onda-planilhas-ficha, commit 16ed38b) — removida da onda na
--   integração §44 (commit 4052ea5), mas preservada na branch para
--   eventual reativação com aprovação da Marci. Para não colidir
--   caso a 015 volte, esta carga é a 016. Base desta branch: master
--   0ff4086 (merge da onda planilhas, §44) — a master avançou de
--   261a98e para 0ff4086 durante esta onda.
--
-- DESVIOS EM RELAÇÃO AO SQL FINAL DO GEMINI (1 ajuste):
--   1. Bloco A (RIISPOA): o UPDATE virou INSERT idempotente. Motivo:
--      o slug 'riispoa-decreto-9013-2017' existe SÓ no seed de
--      demonstração (demoData.ts) — NENHUMA migração o insere no
--      `monitor` real, então no banco de produção a linha
--      provavelmente NÃO existe e o UPDATE seria um no-op silencioso.
--      O INSERT cria a linha se faltar; o ON CONFLICT preenche a
--      URL só quando ela está NULL (coalesce), preservando qualquer
--      URL já registrada pela RT.
--   2. Bloco C, 'in-anvisa-75-2020': o Gemini traz url_fonte NULL,
--      mas a migração 013 JÁ inseriu esse slug COM a URL oficial do
--      DOU (https://www.in.gov.br/en/web/dou/-/instrucao-normativa-
--      in-n-75-de-8-de-outubro-de-2020-282071143). O ON CONFLICT DO
--      NOTHING preserva a URL melhor da 013 — o NULL do Gemini está
--      desatualizado e NÃO sobrescreve nada. Nenhum ajuste no SQL.
--   3. Bloco H do rascunho (demoData.ts verif-demo-002): fora do
--      escopo deste trabalhador (só SQL) e JÁ resolvido em
--      DECISOES-ONDA2.md §37 — a verificação de demonstração foi
--      mantida como 'falha' COM link preenchido.
--
-- CONFLITOS COM AS MIGRAÇÕES 009/013 (verificados slug a slug):
--   - 009 insere 'rdc-anvisa-727-2022' ('a conferir', URL DOU). O
--     SQL do Gemini não a reinsere — sem conflito.
--   - 013 insere 'rdc-anvisa-429-2020' (mesma URL anvisalegis,
--     'a conferir'), 'in-anvisa-75-2020' (URL DOU, ver item 2 acima)
--     e 'lei-10674-2003' (mesma URL Planalto, 'a conferir'). Todos
--     com ON CONFLICT DO NOTHING — o DO NOTHING é seguro nos três
--     casos: nenhum valor da 013 é pior que o do Gemini, e nenhum
--     status precisa de UPDATE.
--   - Os demais 41 slugs desta carga NÃO aparecem em nenhuma
--     migração anterior (002–014) — são INSERTs limpos.
--   - A 013 declarou que as 3 alteradoras da RDC 429/2020 (RDC
--     729/2022, RDC 819/2023, Res. 976/2025) "NÃO ganham registro
--     próprio" naquela migração e que o agente pai as trataria
--     separadamente — a Rodada 6 decidiu registrá-las aqui, com
--     url_fonte NULL até o link direto oficial.
--
-- O CÓDIGO NÃO TEM LISTA FIXA DE SLUGS (verificado):
--   legislacaoLogic.ts, repository.ts (loadMonitor genérico) e
--   domain.ts (MonitorNorma) tratam o `monitor` de forma genérica —
--   nenhum slug é esperado pelo app. Os slugs novos entram na tela
--   de Legislação como qualquer outra norma. A única regra que os
--   atinge é podeMarcarVigente: norma com url_fonte NULL não pode
--   ser marcada 'vigente' até a URL ser preenchida — por desenho.
--
-- IDEMPOTENTE, SEM DELETE: todos os INSERTs usam
-- ON CONFLICT (norma) DO NOTHING (exceto o bloco A, ver acima).
-- Reaplicar não duplica nem altera nada.
-- ============================================================================

-- A. RIISPOA — preencher a URL oficial do texto vigente (Planalto).
--    (INSERT idempotente em vez do UPDATE do rascunho — ver cabeçalho.)
insert into public.monitor (norma, url_fonte, status) values
  ('riispoa-decreto-9013-2017', 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm', 'a conferir')
on conflict (norma) do update set url_fonte = coalesce(monitor.url_fonte, excluded.url_fonte);

-- B. Portarias SES/RS (revogação expressa no art. 3º da Portaria SES/RS 799/2023)
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-ses-rs-78-2009',  'https://estado.rs.gov.br/upload/arquivos/portaria-ses-799-2023.pdf', 'revogada'),
  ('portaria-ses-rs-799-2023', 'https://estado.rs.gov.br/upload/arquivos/portaria-ses-799-2023.pdf', 'a conferir'),
  ('portaria-ses-rs-325-2010', 'https://estado.rs.gov.br/upload/arquivos/portaria-ses-799-2023.pdf', 'revogada')
on conflict (norma) do nothing;

-- C. Normas de rotulagem para a 3C (com alteradoras) + RDC 52/2014
-- IN 75/2020, RDC 729/2022, RDC 819/2023 e Res. 976/2025 com NULL até link direto DOU/anvisalegis
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-429-2020',       'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RDC&numeroAto=00000429&seqAto=000&valorAno=2020&orgao=RDC%2FDC%2FANVISA%2FMS&cod_modulo=310&cod_menu=9431', 'a conferir'),
  ('in-anvisa-75-2020',         null, 'a conferir'),
  ('lei-10674-2003',            'https://www.planalto.gov.br/ccivil_03/leis/2003/l10.674.htm', 'a conferir'),
  ('lei-13305-2016',            'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13305.htm', 'a conferir'),
  ('rdc-anvisa-729-2022',       null, 'a conferir'),
  ('rdc-anvisa-819-2023',       null, 'a conferir'),
  ('resolucao-anvisa-976-2025', null, 'a conferir'),
  ('rdc-anvisa-52-2014',        'https://bvsms.saude.gov.br/bvs/saudelegis/anvisa/2014/rdc0052_29_09_2014.html', 'a conferir')
on conflict (norma) do nothing;

-- D. Normas de POA / autocontrole / BPF / SUSAF
-- URLs individuais do Planalto (evita falso positivo em massa no hash/diff do índice do MAPA).
-- in-sda-33-2017, decreto-9069-2017, decreto-10419-2020, in-mapa-76-2018 e in-mapa-21-2017
-- ficam NULL até localizar o link direto oficial de cada ato.
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-9069-2017',          null, 'a conferir'),
  ('decreto-10468-2020',         'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2020/decreto/d10468.htm', 'a conferir'),
  ('decreto-10419-2020',         null, 'a conferir'),
  ('lei-14515-2022',             'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14515.htm', 'a conferir'),
  ('decreto-12126-2024',         'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/decreto/d12126.htm', 'a conferir'),
  ('lei-1283-1950',              'https://www.planalto.gov.br/ccivil_03/leis/l1283.htm', 'a conferir'),
  ('lei-7889-1989',              'https://www.planalto.gov.br/ccivil_03/leis/l7889.htm', 'a conferir'),
  ('portaria-mapa-368-1997',     'https://www.defesa.agricultura.sp.gov.br/legislacoes/portaria-ma-368-de-04-09-1997,56.html', 'a conferir'),
  ('decreto-rs-57708-2024',      'https://seapi.rs.gov.br/upload/arquivos/202407/18103941-decreto-n-57708-de-10-07-2024.pdf', 'a conferir'),
  ('lei-rs-13825-2011',          'https://seapi.rs.gov.br/susaf', 'a conferir'),
  ('decreto-rs-58291-2025',      'https://seapi.rs.gov.br/susaf', 'a conferir'),
  ('in-mapa-4-2000',             'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy_of_IN042000RTcmssalsichamortadelalinguia.pdf', 'a conferir'),
  ('in-sda-33-2017',             null, 'a conferir'),
  ('portaria-sda-mapa-971-2023', 'https://www.in.gov.br/en/web/dou/-/portaria-sda/mapa-n-971-de-8-de-dezembro-de-2023-530271166', 'a conferir'),
  ('in-mapa-76-2018',            null, 'a conferir'),
  ('in-mapa-21-2017',            null, 'revogada')
on conflict (norma) do nothing;

-- E. Normas de RT/ART, LGPD e BPF ANVISA
-- LGPD corrigida para Planalto oficial; Res. CFMV 1.663/2025 com NULL (sem cópia CRMV-ES).
insert into public.monitor (norma, url_fonte, status) values
  ('res-cfmv-1562-2023',       'https://manual.cfmv.gov.br/arquivos/resolucao/1562_comentada.pdf', 'a conferir'),
  ('res-cfmv-1228-2018',       'https://manual.cfmv.gov.br/arquivos/resolucao/1228.pdf', 'a conferir'),
  ('res-cfmv-1663-2025',       null, 'a conferir'),
  ('lei-13709-2018',           'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm', 'a conferir'),
  ('lei-15352-2026',           'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15352.htm', 'a conferir'),
  ('rdc-anvisa-275-2002',      null, 'a conferir'),
  ('portaria-svs-ms-326-1997', null, 'a conferir')
on conflict (norma) do nothing;

-- F1. Normas revogadas/consolidadas pela RDC 727/2022 (art. 40)
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-26-2015',  'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279', 'revogada'),
  ('rdc-anvisa-259-2002', 'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279', 'revogada'),
  ('rdc-anvisa-123-2004', 'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279', 'revogada'),
  ('rdc-anvisa-340-2002', 'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279', 'revogada'),
  ('rdc-anvisa-35-2009',  'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279', 'revogada'),
  ('rdc-anvisa-136-2017', 'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279', 'revogada'),
  ('rdc-anvisa-459-2020', 'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279', 'revogada'),
  ('in-anvisa-67-2020',   'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279', 'revogada')
on conflict (norma) do nothing;

-- F2. Outras normas revogadas por atos próprios (separadas da RDC 727/2022)
-- in-mapa-44-2011: revogada pela IN SDA 33/2017 (url_fonte NULL até link direto DOU)
-- res-cfmv-683-2001: revogada pela Res. CFMV 1.562/2023, art. 28 (url_fonte NULL para
--   não apontar para o texto de outra resolução; registrar o vínculo em observação/log)
insert into public.monitor (norma, url_fonte, status) values
  ('in-mapa-44-2011',   null, 'revogada'),
  ('res-cfmv-683-2001', null, 'revogada')
on conflict (norma) do nothing;

-- G. Leis municipais de Rio dos Índios/RS: NÃO inserir até a Marci/prefeitura fornecerem os textos.
--    Consultas públicas (CPs) também NÃO entram no monitor (ver cabeçalho).
