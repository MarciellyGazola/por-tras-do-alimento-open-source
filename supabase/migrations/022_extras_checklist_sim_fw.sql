-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração 022: extras de checklist do SIM de
-- Frederico Westphalen/RS (onda dos extras de FW, após a Rodada 8)
-- Arquivo: supabase/migrations/022_extras_checklist_sim_fw.sql
-- Referência: docs/DECISOES-ONDA2.md (§55); relatório
--   ~/workspace/por-tras-do-alimento-simulacao/RELATORIO-NORMAS-MUNICIPAIS.md
--   (§6 — extras de FW); texto oficial do Decreto 020/2023 lido
--   integralmente no CESPRO em 10/12/2026
--   (~/workspace/por-tras-do-alimento-simulacao/normas-municipais/
--    decreto-020-2023.txt — 177 artigos, arts. 1º–177).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 019 (o norma_slug abaixo é o slug do
--   Decreto 020/2023 semeado pela 019, já aplicada) e da 021 (só
--   ordenação numérica, sem dependência).
--
-- (a) POR QUE O SEGMENTO NOMEIA O ESCOPO MUNICIPAL:
--   `public.checklist_setor.segmento` é SÓ um rótulo de exibição na lista
--   "Extras por ramo" (o único consumidor é RevisaoClassificacaoPage;
--   nada no app filtra por segmento) e `checklist_setor` NÃO tem coluna
--   de município. Por isso o segmento nomeia o escopo municipal —
--   'SIM — Frederico Westphalen/RS' — para que a RT veja, na tela, de
--   qual SIM/município cada extra vem. O vínculo normativo de verdade é o
--   `norma_slug`, que aponta para a norma no `monitor`.
--
-- (b) ORIGEM DOS ITENS:
--   Os 7 itens espelham os 7 extras de Rio dos Índios da migração 021
--   (Decreto 028/2024), mas cada artigo foi conferido UM POR UM no texto
--   de FW — os dois decretos têm a mesma matriz, mas a numeração DIFERE.
--   Correção em relação à hipótese registrada no §54 ("110–115/138"):
--   em FW os arts. 110–115 tratam de ROTULAGEM (110 mesmo rótulo para
--   vários estabelecimentos; 111 impressão; 112 inutilização; 113
--   denominação estrangeira; 114 rótulo preso ao produto; 115 denominação
--   de venda/RTIQ) — o cronograma oficial de análises está nos arts.
--   135–138. Copiar "110–115" semearia um extra apontando para artigos
--   de rotulagem. Verificação artigo por artigo em 10/12/2026, texto
--   integral do Decreto 020/2023 (CESPRO).
--
-- (c) DIVERGÊNCIAS DE CONTEÚDO FW × RI (registradas no §55; o item entra
--   com o mesmo rótulo, mas a base normativa é mais fraca em dois pontos):
--   - (e) Rastreabilidade/recall: em FW NÃO existe nenhum item
--     "Rastreabilidade" no art. 69 — só "RECALL" isolado, em 5 das 6
--     categorias (o abatedouro frigorífico, §1º, não tem nem recall nem
--     rastreabilidade). A rastreabilidade aparece só como competência do
--     SIM (art. 4º, XI) e como identificação no rótulo (art. 101, §3º).
--     O extra não deve ser lido como exigência de programa de
--     rastreabilidade para abatedouro — a Marci decide se cobra por
--     outra base.
--   - (f) Registro diário: o art. 26 de FW, lido literalmente, obriga o
--     registro diário em livros/mapas só para "produtos de laticínios";
--     em RI o mesmo artigo diz "produtos de origem animal" (todos). Para
--     os demais setores, a base em FW é o art. 22, IV (genérico).
--   - (a) Documentos de projeto: FW exige 24 documentos (art. 17,
--     I–XXIV); RI exige 27. FW não exige projeto da planta elétrica,
--     CND, autorização de livre acesso nem Termo de Responsabilidade, e
--     acrescenta atestado de saúde dos manipuladores (XXI) e contrato de
--     controle de pragas (XXII).
--   - (b) Programas de autocontrole: FW é bem mais enxuto que RI
--     (abatedouro 11 × 16 itens; carne 10 × 15; leite 11 × 16; ovos
--     9 × 14; pescado 9 × 15; mel 7 × 15). FW não lista manutenção,
--     ventilação, iluminação, PSO, testes microbiológicos/físico-
--     químicos nem controle de fraudes em nenhuma categoria.
--   - (c) Cronograma: frequências diferentes — POA microbiológico anual
--     ou a critério (RI: semestral); leite pronto semestral (RI:
--     trimestral); leite cru diário na plataforma + semestral em
--     laboratório (RI: diário + mensal na RBQL). FW não tem a exigência
--     prévia de análise para registro/mudança de formulação, a tabela de
--     amostragem, o rodízio anual nem a publicação anual do cronograma
--     (RI, art. 115, §§1º–2º e §5º).
--   - (d) e (g): textos IDÊNTICOS aos de RI, palavra por palavra
--     (art. 37, §3º — cloro residual; art. 16, §2º — renovação anual).
--
-- REGRAS:
--   1. Idempotente, SEM DELETE, SEM UPDATE, SEM ALTER TABLE: todos os
--      INSERTs usam ON CONFLICT (segmento, checklist_key) DO NOTHING
--      (constraint checklist_setor_segmento_key_unique, migração 011).
--      Reaplicar não duplica nem altera nada.
--   2. Todos os 7 entram como 'a_conferir' (CONTRATO §3 regra 1 e §7):
--      extra por ramo só vira 'confirmado' quando a Marci confirmar na
--      tela (botão "Confirmar" na RevisaoClassificacaoPage, Rodada 8).
--   3. norma_slug é o slug do Decreto 020/2023 semeado pela 019
--      ('decreto-municipal-frederico-westphalen-020-2023').
--
-- VERIFICAÇÃO PRÉVIA (script de contagem, 10/12/2026 — OK):
--   7 linhas de valores; (segmento, checklist_key) únicos; norma_slug =
--   slug da 019 (presente na 019); nenhum DELETE/UPDATE/ALTER no código
--   SQL (as palavras só aparecem nos comentários do cabeçalho).
-- ============================================================================

insert into public.checklist_setor (segmento, checklist_key, norma_slug, status) values
  ('SIM — Frederico Westphalen/RS', 'sim_fw_documentos_projeto',   'decreto-municipal-frederico-westphalen-020-2023', 'a_conferir'),
  ('SIM — Frederico Westphalen/RS', 'sim_fw_programas_autocontrole', 'decreto-municipal-frederico-westphalen-020-2023', 'a_conferir'),
  ('SIM — Frederico Westphalen/RS', 'sim_fw_cronograma_analises',  'decreto-municipal-frederico-westphalen-020-2023', 'a_conferir'),
  ('SIM — Frederico Westphalen/RS', 'sim_fw_cloro_residual_diario', 'decreto-municipal-frederico-westphalen-020-2023', 'a_conferir'),
  ('SIM — Frederico Westphalen/RS', 'sim_fw_rastreabilidade_recall', 'decreto-municipal-frederico-westphalen-020-2023', 'a_conferir'),
  ('SIM — Frederico Westphalen/RS', 'sim_fw_registro_diario',      'decreto-municipal-frederico-westphalen-020-2023', 'a_conferir'),
  ('SIM — Frederico Westphalen/RS', 'sim_fw_renovacao_anual',      'decreto-municipal-frederico-westphalen-020-2023', 'a_conferir')
on conflict (segmento, checklist_key) do nothing;

-- Artigos de origem (Decreto 020/2023, Frederico Westphalen/RS — CESPRO):
--   sim_fw_documentos_projeto     — art. 17, I–XXIV (24 documentos para registro no SIM)
--   sim_fw_programas_autocontrole — arts. 68–69 (programas de autocontrole por categoria; §§1º–6º)
--   sim_fw_cronograma_analises    — arts. 135–138 (cronograma oficial; apoio: arts. 139–140 e 141–145)
--   sim_fw_cloro_residual_diario  — art. 37, §3º (leitura e registro diários do cloro residual)
--   sim_fw_rastreabilidade_recall — arts. 4º, XI; 69; 101, §3º (recall em 5 categorias; rastreabilidade como competência do SIM e identificação no rótulo)
--   sim_fw_registro_diario        — arts. 22, IV; 26 (registro diário; art. 26 restrito a laticínios em FW)
--   sim_fw_renovacao_anual        — art. 16, §2º (renovação anual do registro no SIM)
