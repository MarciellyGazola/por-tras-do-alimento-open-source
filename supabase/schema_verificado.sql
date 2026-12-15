-- =====================================================================
-- schema_verificado.sql — GERADO, não editar à mão (§100 onda 7).
-- Manifesto das migrações em supabase/migrations/: hash SHA-256 de
-- cada arquivo + inventário de objetos declarados. Gerado SEM
-- conectar em banco nenhum. Executar este arquivo não faz nada
-- (só comentários) — ele serve para conferir divergência:
--   npx tsx scripts/seguranca/gerar-schema-verificado.ts --check
-- Migrações: 53
-- Hash geral da sequência: 9c784bba156ea2322f989f2d6e914bd7c6e72e49a43d8b394a14c6c46dd3ddb6
-- =====================================================================

-- 002_onda2_exigencias_respostas.sql
--   sha256: df18bd0c5ebc7531aa8c8364683202da931564188eb3fbea4be12d2080bb0736 (8125 bytes)
--   objeto: indice:exigencias_estab_idx
--   objeto: indice:exigencias_prazo_idx
--   objeto: indice:respostas_exigencia_idx
--   objeto: policy:exigencias_insert_authenticated.exigencias
--   objeto: policy:exigencias_select_authenticated.exigencias
--   objeto: policy:exigencias_update_authenticated.exigencias
--   objeto: policy:respostas_insert_authenticated.respostas
--   objeto: policy:respostas_select_authenticated.respostas
--   objeto: policy:respostas_update_authenticated.respostas
--   objeto: policy:storage_exigencias_delete_authenticated.storage
--   objeto: policy:storage_exigencias_insert_authenticated.storage
--   objeto: policy:storage_exigencias_select_authenticated.storage
--   objeto: policy:storage_exigencias_update_authenticated.storage
--   objeto: rls:exigencias
--   objeto: rls:respostas
--   objeto: tabela:exigencias
--   objeto: tabela:respostas
--   objeto: trigger:trg_exigencias_atualizado_em
--   objeto: trigger:trg_respostas_atualizado_em

-- 003_onda1_modelos_precos.sql
--   sha256: e73f92e16eab45979dfcfe1f17991ab4a56fa8358d8949fbdd347e29cfc489c8 (7002 bytes)
--   objeto: indice:modelos_categoria_idx
--   objeto: indice:precos_premissas_unico
--   objeto: indice:precos_tipo_idx
--   objeto: policy:modelos_insert_authenticated.modelos
--   objeto: policy:modelos_select_authenticated.modelos
--   objeto: policy:modelos_update_authenticated.modelos
--   objeto: policy:precos_insert_authenticated.precos
--   objeto: policy:precos_select_authenticated.precos
--   objeto: policy:precos_update_authenticated.precos
--   objeto: rls:modelos
--   objeto: rls:precos
--   objeto: tabela:modelos
--   objeto: tabela:precos
--   objeto: trigger:trg_modelos_atualizado_em
--   objeto: trigger:trg_precos_atualizado_em

-- 004_onda1_monitor.sql
--   sha256: 5574f9ac218760b46eb00e2576233d1b0a379bb152da328e52a12b0c4b9ea7d8 (3017 bytes)
--   objeto: policy:monitor_insert_authenticated.monitor
--   objeto: policy:monitor_select_authenticated.monitor
--   objeto: policy:monitor_update_authenticated.monitor
--   objeto: rls:monitor
--   objeto: tabela:monitor
--   objeto: trigger:trg_monitor_atualizado_em

-- 005_onda2a_financeiro_agenda_tempo.sql
--   sha256: 42a82f6b77e15c035bec96c68c934958edd8f2062bb4297d98593f947b40e457 (11123 bytes)
--   objeto: indice:agenda_dia_idx
--   objeto: indice:agenda_rotina_idx
--   objeto: indice:financeiro_estab_vencimento_idx
--   objeto: indice:tempo_estab_data_idx
--   objeto: policy:agenda_insert_authenticated.agenda
--   objeto: policy:agenda_select_authenticated.agenda
--   objeto: policy:agenda_update_authenticated.agenda
--   objeto: policy:contadores_insert_authenticated.contadores
--   objeto: policy:contadores_select_authenticated.contadores
--   objeto: policy:contadores_update_authenticated.contadores
--   objeto: policy:financeiro_insert_authenticated.financeiro
--   objeto: policy:financeiro_select_authenticated.financeiro
--   objeto: policy:financeiro_update_authenticated.financeiro
--   objeto: policy:rotina_insert_authenticated.rotina
--   objeto: policy:rotina_select_authenticated.rotina
--   objeto: policy:rotina_update_authenticated.rotina
--   objeto: policy:tempo_insert_authenticated.tempo
--   objeto: policy:tempo_select_authenticated.tempo
--   objeto: policy:tempo_update_authenticated.tempo
--   objeto: rls:agenda
--   objeto: rls:contadores
--   objeto: rls:financeiro
--   objeto: rls:rotina
--   objeto: rls:tempo
--   objeto: tabela:agenda
--   objeto: tabela:contadores
--   objeto: tabela:financeiro
--   objeto: tabela:rotina
--   objeto: tabela:tempo
--   objeto: trigger:trg_agenda_atualizado_em
--   objeto: trigger:trg_contadores_atualizado_em
--   objeto: trigger:trg_financeiro_atualizado_em
--   objeto: trigger:trg_rotina_atualizado_em
--   objeto: trigger:trg_tempo_atualizado_em

-- 006_onda2b_documentos_casos_art.sql
--   sha256: 095e86d9390a9d9037818585413ce6c45f7a0695405c06b49a455a7681cc515a (11906 bytes)
--   objeto: indice:arts_estab_idx
--   objeto: indice:docs_estab_idx
--   objeto: indice:docs_modelo_idx
--   objeto: indice:pacs_estab_idx
--   objeto: indice:versoes_doc_idx
--   objeto: policy:arts_insert_authenticated.arts
--   objeto: policy:arts_select_authenticated.arts
--   objeto: policy:arts_update_authenticated.arts
--   objeto: policy:casos_insert_authenticated.casos
--   objeto: policy:casos_select_authenticated.casos
--   objeto: policy:casos_update_authenticated.casos
--   objeto: policy:docs_insert_authenticated.docs
--   objeto: policy:docs_select_authenticated.docs
--   objeto: policy:docs_update_authenticated.docs
--   objeto: policy:pacs_insert_authenticated.pacs
--   objeto: policy:pacs_select_authenticated.pacs
--   objeto: policy:pacs_update_authenticated.pacs
--   objeto: policy:versoes_insert_authenticated.versoes
--   objeto: policy:versoes_select_authenticated.versoes
--   objeto: policy:versoes_update_authenticated.versoes
--   objeto: rls:arts
--   objeto: rls:casos
--   objeto: rls:docs
--   objeto: rls:pacs
--   objeto: rls:versoes
--   objeto: tabela:arts
--   objeto: tabela:casos
--   objeto: tabela:docs
--   objeto: tabela:pacs
--   objeto: tabela:versoes
--   objeto: trigger:trg_arts_atualizado_em
--   objeto: trigger:trg_casos_atualizado_em
--   objeto: trigger:trg_docs_atualizado_em
--   objeto: trigger:trg_pacs_atualizado_em
--   objeto: trigger:trg_versoes_atualizado_em

-- 007_onda2c_legislacao_precificacao_portfolio.sql
--   sha256: 83fb2f738b641fb061162a80de6351dff47a9f72ec83827667a4ac486d61297b (7294 bytes)
--   objeto: indice:portfolio_visivel_ordem_idx
--   objeto: indice:verificacoes_norma_verificado_em_idx
--   objeto: policy:portfolio_insert_authenticated.portfolio
--   objeto: policy:portfolio_select_authenticated.portfolio
--   objeto: policy:portfolio_update_authenticated.portfolio
--   objeto: policy:verificacoes_insert_authenticated.verificacoes
--   objeto: policy:verificacoes_select_authenticated.verificacoes
--   objeto: policy:verificacoes_update_authenticated.verificacoes
--   objeto: rls:portfolio
--   objeto: rls:verificacoes
--   objeto: tabela:portfolio
--   objeto: tabela:verificacoes
--   objeto: trigger:trg_portfolio_atualizado_em
--   objeto: trigger:trg_verificacoes_atualizado_em

-- 008_onda2b_ajuste_campos_art_pac.sql
--   sha256: 417e326a1f95a379520dffaff7ce5bf372e74b2d68d145c74148f9c0acf504e3 (7613 bytes)
--   objeto: coluna:arts.tomador_nome
--   objeto: coluna:pacs.data_elaboracao
--   objeto: indice:arts_anexo_idx
--   objeto: indice:arts_renovacao_de_idx
--   objeto: indice:arts_tomador_nome_idx
--   objeto: indice:pacs_anexo_idx

-- 009_onda3a_ficha_tecnica.sql
--   sha256: 269246079a920ca2fa9b667237c05eb7ac53c6c6cc4eaece5a67caf4151c877e (11448 bytes)
--   objeto: indice:insumos_estab_id_idx
--   objeto: indice:produto_insumos_insumo_id_idx
--   objeto: indice:produto_insumos_produto_id_idx
--   objeto: indice:produtos_estab_id_idx
--   objeto: policy:insumos_insert_authenticated.insumos
--   objeto: policy:insumos_select_authenticated.insumos
--   objeto: policy:insumos_update_authenticated.insumos
--   objeto: policy:produto_insumos_insert_authenticated.produto_insumos
--   objeto: policy:produto_insumos_select_authenticated.produto_insumos
--   objeto: policy:produto_insumos_update_authenticated.produto_insumos
--   objeto: policy:produtos_insert_authenticated.produtos
--   objeto: policy:produtos_select_authenticated.produtos
--   objeto: policy:produtos_update_authenticated.produtos
--   objeto: rls:insumos
--   objeto: rls:produto_insumos
--   objeto: rls:produtos
--   objeto: tabela:insumos
--   objeto: tabela:produto_insumos
--   objeto: tabela:produtos
--   objeto: trigger:trg_insumos_atualizado_em
--   objeto: trigger:trg_produto_insumos_atualizado_em
--   objeto: trigger:trg_produtos_atualizado_em

-- 010_onda3b_custo_preco_produto.sql
--   sha256: 3170ed9ed69c7132b4eeac4f7c6a5e93b48523ba33bd2918ba356cba4ae795a5 (6473 bytes)
--   objeto: coluna:precos.arredondamento
--   objeto: coluna:produtos.custo_embalagem
--   objeto: indice:precos_premissas_produto_unico

-- 011_classificacao_checklist.sql
--   sha256: b5805ddeecc3de29ae2ad9b224cc2ed1dd44b7b8bf3b3bd4711cbc454ae1e642 (10271 bytes)
--   objeto: coluna:checklist.origem_tem
--   objeto: indice:checklist_setor_segmento_idx
--   objeto: indice:revisao_classificacao_estab_id_status_idx
--   objeto: policy:checklist_setor_insert_authenticated.checklist_setor
--   objeto: policy:checklist_setor_select_authenticated.checklist_setor
--   objeto: policy:checklist_setor_update_authenticated.checklist_setor
--   objeto: policy:revisao_classificacao_insert_authenticated.revisao_classificacao
--   objeto: policy:revisao_classificacao_select_authenticated.revisao_classificacao
--   objeto: policy:revisao_classificacao_update_authenticated.revisao_classificacao
--   objeto: rls:checklist_setor
--   objeto: rls:revisao_classificacao
--   objeto: tabela:checklist_setor
--   objeto: tabela:revisao_classificacao
--   objeto: trigger:trg_checklist_setor_atualizado_em
--   objeto: trigger:trg_revisao_classificacao_atualizado_em

-- 012_verificacao_diaria_fontes.sql
--   sha256: c19b1958a4072798826e0341f218f58bf4d0bc73e6b619baad794da53f10799e (3092 bytes)
--   objeto: coluna:monitor.status_fonte
--   objeto: coluna:monitor.ultima_tentativa

-- 013_onda3c_rotulagem.sql
--   sha256: 09b11c1a094c4060877bc8a681d9b4e33e527913a7d83711c50a34b6896009d1 (14437 bytes)
--   objeto: coluna:insumos.nut_energia_kcal
--   objeto: coluna:produtos.registro_sim
--   objeto: indice:produto_rotulos_produto_id_idx
--   objeto: policy:produto_rotulos_insert_authenticated.produto_rotulos
--   objeto: policy:produto_rotulos_select_authenticated.produto_rotulos
--   objeto: policy:produto_rotulos_update_authenticated.produto_rotulos
--   objeto: rls:produto_rotulos
--   objeto: tabela:produto_rotulos
--   objeto: trigger:trg_produto_rotulos_atualizado_em

-- 014_onda3d_treinamentos.sql
--   sha256: b13500a8afef9c603bad2ea48b78fcaceb8bf7a2fe06f9bc0a7060c029983048 (6728 bytes)
--   objeto: indice:treinamento_progresso_estab_idx
--   objeto: indice:treinamento_progresso_treinamento_licao_idx
--   objeto: indice:treinamentos_ordem_idx
--   objeto: policy:treinamento_progresso_insert_authenticated.treinamento_progresso
--   objeto: policy:treinamento_progresso_select_authenticated.treinamento_progresso
--   objeto: policy:treinamento_progresso_update_authenticated.treinamento_progresso
--   objeto: policy:treinamentos_insert_authenticated.treinamentos
--   objeto: policy:treinamentos_select_authenticated.treinamentos
--   objeto: policy:treinamentos_update_authenticated.treinamentos
--   objeto: rls:treinamento_progresso
--   objeto: rls:treinamentos
--   objeto: tabela:treinamento_progresso
--   objeto: tabela:treinamentos
--   objeto: trigger:trg_treinamentos_atualizado_em

-- 015_checklist_a_conferir.sql
--   sha256: f39670c5a2145523384ab8e4a1f473ac93a404e6f49309667c60ede834ce734b (3974 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 016_carga_normativa_rodada6.sql
--   sha256: 11ae82a06a7f2638992fc480b3d55e1084c1ecb2535bd1312051af7323743835 (12190 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 017_onda-correcoes-normas-cms.sql
--   sha256: a5b969c870fb7ab09c1d889be5f51d6e0e067cf5ce4ef75c7da74a89786372a6 (2046 bytes)
--   objeto: coluna:produtos.linguica_tipo_especial

-- 018_verificacao_legislacao_rodada7.sql
--   sha256: b0f6f3073708ce6fc59230b55546331291ce777aaade82b5dadaf6e3ce0d89d4 (19581 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 019_normas_municipais_sim.sql
--   sha256: 1c15ec330474d6b8c4973262d5f75c74d35ddfb411c5af89994af1a061199c47 (7710 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 020_genealogia_normativa.sql
--   sha256: dc06e358f79ec38ed9a1a9df2b0e212264f9765a04b8a897340754861ba630d8 (28096 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 021_extras_checklist_sim_rio_dos_indios.sql
--   sha256: 16bd5e52461dd30f0cb7b7bbe7ed06aad76ea73ea59beea80dc9977fc186fbdd (5018 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 022_extras_checklist_sim_fw.sql
--   sha256: 12afba27563fe4d2c21d4864c370daea03ca71a05794176cdb0938bb7d96a11e (7631 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 023_checklist_extras_appcc_ppho.sql
--   sha256: 1d9830e2e2f80626913d898ed10d610843d828248ee4e5a4970dad949809bc84 (3907 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 024_pacs_campos.sql
--   sha256: 003584f6583207819deb639e3ed88aff52c8e21df3f972ca3d683839a663cbb9 (4745 bytes)
--   objeto: coluna:pacs.corpo
--   objeto: coluna:pacs.data_elaboracao
--   objeto: indice:pacs_anexo_idx

-- 025_carga_base_conhecimento.sql
--   sha256: abf96dba2c13150814b7e07e96c67c5327fa2649b381e1ed7be5aa6775c39f76 (415701 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 026_normas_base_ampliada.sql
--   sha256: 279feb3b2fa22624447867dd7b57fa3fb8efc346fd1412e800187d16d7d6a5c9 (47504 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 027_rnc_inteligente.sql
--   sha256: d47fe1b062b6d20fa84e194932acfa618cd5f8b0f9e19b06715b74a024bbd622 (7714 bytes)
--   objeto: coluna:casos.causa_raiz
--   objeto: coluna:casos.criticidade
--   objeto: coluna:casos.norma_slug
--   objeto: coluna:casos.pac_numero
--   objeto: coluna:casos.pac_titulo
--   objeto: coluna:casos.porques
--   objeto: coluna:casos.prazo_verificacao
--   objeto: coluna:casos.produto
--   objeto: coluna:casos.tipo_desvio
--   objeto: indice:casos_tipo_desvio_idx
--   objeto: indice:perigos_categoria_idx
--   objeto: indice:verificacoes_eficacia_caso_idx
--   objeto: policy:perigos_insert_authenticated.perigos
--   objeto: policy:perigos_select_authenticated.perigos
--   objeto: policy:perigos_update_authenticated.perigos
--   objeto: policy:verificacoes_eficacia_insert_authenticated.verificacoes_eficacia
--   objeto: policy:verificacoes_eficacia_select_authenticated.verificacoes_eficacia
--   objeto: policy:verificacoes_eficacia_update_authenticated.verificacoes_eficacia
--   objeto: rls:perigos
--   objeto: rls:verificacoes_eficacia
--   objeto: tabela:perigos
--   objeto: tabela:verificacoes_eficacia
--   objeto: trigger:trg_perigos_atualizado_em
--   objeto: trigger:trg_verificacoes_eficacia_atualizado_em

-- 028_catalogo_produtos_padrao.sql
--   sha256: d1f0600155bd778aa432be5f2bf1377e106852ac37d640121e67a0899bfbf321 (84674 bytes)
--   objeto: coluna:produtos.produto_padrao_id
--   objeto: indice:produtos_padrao_categoria_idx
--   objeto: indice:produtos_padrao_nivel_idx
--   objeto: indice:produtos_padrao_norma_slug_idx
--   objeto: indice:produtos_produto_padrao_id_idx
--   objeto: policy:produtos_padrao_select_authenticated.produtos_padrao
--   objeto: rls:produtos_padrao
--   objeto: tabela:produtos_padrao
--   objeto: trigger:trg_produtos_padrao_atualizado_em

-- 029_assistente_anexe.sql
--   sha256: 31d99b47f2def07fd95cc61c1523a6644bb0626bb4ac7dd81ee005ecf09cddd2 (7120 bytes)
--   objeto: indice:assistente_acoes_criado_em_idx
--   objeto: indice:assistente_acoes_estab_id_idx
--   objeto: indice:assistente_acoes_recebido_id_idx
--   objeto: indice:assistente_recebidos_criado_em_idx
--   objeto: indice:assistente_recebidos_estab_id_idx
--   objeto: indice:assistente_recebidos_status_idx
--   objeto: policy:assistente_acoes_insert_authenticated.assistente_acoes
--   objeto: policy:assistente_acoes_select_authenticated.assistente_acoes
--   objeto: policy:assistente_recebidos_delete_authenticated.assistente_recebidos
--   objeto: policy:assistente_recebidos_insert_authenticated.assistente_recebidos
--   objeto: policy:assistente_recebidos_select_authenticated.assistente_recebidos
--   objeto: policy:assistente_recebidos_update_authenticated.assistente_recebidos
--   objeto: rls:assistente_acoes
--   objeto: rls:assistente_recebidos
--   objeto: tabela:assistente_acoes
--   objeto: tabela:assistente_recebidos
--   objeto: trigger:trg_assistente_recebidos_atualizado_em

-- 030_perigos_biblioteca.sql
--   sha256: 35a8f1bc4df383d12b26482eadb3fae65358073f70ed028ad8487b80e07ec67a (207576 bytes)
--   objeto: coluna:perigos.areas
--   objeto: indice:perigos_areas_idx

-- 031_perigos_qualidade_fraude.sql
--   sha256: 7e2475a4cb15d32d9010c50c8deae3a5d222113e0d4038fccd3523a64c242a24 (389836 bytes)
--   objeto: coluna:perigos.qualidade_fraude
--   objeto: indice:perigos_qualidade_fraude_idx

-- 032_anotacoes_aula_perigos_monitor.sql
--   sha256: 4fdeb6a45b6d8aabacf445623e3430bab5bc55b4b2428d198bace7792e539ec4 (393603 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 033_anotacoes_fotos_verificacao.sql
--   sha256: aa6de41a77323725245599ebab98c0c0acd0d99f3561439fd58b1ad2d21c95df (396770 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 034_modelos_rt.sql
--   sha256: 95471b2dd2fad1ad3d7494dd6dc974c8d407077640008ae4d2f87f3b0ab468f3 (61272 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 035_fluxograma_adaptavel.sql
--   sha256: 7af41b0f5aff2d7799da84cfc8602eb15dd947e0aee4c64c30ac14852f637196 (67197 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 036_operacao_cliente.sql
--   sha256: 4ff5c5f7236b9cd36d525796fdbd3292b408ee617afe6f5ab7d2e8b2c41d2617 (8581 bytes)
--   objeto: indice:operacao_registros_estab_tipo_idx
--   objeto: indice:operacao_registros_vencimento_idx
--   objeto: policy:operacao_registros_insert_authenticated.operacao_registros
--   objeto: policy:operacao_registros_select_authenticated.operacao_registros
--   objeto: policy:operacao_registros_update_authenticated.operacao_registros
--   objeto: rls:operacao_registros
--   objeto: tabela:operacao_registros

-- 037_registros_diarios.sql
--   sha256: d13136a44b63872b95677e98934920678b41aea6e8788060fdd3d0bcae3bfde1 (2635 bytes)
--   objeto: indice:operacao_registros_equipamento_idx
--   objeto: indice:operacao_registros_tipo_data_idx

-- 038_auditorias.sql
--   sha256: e4a790ec89cb8761df2ae0b11a6510a6faf114229ffa4fe3f25dfd0fde8e7c20 (3149 bytes)
--   objeto: indice:auditorias_data_campo_idx
--   objeto: indice:auditorias_estab_idx
--   objeto: indice:auditorias_status_idx
--   objeto: policy:auditorias_insert_authenticated.auditorias
--   objeto: policy:auditorias_select_authenticated.auditorias
--   objeto: policy:auditorias_update_authenticated.auditorias
--   objeto: rls:auditorias
--   objeto: tabela:auditorias

-- 039_dossie_cliente.sql
--   sha256: 554c7e42e7d7e76bdcea0e9b857ef8d8b3d52162097aa683796c4fb56080891f (2862 bytes)
--   objeto: coluna:estab.alvara_numero
--   objeto: indice:estab_alvara_validade_idx

-- 040_onda78_correcoes.sql
--   sha256: 233f5f71aec2d056a3c0fd1ce4f185381f3350b5af1ea2a190ff16367c96d52e (82863 bytes)
--   objeto: coluna:auditorias.versao_norma
--   objeto: coluna:financeiro.contrato_id
--   objeto: indice:financeiro_contrato_competencia_uidx

-- 041_revisao_claude_78.sql
--   sha256: b6522b6bf33b41f91731d45c53109ecae80f94b84ea6bb62ecfbd89f5f0be6e4 (2405 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 042_vigilancia_legislativa.sql
--   sha256: cf5c55d68fbfc4aaffa1d73b95696510badf436f717b9370055186623b5f60ed (1751 bytes)
--   objeto: coluna:monitor.vigencia_inicio

-- 043_automacao_vigilancia.sql
--   sha256: 323529b77ef1e52d855f5acf483f86aae4730d27b7af479a38eb3083c34cc090 (11527 bytes)
--   objeto: funcao:cercar_update_automacao_monitor
--   objeto: funcao:eh_usuario_automacao
--   objeto: policy:automacao_monitor_sem_delete.monitor
--   objeto: policy:automacao_monitor_sem_insert.monitor
--   objeto: policy:automacao_negada.public
--   objeto: policy:automacao_negada.storage
--   objeto: policy:automacao_verificacoes_insert_do_job.verificacoes
--   objeto: policy:automacao_verificacoes_sem_delete.verificacoes
--   objeto: policy:automacao_verificacoes_sem_select.verificacoes
--   objeto: policy:automacao_verificacoes_sem_update.verificacoes
--   objeto: trigger:trg_monitor_cerca_automacao

-- 044_pos_completa.sql
--   sha256: 48601d464b2e6c0834de7ffe6aa8688eba6368e64a6da1d39e51e4cd2a25f865 (18663 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 045_seguranca_rls_dono.sql
--   sha256: f17ec4bac9e193476f42ee63ccec18f980436761fde2548f4da20707dad8c61f (16257 bytes)
--   objeto: funcao:eh_usuario_automacao
--   objeto: indice:if
--   objeto: policy:dona_anexos_delete.storage
--   objeto: policy:dona_anexos_insert.storage
--   objeto: policy:dona_anexos_select.storage
--   objeto: policy:dona_anexos_update.storage
--   objeto: policy:dona_exigencias_delete.storage
--   objeto: policy:dona_exigencias_insert.storage
--   objeto: policy:dona_exigencias_select.storage
--   objeto: policy:dona_exigencias_update.storage

-- 046_pos_reextracao.sql
--   sha256: 040faa11b895230e97e62ebea5d5c48111f59cf852fc43b1c45afdbb8efc7931 (4731 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 047_fila_pos.sql
--   sha256: 8c81e9a0ffb38e3277a9947cd07b4fed901df9b4c8e91140910e9e4554f403a5 (1702 bytes)
--   objeto: indice:operacao_registros_fila87_idx

-- 048_appcc_amostragem.sql
--   sha256: d871313b44c6438f442cc87aa2d2cb87adc04025133b98d5bf67c1e26ac38bcc (1768 bytes)
--   objeto: indice:operacao_registros_appcc89_idx

-- 049_perigos_fichas_90.sql
--   sha256: 121f01f95b2f352ff722a2189b79c8ffe6a49567bbe38bec6af888afebedfe2d (19230 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 050_catalogo_nivel3_rtiq.sql
--   sha256: 90aaf6e82742640da4ada463b0f3a7d83847f8b8f5106290c3e77f62fa69f56b (3373 bytes)
--   objeto: coluna:produtos_padrao.rtiq_status

-- 051_registros_emissao.sql
--   sha256: 35f035f32e8b34156f7ea38957aaebb7fbe5829dc70edb74995c7e322096af27 (6305 bytes)
--   objeto: funcao:eh_usuario_automacao
--   objeto: indice:registros_emissao_doc_idx
--   objeto: indice:registros_emissao_emitido_idx
--   objeto: indice:registros_emissao_estab_idx
--   objeto: policy:automacao_negada.registros_emissao
--   objeto: rls:registros_emissao
--   objeto: tabela:registros_emissao

-- 052_monitor_carteira_ativa_103.sql
--   sha256: bf1f9035deceac2ddd98e038c49600d35eb4954b339c4d6e1802ba80fb7bcedb (3981 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 053_curadoria_rtiq_pescado_onda1.sql
--   sha256: 70769b53bdb59710c558e91d180f9983cc3a40f59bba3804e5f10f887daf788b (15901 bytes)
--   objetos: (nenhum DDL detectado — carga de dados/ajuste)

-- 054_cp1362_auditoria_104.sql
--   sha256: 97e4dbffde3202d78f5d67d18c531daf9de9835c6ffe90c53bf5459565e6b7c4 (4787 bytes)
--   objeto: coluna:auditorias.auditora_nome
