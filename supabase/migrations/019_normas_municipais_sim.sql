-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração 019: normas municipais do SIM (Rodada 8)
-- Arquivo: supabase/migrations/019_normas_municipais_sim.sql
-- Referência: docs/DECISOES-ONDA2.md (Rodada 8 — onda de normas municipais);
--   ~/workspace/por-tras-do-alimento-simulacao/normas-municipais/
--   (frentes 1 e 2 — textos oficiais lidos em 10–11/12/2026).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 018. Não depende de nenhuma outra migração:
--   os 9 slugs são novos (verificados por grep em supabase/migrations/*.sql).
--
-- ORIGEM DOS DADOS:
--   Textos oficiais lidos no CESPRO (Sistema de Leis Municipais) em
--   10–11/12/2026, pelas frentes 1 e 2 da Rodada 8, seguindo a REGRA DE
--   FONTE MUNICIPAL da Marci (10/12 ~20:35): norma municipal sempre se
--   busca no SISTEMA DE LEIS DO PRÓPRIO MUNICÍPIO. Nenhuma URL inventada:
--   todas as 9 URLs abaixo são links diretos do CESPRO para o texto do
--   ato (visualizarDiploma.php), copiados dos relatórios das frentes 1 e 2.
--   É a primeira carga municipal do monitor: a 016 deixou expressamente
--   as leis municipais de Rio dos Índios/RS de fora ("textos não
--   localizados — só com o texto enviado pela Marci/prefeitura"); os
--   textos foram localizados agora, no CESPRO, e entram aqui.
--
-- GENEALOGIA (cadeia completa, por município — regra permanente de
-- pesquisa de legislação da Marci, 10/12 ~21:01):
--
--   RIO DOS ÍNDIOS/RS (SIM):
--     Lei 823/2009 (cria o SIM) → revogada TACITAMENTE pela Lei
--     1.020/2014 (recria o SIM, sem revogação expressa — revogação
--     tácita por incompatibilidade, art. 2º, §1º, da LINDB) →
--     Lei 1.020/2014 → revogada TACITAMENTE pela Lei 1.132/2017
--     (mesmo fundamento) → Lei 1.132/2017 VIGENTE (cria o SIM) →
--     regulamentada pelo Decreto 028/2024 VIGENTE. O Decreto 065/2021
--     (regulamentava a Lei 1.132/2017) teve a redação INTEGRALMENTE
--     substituída pelo Decreto 028/2024 e NÃO entra (ver "NÃO entram").
--
--   FREDERICO WESTPHALEN/RS (SIM):
--     Lei 1.996/1995 (cria o SIM) → revogada EXPRESSAMENTE pela Lei
--     4.170/2015, art. 30 → Lei 4.170/2015 VIGENTE (institui o SIM) →
--     regulamentada pelo Decreto 020/2023 VIGENTE, que revogou
--     EXPRESSAMENTE o Decreto 062/2015 (art. 176) → Decreto 062/2015
--     REVOGADO. O Decreto 124/2024 VIGENTE traz as normas técnicas
--     complementares (BPF, mel, laticínios, abatedouros, carne, ovos).
--
-- STATUS:
--   - 'vigente' (5): texto oficial lido no CESPRO e em vigor. Precedente:
--     a 018 também registrou 'vigente' por SQL após verificação em fonte
--     oficial (Rodada 7) — aqui os textos municipais foram lidos na
--     íntegra pelas frentes 1 e 2, não apenas conferidos por índice.
--   - 'revogada' (4): revogação confirmada no texto oficial — expressa
--     (Lei 4.170/2015, art. 30; Decreto 020/2023, art. 176) ou tácita
--     (Leis 823/2009 e 1.020/2014, substituídas integralmente pela lei
--     seguinte, art. 2º, §1º, da LINDB). A revogação tácita é o único
--     desvio em relação à regra da 016 ("'revogada' SÓ para revogações
--     expressas"): aqui ela foi confirmada norma a norma no texto
--     oficial, com a cadeia completa acima, e fica registrada neste
--     cabeçalho para a RT conferir na tela de Legislação.
--
-- NÃO ENTRAM (com motivo):
--   - Decreto 065/2021, Rio dos Índios/RS: texto original NÃO localizado
--     no CESPRO; sua redação foi integralmente substituída pelo Decreto
--     028/2024 (que entra aqui, vigente). Sem texto oficial, sem registro.
--   - Portarias 408/2026 e 258/2025, Frederico Westphalen/RS: atos de
--     designação de pessoal (fiscais do SIM), não normas de fundo; só
--     registro em decisão/relatório, fora do monitor.
--
-- REGRAS:
--   1. Idempotente, SEM DELETE, SEM UPDATE de normas existentes, SEM
--      ALTER TABLE: todos os INSERTs usam ON CONFLICT (norma) DO NOTHING.
--      Reaplicar não duplica nem altera nada. A CHECK de status da 004
--      já aceita ('a conferir', 'vigente', 'revogada') — nenhum status
--      usado aqui sai desse vocabulário.
--   2. Nenhuma URL inventada: as 9 URLs são do CESPRO (domínio
--      cespro.com.br), fonte oficial municipal, conforme a REGRA DE
--      FONTE MUNICIPAL.
--
-- VERIFICAÇÃO PRÉVIA (script /tmp/verificar_019.py, 11/12/2026 — OK):
--   9 INSERTs (5 'vigente' + 4 'revogada'); nenhum slug existe nas
--   migrações 002–018; nenhuma URL vazia; nenhum DELETE/UPDATE/ALTER.
-- ============================================================================

-- A. Rio dos Índios/RS — normas vigentes do SIM
--    Lei 1.132/2017 cria o SIM (revoga tacitamente a Lei 1.020/2014);
--    Decreto 028/2024 a regulamenta (substitui integralmente o Dec. 065/2021).
insert into public.monitor (norma, url_fonte, status) values
  ('lei-municipal-rio-dos-indios-1132-2017',   'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=20171132&NroLei=1.132&Word=1132&Word2=', 'vigente'),
  ('decreto-municipal-rio-dos-indios-028-2024', 'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=202400028&NroLei=028&Word=28&Word2=', 'vigente')
on conflict (norma) do nothing;

-- B. Frederico Westphalen/RS — normas vigentes do SIM
--    Lei 4.170/2015 institui o SIM (revoga expressamente a Lei 1.996/1995,
--    art. 30); Decreto 020/2023 a regulamenta (revoga expressamente o
--    Decreto 062/2015, art. 176); Decreto 124/2024 traz as normas técnicas
--    complementares (BPF, mel, laticínios, abatedouros, carne, ovos).
insert into public.monitor (norma, url_fonte, status) values
  ('lei-municipal-frederico-westphalen-4170-2015',      'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=20154170&NroLei=4.170&Word=0&Word2=', 'vigente'),
  ('decreto-municipal-frederico-westphalen-020-2023',   'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=202300020&NroLei=020&Word=0&Word2=', 'vigente'),
  ('decreto-municipal-frederico-westphalen-124-2024',   'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=202400124&NroLei=124', 'vigente')
on conflict (norma) do nothing;

-- C. Rio dos Índios/RS — normas revogadas (revogação tácita, LINDB art. 2º, §1º)
--    Lei 823/2009 revogada tacitamente pela Lei 1.020/2014;
--    Lei 1.020/2014 revogada tacitamente pela Lei 1.132/2017.
insert into public.monitor (norma, url_fonte, status) values
  ('lei-municipal-rio-dos-indios-1020-2014', 'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=20141020&NroLei=1.020', 'revogada'),
  ('lei-municipal-rio-dos-indios-823-2009',  'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=20090823&NroLei=823', 'revogada')
on conflict (norma) do nothing;

-- D. Frederico Westphalen/RS — normas revogadas (revogação expressa)
--    Lei 1.996/1995 revogada expressamente pela Lei 4.170/2015, art. 30;
--    Decreto 062/2015 revogado expressamente pelo Decreto 020/2023, art. 176.
insert into public.monitor (norma, url_fonte, status) values
  ('lei-municipal-frederico-westphalen-1996-1995', 'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=19951996&NroLei=1.996', 'revogada'),
  ('decreto-municipal-frederico-westphalen-062-2015', 'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=201500062&NroLei=062', 'revogada')
on conflict (norma) do nothing;
