-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração 018: verificação de legislações (Rodada 7)
-- Arquivo: supabase/migrations/018_verificacao_legislacao_rodada7.sql
-- Referência: docs/DECISOES-ONDA2.md §45/§46;
--   ~/workspace/por-tras-do-alimento-simulacao/legislacao-verificada/
--   (grupo-a-anvisa, grupo-b-poa, grupo-c-rt-lgpd — .json/.md/.sql;
--   verificação em fonte oficial em 10/12/2026).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 016 (depende dos registros no monitor
--   inseridos pelas migrações 009/013/016).
--
-- CONTEÚDO (35 UPDATEs, só public.monitor):
--   - 33 normas 'a conferir' -> 'vigente' (9 Anvisa/rotulagem, 16 POA/
--     autocontrole/BPF/SUSAF, 8 RT/LGPD/SES-RS), cada uma com comentário
--     citando a fonte oficial conferida em 10/12/2026.
--   - 19 UPDATEs preenchem url_fonte: 12 URLs novas (a 016 deixou NULL),
--     2 substituem a URL-índice da 016 pelo link direto do texto
--     (lei-rs-13825-2011, decreto-rs-58291-2025) e 5 reafirmam a URL da 016.
--   - 2 normas já 'revogada' na 016 só ganham a URL do ato revogador
--     (in-mapa-21-2017, in-mapa-44-2011) — status não muda.
--   - FICAM 'a conferir' (sem UPDATE, por decisão da Rodada 6): as 3
--     consultas públicas cp-anvisa-1358-2025, cp-anvisa-1362-2025 e
--     cp-anvisa-1400-2026 — CP não é norma e não há vocabulário de status
--     p/ elas sem ALTER TABLE; a reclassificação foi reservada.
--   - NÃO entram aqui (onda futura): Decreto 12.502/2025 e Portaria
--     SDA/MAPA 1.712/2026, normas novas avistadas pelo grupo B — ainda
--     não existem no monitor e não são objeto desta verificação.
--
-- REGRAS:
--   1. Idempotente: UPDATEs -> 'vigente' com guarda `AND status =
--      'a conferir'`; os 2 de URL em revogadas com `AND status =
--      'revogada' AND url_fonte IS NULL`. Reaplicar não muda nada.
--   2. SEM DELETE e SEM INSERT — só UPDATEs em public.monitor.
--   3. Ressalvas registradas nos comentários de cada norma: RDC 729/2022
--      PARCIALMENTE revogada (art. 3º pela RDC 902/2024; arts. 5º-7º
--      pela RDC 976/2025 — seguem vigentes os arts. 2º e 8º); Lei
--      7.889/1989 vigente EM PARTE (art. 2º revogado pela Lei
--      14.515/2022); Portaria SDA/MAPA 971/2023 com provável erro
--      material no art. 2º ("02 de janeiro de 2023").
--
-- VERIFICAÇÃO PRÉVIA (script /tmp/verificar_018.py, 10/12/2026 — OK):
--   cada slug de UPDATE existe no monitor (009/013/016); as 36 normas
--   'a conferir' = 33 cobertas por UPDATE -> 'vigente' + 3 CPs fora com
--   motivo; nenhum UPDATE sem guarda; nenhum DELETE/INSERT.
-- ============================================================================

-- ============================================================================
-- GRUPO A — Anvisa / Rotulagem (9 -> vigente)
-- ============================================================================
-- 1. RDC 727/2022 — vigente desde 01/09/2022 (art. 41); consolida/substitui
--    a RDC 26/2015 (revogada no art. 40, V). URL DOU já registrada (009).
update public.monitor set status = 'vigente'
 where norma = 'rdc-anvisa-727-2022' and status = 'a conferir';

-- 2. RDC 429/2020 — vigente desde 09/10/2022 (art. 51); alterada pelas
--    RDCs 729/2022, 819/2023 e 976/2025; nenhum ato a revoga por inteiro.
--    Texto consolidado: anvisalegis.
update public.monitor set status = 'vigente'
 where norma = 'rdc-anvisa-429-2020' and status = 'a conferir';

-- 3. IN 75/2020 — vigente desde 09/10/2022 (art. 25, DOU 09/10/2020).
--    URL DOU já registrada (013). Retificação DOU 02/05/2024 (Anexos XII,
--    XIII e XIV) relatada em fonte secundária; entrada DOU não localizada
--    diretamente — não afeta a vigência.
update public.monitor set status = 'vigente'
 where norma = 'in-anvisa-75-2020' and status = 'a conferir';

-- 4. Lei 10.674/2003 (glúten) — vigente, Planalto, sem marca de revogação.
update public.monitor set status = 'vigente'
 where norma = 'lei-10674-2003' and status = 'a conferir';

-- 5. Lei 13.305/2016 (lactose, art. 19-A do Decreto-Lei 986/1969) —
--    vigente, Planalto com marcador "Vigência".
update public.monitor set status = 'vigente'
 where norma = 'lei-13305-2016' and status = 'a conferir';

-- 6. RDC 729/2022 — vigente desde 09/10/2022 (art. 9º), PARCIALMENTE
--    REVOGADA: art. 3º revogado pela RDC 902/2024; arts. 5º, 6º e 7º
--    revogados pela RDC 976/2025 (art. 56, XVII). Seguem em vigor os
--    arts. 2º e 8º (alterações/revogações na RDC 429/2020). URL: página
--    oficial da Anvisa (gov.br) que confirma publicação, conteúdo e
--    vigência — o link direto DOU/anvisalegis do texto não foi
--    recuperável em 10/12/2026 (anvisalegis: "Este ato está sendo
--    processado"); trocar pelo link DOU quando localizável.
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2022/regulacao-de-alimentos-consolidacao-de-atos-normativos'
 where norma = 'rdc-anvisa-729-2022' and status = 'a conferir';

-- 7. RDC 819/2023 — vigente desde 09/10/2023 (art. 2º); inclui o
--    art. 50-A na RDC 429/2020 (esgotamento de estoques até 09/10/2024).
--    URL era NULL na 016; localizada no anvisalegis em 10/12/2026.
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&codTipo=&cod_menu=9434&cod_modulo=310&desItem=&desItemFim=&numeroAto=00000819&orgao=RDC%2FDC%2FANVISA%2FMS&pesquisa=true&seqAto=000&tipo=RDC&valorAno=2023'
 where norma = 'rdc-anvisa-819-2023' and status = 'a conferir';

-- 8. Res. 976/2025 — vigente desde a publicação (art. 59); altera o
--    art. 24 §3º da RDC 429/2020 (art. 54) e REVOGA a RDC 460/2020 por
--    inteiro (art. 56, XV) e os arts. 38, 39, 41, 42, 43 e 45 da RDC
--    429/2020 (art. 56, XVI). URL era NULL na 016; localizada no
--    anvisalegis em 10/12/2026.
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9434&cod_modulo=310&numeroAto=00000976&orgao=RDC%2FDC%2FANVISA%2FMS&seqAto=000&tipo=RDC&valorAno=2025'
 where norma = 'resolucao-anvisa-976-2025' and status = 'a conferir';

-- 9. RDC 52/2014 — vigente desde a publicação (art. 4º); altera a
--    RDC 216/2004 (BPF para serviços de alimentação). Não é norma de
--    rotulagem — manter no monitor como norma de BPF.
update public.monitor set status = 'vigente'
 where norma = 'rdc-anvisa-52-2014' and status = 'a conferir';

-- 10-17. Revogadas pela RDC 727/2022, art. 40 (lido no DOU em
--     10/12/2026): rdc-anvisa-26-2015 (inc. V), rdc-anvisa-259-2002
--     (inc. I), rdc-anvisa-123-2004 (inc. II), rdc-anvisa-340-2002
--     (inc. III), rdc-anvisa-35-2009 (inc. IV), rdc-anvisa-136-2017
--     (inc. VI), rdc-anvisa-459-2020 (inc. VII), in-anvisa-67-2020
--     (inc. VIII). Já estão 'revogada' com a URL do DOU da 727 na
--     migração 016 — NENHUM UPDATE necessário para elas.

-- ============================================================================
-- GRUPO B — POA / autocontrole / BPF / SUSAF + RTIQ (16 -> vigente)
-- ============================================================================
-- 1. RIISPOA — Decreto 9.013/2017 — vigente (Planalto, art. 542: vigência
--    na publicação). Alterado pelos Decretos 9.069/2017, 10.419/2020 e
--    10.468/2020; dispositivos do processo sancionador revogados pelo
--    Decreto 12.502/2025, art. 40, XII — o decreto segue vigente.
update public.monitor set status = 'vigente'
 where norma = 'riispoa-decreto-9013-2017' and status = 'a conferir';

-- 2. Decreto 9.069/2017 — vigente (Planalto, art. 2º: vigência na
--    publicação, DOU 01/06/2017). Altera o RIISPOA. URL era NULL na 016.
update public.monitor set status = 'vigente',
  url_fonte = 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/D9069.htm#art1'
 where norma = 'decreto-9069-2017' and status = 'a conferir';

-- 3. Decreto 10.468/2020 — vigente (Planalto; alterações incorporadas ao
--    texto consolidado do RIISPOA). Altera o RIISPOA.
update public.monitor set status = 'vigente'
 where norma = 'decreto-10468-2020' and status = 'a conferir';

-- 4. Decreto 10.419/2020 — vigente (Portal da Legislação da Presidência,
--    art. 6º: vigência na publicação, DOU 08/07/2020). Inspeção ante/post
--    mortem; alterado pelo Decreto 12.711/2025. URL era NULL na 016.
update public.monitor set status = 'vigente',
  url_fonte = 'https://portaldalegislacao.presidencia.gov.br/ccivil_03/_ato2019-2022/2020/decreto/d10419.htm'
 where norma = 'decreto-10419-2020' and status = 'a conferir';

-- 5. Lei 14.515/2022 (autocontrole) — vigente (Planalto, art. 51:
--    vigência na publicação). Regulamentada pelos Decretos 12.031/2024,
--    12.126/2024 e 12.502/2025.
update public.monitor set status = 'vigente'
 where norma = 'lei-14515-2022' and status = 'a conferir';

-- 6. Decreto 12.126/2024 (autocontrole/POA) — vigente (Planalto,
--    art. 31: vigência na publicação). Regulamenta a Lei 14.515/2022.
update public.monitor set status = 'vigente'
 where norma = 'decreto-12126-2024' and status = 'a conferir';

-- 7. Lei 1.283/1950 — vigente (Planalto, art. 15: vigência na
--    publicação, DOU 19/12/1950). Alterada pelas Leis 7.889/1989 e
--    13.680/2018 (art. 10-A, selo ARTE).
update public.monitor set status = 'vigente'
 where norma = 'lei-1283-1950' and status = 'a conferir';

-- 8. Lei 7.889/1989 — vigente EM PARTE (Planalto): o art. 2º (sanções)
--    foi revogado pela Lei 14.515/2022; vigentes os arts. 1º, 3º, 4º, 5º
--    e 6º. Status 'vigente' com a ressalva registrada no relatório.
update public.monitor set status = 'vigente'
 where norma = 'lei-7889-1989' and status = 'a conferir';

-- 9. Portaria MA 368/1997 (BPF) — vigente (Defesa Agropecuária/SP:
--    "Não possui nenhuma modificação vigente"; art. 3º: vigência 60 dias
--    após a publicação).
update public.monitor set status = 'vigente'
 where norma = 'portaria-mapa-368-1997' and status = 'a conferir';

-- 10. Decreto RS 57.708/2024 (SUSAF/RS) — vigente (SEAPI/DOE RS
--     11/07/2024, art. 31: vigência na publicação; revoga o Decreto
--     55.324/2020). Alterado pelo Decreto RS 58.291/2025.
update public.monitor set status = 'vigente'
 where norma = 'decreto-rs-57708-2024' and status = 'a conferir';

-- 11. Lei RS 13.825/2011 (SUSAF/RS) — vigente (SEAPI/AL-RS, DOE
--     08/11/2011, art. 11: vigência na publicação). A URL da 016 era a
--     página-índice do SUSAF; substituída pelo link direto do texto.
update public.monitor set status = 'vigente',
  url_fonte = 'https://seapi.rs.gov.br/upload/arquivos/201706/27155945-lei-n-13-8252011-04-11-2011.pdf'
 where norma = 'lei-rs-13825-2011' and status = 'a conferir';

-- 12. Decreto RS 58.291/2025 — vigente (SEAPI/DOE RS 25/07/2025,
--     art. 2º: vigência na publicação). Altera o Decreto 57.708/2024
--     (arts. 19, V; 20; 30). A URL da 016 era a página-índice do SUSAF;
--     substituída pelo link direto do texto.
update public.monitor set status = 'vigente',
  url_fonte = 'https://seapi.rs.gov.br/upload/arquivos/202507/31082931-decreto-58291-25-altera-decreto-57708-24.pdf'
 where norma = 'decreto-rs-58291-2025' and status = 'a conferir';

-- 13. IN MAPA 4/2000 (RTIQs CMS/mortadela/linguiça/salsicha) — vigente
--     (gov.br/agricultura, DOU 05/04/2000, art. 2º: vigência na
--     publicação). Alterada pela IN SDA 33/2017, IN 22/2020 e Portaria
--     SDA/MAPA 971/2023. Limites centesimais do Anexo III conferidos
--     contra o código — sem divergência (ver grupo-b-poa.md).
update public.monitor set status = 'vigente'
 where norma = 'in-mapa-4-2000' and status = 'a conferir';

-- 14. IN SDA 33/2017 — vigente (DOU 15/09/2017, Nº 178, p. 2, art. 3º:
--     vigência na publicação; art. 4º revoga a IN 44/2011). Novo subitem
--     4.1.2 do Anexo III da IN 4/2000: proteína não cárnea máx. 2,5%,
--     proibida nos 5 tipos especiais, sem cláusula de colágeno 1,5%.
--     URL era NULL na 016.
update public.monitor set status = 'vigente',
  url_fonte = 'https://www.defesa.agricultura.sp.gov.br/legislacoes/instrucao-normativa-sda-33-de-05-09-2017,1098.html'
 where norma = 'in-sda-33-2017' and status = 'a conferir';

-- 15. Portaria SDA/MAPA 971/2023 — vigente (DOU 13/12/2023, Ed. 236,
--     p. 18). Altera o Anexo I da IN SDA 4/2000, item 4.2.8 (CMS).
--     Ressalva: o art. 2º traz "entra em vigor em 02 de janeiro de
--     2023" (provável erro material para 2024), registrado como está.
update public.monitor set status = 'vigente'
 where norma = 'portaria-sda-mapa-971-2023' and status = 'a conferir';

-- 16. IN MAPA 76/2018 (leite cru refrigerado/pasteurizado/tipo A) —
--     vigente (Defesa Agropecuária/SP; DOU 30/11/2018, art. 37:
--     vigência 180 dias após a publicação). Alterada pela IN MAPA
--     58/2019. URL era NULL na 016.
update public.monitor set status = 'vigente',
  url_fonte = 'https://www.defesa.agricultura.sp.gov.br/legislacoes/instrucao-normativa-mapa-76-de-26-11-2018,1213.html'
 where norma = 'in-mapa-76-2018' and status = 'a conferir';

-- 17. IN MAPA 21/2017 (RTIQ peixe congelado) — REVOGADA, status já
--     'revogada' na 016; só preenche a URL (era NULL) com o DOU do ato
--     revogador: Portaria SDA/MAPA 1.712/2026, art. 19 (DOU 24/11/2026).
--     Revogação confirmada pela notícia oficial do MAPA (gov.br,
--     24/11/2026) + inventário do repo + DECISOES-ONDA2.md §46; o texto
--     do art. 19 não foi lido diretamente (página do DOU não carregou
--     na ferramenta em 10/12/2026) — ver grupo-b-poa.md.
update public.monitor
   set url_fonte = 'https://www.in.gov.br/web/dou/-/portaria-sda/mapa-n-1.712-de-23-de-novembro-de-2026-745823636'
 where norma = 'in-mapa-21-2017' and status = 'revogada' and url_fonte is null;

-- 18. IN MAPA 44/2011 — REVOGADA, status já 'revogada' na 016; só
--     preenche a URL (era NULL) com o link do ato revogador: IN SDA
--     33/2017, art. 4º (DOU 15/09/2017), texto lido nesta verificação.
update public.monitor
   set url_fonte = 'https://www.defesa.agricultura.sp.gov.br/legislacoes/instrucao-normativa-sda-33-de-05-09-2017,1098.html'
 where norma = 'in-mapa-44-2011' and status = 'revogada' and url_fonte is null;

-- ============================================================================
-- GRUPO C — RT/ART, LGPD, SES/RS (8 -> vigente)
-- ============================================================================
-- 1. res-cfmv-1562-2023 — VIGENTE desde 01/01/2024 (art. 28, texto lido no
--    Manual de Legislação do CFMV em 10/12/2026).
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://manual.cfmv.gov.br/arquivos/resolucao/1562_comentada.pdf'
 where norma = 'res-cfmv-1562-2023' and status = 'a conferir';

-- 2. res-cfmv-1228-2018 — VIGENTE desde a publicação no DOU em 24/09/2018
--    (art. 4º; texto lido no Manual de Legislação do CFMV em 10/12/2026).
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://manual.cfmv.gov.br/arquivos/resolucao/1228.pdf'
 where norma = 'res-cfmv-1228-2018' and status = 'a conferir';

-- 3. res-cfmv-1663-2025 — VIGENTE desde a publicação no DOU em 28/08/2025
--    (art. 6º; DOU Ed. 163, Seção 1, pp. 179-180). A 016 deixou url_fonte NULL;
--    o link direto oficial foi LOCALIZADO nesta verificação (10/12/2026).
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://manual.cfmv.gov.br/arquivos/resolucao/1663.pdf'
 where norma = 'res-cfmv-1663-2025' and status = 'a conferir';

-- 4. lei-13709-2018 (LGPD) — VIGENTE; texto compilado do Planalto conferido
--    em 10/12/2026 (com as alterações das Leis 13.853/2019, 14.010/2020,
--    14.460/2022 e 15.352/2026).
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm'
 where norma = 'lei-13709-2018' and status = 'a conferir';

-- 5. lei-15352-2026 — VIGENTE desde a publicação (DOU 25/02/2026); texto do
--    Planalto conferido em 10/12/2026 (ANPD como autarquia especial, art. 55-A).
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15352.htm'
 where norma = 'lei-15352-2026' and status = 'a conferir';

-- 6. rdc-anvisa-275-2002 — VIGENTE (art. 7º; republicada no DOU de 06/11/2002;
--    texto lido na BVS/MS em 10/12/2026). A 016 deixou url_fonte NULL; o link
--    direto oficial foi LOCALIZADO nesta verificação. ATENÇÃO: a CP ANVISA
--    1.362/2025 PROPÕE revogá-la, mas é só proposta — a RDC segue vigente.
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://bvsms.saude.gov.br/bvs/saudelegis/anvisa/2002/res0275_21_10_2002_rep.html'
 where norma = 'rdc-anvisa-275-2002' and status = 'a conferir';

-- 7. portaria-svs-ms-326-1997 — VIGENTE desde a publicação no DOU em 01/08/1997
--    (art. 2º; texto lido no anvisalegis em 10/12/2026). A 016 deixou url_fonte
--    NULL; o link direto oficial foi LOCALIZADO nesta verificação. ATENÇÃO: a
--    CP ANVISA 1.362/2025 PROPÕE revogá-la, mas é só proposta — segue vigente.
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=POR&numeroAto=00000326&seqAto=000&valorAno=1997&orgao=SVS/MS&cod_menu=1696&cod_modulo=134&pesquisa=true'
 where norma = 'portaria-svs-ms-326-1997' and status = 'a conferir';

-- 8. portaria-ses-rs-799-2023 — VIGENTE desde ~02/03/2024 (art. 5º: 180 dias
--    após a publicação em 04/09/2023); texto integral lido no PDF oficial do
--    estado.rs.gov.br em 10/12/2026.
update public.monitor
   set status = 'vigente',
       url_fonte = 'https://estado.rs.gov.br/upload/arquivos/portaria-ses-799-2023.pdf'
 where norma = 'portaria-ses-rs-799-2023' and status = 'a conferir';

-- 9. portaria-ses-rs-78-2009 — REVOGADA: sem UPDATE (status já 'revogada' na
--    016 e url_fonte já é a do ato revogador). Revogação expressa confirmada no
--    art. 3º da Portaria SES/RS 799/2023, lido em 10/12/2026.

-- 10. portaria-ses-rs-325-2010 — REVOGADA: sem UPDATE (status já 'revogada' na
--    016 e url_fonte já é a do ato revogador). Revogação expressa confirmada no
--    art. 3º da Portaria SES/RS 799/2023 e na lista oficial 'Portarias 2010' da
--    SES/RS, lidos em 10/12/2026.

-- 11. res-cfmv-683-2001 — REVOGADA: sem UPDATE (status já 'revogada' na 016 e
--    url_fonte NULL de propósito). Revogação expressa confirmada no art. 28 da
--    Res. CFMV 1.562/2023, lido em 10/12/2026.

-- ============================================================================
-- FICAM 'a conferir' (sem UPDATE — ver cabeçalho):
--   cp-anvisa-1358-2025-rotulagem-nutricional, cp-anvisa-1362-2025-bpf-appcc-pop,
--   cp-anvisa-1400-2026-rdc-727-2022 (consultas públicas encerradas; CP não é
--   norma; reclassificação reservada pela Rodada 6).
-- ============================================================================
