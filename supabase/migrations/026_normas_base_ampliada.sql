-- ============================================================================
-- 026 — Base de conhecimento ampliada: normas novas das pastas da PÓS
-- (renumerada de 022: a 022 passou a ser os extras do SIM de FW, §55)
-- (onda da base ampliada, Implementação A, 10–11/12/2026)
-- ----------------------------------------------------------------------------
-- Fontes: ~/workspace/por-tras-do-alimento-simulacao/base-ampliada/
-- frente1-pos-qualidade.md §(d) e frente2-rt-consultoria-mba.md §4.3 e §7.2;
-- docs/GENEALOGIA-NORMAS.md (cadeias existentes); migrações 016/018/019/020/021.
-- NÃO aplicar sem o agente pai conferir no painel do Supabase (só ele aplica).
--
-- CONTEÚDO (109 INSERTs idempotentes em public.monitor + 1 UPDATE documentado,
-- nenhum DELETE): 36 'vigente', 32 'revogada', 41 'a conferir'.
-- Monitor após a 026: 124 + 109 = 233 linhas (49 após a 016/018 + 9 da 019 + 66 da 020).
-- (a contagem 119/228 do rascunho estava errada: a 019 soma 9, não 4 — ver §58)
--
-- CONVENÇÕES (mesmas da 016/020):
--   - 'vigente' SÓ para vigência confirmada no texto oficial; 'revogada' SÓ
--     para revogação expressa confirmada no texto oficial; sem confirmação,
--     'a conferir'. Exceção registrada: 3 linhas 'a conferir' COM url_fonte
--     (RDC 984/2025, Port. 1.358/2025, Port. 1.280/2025) — o link direto foi
--     localizado, mas o artigo de vigência não foi lido no texto oficial
--     (a 1.280/2025 é consulta pública, não norma vigente).
--   - url_fonte NULL quando o link direto oficial não foi localizado, com o
--     motivo em comentário; para normas revogadas sem URL própria, url_fonte
--     é a do ATO REVOGADOR (convenção da 016); quando nem o revogador tem
--     link direto, NULL com o motivo em comentário e status 'revogada'
--     (a revogação está confirmada; só falta o link).
--   - Nenhuma URL de espelho estadual, PDF temporário ou agregador privado:
--     descartadas as reproduções CIDASC (Port. 728/2022), o espelho ABIAD
--     (RDC 655/2022), o espelho medvep (Port. SIPA 6/1985, IN 11/2000),
--     o Scribd (Circular 175/2005) e o Passei Direto (Circular 176/2005);
--     os fatos confirmados por essas reproduções estão registrados nos
--     comentários, sem usar a URL como fonte oficial.
--   - Norma municipal sempre no SISTEMA DE LEIS DO PRÓPRIO MUNICÍPIO
--     (regra da Marci, 10/12/2026): Ametista do Sul não foi localizada no
--     CESPRO; buscou-se no sistema de leis da Prefeitura
--     (ametistadosul.rs.gov.br/registros/legislacao) e no site da Câmara
--     (ametistadosul.rs.leg.br) — registrado no comentário da Lei 2.296/2017.
--
-- ÚNICO UPDATE (correção documentada, com guarda AND status = 'vigente'):
--   in-anvisa-60-2019 'vigente' -> 'revogada'. A 020 a inseriu como vigente
--   alegando que a revogação da RDC 459/2020 pela RDC 727/2022 não a
--   revogou — correto, mas a revogação veio por outro ato: a IN ANVISA
--   161/2022, art. 6º, I, revoga expressamente a IN 60/2019 (DOU 06/07/2022,
--   ed. 126, p. 235). O comentário da 020 (linha 79) fica superado por este
--   UPDATE. url_fonte passa a ser o DOU da IN 161/2022 (convenção da 016).
--
-- EXCLUÍDAS COM MOTIVO (registrado em docs/GENEALOGIA-NORMAS.md e no §58):
--   IN ANVISA 351/2025 (só existe como minuta, ROP 3/2025 — não publicada);
--   Port. MAPA 207/2014 (é Portaria ADAB nº 207/2014, da Bahia — estadual);
--   OC DIPOA 54/2022 e Informação 1984/DREP/CGI/DIPOA/2022 (revogação só
--   em changelog do Drive, sem fonte oficial); IN SDA 9/2009 (Listeria —
--   não era candidata; fica para próxima onda); leis gerais do d3
--   (9.784/1999, 9.712/1998, 8.171/1991, 8.080/1990, 8.078/1990, 6.938/1981,
--   6.437/1977, 12.651/2012, DL 4.657/1942, 6.198/1974, 13.655/2018,
--   LC 140/2011 — contexto geral, fora do escopo do monitor); d4 (Codex e
--   referenciais internacionais) e d5 (estaduais SP/MG, SIE/SC).
--
-- REGRAS:
--   1. Idempotente: ON CONFLICT (norma) DO NOTHING — reaplicar não muda nada
--      e não sobrescreve URL que a RT já tenha registrado.
--   2. SEM DELETE. UPDATE só o documentado acima.
--   3. Status usados: 'a conferir', 'vigente', 'revogada' (CHECK da 004).
--
-- VERIFICAÇÃO PRÉVIA (script verificar_022.py no worktree base-ampliada-migracao-022,
-- 11/12/2026 — OK; arquivo renumerado de 022 para 026 sem mudança de conteúdo):
-- 109 slugs únicos, sem colisão com os
-- slugs das migrações 009/013/016/018/019/020/021 nem entre si; nenhum DELETE;
-- 1 UPDATE com guarda; sintaxe validada executando o arquivo num SQLite
-- temporário com a mesma tabela/colunas da 004 (inclui CHECK de status e
-- UNIQUE de norma); nenhuma aspa simples não escapada em valores.
-- ============================================================================

-- --- VIGENTE (36) ---

-- RDC ANVISA 724/2022: Padrões microbiológicos para alimentos. DOU 06/07/2022, ed. 126, p. 205; em vigor 01/09/2022 (art. 15); art. 14 revoga a RDC 331/2019.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-724-2022', 'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-724-de-1-de-julho-de-2022-413364812', 'vigente')
on conflict (norma) do nothing;

-- IN ANVISA 161/2022: Listas de padrões microbiológicos para alimentos. DOU 06/07/2022, ed. 126, p. 235; em vigor 01/09/2022 (art. 7º); art. 6º revoga IN 60/2019, IN 79/2020 e IN 110/2021; alterada pela IN 313/2024.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-161-2022', 'https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880', 'vigente')
on conflict (norma) do nothing;

-- IN ANVISA 313/2024: Altera a IN 161/2022 (revoga o parágrafo único do art. 7º e o Anexo IV). DOU 05/09/2024, ed. 172, p. 70; em vigor na publicação.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-313-2024', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=detalharAto&cod_menu=9431&cod_modulo=310&desItem=&desItemFim=&nomeTitulo=codigos&numeroAto=00000313&orgao=DC%2FANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2024', 'vigente')
on conflict (norma) do nothing;

-- RDC ANVISA 722/2022: Limites máximos tolerados (LMT) de contaminantes em alimentos. DOU 06/07/2022, p. 202-203; em vigor 01/09/2022.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-722-2022', 'https://www.in.gov.br/web/dou/-/resolucao-rdc-n-722-de-1-de-julho-de-2022-413365215', 'vigente')
on conflict (norma) do nothing;

-- IN ANVISA 160/2022: LMT de contaminantes em alimentos. DOU 06/07/2022; art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; art. 8º em vigor 01/09/2022.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-160-2022', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_160-1.pdf/@@download/file', 'vigente')
on conflict (norma) do nothing;

-- IN ANVISA 162/2022: IDA, DRfA e LMR de medicamentos veterinários em alimentos. DOU 06/07/2022; art. 5º revoga IN 51/2019, IN 89/2021 e IN 117/2022; art. 6º em vigor 01/09/2022.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-162-2022', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file', 'vigente')
on conflict (norma) do nothing;

-- IN ANVISA 211/2023: Aditivos alimentares autorizados (listas). DOU 08/03/2023, ed. 46; art. 6º em vigor na publicação; complementa a RDC 778/2023; alterada pelas INs 221/2023, 223/2023, 267/2023, 274/2024, 286/2024, 295/2024, 297/2024 e 303/2024.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-211-2023', 'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.179/2024: Beneficiamento de ovos e derivados. DOU 11/09/2024, ed. 176, p. 3; em vigor na publicação (art. 62); art. 61 revoga as Ports. SDA 612/2022, 634/2022 e 747/2023; alterada pelas Ports. 1.244/2025 e 1.250/2025. O PDF oficial contém os 3 textos DOU.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1179-2024', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port11792024Beneficiamentodeovos.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.244/2025: Altera a Port. 1.179/2024 (novo art. 41 e Anexo III; prazo até 04/09/2025). DOU 19/02/2025, ed. 35, p. 13.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1244-2025', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port11792024Beneficiamentodeovos.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.250/2025: Altera a Port. 1.179/2024 (revoga o art. 41 da 1.179 e o art. 1º da 1.244). DOU 28/02/2025, ed. 42, p. 9.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1250-2025', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port11792024Beneficiamentodeovos.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 795/2023: Produtos de abelhas e derivados. DOU 15/05/2023, ed. 91, p. 4; em vigor 01/06/2023; alterada pela Port. 1.439/2025. O PDF oficial contém os 2 textos DOU.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-795-2023', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy2_of_Port7952023normaprodutosabelhas.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.439/2025: Altera a Port. 795/2023 (revoga os incisos X e XV do art. 2º). DOU 07/11/2025, ed. 213, p. 8.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1439-2025', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy2_of_Port7952023normaprodutosabelhas.pdf', 'vigente')
on conflict (norma) do nothing;

-- Norma Interna DIPOA/SDA 01/2017: Verificação oficial dos programas de autocontrole (VOEC). Boletim de Pessoal e Serviços MAPA nº 007, 10/03/2017.
insert into public.monitor (norma, url_fonte, status) values
  ('norma-interna-dipoa-01-2017', 'https://www.gov.br/agricultura/pt-br/assuntos/defesa-agropecuaria/suasa/sisbi-1/NormaInterna001_17_DIPOA_Verificaodeautocontroles.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. MAPA 185/1997: RTIQ de peixe fresco. DOU 19/05/1997; em vigor 60 dias após a publicação (art. 2º); vigente na lista oficial MAPA.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-mapa-185-1997', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port1851997RTpeixefresco.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 365/2021: Abate humanitário. DOU 23/07/2021; retificada 18/10/2021; vigente na lista oficial MAPA; alterada pelas Ports. 740/2023 e 864/2023. O PDF oficial contém a 365, a 740 e a retificação da 864.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-365-2021', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port3652021Abatehumanitrio.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 740/2023: Altera a Port. 365/2021 (novo prazo do art. 59, até 01/08/2023); art. 2º revoga a Port. SDA 631/2022. DOU 26/01/2023, ed. 19, p. 8.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-740-2023', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port3652021Abatehumanitrio.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 864/2023: Altera a Port. 365/2021 (revoga os incisos III e IV do art. 39). DOU 01/08/2023, ed. 145, p. 5; retificação DOU 08/08/2023, ed. 150, p. 3.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-864-2023', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port3652021Abatehumanitrio.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 558/2022: Registro de produtos de origem animal. DOU 05/04/2022, ed. 65, p. 5; vigente na lista oficial MAPA.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-558-2022', 'https://www.in.gov.br/en/web/dou/-/portaria-sda-n-558-de-30-de-marco-de-2022-390715039', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.266/2025: PNCRC Animal. DOU 17/04/2025, ed. 74, p. 13; em vigor 6 meses após a publicação (art. 42, em 17/10/2025); art. 41 revoga a IN SDA 42/1999 e a Port. SDA 396/2009.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1266-2025', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port12662025SDAPNCRCAnimal.pdf', 'vigente')
on conflict (norma) do nothing;

-- IN SDA/MAPA 20/2016: Controle de Salmonella em aves (PNCP). DOU 25/10/2016; vigente na lista oficial MAPA.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-mapa-20-2016', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN202016SalmonelaemavesPNCP.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 431/2021: Trânsito, certificação e habilitação para exportação. DOU 26/10/2021, ed. 202, p. 8; em vigor 03/11/2021 (art. 134); art. 132 revoga as INs SDA 27/2008, 23/2018, 26/2018, 46/2018 e 53/2018.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-431-2021', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy_of_Port4312021Trnsito.certificao.habilitao3.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA 210/1998: Regulamento Técnico da Inspeção Tecnológica e Higiênico-Sanitária de Carne de Aves. DOU 26/11/1998; em vigor 60 dias após a publicação (art. 2º); vigente na lista oficial MAPA; alterada pelas Ports. SDA/MAPA 1.024/2024 e 1.181/2024; considerando atualiza a Port. 04/1988. O PDF oficial contém os 3 textos DOU.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-210-1998', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port2101998abatedeaves.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.024/2024: Altera o item 4.3.2 do Anexo II da Port. SDA 210/1998 (escaldagem). DOU 05/03/2024, ed. 44, p. 4; em vigor 01/04/2024.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1024-2024', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port2101998abatedeaves.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.181/2024: Altera o Anexo II da Port. SDA 210/1998 (item 4.4.19.2-A, lavagem externa por aspersão). DOU 16/09/2024, ed. 179, p. 7; em vigor na publicação.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1181-2024', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port2101998abatedeaves.pdf', 'vigente')
on conflict (norma) do nothing;

-- IN MAPA 113/2020: Bem-estar animal na criação de suínos. DOU 18/12/2020, ed. 242, p. 5; retificação DOU 21/01/2021.
insert into public.monitor (norma, url_fonte, status) values
  ('in-mapa-113-2020', 'https://www.in.gov.br/en/web/dou/-/instrucao-normativa-n-113-de-16-de-dezembro-de-2020-294915279', 'vigente')
on conflict (norma) do nothing;

-- IN MAPA 17/2020: Equivalência de serviços de inspeção no SISBI-POA. DOU 11/03/2020, ed. 48, p. 2.
insert into public.monitor (norma, url_fonte, status) values
  ('in-mapa-17-2020', 'https://www.in.gov.br/en/web/dou/-/instrucao-normativa-n-17-de-6-de-marco-de-2020-247281167', 'vigente')
on conflict (norma) do nothing;

-- IN SDA 3/2001: RTIQ de produtos de abelhas. DOU 23/01/2001; art. 2º em vigor na publicação; vigente na lista oficial MAPA.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-3-2001', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN032001RTprodutosdeabelhas.pdf', 'vigente')
on conflict (norma) do nothing;

-- Port. GM/MS 888/2021: Potabilidade da água para consumo humano (altera o Anexo XX da PRC GM/MS 5/2017). DOU 07/05/2021 (republicação; original 24/05/2021, ed. 96, p. 69); em vigor na publicação; ajustada pela Port. GM/MS 2.472/2021 (art. 44 e Anexo 13).
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-gm-ms-888-2021', 'https://bvsms.saude.gov.br/bvs/saudelegis/gm/2021/prt0888_07_05_2021.html', 'vigente')
on conflict (norma) do nothing;

-- IN GM/MAPA 16/2015: Normas de inspeção e fiscalização para agroindústrias de pequeno porte. DOU 24/06/2015; fundamenta-se no art. 7º do Anexo do Decreto 5.741/2006; vigente na lista oficial MAPA; alterada pela IN MAPA 5/2017 e pela Port. MAPA 291/2021.
insert into public.monitor (norma, url_fonte, status) values
  ('in-mapa-16-2015', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN162015Estabelecimentopequenoporte.pdf', 'vigente')
on conflict (norma) do nothing;

-- Decreto Municipal Ametista do Sul 2.150/2024: Regulamenta a Lei Municipal 2.296/2017 (SIM); revoga os Decretos 1.643/2020 e 2.028/2024. Publicado no Diário Oficial dos Municípios do RS (FAMURS), 02/12/2024.
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-municipal-ametista-do-sul-2150-2024', 'https://www.diariomunicipal.com.br/famurs/materia/68C4F542', 'vigente')
on conflict (norma) do nothing;

-- Decreto 5.741/2006: Regulamenta o SUASA (arts. 27-A a 29 da Lei 8.171/1991). DOU 31/03/2006; em vigor na publicação (art. 3º); alterado pelo Decreto 6.348/2008 (art. 2º).
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-5741-2006', 'https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/decreto/d5741.htm', 'vigente')
on conflict (norma) do nothing;

-- Lei 6.839/1980: Registro de empresas nas entidades fiscalizadoras e anotação de RT. DOU 03/11/1980; em vigor na publicação (art. 2º).
insert into public.monitor (norma, url_fonte, status) values
  ('lei-6839-1980', 'https://www.planalto.gov.br/ccivil_03/leis/l6839.htm', 'vigente')
on conflict (norma) do nothing;

-- Decreto 8.437/2015: Licenciamento ambiental federal (tipologias de competência da União). DOU 23/04/2015; em vigor na publicação (art. 6º).
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-8437-2015', 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/decreto/d8437.htm', 'vigente')
on conflict (norma) do nothing;

-- Lei 12.305/2010: Política Nacional de Resíduos Sólidos. DOU 03/08/2010.
insert into public.monitor (norma, url_fonte, status) values
  ('lei-12305-2010', 'https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2010/lei/l12305.htm', 'vigente')
on conflict (norma) do nothing;

-- Decreto 9.621/2018: Altera o Decreto 9.013/2017 (RIISPOA), art. 73, §§ 3º e 4º (pessoal credenciado). DOU 20/12/2018; em vigor na publicação (art. 2º). Primeira atualização do RIISPOA.
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-9621-2018', 'https://portaldalegislacao.presidencia.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9621.htm', 'vigente')
on conflict (norma) do nothing;

-- Decreto 10.130/2019: Altera o Decreto 9.013/2017 (RIISPOA), art. 73, § 3º (nova redação: pessoa jurídica credenciada nos casos definidos em ato normativo específico). DOU 26/11/2019; em vigor na publicação (art. 2º).
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-10130-2019', 'https://portaldalegislacao.presidencia.gov.br/ccivil_03/_ato2019-2022/2019/decreto/d10130.htm', 'vigente')
on conflict (norma) do nothing;

-- --- REVOGADA (32) ---
-- (Convenção da 016: url_fonte é a do ATO REVOGADOR; NULL só quando nem o
-- revogador tem link direto oficial — a revogação está confirmada no texto.)

-- RDC ANVISA 331/2019: Padrões microbiológicos (anterior). Revogada pela RDC 724/2022, art. 14. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-331-2019', 'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-724-de-1-de-julho-de-2022-413364812', 'revogada')
on conflict (norma) do nothing;

-- IN ANVISA 79/2020: Padrões microbiológicos (anterior). Revogada pela IN 161/2022, art. 6º, II. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-79-2020', 'https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880', 'revogada')
on conflict (norma) do nothing;

-- IN ANVISA 110/2021: Padrões microbiológicos (anterior). Revogada pela IN 161/2022, art. 6º, III. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-110-2021', 'https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880', 'revogada')
on conflict (norma) do nothing;

-- IN ANVISA 88/2021: LMT de contaminantes (anterior). Revogada pela IN 160/2022, art. 6º, I. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-88-2021', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_160-1.pdf/@@download/file', 'revogada')
on conflict (norma) do nothing;

-- IN ANVISA 115/2021: LMT de contaminantes (anterior). Revogada pela IN 160/2022, art. 6º, II. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-115-2021', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_160-1.pdf/@@download/file', 'revogada')
on conflict (norma) do nothing;

-- IN ANVISA 152/2022: LMT de contaminantes (anterior). Revogada pela IN 160/2022, art. 6º, III. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-152-2022', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_160-1.pdf/@@download/file', 'revogada')
on conflict (norma) do nothing;

-- IN ANVISA 51/2019: LMR de medicamentos veterinários (anterior). Revogada pela IN 162/2022, art. 5º, I. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-51-2019', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file', 'revogada')
on conflict (norma) do nothing;

-- IN ANVISA 89/2021: LMR de medicamentos veterinários (anterior). Revogada pela IN 162/2022, art. 5º, II. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-89-2021', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file', 'revogada')
on conflict (norma) do nothing;

-- IN ANVISA 117/2022: LMR de medicamentos veterinários (anterior). Revogada pela IN 162/2022, art. 5º, III. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-117-2022', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file', 'revogada')
on conflict (norma) do nothing;

-- RDC ANVISA 24/2015: Recolhimento de alimentos (anterior). Revogada pela RDC 655/2022, art. 38. Revogador sem link direto oficial localizado (Q&A oficial ANVISA confirma a vigência da 655/2022) — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-24-2015', null, 'revogada')
on conflict (norma) do nothing;

-- Res. CIPOA 5/1991: RTIQ de ovo integral (anterior). Revogada pela Port. SDA/MAPA 728/2022, art. 11. Revogador sem link direto oficial localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('resolucao-cipoa-5-1991', null, 'revogada')
on conflict (norma) do nothing;

-- Port. SDA 612/2022: Beneficiamento de ovos (anterior). Revogada pela Port. SDA/MAPA 1.179/2024, art. 61, I; seu art. 61 revogava a Port. SIPA 1/1990. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-612-2022', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port11792024Beneficiamentodeovos.pdf', 'revogada')
on conflict (norma) do nothing;

-- Port. SDA 634/2022: Beneficiamento de ovos (anterior). Revogada pela Port. SDA/MAPA 1.179/2024, art. 61, II. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-634-2022', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port11792024Beneficiamentodeovos.pdf', 'revogada')
on conflict (norma) do nothing;

-- Port. SDA 747/2023: Beneficiamento de ovos (anterior). Revogada pela Port. SDA/MAPA 1.179/2024, art. 61, III. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-747-2023', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port11792024Beneficiamentodeovos.pdf', 'revogada')
on conflict (norma) do nothing;

-- Port. SIPA 1/1990: Ovos e derivados (anterior). Revogada pela Port. SDA 612/2022, art. 61. Revogador sem link direto oficial localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sipa-1-1990', null, 'revogada')
on conflict (norma) do nothing;

-- IN SDA 42/1999: PNCRC (anterior). Revogada pela Port. SDA/MAPA 1.266/2025, art. 41, I. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-42-1999', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port12662025SDAPNCRCAnimal.pdf', 'revogada')
on conflict (norma) do nothing;

-- Port. SDA 396/2009: PNCRC (anterior). Revogada pela Port. SDA/MAPA 1.266/2025, art. 41, II. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-396-2009', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port12662025SDAPNCRCAnimal.pdf', 'revogada')
on conflict (norma) do nothing;

-- IN SDA 27/2008: Trânsito e certificação (anterior). Revogada pela Port. SDA/MAPA 431/2021, art. 132, I. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-27-2008', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy_of_Port4312021Trnsito.certificao.habilitao3.pdf', 'revogada')
on conflict (norma) do nothing;

-- IN SDA 23/2018: Trânsito e certificação (anterior). Revogada pela Port. SDA/MAPA 431/2021, art. 132, II. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-23-2018', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy_of_Port4312021Trnsito.certificao.habilitao3.pdf', 'revogada')
on conflict (norma) do nothing;

-- IN SDA 26/2018: Trânsito e certificação (anterior). Revogada pela Port. SDA/MAPA 431/2021, art. 132, III. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-26-2018', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy_of_Port4312021Trnsito.certificao.habilitao3.pdf', 'revogada')
on conflict (norma) do nothing;

-- IN SDA 46/2018: Trânsito e certificação (anterior). Revogada pela Port. SDA/MAPA 431/2021, art. 132, IV. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-46-2018', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy_of_Port4312021Trnsito.certificao.habilitao3.pdf', 'revogada')
on conflict (norma) do nothing;

-- IN SDA 53/2018: Trânsito e certificação (anterior). Revogada pela Port. SDA/MAPA 431/2021, art. 132, V. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-53-2018', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy_of_Port4312021Trnsito.certificao.habilitao3.pdf', 'revogada')
on conflict (norma) do nothing;

-- Port. SDA 631/2022: Abate humanitário (prazo anterior). Revogada pela Port. SDA/MAPA 740/2023, art. 2º. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-631-2022', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port3652021Abatehumanitrio.pdf', 'revogada')
on conflict (norma) do nothing;

-- Port. SDA 46/1998: APPCC em estabelecimentos de POA. Listada como "já revogada tacitamente" no Anexo I da Port. MAPA 142/2021 (revisão de atos). Revogador sem link direto oficial localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-46-1998', null, 'revogada')
on conflict (norma) do nothing;

-- IN SDA 19/2002: Certificação de Granjas de Reprodutores Suínos (GRSC, anterior). Substituída pela Port. SDA/MAPA 1.358/2025; certificados emitidos sob a IN 19/2002 válidos até 19/02/2027 (art. 100 da 1.358; Q&A MAPA/RS, Processo 21000.061209/2025-86). Revogador sem texto DOU direto localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-19-2002', null, 'revogada')
on conflict (norma) do nothing;

-- Instrução de Serviço 5/2002: GRSC (anterior, com a IN 19/2002). Substituída pela Port. SDA/MAPA 1.358/2025. Revogador sem texto DOU direto localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('instrucao-servico-5-2002', null, 'revogada')
on conflict (norma) do nothing;

-- Port. 367/1997: RTIQ de mel (anterior). Revogada pela IN SDA 11/2000, art. 2º. Revogador sem link direto oficial localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-367-1997', null, 'revogada')
on conflict (norma) do nothing;

-- Circular DCI/DIPOA 201/1997: Verificação do PPHO (anterior). Cancelada pela Circular MAPA 176/2005 ("O presente documento cancela a Circular nº 201/97/DCI/DIPOA"). Revogador sem fonte oficial direta localizada — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('circular-dci-dipoa-201-1997', null, 'revogada')
on conflict (norma) do nothing;

-- Ofício Circular DIPOA 1/2022: Ovo integral (anterior). Cancelado e substituído pelo OC DIPOA 27/2023. Revogador sem fonte oficial direta localizada — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('oficio-circular-dipoa-1-2022', null, 'revogada')
on conflict (norma) do nothing;

-- Ofício Circular DIPOA 34/2020: Ovo integral (anterior). Cancelado e substituído pelo OC DIPOA 27/2023. Revogador sem fonte oficial direta localizada — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('oficio-circular-dipoa-34-2020', null, 'revogada')
on conflict (norma) do nothing;

-- Decreto Municipal Ametista do Sul 1.643/2020: SIM (regulamento anterior). Revogado pelo Decreto Municipal 2.150/2024. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-municipal-ametista-do-sul-1643-2020', 'https://www.diariomunicipal.com.br/famurs/materia/68C4F542', 'revogada')
on conflict (norma) do nothing;

-- Decreto Municipal Ametista do Sul 2.028/2024: SIM (regulamento anterior). Revogado pelo Decreto Municipal 2.150/2024. URL do revogador.
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-municipal-ametista-do-sul-2028-2024', 'https://www.diariomunicipal.com.br/famurs/materia/68C4F542', 'revogada')
on conflict (norma) do nothing;

-- --- A CONFERIR (41) ---
-- (Sem link direto oficial localizado, com o motivo em comentário; ou com link
-- direto mas artigo de vigência não lido no texto oficial — ver cabeçalho.)

-- RDC ANVISA 730/2022: LMR de medicamentos veterinários (revisão da RDC 328/2019; IN 162/2022 resultante da consolidação). DOU 06/07/2022, p. 223; alterada pela RDC 984/2025. Vigência confirmada em Q&A oficial ANVISA; link direto DOU não localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-730-2022', null, 'a conferir')
on conflict (norma) do nothing;

-- RDC ANVISA 655/2022: Recolhimento de alimentos. DOU 30/03/2022, nº 61; em vigor 02/05/2022 (art. 39); art. 38 revoga a RDC 24/2015. Vigência confirmada em Q&A oficial ANVISA; link direto DOU não localizado (espelho ABIAD descartado) — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-655-2022', null, 'a conferir')
on conflict (norma) do nothing;

-- RDC ANVISA 778/2023: Princípios gerais de aditivos alimentares. Citada na IN 211/2023, que a complementa; alterada pelas RDCs 826/2023 e 849/2024. DOU e vigência a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-778-2023', null, 'a conferir')
on conflict (norma) do nothing;

-- RDC ANVISA 984/2025: Altera a RDC 730/2022 (extrapolação de LMR entre espécies). DOU 28/07/2025. Link direto localizado; artigo de vigência a confirmar no texto oficial.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-984-2025', 'https://www.in.gov.br/en/web/dou/-/resolucao-da-diretoria-colegiada-anvisa-n-984-de-28-de-julho-de-2025-645203664', 'a conferir')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 728/2022: RTIQ de ovo integral. DOU 30/12/2022, ed. 246, p. 24; em vigor 01/02/2023 (art. 12); art. 11 revoga a Res. CIPOA 5/1991. Texto DOU confirmado em reprodução CIDASC (não oficial, descartada como fonte) — link direto in.gov.br não localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-728-2022', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.358/2025: Certificação de Granjas de Reprodutores Suínos (GRSC). Publicada 19/08/2025; substitui a IN 19/2002 e a Instrução de Serviço 5/2002; certificados sob a IN 19/2002 válidos até 19/02/2027 (art. 100). Página oficial MAPA localizada; texto DOU a confirmar.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1358-2025', 'https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/saude-animal/programas-de-saude-animal/sanidade-suidea/granja-de-reprodutores-suideos-certificada-grsc', 'a conferir')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.354/2025: Existência confirmada no Relatório de Gestão DIPOA 2025 (lista "PORTARIA SDA/MAPA Nº 1.354, DE 14 DE AGOSTO DE 2025"); texto DOU não localizado. A suposta revogação da IN SDA 49/2006 NÃO foi confirmada — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1354-2025', null, 'a conferir')
on conflict (norma) do nothing;

-- IN SDA 49/2006: Supostamente revogada pela Port. SDA/MAPA 1.354/2025 — revogação NÃO confirmada em DOU. Não confundir com a IN SDA 49/2018 (controle microbiológico em carcaças). NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-49-2006', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. MAPA 142/2021: Revisão de atos (Decreto 10.139/2019); Anexo I lista a Port. SDA 46/1998 como "já revogada tacitamente". DOU 25/05/2021 (há citação divergente 28/05/2021 no WIPO). Link direto oficial não localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-mapa-142-2021', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.280/2025: ACOMPANHAMENTO DE CONSULTA PÚBLICA — não é norma vigente. Submete à CP por 90 dias a minuta de bem-estar de animais de produção durante transporte com GTA. DOU 16/05/2025, ed. 91, p. 4; CP encerrada em set/2025; alterada pela Port. 1.295/2025.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1280-2025', 'https://www.gov.br/agricultura/pt-br/acesso-a-informacao/participacao-social/consultas-publicas/2025/consulta-publica-submete-a-consulta-publica-a-minuta-de-portaria-que-estabelece-regras-e-procedimentos-para-a-protecao-e-o-bem-estar-dos-animais-de-producao-durante-transporte-acompanhado-de-guia-de-transito-animal/PORTARIA1280DE15DEMAIODE2025BEATRANSPORTES.pdf', 'a conferir')
on conflict (norma) do nothing;

-- Port. SDA/MAPA 1.295/2025: Altera a Port. 1.280/2025 (prorroga/ajusta a CP). 03/06/2025. DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sda-mapa-1295-2025', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. MAPA 289/2021: Selo ARTE para produtos de abelhas. DOU 14/09/2021, ed. 174, p. 11; alterada pela Port. MAPA 474/2022. Link direto DOU não localizado (espelho CIMAMS descartado) — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-mapa-289-2021', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. MAPA 474/2022: Altera a Port. MAPA 289/2021 (Selo ARTE abelhas). 17/08/2022. DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-mapa-474-2022', null, 'a conferir')
on conflict (norma) do nothing;

-- IN SDA 11/2000: RTIQ de mel. DOU 23/10/2000; art. 2º revoga a Port. 367/1997; art. 3º em vigor na publicação; vigente na lista oficial MAPA. Link direto oficial não localizado (o outlink da página MAPA falhou) — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-sda-11-2000', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. MAPA 711/1995: Regulamento Técnico de suínos (abate e industrialização). DOU 03/11/1995; em vigor 60 dias após a publicação; vigente na lista oficial MAPA; alterada pelas Ports. MAPA 155/2016 e 1.304/2018. Link direto oficial não localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-mapa-711-1995', null, 'a conferir')
on conflict (norma) do nothing;

-- RDC ANVISA 328/2019: LMR de medicamentos veterinários (anterior). Revisada pela RDC 730/2022; artigo de revogação a confirmar antes de marcar 'revogada' — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-328-2019', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. 04/1988: Abate de aves (anterior). A Port. SDA 210/1998 "atualiza" a 04/1988 (considerando) e seu art. 2º só revoga "disposições em contrário" — revogação expressa por número não localizada. NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-4-1988', null, 'a conferir')
on conflict (norma) do nothing;

-- Ofício Circular DIPOA 27/2023: Mantém a suspensão do limite mínimo de gordura e proteína em ovo integral pasteurizado/desidratado (Port. 728/2022); cancela e substitui os OCs 1/2022 e 34/2020; determina anulação de autos pendentes. 22/06/2023. Texto integral no Drive da frente1; fonte oficial direta não localizada — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('oficio-circular-dipoa-27-2023', null, 'a conferir')
on conflict (norma) do nothing;

-- Ofício Circular DIPOA 7/2009: Procedimentos de verificação dos PACs em leite, mel e produtos apícolas. DILEI/CGI/DIPOA, 11/09/2009 (DOU 11/09/2009). Existência confirmada por citação em PACs, modelos e artigos; link direto oficial não localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('oficio-circular-dipoa-7-2009', null, 'a conferir')
on conflict (norma) do nothing;

-- Ofício Circular GAB/DIPOA 24/2009: Citado nos PACs e modelos junto ao OC 7/2009. 11/09/2009. Existência confirmada por citação; link direto oficial não localizado — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('oficio-circular-gab-dipoa-24-2009', null, 'a conferir')
on conflict (norma) do nothing;

-- Circular MAPA 175/2005: Procedimentos de Verificação dos Programas de Autocontrole (versão preliminar). CGPE/DIPOA, 16/05/2005. Texto integral só em repositório não oficial (Scribd, descartado); vigência incerta diante da Norma Interna DIPOA 01/2017 — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('circular-mapa-175-2005', null, 'a conferir')
on conflict (norma) do nothing;

-- Circular MAPA 176/2005: Modifica as instruções de verificação do PPHO (Circular 201/97) e aplica os Elementos de Inspeção da Circular 175/2005; cancela a Circular 201/97. CGPE/DIPOA, 16/05/2005. Texto integral só em repositório não oficial — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('circular-mapa-176-2005', null, 'a conferir')
on conflict (norma) do nothing;

-- Lei Municipal Ametista do Sul 2.296/2017: Institui o SIM. 13/09/2017. Existência confirmada pela citação no Decreto Municipal 2.150/2024 e pela inauguração da primeira agroindústria registrada no SIM (04/12/2018). Texto integral não localizado: buscou-se no sistema de leis da Prefeitura (ametistadosul.rs.gov.br/registros/legislacao), no site da Câmara (ametistadosul.rs.leg.br) e no Diário Municipal FAMURS; município não localizado no CESPRO — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('lei-municipal-ametista-do-sul-2296-2017', null, 'a conferir')
on conflict (norma) do nothing;

-- Decreto 6.348/2008: Altera o Decreto 5.741/2006 (SUASA), art. 2º. DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('decreto-6348-2008', null, 'a conferir')
on conflict (norma) do nothing;

-- Res. CONAMA 237/1997: Licenciamento ambiental (critérios e procedimentos). 19/12/1997; vigente na prática. URL oficial não localizada (só espelhos) — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('resolucao-conama-237-1997', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. SIPA 6/1985: Normas higiênico-sanitárias e tecnológicas para mel, cera de abelhas e derivados. 25/07/1985; DOU 02/08/1985, p. 11103. Há divergência de datas nas citações (25/06/1985 e 27/07/1985); presumivelmente substituída pela Port. 795/2023, sem revogação expressa localizada. Link oficial não localizado (espelho medvep descartado) — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-sipa-6-1985', null, 'a conferir')
on conflict (norma) do nothing;

-- IN ANVISA 221/2023: Altera a IN 211/2023 (aditivos). 17/04/2023. DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-221-2023', null, 'a conferir')
on conflict (norma) do nothing;

-- IN ANVISA 223/2023: Altera a IN 211/2023 (aditivos). 10/05/2023. DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-223-2023', null, 'a conferir')
on conflict (norma) do nothing;

-- IN ANVISA 267/2023: Altera a IN 211/2023 (aditivos). 11/12/2023. DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-267-2023', null, 'a conferir')
on conflict (norma) do nothing;

-- IN ANVISA 274/2024: Altera a IN 211/2023 (aditivos). 21/02/2024. DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-274-2024', null, 'a conferir')
on conflict (norma) do nothing;

-- IN ANVISA 286/2024: Altera a IN 211/2023 (aditivos). DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-286-2024', null, 'a conferir')
on conflict (norma) do nothing;

-- IN ANVISA 295/2024: Altera a IN 211/2023 (aditivos). DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-295-2024', null, 'a conferir')
on conflict (norma) do nothing;

-- IN ANVISA 297/2024: Altera a IN 211/2023 (aditivos). DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-297-2024', null, 'a conferir')
on conflict (norma) do nothing;

-- IN ANVISA 303/2024: Altera a IN 211/2023 (aditivos). DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-anvisa-303-2024', null, 'a conferir')
on conflict (norma) do nothing;

-- RDC ANVISA 826/2023: Altera a RDC 778/2023 (aditivos). DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-826-2023', null, 'a conferir')
on conflict (norma) do nothing;

-- RDC ANVISA 849/2024: Altera a RDC 778/2023 (aditivos). DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('rdc-anvisa-849-2024', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. MAPA 155/2016: Altera a Port. MAPA 711/1995 (suínos). 17/08/2016. Citada na página da Defesa Agropecuária/SP; DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-mapa-155-2016', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. MAPA 1.304/2018: Altera a Port. MAPA 711/1995 (suínos). 07/08/2018. Citada na página da Defesa Agropecuária/SP; DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-mapa-1304-2018', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. GM/MS 2.472/2021: Ajusta a Port. GM/MS 888/2021 (potabilidade — art. 44 e Anexo 13). DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-gm-ms-2472-2021', null, 'a conferir')
on conflict (norma) do nothing;

-- Port. MAPA 291/2021: Revoga o § 2º do art. 6º da IN MAPA 16/2015. 13/09/2021. Citada no texto compilado SISLEGIS da IN 16/2015; DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('portaria-mapa-291-2021', null, 'a conferir')
on conflict (norma) do nothing;

-- IN MAPA 5/2017: Altera a IN MAPA 16/2015 (§ 5º do art. 7º e parágrafo único do art. 12). 14/02/2017. Citada no texto compilado SISLEGIS da IN 16/2015; DOU a confirmar — NULL.
insert into public.monitor (norma, url_fonte, status) values
  ('in-mapa-5-2017', null, 'a conferir')
on conflict (norma) do nothing;

-- --- CORREÇÃO DOCUMENTADA (único UPDATE desta migração) ---
-- in-anvisa-60-2019: a 020 a inseriu como 'vigente' alegando que a revogação
-- da RDC 459/2020 pela RDC 727/2022 não a revogou. Correto — mas a revogação
-- veio por outro ato: a IN ANVISA 161/2022, art. 6º, I, revoga expressamente
-- a IN 60/2019 (DOU 06/07/2022, ed. 126, p. 235). A guarda AND status =
-- 'vigente' garante que o UPDATE só corrige o estado deixado pela 020.
update public.monitor
  set status = 'revogada',
      url_fonte = 'https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880'
where norma = 'in-anvisa-60-2019' and status = 'vigente';
