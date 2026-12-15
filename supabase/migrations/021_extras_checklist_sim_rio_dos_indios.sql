-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração 021: extras de checklist do SIM de
-- Rio dos Índios/RS (Rodada 8 — onda de normas municipais)
-- Arquivo: supabase/migrations/021_extras_checklist_sim_rio_dos_indios.sql
-- Referência: docs/DECISOES-ONDA2.md (Rodada 8 — onda de normas municipais);
--   ~/workspace/por-tras-do-alimento-simulacao/normas-municipais/
--   (frente 1 — Decreto 028/2024 lido integralmente no CESPRO).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 019 (o norma_slug abaixo é o slug do
--   Decreto 028/2024 semeado pela 019) e da 020 (Rodada 9, genealogia —
--   só ordenação numérica, sem dependência).
--
-- (a) POR QUE O SEGMENTO NOMEIA O ESCOPO MUNICIPAL:
--   `public.checklist_setor.segmento` é SÓ um rótulo de exibição na lista
--   "Extras por ramo" (o único consumidor é RevisaoClassificacaoPage;
--   nada no app filtra por segmento) e `checklist_setor` NÃO tem coluna
--   de município. Por isso o segmento nomeia o escopo municipal —
--   'SIM — Rio dos Índios/RS' — para que a RT veja, na tela, de qual
--   SIM/município cada extra vem. O vínculo normativo de verdade é o
--   `norma_slug`, que aponta para a norma no `monitor`.
--
-- (b) ORIGEM DOS ITENS:
--   Os 7 itens vêm norma por norma do Decreto Municipal nº 028/2024 de
--   Rio dos Índios/RS (regulamento do SIM, Lei 1.132/2017), fonte oficial
--   CESPRO, texto lido integralmente pela frente 1 da Rodada 8
--   (arts. 1º–152; o art. 72 não existe na numeração). Cada item cita o
--   inventado: só o que o decreto exige.
--
-- (c) O QUE FICA PARA ONDA FUTURA (NÃO semeado aqui):
--   Os equivalentes de Frederico Westphalen/RS (Decreto 020/2023, mesma
--   matriz — arts. 17, 68–69, 110–115/138, 37 §3º, 4º XI/69, 22 IV/26,
--   16 §2º) ficam mapeados no §54/relatório da Rodada 8 para onda
--   futura. Não são semeados aqui porque a Rodada 8 semeia só os extras
--   de Rio dos Índios (município do cliente atual, Pescados Balbinotti).
--   O Decreto 065/2021 (RI) também não entra: texto original não
--   localizado no CESPRO; redação integralmente substituída pelo
--   Decreto 028/2024 (ver cabeçalho da 019).
--
-- REGRAS:
--   1. Idempotente, SEM DELETE, SEM UPDATE, SEM ALTER TABLE: todos os
--      INSERTs usam ON CONFLICT (segmento, checklist_key) DO NOTHING
--      (constraint checklist_setor_segmento_key_unique, migração 011).
--      Reaplicar não duplica nem altera nada.
--   2. Todos os 7 entram como 'a_conferir' (CONTRATO §3 regra 1 e §7):
--      extra por ramo só vira 'confirmado' quando a Marci confirmar na
--      tela (botão "Confirmar" na RevisaoClassificacaoPage, Rodada 8).
--   3. norma_slug é o slug do Decreto 028/2024 semeado pela 019
--      ('decreto-municipal-rio-dos-indios-028-2024').
--
-- VERIFICAÇÃO PRÉVIA (script /tmp/verificar_021.py — OK):
--   7 INSERTs; (segmento, checklist_key) únicos; norma_slug = slug da
--   019; nenhum DELETE/UPDATE/ALTER.
-- ============================================================================

insert into public.checklist_setor (segmento, checklist_key, norma_slug, status) values
  ('SIM — Rio dos Índios/RS', 'sim_ri_documentos_projeto',   'decreto-municipal-rio-dos-indios-028-2024', 'a_conferir'),
  ('SIM — Rio dos Índios/RS', 'sim_ri_programas_autocontrole', 'decreto-municipal-rio-dos-indios-028-2024', 'a_conferir'),
  ('SIM — Rio dos Índios/RS', 'sim_ri_cronograma_analises',  'decreto-municipal-rio-dos-indios-028-2024', 'a_conferir'),
  ('SIM — Rio dos Índios/RS', 'sim_ri_cloro_residual_diario', 'decreto-municipal-rio-dos-indios-028-2024', 'a_conferir'),
  ('SIM — Rio dos Índios/RS', 'sim_ri_rastreabilidade_recall', 'decreto-municipal-rio-dos-indios-028-2024', 'a_conferir'),
  ('SIM — Rio dos Índios/RS', 'sim_ri_registro_diario',      'decreto-municipal-rio-dos-indios-028-2024', 'a_conferir'),
  ('SIM — Rio dos Índios/RS', 'sim_ri_renovacao_anual',      'decreto-municipal-rio-dos-indios-028-2024', 'a_conferir')
on conflict (segmento, checklist_key) do nothing;

-- Artigos de origem (Decreto 028/2024, Rio dos Índios/RS — CESPRO):
--   sim_ri_documentos_projeto    — art. 17 (27 documentos para registro no SIM)
--   sim_ri_programas_autocontrole — arts. 68–69 (programas de autocontrole por categoria)
--   sim_ri_cronograma_analises   — arts. 110–115 (cronograma oficial de análises laboratoriais)
--   sim_ri_cloro_residual_diario — art. 37, §3º (leitura e registro diários do cloro residual)
--   sim_ri_rastreabilidade_recall — arts. 4º, XI; 69 (rastreabilidade e recall)
--   sim_ri_registro_diario       — arts. 22, IV; 26 (registro diário de entradas e saídas)
--   sim_ri_renovacao_anual       — art. 16, §2º (renovação anual do registro no SIM)
