-- ============================================================================
-- 055 — §104/C: nota de validade + jurisdição explícita nos modelos RT
-- ----------------------------------------------------------------------------
-- PREPARADA, NÃO APLICAR sem checkpoint (snapshot → teste → verificar
-- → produção). Não aplicada nesta onda.
--
-- Auditoria §104 conferida no repo: 32 modelos-mãe; nota de validade
-- 16/32, JURISDIÇÃO explícita só nos 10 fluxogramas. Esta migração
-- atualiza os 22 restantes (16 ganham nota + jurisdição; 6 ganham só
-- jurisdição). Nenhuma norma/vigência nova é afirmada: só validade já
-- registrada no monitor/fontes (SES-RS 799/2023 — normas-103.md
-- 12/12/2026, migração 052 preparada e não aplicada; SDA/MAPA
-- 1.358/2025 — normas-84.md 11/12/2026; RDC 655/2022 — normas-103.md).
-- Quarentena rotulada só em defesa-auto-infracao (prazo/recurso) e
-- comunicacao-crise-alimento (rito de recolhimento).
--
-- GUARDA: só atualiza corpo cujo md5 é o corpo conhecido pré-§104/C
-- (com ou sem o prefixo NOTA §104 da 054, que é preservado). Corpo
-- editado pela RT no banco NÃO é sobrescrito: fica intacto e aparece
-- na verificação abaixo como pendente de mescla manual. Idempotente:
-- reaplicar não muda corpo já atualizado (md5 novo não está na lista).
-- Sem DELETE, sem schema novo. Ordem: independente de 052/053/054;
-- se a 054 aplicar antes, o prefixo dela é preservado; se aplicar
-- depois, ela prepende a nota da CP normalmente.
-- ============================================================================

begin;

update public.modelos as m
set corpo = case
  when m.corpo like 'NOTA §104: CP 1.362/2025 é consulta pública — proposta, não norma vigente; não fundamenta obrigação, NC nem cobrança. Cobrar pelas normas vigentes citadas.%'
        then 'NOTA §104: CP 1.362/2025 é consulta pública — proposta, não norma vigente; não fundamenta obrigação, NC nem cobrança. Cobrar pelas normas vigentes citadas.' || E'\n\n' || v.corpo_novo
  else v.corpo_novo
end
from (values
  ('relatorio-visita-rt-aprimorado', 'RELATÓRIO DE VISITA TÉCNICA - RT
1. IDENTIFICAÇÃO E DADOS DA VISITA
Estabelecimento | {{nome}} | CNPJ | {{cnpj}}
Endereço / Cidade | {{endereco}} · {{cidade}} | Registro (SIM/SIF/outro) | 
Responsável pelo estabelecimento | {{responsavel}} | Contato | {{contato}}
Data da visita | {{data}} | Horário (início / fim) |
Responsável pela visita | {{responsavel_tecnico}} | CRMV / CRN / registro | {{crmv}}
Tipo de visita:  (   ) Rotina     (   ) Retorno     (   ) Auditoria     (   ) Treinamento     (   ) Outra
Setor(es):  (   ) Açougue     (   ) Padaria     (   ) Mercado     (   ) Fiambreria     (   ) Hortifrúti     (   ) Depósito     (   ) Outro

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência.
2. CHECKLIST DE VERIFICAÇÃO (BPF)
C: Conforme; NC: Não conforme; NA: Não se aplica. Marque com X. Item verificado e sem registro fotográfico é considerado conforme.
Item verificado | C | NC | NA | Observação / nº foto
A. Pessoal e higiene |  |  |  |
Uniforme completo, limpo e em bom estado; cabelos presos e protegidos |  |  |  |
Sem adornos (relógio, anéis, pulseiras, brincos); unhas curtas e sem esmalte |  |  |  |
EPIs adequados e em uso (luvas, avental, bota, malha de aço quando aplicável) |  |  |  |
Lavagem de mãos correta e frequente; manipuladores sem sinais de doença |  |  |  |
Objetos pessoais fora da área de manipulação |  |  |  |
B. Instalações e lavatórios |  |  |  |
Piso, paredes, teto e portas íntegros, laváveis e limpos |  |  |  |
Lavatório exclusivo para mãos (sabonete líquido, papel toalha, coletor sem contato manual) |  |  |  |
Lavatório livre de panos, esponjas, baldes e utensílios |  |  |  |
Ralos sifonados, iluminação protegida, ventilação adequada |  |  |  |
Área livre de objetos em desuso ou estranhos ao ambiente |  |  |  |
C. Armazenamento e contaminação cruzada |  |  |  |
Carnes separadas por espécie e sem contato entre cruas, cozidas e prontas |  |  |  |
Peças penduradas sem tocar nem pingar sobre outros produtos |  |  |  |
Alimentos sobre estrados/prateleiras, afastados de parede e piso |  |  |  |
Controle PEPS e produtos dentro da validade |  |  |  |
Embalagens íntegras, sem excesso de líquido ou sujidade |  |  |  |
D. Rotulagem e rastreabilidade |  |  |  |
Rótulo completo (nome, ingredientes, fabricação, validade, conservação, registro SIM/SIF, lote) |  |  |  |
Etiqueta de balança coerente com o rótulo (datas, peso, preço) |  |  |  |
Produtos fracionados/manipulados identificados e com validade |  |  |  |
Insumos identificados e rastreáveis (fornecedor, lote, nota fiscal) |  |  |  |
E. Higienização, saneantes e utensílios de limpeza |  |  |  |
Saneantes regularizados, identificados e em embalagem original |  |  |  |
Saneantes e utensílios de limpeza em local reservado (DML), fora da área de manipulação |  |  |  |
Utensílios de limpeza (panos, baldes, rodos) distintos dos usados em alimentos, limpos e secos |  |  |  |
Equipamentos (moedor, serra, fatiador) higienizados após o uso e a cada turno |  |  |  |
Esterilizador/utensílios usados apenas para a finalidade correta |  |  |  |
F. Equipamentos e manutenção |  |  |  |
Equipamentos sem ferrugem, descascamento ou peças soltas |  |  |  |
Tomadas, fiação e quadros limpos, íntegros e protegidos |  |  |  |
Balcões, câmaras e freezers em bom estado e limpos |  |  |  |
Calibração/aferição de termômetros e balanças |  |  |  |
G. Resíduos, pragas e água |  |  |  |
Lixeiras identificadas, íntegras, com tampa de acionamento sem contato manual |  |  |  |
Resíduos retirados com frequência e armazenados fora da área de manipulação |  |  |  |
Ausência de vetores/pragas e de sinais de infestação; telas e vedações íntegras |  |  |  |
Água potável: reservatório higienizado e laudo/registro vigente |  |  |  |
H. Documentação |  |  |  |
Manual de BPF / POPs disponíveis e atualizados |  |  |  |
Registros de temperatura, validade, higienização e controle de pragas |  |  |  |
Treinamentos dos manipuladores registrados |  |  |  |
Licenças e alvarás vigentes (sanitário, SIM/SIF) |  |  |  |
3. REGISTRO DE TEMPERATURAS
Preencha os limites conforme o produto e a norma aplicável (ver anexo).
Equipamento / local | Temp. medida (°C) | Limite de referência (°C) | C / NC | Termômetro / obs.
Balcão refrigerado de carnes |  |  |  |
Balcão refrigerado de frios/embutidos |  |  |  |
Câmara fria / maturação |  |  |  |
Freezer / congelados |  |  |  |
Sala de manipulação / açougue |  |  |  |
Carne moída (no momento da moagem) |  |  |  |
Outro: |  |  |  |
4. NÃO CONFORMIDADES, AÇÕES CORRETIVAS E BASE LEGAL
Nº | Não conformidade (descrição, setor, foto nº) | Ação corretiva orientada (o que e como fazer) | Base legal (norma e item) | Responsável / prazo
1 |  |  |  |
2 |  |  |  |
3 |  |  |  |
4 |  |  |  |
5 |  |  |  |
6 |  |  |  |
7 |  |  |  |
8 |  |  |  |
5. PONTOS POSITIVOS

6. ORIENTAÇÕES REALIZADAS / TREINAMENTO
Tema:
Nº de participantes:    Duração:
7. OBSERVAÇÕES GERAIS

8. PRAZO DE RETORNO
Data prevista do retorno:    Itens a reverificar:

 |  |
Responsável pela visita técnica |  | Responsável pelo estabelecimento
Nome: |  | Nome:
REGISTRO FOTOGRÁFICO -   Data:
 |  |
NC ____ . Descrição: |  | NC ____ . Descrição:
 |  |
NC ____ . Descrição: |  | NC ____ . Descrição:
REGISTRO FOTOGRÁFICO -   Data:
 |  |
NC ____ . Descrição: |  | NC ____ . Descrição:
 |  |
NC ____ . Descrição: |  | NC ____ . Descrição:
ANEXO - REFERÊNCIAS LEGAIS
Resumo para consulta. Confirmar sempre o texto e a versão vigente da norma antes de citar no relatório.
Norma | Itens úteis para este relatório
RDC ANVISA nº 216/2004 (serviços de alimentação) | 4.1.3 instalações íntegras; 4.1.7 objetos em desuso/estranhos; 4.1.14 lavatório exclusivo, sabonete, papel toalha, coletor sem contato manual; 4.2.5 saneantes regularizados, identificados e guardados em local reservado; 4.2.6 utensílios de higienização distintos e guardados em local reservado; 4.5 resíduos; 4.6.6 adornos; 4.8.3 contaminação cruzada.
Portaria SES/RS nº 763/2021, alterada pela Portaria SES/RS nº 656/2022 (açougues e fiambrerias do RS) | Art. 10 lavatório exclusivo; art. 11 estrutura e contaminação cruzada; art. 13 temperatura das salas (16 °C; 10 °C para carne moída); art. 18 moagem (carne moída até 4 °C); art. 21 carnes separadas por espécie no balcão expositor; art. 22 higienização dos equipamentos de moagem (início, fim e a cada turno). Conferir a versão vigente no texto consolidado.
Portaria SES/RS nº 799/2023 (serviços de alimentação do RS) | Exclui açougues; usar por analogia. Anexo II, itens 4.8, 4.10 e 4.11 (saneantes e utensílios de higienização em local reservado, sem contato com alimentos); Anexo I, itens 4.2 a 4.4 (panos e esponjas); itens 8.5 e 8.6 (adornos e objetos pessoais).
Portaria MAPA nº 368/1997 (estabelecimentos sob inspeção) | 7.2.1 evitar contaminação por contato direto ou indireto; 5.2.1 produtos de limpeza identificados e guardados; 5.2.2 limpeza e desinfecção; 4.1.4.1 materiais resistentes à corrosão; 5.1 conservação; 5.9 sem objetos pessoais; 6.6 sem adornos.

NOTA DE VALIDADE (§68, conferido em 11/12/2026): RDC ANVISA 216/2004, Portaria SES/RS 763/2021 (alterada pela 656/2022), Portaria SES/RS 799/2023 e Portaria MAPA 368/1997 constam como vigentes nas fontes oficiais consultadas; conferir sempre o texto consolidado antes de citar artigo em relatório de cliente.', array['090122378928c3ba4ccbf7c9176ddedf']::text[]),
  ('relatorio-visita-rt-padrao', '{{empresa_consultoria}}
RELATÓRIO DE VISITA TÉCNICA - RT
1. IDENTIFICAÇÃO DO ESTABELECIMENTO: {{nome}} · CNPJ {{cnpj}} · {{cidade}}
2. DATA DA VISITA: {{data}}    Horário: 

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência.
3. CHECKLIST DE VERIFICAÇÃO (BPF)
(     ) Higiene dos manipuladores
(     ) Uso de EPIs
(     ) Controle de temperatura
(     ) Armazenamento adequado
(     ) Controle de pragas
(     ) Limpeza e sanitização
(     ) Documentação atualizada
(     ) Barreira sanitária
(     ) Insumos (identificação/prazo validade)
(     ) Rotulagem
(     ) Boas práticas durante a produção
(     ) Manutenção instalação e equipamentos
C: Conforme; NC: Não conforme; NO: Não observado
4. NÃO CONFORMIDADES IDENTIFICADAS
1.
2.
3.
4.
5.
6.
7.
8.
5. AÇÕES CORRETIVAS ORIENTADAS
1.
2.
3.
4.
5.
6.
7.
8.
6. OBSERVAÇÕES GERAIS

 |  |
Responsável pela visita técnica |  | Responsável pelo estabelecimento
Nome: |  | Nome:
NOTA DE VALIDADE (§104/C): este roteiro não afirma norma, limite nem prazo; cada NC só se fundamenta com a norma aplicável à jurisdição declarada, conferida na fonte oficial registrada no monitor/fontes e na redação vigente. Item sem essa fonte registrada fica pendente de conferência e não fundamenta NC nem prazo ao cliente.

REGISTRO FOTOGRÁFICO -   Data:
 |  |
NC ____ . Descrição: |  | NC ____ . Descrição:
 |  |
NC ____ . Descrição: |  | NC ____ . Descrição:
REGISTRO FOTOGRÁFICO -   Data:
 |  |
NC ____ . Descrição: |  | NC ____ . Descrição:
 |  |
NC ____ . Descrição: |  | NC ____ . Descrição:', array['11f38d3ccc7fb3e6e11c8460c4fcd6de']::text[]),
  ('checklist-diagnostico-estrategico', 'CHECKLIST ESTRATÉGICO DE DIAGNÓSTICO
Para Primeira Visita Técnica ao Estabelecimento
{{responsavel_tecnico}} – {{crmv}}
Médica Veterinária · Consultora em Segurança de Alimentos
{{telefone_rt}} · {{cidade_rt}}
Versão: 01  |  ___/___/______
CHECKLIST ESTRATÉGICO DE DIAGNÓSTICO BPF
Use este roteiro na sua PRIMEIRA VISITA TÉCNICA ao estabelecimento. Ele foi desenvolvido para te dar uma visão 360° do negócio em uma única visita, identificando os principais riscos, oportunidades e o potencial de faturamento com BPF naquele cliente.
Como usar: marque (✓) para conforme, (✗) para não conforme, (?) para verificar depois e anote observações. No final, calcule o Score de Conformidade e apresente ao cliente.
IDENTIFICAÇÃO DO ESTABELECIMENTO
Campo | Dado
Razão Social / Nome Fantasia | {{razao}} · {{nome}}
CNPJ | {{cnpj}}
Endereço | {{endereco}} · {{cidade}}
Responsável pelo atendimento | {{responsavel}}
Data da visita | {{data}}   Hora: ______
Tipo de estabelecimento | (  ) Açougue  (  ) Padaria  (  ) Supermercado  (  ) Restaurante  (  ) Fábrica embutidos  (  ) Outro
Sistema de inspeção (POA) | (  ) SIM  (  ) CISPOA  (  ) SIF  (  ) ANVISA  (  ) Sem inspeção  (  ) Não se aplica

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência.
Alvará sanitário | Válido até: ___/___/______   Nº: ________________________
Responsável Técnico atual | (  ) Sim — Nome: ________________________  (  ) Não tem RT
Possui Manual BPF atual | (  ) Sim — Versão: _______  (  ) Não  (  ) Desatualizado
Possui POPs | (  ) Sim — Quantos: _______  (  ) Não  (  ) Parcial
BLOCO 1: AÇOUGUE
Objetivo: Verificar se o açougue tem estrutura legal para exposição em autosserviço (AI) e se os controles de rastreabilidade e higiene estão em dia.
Nº | Item Verificado | ✓/✗/? | Observações / Risco Identificado
1.1 | Termômetro de parede calibrado na sala de corte — temperatura ≤ 16°C |  |
1.2 | Área de carne moída: sala/área isolada climatizada ≤ 10°C |  |
1.3 | Balcão refrigerado de exposição com temperatura aferida ≤ 7°C |  |
1.4 | Bandejas em autosserviço com rótulo completo (lote, data fracionamento, carimbo inspeção, validade) |  |
1.5 | NFs dos fornecedores (bovino, suíno, aves) com carimbo SIF/CISPOA/SIM arquivadas |  |
1.6 | Tábuas e facas diferenciadas por cor/marcação (bovina / suína / frango / peixe) |  |
1.7 | Lavatório exclusivo para higienização das mãos na área de manipulação |  |
1.8 | Câmara de armazenamento de carne: temperatura ≤ 3°C |  |
1.9 | Funcionários sem adornos, com touca e avental limpos |  |
1.10 | Registros de temperatura de equipamentos (planilha F01) disponíveis |  |
1.11 | Produto avariado ou vencido: área de quarentena identificada separada |  |
1.12 | Ausência de produto de origem animal sem carimbo de inspeção |  |
Score Bloco 1: _____/12 pontos   (%_____)
BLOCO 2: FABRICAÇÃO DE EMBUTIDOS (SIM / CISPOA)
ATENÇÃO: Este é o ponto mais crítico e perigoso perante a fiscalização. Fabricar embutidos sem registro = produto clandestino = autuação e interdição imediata.
Nº | Item Verificado | ✓/✗/? | Observações / Risco Identificado
2.1 | Área de embutidos com alvará e registro próprio no SIM de {{cidade_rt}} ou CISPOA |  |
2.2 | Balança de precisão (± 0,1g) calibrada exclusiva para pesagem de aditivos |  |
2.3 | Certificado de calibração da balança disponível e dentro do prazo |  |
2.4 | Receita padrão por escrito fixada na parede (formulação de nitritos/nitratos) |  |
2.5 | Controle de lote de matéria-prima: rastreabilidade de qual carne foi usada em cada lote |  |
2.6 | Armazenamento das tripas/envoltórios: naturais salgadas em refrigeração; artificiais em local seco |  |
2.7 | Câmara de cura com controle de temperatura e umidade (quando aplicável) |  |
2.8 | Rótulo dos embutidos com carimbo SIM/CISPOA, lote, validade, ingredientes, alergênicos |  |
2.9 | Laudos de análise microbiológica dos lotes produzidos (quando exigido pelo SIM/CISPOA) |  |
2.10 | Ausência de nitritos/nitratos sendo pesados ''no olho'' sem balança de precisão |  |
RISCO GRAVE — PESAGEM DE NITRITOS SEM BALANÇA DE PRECISÃO: / • Nitrito de sódio em excesso causa METEMOGLOBINEMIA — intoxicação nitrítica com risco de óbito / • Limite legal de referência: 150 mg/kg de nitrito no produto final (IN MAPA nº 51/2006, grupo 8 — carnes e produtos cárneos; conferir também a norma de aditivos vigente da ANVISA e a categoria do produto antes de autuar/orientar) / • Ausência de balança de precisão = autuação imediata em vistoria do SIM/CISPOA/SIF / • Este é o item mais frequentemente não conforme encontrado em pequenos produtores de embutidos
Score Bloco 2: _____/10 pontos   (%_____)
BLOCO 3: PADARIA E CONFEITARIA
Nº | Item Verificado | ✓/✗/? | Observações / Risco Identificado
3.1 | Doces, tortas e produtos com creme/chantilly em balcão refrigerado ≤ 5°C |  |
3.2 | Balcão de confeitaria refrigerado com temperatura monitorada e registrada |  |
3.3 | Farinhas e secos sobre paletes plásticos, afastados da parede, organizados por validade (PVPS) |  |
3.4 | Padeiros/confeiteiros sem adornos, com rede de cabelo e sem esmalte |  |
3.5 | Separação física ou temporal entre área de massas pesadas e montagem de doces finos |  |
3.6 | Ovos: armazenados em refrigeração (≤ 10°C), na embalagem original, sem lavar |  |
3.7 | Produtos com recheio de ovos/creme: identificados com validade (máx 48h) |  |
3.8 | Lavatório exclusivo para mãos na área de produção de padaria |  |
3.9 | Alergênicos declarados nos rótulos de produtos vendidos a granel (glúten, ovos, leite, etc.) |  |
3.10 | Tábuas de corte diferenciadas (doces / salgados / pães) |  |
Score Bloco 3: _____/10 pontos   (%_____)
BLOCO 4: ÁREA GERAL DO MERCADO / ESTABELECIMENTO
Nº | Item Verificado | ✓/✗/? | Observações / Risco Identificado
4.1 | Ilhas de congelados: produtos abaixo da linha de carga pintada no equipamento |  |
4.2 | Setor de avarias: local identificado ''PRODUTOS AVARIADOS/VENCIDOS'' separado das gôndolas |  |
4.3 | Lixeiras com tampa e pedal em todos os setores |  |
4.4 | Banheiros dos funcionários limpos, com sabonete e papel toalha disponíveis |  |
4.5 | Telas milimétricas em bom estado em janelas e aberturas |  |
4.6 | Ausência de sinais de pragas (fezes, marcas de roedura, insetos) |  |
4.7 | Contrato ativo com empresa de controle de pragas — comprovante disponível |  |
4.8 | Caixa d''água: tampa vedada, higienização semestral com laudo disponível |  |
4.9 | Alvará sanitário em lugar visível e dentro do prazo de validade |  |
4.10 | Manual de BPF disponível no estabelecimento — mesmo que desatualizado |  |
Score Bloco 4: _____/10 pontos   (%_____)
BLOCO 5: ANTECIPAÇÃO À CP ANVISA 1.362/2025 — CONSULTA PÚBLICA (NÃO É NORMA VIGENTE)
Atenção: a CP 1.362/2025 é proposta em consulta pública (minuta de RDC de Boas Práticas/APPCC/POPs; prazo de contribuições prorrogado em 2026). Nada deste bloco é exigência vigente hoje — serve para mapear preparo e oportunidade, sem apresentar ao cliente como obrigação. Conferir se já houve publicação da RDC definitiva antes de usar.
Nº | Item Verificado | Presente? | Urgência / Oportunidade
5.1 | Programa de Controle de Alergênicos (PCAL) documentado | (  ) S  (  ) N | Alta — antecipação (CP, não vigente)
5.2 | Plano de Rastreabilidade documentado e testado | (  ) S  (  ) N | Alta — antecipação (CP, não vigente)
5.3 | Amostras de arquivo/retenção de cada lote armazenadas | (  ) S  (  ) N | Alta — antecipação (CP, não vigente)
5.4 | Plano de Amostragem elaborado por produto | (  ) S  (  ) N | Alta — RT precisa dominar
5.5 | POPs ampliados na minuta (conferir texto final publicado) | (  ) S  (  ) N | Média — criação a contratar
5.6 | Plano APPCC elaborado (indústria de alimentos) | (  ) S  (  ) N | Alta — antecipação (CP, não vigente)
5.7 | Competências do RT previstas na minuta (artigo a conferir no texto final) | (  ) S  (  ) N | Estratégico — posicionamento
Itens NÃO presentes na CP 1.362/2025: _____/7   →  Oportunidade de contrato: ALTA / MÉDIA / BAIXA
SCORE FINAL DE CONFORMIDADE
Bloco | Itens | Score | % Conformidade | Status
Bloco 1 — Açougue | 12 | ___/12 | ___% | (  ) Verde  (  ) Amarelo  (  ) Vermelho
Bloco 2 — Embutidos | 10 | ___/10 | ___% | (  ) Verde  (  ) Amarelo  (  ) Vermelho
Bloco 3 — Padaria | 10 | ___/10 | ___% | (  ) Verde  (  ) Amarelo  (  ) Vermelho
Bloco 4 — Geral | 10 | ___/10 | ___% | (  ) Verde  (  ) Amarelo  (  ) Vermelho
Bloco 5 — CP 1.362 (antecipação) | 7 | ___/7 | ___% | (  ) Verde  (  ) Amarelo  (  ) Vermelho
TOTAL GERAL | 49 | ___/49 | ___% | (  ) Verde  (  ) Amarelo  (  ) Vermelho
LEGENDA DE STATUS: / • VERDE (≥ 80%): Conformidade satisfatória — manutenção e revisão anual recomendada / • AMARELO (60–79%): Adequação necessária — plano de ação em 30-60 dias / • VERMELHO (< 60%): Risco sanitário real — intervenção imediata necessária — ALTA PRIORIDADE
CONCLUSÃO E PROPOSTA COMERCIAL
Não conformidades críticas identificadas (risco de interdição):
Principais oportunidades de melhoria:
Serviços recomendados / Proposta de contrato:
Valor estimado do contrato mensal: R$ _______________
Prazo estimado de implantação: _______________  meses
Próximo passo: _______________________________________________
Data: ___/___/______   Responsável pela visita: {{responsavel_tecnico}} — {{crmv}}

NOTA DE VALIDADE (§68, conferido em 11/12/2026): RDC ANVISA 216/2004 e Portaria SES-RS 799/2023 vigentes; RDC ANVISA 843/2024 (regularização de alimentos e embalagens, alterada pela RDC 990/2025) vigente — citada no rodapé original; CP ANVISA 1.362/2025 segue consulta pública, sem RDC definitiva localizada — bloco 5 é antecipação, não exigência. Temperaturas dos blocos são limites de referência da RT: confirmar na norma do segmento (ex.: Portaria SES/RS 763/2021, alterada pela 656/2022, para açougues) antes de registrar não conformidade.', array['134a14e4fc010f84e06639e81dad23f5', '7f7e267f9564e2fe19d82857353a1eee']::text[]),
  ('guia-implantacao-bpf', 'GUIA PRÁTICO DE IMPLANTAÇÃO BPF
Passo a Passo Completo — Da Preparação ao Certificado
{{responsavel_tecnico}} – {{crmv}}
Médica Veterinária · Consultora em Segurança de Alimentos
{{telefone_rt}} · {{cidade_rt}}
Versão: 01  |  ___/___/______

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência.
INTRODUÇÃO — POR QUE ESTE GUIA EXISTE
Implantar Boas Práticas de Fabricação (BPF) em um estabelecimento alimentício não é apenas ''fazer um manual''. É um processo que envolve diagnóstico, planejamento, construção de documentos, treinamento de pessoas, implantação gradual e verificação contínua. Este guia detalha cada uma dessas etapas de forma prática, com os entregáveis de cada fase claramente definidos.
Este material foi desenvolvido para uso da Responsável Técnica {{responsavel_tecnico}} ({{crmv}}) em seus processos de consultoria em {{cidade_rt}} e região.
FASE 1 — DIAGNÓSTICO INICIAL (Semana 1-2)
O que é e por que fazer
O diagnóstico é a foto atual do estabelecimento. Sem saber onde a empresa está, é impossível saber onde ela precisa chegar. Um diagnóstico bem feito também é um argumento comercial poderoso: mostra ao cliente com dados concretos os riscos a que está exposto.
Entregáveis da Fase 1
• Checklist Estratégico de Diagnóstico preenchido (use o documento específico deste kit);
• Score de conformidade calculado por bloco;
• Relatório fotográfico das principais não conformidades (tire fotos com o celular durante a visita);
• Lista priorizada de não conformidades (separar: Críticas / Importantes / Oportunidades de melhoria);
• Proposta comercial elaborada com base no diagnóstico.
Como apresentar o diagnóstico ao cliente
Nunca entregue o diagnóstico com uma lista de ''problemas''. Apresente como OPORTUNIDADES e proteção:
ROTEIRO DE APRESENTAÇÃO DO DIAGNÓSTICO AO CLIENTE (SCRIPT): / • ABERTURA: ''Realizei o diagnóstico e tenho boas e más notícias. A boa: identificamos tudo o que precisa ajustar ANTES de uma vistoria da Vigilância Sanitária. A má: sem esses ajustes, você está sujeito a multa e interdição.'' / • DADOS: apresentar o Score de cada bloco em gráfico simples (barra ou pizza — 70% verde, 30% vermelho). / • RISCOS: mostrar os 3 itens mais críticos com a consequência real (ex: ''pesagem de nitritos sem balança = risco de interdição + processo criminal''). / • SOLUÇÃO: ''Posso resolver todos esses pontos em X meses, com implantação gradual e sem parar sua produção.'' / • PROPOSTA: apresentar o valor e o retorno (proteção vs. custo de multa/interdição + prejuízo de produção + dano à imagem — valores conforme a legislação aplicável ao caso, sem prometer número ao cliente). / • FECHAMENTO: ''Posso começar na semana que vem. O que preciso de você é...''
FASE 2 — PLANEJAMENTO E CRONOGRAMA (Semana 2-3)
O que fazer
Com o diagnóstico em mãos, elaborar o Plano de Adequação com: lista de ações necessárias, responsável por cada ação (empresa ou consultora), prazo, custo estimado e indicador de conclusão.
Cronograma Padrão de Implantação BPF (Modelo)
Fase | Ação | Semana | Responsável | Status
Fase 1 | Diagnóstico + Score de Conformidade | 1-2 | RT (consultora) |
Fase 2 | Planejamento + Cronograma + Proposta | 2-3 | RT + cliente |
Fase 3 | Elaboração do Manual BPF | 3-6 | RT (consultora) |
Fase 3 | Elaboração dos 22 POPs | 3-6 | RT (consultora) |
Fase 3 | Elaboração do PCAL (Alergênicos) | 4-6 | RT (consultora) |
Fase 3 | Elaboração do Plano de Rastreabilidade | 4-6 | RT (consultora) |
Fase 3 | Elaboração do Plano de Amostragem | 5-7 | RT (consultora) |
Fase 4 | Treinamento dos Manipuladores (12h) | 6-8 | RT (consultora) |
Fase 4 | Implantação dos formulários de registro | 6-8 | RT + supervisor do cliente |
Fase 5 | Adequações estruturais (pelo cliente) | 4-12 | Proprietário |
Fase 6 | Primeira Auditoria Interna | 8-10 | RT (consultora) |
Fase 6 | Plano de Ação pós-auditoria | 9-10 | RT + cliente |
Fase 7 | Segunda Auditoria de Verificação | 12 | RT (consultora) |
Contínuo | Monitoramento mensal / visita técnica | Mensal | RT (consultora) |
Anual | Revisão do Manual BPF e POPs | Anual | RT (consultora) |
FASE 3 — ELABORAÇÃO DA DOCUMENTAÇÃO (Semanas 3-7)
O que produzir
Esta é a fase de maior trabalho técnico da consultora. Todos os documentos já estão disponíveis neste kit — você vai personalizá-los para cada cliente:
Documento | Baseado no Modelo | Personalização Necessária | Prazo Médio
Manual BPF Serviços de Alimentação | Manual BPF Serviços deste kit | Nome empresa, CNPJ, tipo, dados do estabelecimento | 1 semana
Manual BPF Indústria (quando aplicável) | Manual BPF Indústria deste kit | Nome empresa, CNPJ, produtos, registros SIM/CISPOA | 1 semana
POPs 01 a 19 (padrão) | POPs 01-19 deste kit | Nome empresa, responsáveis, produtos específicos | 3-5 dias
POP 20 — Controle de Alergênicos (PCAL) | POP 20 deste kit | Inventário específico dos alergênicos da empresa | 2 dias
POP 21 — Rastreabilidade e Amostras | POP 21 deste kit | Sistema de codificação de lotes da empresa | 2 dias
POP 22 — Plano de Amostragem | POP 22 deste kit | Produtos específicos, parâmetros IN 161/2022, frequências | 2-3 dias
Formulários F01 a F17 | Modelos dos manuais deste kit | Logo e dados do cliente | 1 dia
Plano de Rastreabilidade e Recolhimento | POP 19 + POP 21 adaptados | Fluxo específico da empresa, lista de clientes | 1-2 dias
TEMPO TOTAL ESTIMADO PARA DOCUMENTAÇÃO COMPLETA: 2 a 4 semanas (dependendo da complexidade do estabelecimento).
FASE 4 — TREINAMENTO DOS MANIPULADORES (Semanas 6-8)
O que fazer
Conforme Portaria SES-RS 799/2023, o treinamento de manipuladores deve ter no mínimo 12 horas, ministrado por profissional de nível superior da área de alimentos. Você, como médica veterinária, é habilitada para ministrar este treinamento.
Módulo | Conteúdo | CH | Material Necessário
Módulo 1 | Higiene pessoal: uniforme, adornos, doenças, quando afastar | 2h | POP 01 e 02 impressos; cartaz 7 passos de lavagem de mãos
Módulo 2 | Higienização: equipamentos, utensílios, instalações | 2h | POPs 03 a 10; fichas técnicas dos saneantes usados pelo cliente
Módulo 3 | Controle de temperatura e cadeia do frio | 2h | POP 13; planilha F01; termômetro para demonstração prática
Módulo 4 | Contaminação cruzada e preparação segura de alimentos | 2h | POP 06 e 07; tábuas coloridas para demonstração prática
Módulo 5 | DTA, rastreabilidade e procedimentos de emergência | 2h | POP 19; material sobre surtos alimentares (exemplos reais)
Módulo 6 | POPs do estabelecimento + avaliação final | 2h | Todos os POPs do cliente impressos; formulário de avaliação
DICA COMERCIAL — TREINAMENTO COMO SERVIÇO RECORRENTE: / • Além da implantação, ofereça treinamento de reciclagem semestral para manipuladores — serviço recorrente que gera receita contínua. / • Quando houver novo funcionário: treinamento admissional obrigatório (cobre o custo de deslocamento facilmente). / • Documente TODOS os treinamentos com lista de presença assinada — é exigência da vigilância sanitária e seu comprovante de serviço prestado.
FASE 5 — ADEQUAÇÕES ESTRUTURAIS (Responsabilidade do Cliente)
As adequações físicas são responsabilidade do proprietário, não da consultora. Seu papel é: identificar, documentar, orientar e acompanhar. Entregue por escrito a lista de adequações necessárias com prazo e custo estimado para cada item.
Adequação Comum | Prazo Típico | Impacto na Conformidade
Instalação de telas milimétricas em janelas | 1-2 semanas | Alto — barreira contra pragas
Lavatório exclusivo para mãos na produção | 2-4 semanas | Alto — exigência legal
Instalação de fechamento automático nas portas | 1 semana | Alto — barreira contra pragas
Termômetros de câmara refrigerada | Imediato | Alto — controle de temperatura
Balança de precisão (± 0,1g) para aditivos | Imediato | CRÍTICO — embutidos
Estrados plásticos para estoque | Imediato | Médio — BPF
Lixeiras com pedal em todos os setores | Imediato | Médio — BPF
Pintura de linha de carga em freezers | Imediato | Médio — controle
Sinalização de áreas (cartazes, avisos) | Imediato | Médio — BPF
Adequação de câmara fria (se temperatura NC) | Variável | CRÍTICO — alimentos
FASE 6 — AUDITORIA INTERNA (Semanas 8-10)
A auditoria interna é sua ferramenta de verificação. Após a implantação dos documentos e treinamentos, realize a primeira auditoria formal usando a Lista de Verificação do Manual BPF. Documente tudo e elabore o Plano de Ação para as não conformidades encontradas.
Estrutura do Relatório de Auditoria Interna
• Capa com: cliente {{nome}}, data {{data}}, auditor ({{responsavel_tecnico}}, {{crmv}}), versão;
• Resumo executivo: score geral, principais achados, recomendações prioritárias;
• Lista de verificação completa preenchida (use a do Manual BPF);
• Tabela de não conformidades: NC encontrada, risco, ação corretiva, prazo, responsável;
• Registro fotográfico das principais NCs;
• Assinatura do cliente e da consultora;
• Plano de Ação: cronograma de correção das NCs com datas.
FASE 7 — MONITORAMENTO CONTÍNUO (Mensal)
A fase mais importante e mais rentável da consultoria: o acompanhamento contínuo. Não basta implantar — a BPF precisa ser mantida e atualizada. Seu contrato de RT garante presença mensal e garante renda recorrente.
O Que Fazer em Cada Visita Mensal
Atividade | Duração Estimada | Entregável
Verificação dos registros do mês (F01 a F17) | 30-45 min | Lista de pendências de preenchimento
Inspeção visual das principais áreas (higiene, pragas, temperatura) | 30-45 min | Relatório fotográfico de irregularidades
Verificação do estoque: PVPS, validade, temperatura | 15-20 min | Lista de produtos a descartar ou atenção
Conversa com o supervisor sobre ocorrências do mês | 15-20 min | Registro de ocorrências relatadas
Verificação do cumprimento das ações corretivas pendentes | 15-20 min | Atualização do Plano de Ação
Assinatura dos documentos mensais (quando exigido pela VISA) | 10 min | Documentos assinados
Orientação/ajuste nos POPs quando necessário | Variável | POP atualizado com nova versão
NOTA DE VALIDADE (§68, conferido em 11/12/2026): RDC ANVISA 216/2004, Portaria SES-RS 799/2023 (treinamento mínimo de 12h para manipuladores em serviços de alimentação — conferir o artigo no texto vigente) e IN ANVISA 161/2022 (parâmetros microbiológicos, alterada) vigentes nas fontes consultadas; RDC ANVISA 843/2024 alterada pela RDC 990/2025; CP ANVISA 1.362/2025 é consulta pública, não norma vigente. POPs 20–22 (PCAL, rastreabilidade/amostras, amostragem) são boas práticas antecipadas, não exigência da CP enquanto ela não virar RDC publicada.', array['75f24c460edd006d7f421a80cea4900e', '2a35eb57653d1616ea18cd218114cb2d']::text[]),
  ('indice-mestre-formularios-f01-f22', '{{responsavel_tecnico}}
Médica Veterinária — {{crmv}} — {{telefone_rt}}
ÍNDICE MESTRE DE FORMULÁRIOS DOS POPS
Mapa oficial de códigos F01–F22 — versão corrigida e consolidada

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência.
Este documento é a fonte única de verdade para os códigos de formulário (F0X) citados nos 22 POPs do Manual de BPF. Ele substitui a numeração anterior, que apresentava o mesmo código apontando para registros diferentes em POPs distintos (ex.: "F05" tinha 8 significados diferentes; "F04" chegava a significar 3 coisas distintas, inclusive duas dentro do mesmo POP-21).
O QUE FOI CORRIGIDO
•  F04 estava sendo usado para Recebimento (POP-11), Estoque (POP-12) e Expedição (POP-19/21) — separado em F04 (recebimento), F18 (estoque, novo) e F19 (expedição, novo);
•  F06 estava sendo usado para Saúde dos Manipuladores (POP-01) e Higiene das Mãos (POP-02) — separado em F06 e F20 (novo);
•  F07 estava sendo usado para Caixa D''Água (POP-16) e Potabilidade da Água (POP-17) — separado em F07 e F21 (novo);
•  F08 estava descrito apenas como "Não Conformidade de Pragas" no POP-15, mas já era usado como registro geral em quase todos os outros POPs — corrigido para refletir seu papel real: Registro Geral de Não Conformidades (RGNC);
•  Registro de Amostras de Arquivo (POP-21) não tinha código — recebeu o código F22;
•  F01, F05, F13 e F16 já eram compartilhados por design entre múltiplos POPs (uso legítimo) — mantidos como estão, apenas confirmados nesta tabela como "um único registro, vários POPs".
MAPA COMPLETO DE CÓDIGOS
Código | Nome do registro | POPs que usam | Observação
F01 | Controle de Temperatura de Equipamentos de Refrigeração (câmaras/freezers) | POP-04, POP-12, POP-13 | Registro único e compartilhado — mesma planilha, 3 momentos de uso
F04 | Controle de Recebimento de Mercadorias | POP-11 (referenciado no POP-21) | —
F05 | Registro de Higienização de Equipamentos e Superfícies | POP-03 a POP-10 (8 POPs) | Um único formulário genérico; campo "Área/Equipamento" identifica o contexto
F06 | Controle de Saúde dos Manipuladores | POP-01 | —
F07 | Controle de Higienização do Reservatório de Água (Caixa D''Água) | POP-16 | —
F08 | Registro Geral de Não Conformidades (RGNC) | Todos os POPs | Corrigido: antes descrito só para pragas no POP-15; agora reconhecido como registro único do sistema
F11 | Controle de Recolhimento de Produtos (Recall) | POP-19 | —
F12 | Manutenção Preventiva de Equipamentos | POP-18 | —
F13 | Calibração de Instrumentos e Termômetros | POP-13, POP-18 | Registro único e compartilhado
F14 | Registro de Produção / Lote | POP-21 | —
F15 | Liberação de Lote | POP-22 | —
F16 | Simulado de Rastreabilidade | POP-19, POP-21 | Registro único e compartilhado
F17 | Monitoramento de Alergênicos (PCAL) | POP-20 | —
F18 (novo) | Controle de Estoque / Estocagem de Mercadorias | POP-12 | Antes indevidamente chamado "F04" — corrigido
F19 (novo) | Controle de Expedição | POP-19, POP-21 | Antes indevidamente chamado "F04" — corrigia, inclusive, duas coisas diferentes dentro do próprio POP-21
F20 (novo) | Controle de Higienização das Mãos (Não Conformidades) | POP-02 | Antes indevidamente chamado "F06", colidindo com o F06 do POP-01
F21 (novo) | Controle de Potabilidade da Água | POP-17 | Antes indevidamente chamado "F07", colidindo com o F07 do POP-16
F22 (novo) | Registro de Amostras de Arquivo | POP-21 | Antes sem código atribuído no POP-21
RECOMENDAÇÃO DE USO
Sempre que um novo POP for criado ou revisado, consulte esta tabela antes de atribuir um código de formulário. Se o registro necessário já existir (mesmo conteúdo, mesmo propósito), reutilize o código existente. Se for um registro genuinamente novo, use o próximo código disponível em sequência (atualmente, o próximo livre é F23).
Nota: os códigos F02, F03, F09 e F10 não estão em uso no momento — ficam reservados para eventual necessidade futura, e não devem ser reaproveitados para o próximo formulário novo (para evitar confusão com esta correção).

NOTA DE VALIDADE (§104/C): os códigos F01–F22 são organização interna dos formulários, não exigência normativa; formulário exigido por norma só entra com a norma da jurisdição declarada conferida na fonte oficial registrada no monitor/fontes. Código novo não cria obrigação ao cliente.', array['333975c578419373ab3dd81850c2ecd1']::text[]),
  ('contrato-rt-mensal', '{{responsavel_tecnico}}
Médica Veterinária — {{crmv}} — {{telefone_rt}}
CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE RESPONSABILIDADE TÉCNICA
Assessoria e Responsabilidade Técnica (RT) Mensal em Segurança de Alimentos
PARTES
CONTRATADA: {{responsavel_tecnico}}, Médica Veterinária, {{crmv}}, CPF {{cpf_rt}}, com atendimento em {{cidade_rt}}, doravante denominada CONTRATADA.
CONTRATANTE (razão social/nome): ______________________________________________
CNPJ/CPF: ____________________________	SIM/CISPOA/SIF nº: ______________________
Endereço do estabelecimento: ________________________________________________________

JURISDIÇÃO (declarar antes de usar — §104/C)
Unidade/estabelecimento objeto: [nome ____, município/UF ____]. Serviço de inspeção/fiscalização competente, quando houver: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa · outro órgão ____ · N.A. fundamentado], registro nº ____. Este instrumento não transfere competência da autoridade nem presume exigência de outra jurisdição; foro/comarca, quando pactuado, consta da cláusula própria.
OBJETO DO CONTRATO
O presente contrato tem por objeto a prestação de serviços de Responsabilidade Técnica (RT) pela CONTRATADA junto ao estabelecimento da CONTRATANTE, compreendendo:
•  Assinatura técnica dos documentos que exigem RT habilitado junto ao CRMV-RS;
•  Visita técnica mensal ao estabelecimento, com relatório de acompanhamento;
•  Verificação dos registros e formulários de controle (POPs e Manual de BPF vigentes);
•  Auditoria interna trimestral com relatório formal de não conformidades;
•  Atualização da documentação sempre que houver mudança na legislação aplicável;
•  Atendimento à Vigilância Sanitária e ao órgão de inspeção competente durante vistorias oficiais.
OBRIGAÇÕES DA CONTRATANTE
•  Disponibilizar acesso ao estabelecimento nas datas agendadas para visita técnica;
•  Manter os registros e formulários de controle preenchidos entre as visitas, conforme orientação da RT;
•  Comunicar à CONTRATADA qualquer alteração no processo produtivo, quadro de funcionários ou instalações;
•  Efetuar o pagamento da remuneração mensal na forma e prazo acordados.
REMUNERAÇÃO
Valor mensal (R$): ____________________	Dia de vencimento: __________
Forma de pagamento: ________________________________________
O valor poderá ser reajustado anualmente, ou a qualquer tempo mediante acordo entre as partes, especialmente em caso de aumento de escopo (ex.: adequação a novo marco regulatório, aumento do quadro de funcionários ou de linhas de produção).
VIGÊNCIA E RESCISÃO
Este contrato vigora por prazo indeterminado a partir da data de assinatura, podendo ser rescindido por qualquer das partes mediante aviso prévio por escrito de 30 (trinta) dias. Em caso de rescisão, a CONTRATADA deverá formalizar a baixa de sua Responsabilidade Técnica junto ao CRMV-RS e ao órgão de inspeção competente.
DISPOSIÇÕES GERAIS
A CONTRATADA atua como profissional autônoma, não configurando vínculo empregatício com a CONTRATANTE. Fica eleito o foro da comarca de {{cidade_rt}} para dirimir quaisquer dúvidas oriundas deste contrato.
NOTA DE VALIDADE (§104/C): conferir e retirar/adaptar antes de assinar. Modelo contratual da RT, não parecer jurídico: RT/ART, foro e baixa de responsabilidade se conferem na norma profissional e na jurisdição declaradas antes da assinatura. O texto-base cita CRMV-RS — trocar pela UF competente quando não for o RS. Nenhuma exigência sanitária é afirmada aqui sem norma conferida na fonte oficial registrada no monitor/fontes.

{{cidade_rt}}, {{data}} — ___________________ de _______.
Dra. {{responsavel_tecnico}} — CONTRATADA — {{crmv}}
CONTRATANTE
Testemunha 1
Testemunha 2', array['9c59e8117081798d4010dbbfa4df4169']::text[]),
  ('proposta-servicos', 'Proposta [número]  |  Versão ____  |  Emitida em ____  |  Válida até ____
Prestadora: {{responsavel_tecnico}}, médica veterinária autônoma, {{crmv}}, CPF ____, endereço profissional ____.
Contratante: [nome ou razão social], CPF/CNPJ ____, endereço ____, representante [●, se aplicável].

JURISDIÇÃO (declarar antes de usar — §104/C)
Unidade/estabelecimento objeto: [nome ____, município/UF ____]. Serviço de inspeção/fiscalização competente, quando houver: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa · outro órgão ____ · N.A. fundamentado], registro nº ____. Este instrumento não transfere competência da autoridade nem presume exigência de outra jurisdição; foro/comarca, quando pactuado, consta da cláusula própria.
Modalidade: [curso/treinamento ou projeto pontual]. Unidade e público: ____.
Entregas e critérios de aceite: ____. Para treinamento: tema, público, carga horária, número de participantes, material e comprovante. Para consultoria: produtos, processos, documentos, visitas e revisões incluídas.
Cronograma: [início, marcos e término]. Dependências do cliente: [acesso, informações, estrutura da turma ou documentos].
Valor dos serviços: R$ ____. Despesas incluídas: ____. Despesas excluídas e forma de autorização: ____. Condições de pagamento: [parcelas, valores e vencimentos].
Serviços adicionais, alterações de escopo e remarcações serão previamente acordados por escrito. O início depende do aceite, da formalização da contratação e da entrega dos insumos combinados.
Formalização de RT exige instrumento próprio. A decisão sobre licença ou registro compete à autoridade. Requisitos de capacitação formal, quando contratada para essa finalidade: [identificar o requisito e o emissor do comprovante].
NOTA DE VALIDADE (§104/C): conferir e retirar/adaptar antes de enviar. Esta proposta não afirma requisito de capacitação, licença ou registro; requisito formal só entra identificado com emissor e norma conferida na fonte oficial registrada no monitor/fontes, para a jurisdição declarada. A validade comercial da proposta é o campo "Válida até" acima.

Local e data: ____.
Prestadora: ____________________  Contratante: ____________________', array['74430e097c0b7749c87ef20884c45828']::text[]),
  ('contrato-futura-rt', 'Prestadora: {{responsavel_tecnico}}, médica veterinária autônoma, {{crmv}}, CPF ____, endereço profissional ____.
Contratante: [nome ou razão social], CPF/CNPJ ____, endereço ____, representante [●, se aplicável].

JURISDIÇÃO (declarar antes de usar — §104/C)
Unidade/estabelecimento objeto: [nome ____, município/UF ____]. Serviço de inspeção/fiscalização competente, quando houver: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa · outro órgão ____ · N.A. fundamentado], registro nº ____. Este instrumento não transfere competência da autoridade nem presume exigência de outra jurisdição; foro/comarca, quando pactuado, consta da cláusula própria.
A prestação começa após a formalização deste contrato e dos anexos, a confirmação da elegibilidade e a homologação da ART aplicável pelo CRMV competente. Unidade e atividade: ____. Modalidade da ART: ____. A vigência operacional acompanha a formalização profissional aplicável.
A prestadora cumpre o plano, orienta a equipe, registra atividades e ocorrências no sistema aplicável, emite o Termo de Constatação e Recomendação e encaminha Laudo Informativo nas hipóteses regulamentares. A contratante assegura acesso, registros, recursos, interlocução e execução das medidas operacionais e corretivas.
Desvios relevantes e mudanças de atividade, horários, unidades ou condições de atuação serão comunicados para reavaliar o escopo e a ART. Comunicações obrigatórias e deveres profissionais prevalecem no tratamento de riscos e no encerramento.
Prazo contratual: ____. Aviso e canal de encerramento: ____. Definir pendências, entrega de registros, remuneração até a transição e providências de cancelamento e comunicação da ART e ao órgão competente, quando aplicável.
As partes preservam o sigilo e restringem o tratamento de dados ao necessário. A prestadora responde pelos atos próprios e deveres profissionais. Eventuais controvérsias seguem as regras legais de competência.
Unidade, atividade, setores, processos, produtos, turnos, volumes e serviço fiscalizador: ____.
Carga presencial, distribuição por dia e turno, visitas, tempo remoto complementar e disponibilidade: ____.
Atividades, registros, relatório, resposta a desvios, interlocutores, cobertura de ausências e critérios de revisão: ____.
Honorários e vencimento: ____. Forma de pagamento: ____. Reajuste pactuado e alteração de escopo: ____.
Taxa de ART e renovação, deslocamento, análises e terceiros, com responsáveis e critérios de autorização: ____.
Canal de cobrança, prazo de regularização e procedimento de inadimplemento: ____.
NOTA DE VALIDADE (§104/C): conferir e retirar/adaptar antes de assinar. Modelo contratual da RT, não parecer jurídico: elegibilidade, ART e homologação se conferem no CRMV competente e na jurisdição declaradas; nenhuma vigência operacional é afirmada aqui antes dessa conferência na fonte oficial registrada.

Local e data: ____.
Prestadora: ____________________  Contratante: ____________________', array['310f8f300dc0306071f1823770afa763']::text[]),
  ('contrato-curso-projeto', 'Prestadora: {{responsavel_tecnico}}, médica veterinária autônoma, {{crmv}}, CPF ____, endereço profissional ____.
Contratante: [nome ou razão social], CPF/CNPJ ____, endereço ____, representante [●, se aplicável].

JURISDIÇÃO (declarar antes de usar — §104/C)
Unidade/estabelecimento objeto: [nome ____, município/UF ____]. Serviço de inspeção/fiscalização competente, quando houver: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa · outro órgão ____ · N.A. fundamentado], registro nº ____. Este instrumento não transfere competência da autoridade nem presume exigência de outra jurisdição; foro/comarca, quando pactuado, consta da cláusula própria.
Integra este contrato a proposta aceita [número, versão e data], anexada pelas partes. Ela define objeto, unidade, entregas, cronograma, despesas e critérios de aceite. Aditivos assinados prevalecem sobre as condições anteriores nos pontos alterados. Este instrumento abrange o curso ou projeto aprovado. RT será objeto de contratação própria, quando cabível.
O cliente fornece dados, acesso e estrutura acordados. A prestadora executa o escopo com diligência e comunica impedimentos. As partes formalizam alterações de cronograma, escopo e preço por escrito.
Preço: R$ ____. Pagamento: [meio, parcelas e vencimentos]. Despesas adicionais exigem autorização prévia. Em caso de atraso, a parte adimplente poderá notificar e conceder prazo de ____ para regularização. Persistindo o descumprimento, poderá suspender a etapa afetada ou encerrar a contratação, observados os direitos legais.
Cancelamento e remarcação serão comunicados por escrito pelo canal ____. As partes apuram etapas realizadas e despesas autorizadas e comprovadas, observados os direitos aplicáveis. O saldo devido ou a devolver será demonstrado por escrito e liquidado na forma ____.
O cliente poderá apontar divergências objetivas em relação ao escopo no canal ____. A prestadora avaliará e corrigirá divergências de sua responsabilidade. Permanecem aplicáveis os direitos legais relativos à qualidade do serviço.
As partes usam informações reservadas para executar o contrato, restringem acesso e preservam comunicações obrigatórias às autoridades. O cliente pode usar os documentos finais nas unidades contratadas e apresentá-los às autoridades. Materiais-base permanecem com a prestadora. Imagens e casos para divulgação dependem de autorização própria.
A prestadora responde pelos atos técnicos próprios. A execução diária da operação compete ao cliente. As decisões sobre licenças e registros competem à autoridade. Eventuais controvérsias seguem as regras legais de competência.
NOTA DE VALIDADE (§104/C): conferir e retirar/adaptar antes de assinar. Modelo contratual da RT, não parecer jurídico: requisito de capacitação, licença ou registro só entra com emissor e norma conferida na fonte oficial registrada no monitor/fontes, para a jurisdição declarada; a decisão sobre licença/registro compete à autoridade.

Local e data: ____.
Prestadora: ____________________  Contratante: ____________________', array['ccd8191032d2ec143715e21e4b77e832']::text[]),
  ('termo-confidencialidade-nda', 'TERMO DE CONFIDENCIALIDADE / Acordo de sigilo para prestação de serviços de consultoria em BPF
PARTES
Contratante (empresa/estabelecimento): ________________________________________
CNPJ: ________________________________________
Representante legal: ________________________________________
Contratada: {{responsavel_tecnico}}, Médica Veterinária, {{crmv}}, com atuação em consultoria de Boas Práticas de Fabricação (BPF) e regularização sanitária de agroindústrias.

JURISDIÇÃO (declarar antes de usar — §104/C)
Unidade/estabelecimento objeto: [nome ____, município/UF ____]. Serviço de inspeção/fiscalização competente, quando houver: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa · outro órgão ____ · N.A. fundamentado], registro nº ____. Este instrumento não transfere competência da autoridade nem presume exigência de outra jurisdição; foro/comarca, quando pactuado, consta da cláusula própria.
OBJETO
O presente Termo tem por objeto estabelecer as condições de sigilo e confidencialidade sobre informações técnicas, comerciais, produtivas e administrativas às quais a Contratada terá acesso em razão da prestação de serviços de consultoria, diagnóstico e/ou elaboração de documentação de Boas Práticas de Fabricação (BPF) para a Contratante.
CLÁUSULAS
1. A Contratada compromete-se a manter sigilo absoluto sobre todas as informações, dados, documentos, processos produtivos, fórmulas, fluxogramas, dados de fornecedores e clientes, e quaisquer outras informações de caráter confidencial obtidas em razão da prestação de serviços.
2. As informações confidenciais somente poderão ser utilizadas para a finalidade específica da consultoria contratada, sendo vedada sua utilização para benefício próprio ou de terceiros.
3. A obrigação de confidencialidade permanece válida mesmo após o término da prestação de serviços, por prazo indeterminado, exceto para informações que se tornem de domínio público por meios legítimos, independentemente de ação ou omissão da Contratada.
4. Excetuam-se do dever de sigilo as informações cuja divulgação seja exigida por lei, ordem judicial ou determinação de autoridade sanitária competente, hipótese em que a Contratada comunicará previamente a Contratante, sempre que possível.
5. O descumprimento das obrigações previstas neste Termo sujeitará a parte infratora às penalidades cabíveis, incluindo responsabilização civil por perdas e danos.
6. Este Termo vincula-se ao Contrato de Prestação de Serviços firmado entre as partes, aplicando-se subsidiariamente as disposições gerais nele previstas.
NOTA DE VALIDADE (§104/C): conferir e retirar/adaptar antes de assinar. Modelo da RT, não parecer jurídico: exceções ao sigilo por lei, ordem judicial ou autoridade competente se conferem na jurisdição declarada e na fonte oficial registrada antes de assinar; nenhuma penalidade é afirmada aqui sem essa conferência.

{{cidade_rt}}, ___ de ______________ de 20___.
_______________________________________
{{responsavel_tecnico}} — {{crmv}} (Contratada)
_______________________________________
Representante da Contratante
{{responsavel_tecnico}} · {{crmv}} · {{cidade_rt}}', array['328956677210f27951803353244cc311']::text[]),
  ('ficha-identificacao-estabelecimento', 'FICHA DE IDENTIFICAÇÃO DO ESTABELECIMENTO — {{nome}} / Dados básicos do estabelecimento e escopo de atuação
IDENTIFICAÇÃO DO ESTABELECIMENTO
Nome fantasia: {{nome}}
Razão social: {{razao}}
CNPJ: {{cnpj}}
Inscrição Estadual / CADPRO: ________________________________________
Endereço completo: {{endereco}} · {{cidade}}
Telefone / E-mail: {{contato}}
Tipo de estabelecimento: ☐ Padaria     ☐ Açougue     ☐ Mercado     ☐ Outro: ____________
Registro sanitário: ☐ SIM     ☐ CISPOA     ☐ SIF     ☐ Isento     ☐ Não possui

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência.
RESPONSÁVEIS
Responsável legal / Proprietário: {{responsavel}}
Responsável Técnico (se houver): ________________________________________
CRMV / Nº de registro do RT: ________________________________________
ESCOPO DA ATUAÇÃO
Papel da RT ({{responsavel_tecnico}}): ☐ Responsável Técnica (RT)     ☐ Consultoria pontual     ☐ Auditoria avulsa     ☐ Outro: ____________
Início da atuação: ________________________________________
Frequência de visitas / acompanhamento: ________________________________________
DIAGNÓSTICO INICIAL
Documentação BPF existente: ☐ Nenhuma     ☐ Parcial     ☐ Completa
Observações / próximos passos: ________________________________________
NOTA DE VALIDADE (§104/C): registro sanitário declarado nesta ficha não prova regularidade; conferir documento, número e validade na fonte do órgão da jurisdição declarada antes de tratar o estabelecimento como regular. este modelo não afirma norma, limite nem prazo por si só; exigência inserida no uso só vale com a norma aplicável à jurisdição declarada, conferida na fonte oficial registrada no monitor/fontes e na redação vigente. Item sem essa fonte registrada fica pendente de conferência e não fundamenta NC, cobrança nem prazo.

{{responsavel_tecnico}} · {{crmv}} · {{cidade_rt}}', array['16ffac9702cfa69d2b7e4a5e5c2b5e11']::text[]),
  ('clausula-consentimento-lgpd', '{{responsavel_tecnico}}
Médica Veterinária — {{crmv}} — {{telefone_rt}}
CLÁUSULA DE CONSENTIMENTO LGPD
Texto padrão para inserção nos formulários e fichas clínicas

JURISDIÇÃO (declarar antes de usar — §104/C)
Unidade clínica objeto: [nome ____, município/UF ____]. Órgão profissional/sanitário competente declarado: [CRMV da UF ____ · vigilância sanitária local ____ · outro ____ · N.A. fundamentado]. Esta cláusula é de atendimento clínico/tutor e não presume regra de inspeção de alimentos (SIF/SIE/SIM/Anvisa); obrigação específica só entra com a norma da jurisdição declarada conferida na fonte oficial registrada.
Este documento reúne o texto de consentimento para tratamento de dados pessoais (Lei nº 13.709/2018 — LGPD), pronto para ser inserido em todos os formulários que coletam dados do tutor (CPF, RG, telefone, endereço, e-mail). Recomenda-se inserir esta cláusula na parte inferior de cada ficha, próxima ao campo de assinatura, ou mantê-la como anexo único entregue e assinado uma vez por cliente/tutor.
TEXTO PADRÃO — CLÁUSULA DE CONSENTIMENTO
Autorizo {{responsavel_tecnico}} ({{crmv}}) a coletar e tratar meus dados pessoais e os do animal sob minha responsabilidade (nome, CPF, RG, telefone, endereço, e-mail, e dados clínicos do paciente), exclusivamente para as finalidades de:
•  Prestação do atendimento clínico-veterinário e elaboração de prontuário;
•  Emissão de receituários, atestados, certificados e demais documentos previstos em lei;
•  Contato para retorno, lembretes de vacina/vermifugação e comunicações relacionadas ao atendimento;
•  Cumprimento de obrigações legais e regulatórias perante CFMV/CRMV-RS, MAPA e órgãos de vigilância sanitária.
Declaro estar ciente de que:
•  Meus dados não serão vendidos, cedidos ou compartilhados com terceiros para fins comerciais;
•  Os dados serão mantidos pelo prazo legal do prontuário veterinário (mínimo de 5 anos) e eliminados após esse período, salvo obrigação legal de guarda por prazo diverso;
•  Posso, a qualquer momento, solicitar acesso, correção ou exclusão dos meus dados pessoais, nos termos da LGPD (art. 18), mediante contato direto com a responsável pelo tratamento;
•  Imagens do paciente (fotos/vídeos) só serão usadas para fins de divulgação profissional mediante autorização específica em separado (Termo de Autorização de Uso de Imagem).
DECLARAÇÃO E ASSINATURA
Nome do tutor(a): ______________________________________________
CPF: ______________________	Data: ________________
Assinatura do Tutor/Responsável
ONDE INSERIR ESTA CLÁUSULA
•  Ficha de Anamnese Completa e Ficha de Avaliação Clínica — rodapé, antes da assinatura;
•  Carteira de Vacinação — capa ou primeira página;
•  Todos os Termos de Consentimento (anestésico, cirúrgico, internação, eutanásia etc.) — pode ser referenciada com a frase: "Este termo é regido também pela Cláusula de Consentimento LGPD, assinada em anexo/na primeira visita";
•  Alternativa mais simples: aplicar esta cláusula como documento avulso, assinado uma única vez no cadastro do cliente (ver Ficha de Cadastro do Cliente/Tutor), válida para todos os atendimentos futuros.

NOTA DE VALIDADE (§68, conferido em 11/12/2026): Lei nº 13.709/2018 (LGPD) vigente; art. 18 trata dos direitos do titular. Prazo de guarda do prontuário e bases legais do tratamento devem ser conferidos na norma profissional vigente (CFMV/CRMV) e validados juridicamente antes do uso — esta cláusula é modelo da RT, não parecer jurídico. Escopo original: atendimento clínico/tutor, não BPF.', array['7e3e9a56ba28d5546bda0d7e550de513']::text[]),
  ('protocolo-surto-dta', 'PROTOCOLO DE RESPOSTA A SUSPEITA DE DTA — {{nome}}
Responsável Técnica: {{responsavel_tecnico}} — {{crmv}} · Data: {{data}}

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência. O rito de recolhimento/comunicação segue a jurisdição declarada (vigilância sanitária/Anvisa × SIF/DIPOA × SIM/SIE), sem presumir um rito pelo outro.

PRINCÍPIO: a RT não diagnostica doença nem declara surto. O papel é preservar evidência, conter o risco, comunicar quem tem competência (vigilância sanitária/epidemiológica e serviço de inspeção) e registrar tudo.

1. RECEBER E REGISTRAR (primeiras horas)
• Quem comunicou, quando, produto/lote/validade, onde comprou/consumiu, sintomas relatados e quantas pessoas — registrar como relato, sem concluir causa.
• Preservar: amostras do lote (produto fechado e, se houver, sobras identificadas), embalagens/rótulos, registros de produção, temperatura, higienização e distribuição do período.
• Segregar o lote suspeito ainda em estoque/expedição, identificado como QUARENTENA — não vender, não descartar sem orientação da autoridade/RT.

2. AVALIAR RISCO E CONTER
• Mesmo lote distribuído para onde? Lista de clientes/quantidades (rastreabilidade um passo à frente).
• Processo do período: desvios de temperatura, NCs abertas, manipulador doente, água, pragas, fornecedor novo.
• Decidir com a direção: recolhimento voluntário do lote quando houver risco plausível (plano de recolhimento RDC ANVISA 655/2022), sem esperar confirmação laboratorial para conter.

3. COMUNICAR
• Vigilância sanitária municipal/estadual e serviço de inspeção competente: fato, lote, quantidades, distribuição e medidas já tomadas.
• Doenças e agravos de notificação compulsória seguem a lista oficial vigente do Ministério da Saúde — quem notifica caso humano é o serviço de saúde; a empresa/RT comunica a suspeita alimentar à vigilância.
• Cliente/consumidor: resposta única, factual, sem admitir nem negar causa antes da investigação (usar modelo de comunicação de crise).

4. INVESTIGAR COM A AUTORIDADE
• Coleta de amostras oficiais, análise de água/alimento e exames de manipuladores só por determinação/coordenação da vigilância.
• Causa raiz interna em paralelo: matéria-prima, processo, higiene, temperatura, rotulagem/alergênico, fraude — registrar hipóteses e evidências, não conclusões precipitadas.

5. CORRIGIR E ENCERRAR
• Ação corretiva por causa confirmada ou plausível, com responsável e prazo; verificação de eficácia.
• Destino do lote em quarentena registrado (liberação fundamentada, recolhimento, destruição acompanhada).
• Relatório final arquivado: cronologia, comunicações, laudos, decisões e lições; revisar POPs/APPCC se a causa for do processo.

NOTA DE VALIDADE (§77, 11/12/2026): estrutura a partir da disciplina Saúde Única e Zoonoses da pós da RT, reescrita; recolhimento conforme RDC ANVISA 655/2022 (conferida em fonte oficial registrada em 12/12/2026 no monitor/fontes; migração 052 preparada e ainda não aplicada — conferir o status no monitor e o rito da jurisdição declarada antes de citar prazo ou canal). Lista de notificação compulsória e fluxos locais: conferir a norma vigente e o canal do município/estado antes de usar — nenhum prazo legal é afirmado neste modelo.', array['ab511251f9fc240153d96d07a9370a7c']::text[]),
  ('comunicacao-crise-alimento', 'COMUNICAÇÃO DE CRISE — {{nome}} · {{data}}
Porta-voz único: [nome/cargo] · RT: {{responsavel_tecnico}} — {{crmv}}

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência. O rito de recolhimento/comunicação segue a jurisdição declarada (vigilância sanitária/Anvisa × SIF/DIPOA × SIM/SIE), sem presumir um rito pelo outro.

ANTES DE FALAR
• Fatos confirmados apenas: produto, lote, validade, o que foi detectado, quantidades e onde foi distribuído.
• Medida já tomada: quarentena/recolhimento/comunicação à vigilância — dizer a medida, não prometer resultado de investigação.
• Nunca: diagnosticar doença, culpar consumidor/fornecedor, afirmar "risco zero", divulgar dado pessoal de reclamante ou funcionário.

TEXTO-BASE (adaptar aos fatos)
"Identificamos [fato] no produto [nome], lote [___], validade [___]. Como precaução, recolhemos o lote dos pontos de venda e comunicamos a vigilância sanitária, com quem estamos colaborando na investigação. Quem tiver o produto deve [não consumir / devolver no local de compra / guardar a embalagem]. Atualizaremos as informações em [canal] assim que houver fato novo confirmado. Contato: [canal]."

CANAIS E REGISTRO
• Um canal oficial de atualização; respostas individuais remetem a ele.
• Registrar toda comunicação (data, hora, canal, texto, quem aprovou) e toda pergunta da imprensa/autoridade.
• Equipe orientada: ninguém além do porta-voz fala em nome da empresa; atendimento registra relatos sem concluir causa.

DEPOIS
• Comunicar o desfecho com o mesmo alcance da primeira nota: causa (se confirmada pela autoridade), correções e destino do lote.
• Arquivar cronologia completa junto ao protocolo de DTA/recolhimento.

NOTA (§77): modelo de gestão de crise a partir da pós (saúde única + liderança/comunicação), palavras próprias; não substitui orientação jurídica nem da vigilância.

NOTA DE VALIDADE (§104/C): modelo de comunicação, não afirma norma, prazo nem canal oficial; o rito de recolhimento/comunicação da jurisdição declarada fica a conferir na norma registrada no monitor/fontes antes de afirmar prazo ou canal — sem essa conferência, comunicar só fato confirmado e medida já tomada, sem prometer rito nem resultado.', array['1b59e19638500cdf89f33ad7b97fcfad']::text[]),
  ('plano-biosseguridade-granja', 'PLANO DE BIOSSEGURIDADE — {{nome}}
Espécie/finalidade: [aves corte/postura/reprodução · suínos reprodução/creche/terminação] · RT: {{responsavel_tecnico}} — {{crmv}} · Versão/data: [__] {{data}}

JURISDIÇÃO (declarar antes de usar — §104/C)
Jurisdição/programa desta granja: [serviço veterinário oficial competente (esfera/UF ____) · programa oficial aplicável ____ · esquema privado de auditoria ____ — declarar o que se aplica, com registro/certificado nº ____, ou N.A. fundamentado]. Critério de esquema privado não é exigência oficial, e exigência oficial só se cobra na espécie, finalidade e jurisdição declaradas; norma de outra espécie/finalidade não se presume.

1. PERÍMETRO E ACESSO
• Cerca e portaria, registro de visitas/veículos, barreira sanitária (troca de roupa/calçado, banho quando aplicável), proibição de contato com outras granjas/aves de fundo de quintal pela equipe.
• Fluxo limpo × sujo desenhado; equipamentos exclusivos por galpão/fase.

2. ANIMAIS E REPOSIÇÃO
• Origem certificada/registrada, quarentena e exames de reposição, tudo-dentro/tudo-fora por galpão quando aplicável, vazio sanitário registrado entre lotes.
• Mortalidade diária registrada e destino de carcaças (compostagem/incineração) sem acesso de animais.

3. ÁGUA, RAÇÃO E INSUMOS
• Água tratada e monitorada, linhas higienizadas; ração de origem identificada, silos protegidos, sem resíduo alimentar proibido.
• Medicamentos/vacinas: estoque controlado, receita e registro por lote, carência antes de abate/coleta, nenhum antimicrobiano proibido.

4. PRAGAS E AMBIENTE
• Roedores, moscas, aves silvestres e animais domésticos: barreiras, iscas mapeadas e inspecionadas, telas, manejo de esterco/dejetos sem contaminar água.

5. SAÚDE E NOTIFICAÇÃO
• Monitoramento sanitário do programa oficial aplicável (ex.: Salmonella em aves), vacinação registrada, sinais de doença de notificação comunicados de imediato ao serviço oficial (IN MAPA 50/2013).
• Plano de contingência: quem avisa quem, isolamento do galpão, parada de movimentação até orientação oficial.

6. PESSOAS E REGISTROS
• Treinamento da equipe registrado; nenhum funcionário doente em contato com animais/alimento sem avaliação.
• Registros: acesso, mortalidade, vacinação, medicamentos, água, pragas, limpeza/desinfecção — arquivados e revisados pela RT.

NOTA DE VALIDADE (§77): estrutura das disciplinas Sanidade Avícola, Produção de Suínos e Bem-Estar da pós, reescrita. Exigências por espécie/finalidade: conferir a norma vigente do programa oficial aplicável (aves IN MAPA 56/2007; reprodutores suínos Portaria SDA/MAPA 1.358/2025) antes de aprovar — nenhum parâmetro numérico é afirmado aqui.', array['ee76c9d43d83c58f95d5aa5a53f437e6']::text[]),
  ('relatorio-auditoria-granja', 'RELATÓRIO DE AUDITORIA DE GRANJA — {{nome}}
Tipo: [aves · suínos · bem-estar · documental] · Data: {{data}} · Auditor(a)/RT: {{responsavel_tecnico}} — {{crmv}}
Escopo e critério: [programa/esquema/norma de referência e versão — estrutura genérica, sem reproduzir texto de esquema privado]

JURISDIÇÃO (declarar antes de usar — §104/C)
Jurisdição/programa desta granja: [serviço veterinário oficial competente (esfera/UF ____) · programa oficial aplicável ____ · esquema privado de auditoria ____ — declarar o que se aplica, com registro/certificado nº ____, ou N.A. fundamentado]. Critério de esquema privado não é exigência oficial, e exigência oficial só se cobra na espécie, finalidade e jurisdição declaradas; norma de outra espécie/finalidade não se presume.
Equipe e acompanhantes: [nomes/funções] · Lotes/galpões visitados: [___]

RESUMO
• Conformidade geral e principais riscos (sanitário, bem-estar, rastreabilidade, antimicrobianos).
• Achados críticos que exigem ação imediata: [listar ou "nenhum"].

ACHADOS (um por linha)
Nº | Área/galpão | Evidência observada | Critério | Classificação [crítica/maior/menor/observação] | Ação corretiva | Responsável | Prazo
[preencher; foto como evidência quando autorizada, sem dado pessoal desnecessário]

DOCUMENTOS CONFERIDOS
• Registro/certificação da granja, GTA e movimentação, origem de animais/sêmen/ração, água (laudo), vacinação, medicamentos/carência, monitoramento oficial, mortalidade e destino de carcaças, treinamento da equipe.

BEM-ESTAR (indicadores observados no animal)
• Lotação, cama/piso, ventilação, acesso a água/ração, lesões, claudicação, comportamento, manejo pré-abate/transporte quando aplicável.

CONCLUSÃO E ACOMPANHAMENTO
• Parecer: [apto / apto com plano de ação / não apto até correção dos críticos].
• Plano de ação com prazos e verificação de eficácia agendada: [data].
Assinaturas: auditor(a) / responsável pela granja.

NOTA (§77): estrutura das disciplinas de sanidade/BEA da pós e da prática de auditoria; classificação de achados é critério do auditor/programa, não norma afirmada. Versão em inglês para auditoria internacional: traduzir mantendo evidências e prazos.

NOTA DE VALIDADE (§104/C): critério deste relatório é o programa/esquema/norma declarado no escopo, com versão; esquema privado não vira exigência oficial, e norma oficial só fundamenta achado com fonte oficial registrada no monitor/fontes conferida na redação vigente, para a espécie, finalidade e jurisdição declaradas.', array['addf5597afdf6afc52ab77031165c073']::text[]),
  ('visita-tecnica-consultiva', 'VISITA TÉCNICA CONSULTIVA — {{nome}} · {{data}}
RT/consultora: {{responsavel_tecnico}} — {{crmv}} · Objetivo combinado: [___]

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência.

ANTES
• Revisar histórico: visitas, NCs abertas, indicadores, documentos vencendo, combinados anteriores.
• Combinar objetivo, tempo, quem participa e o que será entregue depois (relatório/plano).

DURANTE — ESCUTA E OBSERVAÇÃO
• Começar pelo problema do cliente/produtor: o que mais preocupa, o que já tentou, o que funciona.
• Observar processo e pessoas antes de prescrever; registrar evidências (foto só com autorização).
• Separar fato, interpretação e recomendação; priorizar com o cliente (impacto × esforço — matriz GUT quando ajudar).

FECHAMENTO NA VISITA
• Devolver os 3 pontos principais em linguagem simples, com o porquê de cada um.
• Combinar ações: o quê, quem, até quando, como saberemos que funcionou (indicador).
• Agendar retorno/verificação; deixar canal aberto para dúvida entre visitas.

DEPOIS
• Relatório curto enviado em [prazo combinado]: achados, combinados, prazos e próximo passo.
• Registrar no sistema e acompanhar o plano de ação; reconhecer avanço na visita seguinte.

NOTA (§77): roteiro a partir do MBA Liderança e Extensão Rural (ATER participativa, andragogia, comunicação), palavras próprias. Extensão não é fiscalização: orientar e construir com o produtor, sem substituir a autoridade sanitária.

NOTA DE VALIDADE (§104/C): roteiro consultivo, não é fiscalização e não afirma norma, limite nem prazo; recomendação só vira NC/exigência com a norma da jurisdição declarada conferida na fonte oficial registrada no monitor/fontes. Sem essa fonte, registrar como orientação combinada.', array['ac5ee899799fd679056c478a7688447c']::text[]),
  ('reuniao-feedback-ata', 'REUNIÃO E FEEDBACK — {{nome}} · {{data}}
Participantes: [nomes/funções] · Condução: {{responsavel_tecnico}} — {{crmv}}

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência.

PAUTA (enviar antes)
1. Objetivo da reunião em uma frase. 2. Indicadores/resultados do período. 3. Pendências e NCs. 4. Decisões necessárias. 5. Combinados e prazos.

FEEDBACK (fato → impacto → pedido)
• Descrever o fato observável, sem rótulo na pessoa; dizer o impacto no processo/qualidade; pedir a mudança concreta e ouvir a outra parte.
• Reconhecer acerto específico com a mesma precisão da correção.
• Conflito: separar pessoa de problema, voltar ao critério (norma, POP, combinado) e registrar a decisão.

ATA
Decisão/combinado | Responsável | Prazo | Como verificar
[preencher uma linha por item; item sem dono e prazo não é combinado]
Próxima reunião/verificação: [data] · Ata enviada a: [lista] em [data].

NOTA (§77): estrutura do MBA (comunicação, feedback/feedforward, gestão de equipes), palavras próprias.

NOTA DE VALIDADE (§104/C): ata não cria exigência nem afirma norma; decisão que citar norma, limite ou prazo registra a fonte oficial registrada no monitor/fontes e a jurisdição declarada, conferidas na redação vigente. Combinado sem essa fonte é combinado interno, não obrigação normativa.', array['13da229f5809977ad2556115ed071a98']::text[]),
  ('matriz-riscos-estabelecimento', 'MATRIZ DE RISCOS — {{nome}} · {{data}} · RT: {{responsavel_tecnico}} — {{crmv}}

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência.

COMO USAR: listar riscos reais do estabelecimento, pontuar probabilidade e impacto (1–5), priorizar pelo produto e ligar cada risco alto a controle, responsável e revisão. Risco sem dono não está gerenciado.

Risco | Categoria | Prob. | Impacto | Nível | Controle existente | Ação adicional | Responsável | Revisão
[ex.: falha de câmara fria em fim de semana | operacional | 3 | 5 | 15 | alarme | gerador/plantão | ___ | ___]
Categorias: sanitário/alimento, animal (doença/mortalidade), operacional, pessoas, fornecedor, mercado/preço, clima, regulatório, financeiro, imagem/crise, dados/LGPD.

RISCOS QUE QUASE SEMPRE ENTRAM
• Temperatura fora do limite sem detecção; manipulador doente; água contaminada; praga; fornecedor único; lote sem rastreabilidade; documento/licença vencendo; doença de notificação na região; falta de energia; reclamação/surto; funcionário-chave ausente.

REVISÃO: trimestral e a cada mudança de processo, produto, fornecedor ou norma; registrar versão e o que mudou.

NOTA (§77): taxonomia de riscos do MBA (gestão de riscos no agro) aplicada ao estabelecimento de alimentos, palavras próprias; pontuação é ferramenta de priorização, não exigência normativa.

NOTA DE VALIDADE (§104/C): pontuação probabilidade × impacto é ferramenta de priorização, não exigência normativa; risco regulatório só entra como obrigação com a norma da jurisdição declarada conferida na fonte oficial registrada no monitor/fontes e na redação vigente.', array['ffc299ccd97b9442f5bb4ce98456f08c']::text[]),
  ('plano-treinamento-equipe', 'PLANO DE TREINAMENTO DA EQUIPE — {{nome}} · {{data}}
Responsável: {{responsavel_tecnico}} — {{crmv}} · Público: [funções/turnos]

JURISDIÇÃO (declarar antes de usar — §104/C)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI, e exigência de vigilância/Anvisa não se presume para POA sob inspeção — cada item, limite e prazo deste documento vale na jurisdição declarada; onde a norma citada for de outra jurisdição, trocar pela aplicável ou marcar como pendente de conferência.

DIAGNÓSTICO
• Lacunas observadas (visita, NCs, reclamações, rotatividade) e competências exigidas por função.
• Obrigações aplicáveis conferidas na norma vigente (ex.: manipuladores de serviços de alimentação, Portaria SES-RS 799/2023 — carga horária mínima no texto vigente).

TRILHA (uma linha por tema)
Tema | Público | Carga horária | Formato | Quando | Como avaliar | Registro
[BPF e higiene | manipuladores | __h | prático no setor | __ | observação + quiz | lista de presença]
Temas típicos: BPF/POPs do estabelecimento, alergênicos, temperatura e registros, rastreabilidade/recolhimento, bem-estar animal (granja/abate), biosseguridade, atendimento e comunicação.

EXECUÇÃO
• Treinar no posto de trabalho sempre que possível (adulto aprende fazendo); material curto e visual; linguagem da equipe.
• Integração de funcionário novo antes de manipular; reciclagem programada e após NC relevante.

EVIDÊNCIA E EFICÁCIA
• Lista de presença assinada, conteúdo e carga horária arquivados; certificado quando contratado.
• Eficácia: observar a prática depois (checklist de visita) e comparar NCs antes/depois — presença não é aprendizagem.

NOTA (§77): estrutura do MBA (gestão de pessoas, andragogia) + disciplinas de qualidade/sanidade/BEA, palavras próprias.

NOTA DE VALIDADE (§104/C): obrigação de treinamento citada neste plano (manipuladores de serviços de alimentação, Portaria SES-RS 799/2023) consta conferida em fonte oficial registrada em 12/12/2026 no monitor/fontes (migração 052 preparada e ainda não aplicada — conferir o status no monitor e a carga horária no texto vigente antes de cobrar). Fora do RS ou de serviço de alimentação, trocar pela norma da jurisdição declarada; nenhuma carga horária é afirmada neste modelo.', array['85cb04fb60f2e8d4741cf8ba6cebb6ca']::text[]),
  ('defesa-auto-infracao', 'DEFESA EM AUTO DE INFRAÇÃO — {{nome}} · {{data}}
Responsável: {{responsavel_tecnico}} — {{crmv}} · Órgão autuante: [____] · Auto nº [____] · Data/hora do recebimento: [____]

JURISDIÇÃO (declarar antes de usar — §104/C)
Órgão autuante e esfera: [federal ____ · estadual ____ · municipal ____], fundamento legal citado no auto: [____], canal oficial de protocolo: [____]. Prazo, recurso e efeito só valem os do auto e da norma desse órgão, conferidos na fonte oficial — regra de outro órgão (MAPA, Anvisa/vigilância, SIM/SIE) não se presume para este auto.

RECEBIMENTO (mesmo dia)
• Conferir: órgão, fundamento legal citado, fato descrito, local/data, prazo de defesa impresso no auto e canal de protocolo. Prazo é o do auto e da norma do órgão — conferir na fonte oficial, nunca de memória.
• Fotografar/escanear o auto e anexos; registrar quem recebeu e quando; guardar prova de ciência.
• Não assinar concordância com o fato: ciência de recebimento não é confissão. Se houver campo de manifestação imediata, registrar só o necessário e reservar a defesa.
• Avisar a RT e o responsável legal no mesmo dia; abrir registro com alerta de prazo (metade do prazo e 2 dias antes).

ANÁLISE
• Fato × norma: o dispositivo citado estava vigente na data do fato? Revogação e norma posterior mais benéfica se conferem na fonte oficial com data.
• Evidência: registros de monitoramento, calibração, treinamento, notas e fotos do período — juntar só o que prova o ponto, com índice.
• Correção imediata do fato (se procedente) com registro de ação corretiva e verificação de eficácia: corrigir não é confessar, é demonstrar boa-fé e controle.

DEFESA (estrutura)
1. Identificação do autuado e do auto. 2. Síntese do fato imputado. 3. Mérito: por que o fato não ocorreu, não configura infração ou já foi corrigido — com documentos numerados. 4. Pedido: arquivamento ou, subsidiariamente, conversão/redução conforme a norma do órgão [conferir]. 5. Provas anexas listadas.

PROTOCOLO E ACOMPANHAMENTO
• Protocolar dentro do prazo pelo canal oficial e guardar comprovante. • Registrar decisão, recurso cabível e prazo novo. • Fechar com lição: causa raiz e mudança de POP/registro para não repetir.

Nota: roteiro de organização, não parecer jurídico. Prazo, recurso e efeito suspensivo variam por órgão (MAPA, Anvisa/vigilância, SIM/SIE) e se conferem na norma vigente de cada um antes de protocolar.

NOTA DE VALIDADE (§104/C): roteiro de organização, não parecer jurídico. Prazo de defesa, recurso e efeito suspensivo ficam a conferir no auto e na norma do órgão autuante, na fonte oficial registrada — sem essa conferência, item em quarentena: não protocolar por prazo presumido nem afirmar recurso cabível.', array['75f335c832412dc0d06b4922e8b62af3']::text[]),
  ('dossie-grsc-granja', 'DOSSIÊ GRSC — {{nome}} · {{data}}
Responsável: {{responsavel_tecnico}} — {{crmv}} · Granja: [____] · Certificado nº [____] validade [____]

JURISDIÇÃO (declarar antes de usar — §104/C)
Jurisdição/programa desta granja: [serviço veterinário oficial competente (esfera/UF ____) · programa oficial aplicável ____ · esquema privado de auditoria ____ — declarar o que se aplica, com registro/certificado nº ____, ou N.A. fundamentado]. Critério de esquema privado não é exigência oficial, e exigência oficial só se cobra na espécie, finalidade e jurisdição declaradas; norma de outra espécie/finalidade não se presume.

BASE
• Portaria SDA/MAPA nº 1.358/2025 (certificação de granjas de reprodutores suínos — GRSC), vigente no monitor com fonte conferida; transição e prazos se conferem no texto oficial vigente antes de cobrar.
• Este dossiê organiza evidência para a certificação oficial: o sistema registra e alerta, não emite certificado.

DOCUMENTAL
• Plano de biosseguridade vigente e assinado; ART do responsável; laudo de água dentro da validade exigida [conferir prazo no texto oficial] com alerta de vencimento.
• Plano de contingência, procedimento de eutanásia, programa de vacinação e registro de antimicrobianos por lote (produto, princípio ativo, motivo, responsável, carência e liberação calculada — o sistema não sugere dose).
• Limpeza e desinfecção (produtos, diluição, tempo de contato), controle de pragas, destino de carcaças e dejetos.
• Indicadores: mortalidade, descarte, positividade de monitoramentos — com fonte e período.

IN LOCO
• Vestiário com separação área limpa/suja e fluxo de pessoas; desinfecção de materiais que entram; quarentena e origem dos reprodutores.
• Cercamento, controle de veículos e visitantes com registro entrada/saída; barreiras sanitárias funcionando, não só instaladas.
• Água: fonte protegida, reservatório limpo e identificado; ração armazenada sem acesso de pragas.

FECHAMENTO
• Achados por severidade com prazo e responsável; o que é requisito da norma vigente × boa prática — nunca misturar os dois na cobrança.
• Validade do certificado e próxima auditoria no calendário de alertas do cliente.

NOTA DE VALIDADE (§104/C): a Portaria SDA/MAPA nº 1.358/2025 citada na base consta vigente no monitor com fonte oficial conferida em 11/12/2026 (monitor/fontes); transição, prazos e validade do certificado se conferem no texto oficial vigente antes de cobrar. Este dossiê organiza evidência e não emite certificado.', array['b44595156bf594737fb9fa28f58864eb']::text[])
) as v(id, corpo_novo, md5_antigos)
where m.id = v.id
  and md5(coalesce(m.corpo, '')) = any (v.md5_antigos);

commit;

-- Verificação (rodar depois, só leitura):
--   select count(*) as modelos_104c,
--          count(*) filter (where corpo like '%JURISDIÇÃO (declarar antes de usar — §104/C)%') as com_jurisdicao_104c,
--          count(*) filter (where corpo like '%NOTA DE VALIDADE (§104/C)%') as com_nota_104c
--     from public.modelos
--    where id in ('relatorio-visita-rt-aprimorado', 'relatorio-visita-rt-padrao', 'checklist-diagnostico-estrategico', 'guia-implantacao-bpf', 'indice-mestre-formularios-f01-f22', 'contrato-rt-mensal', 'proposta-servicos', 'contrato-futura-rt', 'contrato-curso-projeto', 'termo-confidencialidade-nda', 'ficha-identificacao-estabelecimento', 'clausula-consentimento-lgpd', 'protocolo-surto-dta', 'comunicacao-crise-alimento', 'plano-biosseguridade-granja', 'relatorio-auditoria-granja', 'visita-tecnica-consultiva', 'reuniao-feedback-ata', 'matriz-riscos-estabelecimento', 'plano-treinamento-equipe', 'defesa-auto-infracao', 'dossie-grsc-granja');
--   -- esperado: modelos_104c = 22, com_jurisdicao_104c = 22,
--   -- com_nota_104c = 16. Menos que isso = corpo editado/divergente
--   -- no banco (guarda md5) — listar os ids sem o bloco e mesclar à mão:
--   select id from public.modelos
--    where id in ('relatorio-visita-rt-aprimorado', 'relatorio-visita-rt-padrao', 'checklist-diagnostico-estrategico', 'guia-implantacao-bpf', 'indice-mestre-formularios-f01-f22', 'contrato-rt-mensal', 'proposta-servicos', 'contrato-futura-rt', 'contrato-curso-projeto', 'termo-confidencialidade-nda', 'ficha-identificacao-estabelecimento', 'clausula-consentimento-lgpd', 'protocolo-surto-dta', 'comunicacao-crise-alimento', 'plano-biosseguridade-granja', 'relatorio-auditoria-granja', 'visita-tecnica-consultiva', 'reuniao-feedback-ata', 'matriz-riscos-estabelecimento', 'plano-treinamento-equipe', 'defesa-auto-infracao', 'dossie-grsc-granja')
--      and coalesce(corpo, '') not like '%§104/C%';
