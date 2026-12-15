// GERADO POR SCRIPT — não editar à mão.
// Fonte única de verdade: scripts/perigos/perigos-v1.json
// (curado nas ondas §64/§65/§90; relatórios em
// ~/workspace/por-tras-do-alimento-simulacao/perigos-64/ e perigos-65/).
// Regenere com: python3 scripts/perigos/gerar-049.py
// Onda §90 — biblioteca de perigos: 95 fichas com
// evidência científica/fontes oficiais verificáveis.
import type { Perigo } from '../types/domain';

export const DEMO_PERIGOS: Perigo[] = [
  {
    "id": "alergenico-peixe-crustaceos",
    "nome": "Alergênicos intrínsecos: peixes e crustáceos",
    "categoria": "alergenico",
    "ondeAparece": "Proteínas alergênicas do próprio produto (parvalbumina em peixes; tropomiosina em crustáceos/moluscos), inclusive em derivados e em produto a granel sem identificação clara no balcão.",
    "setores": [
      "beneficiamento",
      "embalagem",
      "rotulagem",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Identificação inequívoca de espécie e alergênico no rótulo e na etiqueta de balcão/granel; Separar utensílios e superfícies entre peixe, crustáceo e outros alimentos ou higienizar de forma validada entre usos; Controlar retrabalho e mistura de espécies; lote misto só com declaração correspondente; Treinar atendimento para não afirmar 'sem alergênico' com base só em cocção/lavagem; Procedimento de reclamação e recolhimento por erro de rotulagem.",
    "referenciasCientificas": [
      {
        "autores": "Hajeb, P.; Selamat, J.",
        "ano": 2012,
        "titulo": "A contemporary review of seafood allergy",
        "fonte": "Clinical Reviews in Allergy & Immunology",
        "url": "https://doi.org/10.1007/s12016-011-8284-9",
        "achadoResumo": "Peixes e mariscos estão entre os alimentos do mar que mais causam reações alérgicas, de síndrome oral a anafilaxia; alérgenos maiores identificados: parvalbumina em peixes e tropomiosina em mariscos."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "peixe-fresco",
      "camarao-fresco",
      "lagosta-fresca",
      "molusco-cefalopode-fresco"
    ],
    "pacTemas": [
      "Gestão de alergênicos",
      "Rotulagem",
      "PSO"
    ],
    "observacao": "Sem limite numérico: alergênico intrínseco se controla por identificação/declaração e prevenção de contato cruzado. Texto oficial da RDC ANVISA 727/2022 (arts. 13-14 e Anexo III: crustáceos e peixes) não foi aberto em fonte oficial nesta coleta — confirmar redação vigente antes de padronizar etiqueta; ver a_conferir. Sulfito NÃO é alergênico do Anexo III no Brasil hoje: cobrar declaração como aditivo (art.12), não advertência ALÉRGICOS. Gergelim e moluscos também não estão no Anexo III vigente.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "alergenicos-contato-cruzado",
    "nome": "Alérgenos não declarados por contato cruzado (amendoim, castanhas, trigo/glúten, soja, leite, ovo)",
    "categoria": "alergenico",
    "ondeAparece": "Linhas/utensílios compartilhados, reprocesso, poeira de farinha/amendoim, troca de receita sem troca de rótulo; risco maior em panificação/confeitaria e a granel. Granel compartilhando concha/recipiente, fatiador usado para queijo/embutido/pão, padaria com trigo/leite/ovo/amendoim e balcão onde peixe/crustáceo contata outros alimentos sem declaração.",
    "setores": [
      "producao",
      "embalagem",
      "rotulagem",
      "venda a granel",
      "granel",
      "fatiamento",
      "padaria",
      "peixaria",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Programa de Controle de Alergênicos; sequenciamento de produção; limpeza validada/verificada (swab de proteína/alérgeno); segregação de ingredientes; revisão de rótulo a cada mudança de formulação/fornecedor; advertência 'pode conter' só com base no programa. Conchas, pinças e recipientes dedicados por produto no granel, com etiqueta de alergênico visível; Sequência de fatiamento e higienização entre produtos com alergênicos diferentes, registrada; Separação física de amendoim/castanhas a granel de outros grãos e farinhas; Não repor granel misturando lote novo sobre remanescente sem identificação; Equipe capaz de informar ingredientes/alergênicos do fracionado ou encaminhar para responsável, sem improviso.",
    "referenciasCientificas": [
      {
        "autores": "Jackson LS et al.",
        "ano": 2008,
        "titulo": "Cleaning and Other Control and Validation Strategies To Prevent Allergen Cross-Contact in Food-Processing Operations",
        "fonte": "Journal of Food Protection 71(2):445-458",
        "url": "https://www.charm.com/wp-content/uploads/2018/06/EX-0191.pdf",
        "achadoResumo": "Revisão: alérgenos não declarados entram por contato cruzado em equipamentos compartilhados; limpeza é ponto crítico e faltava consenso de validação/verificação — exige protocolo próprio validado."
      },
      {
        "autores": "Decastelli, L. et al.",
        "ano": 2012,
        "titulo": "Undeclared allergenic ingredients in foods from animal origin: survey of an Italian region's food market, 2007-2009",
        "fonte": "Food Additives & Contaminants: Part B",
        "url": "https://pubmed.ncbi.nlm.nih.gov/24779780/",
        "achadoResumo": "Em 723 amostras de alimentos de origem animal no mercado italiano, positivos para alergênicos não declarados variaram de 1,8% a 6,8% ao longo de três anos."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC nº 727/2022 — rotulagem de alimentos embalados (arts. 13-16 e Anexo III)",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=RDC&numeroAto=00000727&seqAto=002&valorAno=2022&orgao=RDC/DC/ANVISA/MS&codTipo=&desItem=&desItemFim=&cod_menu=9434&cod_modulo=310&pesquisa=true",
        "uso": "Advertências ALÉRGICOS: CONTÉM/PODE CONTER; 'pode conter' exige Programa de Controle de Alergênicos"
      }
    ],
    "areas": [
      "transversal",
      "mercado",
      "panificacao",
      "refeicoes_prontas",
      "pescado"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Gestão de alergênicos",
      "Rotulagem",
      "PPHO"
    ],
    "observacao": "Genealogia: RDC 26/2015 (alergênicos) revogada/consolidada na RDC 727/2022 (art. 40), sem alteração de mérito segundo ANVISA (2025). Sem limiar legal brasileiro de 'isento' verificado — não usar limiares estrangeiros como limite BR. Sem limite numérico brasileiro registrado. Declaração 'pode conter' e lista de alergênicos da RDC 727/2022 a confirmar no texto oficial vigente — ver a_conferir. Sulfito NÃO é alergênico do Anexo III no Brasil hoje: cobrar declaração como aditivo (art.12), não advertência ALÉRGICOS. Gergelim e moluscos também não estão no Anexo III vigente. NÃO gravar 10 mg/kg como limite/dever de declaração: é proposta em diálogo setorial. Registrar só como tendência regulatória (Codex) na observação, com data.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "biotoxinas-marinhas",
    "nome": "Biotoxinas marinhas em moluscos bivalves",
    "categoria": "quimico",
    "ondeAparece": "Moluscos bivalves que acumulam toxinas de algas (grupos do ácido ocadaico, saxitoxina, ácido domoico, azaspiracida); cocção doméstica não é controle confiável para o varejo/beneficiamento.",
    "setores": [
      "recepcao",
      "beneficiamento",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Equivalente de saxitoxina (eq-STX.2HCL) — partes comestíveis de moluscos bivalves",
        "limite": "0,8",
        "unidade": "mg/kg",
        "normaSlug": "portaria-sda-mapa-884-2023",
        "norma": "Portaria SDA/MAPA nº 884/2023 (MoluBiS)",
        "artigo": "Art. 48, I (água doce: só este limite, §1º)",
        "fonteUrl": "https://www.defesa.agricultura.sp.gov.br/legislacoes/portaria-sda-mapa-884-de-06-09-2023,1904.html",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN Interministerial MPA/MAPA 7/2012 (PNCMB) + Portarias MPA 204/2012, 175/2013, SDA 48/2016 -> Portaria SDA/MAPA 884/2023 (MoluBiS), art. 97 revoga a IN 7/2012 e a Portaria 204/2012 (demais incisos no texto). Sem modificação vigente segundo a página oficial estadual que reproduz o texto."
      },
      {
        "parametro": "Equivalente ao ácido ocadáico (eq-AO) — partes comestíveis de moluscos bivalves",
        "limite": "0,16",
        "unidade": "mg/kg",
        "normaSlug": "portaria-sda-mapa-884-2023",
        "norma": "Portaria SDA/MAPA nº 884/2023 (MoluBiS)",
        "artigo": "Art. 48, II",
        "fonteUrl": "https://www.defesa.agricultura.sp.gov.br/legislacoes/portaria-sda-mapa-884-de-06-09-2023,1904.html",
        "verificadoEm": "2026-12-11",
        "genealogia": "Idem item anterior."
      },
      {
        "parametro": "Ácido domóico (AD) — partes comestíveis de moluscos bivalves",
        "limite": "20",
        "unidade": "mg/kg",
        "normaSlug": "portaria-sda-mapa-884-2023",
        "norma": "Portaria SDA/MAPA nº 884/2023 (MoluBiS)",
        "artigo": "Art. 48, III",
        "fonteUrl": "https://www.defesa.agricultura.sp.gov.br/legislacoes/portaria-sda-mapa-884-de-06-09-2023,1904.html",
        "verificadoEm": "2026-12-11",
        "genealogia": "Idem."
      },
      {
        "parametro": "Equivalente aos azaspirácidos (eq-AZP) — partes comestíveis de moluscos bivalves",
        "limite": "0,16",
        "unidade": "mg/kg",
        "normaSlug": "portaria-sda-mapa-884-2023",
        "norma": "Portaria SDA/MAPA nº 884/2023 (MoluBiS)",
        "artigo": "Art. 48, IV",
        "fonteUrl": "https://www.defesa.agricultura.sp.gov.br/legislacoes/portaria-sda-mapa-884-de-06-09-2023,1904.html",
        "verificadoEm": "2026-12-11",
        "genealogia": "Idem."
      },
      {
        "parametro": "Benzo(a)pireno — partes comestíveis de moluscos bivalves",
        "limite": "5",
        "unidade": "mcg/kg",
        "normaSlug": "portaria-sda-mapa-884-2023",
        "norma": "Portaria SDA/MAPA nº 884/2023 (MoluBiS)",
        "artigo": "Art. 51, I",
        "fonteUrl": "https://www.defesa.agricultura.sp.gov.br/legislacoes/portaria-sda-mapa-884-de-06-09-2023,1904.html",
        "verificadoEm": "2026-12-11",
        "genealogia": "Idem."
      },
      {
        "parametro": "Soma benzo(a)pireno+benzo(a)antraceno+benzo(b)fluoranteno+criseno — moluscos bivalves",
        "limite": "30",
        "unidade": "mcg/kg",
        "normaSlug": "portaria-sda-mapa-884-2023",
        "norma": "Portaria SDA/MAPA nº 884/2023 (MoluBiS)",
        "artigo": "Art. 51, II",
        "fonteUrl": "https://www.defesa.agricultura.sp.gov.br/legislacoes/portaria-sda-mapa-884-de-06-09-2023,1904.html",
        "verificadoEm": "2026-12-11",
        "genealogia": "Idem."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Comprar somente de área/fornecedor com controle oficial e documentação de origem por lote; Não misturar lotes de origens/datas diferentes no balcão; manter identificação até a venda; Suspender venda e segregar lote diante de alerta oficial de área de coleta; Não usar teste sensorial/aparência como liberação de molusco; Registro de fornecedor, data de coleta/recepção e destino para recolhimento rápido.",
    "referenciasCientificas": [
      {
        "autores": "EFSA Panel on Contaminants in the Food Chain (CONTAM)",
        "ano": 2009,
        "titulo": "Marine biotoxins in shellfish — Summary on regulated marine biotoxins",
        "fonte": "EFSA Journal",
        "url": "https://www.efsa.europa.eu/en/press/news/contam090826",
        "achadoResumo": "EFSA concluiu que consumidores de moluscos com toxinas dos grupos ácido ocadaico, azaspiracida, saxitoxina ou ácido domoico poderiam estar em risco mesmo em porções menores que a porção grande de referência (400 g), e questionou a sensibilidade do bioensaio em camundongo."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Decreto nº 9.013/2017 (RIISPOA), texto consolidado no Planalto",
        "orgao": "Presidência da República / MAPA",
        "ano": 2017,
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "uso": "Controles de pescado: histamina, biotoxinas e parasitas (art. 209); frescor pH/BVT (art. 211); congelamento antiparasitário (art. 216). Alterado pelo Decreto nº 10.468/2020 nos trechos indicados no texto consolidado."
      },
      {
        "titulo": "Portaria SDA/MAPA nº 884, de 06/09/2023 — Programa Nacional de Moluscos Bivalves Seguros (MoluBiS), texto integral reproduzido pela Defesa Agropecuária de SP",
        "orgao": "MAPA/SDA via defesa.agricultura.sp.gov.br",
        "ano": 2023,
        "url": "https://www.defesa.agricultura.sp.gov.br/legislacoes/portaria-sda-mapa-884-de-06-09-2023,1904.html",
        "uso": "Arts. 48 e 51 (limites), 52-57 (situação de retirada), 97 (revoga IN 7/2012 e Portaria 204/2012). 'Não possui nenhuma modificação vigente' na página."
      },
      {
        "titulo": "Programa Nacional de Moluscos Bivalves Seguros é implementado (notícia oficial)",
        "orgao": "MAPA (gov.br)",
        "ano": 2023,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/noticias/2023/programa-nacional-de-moluscos-bivalves-seguros-e-implementado",
        "uso": "Substitui o PNCMB/2012 e consolida IN 7/2012 e portarias anteriores; amplia escopo p/ metais pesados e HPA."
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Rastreabilidade e Recall",
      "Controle de Matéria-Prima e Embalagens"
    ],
    "observacao": "RIISPOA art. 209, IV exige controle de biotoxinas, mas nenhum limite numérico brasileiro por toxina foi confirmado em fonte oficial aberta nesta coleta — ver a_conferir (programa oficial de monitoramento de moluscos bivalves). Sem limite BR próprio nesta portaria para yessotoxinas/brevetoxinas (citadas na definição de ficotoxinas, art. 3º, XII; art. 48, §2º prevê norma complementar futura) — não importar limite europeu. Resultado acima do limite = retirada proibida (art. 55, II), retorno após 2 resultados conformes consecutivos com intervalo mínimo de 72h (§1º). Depuração/afinação tratam microbiologia, não destroem ficotoxina termoestável. Fora do processo atual da Balbinotti (só reembalagem de filé de tilápia congelado): manter na biblioteca, despriorizar p/ este perfil até mudança de mix.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "clostridium-botulinum-defumado",
    "nome": "Clostridium botulinum (toxina) em pescado defumado/embalado a vácuo refrigerado",
    "categoria": "biologico",
    "ondeAparece": "Pescado defumado a quente/frio e produtos refrigerados de longa vida útil em embalagem com pouco oxigênio, quando formulação, processo térmico e temperatura de armazenamento não são validados em conjunto.",
    "setores": [
      "defumacao",
      "embalagem",
      "armazenamento",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Validar o conjunto processo térmico + sal/formulação + temperatura + vida útil, sem extrapolar de outro produto; Monitoramento contínuo de temperatura na câmara, transporte e balcão, com alarme e ação para desvio; Vida útil conservadora e instrução clara de conservação no rótulo; Não aceitar lote com embalagem estufada/violada ou histórico de abuso de temperatura para 'reaproveitamento'; Plano de recolhimento rastreável por lote.",
    "referenciasCientificas": [
      {
        "autores": "Korkeala, H. et al.",
        "ano": 1998,
        "titulo": "Type E botulism associated with vacuum-packaged hot-smoked whitefish",
        "fonte": "International Journal of Food Microbiology",
        "url": "https://doi.org/10.1016/s0168-1605(98)00080-4",
        "achadoResumo": "Relato de botulismo tipo E após peixe branco defumado a quente embalado a vácuo; autores recomendaram monitoramento de temperatura/indicadores tempo-temperatura do processamento ao consumo."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Decreto nº 9.013/2017 (RIISPOA), texto consolidado no Planalto",
        "orgao": "Presidência da República / MAPA",
        "ano": 2017,
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "uso": "Controles de pescado: histamina, biotoxinas e parasitas (art. 209); frescor pH/BVT (art. 211); congelamento antiparasitário (art. 216). Alterado pelo Decreto nº 10.468/2020 nos trechos indicados no texto consolidado."
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "pescado-em-semiconserva",
      "pate-de-pescado"
    ],
    "pacTemas": [
      "APPCC e processo",
      "Controle de Temperaturas",
      "Armazenamento e validade",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Perigo de baixa frequência e alta gravidade; sem limite legal numérico aplicável registrado. A relevância para a Balbinotti/Razia depende de haver defumado/vácuo refrigerado no mix — confirmar mix antes de priorizar. Fora do processo atual da Balbinotti (só reembalagem de filé de tilápia congelado): manter na biblioteca, despriorizar p/ este perfil até mudança de mix. Anotação de aula da RT (graduação IFFar; validade conferida na §67): esporo + anaerobiose + baixa acidez é a combinação do botulismo: a embalagem a vácuo (oxigênio reduzido) cria o ambiente — a defumação a frio não destrói esporos — e o controle é formulação (sal/nitrito), temperatura e prazo — nunca o aspecto do produto.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "espinhas-corpos-estranhos-pescado",
    "nome": "Espinhas e corpos estranhos em filé/produto de pescado",
    "categoria": "fisico",
    "ondeAparece": "Espinhas remanescentes em filé declarado sem espinhas/desfiado, fragmentos de concha, anzol/metal e plástico de embalagem incorporados no beneficiamento ou no fracionamento do varejo.",
    "setores": [
      "filetagem",
      "beneficiamento",
      "embalagem",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Espinhas em peixe salgado/salgado seco com declaração de ausência de espinhas ou forma desfiado",
        "limite": "Ausência de mais de 1 espinha por kg com dimensão ≥10 mm de comprimento ou ≥1 mm de diâmetro",
        "unidade": "espinhas/kg; mm",
        "normaSlug": "in-mapa-1-2019",
        "norma": "Instrução Normativa MAPA nº 1/2019",
        "artigo": "Art. 7º",
        "fonteUrl": "http://www.in.gov.br/materia/-/asset_publisher/Kujrw0TZC2Mb/content/id/59629991",
        "verificadoEm": "2026-12-11",
        "genealogia": "Critério restrito ao RTIQ do peixe salgado/salgado seco; não estender automaticamente a filé fresco/congelado de outra categoria."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Inspeção tátil/visual do filé e remoção de espinhas com critério de aceitação por lote; Manutenção e inspeção de facas, pinças, esteiras e embalagens; controle de itens quebráveis; Não declarar 'sem espinhas' sem processo e verificação que sustentem a alegação; Segregar lote com reclamação de corpo estranho e investigar origem antes de liberar o restante; Registro de reclamações por tipo de fragmento para tendência.",
    "referenciasCientificas": [
      {
        "autores": "Klein, A. et al.",
        "ano": 2019,
        "titulo": "Fish Bone Foreign Body: The Role of Imaging (Systematic Review)",
        "fonte": "International Archives of Otorhinolaryngology (SciELO)",
        "url": "https://www.scielo.br/j/iao/a/b6pPgg9N9CBwNCVNRnP5gYG/?format=pdf&lang=en",
        "achadoResumo": "Impactação de espinha de peixe é causa comum de procura a emergência; revisão discute localização orofaringe/esôfago por idade e papel da imagem."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Instrução Normativa nº 1, de 15 de janeiro de 2019 — RTIQ peixe salgado e peixe salgado seco",
        "orgao": "MAPA/SDA (DOU)",
        "ano": 2019,
        "url": "http://www.in.gov.br/materia/-/asset_publisher/Kujrw0TZC2Mb/content/id/59629991",
        "uso": "Art. 6º, XVI-XVII: corpos estranhos e parasitas detectáveis como defeitos; art. 7º: critério de espinhas."
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "peixe-salgado",
      "peixe-salgado-seco",
      "peixe-congelado"
    ],
    "pacTemas": [
      "Controle de Matéria-Prima e Embalagens",
      "Manutenção das Instalações e Equipamentos",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Limite de espinhas só para a categoria salgado/salgado seco. Para filé congelado, critérios da Portaria 1.712/2026 ficam em a_conferir. Pescado, carnes, ovos, leite e mel NÃO têm tolerância numérica própria na RDC 623: matéria de risco ou de falha de BP não prevista = desacordo (art.9º III), salvo areia 1,5% e ácaros 5/alíquota de 'alimentos em geral' e ácaros em queijo. Espinha/osso como defeito segue norma específica do produto (art.2º parágrafo único), mas fragmento de osso rígido ≥7 mm é matéria de risco.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "estafilococos-enterotoxina",
    "nome": "Estafilococos coagulase positiva e enterotoxina estafilocócica (manipulação e abuso de temperatura)",
    "categoria": "biologico",
    "ondeAparece": "Alimentos manipulados e mantidos fora de refrigeração (frios, saladas, pescado cozido/manipulado, produtos de padaria/confeitaria do mercado); enterotoxina pré-formada pode persistir após aquecimento.",
    "setores": [
      "manipulacao",
      "fatiamento",
      "padaria",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Enterotoxinas estafilocócicas — queijos, fundidos/requeijão, lácteos em pó, doce de leite, suplementos base láctea, prontos p/ consumo (n=5, c=0; método com detecção ≤1 ng/g)",
        "limite": "Ausência",
        "unidade": "ng/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 9b,9c,9e,9f,15a,22b; art.3º IV",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 161/2022; IN 313/2024 não alterou enterotoxinas"
      },
      {
        "parametro": "Estafilococos coagulase positiva — maioria das categorias cárneas/pescado/queijos/prontos (planos 5/1 ou 5/2; m=10², M=10³ UFC/g; exceções no texto da ficha)",
        "limite": "1000",
        "unidade": "UFC/g (M)",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 5d,6d,6e,6f,7a,7c,9b,9c,21,22b",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "Valores pós-IN 313/2024 nas categorias 5/6"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Excluir/afastar manipulador com lesão infectada ou sintomas conforme procedimento de saúde ocupacional; Tempo máximo de exposição sem refrigeração definido e cronometrado para produto manipulado; Refrigeração rápida e balcão frio monitorado; não 'reaproveitar' sobra exposta; Higiene de mãos e não tocar pronto para consumo com mão nua quando houver alternativa; Investigar surto/reclamação com retenção de amostra e registro de lote/turno.",
    "referenciasCientificas": [
      {
        "autores": "Schelin, J. et al.",
        "ano": 2011,
        "titulo": "The formation of Staphylococcus aureus enterotoxin in food environments and advances in risk assessment",
        "fonte": "Virulence (PMC)",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC3260550/",
        "achadoResumo": "S. aureus cresce e pode produzir enterotoxina em ampla variedade de alimentos (laticínios, misturas, carnes, ovos, bolos, sorvetes); EFSA 2009 apontou queijo e refeições mistas/bufê como principais veículos em surtos verificados por toxinas estafilocócicas."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "pate-de-pescado",
      "presunto-cozido"
    ],
    "pacTemas": [
      "Higiene, Treinamento e Saúde de Operários",
      "Controle de Temperaturas"
    ],
    "observacao": "Sem limite legal registrado: critério de estafilococos coagulase positiva/enterotoxina por categoria na IN ANVISA 161/2022 a confirmar em fonte oficial — ver a_conferir. Contagem alta de estafilococos não prova toxina e toxina persiste após morte da bactéria: nas categorias 9/15/22 o critério decisivo é a enterotoxina ausente. Empanados/moídas crus e semielaborados de pescado têm M=10⁴; lácteos em pó m=10/M=10²; gorduras m=5x10²/M=3x10³.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "fragmentos-fisicos-vidro-metal-plastico",
    "nome": "Fragmentos físicos cortantes/duros (vidro, metal, plástico rígido, pedra)",
    "categoria": "fisico",
    "ondeAparece": "Quebra de vidro/luminária, desgaste de peneira/lâmina, pedra em grãos, plástico de utensílio; lesão oral/dental e perfuração. Quebra de vidro próximo a alimentos expostos, lâminas/utensílios danificados, grampos, plástico duro de embalagem e manutenção sobre área de alimento no mercado/peixaria.",
    "setores": [
      "moagem",
      "peneiramento",
      "envase",
      "manutencao",
      "varejo",
      "fracionamento",
      "armazenamento"
    ],
    "limitesLegais": [
      {
        "parametro": "Areia ou cinzas insolúveis em ácido — alimentos em geral",
        "limite": "1.5",
        "unidade": "%",
        "normaSlug": "rdc-anvisa-623-2022",
        "norma": "RDC ANVISA nº 623/2022",
        "artigo": "Anexo I, grupo 7",
        "fonteUrl": "http://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=119&data=16/03/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Revoga RDC 14/2014 (art.11)"
      },
      {
        "parametro": "Ácaros mortos — alimentos em geral (alíquota do método AOAC/FDA)",
        "limite": "5",
        "unidade": "ácaros mortos/alíquota",
        "normaSlug": "rdc-anvisa-623-2022",
        "norma": "RDC ANVISA nº 623/2022",
        "artigo": "Anexo II",
        "fonteUrl": "http://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=119&data=16/03/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Revoga RDC 14/2014 (art.11)"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Política de vidro/plástico quebrável; peneiras e ímãs/detector de metais conforme processo; manutenção preventiva; inspeção de grãos; procedimento de quebra com segregação do lote. Procedimento de quebra de vidro: isolar área, descartar alimento exposto no raio definido e registrar ocorrência; Inventário de itens quebráveis sobre/ao lado de alimento exposto e proteção de luminárias; Inspeção de lâminas, fatiadores e utensílios antes do uso; retirar item danificado de circulação; Manutenção fora do horário/área de alimento exposto ou com barreira e limpeza posterior verificada; Não usar recipiente de vidro para granel acima de alimento aberto sem avaliação de risco.",
    "referenciasCientificas": [
      {
        "autores": "Payne K, O'Bryan CA, Marcy JA, Crandall PG",
        "ano": 2023,
        "titulo": "Detection and prevention of foreign material in food: A review",
        "fonte": "Heliyon 9(9):e19574",
        "url": "https://doi.org/10.1016/j.heliyon.2023.e19574",
        "achadoResumo": "Materiais estranhos responderam por cerca de 1 em 10 recalls em 20 anos; fragmentos de plástico foram a queixa mais comum e vidro é dos mais associados a lesão."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC nº 623/2022 — limites de tolerância para matérias estranhas (notícia oficial)",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2023/anvisa-revoga-medidas-preventivas-aplicadas-a-empresa-fugini",
        "uso": "Matérias indicativas de risco incluem fragmentos cortantes (vidro/metal) e de insetos vetores; RDC 623/2022 revisou a RDC 14/2014"
      }
    ],
    "areas": [
      "transversal",
      "mercado",
      "pescado",
      "graos_cereais",
      "panificacao"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Manutenção das Instalações e Equipamentos",
      "PPHO"
    ],
    "observacao": "Limites por grupo de alimento estão nos anexos da RDC 623/2022 e não foram transcritos sem leitura integral do DOU nesta frente — não gravar 'ausência' genérica como limite único (a_conferir anexo por produto). Sem limite legal numérico: controle é preventivo e por procedimento de ocorrência. Tamanho de fragmento de referência estrangeira não é registrado como limite brasileiro. Pescado, carnes, ovos, leite e mel NÃO têm tolerância numérica própria na RDC 623: matéria de risco ou de falha de BP não prevista = desacordo (art.9º III), salvo areia 1,5% e ácaros 5/alíquota de 'alimentos em geral' e ácaros em queijo. Espinha/osso como defeito segue norma específica do produto (art.2º parágrafo único), mas fragmento de osso rígido ≥7 mm é matéria de risco.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "histamina-pescado",
    "nome": "Histamina em peixes formadores (escombrotoxina)",
    "categoria": "quimico",
    "ondeAparece": "Peixes de famílias com alto teor de histidina quando há abuso de tempo-temperatura entre captura, desembarque, beneficiamento, transporte e exposição no varejo; também em peixe salgado/salgado seco dessas famílias.",
    "setores": [
      "recepcao",
      "beneficiamento",
      "armazenamento",
      "expedicao",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Histamina em peixe salgado e peixe salgado seco de espécies das famílias Carangidae, Gempylidae, Istiophoridae, Scombridae, Scombresocidae, Engraulidae, Clupeidae, Coryphaenidae e Pomatomidae (amostra composta de 9 unidades; nenhuma unidade >200 mg/kg)",
        "limite": "100 (média da composta); 200 (máximo por unidade)",
        "unidade": "mg/kg de tecido muscular",
        "normaSlug": "in-mapa-1-2019",
        "norma": "Instrução Normativa MAPA nº 1, de 15 de janeiro de 2019",
        "artigo": "Art. 9º, II",
        "fonteUrl": "http://www.in.gov.br/materia/-/asset_publisher/Kujrw0TZC2Mb/content/id/59629991",
        "verificadoEm": "2026-12-11",
        "genealogia": "RTIQ do peixe salgado/salgado seco sob o RIISPOA (Decreto 9.013/2017). Busca de revogação em 2026-12-11 não localizou ato revogador; vigência a reconfirmar no sistema oficial do MAPA antes de uso em laudo. Não confundir com a IN MAPA 21/2017 (peixe congelado), revogação pela Portaria SDA/MAPA 1.712/2026 a conferir, cujos limites não são usados aqui."
      },
      {
        "parametro": "Histamina — pescado cru/moído/semielaborado de espécies de alto teor de histidina (composta de 9 unidades; nenhuma unidade >200 mg/kg)",
        "limite": "100",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, categoria 7a/7c/7e",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 724/2022 art.5º; IN 161 revoga IN 60/2019; IN 313/2024 não alterou a categoria 7"
      },
      {
        "parametro": "Histamina — pescado salgado/salgado seco/anchovado/em salmoura (composta de 9 unidades; nenhuma unidade >400 mg/kg)",
        "limite": "200",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, categoria 7d",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "Diverge do RTIQ IN MAPA 1/2019 art.9º II (100/200) já na ficha; manter os dois limites com normas próprias"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Histamina (mesmo critério, para laudo de peixe salgado/salgado seco)",
        "limite": "100 (composta de 9); nenhuma unidade >200",
        "unidade": "mg/kg",
        "normaSlug": "in-mapa-1-2019",
        "norma": "IN MAPA nº 1/2019",
        "artigo": "Art. 9º, II",
        "fonteUrl": "http://www.in.gov.br/materia/-/asset_publisher/Kujrw0TZC2Mb/content/id/59629991",
        "verificadoEm": "2026-12-11",
        "genealogia": "Idem limites_legais."
      }
    ],
    "controles": "Exigir histórico tempo-temperatura do lote desde o desembarque e rejeitar/segregar lote sem gelo ou com quebra de frio documentada; Manter cadeia do frio contínua e registrar temperatura do produto na recepção, câmara e balcão; Priorizar processamento rápido das espécies formadoras e evitar espera em temperatura ambiente; Plano de amostragem de histamina por espécie/lote de risco, com ação definida para lote reprovado (não misturar para diluir); Treinar equipe: cozimento/congelamento posterior não é apresentado como correção de lote com histamina já formada.",
    "referenciasCientificas": [
      {
        "autores": "EFSA Panel on Biological Hazards (BIOHAZ)",
        "ano": 2011,
        "titulo": "Scientific Opinion on risk based control of biogenic amines formation in fermented foods",
        "fonte": "EFSA Journal",
        "url": "https://doi.org/10.2903/j.efsa.2011.2393",
        "achadoResumo": "Avaliação de risco de aminas biogênicas; para histamina, o painel registrou ausência de efeitos adversos observados até 50 mg/pessoa/refeição em indivíduos saudáveis, sem nível seguro definido para intolerantes."
      },
      {
        "autores": "FAO; WHO",
        "ano": 2020,
        "titulo": "Code of Practice for Fish and Fishery Products (CXC 52-2003, edição 2020)",
        "fonte": "Codex Alimentarius",
        "url": "https://codex.fao.org/restapi/searchstandard/CXC_052e.pdf?lang=en&id=311",
        "achadoResumo": "Código de práticas para captura, processamento, transporte e venda de pescado; a edição atualizada traz orientação para minimizar o acúmulo de histamina ao longo da cadeia, da captura ao processamento."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Decreto nº 9.013/2017 (RIISPOA), texto consolidado no Planalto",
        "orgao": "Presidência da República / MAPA",
        "ano": 2017,
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "uso": "Controles de pescado: histamina, biotoxinas e parasitas (art. 209); frescor pH/BVT (art. 211); congelamento antiparasitário (art. 216). Alterado pelo Decreto nº 10.468/2020 nos trechos indicados no texto consolidado."
      },
      {
        "titulo": "Instrução Normativa nº 1, de 15 de janeiro de 2019 — RTIQ peixe salgado e peixe salgado seco",
        "orgao": "MAPA/SDA (DOU)",
        "ano": 2019,
        "url": "http://www.in.gov.br/materia/-/asset_publisher/Kujrw0TZC2Mb/content/id/59629991",
        "uso": "Limite de histamina do art. 9º, II; defeitos e temperaturas máximas de conservação (arts. 12 e 13)."
      },
      {
        "titulo": "Mapa e MPA assinam portaria que atualiza regras para produtos de peixe congelado",
        "orgao": "Ministério da Agricultura e Pecuária (gov.br)",
        "ano": 2026,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/noticias/2026/mapa-e-mpa-assinam-portaria-que-atualiza-regras-para-produtos-de-peixe-congelado",
        "uso": "Genealogia: Portaria SDA/MAPA nº 1.712/2026, publicada no DOU, substituiria a regulamentação de 2017 (IN MAPA 21/2017) — revogação a conferir no DOU integral; adota critérios/métodos Codex para parasitas e tratamento pelo frio para espécies de risco. Texto integral do DOU não foi acessível nesta coleta, por isso nenhum limite numérico da 1.712/2026 é registrado aqui."
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "peixe-salgado",
      "peixe-salgado-seco",
      "conserva-de-atuns",
      "conserva-de-sardinhas",
      "conserva-de-bonitos"
    ],
    "pacTemas": [
      "Controle de Temperaturas",
      "Controle de Matéria-Prima e Embalagens",
      "Testes Microbiológicos e Físico-Químicos",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Limite registrado só para peixe salgado/salgado seco (fonte oficial aberta). Para pescado fresco/congelado, o critério microbiológico/metabólito da IN ANVISA 161/2022 não foi confirmado em fonte oficial aberta nesta coleta — ver a_conferir; não transplantar o número sem a norma da categoria. Limite só se aplica a peixes de alto teor de histidina das famílias listadas na categoria 7. Para salgado, IN 161/2022 (200/400) e RTIQ MAPA (100/200) coexistem — o laudo deve dizer qual norma foi usada. Para a Balbinotti (filé de tilápia congelado reembalado): tilápia não é espécie formadora clássica — ficha não prioritária neste processo. Anotação de aula da RT (graduação IFFar; validade conferida na §67): o frescor se lê no peixe inteiro — olhos convexos e transparentes, guelras rosadas/vermelhas, pele elástica e brilhante, escamas aderentes, nadadeiras resistentes (frescor aparente não exclui histamina já formada); a depuração em água limpa antes do abate reduz geosmina e 2-metilisoborneol (gosto de barro) — jejum pré-abate é outra coisa (esvazia o trato gastrointestinal) — e o estresse pré-abate encurta o pré-rigor e piora a vida de prateleira; gelo submerso/slurry (não só sobreposto) mantém o produto frio por inteiro.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "listeria-prontos-consumo",
    "nome": "Listeria monocytogenes em prontos para consumo (pescado defumado e frios do varejo)",
    "categoria": "biologico",
    "ondeAparece": "Produtos refrigerados prontos para consumo com vida útil longa: peixe defumado/gravad, fatiados, embutidos cozidos e queijos no varejo; persistência no ambiente de processamento/fatiamento e crescimento sob refrigeração.",
    "setores": [
      "beneficiamento",
      "fatiamento",
      "armazenamento",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Listeria monocytogenes — prontos para o consumo (n=5, c=0, m=10², M=–)",
        "limite": "100",
        "unidade": "UFC/g ou mL",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo II, item a",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 161/2022; Anexo II inalterado pela IN 313/2024"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Programa de monitoramento ambiental em áreas de pós-processo/fatiamento, com investigação de persistência e não só teste de produto final; Separação física/fluxo entre área crua e área de pronto para consumo; higienização com desmontagem programada de fatiadores; Validar vida útil considerando crescimento sob refrigeração e abuso previsível no varejo/casa; Temperatura de balcão/câmara monitorada e registrada; retirar produto vencido ou com embalagem violada; Não reembalar/fatiar para estender validade sem avaliação técnica documentada.",
    "referenciasCientificas": [
      {
        "autores": "EFSA Panel on Biological Hazards (BIOHAZ); Ricci, A. et al.",
        "ano": 2018,
        "titulo": "Listeria monocytogenes contamination of ready-to-eat foods and the risk for human health in the EU",
        "fonte": "EFSA Journal",
        "url": "https://doi.org/10.2903/j.efsa.2018.5134",
        "achadoResumo": "Modelagem quantitativa estimou >90% da listeriose invasiva por alimento pronto para consumo com >2.000 UFC/g e um terço dos casos por crescimento na fase do consumidor; no levantamento europeu, peixe pronto para consumo teve 10,3% de prevalência e 1,7% acima de 100 UFC/g no fim da vida útil. Persistência no ambiente de processamento é fonte maior de contaminação."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "pescado-em-semiconserva",
      "pate-de-pescado",
      "presunto-cozido",
      "queijo-minas-frescal"
    ],
    "pacTemas": [
      "Testes Microbiológicos e Físico-Químicos",
      "PPHO",
      "Controle de Temperaturas",
      "Armazenamento e validade"
    ],
    "observacao": "Sem limite legal brasileiro registrado: o Anexo II da IN ANVISA 161/2022 (Listeria em prontos para consumo) não foi aberto em fonte oficial nesta coleta — ver a_conferir. Valores europeus citados são achado científico, não limite legal brasileiro. Fecha a lacuna §64: agora com n/c (5/0 prontos; 10/0 lactentes). Mel, chocolate, pães/biscoitos etc. estão fora da pesquisa regular pelo art.4º — não cobrar Listeria nesses produtos por esta norma. Lactentes/fins especiais: n=10, c=0, ausência em 25 g/mL (Anexo II, item b). Fora do processo atual da Balbinotti (só reembalagem de filé de tilápia congelado): manter na biblioteca, despriorizar p/ este perfil até mudança de mix.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "metais-pescado",
    "nome": "Metais e metaloide em pescado (Hg, Cd, Pb, As)",
    "categoria": "quimico",
    "ondeAparece": "Bioacumulação conforme espécie, tamanho/idade, nível trófico e origem; peixes predadores e áreas contaminadas concentram a preocupação, sobretudo mercúrio/metilmercúrio.",
    "setores": [
      "recepcao",
      "beneficiamento",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Arsênio total — peixes crus, congelados ou refrigerados",
        "limite": "1,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1 (nota: produto inteiro se destinado ao consumo inteiro; nos demais casos eviscerado, sem cabeça e sem tórax)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Arsênio total — crustáceos",
        "limite": "1,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1 (lagosta/crustáceos grandes: sem cabeça e tórax)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Arsênio total — moluscos bivalves",
        "limite": "1,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Arsênio total — moluscos cefalópodes",
        "limite": "1,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1 (produto eviscerado)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — outros peixes crus, congelados ou refrigerados",
        "limite": "0,05",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2 (mesma nota de apresentação)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — peixes bonito, carapeba, enguia, tainha, jurel, imperador, cavala, sardinha, atum e linguado crus, congelados ou refrigerados",
        "limite": "0,10",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — peixes espada e anchova crus, congelados ou refrigerados",
        "limite": "0,30",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — peixe melva crua, congelada ou refrigerada",
        "limite": "0,20",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — sardinha enlatada",
        "limite": "0,25",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — crustáceos",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2 (lagosta/crustáceos grandes: sem cabeça e tórax)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — moluscos bivalves",
        "limite": "2,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — moluscos cefalópodes",
        "limite": "2,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2 (produto eviscerado)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Chumbo — peixes crus, congelados ou refrigerados",
        "limite": "0,30",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3 (mesma nota de apresentação)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Chumbo — crustáceos",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3 (lagosta/crustáceos grandes: sem cabeça e tórax)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Chumbo — moluscos bivalves",
        "limite": "1,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Chumbo — moluscos cefalópodes",
        "limite": "1,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3 (produto eviscerado)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Mercúrio total — peixes predadores",
        "limite": "1,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.6 (mesma nota de apresentação)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Mercúrio total — peixes, exceto predadores",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.6",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Mercúrio total — crustáceos",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.6 (lagosta/crustáceos grandes: sem cabeça e tórax)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Mercúrio total — moluscos bivalves",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.6",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Mercúrio total — moluscos cefalópodes",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.6 (produto eviscerado)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Qualificar origem e espécie; atenção redobrada a predadores grandes e a áreas com alerta ambiental; Plano de monitoramento laboratorial por espécie/origem com frequência baseada em risco, não teste isolado sem contexto; Não misturar lotes de origens distintas quando isso impedir rastrear resultado acima do limite; Orientar variedade de espécies no varejo, sem alegação de 'livre de mercúrio' sem laudo; Segregar e não comercializar lote acima do LMT aplicável, com registro de destino.",
    "referenciasCientificas": [
      {
        "autores": "EFSA Panel on Contaminants in the Food Chain (CONTAM)",
        "ano": 2012,
        "titulo": "Scientific Opinion on the risk for public health related to the presence of mercury and methylmercury in food",
        "fonte": "EFSA Journal",
        "url": "https://doi.org/10.2903/j.efsa.2012.2985",
        "achadoResumo": "EFSA fixou ingestão semanal tolerável de metilmercúrio de 1,3 µg/kg de peso corporal; grandes consumidores de peixe, incluindo gestantes, podem excedê-la em até cerca de seis vezes."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Nota Técnica nº 48/2026/SEI/GEARE/GGALI/DIRE2/ANVISA — contaminantes em pescado (PMBA campanha 15)",
        "orgao": "ANVISA (gov.br)",
        "ano": 2026,
        "url": "https://www.gov.br/mpa/pt-br/governo-federal-anuncia-retomada-da-atividade-pesqueira-em-regiao-delimitada-do-espirito-santo/clean_nota_tecnica_4481917-html-1.pdf/@@display-file/file",
        "uso": "Confirma LMT da IN 160/2022 para As, Cd, Pb e Hg total em pescado; mercúrio total como triagem para metilmercúrio; sem LMT para metilmercúrio."
      },
      {
        "titulo": "IN ANVISA nº 160/2022 — LMT de contaminantes (DOU nº 126, 06/07/2022, Seção 1, p. 227 ss.; texto integral conferido na reprodução oficial DGAV/PT do DOU)",
        "orgao": "ANVISA/MS (DOU/Imprensa Nacional)",
        "ano": 2022,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "uso": "Anexo I (metais, itens 1.1 As, 1.2 Cd, 1.3 Pb, 1.6 Hg), Anexo II (micotoxinas), Anexo III (3.1 benzo(a)pireno, 3.2 dioxinas/PCB). Reprodução integral aberta: https://www.dgav.pt/wp-content/uploads/2022/11/IN-No-160-DE-1°-DE-JULHO-DE-2022-Lista-contaminantes-e-toxinas.pdf"
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "conserva-de-atuns",
      "peixe-fresco",
      "peixe-congelado"
    ],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Testes Microbiológicos e Físico-Químicos",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Só o LMT de Cd acima foi confirmado com valor em fonte oficial aberta. Valores de Hg/Pb/As por categoria da IN 160/2022 ficam em a_conferir até abrir o Anexo I oficial — não preencher de memória nem de fonte secundária. LMT completos da IN 160/2022 Anexo I registrados por categoria (As 1.1, Cd 1.2, Pb 1.3, Hg total 1.6). Atenção às notas de apresentação (inteiro x eviscerado sem cabeça/tórax; lagosta sem cabeça/tórax; cefalópode eviscerado) e à categoria de Cd por grupo de espécies — tilápia e demais peixes fora dos grupos nomeados caem em 'outros peixes' 0,05 mg/kg. Hg é total (sem LMT de metilmercúrio). Não usar RDC 42/2013 como fonte vigente. Marco vigente: RDC 722/2022 (requisitos/princípios/métodos; revogou RDC 487/2021) + IN 160/2022 (LMT; revogou IN 88/2021, 115/2021 e 152/2022). Qualquer citação a IN 88/115/152 ou RDC 42/2013 como vigente está errada. Valores de minuta/CP não são LMT vigente. Antes de laudar Pb em alimento infantil, fumonisinas ou melamina, confirmar se a alteração pós-CP já foi publicada no DOU. Balbinotti: tilápia cai em \"outros peixes\" p/ Cd (0,05 mg/kg); priorizar Cd/Pb e resíduos de aquicultura no plano de análises do fornecedor.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "norovirus-manipulador-alimentos",
    "nome": "Norovírus via manipulador e alimentos crus",
    "categoria": "biologico",
    "ondeAparece": "Saladas, frutas, sanduíches e refeições prontas manipuladas após cocção; manipulador infectado (inclusive assintomático) e superfícies contaminadas; dose infectante muito baixa. Manipulador sintomático ou em eliminação viral contaminando pronto para consumo, saladas, frutas cortadas e produtos de padaria; também moluscos de área contaminada.",
    "setores": [
      "preparo",
      "montagem",
      "distribuicao",
      "manipulacao",
      "padaria",
      "hortifruti",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Afastamento de manipulador com vômito/diarreia; lavagem de mãos com água e sabão (álcool é menos eficaz contra norovírus); proibição de contato manual direto com alimento pronto; limpeza/desinfecção de superfícies após episódio de vômito. Afastamento de manipulador com vômito/diarreia conforme procedimento escrito e retorno só após critério definido com saúde ocupacional; Lavagem de mãos com água e sabão como barreira principal; álcool não substitui em surto/sujeira; Não manipular pronto para consumo com mão nua; utensílios e luvas com troca entre tarefas; Higienização de superfícies após episódio de vômito no local, com produto e tempo de contato definidos; Origem controlada de moluscos e hortaliças para consumo cru.",
    "referenciasCientificas": [
      {
        "autores": "Hardstaff JL et al.",
        "ano": 2018,
        "titulo": "Foodborne and Food-Handler Norovirus Outbreaks: A Systematic Review",
        "fonte": "Foodborne Pathogens and Disease 15(10):589-597",
        "url": "https://doi.org/10.1089/fpd.2018.2452",
        "achadoResumo": "Revisão sistemática 2003-2017: 47 surtos definitivos ligados a manipuladores, em alimentos e ambientes variados; contaminação na fonte (saladas, frutas vermelhas) também ocorre."
      },
      {
        "autores": "MAPA/SDA-DIPOV",
        "ano": 2025,
        "titulo": "Identificação de perigos em alimentos de origem vegetal",
        "fonte": "MAPA, 1ª ed.",
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-vegetal/dipov-1/conteudo-da-inspecao-vegetal/publicacoes-pov/identificacao-de-perigos-biologicos-quimicos-e-fisicos-em-alimentos-de-origem-vegetal",
        "achadoResumo": "Norovírus e hepatite A: principais vírus em vegetais/surtos na revisão; dados nacionais específicos escassos."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC nº 216/2004 — Boas Práticas para Serviços de Alimentação",
        "orgao": "ANVISA",
        "ano": 2004,
        "url": "https://www.macae.rj.gov.br/midia/conteudo/arquivos/1408926509.pdf",
        "uso": "Base de BPF/saúde do manipulador em serviços de alimentação (texto hospedado por órgão municipal; conferir DOU)"
      }
    ],
    "areas": [
      "refeicoes_prontas",
      "hortifruti",
      "pescado",
      "mercado",
      "transversal"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Higiene, Treinamento e Saúde de Operários",
      "PPHO"
    ],
    "observacao": "PARCIAL (§65): sem padrão legal para norovírus em alimentos no Brasil verificado na IN 161/2022 nesta coleta. Controle preventivo (afastar manipulador sintomático, higiene das mãos, água/origem de crus), não laudo de varejo. RT-qPCR é investigação de surto e não distingue vírus infeccioso.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "parasitas-pescado",
    "nome": "Parasitas zoonóticos em pescado (ex.: Anisakidae)",
    "categoria": "biologico",
    "ondeAparece": "Larvas em vísceras e musculatura de peixes de captura e, conforme sistema de cultivo, de peixes cultivados; risco maior em produto destinado a consumo cru ou pouco cozido e em filés sem inspeção visual eficaz.",
    "setores": [
      "recepcao",
      "evisceracao",
      "filetagem",
      "congelamento",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Congelamento prévio de produtos da pesca/aquicultura infectados com endoparasitas transmissíveis ao homem destinados a consumo cru",
        "limite": "-20 °C por 24 h ou -35 °C por 15 h",
        "unidade": "°C / horas",
        "normaSlug": "riispoa-decreto-9013-2017",
        "norma": "Decreto nº 9.013/2017 (RIISPOA)",
        "artigo": "Art. 216, caput",
        "fonteUrl": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "verificadoEm": "2026-12-11",
        "genealogia": "Texto consolidado no Planalto; §1º incluído pelo Decreto 10.468/2020 endurece Anisakidae (ver próximo limite)."
      },
      {
        "parametro": "Congelamento prévio, infestação por endoparasitas da família Anisakidae, para consumo cru",
        "limite": "-20 °C por 7 dias ou -35 °C por 15 h",
        "unidade": "°C / tempo",
        "normaSlug": "riispoa-decreto-9013-2017",
        "norma": "Decreto nº 9.013/2017 (RIISPOA)",
        "artigo": "Art. 216, §1º",
        "fonteUrl": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "verificadoEm": "2026-12-11",
        "genealogia": "Parágrafo incluído pelo Decreto nº 10.468/2020, conforme anotação no texto consolidado do Planalto."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Inspeção visual sistemática com iluminação adequada/mesa de luz onde aplicável, por pessoal capacitado, com registro por lote; Evisceração rápida e separação de vísceras para reduzir migração de larvas para a musculatura; Para produto destinado a consumo cru, aplicar e registrar o congelamento previsto no RIISPOA antes da liberação; Segregar/condenar partes com infestação e definir destino industrial apenas quando a norma complementar permitir; Orientar o cliente do varejo sobre preparo e não vender como 'para consumo cru' produto sem o tratamento registrado.",
    "referenciasCientificas": [
      {
        "autores": "EFSA Panel on Biological Hazards (BIOHAZ)",
        "ano": 2024,
        "titulo": "Re-evaluation of certain aspects of the EFSA Scientific Opinion of April 2010 on risk assessment of parasites in fishery products, based on new scientific data. Part 1",
        "fonte": "EFSA Journal",
        "url": "https://doi.org/10.2903/j.efsa.2024.8719",
        "achadoResumo": "Congelamento e aquecimento continuam os métodos mais eficazes para matar parasitas em produtos da pesca; sistemas fechados de recirculação com ração termicamente tratada foram considerados praticamente livres de parasitas zoonóticos, ao contrário de gaiolas abertas/ viveiros de fluxo aberto."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Decreto nº 9.013/2017 (RIISPOA), texto consolidado no Planalto",
        "orgao": "Presidência da República / MAPA",
        "ano": 2017,
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "uso": "Controles de pescado: histamina, biotoxinas e parasitas (art. 209); frescor pH/BVT (art. 211); congelamento antiparasitário (art. 216). Alterado pelo Decreto nº 10.468/2020 nos trechos indicados no texto consolidado."
      },
      {
        "titulo": "Mapa e MPA assinam portaria que atualiza regras para produtos de peixe congelado",
        "orgao": "Ministério da Agricultura e Pecuária (gov.br)",
        "ano": 2026,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/noticias/2026/mapa-e-mpa-assinam-portaria-que-atualiza-regras-para-produtos-de-peixe-congelado",
        "uso": "Genealogia: Portaria SDA/MAPA nº 1.712/2026, publicada no DOU, substituiria a regulamentação de 2017 (IN MAPA 21/2017) — revogação a conferir no DOU integral; adota critérios/métodos Codex para parasitas e tratamento pelo frio para espécies de risco. Texto integral do DOU não foi acessível nesta coleta, por isso nenhum limite numérico da 1.712/2026 é registrado aqui."
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "peixe-fresco",
      "peixe-congelado",
      "pescado-resfriado"
    ],
    "pacTemas": [
      "Controle de Matéria-Prima e Embalagens",
      "APPCC e processo",
      "Testes Microbiológicos e Físico-Químicos",
      "Rotulagem"
    ],
    "observacao": "Sem limite numérico de 'parasitas por kg' registrado: o critério oficial aberto é de processo (inspeção visual, art. 212, e congelamento, art. 216). Critérios quantitativos da Portaria 1.712/2026 para peixe congelado ficam em a_conferir até abrir o texto integral do DOU. Balbinotti: tilápia de aquicultura tem risco zoonótico clássico menor que peixe marinho de captura; critério novo da Portaria 1.712/2026 (Codex + tratamento pelo frio p/ espécies de risco) a ler antes de declarar aplicabilidade.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "residuos-antimicrobianos-aquicultura",
    "nome": "Resíduos de antimicrobianos e medicamentos veterinários (aquicultura)",
    "categoria": "quimico",
    "ondeAparece": "Pescado de cultivo tratado sem respeitar dose, indicação ou período de carência; também substâncias proibidas para a espécie/uso. Risco toxicológico, alérgico e de resistência antimicrobiana.",
    "setores": [
      "recepcao",
      "beneficiamento"
    ],
    "limitesLegais": [
      {
        "parametro": "Ácido oxolínico — todas as espécies produtoras de alimentos, músculo (LMR de gordura/fígado/rim não se aplicam a peixes; não usar em produtores de leite/ovos)",
        "limite": "100",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (ácido oxolínico)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Ampicilina — peixes, músculo/pele",
        "limite": "50",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (ampicilina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Benzilpenicilina/benzilpenicilina procaína — peixes, músculo/pele",
        "limite": "50",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (benzilpenicilina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Benzoato de emamectina (emamectina B1a) — peixes, músculo/pele",
        "limite": "100",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (benzoato de emamectina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Diflubenzuron — salmão, músculo/pele",
        "limite": "10",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (diflubenzuron)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Enrofloxacina (soma enrofloxacino+ciprofloxacino) — peixes, músculo/pele",
        "limite": "100",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (enrofloxacina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Eritromicina A — peixes, músculo/pele",
        "limite": "100",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (eritromicina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Florfenicol (soma como florfenicol amina) — peixes, músculo/pele",
        "limite": "1000",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (florfenicol)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Flumequina — truta, músculo/pele",
        "limite": "500",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (flumequina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Imidacloprida — peixes, músculo/pele (incluído pela IN 381/2025)",
        "limite": "600",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I via IN 381/2025, Anexo",
        "fonteUrl": "https://members.wto.org/crnattachments/2025/TBT/BRA/modification/25_05174_00_x.pdf",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Lufenuron — peixes, músculo/pele (incluído/extrapolado pela IN 381/2025)",
        "limite": "1350",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I via IN 381/2025, Anexo",
        "fonteUrl": "https://members.wto.org/crnattachments/2025/TBT/BRA/modification/25_05174_00_x.pdf",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "IFA com LMR não recomendado (Anexo III): carbadox, cloranfenicol, clorpromazina, dimetridazol, estilbenos, fenilbutasona, ipronidazol, metronidazol, nitrofuranos, olaquindox, ronidazol, verde malaquita, violeta genciana",
        "limite": "não recomendado — sem limite tolerado",
        "unidade": "qualitativo",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022, Anexo III",
        "artigo": "Art. 4º + Anexo III",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Cloranfenicol e nitrofuranos — proibidos para uso veterinário e suscetível de emprego na alimentação de todos os animais e insetos",
        "limite": "proibido",
        "unidade": "qualitativo",
        "normaSlug": "in-sda-mapa-9-2003",
        "norma": "IN SDA/MAPA nº 9, de 27/06/2003",
        "artigo": "Ementa/proibição (lista oficial PNCRC/MAPA)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes",
        "verificadoEm": "2026-12-11",
        "genealogia": "Página oficial PNCRC/MAPA lista a IN SDA 9/2003 entre a legislação relacionada vigente do programa (base Portaria SDA/MAPA 1.266/2025)."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Qualificar fornecedor de cultivo com registro de tratamentos, produto usado, dose e carência por lote; Exigir declaração/documento de origem e recusar lote sem rastreabilidade de cultivo; Monitoramento laboratorial dirigido por risco (espécie, origem, histórico) em laboratório competente; Não aceitar 'atestado genérico' sem identificação de lote/período; Procedimento de segregar, investigar e recolher diante de resíduo acima do limite ou substância proibida.",
    "referenciasCientificas": [
      {
        "autores": "Reilly, Allan (capítulo 5.2.2 em FAO)",
        "ano": null,
        "titulo": "Assessment and Management of Seafood Safety and Quality — 5.2.2 Veterinary drugs",
        "fonte": "FAO",
        "url": "https://www.fao.org/4/y4743e/y4743e0e.htm",
        "achadoResumo": "Uso de antibióticos na aquicultura cria perigos não presentes em espécies de captura: resíduos de antibióticos e desenvolvimento de resistência transferível; perigos potenciais incluem alergias, efeitos tóxicos e alteração da flora intestinal."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 162/2022 — IDA/DRfA/LMR de IFA de medicamentos veterinários (texto ANVISA hospedado no MAPA/PNCRC)",
        "orgao": "ANVISA/MS via gov.br/agricultura",
        "ano": 2022,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "uso": "Anexos I-III; exemplos desta ficha conferidos linha a linha neste texto. Não substitui o DOU."
      },
      {
        "titulo": "Medicamentos Veterinários — página oficial e Painel de LMR de Medicamentos Veterinários em alimentos de origem animal",
        "orgao": "ANVISA (gov.br)",
        "ano": 2023,
        "url": "https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/medicamentos-veterinarios",
        "uso": "Consulta oficial por IFA/espécie/matriz (painel linkado na página); regra transitória: IFA sem LMR em medicamento registrado até 26/12/2019 = limite máximo de 10 mcg/kg até definição específica (condições na página/RDC 730/2022)."
      },
      {
        "titulo": "IN ANVISA nº 381/2025 — altera a IN 162/2022 (DOU 30/07/2025)",
        "orgao": "ANVISA",
        "ano": 2025,
        "url": "https://members.wto.org/crnattachments/2025/TBT/BRA/modification/25_05174_00_x.pdf",
        "uso": "Inclusões/alterações Anexo I: clopidol, imidacloprida peixes, ivermectina, lufenuron peixes."
      },
      {
        "titulo": "RDC ANVISA nº 984/2025 — altera a RDC 730/2022 (extrapolação de LMR entre espécies)",
        "orgao": "ANVISA (DOU/Imprensa Nacional)",
        "ano": 2025,
        "url": "https://www.in.gov.br/en/web/dou/-/resolucao-da-diretoria-colegiada-anvisa-n-984-de-28-de-julho-de-2025-645203664",
        "uso": "Art. 12-A: requisitos cumulativos de extrapolação; não autoriza extrapolar por conta própria no laudo sem enquadramento."
      },
      {
        "titulo": "PNCRC/Animal — Plano Nacional de Controle de Resíduos e Contaminantes",
        "orgao": "MAPA (gov.br)",
        "ano": 2025,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes",
        "uso": "Base Portaria SDA/MAPA 1.266/2025; limites ANVISA IN 162/2022 e IN 160/2022; legislação de proibições (191/1986, IN SDA 9/2003, 17/2004, 11/2004, 35/2005, 34/2007)."
      }
    ],
    "areas": [
      "pescado"
    ],
    "produtosPadraoIds": [
      "camarao-fresco",
      "peixe-fresco"
    ],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Rastreabilidade e Recall",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "Sem limite legal registrado: LMR por substância/espécie e lista de proibidos exigem fonte oficial brasileira vigente aberta (MAPA/ANVISA) — ver a_conferir. Não importar LMR europeu como limite brasileiro. Tabela completa NÃO transcrita por desenho: LMR só vale na linha exata IFA × espécie × tecido do Anexo I da IN 162/2022 consolidada com IN 241/2023 e IN 381/2025, conferida no Painel de LMR da ANVISA na data do laudo. Exemplos registrados são ilustrativos e verificados. IFA do Anexo III (LMR não recomendado) não tem limite tolerado. Camarão/crustáceos: nenhuma linha específica localizada nos exemplos — não extrapolar de peixes sem enquadramento na RDC 730/2022 art. 12-A (peixes é categoria própria). Verde malaquita consta do Anexo III da IN 162/2022 (sem LMR tolerado em pescado), mas proibição MAPA específica de uso em aquicultura não foi aberta nesta coleta — tratar como não autorizado/LMR não recomendado, sem afirmar norma proibitiva própria. Detecção de IFA do Anexo III não se avalia contra 'limite': é resíduo de substância sem LMR recomendado. Balbinotti: controle via qualificação do fornecedor SISBI (especificação, laudos, declaração), não PCC interno de produção.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "salmonella-cruzada",
    "nome": "Salmonella spp. e contaminação cruzada (pescado, aves e carnes no varejo)",
    "categoria": "biologico",
    "ondeAparece": "Carnes/aves cruas e pescado cru no açougue/peixaria; transferência por mãos, facas, tábuas, balanças, gelo de contato e gotejamento para prontos para consumo e hortaliças.",
    "setores": [
      "recepcao",
      "acougue",
      "peixaria",
      "fatiamento",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Salmonella spp./25g — carnes cruas bovina/outras, pescado, ovos, queijos, prontos p/ consumo (n=5, c=0)",
        "limite": "Ausência",
        "unidade": "/25g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 6a-6e,7,8,9b,21a,22b",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 313/2024 reescreveu categorias 5/6 e revogou Anexo IV"
      },
      {
        "parametro": "Salmonella spp./25g — cozidos/defumados/embutidos cárneos e de aves, moluscos bivalves vivos, lácteos em pó (n=10, c=0)",
        "limite": "Ausência",
        "unidade": "/25g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 5d,6f,7b,9e",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 161/2022 com IN 313/2024 nas categorias 5/6"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Fluxo e utensílios separados para crus e prontos; troca de luvas e lavagem de mãos entre tarefas; Ordem de trabalho que evita manipular pronto para consumo após cru sem higienização completa; Embalagem íntegra, sem vazamento, e armazenamento com crus abaixo/separados dos prontos; Gelo de contato tratado como superfície de contato com alimento: origem controlada e troca programada; Verificação de temperatura e validade na recepção e no balcão, com registro de descarte.",
    "referenciasCientificas": [
      {
        "autores": "Sun, T. et al.",
        "ano": 2021,
        "titulo": "The Prevalence and Epidemiology of Salmonella in Retail Raw Poultry Meat in China: A Systematic Review and Meta-Analysis",
        "fonte": "Foods",
        "url": "https://doi.org/10.3390/foods10112757",
        "achadoResumo": "Metanálise de carne de ave crua no varejo encontrou prevalência agrupada de Salmonella de 26,4% em frango e indicou maior chance de contaminação cruzada em produto resfriado; contexto chinês, usado como evidência de mecanismo no varejo, não como prevalência brasileira."
      },
      {
        "autores": "Yang, Q. et al.",
        "ano": 2025,
        "titulo": "Coliforms and Salmonella cross-contamination in retail frozen chicken and its contact ice, with global surveillance of chicken-derived Salmonella and S. Bareilly",
        "fonte": "Food Research International",
        "url": "https://doi.org/10.1016/j.foodres.2025.117640",
        "achadoResumo": "Salmonella foi isolada de 39,47% dos frangos congelados de varejo e de 21,15% do gelo de contato correspondente, com linhagens clonais coincidentes entre produto e gelo."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "peixe-fresco",
      "produto-carneo-temperado",
      "presunto-cozido"
    ],
    "pacTemas": [
      "PSO",
      "Higiene, Treinamento e Saúde de Operários",
      "Controle de Temperaturas"
    ],
    "observacao": "Sem limite legal registrado nesta coleta: padrões da IN ANVISA 161/2022 por categoria (ex.: ausência em 25 g) precisam ser confirmados no texto oficial vigente antes de virarem limite/laudo — ver a_conferir. O plano muda por categoria: n=10 nos cozidos/embutidos, bivalves vivos e lácteos em pó; suína crua tolera c=1 desde a IN 313/2024.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "sulfito-camarao",
    "nome": "Sulfitos (SO2/metabissulfito) em camarão e pescado tratado",
    "categoria": "quimico",
    "ondeAparece": "Tratamento antimelanose de camarão e outros usos tecnológicos; excesso, uso em produto não autorizado ou falha de declaração expõe pessoas sensíveis (ex.: asmáticos) e mascara qualidade.",
    "setores": [
      "beneficiamento",
      "recepcao",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Sulfitos (INS 220-226,228,539) como SO2 residual — crustáceos frescos/resfriados/congelados, só na matéria-prima após a captura",
        "limite": "100",
        "unidade": "mg/kg como SO2 residual",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211/2023",
        "artigo": "Anexo III categoria 09.1.2",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "Consolidação RDC 778/2023+IN 211/2023 (revogou RDC 329/2019 pescado — ver A07)"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Padronizar concentração, tempo de imersão, enxágue e drenagem com registro por lote; Verificar se o uso é autorizado para aquela categoria e declarar conforme rotulagem aplicável; Não retratar produto para 'recuperar' aparência de lote deteriorado; Monitorar resíduo de SO2 em plano de verificação proporcional ao volume; Treinar equipe para diferenciar sensibilidade a sulfito de alergia a crustáceo no atendimento/reclamação.",
    "referenciasCientificas": [
      {
        "autores": "Huss, Hans Henrik (capítulo 5.2.1 em FAO)",
        "ano": null,
        "titulo": "Assessment and Management of Seafood Safety and Quality — 5.2 Chemical hazards",
        "fonte": "FAO",
        "url": "https://www.fao.org/4/y4743e/y4743e0e.htm",
        "achadoResumo": "Lista sulfitos usados no processamento de camarão entre os contaminantes químicos inorgânicos com potencial de toxicidade em pescado."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "camarao-fresco",
      "camarao-resfriado",
      "camarao-congelado"
    ],
    "pacTemas": [
      "Formulação e aditivos",
      "Rotulagem",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "Sem limite legal registrado: a RDC ANVISA 329/2019 (aditivos em pescado) foi revogada no marco da RDC 778/2023 + IN 211/2023, cujo anexo por categoria não foi aberto em fonte oficial nesta coleta — ver a_conferir. Não usar limite antigo de memória. Parcial: preparações 04.2/04.3/04.5 não foram lidas — não extrapolar os valores de 04.4/04.6 para compotas/conservas sem abrir a categoria. Não gravar limite numérico de sulfito para carnes: não há autorização nas categorias 08.2 verificadas. Sulfito em embutido/carne é achado de não conformidade ou de transferência a justificar, não 'dentro do limite'. Fora do processo atual da Balbinotti (só reembalagem de filé de tilápia congelado): manter na biblioteca, despriorizar p/ este perfil até mudança de mix.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "vibrio-pescado",
    "nome": "Vibrio spp. patogênicos em pescado e moluscos",
    "categoria": "biologico",
    "ondeAparece": "Ambiente aquático/estuarino e moluscos filtradores; pescado cru ou mal cozido, contaminação pós-cocção e multiplicação com abuso de temperatura. Relevância depende da espécie, origem (marinha/estuarina) e destino de consumo.",
    "setores": [
      "recepcao",
      "beneficiamento",
      "armazenamento",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Classificar o risco por origem e destino (cru/pronto para consumo x cozimento pelo consumidor) e não tratar todo pescado igual; Cadeia do frio rigorosa e tempo curto entre desembarque, beneficiamento e venda; Separar crus de prontos para consumo; utensílios e superfícies dedicados ou higienização validada entre usos; Água e gelo de qualidade potável/controlada, com registros; Comunicação no ponto de venda para grupos vulneráveis quando houver molusco/pescado para consumo cru.",
    "referenciasCientificas": [
      {
        "autores": "FAO; WHO",
        "ano": 2011,
        "titulo": "Risk assessment of Vibrio parahaemolyticus in seafood: interpretative summary and technical report (Microbiological Risk Assessment Series No. 16)",
        "fonte": "FAO/WHO",
        "url": "https://www.fao.org/4/i2225e/i2225e00.pdf",
        "achadoResumo": "V. parahaemolyticus é causa comum de doença diarreica; microrganismos marinhos nativos de águas estuarinas concentram-se em moluscos filtradores, e frutos do mar crus/mal cozidos, incluindo peixes, são o principal veículo."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Decreto nº 9.013/2017 (RIISPOA), texto consolidado no Planalto",
        "orgao": "Presidência da República / MAPA",
        "ano": 2017,
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "uso": "Controles de pescado: histamina, biotoxinas e parasitas (art. 209); frescor pH/BVT (art. 211); congelamento antiparasitário (art. 216). Alterado pelo Decreto nº 10.468/2020 nos trechos indicados no texto consolidado."
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "camarao-fresco",
      "camarao-resfriado",
      "peixe-fresco"
    ],
    "pacTemas": [
      "Controle de Temperaturas",
      "PSO",
      "Água de Abastecimento",
      "PPHO"
    ],
    "observacao": "Sem limite legal numérico registrado: nenhum critério oficial brasileiro de Vibrio por categoria foi confirmado em fonte oficial aberta nesta coleta. Não usar limite estrangeiro como limite legal brasileiro. Fora do processo atual da Balbinotti (só reembalagem de filé de tilápia congelado): manter na biblioteca, despriorizar p/ este perfil até mudança de mix.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "aflatoxinas-amendoim-milho-castanhas",
    "nome": "Aflatoxinas (B1+B2+G1+G2) em amendoim, milho e castanhas",
    "categoria": "quimico",
    "ondeAparece": "Amendoim, milho e derivados, castanhas e especiarias armazenados com umidade/temperatura favoráveis a Aspergillus; toxina termorresistente, heterogênea no lote. Amendoim, milho e derivados armazenados com umidade/temperatura inadequadas, produto a granel sem giro e lote sem laudo de origem; contaminação heterogênea dentro do lote.",
    "setores": [
      "recebimento",
      "armazenamento",
      "expedicao",
      "recepcao",
      "granel",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Aflatoxinas B1+B2+G1+G2 — amendoim",
        "limite": "15",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022 alterada pela IN nº 463/2026",
        "artigo": "Anexo II, item 2.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=134&data=06/08/2026&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico). IN 463/2026 (DOU 06/08/2026) reduziu amendoim de 20 para 15 mcg/kg, com 180 dias para adequação."
      },
      {
        "parametro": "Aflatoxinas B1+B2+G1+G2 — milho em grão para posterior processamento (exceto moagem úmida)",
        "limite": "15",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022 alterada pela IN nº 463/2026",
        "artigo": "Anexo II, item 2.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=134&data=06/08/2026&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      },
      {
        "parametro": "Aflatoxinas B1+B2+G1+G2 — farinha, sêmola/semolina e flocos de milho",
        "limite": "10",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022 alterada pela IN nº 463/2026",
        "artigo": "Anexo II, item 2.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=134&data=06/08/2026&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      },
      {
        "parametro": "Aflatoxinas B1+B2+G1+G2 — cereais e produtos de cereais exceto milho",
        "limite": "5",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II, item 2.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Aflatoxinas totais (B1+B2+G1+G2) — amendoim",
        "limite": "15",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-463-2026",
        "norma": "IN nº 463/2026 (altera IN 160/2022)",
        "artigo": "Anexo II, 2.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=134&data=06/08/2026&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      },
      {
        "parametro": "Aflatoxinas totais (B1+B2+G1+G2) — amendoim",
        "limite": "15",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-463-2026",
        "norma": "IN ANVISA 463/2026 / IN 160/2022 Anexo II",
        "artigo": "Anexo item 2.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=134&data=06/08/2026&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Observar prazo de adequação de 180 dias (art. 3º)."
      }
    ],
    "controles": "Umidade e aw de armazenamento; seleção/triagem de grãos danificados; fornecedor com laudo por lote; amostragem representativa (heterogeneidade); FIFO e controle de pragas/umidade do silo/depósito. Comprar com identificação de lote e, para fornecedor recorrente, laudo/declaração de aflatoxinas proporcional ao risco; Armazenar seco, ventilado, sobre estrado e afastado de parede/piso, com controle de umidade e pragas; Giro FIFO/FEFO e retirada de produto mofado, rançoso ou com embalagem danificada/umidade; Não misturar lotes no granel; manter etiqueta de origem/validade do lote em exposição; Amostragem laboratorial com plano que reconheça heterogeneidade, não amostra única de conveniência.",
    "referenciasCientificas": [
      {
        "autores": "EFSA CONTAM Panel (Schrenk D et al.)",
        "ano": 2020,
        "titulo": "Risk assessment of aflatoxins in food",
        "fonte": "EFSA Journal 18(3):6040",
        "url": "https://doi.org/10.2903/j.efsa.2020.6040",
        "achadoResumo": "Aflatoxinas são genotóxicas e AFB1 causa carcinoma hepatocelular; grãos e derivados foram maior contribuinte da exposição crônica média a AFB1; margens de exposição indicaram preocupação."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 463/2026",
        "orgao": "ANVISA",
        "ano": 2026,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=134&data=06/08/2026&captchafield=firstAccess",
        "uso": "Novos LMT de aflatoxinas e prazo de adequação de 180 dias"
      },
      {
        "titulo": "Instrução Normativa ANVISA nº 463, de 5 de agosto de 2026 (DOU 6/8/2026)",
        "orgao": "ANVISA",
        "ano": 2026,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=134&data=06/08/2026&captchafield=firstAccess",
        "uso": "Altera LMT de aflatoxinas no Anexo II da IN 160/2022."
      }
    ],
    "areas": [
      "graos_cereais",
      "mercado",
      "transversal"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Armazenamento e validade",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "ATENÇÃO transição: IN 463/2026 publicada 06/08/2026 com 180 dias de adequação — em dez/2026 o RT deve registrar qual limite aplica ao lote/data e não usar mais 20 mcg/kg como referência futura para amendoim/milho. produtos_categorias mantém ['pescado'] por exigência do esquema; perigo é de mercado. Atenção ao prazo de adequação de 180 dias: em dez/2026 o novo LMT já está publicado, mas a adequação do setor ainda está em curso.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "campylobacter-carne-aves",
    "nome": "Campylobacter spp. termotolerantes (C. jejuni/C. coli) em carne de aves",
    "categoria": "biologico",
    "ondeAparece": "Carcaças e cortes crus de frango, miúdos (fígado) e carne de aves em geral; colonização intestinal do lote e contaminação cruzada na evisceração e no varejo/cozinha. Frango cru no açougue/balcão; transferência para mãos, utensílios, superfícies e alimentos prontos, além de cozimento insuficiente pelo consumidor.",
    "setores": [
      "abatedouro",
      "desossa",
      "varejo",
      "servico_alimentacao",
      "acougue",
      "armazenamento"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Controle sanitário do lote, higiene de evisceração, resfriamento, separação de crus e prontos, higiene de mãos/utensílios, cozimento completo; não lavar frango cru de forma a espalhar aerossóis/respingos. Separar aves cruas de prontos e de outras carnes no balcão e na câmara, sem gotejamento; Utensílios dedicados ou higienização completa entre espécies/tarefas; lavagem de mãos ao trocar de atividade; Embalagem sem vazamento e limpeza imediata de derramamento de líquido de carne crua; Temperatura de exposição monitorada; não misturar lote novo com remanescente sem identificação; Orientação de preparo seguro quando houver fracionamento/tempero no local.",
    "referenciasCientificas": [
      {
        "autores": "Pozza, J.S.; Voss-Rech, D.; Lopes, L.S.; Vaz, C.S.L.",
        "ano": 2020,
        "titulo": "Research Note: A baseline survey of thermotolerant Campylobacter in retail chicken in southern Brazil",
        "fonte": "Poultry Science",
        "url": "https://doi.org/10.1016/j.psj.2019.12.061",
        "achadoResumo": "Frango de varejo no Sul do Brasil: ocorrência combinada de 70% de Campylobacter termotolerante (enumeração em 60% das amostras), maioria C. jejuni, também C. coli — frango como fonte relevante de enterite alimentar."
      },
      {
        "autores": "EFSA Panel on Biological Hazards (BIOHAZ)",
        "ano": 2010,
        "titulo": "Scientific Opinion on Quantification of the risk posed by broiler meat to human campylobacteriosis in the EU",
        "fonte": "EFSA Journal",
        "url": "https://doi.org/10.2903/j.efsa.2010.1437",
        "achadoResumo": "Manipulação, preparo e consumo de carne de frango podem responder por 20-30% dos casos humanos de campilobacteriose na UE, e o reservatório frango como um todo por 50-80%; estimativas europeias, não prevalência brasileira."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Poultry meat inspection: EFSA reviews risks for public health",
        "orgao": "EFSA",
        "ano": 2012,
        "url": "https://www.efsa.europa.eu/en/press/news/120629",
        "uso": "EFSA classifica Campylobacter spp. e Salmonella spp. como perigos biológicos prioritários na inspeção de carne de aves; inspeção tradicional não os detecta, exigindo intervenções baseadas em risco."
      }
    ],
    "areas": [
      "carnes",
      "mercado"
    ],
    "produtosPadraoIds": [
      "produto-carneo-temperado"
    ],
    "pacTemas": [
      "PPHO",
      "PSO",
      "APPCC e processo",
      "Controle de Temperaturas",
      "Higiene, Treinamento e Saúde de Operários"
    ],
    "observacao": "Sem limite legal brasileiro de produto verificado nesta rodada (IN 161/2022 categorias 5/6 não trazem Campylobacter no texto localizado; tabela pós-IN 313/2024 a conferir). Controle é de processo e de preparo, não de laudo de liberação. produtos_categorias mantém ['pescado'] por exigência do esquema desta frente; o perigo é de mercado (aves). Sem limite legal brasileiro registrado nesta coleta. Anotação de aula da RT (graduação IFFar): o frango é o reservatório clássico e a água também veicula; o risco se concentra na contaminação cruzada na cozinha/manipulação e no cozimento insuficiente.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "listeria-monocytogenes-prontos-refrigerados",
    "nome": "Listeria monocytogenes em alimentos prontos refrigerados de longa vida útil",
    "categoria": "biologico",
    "ondeAparece": "Saladas prontas, hortifruti cortado, refeições refrigeradas e produtos prontos para consumo; persiste em ambientes úmidos/frios (ralos, fatiadores, esteiras) e cresce sob refrigeração.",
    "setores": [
      "corte",
      "embalagem",
      "camara fria",
      "exposicao"
    ],
    "limitesLegais": [
      {
        "parametro": "Listeria monocytogenes — alimentos prontos para consumo",
        "limite": "≤10² (100)",
        "unidade": "UFC/g ou mL",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Art. 4º e Anexo II",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente. Exceções de pesquisa regular no art. 4º, parágrafo único (validade <5 dias, pH≤4,4, aw≤0,92 etc.)."
      },
      {
        "parametro": "Listeria monocytogenes — prontos para o consumo (n=5, c=0, m=10², M=–)",
        "limite": "100",
        "unidade": "UFC/g ou mL",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo II, item a",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 161/2022; Anexo II inalterado pela IN 313/2024"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Listeria monocytogenes",
        "limite": "≤100",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo II",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente."
      }
    ],
    "controles": "Programa de monitoramento ambiental (zonas 1-4); higienização e desmontagem de equipamentos; controle de condensação/ralos; vida útil validada; temperatura de refrigeração monitorada.",
    "referenciasCientificas": [
      {
        "autores": "du Toit SA, Rip D",
        "ano": 2024,
        "titulo": "Exploring the genetic variability, virulence factors, and antibiotic resistance of Listeria monocytogenes from fresh produce, ready-to-eat hummus, and food-processing environments",
        "fonte": "Journal of Food Science 89(11):6916-6945",
        "url": "https://doi.org/10.1111/1750-3841.17399",
        "achadoResumo": "Revisão: L. monocytogenes é ubíqua e persistente em instalações; RTE refrigerados consumidos sem novo processo são preocupação crescente; contaminação vem sobretudo do ambiente de processamento."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 161/2022, Anexo II",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "uso": "Limite e exceções de pesquisa regular"
      }
    ],
    "areas": [
      "hortifruti",
      "refeicoes_prontas",
      "mercado",
      "transversal"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Testes Microbiológicos e Físico-Químicos",
      "PPHO",
      "Controle de Temperaturas",
      "Armazenamento e validade"
    ],
    "observacao": "Limite de 100 UFC/g não dispensa controle ambiental: crescimento durante a vida útil pode elevar contagem inicial baixa. Fecha a lacuna §64: agora com n/c (5/0 prontos; 10/0 lactentes). Mel, chocolate, pães/biscoitos etc. estão fora da pesquisa regular pelo art.4º — não cobrar Listeria nesses produtos por esta norma. Lactentes/fins especiais: n=10, c=0, ausência em 25 g/mL (Anexo II, item b).",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "migracao-embalagem-bpa-plasticos",
    "nome": "Migração de substâncias de embalagem plástica/revestimento (ex.: BPA) para o alimento",
    "categoria": "quimico",
    "ondeAparece": "Embalagem não indicada para o tipo de alimento/temperatura (gorduroso, ácido, quente, micro-ondas), material sem laudo de migração ou reutilização indevida.",
    "setores": [
      "embalagem",
      "armazenamento",
      "expedicao"
    ],
    "limitesLegais": [
      {
        "parametro": "Migração total — embalagens/equipamentos plásticos em contato com alimentos",
        "limite": "10",
        "unidade": "mg/dm² de superfície de contato",
        "normaSlug": "res-anvisa-105-1999",
        "norma": "Resolução ANVISA nº 105/1999 c/ RDC 589/2021",
        "artigo": "Anexo, item 5.1",
        "fonteUrl": "https://anttlegis.antt.gov.br/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RES&numeroAto=00000105&seqAto=000&valorAno=1999&orgao=ANVISA/MS&cod_modulo=161&cod_menu=8262",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 589/2021 substituiu 8 mg/dm² por 10 mg/dm²"
      },
      {
        "parametro": "Migração total expressa em mg/kg (volume definido, relação real S/V; lactentes/<3 anos; vedação)",
        "limite": "60",
        "unidade": "mg/kg de simulante",
        "normaSlug": "res-anvisa-105-1999",
        "norma": "Resolução ANVISA nº 105/1999 c/ RDC 589/2021",
        "artigo": "Anexo, itens 5.1.1, 5.2, 5.3",
        "fonteUrl": "https://anttlegis.antt.gov.br/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RES&numeroAto=00000105&seqAto=000&valorAno=1999&orgao=ANVISA/MS&cod_modulo=161&cod_menu=8262",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 589/2021 substituiu 50 mg/kg por 60 mg/kg"
      },
      {
        "parametro": "Migração específica de BPA (bisfenol A) de materiais plásticos em contato com alimentos — LME",
        "limite": "0,05",
        "unidade": "mg/kg de simulante",
        "normaSlug": "rdc-anvisa-56-2012",
        "norma": "RDC ANVISA nº 56/2012 c/ RDC 589/2021 (lista positiva de monômeros)",
        "artigo": "Lista positiva — BPA (conferir item na lista consolidada)",
        "fonteUrl": "https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/bisfenol-a",
        "verificadoEm": "2026-12-11",
        "genealogia": "LME era 0,6 mg/kg e caiu para 0,05 mg/kg pela RDC 589/2021 (internalização GMC 19/2021), confirmado na página oficial da ANVISA sobre BPA (§75). Genealogia: RDC 40/2011 → RDC 56/2012 (proibido em artigos p/ lactentes/<3 anos) → RDC 326/2019 (excluído como aditivo). RDC 854/2024 é de materiais metálicos e NÃO altera este LME. Proibição geral em plásticos é só proposta BR no Mercosul (2025), não vigente. Lei 15.566/2026 proíbe mamadeiras/bicos/chupetas com BPA (DOU 04/12/2026, vigor em 180 dias), sem mexer no LME."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Especificação do material por uso (alimento, temperatura, tempo); laudo de migração total/específica do fornecedor; não reutilizar embalagem descartável; segregação de material não alimentar.",
    "referenciasCientificas": [
      {
        "autores": "EFSA CEP Panel (Lambré C et al.)",
        "ano": 2023,
        "titulo": "Re-evaluation of the risks to public health related to the presence of bisphenol A (BPA) in foodstuffs",
        "fonte": "EFSA Journal 21(4):e06857",
        "url": "https://doi.org/10.2903/j.efsa.2023.6857",
        "achadoResumo": "EFSA fixou TDI de 0,2 ng/kg pc/dia para BPA e concluiu preocupação de saúde, pois exposições dietéticas estimadas excediam a TDI em 2-3 ordens de magnitude (avaliação europeia, não limite brasileiro)."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Panorama dos regulamentos ANVISA sobre plásticos em contato com alimentos (ITAL/CETEA)",
        "orgao": "ITAL",
        "ano": 2019,
        "url": "http://www.ital.agricultura.sp.gov.br/arquivos/cetea/informativo/v31n3/artigos/v31n3_artigo1.pdf",
        "uso": "Mapeia RDC 105/1999, RDC 17/2008, RDC 51/2010, RDC 52/2010 e migração total 50 mg/kg ou 8 mg/dm² — conferir texto oficial vigente antes de gravar limite"
      }
    ],
    "areas": [
      "transversal",
      "mercado",
      "refeicoes_prontas"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Controle de Matéria-Prima e Embalagens",
      "Qualificação de fornecedores"
    ],
    "observacao": "§75: LME de BPA fechado em fonte oficial ANVISA — 0,05 mg/kg (RDC 56/2012 c/ RDC 589/2021; 0,6 é histórico revogado). Migração total 10 mg/dm² / 60 mg/kg já fechada. RDC 854/2024 (metálicos) não altera o LME; proibição geral em plásticos ainda é proposta Mercosul (2025), não vigente; Lei 15.566/2026 (mamadeiras/bicos/chupetas, vigor em 180 dias do DOU 04/12/2026) não muda o LME. Genealogia: RDC 51/2010 (migração), RDC 56/2012 (monômeros), RDC 326/2019 (aditivos, substituiu RDC 17/2008), RDC 52/2010 (corantes), RDC 88/2016 (celulósicos). §78: escopo do LME é monômero/material plástico em contato com alimentos sob Anvisa (RDC 56/2012 c/ RDC 589/2021), 0,05 mg/kg — não é limite genérico de BPA em qualquer material. A UE é mais rígida: o Regulamento (UE) 2024/3190 proíbe o uso de BPA em materiais em contato com alimentos (transições próprias; EUR-Lex, conferido em 11/12/2026) — produto destinado à UE não se avalia pelo LME brasileiro.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "ocratoxina-a-cereais-cafe",
    "nome": "Ocratoxina A em cereais, café e frutas secas",
    "categoria": "quimico",
    "ondeAparece": "Cereais e derivados, café torrado/solúvel, frutas secas, especiarias; Aspergillus/Penicillium em armazenamento úmido.",
    "setores": [
      "recebimento",
      "armazenamento"
    ],
    "limitesLegais": [
      {
        "parametro": "Ocratoxina A — cereais e produtos de cereais, incl. cevada maltada",
        "limite": "10",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II, item 2.5",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      },
      {
        "parametro": "Ocratoxina A — café torrado (moído ou em grão) e café solúvel",
        "limite": "10",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II, item 2.5",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      },
      {
        "parametro": "Ocratoxina A — cereais para posterior processamento",
        "limite": "20",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II, item 2.5",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Ocratoxina A — café torrado",
        "limite": "10",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II, 2.5",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      }
    ],
    "controles": "Umidade de armazenamento; laudo de fornecedor para café/cereais; seleção e limpeza de grãos; controle de condensação.",
    "referenciasCientificas": [
      {
        "autores": "EFSA CONTAM Panel (Schrenk D et al.)",
        "ano": 2020,
        "titulo": "Risk assessment of ochratoxin A in food",
        "fonte": "EFSA Journal 18(5):e06113",
        "url": "https://doi.org/10.2903/j.efsa.2020.6113",
        "achadoResumo": "OTA produzida por Aspergillus/Penicillium, nefrotóxica e genotóxica; EFSA não manteve valor-guia de saúde e usou margem de exposição, indicando possível preocupação para alguns grupos."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 160/2022, Anexo II",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "uso": "LMT por categoria"
      }
    ],
    "areas": [
      "graos_cereais",
      "mercado"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Armazenamento e validade",
      "Qualificação de fornecedores"
    ],
    "observacao": "Não citar RDC 7/2011 como vigente para OTA — limites atuais estão na IN 160/2022. Valores da §64 confirmados e vigentes. Não importar limites da UE (mais baixos) como se fossem brasileiros.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "pragas-vetor-contaminacao",
    "nome": "Pragas sinantrópicas como vetor (moscas, baratas, roedores) e contaminação por fezes/fragmentos",
    "categoria": "biologico",
    "ondeAparece": "Áreas de resíduos, ralos, depósito de grãos e exposição; insetos/roedores transportam Salmonella/E. coli no corpo e nas fezes e contaminam superfícies/alimento exposto.",
    "setores": [
      "armazenamento",
      "preparo",
      "residuos",
      "exposicao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Manejo integrado de pragas com monitoramento e tendência; vedação de aberturas/telas; manejo de resíduos e água parada; armazenamento elevado e afastado da parede; ação corretiva por evidência (fezes, captura), não só aplicação química.",
    "referenciasCientificas": [
      {
        "autores": "Fazion JP et al.",
        "ano": 2023,
        "titulo": "A systematic review of experimental studies on Salmonella persistence in insects",
        "fonte": "npj Science of Food",
        "url": "https://www.researchgate.net/publication/373462843_A_systematic_review_of_experimental_studies_on_Salmonella_persistence_in_insects",
        "achadoResumo": "Revisão de 36 estudos: Salmonella persistiu por semanas em moscas e por >10 meses em Blattella germanica em estudo experimental; Periplaneta americana excretou Salmonella nas fezes por 44 dias."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC nº 623/2022 — matérias estranhas indicativas de risco",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "http://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=119&data=16/03/2022&captchafield=firstAccess",
        "uso": "Insetos que contatam fezes/lixo e roedores são matérias estranhas indicativas de risco à saúde"
      }
    ],
    "areas": [
      "transversal",
      "mercado",
      "refeicoes_prontas",
      "graos_cereais"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Controle de Pragas",
      "Manutenção das Instalações e Equipamentos",
      "PPHO"
    ],
    "observacao": "Perigo é o vetor + agente veiculado; 'presença de praga' sem evidência de contato com alimento é não conformidade de BPF, e com fezes/fragmento no alimento vira matéria estranha indicativa de risco (RDC 623/2022).",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "residuos-agrotoxicos-hortifruti",
    "nome": "Resíduos de agrotóxicos acima do LMR ou não autorizados em hortifruti",
    "categoria": "quimico",
    "ondeAparece": "Frutas, hortaliças e grãos de origem vegetal; uso fora da recomendação, carência não respeitada ou ingrediente ativo não autorizado para a cultura. Frutas, hortaliças e grãos com resíduo acima do LMR, substância não autorizada para a cultura ou proibida; controle do varejo é sobretudo origem, rastreabilidade e giro, não remoção por lavagem.",
    "setores": [
      "recebimento",
      "exposicao",
      "venda a granel",
      "recepcao",
      "hortifruti",
      "armazenamento",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Fornecedor rastreável com receituário/registro de aplicação quando aplicável; lavagem reduz resíduo superficial mas não corrige LMR; monitoramento por amostragem orientado pelo PARA; recolhimento por lote. Fornecedor identificado com nota/origem por lote e canal de comunicação para alerta/recolhimento; Não comprar de origem informal sem identificação para revenda fracionada; Separar produto com suspeita/alerta oficial e não 'lavar e vender' como correção de resíduo; Higienização de hortaliças para consumo cru como medida microbiológica, sem alegar eliminação de agrotóxico; Registro de fornecedor por dia/lote no hortifruti para rastrear reclamação ou alerta.",
    "referenciasCientificas": [
      {
        "autores": "ANVISA — Programa PARA",
        "ano": 2024,
        "titulo": "Resultados do monitoramento de agrotóxicos em alimentos — ciclo 2023 (divulgação 11/12/2024)",
        "fonte": "ANVISA (gov.br)",
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/agrotoxicos/programa-de-analise-de-residuos-em-alimentos",
        "achadoResumo": "Ciclo 2023: 3.294 amostras de 14 alimentos, busca de 338 agrotóxicos; 22 amostras (0,67%) com potencial de risco agudo, sem situação de risco crônico; inconformidade de LMR não equivale automaticamente a risco."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Programa de Análise de Resíduos de Agrotóxicos em Alimentos (PARA)",
        "orgao": "ANVISA",
        "ano": 2023,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/agrotoxicos/programa-de-analise-de-residuos-em-alimentos",
        "uso": "Monitoramento oficial; LMR são por ingrediente ativo × cultura nas monografias ANVISA"
      },
      {
        "titulo": "Programa de Análise de Resíduos de Agrotóxicos em Alimentos (PARA) — Relatório ciclo 2024, Plano Plurianual 2023-2025",
        "orgao": "ANVISA (gov.br)",
        "ano": 2025,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/agrotoxicos/programa-de-analise-de-residuos-em-alimentos/arquivos/relatorio-para-2024/@@display-file/file",
        "uso": "Ciclo 2024: 3.084 amostras de 14 alimentos, até 338 agrotóxicos pesquisados; 79,4% satisfatórias e 20,6% insatisfatórias quanto ao LMR; 12 amostras (0,39%) com potencial de risco agudo nas condições da avaliação."
      },
      {
        "titulo": "Monografias de agrotóxicos / Painel de Monografias",
        "orgao": "ANVISA (gov.br)",
        "ano": 2026,
        "url": "https://www.gov.br/anvisa/pt-br/acessoainformacao/dadosabertos/informacoes-analiticas/monografias-de-agrotoxicos",
        "uso": "Consulta oficial ativo × cultura × LMR; monografias individuais em gov.br/anvisa/.../monografias-autorizadas/."
      }
    ],
    "areas": [
      "hortifruti",
      "mercado"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Rastreabilidade e Recall",
      "Testes Microbiológicos e Físico-Químicos",
      "Controle de Matéria-Prima e Embalagens"
    ],
    "observacao": "Sem LMR genérico: limite legal depende de ingrediente ativo × cultura (monografia ANVISA). Não gravar número único; laudo deve citar ativo, cultura e monografia vigente na data. Sem LMR numérico registrado: LMR é por ingrediente ativo x cultura e exige consulta à monografia vigente da ANVISA para cada combinação — não resumir em um número único. produtos_categorias mantém ['pescado'] por esquema; perigo é de mercado. Sem LMR único: laudo deve citar ativo, cultura, modalidade, definição de resíduo e monografia vigente. Ativo sem autorização para a cultura = resíduo não autorizado (não comparar com LMR de outra cultura).",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "salmonella-hortifruti-minimamente-processado",
    "nome": "Salmonella spp. em hortifruti minimamente processado e saladas prontas",
    "categoria": "biologico",
    "ondeAparece": "Folhosas, brotos, frutas fracionadas e saladas consumidas cruas; contaminação por água de irrigação/lavagem, solo/esterco, manipulador e contaminação cruzada no corte/embalagem, sem etapa letal posterior.",
    "setores": [
      "recebimento",
      "higienizacao",
      "corte",
      "embalagem",
      "exposicao refrigerada"
    ],
    "limitesLegais": [
      {
        "parametro": "Salmonella spp. — hortaliças/frutas preparadas sanificadas e alimentos preparados vegetais sem calor",
        "limite": "ausência em 25 g (n=5/10 conforme categoria, c=0)",
        "unidade": "presença/ausência em 25 g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, categorias de frutas/hortaliças e cat. 21(c)",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente."
      },
      {
        "parametro": "Escherichia coli (indicador) — idem",
        "limite": "m=10², M=10²–10³ conforme categoria específica",
        "unidade": "UFC ou NMP/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I (conferir categoria exata do produto)",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Salmonella spp.",
        "limite": "ausência",
        "unidade": "/25 g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente."
      }
    ],
    "controles": "Qualificação de fornecedor e água; higienização validada (concentração/tempo de sanitizante); separação cru/pronto; cadeia do frio; higiene de manipuladores; rastreabilidade de lote.",
    "referenciasCientificas": [
      {
        "autores": "Herman KM, Hall AJ, Gould LH",
        "ano": 2015,
        "titulo": "Outbreaks attributed to fresh leafy vegetables, United States, 1973–2012",
        "fonte": "Epidemiology and Infection 143(14):3011-3021",
        "url": "https://doi.org/10.1017/S0950268815000047",
        "achadoResumo": "606 surtos por folhosas (1973-2012, EUA); Salmonella respondeu por 11% dos surtos com etiologia confirmada, atrás de norovírus e STEC."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 161/2022 — padrões microbiológicos",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "uso": "Limite legal e plano de amostragem"
      }
    ],
    "areas": [
      "hortifruti",
      "refeicoes_prontas",
      "mercado"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "PPHO",
      "Qualificação de fornecedores",
      "Controle de Temperaturas",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Plano n/c/m/M varia por categoria específica; RT deve enquadrar o produto antes de interpretar laudo. Não usar RDC 12/2001 (revogada).",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "sulfitos-sensiveis-asma",
    "nome": "Sulfitos (SO2/metabissulfito) em frutas secas, sucos e preparações — sensíveis/asma",
    "categoria": "alergenico",
    "ondeAparece": "Frutas desidratadas, sucos, conservas e preparações tratadas com metabissulfito para evitar escurecimento; dose excessiva ou não declarada.",
    "setores": [
      "recebimento",
      "preparo",
      "rotulagem"
    ],
    "limitesLegais": [
      {
        "parametro": "Sulfitos (INS 220-226,228,539) como SO2 residual — crustáceos frescos/resfriados/congelados, só na matéria-prima após a captura",
        "limite": "100",
        "unidade": "mg/kg como SO2 residual",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211/2023",
        "artigo": "Anexo III categoria 09.1.2",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "Consolidação RDC 778/2023+IN 211/2023 (revogou RDC 329/2019 pescado — ver A07)"
      },
      {
        "parametro": "Sulfitos como SO2 residual — frutas secas/desidratadas (damasco 2000; uva passa 1500; coco ralado 200)",
        "limite": "1000",
        "unidade": "mg/kg como SO2 residual",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211/2023",
        "artigo": "Anexo III categoria 04.6",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "Consolidação RDC 778/2023+IN 211/2023"
      },
      {
        "parametro": "Sulfitos como SO2 residual — suco/néctar/polpa/água de coco (caju 200)",
        "limite": "50",
        "unidade": "mg/kg como SO2 residual",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211/2023",
        "artigo": "Anexo III categoria 04.4",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "Nota do caju com redação da IN 432/2026 no consolidado"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Dosagem conforme categoria permitida; declaração no rótulo/lista de ingredientes; não usar em hortifruti cru para 'maquiar' frescor; fornecedor com especificação de SO2 residual.",
    "referenciasCientificas": [
      {
        "autores": "Vally H, Misso NLA, Madan V",
        "ano": 2009,
        "titulo": "Clinical effects of sulphite additives",
        "fonte": "Clinical & Experimental Allergy 39(11):1643-1651",
        "url": "https://doi.org/10.1111/j.1365-2222.2009.03362.x",
        "achadoResumo": "Sulfitos podem induzir de dermatite/urticária a reações asmáticas/anafiláticas potencialmente fatais em sensíveis; prevalência relatada de 3-10% entre asmáticos que ingerem esses aditivos."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "hortifruti",
      "mercado",
      "refeicoes_prontas"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Formulação e aditivos",
      "Rotulagem",
      "Qualificação de fornecedores"
    ],
    "observacao": "Categoria 'alergenico' aqui é funcional (hipersensibilidade), não alergia IgE clássica nem item do Anexo III da RDC 727 verificado. Limite de uso é por categoria de alimento/aditivo — não verificado nesta frente (a_conferir). Parcial: preparações 04.2/04.3/04.5 não foram lidas — não extrapolar os valores de 04.4/04.6 para compotas/conservas sem abrir a categoria. Não gravar limite numérico de sulfito para carnes: não há autorização nas categorias 08.2 verificadas. Sulfito em embutido/carne é achado de não conformidade ou de transferência a justificar, não 'dentro do limite'. Sulfito NÃO é alergênico do Anexo III no Brasil hoje: cobrar declaração como aditivo (art.12), não advertência ALÉRGICOS. Gergelim e moluscos também não estão no Anexo III vigente. NÃO gravar 10 mg/kg como limite/dever de declaração: é proposta em diálogo setorial. Registrar só como tendência regulatória (Codex) na observação, com data.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "aminas-biogenicas-embutidos-fermentados",
    "nome": "Aminas biogênicas (histamina, tiramina, putrescina, cadaverina) em embutidos fermentados",
    "categoria": "quimico",
    "ondeAparece": "Salame e embutidos fermentados/maturados, produtos de fermentação espontânea ou com matéria-prima de baixa qualidade microbiológica; descarboxilação de aminoácidos por microbiota durante fermentação/maturação e armazenamento.",
    "setores": [
      "industrializacao",
      "maturacao",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Matéria-prima fresca e fria, cultura starter descarboxilase-negativa quando usada, controle de tempo/temperatura/pH/Aa da fermentação e maturação, higiene para reduzir Enterobacteriaceae, validade e armazenamento controlados.",
    "referenciasCientificas": [
      {
        "autores": "Sivamaruthi, B.S.; Kesika, P.; Chaiyasut, C.",
        "ano": 2021,
        "titulo": "A narrative review on biogenic amines in fermented fish and meat products",
        "fonte": "Journal of Food Science and Technology",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8021659/",
        "achadoResumo": "Revisão narrativa: embutidos de carne fermentados estão entre os produtos com altas aminas biogênicas; formação por descarboxilação microbiana de aminoácidos; prevenção por cultura starter, controle de fatores ambientais/físicos, higiene e monitoramento regular. DOI 10.1007/s13197-020-04686-x."
      },
      {
        "autores": "Suzzi, G.; Gardini, F.",
        "ano": 2003,
        "titulo": "Biogenic amines in dry fermented sausages: a review",
        "fonte": "International Journal of Food Microbiology",
        "url": "https://doi.org/10.1016/S0168-1605(03)00080-1",
        "achadoResumo": "Revisão clássica: embutidos fermentados secos acumulam sobretudo tiramina (médias em torno de 200 mg/kg, acima de 600 mg/kg em alguns), putrescina e cadaverina; conteúdo depende da microbiota descarboxilase-positiva e das condições de processo."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "salame",
      "salaminho-tipo-alemao",
      "linguica-colonial"
    ],
    "pacTemas": [
      "APPCC e processo",
      "Controle de Matéria-Prima e Embalagens",
      "PPHO",
      "Armazenamento e validade"
    ],
    "observacao": "Sem limite legal brasileiro para aminas biogênicas em embutidos verificado nesta rodada (limite de histamina conhecido é de pescado, não transferir). Uso prático: indicador de processo/qualidade da fermentação, não critério de liberação sem norma aplicável.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "cisticercose-taenia-bovina-suina",
    "nome": "Cisticercose bovina e suína (complexo teníase-cisticercose)",
    "categoria": "biologico",
    "ondeAparece": "Carcaças bovinas (Cysticercus bovis/Taenia saginata) e suínas (C. cellulosae/T. solium), músculos de eleição (mastigação, língua, coração, diafragma, esôfago, fígado) e musculatura da carcaça; carne crua/malpassada com cisto viável transmite teníase.",
    "setores": [
      "abatedouro",
      "desossa",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Cisticercose bovina — infecção intensa (≥8 cistos: ≥4 locais de eleição + ≥4 quarto dianteiro/traseiro no DIF)",
        "limite": "Condenação da carcaça",
        "unidade": "cistos viáveis/calcificados",
        "normaSlug": "decreto-9013-2017-riispoa",
        "norma": "Decreto nº 9.013/2017 (RIISPOA)",
        "artigo": "Art. 185 caput e §1º",
        "fonteUrl": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "verificadoEm": "2026-12-11",
        "genealogia": "Redação do Decreto 10.468/2020"
      },
      {
        "parametro": "Cisticercose bovina — infecção leve/moderada (não intensa)",
        "limite": "Tratamento condicional pelo frio ou calor, após remoção das áreas atingidas",
        "unidade": "destinação",
        "normaSlug": "decreto-9013-2017-riispoa",
        "norma": "Decreto nº 9.013/2017 (RIISPOA)",
        "artigo": "Art. 185 §2º",
        "fonteUrl": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "verificadoEm": "2026-12-11",
        "genealogia": "Redação do Decreto 10.468/2020; §§3º-4º revogados"
      },
      {
        "parametro": "Cisticercose suína — infecção intensa (≥2 cistos locais de eleição + ≥2 paleta/lombo/pernil)",
        "limite": "Condenação da carcaça (banha por fusão pode aproveitar tecido adiposo)",
        "unidade": "cistos viáveis/calcificados",
        "normaSlug": "decreto-9013-2017-riispoa",
        "norma": "Decreto nº 9.013/2017 (RIISPOA)",
        "artigo": "Art. 197 caput, §1º e §7º",
        "fonteUrl": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "verificadoEm": "2026-12-11",
        "genealogia": "Texto original mantido no consolidado"
      },
      {
        "parametro": "Cisticercose suína — >1 cisto não intensa: calor; 1 viável: frio/salga; 1 calcificado: liberação após remoção",
        "limite": "Aproveitamento condicional / liberação conforme o caso",
        "unidade": "destinação",
        "normaSlug": "decreto-9013-2017-riispoa",
        "norma": "Decreto nº 9.013/2017 (RIISPOA)",
        "artigo": "Art. 197 §§2º-4º",
        "fonteUrl": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "verificadoEm": "2026-12-11",
        "genealogia": "Texto original mantido no consolidado"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Inspeção post mortem nos locais de eleição, destinação conforme RIISPOA (condenação na infecção intensa; tratamento condicional pelo frio ou calor nas infecções leves/moderadas, após remoção das áreas atingidas), procedência inspecionada, saneamento e controle de acesso de animais a esgoto/fezes humanas na origem.",
    "referenciasCientificas": [
      {
        "autores": "Autores do estudo em abatedouros do Estado de São Paulo (Rev. Bras. Ciênc. Vet., 2016)",
        "ano": 2016,
        "titulo": "Cisticercose suína e bovina — ocorrência em abatedouros do Estado de São Paulo, Brasil",
        "fonte": "Revista Brasileira de Ciência Veterinária",
        "url": "https://doi.editoracubo.com.br/10.4322/rbcv.2016.015",
        "achadoResumo": "56 abatedouros sob inspeção estadual (SISP), 2008–2013: cisticercos em 0,01% dos suínos (125/1.305.723) e 1,69% dos bovinos (24.278/1.434.445), maioria calcificados; maior ocorrência bovina indica necessidade de boas práticas na criação."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Decreto nº 9.013/2017 (RIISPOA), art. 185, com redação do Decreto nº 10.468/2020 — cisticercose bovina",
        "orgao": "MAPA (gov.br)",
        "ano": 2020,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/camaras-setoriais-tematicas/camaras-setoriais-1/DecretoRevisaoRIISPOA2020Cisticercose.pdf",
        "uso": "Infecção intensa (pelo menos oito cistos viáveis ou calcificados na distribuição definida): condenação. Infecções leves/moderadas: tratamento condicional pelo frio ou pelo calor após remoção e condenação das áreas atingidas. Apresentação oficial MAPA da alteração de 2020."
      }
    ],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "produto-carneo-temperado"
    ],
    "pacTemas": [
      "Controle de Matéria-Prima e Embalagens",
      "Boas práticas agropecuárias/apícolas"
    ],
    "observacao": "Critério é de julgamento/destinação de carcaça na inspeção, não limite de laudo de produto acabado. Confirmar redação vigente completa do art. 185 e dispositivos da cisticercose suína no texto consolidado do RIISPOA (Planalto) antes de parametrizar — ver a_conferir. Não usar a regra antiga bovina de '1 cisto calcificado libera': revogada em 2020 — hoje leve/moderada bovina vai p/ frio ou calor. Na suína essa liberação continua valendo p/ 1 calcificado. Ovina: infecção intensa (≥5 cistos) = condenação (RIISPOA). Anotação de aula da RT (graduação IFFar; validade conferida na §67): o destino na cisticercose é por espécie, número e viabilidade dos cistos no RIISPOA vigente — não vale a regra genérica 'localizada libera': bovina leve/moderada vai a tratamento condicional pelo frio ou calor após remoção das áreas (art. 185, redação do Decreto 10.468/2020; a liberação de 1 cisto calcificado foi revogada) e intensa condena; suína só libera direto com um único cisto calcificado após remoção, único viável vai a frio/salga, intermediária a calor e intensa condena (art. 197) — conferir o artigo antes de decidir.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "clostridium-botulinum-toxina-botulinica",
    "nome": "Clostridium botulinum e toxina botulínica em conservas e curados",
    "categoria": "biologico",
    "ondeAparece": "Conservas cárneas, embutidos curados/cozidos embalados a vácuo ou atmosfera modificada, conserva de ovos; ambiente anaeróbio, pH e Aa favoráveis e falha de processo térmico ou de cura permitem germinação e toxinogênese.",
    "setores": [
      "industrializacao",
      "conservas",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Processo térmico validado para o produto/embalagem, controle de pH/Aa/sal/nitrito dentro da formulação validada, integridade de embalagem hermética, refrigeração quando exigida, descarte de lata estufada/danificada sem prova sensorial.",
    "referenciasCientificas": [
      {
        "autores": "Lee, S. et al.",
        "ano": 2018,
        "titulo": "Microbiological safety of processed meat products formulated with low nitrite concentration — A review",
        "fonte": "Asian-Australasian Journal of Animal Sciences",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6043430/",
        "achadoResumo": "Revisão: nitrito inibe C. botulinum (botulismo potencialmente letal) em carnes processadas; reduzir/remover nitrito sem barreiras combinadas (pH baixo, sal elevado etc.) expõe ao risco de botulismo e de outros patógenos. DOI 10.5713/ajas.17.0675."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 211/2023 — aditivos alimentares (Anexo III, categoria 08.2.1.1)",
        "orgao": "ANVISA/MS",
        "ano": 2023,
        "url": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "uso": "Limites de nitrito/nitrato em produtos cárneos processados industrializados frescos (ver perigo nitrito-nitrato); cura é barreira antibotulínica, não apenas cor/sabor."
      }
    ],
    "areas": [
      "carnes",
      "ovos"
    ],
    "produtosPadraoIds": [
      "carne-bovina-em-conserva",
      "presunto-cozido",
      "conserva-de-ovos"
    ],
    "pacTemas": [
      "APPCC e processo",
      "Formulação e aditivos",
      "Controle de Matéria-Prima e Embalagens",
      "Controle de Temperaturas"
    ],
    "observacao": "Sem limite legal de toxina/esporos em produto verificado nesta rodada; controle é de processo validado. Qualquer redução de nitrito exige validação do conjunto de barreiras — não tratar 'sem nitrito' como automaticamente mais seguro.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "clostridium-perfringens-carnes-cozidas",
    "nome": "Clostridium perfringens em carnes cozidas e preparações com carne",
    "categoria": "biologico",
    "ondeAparece": "Carnes cozidas em grandes volumes, molhos e preparações com carne resfriadas lentamente ou mantidas mornas; esporos sobrevivem à cocção e germinam no resfriamento lento.",
    "setores": [
      "industrializacao",
      "servico_alimentacao",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Clostridium perfringens/g — alimentos preparados prontos para consumo elaborados com calor, somente preparações com carnes (n=5, c=1, m=10², M=5×10²)",
        "limite": "m=100; M=500",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161, de 1º/07/2022",
        "artigo": "Anexo I, categoria 21, alínea a",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 724/2022 revogou RDC 331/2019; IN 161/2022 revogou IN 60/2019, IN 79/2020 e IN 110/2021 (consolidação ANVISA 2022); IN 313/2024 alterou categorias 5 e 6 do Anexo I e revogou o Anexo IV da IN 161/2022 — tabela consolidada pós-2024 das categorias 5/6 a conferir antes de uso em laudo."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Clostridium perfringens/g em preparações prontas com carnes (n=5, c=1)",
        "limite": "m=100; M=500",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, categoria 21, alínea a",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 724/2022 revogou RDC 331/2019; IN 161/2022 revogou IN 60/2019, IN 79/2020 e IN 110/2021 (consolidação ANVISA 2022); IN 313/2024 alterou categorias 5 e 6 do Anexo I e revogou o Anexo IV da IN 161/2022 — tabela consolidada pós-2024 das categorias 5/6 a conferir antes de uso em laudo."
      }
    ],
    "controles": "Resfriamento rápido em porções rasas, manutenção quente fora da faixa de crescimento, reaquecimento completo uma única vez, controle de tempo/temperatura registrado.",
    "referenciasCientificas": [
      {
        "autores": "Grass, J.E. et al.",
        "ano": 2013,
        "titulo": "Epidemiology of Foodborne Disease Outbreaks Caused by Clostridium perfringens, United States, 1998–2010",
        "fonte": "Foodborne Pathogens and Disease",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4595929/",
        "achadoResumo": "289 surtos confirmados (1998–2010, EUA): entre os atribuídos a um único alimento, carne bovina 46%, aves 30% e suína 16% — 92% carnes/aves; prevenção por evitar contaminação da carne crua e por manipulação/preparo adequados. DOI 10.1089/fpd.2012.1316."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 161/2022 — padrões microbiológicos",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Critério de C. perfringens apenas para preparações prontas com carnes (categoria 21a)."
      }
    ],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "carne-bovina-em-conserva",
      "pate"
    ],
    "pacTemas": [
      "Controle de Temperaturas",
      "APPCC e processo"
    ],
    "observacao": "Critério legal localizado é restrito a alimentos preparados prontos para consumo com carnes; não extrapolar para carne crua ou embutido sem enquadramento de categoria.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "contato-cruzado-alergenicos-derivados-carneos",
    "nome": "Contato cruzado com alergênicos (leite, soja, trigo/glúten e ovo) em derivados cárneos",
    "categoria": "alergenico",
    "ondeAparece": "Embutidos e empanados produzidos em linha compartilhada com produtos contendo leite, proteína de soja, trigo/farinha de rosca ou ovo; retrabalho, utensílios, fatiadoras e embalagem compartilhados.",
    "setores": [
      "industrializacao",
      "fatiamento_embalagem",
      "varejo",
      "servico_alimentacao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Mapeamento de alergênicos por produto/linha, sequenciamento de produção, limpeza validada entre trocas, segregação de ingredientes e retrabalho identificado, conferência de rótulo por lote e declaração 'pode conter' somente quando a ausência de contato cruzado não puder ser garantida após o programa de controle.",
    "referenciasCientificas": [
      {
        "autores": "Caubet, J.-C.; Kondo, Y.; Urisu, A.; Nowak-Węgrzyn, A.",
        "ano": 2011,
        "titulo": "Molecular diagnosis of egg allergy",
        "fonte": "Current Opinion in Allergy and Clinical Immunology",
        "url": "https://pubmed.ncbi.nlm.nih.gov/21467927/",
        "achadoResumo": "Sustenta a relevância clínica de traços de proteína de ovo para indivíduos sensíveis (ovomucóide/ovalbumina); para leite, soja e trigo a sustentação desta entrada é a lista oficial de alergênicos de declaração obrigatória, não estudo de prevalência em embutidos."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC ANVISA nº 26/2015 — rotulagem de alergênicos",
        "orgao": "ANVISA/MS",
        "ano": 2015,
        "url": "https://bvs.saude.gov.br/bvs/saudelegis/anvisa/2015/rdc0026_26_06_2015.pdf",
        "uso": "Define contaminação cruzada como presença de alergênico não adicionado intencionalmente, decorrente de produção, manipulação, armazenamento, embalagem, transporte ou contaminação ambiental; exige Programa de Controle de Alergênicos."
      },
      {
        "titulo": "Anvisa e as medidas de segurança alimentar",
        "orgao": "ANVISA (gov.br)",
        "ano": 2019,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2019/anvisa-e-as-medidas-de-seguranca-alimentar",
        "uso": "Lista de declaração obrigatória inclui trigo, ovos, soja e leite de todos os mamíferos; 'Pode conter' quando não for possível garantir ausência de contaminação cruzada."
      }
    ],
    "areas": [
      "carnes",
      "ovos"
    ],
    "produtosPadraoIds": [
      "mortadela",
      "salsicha",
      "presunto-cozido"
    ],
    "pacTemas": [
      "Gestão de alergênicos",
      "PPHO",
      "PSO"
    ],
    "observacao": "Sem limite numérico verificado e sem estudo brasileiro de prevalência de traços em embutidos localizado nesta rodada; entrada sustentada pela norma de rotulagem/controle. 'Pode conter' não substitui limpeza e segregação.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "ecoli-stec-carne-bovina",
    "nome": "Escherichia coli produtora de toxina Shiga (STEC) em carne bovina",
    "categoria": "biologico",
    "ondeAparece": "Carne bovina crua, retalhos de desossa, carne moída e hambúrguer cru; contaminação fecal/de couro no abate e moagem que internaliza o patógeno.",
    "setores": [
      "abatedouro",
      "desossa",
      "industrializacao",
      "varejo",
      "servico_alimentacao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Higiene de abate e esfola, controle de contaminação fecal visível, resfriamento rápido, moagem com matéria-prima controlada, cozimento completo do hambúrguer, autocontrole STEC em retalhos conforme programa oficial quando aplicável ao estabelecimento registrado no DIPOA.",
    "referenciasCientificas": [
      {
        "autores": "Bergamini, A.M.M.; Simões, M.; Irino, K.; Gomes, T.A.T.; Guth, B.E.C.",
        "ano": 2007,
        "titulo": "Prevalence and characteristics of Shiga toxin-producing Escherichia coli (STEC) strains in ground beef in São Paulo, Brazil",
        "fonte": "Brazilian Journal of Microbiology (SciELO)",
        "url": "http://www.scielo.br/scielo.php?script=sci_arttext&pid=S1517-83822007000300032&tlng=en",
        "achadoResumo": "250 amostras de carne moída crua (Ribeirão Preto e Campinas, 2002): STEC em 4/114 amostras de Ribeirão Preto (3,5%), com genes stx1/stx2 e ehxA; autores destacam carne moída como veículo importante e necessidade de vigilância."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN SDA nº 60, de 20/12/2018 — controle microbiológico em carcaças suínas e carcaça/carne bovinas (DIPOA)",
        "orgao": "MAPA/SDA",
        "ano": 2018,
        "url": "https://www.defesa.agricultura.sp.gov.br/legislacoes/instrucao-normativa-sda-60-de-20-12-2018,1235.html",
        "uso": "Estabelece coleta para Enterobacteriaceae e Salmonella spp. em carcaças e STEC em carne bovina (sorogrupos O157:H7, O26, O45, O103, O111, O121 e O145; carne de eleição: retalhos de desossa) em abatedouros registrados no DIPOA, com previsão nos programas de autocontrole."
      }
    ],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "carne-moida",
      "hamburguer"
    ],
    "pacTemas": [
      "PPHO",
      "Testes Microbiológicos e Físico-Químicos",
      "APPCC e processo",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Sem limite legal de produto registrado: o critério oficial localizado é de controle de processo/autocontrole (IN SDA 60/2018, âmbito DIPOA), não padrão microbiológico de produto acabado na IN 161/2022 (que usa E. coli genérica como indicador nas categorias de carnes, tabela pós-IN 313/2024 a conferir). Não transformar ausência em laudo de STEC sem método e plano oficiais aplicáveis ao tipo de estabelecimento. Anotação de aula da RT (graduação IFFar): a E. coli se lê por patotipo: a STEC produtora de Shiga é a de interesse em carne bovina (síndrome hemolítico-urêmica); o controle é higiênico no abate (evitar contaminação fecal da carcaça) e térmico no preparo, não visual.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "fragmentos-fisicos-osso-metal-plastico-vidro",
    "nome": "Fragmentos físicos (osso, metal, plástico, vidro e outros corpos estranhos)",
    "categoria": "fisico",
    "ondeAparece": "Embutidos, hambúrguer, nuggets/empanados, carne moída e cortes desossados (osso, cartilagem dura, metal de equipamento, plástico de embalagem/utensílio, vidro); ovo líquido/derivado (casca).",
    "setores": [
      "desossa",
      "industrializacao",
      "beneficiamento_ovos",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Areia ou cinzas insolúveis em ácido — alimentos em geral",
        "limite": "1.5",
        "unidade": "%",
        "normaSlug": "rdc-anvisa-623-2022",
        "norma": "RDC ANVISA nº 623/2022",
        "artigo": "Anexo I, grupo 7",
        "fonteUrl": "http://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=119&data=16/03/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Revoga RDC 14/2014 (art.11)"
      },
      {
        "parametro": "Ácaros mortos — alimentos em geral (alíquota do método AOAC/FDA)",
        "limite": "5",
        "unidade": "ácaros mortos/alíquota",
        "normaSlug": "rdc-anvisa-623-2022",
        "norma": "RDC ANVISA nº 623/2022",
        "artigo": "Anexo II",
        "fonteUrl": "http://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=119&data=16/03/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Revoga RDC 14/2014 (art.11)"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Desossa e inspeção visual, manutenção preventiva e controle de peças/ferramentas, detector de metais/raio-X quando aplicável ao processo, peneiras/filtros em ovo líquido, controle de vidro e plástico quebrável na área, investigação de reclamação com retenção de lote.",
    "referenciasCientificas": [
      {
        "autores": "Cavalheiro et al.",
        "ano": 2020,
        "titulo": "Physical hazards in meat products: Consumers' complaints found on a Brazilian website",
        "fonte": "Estudo de reclamações de consumidores no Brasil (2016–2018)",
        "url": "https://www.researchgate.net/publication/335804098_Physical_hazards_in_meat_products_Consumers'_complaints_found_on_a_Brazilian_website",
        "achadoResumo": "408 reclamações brasileiras (2016–2018) de perigos físicos em carnes e derivados: linguiças 33,33%, hambúrgueres 17,89%, frango fresco 12,25% e nuggets 9,80%; materiais: ossos 26,96%, plástico 25,24%, insetos 11,26% e metal 8,82%; autores recomendam detector de metais, sensores e raio-X."
      },
      {
        "autores": "Revisão em Heliyon, 2023",
        "ano": 2023,
        "titulo": "Detection and prevention of foreign material in food: A review",
        "fonte": "Heliyon",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10558841/",
        "achadoResumo": "Revisão: material estranho responde por cerca de um em cada dez recalls de alimentos em 20 anos, com fragmentos de plástico como queixa mais comum; classifica perigos intrínsecos (osso) e extrínsecos (metal, vidro, plástico) e métodos de detecção/prevenção. DOI 10.1016/j.heliyon.2023.e19574."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "carnes",
      "ovos"
    ],
    "produtosPadraoIds": [
      "linguica",
      "hamburguer",
      "carne-moida",
      "ovo-liquido-resfriado"
    ],
    "pacTemas": [
      "Manutenção das Instalações e Equipamentos",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Sem limite legal numérico (tamanho/quantidade) brasileiro verificado nesta rodada; critério prático é ausência de corpo estranho perigoso e investigação de causa. Não importar limites de agências estrangeiras como se fossem norma brasileira. Pescado, carnes, ovos, leite e mel NÃO têm tolerância numérica própria na RDC 623: matéria de risco ou de falha de BP não prevista = desacordo (art.9º III), salvo areia 1,5% e ácaros 5/alíquota de 'alimentos em geral' e ácaros em queijo. Espinha/osso como defeito segue norma específica do produto (art.2º parágrafo único), mas fragmento de osso rígido ≥7 mm é matéria de risco.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "listeria-monocytogenes-prontos-consumo",
    "nome": "Listeria monocytogenes em produtos cárneos prontos para consumo",
    "categoria": "biologico",
    "ondeAparece": "Presunto, mortadela, salsicha, salame fatiado, patês e outros prontos para consumo refrigerados de longa validade; recontaminação pós-cocção no fatiamento/embalagem e crescimento lento sob refrigeração. Ovo cozido descascado/conserva também entra como pronto para consumo.",
    "setores": [
      "industrializacao",
      "fatiamento_embalagem",
      "varejo",
      "servico_alimentacao"
    ],
    "limitesLegais": [
      {
        "parametro": "Listeria monocytogenes em alimentos prontos para consumo em geral",
        "limite": "máx. 100 (10²)",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161, de 1º/07/2022",
        "artigo": "Art. 4º e Anexo II",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 724/2022 revogou RDC 331/2019; IN 161/2022 revogou IN 60/2019, IN 79/2020 e IN 110/2021 (consolidação ANVISA 2022); IN 313/2024 alterou categorias 5 e 6 do Anexo I e revogou o Anexo IV da IN 161/2022 — tabela consolidada pós-2024 das categorias 5/6 a conferir antes de uso em laudo. Anexo II trata especificamente de L. monocytogenes em prontos para consumo, com exceções de pesquisa regular (validade <5 dias, pH≤4,4, Aa≤0,92 ou pH≤5,0+Aa≤0,94, entre outras)."
      },
      {
        "parametro": "Listeria monocytogenes em alimentos prontos para consumo destinados a lactentes ou fins especiais",
        "limite": "ausência em 25 g",
        "unidade": "presença/ausência em 25 g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161, de 1º/07/2022",
        "artigo": "Art. 4º e Anexo II",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 724/2022 revogou RDC 331/2019; IN 161/2022 revogou IN 60/2019, IN 79/2020 e IN 110/2021 (consolidação ANVISA 2022); IN 313/2024 alterou categorias 5 e 6 do Anexo I e revogou o Anexo IV da IN 161/2022 — tabela consolidada pós-2024 das categorias 5/6 a conferir antes de uso em laudo."
      },
      {
        "parametro": "Listeria monocytogenes — prontos para o consumo (n=5, c=0, m=10², M=–)",
        "limite": "100",
        "unidade": "UFC/g ou mL",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo II, item a",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 161/2022; Anexo II inalterado pela IN 313/2024"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Listeria monocytogenes — prontos para consumo em geral",
        "limite": "máx. 100",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo II",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 724/2022 revogou RDC 331/2019; IN 161/2022 revogou IN 60/2019, IN 79/2020 e IN 110/2021 (consolidação ANVISA 2022); IN 313/2024 alterou categorias 5 e 6 do Anexo I e revogou o Anexo IV da IN 161/2022 — tabela consolidada pós-2024 das categorias 5/6 a conferir antes de uso em laudo."
      }
    ],
    "controles": "Barreira pós-processo (área limpa), sanitização de fatiadoras e superfícies, monitoramento ambiental, controle de validade e temperatura, formulação (pH/Aa/sal) validada, segregação de produto cru e cozido.",
    "referenciasCientificas": [
      {
        "autores": "Cavalcanti, A.A.C. et al.",
        "ano": 2022,
        "titulo": "The prevalence of Listeria monocytogenes in meat products in Brazil: A systematic literature review and meta-analysis",
        "fonte": "Research in Veterinary Science",
        "url": "https://pubmed.ncbi.nlm.nih.gov/35217271/",
        "achadoResumo": "Meta-análise brasileira (29 publicações, 2009–2019): prevalência combinada de 13% em produtos cárneos (14% crus, 11% prontos para consumo), maior em produtos suínos e no varejo (19%); sorotipos 4b, 1/2a, 1/2b e 1/2c predominantes. DOI 10.1016/j.rvsc.2022.02.015."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 161/2022 — padrões microbiológicos (Anexo II: Listeria)",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Limite em prontos para consumo e exceções de pesquisa regular do art. 4º."
      }
    ],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "presunto-cozido",
      "mortadela",
      "salsicha",
      "salame"
    ],
    "pacTemas": [
      "Testes Microbiológicos e Físico-Químicos",
      "PPHO",
      "Controle de Temperaturas",
      "Armazenamento e validade",
      "APPCC e processo"
    ],
    "observacao": "Plano de amostragem (n/c) do Anexo II a confirmar na tabela consolidada antes de parametrizar laudo; limite de 100 UFC/g e ausência/25 g para lactentes/fins especiais verificados em fonte secundária técnica e na estrutura da norma — ver a_conferir. Fecha a lacuna §64: agora com n/c (5/0 prontos; 10/0 lactentes). Mel, chocolate, pães/biscoitos etc. estão fora da pesquisa regular pelo art.4º — não cobrar Listeria nesses produtos por esta norma. Lactentes/fins especiais: n=10, c=0, ausência em 25 g/mL (Anexo II, item b). Anotação de aula da RT (graduação IFFar; validade conferida na §67): a Listeria tolera sal e continua se multiplicando sob refrigeração — por isso produtos prontos para consumo refrigerados exigem controle de tempo de prateleira e higiene rigorosa pós-processo; gestantes/recém-nascidos, idosos e imunocomprometidos são os grupos de maior risco.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "metais-chumbo-cadmio-carnes-visceras-ovos",
    "nome": "Metais contaminantes (chumbo e cádmio) em carnes, vísceras e ovos",
    "categoria": "quimico",
    "ondeAparece": "Fígado e rim (acúmulo), carnes em geral e ovos; exposição ambiental do animal via água, solo e ração, idade do animal e região de produção.",
    "setores": [
      "producao_primaria",
      "abatedouro",
      "beneficiamento_ovos",
      "industrializacao"
    ],
    "limitesLegais": [
      {
        "parametro": "Arsênio total — carnes de bovinos, ovinos, suínos, caprinos e aves de curral, derivados crus, congelados ou refrigerados, embutidos e empanados crus",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Arsênio total — fígado de bovinos, ovinos, suínos, caprinos e aves de curral",
        "limite": "1,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Arsênio total — rins de bovinos, ovinos, suínos, caprinos",
        "limite": "1,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Arsênio total — miúdos comestíveis, exceto fígado e rins",
        "limite": "1,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Arsênio total — ovos e produtos de ovos",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — carnes de bovinos, ovinos, suínos, caprinos e aves de curral, derivados crus, congelados ou refrigerados, embutidos e empanados crus",
        "limite": "0,05",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — fígado de bovinos, ovinos, suínos, caprinos e aves de curral",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — rins de bovinos, ovinos, suínos, caprinos",
        "limite": "1,00",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Chumbo — carnes de bovinos, ovinos, suínos, caprinos e aves de curral, derivados crus, congelados ou refrigerados, embutidos e empanados crus",
        "limite": "0,10",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Chumbo — fígado de bovinos, ovinos, suínos, caprinos e aves de curral",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Chumbo — rins de bovinos, ovinos, suínos, caprinos",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Chumbo — miúdos comestíveis, exceto fígado e rins",
        "limite": "0,50",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Chumbo — ovos e produtos de ovos",
        "limite": "0,10",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Procedência e rastreabilidade, controle de água/ração na origem, monitoramento dirigido em vísceras quando houver risco regional, não usar víscera de animal velho/de origem desconhecida em produto para público vulnerável sem avaliação.",
    "referenciasCientificas": [
      {
        "autores": "Aljazzar, A. et al.",
        "ano": 2021,
        "titulo": "Content of total aflatoxin, lead, and cadmium in the bovine meat and edible offal: study of their human dietary intake, health risk assessment, and molecular biomarkers",
        "fonte": "Environmental Science and Pollution Research",
        "url": "https://pubmed.ncbi.nlm.nih.gov/34170471/",
        "achadoResumo": "Tecidos comestíveis bovinos: fígado e rins foram as maiores fontes de exposição dietética a chumbo e cádmio entre os tecidos examinados, acima do músculo; consumo excessivo de vísceras pode ser preocupação de saúde pública, sobretudo para crianças. DOI 10.1007/s11356-021-12641-2."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Publicação da Anvisa esclarece dúvidas sobre contaminantes em alimentos (RDC 487/2021 e IN 88/2021)",
        "orgao": "ANVISA (gov.br)",
        "ano": 2021,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2021/publicacao-da-anvisa-esclarece-duvidas-sobre-contaminantes-em-alimentos",
        "uso": "RDC 487/2021 estabelece requisitos gerais e IN 88/2021 os limites máximos tolerados (LMT) de contaminantes; publicados em 26/03/2021, em vigor desde 03/05/2021."
      },
      {
        "titulo": "IN ANVISA nº 160/2022 — LMT de contaminantes (DOU nº 126, 06/07/2022, Seção 1, p. 227 ss.; texto integral conferido na reprodução oficial DGAV/PT do DOU)",
        "orgao": "ANVISA/MS (DOU/Imprensa Nacional)",
        "ano": 2022,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "uso": "Anexo I (metais, itens 1.1 As, 1.2 Cd, 1.3 Pb, 1.6 Hg), Anexo II (micotoxinas), Anexo III (3.1 benzo(a)pireno, 3.2 dioxinas/PCB). Reprodução integral aberta: https://www.dgav.pt/wp-content/uploads/2022/11/IN-No-160-DE-1°-DE-JULHO-DE-2022-Lista-contaminantes-e-toxinas.pdf"
      },
      {
        "titulo": "Regulação de alimentos: consolidação de atos normativos (RDC 722/2022 e IN 160/2022)",
        "orgao": "ANVISA (gov.br)",
        "ano": 2022,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2022/regulacao-de-alimentos-consolidacao-de-atos-normativos",
        "uso": "Genealogia oficial: RDC 722/2022 revisou a RDC 487/2021; IN 160/2022 revisou/consolidou IN 88/2021, 115/2021 e 152/2022, sem alteração de mérito."
      }
    ],
    "areas": [
      "carnes",
      "ovos"
    ],
    "produtosPadraoIds": [
      "carne-moida",
      "ovo-em-natureza-categoria-a"
    ],
    "pacTemas": [
      "Controle de Matéria-Prima e Embalagens",
      "Testes Microbiológicos e Físico-Químicos",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Limites numéricos por metal × categoria NÃO registrados: o anexo da IN 88/2021 (com alterações IN 115/2021 e IN 152/2022 localizadas) não foi aberto linha a linha nesta rodada, e valores da RDC 42/2013 (MERCOSUL) não foram usados sem confirmar a genealogia frente à RDC 487/2021/IN 88/2021 — ver a_conferir. Não parametrizar laudo de Pb/Cd sem a linha vigente da IN 88/2021. IN 88/2021, IN 115/2021 e IN 152/2022 estão REVOGADAS pela IN 160/2022 (art. 6º) — não parametrizar laudo por elas nem pela RDC 42/2013. No item 1.2 (Cd) NÃO há linha específica para ovos/produtos de ovos nem para miúdos exceto fígado/rins: sem LMT específico nessas matrizes na IN 160/2022 (não transplantar o valor de carnes). Categoria de carnes abrange derivados crus, embutidos e empanados crus; produto cozido/transformado segue RDC 722/2022 art. 7º (derivação a partir do ingrediente listado). Marco vigente: RDC 722/2022 (requisitos/princípios/métodos; revogou RDC 487/2021) + IN 160/2022 (LMT; revogou IN 88/2021, 115/2021 e 152/2022). Qualquer citação a IN 88/115/152 ou RDC 42/2013 como vigente está errada. Valores de minuta/CP não são LMT vigente. Antes de laudar Pb em alimento infantil, fumonisinas ou melamina, confirmar se a alteração pós-CP já foi publicada no DOU.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "nitrito-nitrato-embutidos",
    "nome": "Nitrito e nitrato em excesso em produtos cárneos processados",
    "categoria": "quimico",
    "ondeAparece": "Embutidos e curados (linguiça frescal, presunto, mortadela, salsicha, salame, bacon); erro de dosagem de sal de cura, mistura não homogênea e uso em produto/categoria sem autorização.",
    "setores": [
      "industrializacao",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Nitrito de potássio (INS 249) e nitrito de sódio (INS 250), sozinhos ou combinados — produtos cárneos processados industrializados frescos (08.2.1.1)",
        "limite": "máx. 150",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211, de 1º/03/2023",
        "artigo": "Art. 4º e Anexo III, categoria 08.2.1.1",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 211/2023 nos termos da RDC 778/2023; Anexo III alterado por INs posteriores (ex.: IN 267/2023, IN 356/2025, IN 370/2025 em outras linhas) — conferir linha vigente da categoria antes do laudo. Não usar limites da IN MAPA 21/2017 (revogada, âmbito pescado)."
      },
      {
        "parametro": "Nitrato de sódio (INS 251) e nitrato de potássio (INS 252), sozinhos ou combinados — 08.2.1.1",
        "limite": "máx. 300",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211, de 1º/03/2023",
        "artigo": "Art. 4º e Anexo III, categoria 08.2.1.1",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "Idem genealogia acima."
      },
      {
        "parametro": "Soma de nitritos e nitratos como quantidade máxima residual, expressa como nitrito de sódio — 08.2.1.1",
        "limite": "máx. 150",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211, de 1º/03/2023",
        "artigo": "Anexo III, categoria 08.2.1.1, notas dos INS 249–252",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "Idem genealogia acima."
      },
      {
        "parametro": "Nitrito+nitrato INS 249+250+251+252 sozinhos/combinados — conservas cárneas/mistas",
        "limite": "150",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211/2023",
        "artigo": "Anexo III categoria 08.2.3.1",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "Consolidação RDC 778/2023+IN 211/2023"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Nitrito residual (INS 249+250) — 08.2.1.1",
        "limite": "máx. 150",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211/2023",
        "artigo": "Anexo III, 08.2.1.1",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "Conferir categoria exata do produto (fresco/seco/cozido/salgado/conserva têm linhas próprias no Anexo III)."
      },
      {
        "parametro": "Nitrato (INS 251+252) — 08.2.1.1",
        "limite": "máx. 300",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211/2023",
        "artigo": "Anexo III, 08.2.1.1",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "Soma residual nitritos+nitratos ≤150 mg/kg como nitrito de sódio."
      }
    ],
    "controles": "Dosagem por formulação validada com balança calibrada e dupla conferência do sal de cura, homogeneização, identificação e armazenamento segregado de nitrito/nitrato, análise residual periódica, nunca compensar falha higiênica com mais conservante.",
    "referenciasCientificas": [
      {
        "autores": "Lee, S. et al.",
        "ano": 2018,
        "titulo": "Microbiological safety of processed meat products formulated with low nitrite concentration — A review",
        "fonte": "Asian-Australasian Journal of Animal Sciences",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6043430/",
        "achadoResumo": "Revisão: nitrito inibe C. botulinum e fixa cor, mas pode formar compostos N-nitrosos considerados carcinogênicos; o equilíbrio é dose dentro do limite com barreiras combinadas, não excesso nem remoção sem validação."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 211/2023 — funções, limites e condições de uso de aditivos (Anexo III)",
        "orgao": "ANVISA/MS",
        "ano": 2023,
        "url": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "uso": "Categoria 08.2.1.1 verificada linha a linha: INS 249/250 máx. 150 mg/kg; INS 251/252 máx. 300 mg/kg; soma residual ≤150 mg/kg como nitrito de sódio."
      }
    ],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "linguica",
      "presunto-cozido",
      "mortadela",
      "salsicha",
      "salame"
    ],
    "pacTemas": [
      "Formulação e aditivos",
      "Calibração e Aferição de Instrumentos",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "Valores verificados apenas para 08.2.1.1 (processados industrializados frescos). Outras subcategorias (secos, cozidos, salgados, conservas) têm linhas próprias no Anexo III — parametrizar por categoria exata, nunca por analogia. Parcial só por 08.2.3.2 semiconservas não lida. Conserva cárnea NÃO tem nitrato 300: teto combinado 150.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "residuos-medicamentos-veterinarios",
    "nome": "Resíduos de medicamentos veterinários acima do LMR (carne e ovos)",
    "categoria": "quimico",
    "ondeAparece": "Músculo, fígado, rim, gordura/pele e ovos de animais tratados sem respeitar período de carência ou com IFA sem LMR definido/proibido; ração e água medicadas na origem.",
    "setores": [
      "producao_primaria",
      "abatedouro",
      "beneficiamento_ovos",
      "industrializacao"
    ],
    "limitesLegais": [
      {
        "parametro": "Eritromicina A — ovo (todas as espécies exceto frango/peru/peixes: 150; frango e peru: 50)",
        "limite": "150 / 50",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (eritromicina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Espectinomicina — frango, ovo",
        "limite": "2000",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (espectinomicina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Febantel/fenbendazol/oxfendazol (soma como sulfona) — aves, ovo",
        "limite": "1300",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (febantel/fenbendazol)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Flubendazol — aves, ovo",
        "limite": "400",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (flubendazol)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Clopidol — frango músculo/fígado/rim/gordura-pele (IN 381/2025)",
        "limite": "4100 / 10400 / 8800 / 2600",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I via IN 381/2025, Anexo",
        "fonteUrl": "https://members.wto.org/crnattachments/2025/TBT/BRA/modification/25_05174_00_x.pdf",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "IFA com LMR não recomendado (Anexo III): carbadox, cloranfenicol, clorpromazina, dimetridazol, estilbenos, fenilbutasona, ipronidazol, metronidazol, nitrofuranos, olaquindox, ronidazol, verde malaquita, violeta genciana",
        "limite": "não recomendado — sem limite tolerado",
        "unidade": "qualitativo",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022, Anexo III",
        "artigo": "Art. 4º + Anexo III",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Cloranfenicol e nitrofuranos — proibidos para uso veterinário e suscetível de emprego na alimentação de todos os animais e insetos",
        "limite": "proibido",
        "unidade": "qualitativo",
        "normaSlug": "in-sda-mapa-9-2003",
        "norma": "IN SDA/MAPA nº 9, de 27/06/2003",
        "artigo": "Ementa/proibição (lista oficial PNCRC/MAPA)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes",
        "verificadoEm": "2026-12-11",
        "genealogia": "Página oficial PNCRC/MAPA lista a IN SDA 9/2003 entre a legislação relacionada vigente do programa (base Portaria SDA/MAPA 1.266/2025)."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Registro de tratamentos e carência na origem, procedência e rastreabilidade de lote, não abater/coletar ovos antes do fim da carência, monitoramento por programa oficial quando aplicável, segregação de lote suspeito.",
    "referenciasCientificas": [
      {
        "autores": "Revisão em Química Nova (SciELO), 2014",
        "ano": 2014,
        "titulo": "Resíduos de medicamentos veterinários em leite e ovos",
        "fonte": "Química Nova",
        "url": "https://new.scielo.br/j/qn/a/C4KBF9kRWBFLpQtdvsFJGgc/?format=pdf&lang=pt&ilang=es",
        "achadoResumo": "Revisão: uso de medicamentos em animais produtores de alimentos pode deixar resíduos em carne, leite e ovos que não devem ultrapassar o LMR; acima do LMR indica uso fora das boas práticas ou produto não autorizado; monitoramento brasileiro pelo PNCRC (MAPA), incluindo carne e ovos."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 162, de 1º/07/2022 — IDA, DRfA e LMR de IFA de medicamentos veterinários",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "uso": "Anexo I: LMR por IFA, espécie e tecido (gordura de aves/suínos inclui pele em proporções naturais); Anexo II: LMR não necessário; Anexo III: LMR não recomendado. Nos termos da RDC 730/2022."
      },
      {
        "titulo": "Consolidação de atos normativos de alimentos (RDC 730/2022 e IN 162/2022)",
        "orgao": "ANVISA (gov.br)",
        "ano": 2022,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2022/regulacao-de-alimentos-consolidacao-de-atos-normativos",
        "uso": "Genealogia: RDC 730/2022 revisou a RDC 328/2019; IN 162/2022 consolidou IN 51/2019, 89/2021 e 117/2022."
      },
      {
        "titulo": "IN ANVISA nº 162/2022 — IDA/DRfA/LMR de IFA de medicamentos veterinários (texto ANVISA hospedado no MAPA/PNCRC)",
        "orgao": "ANVISA/MS via gov.br/agricultura",
        "ano": 2022,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "uso": "Anexos I-III; exemplos desta ficha conferidos linha a linha neste texto. Não substitui o DOU."
      },
      {
        "titulo": "Medicamentos Veterinários — página oficial e Painel de LMR de Medicamentos Veterinários em alimentos de origem animal",
        "orgao": "ANVISA (gov.br)",
        "ano": 2023,
        "url": "https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/medicamentos-veterinarios",
        "uso": "Consulta oficial por IFA/espécie/matriz (painel linkado na página); regra transitória: IFA sem LMR em medicamento registrado até 26/12/2019 = limite máximo de 10 mcg/kg até definição específica (condições na página/RDC 730/2022)."
      },
      {
        "titulo": "IN ANVISA nº 381/2025 — altera a IN 162/2022 (DOU 30/07/2025)",
        "orgao": "ANVISA",
        "ano": 2025,
        "url": "https://members.wto.org/crnattachments/2025/TBT/BRA/modification/25_05174_00_x.pdf",
        "uso": "Inclusões/alterações Anexo I: clopidol, imidacloprida peixes, ivermectina, lufenuron peixes."
      },
      {
        "titulo": "RDC ANVISA nº 984/2025 — altera a RDC 730/2022 (extrapolação de LMR entre espécies)",
        "orgao": "ANVISA (DOU/Imprensa Nacional)",
        "ano": 2025,
        "url": "https://www.in.gov.br/en/web/dou/-/resolucao-da-diretoria-colegiada-anvisa-n-984-de-28-de-julho-de-2025-645203664",
        "uso": "Art. 12-A: requisitos cumulativos de extrapolação; não autoriza extrapolar por conta própria no laudo sem enquadramento."
      },
      {
        "titulo": "PNCRC/Animal — Plano Nacional de Controle de Resíduos e Contaminantes",
        "orgao": "MAPA (gov.br)",
        "ano": 2025,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes",
        "uso": "Base Portaria SDA/MAPA 1.266/2025; limites ANVISA IN 162/2022 e IN 160/2022; legislação de proibições (191/1986, IN SDA 9/2003, 17/2004, 11/2004, 35/2005, 34/2007)."
      }
    ],
    "areas": [
      "carnes",
      "ovos"
    ],
    "produtosPadraoIds": [
      "carne-moida",
      "ovo-em-natureza-categoria-a"
    ],
    "pacTemas": [
      "Rastreabilidade e Recall",
      "Boas práticas agropecuárias/apícolas",
      "Controle de Matéria-Prima e Embalagens",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "Limite é por IFA × espécie × tecido — nenhum valor único registrado aqui para não gerar laudo errado. Parametrizar somente com a linha exata do Anexo I da IN 162/2022 (e alterações posteriores, a conferir) para o analito e a matriz do laudo; IFA de LMR não recomendado (Anexo III) não tem limite tolerado. Tabela completa NÃO transcrita por desenho: LMR só vale na linha exata IFA × espécie × tecido do Anexo I da IN 162/2022 consolidada com IN 241/2023 e IN 381/2025, conferida no Painel de LMR da ANVISA na data do laudo. Exemplos registrados são ilustrativos e verificados. IFA do Anexo III (LMR não recomendado) não tem limite tolerado. Camarão/crustáceos: nenhuma linha específica localizada nos exemplos — não extrapolar de peixes sem enquadramento na RDC 730/2022 art. 12-A (peixes é categoria própria). Verde malaquita consta do Anexo III da IN 162/2022 (sem LMR tolerado em pescado), mas proibição MAPA específica de uso em aquicultura não foi aberta nesta coleta — tratar como não autorizado/LMR não recomendado, sem afirmar norma proibitiva própria. Detecção de IFA do Anexo III não se avalia contra 'limite': é resíduo de substância sem LMR recomendado. Anotação de aula da RT (graduação IFFar): a carência depende de formulação, via, gordura do animal e tecido (leite × carne): lactonas lipofílicas saem devagar pela gordura; na auditoria, perguntar produto, formulação, via, data e registro — o prazo válido é o da bula/registro oficial, nunca o anotado em aula.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "salmonella-spp-carnes-ovos",
    "nome": "Salmonella spp. (incl. S. Enteritidis e S. Typhimurium)",
    "categoria": "biologico",
    "ondeAparece": "Carcaças e cortes crus de aves, bovinos e suínos, carne moída, embutidos crus (linguiça frescal), ovo íntegro cru e derivados não pasteurizados; contaminação fecal no abate, casca/conteúdo do ovo e contato cruzado pós-processo.",
    "setores": [
      "abatedouro",
      "desossa",
      "industrializacao",
      "beneficiamento_ovos",
      "varejo",
      "servico_alimentacao"
    ],
    "limitesLegais": [
      {
        "parametro": "Salmonella em ovo íntegro cru (clara e gema) — plano n=5, c=0",
        "limite": "ausência em 25 g",
        "unidade": "presença/ausência em 25 g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161, de 1º/07/2022",
        "artigo": "Anexo I, categoria de ovos e derivados, alínea a",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 724/2022 revogou RDC 331/2019; IN 161/2022 revogou IN 60/2019, IN 79/2020 e IN 110/2021 (consolidação ANVISA 2022); IN 313/2024 alterou categorias 5 e 6 do Anexo I e revogou o Anexo IV da IN 161/2022 — tabela consolidada pós-2024 das categorias 5/6 a conferir antes de uso em laudo."
      },
      {
        "parametro": "Salmonella spp./25g — carnes cruas bovina/outras, pescado, ovos, queijos, prontos p/ consumo (n=5, c=0)",
        "limite": "Ausência",
        "unidade": "/25g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 6a-6e,7,8,9b,21a,22b",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 313/2024 reescreveu categorias 5/6 e revogou Anexo IV"
      },
      {
        "parametro": "Salmonella spp./25g — carne suína crua/moída/embutido cru (n=5, c=1)",
        "limite": "Ausência (c=1)",
        "unidade": "/25g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 6a/6b/6c (suína)",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "Pós-IN 313/2024; não usar o Anexo IV revogado (c=0 transitório)"
      },
      {
        "parametro": "Salmonella Enteritidis e S. Typhimurium/25g — carne de aves crua/moída (n=5, c=0, cada sorovar)",
        "limite": "Ausência",
        "unidade": "/25g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 5a/5b; art.3º III (monofásica = Typhimurium)",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 313/2024 reescreveu categoria 5"
      },
      {
        "parametro": "Salmonella spp./25g — cozidos/defumados/embutidos cárneos e de aves, moluscos bivalves vivos, lácteos em pó (n=10, c=0)",
        "limite": "Ausência",
        "unidade": "/25g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 5d,6f,7b,9e",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 161/2022 com IN 313/2024 nas categorias 5/6"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Salmonella/25 g em ovo íntegro cru (n=5, c=0)",
        "limite": "ausência",
        "unidade": "25 g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, ovos e derivados, alínea a",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 724/2022 revogou RDC 331/2019; IN 161/2022 revogou IN 60/2019, IN 79/2020 e IN 110/2021 (consolidação ANVISA 2022); IN 313/2024 alterou categorias 5 e 6 do Anexo I e revogou o Anexo IV da IN 161/2022 — tabela consolidada pós-2024 das categorias 5/6 a conferir antes de uso em laudo."
      }
    ],
    "controles": "Controle de plantel e monitoramento conforme programas oficiais; higiene de abate/evisceração sem ruptura de vísceras; separação cru/cozido; cadeia do frio; pasteurização de ovo líquido; cozimento completo; autocontrole microbiológico e segregação de lotes positivos.",
    "referenciasCientificas": [
      {
        "autores": "EFSA Panel on Biological Hazards (BIOHAZ)",
        "ano": 2019,
        "titulo": "Salmonella control in poultry flocks and its public health impact",
        "fonte": "EFSA Journal",
        "url": "https://efsa.onlinelibrary.wiley.com/doi/10.2903/j.efsa.2019.5596",
        "achadoResumo": "Parecer EFSA: controle de Salmonella em plantéis de aves (reprodutoras, poedeiras e frangos) tem impacto mensurável em saúde pública; S. Enteritidis, S. Typhimurium (incl. monofásica) e S. Infantis mantêm relevância como sorovares-alvo."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 161/2022 — padrões microbiológicos dos alimentos",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Padrão de Salmonella em ovos; categorias 5 (aves) e 6 (bovina/suína/outras) alteradas pela IN 313/2024."
      },
      {
        "titulo": "IN nº 313/2024 — altera a IN nº 161/2022",
        "orgao": "ANVISA/MS",
        "ano": 2024,
        "url": "https://www.cidasc.sc.gov.br/inspecao/files/2024/09/ALTERAA_A_O-NA-IN-161-1.pdf",
        "uso": "Alterou categorias 5 e 6 do Anexo I e revogou o Anexo IV (padrão transitório de Salmonella em carne suína); conferir tabela consolidada vigente."
      },
      {
        "titulo": "Regulação de alimentos: consolidação de atos normativos",
        "orgao": "ANVISA (gov.br)",
        "ano": 2022,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2022/regulacao-de-alimentos-consolidacao-de-atos-normativos",
        "uso": "Genealogia: RDC 724/2022 resultou da revisão da RDC 331/2019; IN 161/2022 consolidou IN 60/2019, 79/2020 e 110/2021."
      },
      {
        "titulo": "Portaria SDA/MAPA nº 1.179/2024 — granjas avícolas e beneficiamento de ovos",
        "orgao": "MAPA/SDA",
        "ano": 2024,
        "url": "https://www.defesa.agricultura.sp.gov.br/legislacoes/portaria-sda-mapa-1179-de-05-09-2024,1943.html",
        "uso": "Requisitos de instalações e procedimentos de granjas e unidades de beneficiamento de ovos e derivados."
      }
    ],
    "areas": [
      "carnes",
      "ovos"
    ],
    "produtosPadraoIds": [
      "carne-moida",
      "linguica",
      "ovo-em-natureza-categoria-a",
      "ovo-integral-pasteurizado"
    ],
    "pacTemas": [
      "Testes Microbiológicos e Físico-Químicos",
      "PPHO",
      "Controle de Temperaturas",
      "PSO",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Limite numérico das categorias 5/6 (carnes) NÃO registrado aqui: a IN 313/2024 alterou essas categorias e revogou o Anexo IV; a tabela-anexo consolidada pós-2024 não foi extraível em texto oficial nesta rodada — ver a_conferir. Não usar padrão transitório do Anexo IV revogado. O plano muda por categoria: n=10 nos cozidos/embutidos, bivalves vivos e lácteos em pó; suína crua tolera c=1 desde a IN 313/2024. Anotação de aula da RT (graduação IFFar): animais portadores eliminam Salmonella sem sinais clínicos e a transmissão vertical contamina o ovo por dentro; o controle combina biosseguridade na origem, higiene de abate/coleta e cozimento — inspeção visual não detecta. Classificação de ovos vigente (Portaria SDA/MAPA 1.179/2024, conferida na §67): jumbo ≥68 g, extra 58–67,99 g, grande 48–57,99 g, médio 38–47,99 g; categoria A para venda direta e B só para industrialização; pequenas manchas sanguíneas destinam à categoria B — jumbo não é 'não comercializável' e a antiga faixa 'pequeno' não é a atual.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "staphylococcus-aureus-enterotoxina",
    "nome": "Staphylococcus aureus e enterotoxinas estafilocócicas",
    "categoria": "biologico",
    "ondeAparece": "Produtos cárneos processados e manipulados (presunto, saladas com frango/ovo, patês, embutidos fatiados), ovo cozido manipulado; contaminação por manipulador e manutenção em temperatura inadequada permitem crescimento e produção de enterotoxina termorresistente.",
    "setores": [
      "industrializacao",
      "fatiamento_embalagem",
      "varejo",
      "servico_alimentacao"
    ],
    "limitesLegais": [
      {
        "parametro": "Estafilococos coagulase positiva — maioria das categorias cárneas/pescado/queijos/prontos (planos 5/1 ou 5/2; m=10², M=10³ UFC/g; exceções no texto da ficha)",
        "limite": "1000",
        "unidade": "UFC/g (M)",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 5d,6d,6e,6f,7a,7c,9b,9c,21,22b",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "Valores pós-IN 313/2024 nas categorias 5/6"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Enterotoxinas estafilocócicas — limite de detecção do método (categorias 9, 15 e 22 da IN 161/2022)",
        "limite": "≤ 1",
        "unidade": "ng/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161, de 1º/07/2022",
        "artigo": "Art. 3º, parágrafo único, IV",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 724/2022 revogou RDC 331/2019; IN 161/2022 revogou IN 60/2019, IN 79/2020 e IN 110/2021 (consolidação ANVISA 2022); IN 313/2024 alterou categorias 5 e 6 do Anexo I e revogou o Anexo IV da IN 161/2022 — tabela consolidada pós-2024 das categorias 5/6 a conferir antes de uso em laudo."
      },
      {
        "parametro": "Estafilococos coagulase positiva/g — alimentos preparados prontos para consumo elaborados com calor (n=5, c=2, m=10², M=10³)",
        "limite": "m=100; M=1000",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161, de 1º/07/2022",
        "artigo": "Anexo I, categoria 21, alínea a",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 724/2022 revogou RDC 331/2019; IN 161/2022 revogou IN 60/2019, IN 79/2020 e IN 110/2021 (consolidação ANVISA 2022); IN 313/2024 alterou categorias 5 e 6 do Anexo I e revogou o Anexo IV da IN 161/2022 — tabela consolidada pós-2024 das categorias 5/6 a conferir antes de uso em laudo."
      }
    ],
    "controles": "Higiene e saúde do manipulador, luvas e utensílios, refrigeração, tempo fora de refrigeração controlado, resfriamento rápido, não reaquecer como forma de 'salvar' produto suspeito (toxina pré-formada resiste ao calor).",
    "referenciasCientificas": [
      {
        "autores": "Argudín, M.A. et al.",
        "ano": 2010,
        "titulo": "Food poisoning and Staphylococcus aureus enterotoxins",
        "fonte": "Toxins (Basel)",
        "url": "https://www.ncbi.nlm.nih.gov/pubmed/22069659",
        "achadoResumo": "Revisão: enterotoxinas estafilocócicas são causa maior de intoxicação alimentar, tipicamente após carnes processadas e lácteos contaminados por manipulação inadequada e armazenamento em temperatura elevada; início rápido com náusea e vômito violento."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 161/2022 — padrões microbiológicos",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Critério de estafilococos coagulase positiva em preparados prontos para consumo e limite de detecção do método para enterotoxinas nas categorias indicadas."
      }
    ],
    "areas": [
      "carnes",
      "ovos"
    ],
    "produtosPadraoIds": [
      "presunto-cozido",
      "pate",
      "ovo-integral-pasteurizado"
    ],
    "pacTemas": [
      "Higiene, Treinamento e Saúde de Operários",
      "Controle de Temperaturas",
      "APPCC e processo"
    ],
    "observacao": "Contagem de S. aureus/coagulase positiva é indicador de processo; o perigo é a enterotoxina pré-formada. Padrões por categoria específica de embutido (categorias 5/6) dependem da tabela pós-IN 313/2024 — a conferir. Contagem alta de estafilococos não prova toxina e toxina persiste após morte da bactéria: nas categorias 9/15/22 o critério decisivo é a enterotoxina ausente. Empanados/moídas crus e semielaborados de pescado têm M=10⁴; lácteos em pó m=10/M=10²; gorduras m=5x10²/M=3x10³.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "toxoplasma-gondii-carne-crua-malpassada",
    "nome": "Toxoplasma gondii em carne crua ou malpassada",
    "categoria": "biologico",
    "ondeAparece": "Carne suína, ovina, bovina e de aves crua/malpassada e embutidos crus curados de curta maturação; cistos teciduais viáveis no músculo.",
    "setores": [
      "abatedouro",
      "industrializacao",
      "varejo",
      "servico_alimentacao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Procedência inspecionada, cozimento completo, congelamento conforme processo validado quando aplicável, higiene para não contaminar prontos com carne crua, orientação a gestantes e imunossuprimidos no ponto de venda/serviço.",
    "referenciasCientificas": [
      {
        "autores": "Rossi, G.A.M.; Costa, E.F.; Gabriël, S.; Braga, F.R.",
        "ano": 2022,
        "titulo": "A systematic review and meta-analysis on the occurrence of toxoplasmosis in animals slaughtered in Brazilian abattoirs",
        "fonte": "Animals",
        "url": "http://doi.org/10.3390/ani12223102",
        "achadoResumo": "Meta-análise em abatedouros brasileiros: prevalências estimadas de toxoplasmose de 42,4% (aves), 23,0% (caprinos), 19,9% (suínos), 17,3% (ovinos) e 16,2% (bovinos); alta viabilidade do parasita em bioensaio de animais soropositivos (ovinos 85%, suínos 80%)."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "linguica",
      "linguica-colonial",
      "salame"
    ],
    "pacTemas": [
      "Controle de Matéria-Prima e Embalagens",
      "APPCC e processo",
      "PSO",
      "Rotulagem"
    ],
    "observacao": "Sem limite legal de produto verificado; inspeção post mortem de rotina não detecta cistos de T. gondii de forma confiável — controle prático é procedência, cocção/congelamento validado e comunicação de risco. Prevalências são sorológicas/de ocorrência, não concentração no corte. Anotação de aula da RT (graduação IFFar; validade conferida na §67): carne crua ou malpassada e embutidos crus curados sem processo validado de inativação (ex.: salame, copa) são os veículos clássicos; o gato (felinos) é o hospedeiro definitivo — congelamento e cozimento adequados inativam o cisto. [Surtos PR/SC: a conferir com fonte antes de afirmar.]",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "virus-hepatite-e-carne-suina",
    "nome": "Vírus da hepatite E (HEV-3) em carne e vísceras suínas",
    "categoria": "biologico",
    "ondeAparece": "Carne suína crua/malpassada, fígado suíno e derivados crus curados de curta maturação; reservatório suíno doméstico e silvestre.",
    "setores": [
      "abatedouro",
      "industrializacao",
      "varejo",
      "servico_alimentacao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Procedência inspecionada, cozimento completo de carne e fígado suínos, higiene de abate, não consumir derivados suínos crus de origem não inspecionada, atenção a trabalhadores expostos.",
    "referenciasCientificas": [
      {
        "autores": "Moraes, D.F.S.D. et al.",
        "ano": 2021,
        "titulo": "Systematic Review of Hepatitis E Virus in Brazil: A One-Health Approach of the Human-Animal-Environment Triad",
        "fonte": "Animals (Basel)",
        "url": "https://pubmed.ncbi.nlm.nih.gov:443/34438747/",
        "achadoResumo": "Revisão sistemática brasileira (71 artigos, 1995–2020): único genótipo encontrado no Brasil é o HEV-3, zoonótico e associado ao consumo de carne de animais infectados; maior soroprevalência humana e maior densidade suína na Região Sul, sugerindo vínculo zoonótico."
      },
      {
        "autores": "Moraes, D. F. S. D. et al.",
        "ano": 2021,
        "titulo": "Systematic review of hepatitis E virus in Brazil: a One-Health approach",
        "fonte": "Animals 11(8):2290",
        "url": "https://doi.org/10.3390/ani11082290",
        "achadoResumo": "Revisão 1995-out/2020 (71 artigos): só HEV-3 em humanos, animais e ambiente no Brasil; Sul com maior soroprevalência humana e densidade suína."
      },
      {
        "autores": "Memórias do Instituto Oswaldo Cruz (fígado/bile de suínos, PR)",
        "ano": 2012,
        "titulo": "Hepatitis E virus in liver and bile samples from slaughtered pigs of Brazil",
        "fonte": "Memórias do Instituto Oswaldo Cruz",
        "url": "https://memorias.ioc.fiocruz.br/article/1381/hepatitis-e-virus-in-liver-and-bile-samples-from-slaughtered-pigs-of-brazil",
        "achadoResumo": "118 suínos assintomáticos (SIF, PR): RNA HEV-3b em 2/118 fígados (1,7%) e 1/118 bile (0,84%) por nested RT-PCR."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "linguica",
      "produto-carneo-temperado"
    ],
    "pacTemas": [
      "Controle de Matéria-Prima e Embalagens",
      "APPCC e processo",
      "PPHO"
    ],
    "observacao": "PARCIAL (§65): circulação brasileira de HEV-3 demonstrada (Moraes et al. 2021; fígado 1,7% no PR), mas sem dado brasileiro de prevalência em produto cárneo acabado de varejo nem limite/monitoramento oficial de rotina em carne. Processo/preparo: cocção completa de carne/vísceras suínas, evitar fígado cru/malpassado, evitar contaminação cruzada. RT-PCR é investigação/vigilância, não promessa de ausência por laudo comum.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "yersinia-enterocolitica-carne-suina",
    "nome": "Yersinia enterocolitica patogênica em carne suína",
    "categoria": "biologico",
    "ondeAparece": "Cortes suínos crus, carne moída suína, miúdos e embutidos suínos crus; reservatório suíno (tonsilas) e contaminação na evisceração; crescimento sob refrigeração (psicrotrófica).",
    "setores": [
      "abatedouro",
      "desossa",
      "industrializacao",
      "varejo",
      "servico_alimentacao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Higiene de abate/evisceração com atenção a tonsilas e trato digestório, resfriamento e validade controlados, separação de crus, cozimento completo, evitar consumo de carne suína crua/malpassada.",
    "referenciasCientificas": [
      {
        "autores": "Estudo de carnes de varejo na Letônia (Pathogens, 2021)",
        "ano": 2021,
        "titulo": "Virulence Determinants and Genetic Diversity of Yersinia Species Isolated from Retail Meat",
        "fonte": "Pathogens",
        "url": "http://mdpi.com/2076-0817/11/1/37/htm",
        "achadoResumo": "330 amostras de varejo (bovina e suína): Yersinia spp. em 24%; Y. enterocolitica mais frequente em suína (24%) que bovina (13%); biossorovares patogênicos 2/O:9 e 4/O:3 isolados de suína (3%), com genes de virulência ail, inv, virF, ystA e myfA — suíno como fonte importante de Yersinia patogênica."
      },
      {
        "autores": "Kich, J. D. et al.",
        "ano": 2020,
        "titulo": "Investigation of Listeria monocytogenes, Salmonella enterica and Yersinia enterocolitica in pig carcasses in Southern Brazil",
        "fonte": "Pesquisa Veterinária Brasileira 40(10):781-790",
        "url": "https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1128090/1/final9620.pdf",
        "achadoResumo": "378 carcaças suínas sob SIF em 3 abatedouros do Sul: apenas 1 positiva para Y. enterocolitica (prevalência muito baixa); Salmonella em 17,2%."
      },
      {
        "autores": "Bortoli, E. S. et al.",
        "ano": 2017,
        "titulo": "Pesquisa de Yersinia enterocolitica em suínos abatidos no meio-oeste de Santa Catarina",
        "fonte": "Archives of Veterinary Science 22(1):40-48",
        "url": "https://revistas.ufpr.br/veterinary/article/download/45556/32821/207527",
        "achadoResumo": "44 suínos/220 amostras: 13 positivas (5,91%), sobretudo tonsilas (6); 1 de carne de cabeça — reservatório tonsilar, sem caracterização de patogenicidade no resumo."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "linguica",
      "produto-carneo-temperado"
    ],
    "pacTemas": [
      "PPHO",
      "Controle de Temperaturas",
      "APPCC e processo",
      "PSO"
    ],
    "observacao": "PARCIAL (§65): há evidência brasileira, mas não prevalência atual de cepa patogênica em produto de varejo. Carcaça SIF no Sul 1/378 (Kich et al. 2020); tonsilas em SC com isolamento frequente (Bortoli et al. 2017); linguiça fresca em Porto Alegre 0/96 em estudo antigo (1999, baixa reprodutibilidade em inóculos baixos). Sem limite legal brasileiro de produto verificado. Perigo de processo/preparo (higiene de cabeça/tonsilas, cocção), não de laudo de rotina; isolamento de espécie não prova cepa patogênica sem biotipo/genes de virulência.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "adulteracao-quimica-leite",
    "nome": "Adulteração química do leite (neutralizantes, conservantes/inibidores, reconstituintes)",
    "categoria": "quimico",
    "ondeAparece": "Recebimento de leite cru e leite pasteurizado: aguagem com reconstituintes de densidade/crioscopia, neutralizantes de acidez e inibidores de crescimento microbiano para mascarar má qualidade.",
    "setores": [
      "coleta/transporte",
      "recebimento de leite",
      "beneficiamento"
    ],
    "limitesLegais": [
      {
        "parametro": "Substâncias estranhas à composição (inibidores, neutralizantes, reconstituintes) — leite cru refrigerado e pasteurizado",
        "limite": "não deve apresentar",
        "unidade": "qualitativo (ausência)",
        "normaSlug": "in-mapa-76-2018",
        "norma": "IN MAPA nº 76/2018",
        "artigo": "arts. 6º e 18",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN762018RTIQLeite.pdf",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN MAPA 76/2018 (DOU 30/11/2018), alterada pela IN 58/2019 e IN 55/2020 nos trechos citados; consta na página oficial MAPA de legislação vigente consultada em 2026-12-11."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Índice crioscópico — leite cru refrigerado",
        "limite": "-0,530 a -0,555",
        "unidade": "°H (equivalente a -0,512 a -0,536 °C)",
        "normaSlug": "in-mapa-76-2018",
        "norma": "IN MAPA nº 76/2018",
        "artigo": "art. 5º, IX",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN762018RTIQLeite.pdf",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN MAPA 76/2018 (DOU 30/11/2018), alterada pela IN 58/2019 e IN 55/2020 nos trechos citados; consta na página oficial MAPA de legislação vigente consultada em 2026-12-11."
      }
    ],
    "controles": "Análises de plataforma (crioscopia, densidade, acidez, sólidos) e testes específicos de adulterantes no autocontrole; lacre/rastreabilidade de compartimentos; investigação por fornecedor/rota; rejeição e comunicação ao serviço de inspeção quando confirmado.",
    "referenciasCientificas": [
      {
        "autores": "Costa, A. L. R. da",
        "ano": 2021,
        "titulo": "Incidência de fraudes, alterações e adulterações em leite cru refrigerado comercializado clandestinamente no norte do Tocantins",
        "fonte": "Monografia, Universidade Federal do Tocantins",
        "url": "http://repositorio.uft.edu.br/bitstream/11612/3066/1/Andresson%20Luan%20Ribeiro%20da%20Costa%20-%20TCC%20Monografia%20-%20Zootecnia.pdf",
        "achadoResumo": "Em 18 amostras clandestinas, crioscopia indicou adição de água em 11; não foram detectados conservantes/neutralizantes pesquisados — ilustra fraude volumétrica e limite de extrapolação de estudo local."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN MAPA nº 76/2018 — RTIQ leite",
        "orgao": "MAPA",
        "ano": 2018,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN762018RTIQLeite.pdf",
        "uso": "Proibição de substâncias estranhas e parâmetros físico-químicos de triagem."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "leite-cru-refrigerado",
      "leite-pasteurizado"
    ],
    "pacTemas": [
      "Controle de Matéria-Prima e Embalagens",
      "Controle de Fraudes",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Distinguir: aguagem/reconstituinte é fraude/qualidade com risco indireto (dilui nutrientes e pode veicular contaminantes); neutralizante/conservante tóxico e mascaramento de leite deteriorado têm impacto direto de segurança. Não afirmar presença de formol/peróxido sem laudo específico. [§65: natureza declarada = qualidade/fraude, não perigo sanitário direto salvo ressalvas do texto; permanece na biblioteca e entra na visão própria.] Anotação de aula da RT (graduação IFFar): as fraudes do leite se agrupam em três: conservadoras/inibidoras (ex.: formol), redutoras de acidez (ex.: bicarbonato) e reconstituintes de densidade (ex.: amido); cada uma tem um motivo e um teste — crioscopia denuncia água adicionada e o alizarol lê a estabilidade/acidez. Leite cru refrigerado (IN MAPA 76/2018, conferida na §67): CPP 300.000 UFC/mL e CCS 500.000 CS/mL em média geométrica trimestral (tipo A: 10.000/400.000) — 200 mil de CCS é meta de gestão/mastite subclínica, não o limite legal de tanque; alizarol vermelho-tijolo é o normal, amarelo indica ácido e violeta alcalino (não inverter).",
    "qualidadeFraude": true,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "aflatoxina-m1-leite",
    "nome": "Aflatoxina M1 no leite (carry-over da aflatoxina B1 da ração)",
    "categoria": "quimico",
    "ondeAparece": "Ração/silagem contaminada com aflatoxina B1; leite fluido e derivados concentrados a partir de leite contaminado; pasteurização não é controle confiável de eliminação.",
    "setores": [
      "produção primária (alimentação animal)",
      "recebimento de leite",
      "beneficiamento"
    ],
    "limitesLegais": [
      {
        "parametro": "Aflatoxina M1 — leite fluido",
        "limite": "0.5",
        "unidade": "mcg/L",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022 c/ IN 463/2026",
        "artigo": "Anexo II item 2.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=134&data=06/08/2026&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 463/2026 só explicitou mcg/L"
      },
      {
        "parametro": "Aflatoxina M1 — leite em pó",
        "limite": "5",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II item 2.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Não alterado pela IN 463/2026"
      },
      {
        "parametro": "Aflatoxina M1 — queijos",
        "limite": "2.5",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II item 2.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Não alterado pela IN 463/2026"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Aflatoxina M1 — leite fluido",
        "limite": "0,5",
        "unidade": "mcg/L",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo II, item 2.1, alterada pela IN ANVISA nº 463/2026",
        "artigo": "Anexo II, 2.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=134&data=06/08/2026&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Ver genealogia no limite legal correspondente."
      }
    ],
    "controles": "Controle de fornecedores de ração/milho e armazenamento seco; monitoramento de AFM1 no leite de conjunto/fornecedores de risco; segregação de leite positivo; investigação de origem na dieta do rebanho.",
    "referenciasCientificas": [
      {
        "autores": "EFSA CONTAM Panel; Schrenk, D. et al.",
        "ano": 2020,
        "titulo": "Risk assessment of aflatoxins in food",
        "fonte": "EFSA Journal 18(3):6040",
        "url": "https://doi.org/10.2903/j.efsa.2020.6040",
        "achadoResumo": "Leite líquido e produtos lácteos fermentados foram os principais contribuintes da exposição média a AFM1; carcinogenicidade hepática é o efeito pivotal e margens de exposição <10.000 levantam preocupação."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 463/2026 — altera IN 160/2022 (contaminantes)",
        "orgao": "ANVISA/MS",
        "ano": 2026,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=134&data=06/08/2026&captchafield=firstAccess",
        "uso": "Texto no DOU com o LMT atual de AFM1 em leite fluido."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "leite-pasteurizado",
      "leite-em-po",
      "queijo-minas-padrao"
    ],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "Limites históricos para leite em pó/queijo (RDC 7/2011) não foram incluídos como vigentes: conferir Anexo II consolidado da IN 160/2022 pós-IN 463/2026 antes de laudar essas matrizes (ver a_conferir). Fecha a lacuna §64: leite em pó e queijos TÊM LMT próprio desde 2022 e a IN 463/2026 não os mexeu. Anexo II conferido na publicação do DOU 06/07/2022 (p.227-235). Marco vigente: RDC 722/2022 (requisitos/princípios/métodos; revogou RDC 487/2021) + IN 160/2022 (LMT; revogou IN 88/2021, 115/2021 e 152/2022). Qualquer citação a IN 88/115/152 ou RDC 42/2013 como vigente está errada. Valores de minuta/CP não são LMT vigente. Antes de laudar Pb em alimento infantil, fumonisinas ou melamina, confirmar se a alteração pós-CP já foi publicada no DOU. Anotação de aula da RT (graduação IFFar): a aflatoxina B1 da ração/milho é convertida no animal e excretada como M1 no leite: o controle começa na qualidade do milho e no armazenamento da ração, não no laticínio.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "alergenico-leite-rotulagem-cruzada",
    "nome": "Alergênico leite (proteínas do leite) e contaminação cruzada",
    "categoria": "alergenico",
    "ondeAparece": "Todos os lácteos e alimentos com ingredientes derivados de leite; linhas compartilhadas com produtos sem leite; retrabalho e rotulagem trocada.",
    "setores": [
      "fabricação",
      "envase",
      "rotulagem",
      "expedição"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Gestão de alergênicos: segregação, sequenciamento, limpeza validada, controle de retrabalho, conferência de rótulo/lote e declaração obrigatória; não confundir 'sem lactose' com 'sem leite'.",
    "referenciasCientificas": [
      {
        "autores": "Bahna, S. L.",
        "ano": 2002,
        "titulo": "Cow's milk allergy versus cow milk intolerance",
        "fonte": "Annals of Allergy, Asthma & Immunology 89(6 Suppl 1):56-60",
        "url": "https://doi.org/10.1016/s1081-1206(10)62124-2",
        "achadoResumo": "Alergia ao leite é reação imunológica a proteínas, podendo envolver múltiplos sistemas e anafilaxia; intolerância à lactose é reação não imunológica, em geral gastrointestinal."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Documento de base sobre rotulagem de alergênicos (revisão da RDC 727/2022)",
        "orgao": "ANVISA/GGALI",
        "ano": 2025,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2025/dialogo-setorial-virtual-aborda-revisao-da-rotulagem-de-alimentos-alergenicos/Documentodebasesobrerotulagemdealergnicos.pdf/@@display-file/file",
        "uso": "Registra que RDC 26/2015 foi consolidada, sem alteração de mérito, na RDC 727/2022, norma atual do tema; proposta de revisão em discussão não é norma vigente."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "leite-pasteurizado",
      "queijo-minas-frescal",
      "iogurte",
      "doce-de-leite"
    ],
    "pacTemas": [
      "Gestão de alergênicos",
      "Rotulagem",
      "PPHO"
    ],
    "observacao": "Sem limite numérico legal verificado: controle é declaração + prevenção de cruzada. Leite de todas as espécies de mamíferos consta entre os principais alergênicos na regulamentação brasileira de rotulagem; conferir texto consolidado da RDC 727/2022 para redação exata da advertência. Sulfito NÃO é alergênico do Anexo III no Brasil hoje: cobrar declaração como aditivo (art.12), não advertência ALÉRGICOS. Gergelim e moluscos também não estão no Anexo III vigente.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "bacillus-cereus-lacteos-refrigerados",
    "nome": "Bacillus cereus presuntivo em lácteos refrigerados/pastas e sobremesas",
    "categoria": "biologico",
    "ondeAparece": "Esporos do solo/ambiente e leite cru; pastas/molhos lácteos pasteurizados refrigerados e sobremesas lácteas quando há abuso de temperatura ou vida útil longa.",
    "setores": [
      "recebimento de leite",
      "fabricação de sobremesas/pastas lácteas",
      "câmara fria",
      "expedição"
    ],
    "limitesLegais": [
      {
        "parametro": "Bacillus cereus presuntivo — pasta/molho lácteo pasteurizado refrigerado e sobremesas lácteas",
        "limite": "n=5, c=2, m=100, M=500",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categorias 9h e 9i",
        "artigo": "Anexo I, 9h/9i",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Bacillus cereus presuntivo — sobremesas lácteas refrigeradas",
        "limite": "n=5, c=2, m=100, M=500",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categoria 9i",
        "artigo": "Anexo I, 9i",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      }
    ],
    "controles": "Qualidade do leite cru; tratamento térmico validado sabendo que esporos podem sobreviver; resfriamento rápido; cadeia do frio; vida útil validada; higiene de equipamentos e ingredientes secos.",
    "referenciasCientificas": [
      {
        "autores": "Owusu-Kwarteng, J. et al.",
        "ano": 2017,
        "titulo": "Prevalence, virulence factor genes and antibiotic resistance of Bacillus cereus sensu lato isolated from dairy farms and traditional dairy products",
        "fonte": "BMC Microbiology 17:65",
        "url": "https://doi.org/10.1186/s12866-017-0975-9",
        "achadoResumo": "Em Gana, B. cereus s.l. foi frequente em solo, leite cru e derivados tradicionais, com genes enterotoxigênicos difundidos, embora contagens estivessem em níveis considerados seguros naquele estudo."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 161/2022 — padrões microbiológicos",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Critério apenas nas categorias lácteas indicadas; não generalizar para todo leite/queijo."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "sobremesa-lactea",
      "leite-pasteurizado",
      "requeijao"
    ],
    "pacTemas": [
      "Controle de Temperaturas",
      "Armazenamento e validade",
      "PPHO"
    ],
    "observacao": "Perigo condicionado a crescimento/toxina: presença de esporos em baixo nível é comum; o risco prático cresce com abuso térmico e vida útil. Cereulide em fórmula infantil é tema distinto, em a_conferir.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "brucella-spp-leite-cru",
    "nome": "Brucella spp. em leite cru e derivados não pasteurizados",
    "categoria": "biologico",
    "ondeAparece": "Rebanho infectado; leite cru, queijos frescos/moles de leite cru e derivados sem tratamento térmico eficaz, sobretudo onde brucelose é endêmica ou controle do rebanho é falho.",
    "setores": [
      "produção primária",
      "recebimento de leite",
      "fabricação artesanal de queijos"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Vacinação e testes do rebanho no âmbito do PNCEBT; não usar leite de animal positivo; certificação/controle de propriedade para leite cru artesanal; pasteurização; rastreabilidade de fornecedores.",
    "referenciasCientificas": [
      {
        "autores": "Islam, M. S. et al.",
        "ano": 2023,
        "titulo": "Presence of Brucella spp. in Milk and Dairy Products: A Comprehensive Review and Its Perspectives",
        "fonte": "Journal of Food Quality",
        "url": "https://doi.org/10.1155/2023/2932883",
        "achadoResumo": "Meta-análise de 69 estudos (2001-2022): consumo de leite e derivados não pasteurizados foi a principal via associada à brucelose humana nos estudos revisados; pasteurização e controle do rebanho são medidas centrais."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Legislação em inspeção de produtos de origem animal (página oficial vigente)",
        "orgao": "MAPA",
        "ano": 2026,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "uso": "Base oficial para localizar normas vigentes de inspeção/RTIQ; controle sanitário do rebanho deve ser confirmado na norma do PNCEBT aplicável à espécie/UF."
      },
      {
        "titulo": "IN MAPA nº 73/2019 — boas práticas para leite de produtos lácteos artesanais (selo ARTE)",
        "orgao": "MAPA (texto reproduzido pela Defesa Agropecuária de SP)",
        "ano": 2019,
        "url": "https://www.defesa.agricultura.sp.gov.br/legislacoes/instrucao-normativa-mapa-73-de-23-12-2019,1314.html",
        "uso": "Exige, para leite cru artesanal, propriedade certificada livre de brucelose/tuberculose conforme PNCEBT ou controlada pelo órgão estadual no prazo previsto."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "leite-cru-refrigerado",
      "queijo-minas-frescal"
    ],
    "pacTemas": [
      "Higiene, Treinamento e Saúde de Operários",
      "APPCC e processo",
      "Qualificação de fornecedores"
    ],
    "observacao": "Sem limite numérico em produto verificado: o controle é sanitário (rebanho) + térmico. Não apresentar prevalências estrangeiras como prevalência brasileira. Anotação de aula da RT (graduação IFFar; validade conferida na §67): a pasteurização do leite consolidou-se como barreira contra tuberculose, brucelose e outros patógenos do leite cru: leite cru de rebanho sem controle sanitário é a via clássica; o controle é na origem (rebanho testado/vacinado conforme o PNCEBT) e no tratamento térmico. PNCEBT (IN SDA/MAPA 10/2017, conferido na §67): TAL é monitoramento de rebanho, AAT é triagem individual; B19 em fêmeas de 3 a 8 meses com marca no lado esquerdo.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "stec-escherichia-coli-lacteos",
    "nome": "Escherichia coli produtora de toxina Shiga (STEC) em lácteos de leite cru",
    "categoria": "biologico",
    "ondeAparece": "Contaminação fecal na ordenha; leite cru e queijos de leite cru, inclusive maturados; recontaminação pós-pasteurização.",
    "setores": [
      "produção primária",
      "ordenha",
      "fabricação de queijos de leite cru",
      "maturação"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [
      {
        "parametro": "Escherichia coli — queijos com umidade ≥46% (indicador de higiene, não é critério STEC)",
        "limite": "n=5, c=1, m=100, M=1.000",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categoria 9b",
        "artigo": "Anexo I, 9b",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      },
      {
        "parametro": "Escherichia coli — queijos com umidade <46% (indicador)",
        "limite": "n=5, c=2, m=10, M=100",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categoria 9b",
        "artigo": "Anexo I, 9b",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      }
    ],
    "controles": "Ordenha higiênica e qualidade da água; pasteurização/termização quando aplicável; controle de E. coli como indicador de higiene sem confundir com pesquisa de STEC/stx; validação de maturação; comunicação de risco a grupos vulneráveis.",
    "referenciasCientificas": [
      {
        "autores": "Quinn, O. I. et al.",
        "ano": 2025,
        "titulo": "An outbreak of Shiga Toxin-producing Escherichia coli Serotype O145:H28 Associated with Domestic Travel and Consumption of Unpasteurized Cheese, UK, 2023",
        "fonte": "Journal of Food Protection 88(4):100470",
        "url": "https://doi.org/10.1016/j.jfp.2025.100470",
        "achadoResumo": "Surto com 36 casos ligado a queijo não pasteurizado; cepa em fezes bovinas da fazenda produtora, indicando origem no rebanho/ordenha."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 161/2022 — padrões microbiológicos",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Categoria 9 traz E. coli genérica como indicador em queijos; não foi localizado critério brasileiro específico de STEC/stx para queijo na IN 161/2022."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "leite-cru-refrigerado",
      "queijo-minas-meia-cura"
    ],
    "pacTemas": [
      "Boas práticas agropecuárias/apícolas",
      "APPCC e processo",
      "PPHO"
    ],
    "observacao": "PARCIAL (§65): sem critério BR específico de STEC/stx em queijos verificado; IN 161/2022 usa E. coli genérica por umidade (indicador), que não prova STEC. Queijo de leite cru: controle é processo, não 'laudo STEC negativo' de rotina. Valores de E. coli genérica não transcritos sem anexo oficial vigente.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "listeria-monocytogenes-lacteos-prontos",
    "nome": "Listeria monocytogenes em lácteos prontos para consumo",
    "categoria": "biologico",
    "ondeAparece": "Leite cru, queijos (sobretudo frescos/moles e de leite cru), produtos refrigerados prontos para consumo e ambientes úmidos/pós-processamento com recontaminação.",
    "setores": [
      "recebimento de leite",
      "fabricação de queijos",
      "maturação",
      "envase",
      "câmara fria",
      "expedição"
    ],
    "limitesLegais": [
      {
        "parametro": "Listeria monocytogenes — alimentos prontos para o consumo (geral)",
        "limite": "n=5, c=0, m=100",
        "unidade": "UFC/g ou mL",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo II, categoria a",
        "artigo": "Anexo II",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      },
      {
        "parametro": "Listeria monocytogenes — prontos para lactentes/fins especiais",
        "limite": "n=10, c=0, ausência",
        "unidade": "em 25 g ou mL",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo II, categoria b",
        "artigo": "Anexo II",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      },
      {
        "parametro": "Listeria monocytogenes — prontos para o consumo (n=5, c=0, m=10², M=–)",
        "limite": "100",
        "unidade": "UFC/g ou mL",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo II, item a",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 161/2022; Anexo II inalterado pela IN 313/2024"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Listeria monocytogenes — alimentos prontos para o consumo (geral)",
        "limite": "n=5, c=0, m=100",
        "unidade": "UFC/g ou mL",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo II, categoria a",
        "artigo": "Anexo II",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      }
    ],
    "controles": "Pasteurização validada; prevenção de recontaminação pós-térmica; higiene e monitoramento ambiental de superfícies em contato e áreas úmidas; cadeia do frio; vida útil validada; segregação cru/pronto; plano de ação para positivo ambiental/produto.",
    "referenciasCientificas": [
      {
        "autores": "Martinez-Rios, V.; Dalgaard, P.",
        "ano": 2018,
        "titulo": "Prevalence of Listeria monocytogenes in European cheeses: a systematic review and meta-analysis",
        "fonte": "Food Control 84:205-214",
        "url": "https://doi.org/10.1016/j.foodcont.2017.07.020",
        "achadoResumo": "Meta-análise europeia encontrou prevalência média maior em queijos salmourados e de casca lavada (smear) que em frescos; prevalência em queijos moles/semimoles não diferiu de forma significativa entre leite pasteurizado e não pasteurizado, reforçando recontaminação pós-processo."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 161/2022 — padrões microbiológicos",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Critério do Anexo II e exceções de pesquisa regular do art. 4º (pH, aw, validade <5 dias etc.); mel é exceção expressa, leite/queijo pronto não."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "leite-pasteurizado",
      "queijo-minas-frescal",
      "requeijao",
      "sobremesa-lactea"
    ],
    "pacTemas": [
      "PPHO",
      "Controle de Temperaturas",
      "Testes Microbiológicos e Físico-Químicos",
      "Armazenamento e validade"
    ],
    "observacao": "Perigo de segurança, especialmente para gestantes, idosos e imunocomprometidos. O critério brasileiro geral de pronto para consumo não é 'ausência em 25 g' para todo lácteo; aplicar a categoria correta e não importar critério de RTIQ antigo sem conferir vigência. Fecha a lacuna §64: agora com n/c (5/0 prontos; 10/0 lactentes). Mel, chocolate, pães/biscoitos etc. estão fora da pesquisa regular pelo art.4º — não cobrar Listeria nesses produtos por esta norma. Lactentes/fins especiais: n=10, c=0, ausência em 25 g/mL (Anexo II, item b).",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "materias-estranhas-fisicas-leite-mel",
    "nome": "Matérias estranhas físicas (vidro, metal, plástico rígido, pragas e fragmentos)",
    "categoria": "fisico",
    "ondeAparece": "Quebra de vidro, desgaste de equipamentos, peneiras/filtros danificados, envase e pragas no beneficiamento de leite/queijo e na extração/envase de mel; fragmentos de favo/cera são constituintes esperados apenas dentro do padrão do produto.",
    "setores": [
      "fabricação de queijos",
      "envase",
      "extração de mel",
      "armazenamento"
    ],
    "limitesLegais": [
      {
        "parametro": "Areia ou cinzas insolúveis em ácido — alimentos em geral",
        "limite": "1.5",
        "unidade": "%",
        "normaSlug": "rdc-anvisa-623-2022",
        "norma": "RDC ANVISA nº 623/2022",
        "artigo": "Anexo I, grupo 7",
        "fonteUrl": "http://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=119&data=16/03/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Revoga RDC 14/2014 (art.11)"
      },
      {
        "parametro": "Ácaros mortos — alimentos em geral (alíquota do método AOAC/FDA)",
        "limite": "5",
        "unidade": "ácaros mortos/alíquota",
        "normaSlug": "rdc-anvisa-623-2022",
        "norma": "RDC ANVISA nº 623/2022",
        "artigo": "Anexo II",
        "fonteUrl": "http://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=119&data=16/03/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Revoga RDC 14/2014 (art.11)"
      },
      {
        "parametro": "Ácaros mortos — queijo inteiro ou ralado",
        "limite": "25",
        "unidade": "ácaros mortos/225g",
        "normaSlug": "rdc-anvisa-623-2022",
        "norma": "RDC ANVISA nº 623/2022",
        "artigo": "Anexo II",
        "fonteUrl": "http://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=119&data=16/03/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "Revoga RDC 14/2014 (art.11)"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Controle de vidro e materiais quebráveis; manutenção preventiva; peneiras/filtros íntegros; detector de metais/raio-X quando aplicável ao risco; controle integrado de pragas; inspeção e segregação de lote suspeito.",
    "referenciasCientificas": [
      {
        "autores": "Al-Waili, N. et al.",
        "ano": 2012,
        "titulo": "Antibiotic, Pesticide, and Microbial Contaminants of Honey: Human Health Hazards",
        "fonte": "The Scientific World Journal 2012:930849",
        "url": "https://doi.org/10.1100/2012/930849",
        "achadoResumo": "Revisão de contaminantes de mel sustenta necessidade de monitoramento e boas práticas; não estabelece limite físico brasileiro."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC ANVISA nº 623/2022 — limites de tolerância para matérias estranhas em alimentos",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "http://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=119&data=16/03/2022&captchafield=firstAccess",
        "uso": "Define matéria estranha e categorias indicativas de risco à saúde (inclui objetos rígidos/pontiagudos/cortantes e fragmentos de vidro/metal na aplicação da norma) e de falha de boas práticas; aplicar anexo específico do alimento."
      },
      {
        "titulo": "Anvisa revoga medidas preventivas aplicadas à empresa Fugini (nota oficial)",
        "orgao": "ANVISA",
        "ano": 2023,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2023/anvisa-revoga-medidas-preventivas-aplicadas-a-empresa-fugini",
        "uso": "Explica, com base na RDC 623/2022, diferença entre matéria estranha de risco (ex.: vidro/metal) e indicativa de falha de BPF."
      }
    ],
    "areas": [
      "leite",
      "mel_apicolas"
    ],
    "produtosPadraoIds": [
      "queijo-minas-frescal",
      "leite-pasteurizado",
      "mel",
      "propolis"
    ],
    "pacTemas": [
      "Manutenção das Instalações e Equipamentos",
      "Controle de Pragas",
      "PPHO"
    ],
    "observacao": "Sem limite numérico específico para leite/mel verificado nesta frente: limites_legais=[] até conferir anexos da RDC 623/2022 por alimento. Objeto cortante é perigo de segurança; areia/fragmento vegetal em geral indica falha de BPF/qualidade. Pescado, carnes, ovos, leite e mel NÃO têm tolerância numérica própria na RDC 623: matéria de risco ou de falha de BP não prevista = desacordo (art.9º III), salvo areia 1,5% e ácaros 5/alíquota de 'alimentos em geral' e ácaros em queijo. Espinha/osso como defeito segue norma específica do produto (art.2º parágrafo único), mas fragmento de osso rígido ≥7 mm é matéria de risco.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "mycobacterium-bovis-leite-cru",
    "nome": "Mycobacterium bovis (tuberculose zoonótica) em leite cru",
    "categoria": "biologico",
    "ondeAparece": "Rebanho bovino infectado; leite cru e queijo fresco de leite cru; risco maior onde tuberculose bovina não é controlada/testada.",
    "setores": [
      "produção primária",
      "recebimento de leite",
      "fabricação artesanal de queijos"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Testagem e saneamento do rebanho (PNCEBT); exclusão de leite de animais positivos; pasteurização; certificação/controle de propriedade para produção artesanal com leite cru.",
    "referenciasCientificas": [
      {
        "autores": "Sabuz, A. A. et al.",
        "ano": 2025,
        "titulo": "Zoonotic Tuberculosis and Dairy Products: Comprehensive Meta-Analysis of Prevalence and Public Health Implications",
        "fonte": "Veterinary Medicine and Science 11(5):e70556",
        "url": "https://doi.org/10.1002/vms3.70556",
        "achadoResumo": "Meta-análise (25 estudos, 2000-2024) associou detecção de M. bovis a leite não pasteurizado e testagem insuficiente do rebanho, com forte heterogeneidade entre regiões/métodos."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN MAPA nº 73/2019 — boas práticas para leite de produtos lácteos artesanais (selo ARTE)",
        "orgao": "MAPA (texto reproduzido pela Defesa Agropecuária de SP)",
        "ano": 2019,
        "url": "https://www.defesa.agricultura.sp.gov.br/legislacoes/instrucao-normativa-mapa-73-de-23-12-2019,1314.html",
        "uso": "Controle/certificação de brucelose e tuberculose para fornecedores de leite cru artesanal."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "leite-cru-refrigerado",
      "queijo-minas-frescal"
    ],
    "pacTemas": [
      "Higiene, Treinamento e Saúde de Operários",
      "APPCC e processo",
      "Qualificação de fornecedores"
    ],
    "observacao": "Sem limite numérico em produto verificado. PCR positiva não equivale automaticamente a viabilidade/infectividade; interpretar laudo com método e contexto do rebanho. Anotação de aula da RT (graduação IFFar): não se vacina bovino contra tuberculose porque a vacina interfere no teste diagnóstico — o controle é teste-e-descarte do rebanho e pasteurização do leite.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "residuos-antimicrobianos-leite",
    "nome": "Resíduos de antimicrobianos e medicamentos veterinários no leite",
    "categoria": "quimico",
    "ondeAparece": "Tratamento de mastite e outras doenças sem respeitar carência; descarte falho de leite de vacas tratadas; contaminação de tanque/caminhão por um fornecedor.",
    "setores": [
      "produção primária",
      "ordenha",
      "coleta/transporte",
      "recebimento de leite"
    ],
    "limitesLegais": [
      {
        "parametro": "Amoxicilina — leite bovino (exemplo de LMR por IFA)",
        "limite": "4",
        "unidade": "mcg/L",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022, Anexo I",
        "artigo": "Anexo I (amoxicilina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 162/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 730/2022; revogou IN 51/2019, IN 89/2021 e IN 117/2022; alterada depois (ex.: IN 241/2023) — conferir painel/texto consolidado antes de aplicar a IFA específico."
      },
      {
        "parametro": "Benzilpenicilina/benzilpenicilina procaína — leite bovino (exemplo)",
        "limite": "4",
        "unidade": "mcg/L",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022, Anexo I",
        "artigo": "Anexo I (benzilpenicilina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 162/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 730/2022; revogou IN 51/2019, IN 89/2021 e IN 117/2022; alterada depois (ex.: IN 241/2023) — conferir painel/texto consolidado antes de aplicar a IFA específico."
      },
      {
        "parametro": "Resíduos de produtos de uso veterinário e contaminantes — leite cru refrigerado",
        "limite": "não acima dos limites máximos de normas complementares",
        "unidade": "qualitativo",
        "normaSlug": "in-mapa-76-2018",
        "norma": "IN MAPA nº 76/2018",
        "artigo": "art. 6º, parágrafo único",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN762018RTIQLeite.pdf",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN MAPA 76/2018 (DOU 30/11/2018), alterada pela IN 58/2019 e IN 55/2020 nos trechos citados; consta na página oficial MAPA de legislação vigente consultada em 2026-12-11."
      },
      {
        "parametro": "Amoxicilina — bovino/ovino/caprino, leite (não usar em produtores de ovos)",
        "limite": "4",
        "unidade": "mcg/L",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (amoxicilina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      },
      {
        "parametro": "Ivermectina B1a — leite bovino e, pela IN 381/2025, leite ovino/caprino (outros ruminantes)",
        "limite": "10",
        "unidade": "mcg/L",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (ivermectina) + IN 381/2025",
        "fonteUrl": "https://members.wto.org/crnattachments/2025/TBT/BRA/modification/25_05174_00_x.pdf",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Amoxicilina — leite bovino",
        "limite": "4",
        "unidade": "mcg/L",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022, Anexo I",
        "artigo": "Anexo I (amoxicilina)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 162/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 730/2022; revogou IN 51/2019, IN 89/2021 e IN 117/2022; alterada depois (ex.: IN 241/2023) — conferir painel/texto consolidado antes de aplicar a IFA específico."
      }
    ],
    "controles": "Registro de tratamentos e carência por animal; segregação/descarte do leite tratado; teste de inibidores no recebimento conforme autocontrole; qualificação e penalização/treinamento de fornecedores; investigar positivo até a origem.",
    "referenciasCientificas": [
      {
        "autores": "Portz, A. J.; Couto, E. P.; Ferreira, M. A.",
        "ano": 2014,
        "titulo": "Resíduos de antibióticos e qualidade microbiológica de leite cru e beneficiado",
        "fonte": "Revista do Instituto Adolfo Lutz 73(4):345-350",
        "url": "https://periodicos.saude.sp.gov.br/RIAL/article/download/33374/32206",
        "achadoResumo": "Estudo no DF não detectou tetraciclinas/beta-lactâmicos nas amostras avaliadas, mas ressaltou risco ao consumidor e inibição de fermentação em derivados quando há resíduo."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 162/2022 — IDA/DRfA/LMR de medicamentos veterinários",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "uso": "LMR é por IFA/espécie/matriz; exemplos não substituem consulta ao IFA do laudo."
      },
      {
        "titulo": "IN MAPA nº 76/2018 — RTIQ leite cru refrigerado/pasteurizado/tipo A",
        "orgao": "MAPA",
        "ano": 2018,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN762018RTIQLeite.pdf",
        "uso": "Proíbe resíduos acima dos limites complementares e substâncias estranhas."
      },
      {
        "titulo": "IN ANVISA nº 162/2022 — IDA/DRfA/LMR de IFA de medicamentos veterinários (texto ANVISA hospedado no MAPA/PNCRC)",
        "orgao": "ANVISA/MS via gov.br/agricultura",
        "ano": 2022,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "uso": "Anexos I-III; exemplos desta ficha conferidos linha a linha neste texto. Não substitui o DOU."
      },
      {
        "titulo": "Medicamentos Veterinários — página oficial e Painel de LMR de Medicamentos Veterinários em alimentos de origem animal",
        "orgao": "ANVISA (gov.br)",
        "ano": 2023,
        "url": "https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/medicamentos-veterinarios",
        "uso": "Consulta oficial por IFA/espécie/matriz (painel linkado na página); regra transitória: IFA sem LMR em medicamento registrado até 26/12/2019 = limite máximo de 10 mcg/kg até definição específica (condições na página/RDC 730/2022)."
      },
      {
        "titulo": "IN ANVISA nº 381/2025 — altera a IN 162/2022 (DOU 30/07/2025)",
        "orgao": "ANVISA",
        "ano": 2025,
        "url": "https://members.wto.org/crnattachments/2025/TBT/BRA/modification/25_05174_00_x.pdf",
        "uso": "Inclusões/alterações Anexo I: clopidol, imidacloprida peixes, ivermectina, lufenuron peixes."
      },
      {
        "titulo": "RDC ANVISA nº 984/2025 — altera a RDC 730/2022 (extrapolação de LMR entre espécies)",
        "orgao": "ANVISA (DOU/Imprensa Nacional)",
        "ano": 2025,
        "url": "https://www.in.gov.br/en/web/dou/-/resolucao-da-diretoria-colegiada-anvisa-n-984-de-28-de-julho-de-2025-645203664",
        "uso": "Art. 12-A: requisitos cumulativos de extrapolação; não autoriza extrapolar por conta própria no laudo sem enquadramento."
      },
      {
        "titulo": "Monografias de agrotóxicos / Painel de Monografias (dados abertos)",
        "orgao": "ANVISA (gov.br)",
        "ano": 2026,
        "url": "https://www.gov.br/anvisa/pt-br/acessoainformacao/dadosabertos/informacoes-analiticas/monografias-de-agrotoxicos",
        "uso": "Base extraída das monografias de todos os ativos autorizados: culturas autorizadas e LMR por ativo. Consulta por ingrediente ativo."
      },
      {
        "titulo": "PARA — Programa de Análise de Resíduos de Agrotóxicos em Alimentos",
        "orgao": "ANVISA (gov.br)",
        "ano": 2023,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/agrotoxicos/programa-de-analise-de-residuos-em-alimentos",
        "uso": "Monitoramento em alimentos de origem vegetal (Portaria ANVISA 1.081/2023); não é a fonte de LMR para mel/leite."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "leite-cru-refrigerado",
      "leite-pasteurizado",
      "queijo-minas-frescal"
    ],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Controle de Matéria-Prima e Embalagens",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Perigo químico e também defeito tecnológico (inibe fermento). Teste de inibidor positivo é triagem: confirmar IFA e LMR aplicável antes de concluir infração por substância específica. Tabela completa NÃO transcrita por desenho: LMR só vale na linha exata IFA × espécie × tecido do Anexo I da IN 162/2022 consolidada com IN 241/2023 e IN 381/2025, conferida no Painel de LMR da ANVISA na data do laudo. Exemplos registrados são ilustrativos e verificados. IFA do Anexo III (LMR não recomendado) não tem limite tolerado. Camarão/crustáceos: nenhuma linha específica localizada nos exemplos — não extrapolar de peixes sem enquadramento na RDC 730/2022 art. 12-A (peixes é categoria própria). Não registrar número genérico de agrotóxico para mel/leite. Achado analítico em mel/leite exige identificar o ativo e verificar: (1) se é medicamento veterinário/apícola -> IN 162/2022; (2) se é agrotóxico -> monografia do ativo (cultura autorizada? definição de resíduo?) e enquadramento do PNCRC/vigilância; sem LMR aplicável à matriz, não concluir conformidade por analogia com cultura vegetal. Anotação de aula da RT (graduação IFFar): resíduo de antibiótico quebra a fermentação (tempo, coagulação e pH do queijo/iogurte) além do risco ao consumidor; o controle prático é registro de tratamento × período de carência × descarte do leite, com bloqueio do tanque até liberar.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "salmonella-leite-derivados",
    "nome": "Salmonella spp. em leite e derivados",
    "categoria": "biologico",
    "ondeAparece": "Leite cru e queijos de leite cru; também recontaminação pós-pasteurização e produtos em pó/fermentados quando há falha de processo ou higiene.",
    "setores": [
      "produção primária",
      "recebimento de leite",
      "fabricação de queijos",
      "secagem/envase de pó",
      "expedição"
    ],
    "limitesLegais": [
      {
        "parametro": "Salmonella — queijos",
        "limite": "n=5, c=0, ausência",
        "unidade": "em 25 g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categoria 9b",
        "artigo": "Anexo I, 9b",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      },
      {
        "parametro": "Salmonella — produtos lácteos em pó",
        "limite": "n=10, c=0, ausência",
        "unidade": "em 25 g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categoria 9e",
        "artigo": "Anexo I, 9e",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      },
      {
        "parametro": "Salmonella — produtos lácteos fermentados",
        "limite": "n=5, c=0, ausência",
        "unidade": "em 25 mL",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categoria 9g",
        "artigo": "Anexo I, 9g",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      },
      {
        "parametro": "Salmonella spp./25g — carnes cruas bovina/outras, pescado, ovos, queijos, prontos p/ consumo (n=5, c=0)",
        "limite": "Ausência",
        "unidade": "/25g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 6a-6e,7,8,9b,21a,22b",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 313/2024 reescreveu categorias 5/6 e revogou Anexo IV"
      },
      {
        "parametro": "Salmonella spp./25g — cozidos/defumados/embutidos cárneos e de aves, moluscos bivalves vivos, lácteos em pó (n=10, c=0)",
        "limite": "Ausência",
        "unidade": "/25g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 5d,6f,7b,9e",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 161/2022 com IN 313/2024 nas categorias 5/6"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Salmonella — queijos",
        "limite": "n=5, c=0, ausência",
        "unidade": "em 25 g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categoria 9b",
        "artigo": "Anexo I, 9b",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      }
    ],
    "controles": "Saúde do rebanho e ordenha higiênica; pasteurização; prevenção de contaminação cruzada cru/pronto; água potável; controle de pragas; verificação microbiológica por categoria; rastreabilidade e recolhimento.",
    "referenciasCientificas": [
      {
        "autores": "Centers for Disease Control and Prevention (CDC) — autores do relatório MMWR",
        "ano": 2025,
        "titulo": "Outbreak of Salmonella Typhimurium Infections Linked to Commercially Distributed Raw Milk — California and Four Other States, September 2023–March 2024",
        "fonte": "MMWR 74(27):433-438",
        "url": "https://doi.org/10.15585/mmwr.mm7427a1",
        "achadoResumo": "171 casos ligados a leite cru comercial; cepa do surto detectada também em queijo de leite cru maturado por 60 dias, mostrando que maturação isolada não elimina o risco."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 161/2022 — padrões microbiológicos",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Critérios por categoria de lácteo (Anexo I, categoria 9)."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "leite-cru-refrigerado",
      "queijo-minas-frescal",
      "leite-em-po",
      "manteiga"
    ],
    "pacTemas": [
      "APPCC e processo",
      "PPHO",
      "Controle de Pragas",
      "Rastreabilidade e Recall"
    ],
    "observacao": "Perigo de segurança. Leite pasteurizado tem critério de Enterobacteriaceae na categoria 9a da IN 161/2022; não transformar isso em critério de Salmonella para leite fluido sem norma específica. O plano muda por categoria: n=10 nos cozidos/embutidos, bivalves vivos e lácteos em pó; suína crua tolera c=1 desde a IN 313/2024.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "enterotoxinas-estafilococicas-lacteos",
    "nome": "Staphylococcus coagulase positiva e enterotoxinas estafilocócicas",
    "categoria": "biologico",
    "ondeAparece": "Mastite e manipuladores como fontes; leite cru, queijos (inclusive artesanais), produtos fundidos, em pó e doces lácteos quando há crescimento antes da acidificação/secagem ou abuso de temperatura.",
    "setores": [
      "ordenha",
      "recebimento de leite",
      "fabricação de queijos",
      "manipulação/envase",
      "armazenamento refrigerado"
    ],
    "limitesLegais": [
      {
        "parametro": "Enterotoxinas estafilocócicas — queijos",
        "limite": "n=5, c=0, ausência (método com limite de detecção ≤1 ng/g)",
        "unidade": "ng/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categoria 9b e art. 3º, IV",
        "artigo": "Anexo I, 9b; art. 3º, IV",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      },
      {
        "parametro": "Estafilococos coagulase positiva — queijos",
        "limite": "n=5, c=2, m=100, M=1.000",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categoria 9b",
        "artigo": "Anexo I, 9b",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      },
      {
        "parametro": "Enterotoxinas estafilocócicas — queijos, fundidos/requeijão, lácteos em pó, doce de leite, suplementos base láctea, prontos p/ consumo (n=5, c=0; método com detecção ≤1 ng/g)",
        "limite": "Ausência",
        "unidade": "ng/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I categorias 9b,9c,9e,9f,15a,22b; art.3º IV",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 161/2022; IN 313/2024 não alterou enterotoxinas"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Enterotoxinas estafilocócicas — queijos",
        "limite": "n=5, c=0, ausência (método com limite de detecção ≤1 ng/g)",
        "unidade": "ng/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022, Anexo I, categoria 9b e art. 3º, IV",
        "artigo": "Anexo I, 9b; art. 3º, IV",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 161/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 724/2022; revogou IN 60/2019, IN 79/2020 e IN 110/2021. Não usar RDC 12/2001 nem IN 60/2019 como vigentes."
      }
    ],
    "controles": "Controle de mastite e CCS; higiene de ordenha e manipuladores (lesões); resfriamento rápido; acidificação/fermento ativos; tempo-temperatura nas etapas iniciais do queijo; não confiar em aquecimento posterior para destruir toxina já formada.",
    "referenciasCientificas": [
      {
        "autores": "Chaidoutis, E. et al.",
        "ano": 2026,
        "titulo": "Staphylococcal Food Poisoning From Cheese Products: A Narrative Review of Public Health Implications and Preventive Strategies",
        "fonte": "Cureus 18(4):e107857",
        "url": "https://doi.org/10.7759/cureus.107857",
        "achadoResumo": "Revisão aponta pasteurização inadequada, falha de cultura starter, manipulação deficiente e abuso de temperatura como contribuintes centrais em queijos."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 161/2022 — padrões microbiológicos",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Critérios de enterotoxina e de estafilococos coagulase positiva por categoria láctea."
      }
    ],
    "areas": [
      "leite"
    ],
    "produtosPadraoIds": [
      "queijo-minas-frescal",
      "requeijao",
      "leite-em-po",
      "doce-de-leite"
    ],
    "pacTemas": [
      "Higiene, Treinamento e Saúde de Operários",
      "Controle de Temperaturas",
      "APPCC e processo"
    ],
    "observacao": "Perigo de segurança por toxina pré-formada: contagem baixa no produto final não exclui toxina formada antes. Distinguir indicador (coagulase positiva) de toxina medida no laudo. Contagem alta de estafilococos não prova toxina e toxina persiste após morte da bactéria: nas categorias 9/15/22 o critério decisivo é a enterotoxina ausente. Empanados/moídas crus e semielaborados de pescado têm M=10⁴; lácteos em pó m=10/M=10²; gorduras m=5x10²/M=3x10³. Anotação de aula da RT (graduação IFFar): o S. aureus vem de mastite e do manipulador, tolera sal e a toxina é termoestável: pasteurizar depois não resolve toxina já formada — o controle é ordenha higiênica, refrigeração rápida e higiene do manipulador.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "alergenico-ovo",
    "nome": "Alergênico ovo (proteínas da clara e da gema)",
    "categoria": "alergenico",
    "ondeAparece": "Ovo em casca, ovo líquido/integral pasteurizado, ovo desidratado e produtos cárneos com ovo como ingrediente (empanados, almôndegas, embutidos com ovo); ovomucóide e ovalbumina como alérgenos maiores da clara.",
    "setores": [
      "beneficiamento_ovos",
      "industrializacao",
      "varejo",
      "servico_alimentacao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Declaração obrigatória no rótulo, programa de controle de alergênicos, segregação e limpeza validada entre produtos com e sem ovo, controle de retrabalho e de troca de formulação/rótulo.",
    "referenciasCientificas": [
      {
        "autores": "Caubet, J.-C.; Kondo, Y.; Urisu, A.; Nowak-Węgrzyn, A.",
        "ano": 2011,
        "titulo": "Molecular diagnosis of egg allergy",
        "fonte": "Current Opinion in Allergy and Clinical Immunology",
        "url": "https://pubmed.ncbi.nlm.nih.gov/21467927/",
        "achadoResumo": "Revisão: alergia ao ovo de galinha é comum na infância; IgE específica para ovomucóide é fator de risco para alergia persistente e pode indicar reatividade ao ovo aquecido — cozimento não elimina o perigo alergênico para todos os pacientes. DOI 10.1097/ACI.0b013e3283464d1b."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC ANVISA nº 26, de 02/07/2015 — rotulagem obrigatória dos principais alimentos que causam alergias alimentares",
        "orgao": "ANVISA/MS",
        "ano": 2015,
        "url": "https://bvs.saude.gov.br/bvs/saudelegis/anvisa/2015/rdc0026_26_06_2015.pdf",
        "uso": "Ovos constam do Anexo de principais alergênicos de declaração obrigatória; define contaminação cruzada e Programa de Controle de Alergênicos."
      },
      {
        "titulo": "Anvisa e as medidas de segurança alimentar (rotulagem de alergênicos)",
        "orgao": "ANVISA (gov.br)",
        "ano": 2019,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2019/anvisa-e-as-medidas-de-seguranca-alimentar",
        "uso": "Declarações 'Alérgicos: Contém...' e, quando não é possível garantir ausência de contaminação cruzada, 'Alérgicos: Pode conter...'; lista inclui ovos, leite, soja e trigo, entre outros."
      }
    ],
    "areas": [
      "ovos"
    ],
    "produtosPadraoIds": [
      "ovo-em-natureza-categoria-a",
      "ovo-integral-pasteurizado",
      "ovo-desidratado"
    ],
    "pacTemas": [
      "Gestão de alergênicos",
      "PPHO",
      "Rotulagem"
    ],
    "observacao": "Sem limite legal de concentração (ppm) verificado: no Brasil o controle localizado é declaração e programa de controle de alergênicos, não limiar numérico. Não adotar limiares estrangeiros como critério de liberação. Sulfito NÃO é alergênico do Anexo III no Brasil hoje: cobrar declaração como aditivo (art.12), não advertência ALÉRGICOS. Gergelim e moluscos também não estão no Anexo III vigente.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "adulteracao-mel-xaropes",
    "nome": "Adulteração do mel com xaropes/açúcares e alimentação artificial mascarada",
    "categoria": "quimico",
    "ondeAparece": "Adição de xarope de milho/arroz/cana ou açúcar invertido; colheita imatura e alimentação com açúcar refletidas em sacarose/umidade; mistura para mascarar origem.",
    "setores": [
      "apiário",
      "recebimento de mel de terceiros",
      "beneficiamento/envase"
    ],
    "limitesLegais": [
      {
        "parametro": "Sacarose aparente — mel floral",
        "limite": "máximo 6",
        "unidade": "g/100 g",
        "normaSlug": "in-mapa-11-2000",
        "norma": "IN MAPA nº 11/2000, Anexo (RTIQ do mel), item 4.2.2.1",
        "artigo": "Anexo, 4.2.2.1",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN MAPA 11/2000 aprovou o RTIQ do mel e revogou a Portaria 367/1997; segue listada como vigente na página oficial MAPA de legislação de produtos de origem animal consultada em 2026-12-11, junto à Portaria SDA 795/2023 (estabelecimentos de produtos de abelhas)."
      },
      {
        "parametro": "Açúcares redutores — mel floral",
        "limite": "mínimo 65",
        "unidade": "g/100 g",
        "normaSlug": "in-mapa-11-2000",
        "norma": "IN MAPA nº 11/2000, Anexo (RTIQ do mel), item 4.2.2.1",
        "artigo": "Anexo, 4.2.2.1",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN MAPA 11/2000 aprovou o RTIQ do mel e revogou a Portaria 367/1997; segue listada como vigente na página oficial MAPA de legislação de produtos de origem animal consultada em 2026-12-11, junto à Portaria SDA 795/2023 (estabelecimentos de produtos de abelhas)."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Sacarose aparente — mel floral",
        "limite": "máximo 6",
        "unidade": "g/100 g",
        "normaSlug": "in-mapa-11-2000",
        "norma": "IN MAPA nº 11/2000, Anexo (RTIQ do mel)",
        "artigo": "Anexo, 4.2.2.1",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN MAPA 11/2000 aprovou o RTIQ do mel e revogou a Portaria 367/1997; segue listada como vigente na página oficial MAPA de legislação de produtos de origem animal consultada em 2026-12-11, junto à Portaria SDA 795/2023 (estabelecimentos de produtos de abelhas)."
      },
      {
        "parametro": "Acidez livre — mel",
        "limite": "máximo 50",
        "unidade": "meq/kg",
        "normaSlug": "in-mapa-11-2000",
        "norma": "IN MAPA nº 11/2000, Anexo (RTIQ do mel), item 4.2.2.3",
        "artigo": "Anexo, 4.2.2.3",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN MAPA 11/2000 aprovou o RTIQ do mel e revogou a Portaria 367/1997; segue listada como vigente na página oficial MAPA de legislação de produtos de origem animal consultada em 2026-12-11, junto à Portaria SDA 795/2023 (estabelecimentos de produtos de abelhas)."
      }
    ],
    "controles": "Qualificação e auditoria de fornecedores; balanço de massa; perfil físico-químico completo (umidade, sacarose, açúcares redutores, HMF, diastase, cinzas, acidez, sólidos insolúveis) e, quando indicado, método confirmatório de autenticidade em laboratório competente.",
    "referenciasCientificas": [
      {
        "autores": "Walker, M. J. et al. (Government Chemist e colaboradores)",
        "ano": 2022,
        "titulo": "Honey authenticity: the opacity of analytical reports - part 1 defining the problem",
        "fonte": "npj Science of Food 6:11",
        "url": "https://doi.org/10.1038/s41538-022-00126-6",
        "achadoResumo": "Autenticidade do mel é analiticamente complexa; IRMS é técnica geralmente aceita para certos açúcares adicionados e relatórios isolados podem ser inconclusivos sem múltiplas técnicas."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Legislação vigente — produtos de abelhas (IN 11/2000)",
        "orgao": "MAPA",
        "ano": 2026,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "uso": "RTIQ vigente para identidade/qualidade do mel de Apis mellifera."
      }
    ],
    "areas": [
      "mel_apicolas"
    ],
    "produtosPadraoIds": [
      "mel",
      "mel-para-uso-industrial"
    ],
    "pacTemas": [
      "Controle de Fraudes",
      "Qualificação de fornecedores"
    ],
    "observacao": "Fraude/identidade, em regra sem risco direto de segurança quando o xarope é alimentar; risco sobe se houver contaminante, alegação terapêutica, uso por diabéticos/lactentes ou mascaramento de origem/resíduos. Parâmetro isolado fora do RTIQ não prova sozinho qual xarope foi adicionado. [§65: natureza declarada = qualidade/fraude, não perigo sanitário direto salvo ressalvas do texto; permanece na biblioteca e entra na visão própria.]",
    "qualidadeFraude": true,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "alcaloides-pirrolizidinicos-mel",
    "nome": "Alcaloides pirrolizidínicos (AP) no mel via flora",
    "categoria": "quimico",
    "ondeAparece": "Forrageamento em plantas produtoras de AP 1,2-insaturados; mel não misturado de pequeno produtor e alto consumo por crianças são cenários de maior exposição na avaliação europeia.",
    "setores": [
      "apiário (flora do entorno)",
      "extração",
      "envase"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Mapear flora de risco no entorno e época de florada; misturar lotes de forma rastreável quando tecnicamente adequado; monitoramento dirigido se houver flora produtora conhecida; não prometer 'zero AP' sem método validado.",
    "referenciasCientificas": [
      {
        "autores": "EFSA CONTAM Panel; Knutsen, H. K. et al.",
        "ano": 2017,
        "titulo": "Risks for human health related to the presence of pyrrolizidine alkaloids in honey, tea, herbal infusions and food supplements",
        "fonte": "EFSA Journal 15(7):4908",
        "url": "https://doi.org/10.2903/j.efsa.2017.4908",
        "achadoResumo": "EFSA estabeleceu ponto de referência de 237 mcg/kg pc/dia para risco carcinogênico e concluiu possível preocupação sobretudo para consumidores frequentes/altos de chás/infusões; mel entra por forrageamento."
      },
      {
        "autores": "Dissertação UFSC (repositório institucional)",
        "ano": 2017,
        "titulo": "Validação de método para alcaloides pirrolizidínicos em Senecio brasiliensis, pólen e mel por HPLC-MS",
        "fonte": "Repositório UFSC",
        "url": "https://repositorio.ufsc.br/handle/123456789/185616",
        "achadoResumo": "92 amostras comerciais de diferentes regiões do Brasil: AP detectados em 99,1%; em SC, maiores concentrações no mel acompanharam pólen e Senecio brasiliensis da mesma região. Ingestão recomendada citada é referência toxicológica, não limite legal BR."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "EFSA assesses health impacts of pyrrolizidine alkaloids in food and feed",
        "orgao": "EFSA",
        "ano": 2011,
        "url": "https://www.efsa.europa.eu/en/press/news/efsa-assesses-health-impacts-pyrrolizidine-alkaloids-food",
        "uso": "AP 1,2-insaturados podem ser carcinógenos genotóxicos; sem TDI, usa-se margem de exposição; crianças altas consumidoras de mel foram grupo de atenção."
      }
    ],
    "areas": [
      "mel_apicolas"
    ],
    "produtosPadraoIds": [
      "mel"
    ],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "PARCIAL (§65): ocorrência brasileira demonstrada — flora com AP (Senecio/maria-mole, Crotalaria, Echium, Heliotropium) e AP em mel/pólen comerciais do Brasil (UFSC). Falta limite legal brasileiro e mapa por flora/região (RS) para priorizar monitoramento. Não importar prevalência/limite europeu como norma BR; LC-MS/MS quando flora do entorno e destino (pólen, consumo frequente) justificarem.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "clostridium-botulinum-mel-lactentes",
    "nome": "Esporo de Clostridium botulinum no mel — botulismo infantil",
    "categoria": "biologico",
    "ondeAparece": "Mel (inclusive pasteurizado/cozido em preparações caseiras) oferecido a lactentes <12 meses; esporos ambientais podem estar no mel sem germinar nele.",
    "setores": [
      "apiário",
      "envase de mel",
      "rotulagem/comunicação ao consumidor"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Não oferecer mel a menores de 12 meses; advertência/comunicação clara quando aplicável; boas práticas apícolas não eliminam esporos; não alegar que aquecimento doméstico torna mel seguro para lactente.",
    "referenciasCientificas": [
      {
        "autores": "Al-Waili, N. et al.",
        "ano": 2012,
        "titulo": "Antibiotic, Pesticide, and Microbial Contaminants of Honey: Human Health Hazards",
        "fonte": "The Scientific World Journal 2012:930849",
        "url": "https://doi.org/10.1100/2012/930849",
        "achadoResumo": "Revisão registra casos de botulismo infantil atribuídos a mel contaminado, entre outros contaminantes de produtos apícolas."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Infant Botulism and Honey (ENY-128/AA142)",
        "orgao": "University of Florida IFAS Extension",
        "ano": 2017,
        "url": "https://edis.ifas.ufl.edu/publication/AA142",
        "uso": "Mel é fonte identificada e evitável de esporos; CDC/AAP/National Honey Board recomendam não dar mel a <12 meses, inclusive em chupeta/alimentos."
      }
    ],
    "areas": [
      "mel_apicolas"
    ],
    "produtosPadraoIds": [
      "mel",
      "mel-de-abelhas-sem-ferrao"
    ],
    "pacTemas": [
      "Rotulagem",
      "Boas práticas agropecuárias/apícolas"
    ],
    "observacao": "Perigo específico do lactente: no mel a toxina não está pré-formada de forma esperada; esporos germinam no intestino imaturo. Para adultos/crianças maiores, não tratar mel como veículo típico de botulismo alimentar. Sem limite legal brasileiro em produto verificado.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "grayanotoxina-mel-toxico",
    "nome": "Grayanotoxinas em mel de flora Ericaceae ('mel louco')",
    "categoria": "quimico",
    "ondeAparece": "Mel produzido a partir de néctar de plantas com grayanotoxinas (ex.: Rhododendron e outras Ericaceae em regiões onde ocorrem); produto importado ou de flora específica.",
    "setores": [
      "apiário (flora do entorno)",
      "recebimento de mel de terceiros",
      "rotulagem"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Conhecer flora do entorno e origem de mel comprado/importado; não comercializar mel de origem/flora de risco sem avaliação; investigar sintomas compatíveis (hipotensão, bradicardia/bloqueio) com lote e origem.",
    "referenciasCientificas": [
      {
        "autores": "Jansen, S. A. et al.",
        "ano": 2012,
        "titulo": "Grayanotoxin poisoning: 'mad honey disease' and beyond",
        "fonte": "Cardiovascular Toxicology 12(3):208-215",
        "url": "https://doi.org/10.1007/s12012-012-9162-2",
        "achadoResumo": "Grayanotoxinas de Ericaceae em mel podem causar tontura, hipotensão e bloqueio atrioventricular; intoxicação humana raramente é letal, mas pode ser grave."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Toxic compounds in honey (resumo PubMed)",
        "orgao": "Journal of Applied Toxicology / PubMed",
        "ano": 2014,
        "url": "https://pubmed.ncbi.nlm.nih.gov/24214851/",
        "uso": "Revisão cita mel de Rhododendron/Andromeda e também Serjania lethalis (Brasil) entre fontes vegetais associadas a mel tóxico — sinal para investigar flora local, não prova de ocorrência no lote."
      }
    ],
    "areas": [
      "mel_apicolas"
    ],
    "produtosPadraoIds": [
      "mel"
    ],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Rastreabilidade e Recall"
    ],
    "observacao": "ABERTA (§65): sem evidência primária brasileira localizada (caso/surto/detecção em mel nacional) — só menções secundárias genéricas e azaleias ornamentais cultivadas no país. Pertinência condicional a flora/origem (monofloral de Ericaceae, importado/artesanal de nicho); não presumir para mel comum de Apis. Sem limite legal BR verificado. Reabrir só com fonte primária brasileira.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "hmf-mel-qualidade",
    "nome": "Hidroximetilfurfural (HMF) no mel — marcador de aquecimento/envelhecimento",
    "categoria": "quimico",
    "ondeAparece": "Mel aquecido para liquefazer, armazenado quente/por longo período ou adulterado com açúcar invertido/xarope aquecido.",
    "setores": [
      "extração/beneficiamento do mel",
      "armazenamento",
      "envase"
    ],
    "limitesLegais": [
      {
        "parametro": "Hidroximetilfurfural (HMF) — mel",
        "limite": "máximo 60",
        "unidade": "mg/kg",
        "normaSlug": "in-mapa-11-2000",
        "norma": "IN MAPA nº 11/2000, Anexo (RTIQ do mel), item 4.2.2.3",
        "artigo": "Anexo, 4.2.2.3",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN MAPA 11/2000 aprovou o RTIQ do mel e revogou a Portaria 367/1997; segue listada como vigente na página oficial MAPA de legislação de produtos de origem animal consultada em 2026-12-11, junto à Portaria SDA 795/2023 (estabelecimentos de produtos de abelhas)."
      },
      {
        "parametro": "Umidade — mel",
        "limite": "máximo 20",
        "unidade": "g/100 g",
        "normaSlug": "in-mapa-11-2000",
        "norma": "IN MAPA nº 11/2000, Anexo (RTIQ do mel), item 4.2.2.1",
        "artigo": "Anexo, 4.2.2.1",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN MAPA 11/2000 aprovou o RTIQ do mel e revogou a Portaria 367/1997; segue listada como vigente na página oficial MAPA de legislação de produtos de origem animal consultada em 2026-12-11, junto à Portaria SDA 795/2023 (estabelecimentos de produtos de abelhas)."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Hidroximetilfurfural (HMF) — mel",
        "limite": "máximo 60",
        "unidade": "mg/kg",
        "normaSlug": "in-mapa-11-2000",
        "norma": "IN MAPA nº 11/2000, Anexo (RTIQ do mel)",
        "artigo": "Anexo, 4.2.2.3",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN MAPA 11/2000 aprovou o RTIQ do mel e revogou a Portaria 367/1997; segue listada como vigente na página oficial MAPA de legislação de produtos de origem animal consultada em 2026-12-11, junto à Portaria SDA 795/2023 (estabelecimentos de produtos de abelhas)."
      }
    ],
    "controles": "Controle tempo-temperatura no beneficiamento; armazenamento fresco e giro de estoque; HMF junto a diastase/umidade/acidez na avaliação; investigar fornecedor quando HMF alto com outros sinais de fraude.",
    "referenciasCientificas": [
      {
        "autores": "Shapla, U. M. et al.",
        "ano": 2018,
        "titulo": "5-Hydroxymethylfurfural (HMF) levels in honey and other food products: effects on bees and human health",
        "fonte": "Chemistry Central Journal 12:35",
        "url": "https://doi.org/10.1186/s13065-018-0408-3",
        "achadoResumo": "HMF forma-se de açúcares redutores com calor/armazenamento e é indicador de qualidade do mel; revisão discute efeitos adversos potenciais e também efeitos benéficos relatados, sem transformar o limite de identidade em limiar toxicológico agudo."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Legislação vigente — produtos de abelhas (IN 11/2000; Portaria SDA 795/2023)",
        "orgao": "MAPA",
        "ano": 2026,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "uso": "Confirma vigência do RTIQ do mel na lista oficial."
      }
    ],
    "areas": [
      "mel_apicolas"
    ],
    "produtosPadraoIds": [
      "mel",
      "mel-de-abelhas-sem-ferrao"
    ],
    "pacTemas": [
      "Controle de Temperaturas",
      "Armazenamento e validade",
      "Controle de Fraudes"
    ],
    "observacao": "Principalmente defeito de qualidade/frescor e sinal de processo/fraude; não apresentar HMF acima de 60 mg/kg, isoladamente, como intoxicação aguda comprovada. RTIQ é para mel de Apis mellifera; mel de abelhas sem ferrão exige norma específica aplicável. [§65: natureza declarada = qualidade/fraude, não perigo sanitário direto salvo ressalvas do texto; permanece na biblioteca e entra na visão própria.]",
    "qualidadeFraude": true,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "residuos-apicolas-mel",
    "nome": "Resíduos apícolas e ambientais no mel (acaricidas, antimicrobianos, pesticidas)",
    "categoria": "quimico",
    "ondeAparece": "Tratamentos contra Varroa/doenças da cria, cera contaminada e deriva de pesticidas agrícolas; mel, cera, própolis e pólen com perfis diferentes de acúmulo.",
    "setores": [
      "apiário",
      "extração",
      "envase de mel",
      "armazenamento de cera"
    ],
    "limitesLegais": [
      {
        "parametro": "Amitraz (soma com metabólitos com fração 2,4-DMA, expresso como amitraz) — mel de abelha (exemplo de LMR)",
        "limite": "200",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022, Anexo I",
        "artigo": "Anexo I (amitraz, abelha/mel)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 162/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 730/2022; revogou IN 51/2019, IN 89/2021 e IN 117/2022; alterada depois (ex.: IN 241/2023) — conferir painel/texto consolidado antes de aplicar a IFA específico."
      },
      {
        "parametro": "Amitraz (soma com metabólitos com fração 2,4-DMA, como amitraz) — abelha, mel",
        "limite": "200",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022 (com IN 241/2023 e IN 381/2025)",
        "artigo": "Anexo I (amitraz)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 328/2019 -> RDC 730/2022 (avaliação de risco/LMR/métodos; alterada pela RDC 984/2025, extrapolação entre espécies, art. 12-A) + IN 51/2019, IN 89/2021, IN 117/2022 -> IN 162/2022 (art. 5º revoga as três; vigência 01/09/2022) -> IN 241/2023 (DOU 07/08/2023, vigência 01/09/2023; altera Anexos I e II) -> IN 381/2025 (28/07/2025, DOU 30/07/2025; altera Anexo I: clopidol frango, imidacloprida peixes 600, ivermectina leites de outros ruminantes 10 mcg/L, lufenuron peixes 1350). Tema de atualização periódica 3.33 migrado para a Agenda 2026-2027."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Amitraz — mel",
        "limite": "200",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-162-2022",
        "norma": "IN ANVISA nº 162/2022, Anexo I",
        "artigo": "Anexo I (amitraz)",
        "fonteUrl": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN ANVISA 162/2022 (DOU 06/07/2022, vigência 01/09/2022), nos termos da RDC 730/2022; revogou IN 51/2019, IN 89/2021 e IN 117/2022; alterada depois (ex.: IN 241/2023) — conferir painel/texto consolidado antes de aplicar a IFA específico."
      }
    ],
    "controles": "Só produtos/manejos autorizados e registro de tratamentos; respeitar períodos sem melgueira/carência do produto; troca de cera; localização do apiário e comunicação com agricultura vizinha; monitoramento multirresíduo baseado em risco.",
    "referenciasCientificas": [
      {
        "autores": "Al-Waili, N. et al.",
        "ano": 2012,
        "titulo": "Antibiotic, Pesticide, and Microbial Contaminants of Honey: Human Health Hazards",
        "fonte": "The Scientific World Journal 2012:930849",
        "url": "https://doi.org/10.1100/2012/930849",
        "achadoResumo": "Revisão separa contaminantes ambientais (pesticidas, metais) de contaminantes apícolas (acaricidas, antibióticos para doenças da cria, paradiclorobenzeno) e pede monitoramento/LMR para produtos apícolas."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 162/2022 — LMR de medicamentos veterinários",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "uso": "LMR por IFA/matriz; amitraz em mel é exemplo, não lista completa."
      },
      {
        "titulo": "Portaria SDA nº 795/2023 e IN MAPA nº 11/2000 (lista oficial vigente)",
        "orgao": "MAPA",
        "ano": 2023,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "uso": "Normas de estabelecimento e RTIQ do mel vigentes na lista oficial."
      },
      {
        "titulo": "IN ANVISA nº 162/2022 — IDA/DRfA/LMR de IFA de medicamentos veterinários (texto ANVISA hospedado no MAPA/PNCRC)",
        "orgao": "ANVISA/MS via gov.br/agricultura",
        "ano": 2022,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/plano-de-nacional-de-controle-de-residuos-e-contaminantes/instrucao-normativa-anvisa-2022_162.pdf/@@download/file",
        "uso": "Anexos I-III; exemplos desta ficha conferidos linha a linha neste texto. Não substitui o DOU."
      },
      {
        "titulo": "Medicamentos Veterinários — página oficial e Painel de LMR de Medicamentos Veterinários em alimentos de origem animal",
        "orgao": "ANVISA (gov.br)",
        "ano": 2023,
        "url": "https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/medicamentos-veterinarios",
        "uso": "Consulta oficial por IFA/espécie/matriz (painel linkado na página); regra transitória: IFA sem LMR em medicamento registrado até 26/12/2019 = limite máximo de 10 mcg/kg até definição específica (condições na página/RDC 730/2022)."
      },
      {
        "titulo": "IN ANVISA nº 381/2025 — altera a IN 162/2022 (DOU 30/07/2025)",
        "orgao": "ANVISA",
        "ano": 2025,
        "url": "https://members.wto.org/crnattachments/2025/TBT/BRA/modification/25_05174_00_x.pdf",
        "uso": "Inclusões/alterações Anexo I: clopidol, imidacloprida peixes, ivermectina, lufenuron peixes."
      },
      {
        "titulo": "RDC ANVISA nº 984/2025 — altera a RDC 730/2022 (extrapolação de LMR entre espécies)",
        "orgao": "ANVISA (DOU/Imprensa Nacional)",
        "ano": 2025,
        "url": "https://www.in.gov.br/en/web/dou/-/resolucao-da-diretoria-colegiada-anvisa-n-984-de-28-de-julho-de-2025-645203664",
        "uso": "Art. 12-A: requisitos cumulativos de extrapolação; não autoriza extrapolar por conta própria no laudo sem enquadramento."
      },
      {
        "titulo": "Monografias de agrotóxicos / Painel de Monografias (dados abertos)",
        "orgao": "ANVISA (gov.br)",
        "ano": 2026,
        "url": "https://www.gov.br/anvisa/pt-br/acessoainformacao/dadosabertos/informacoes-analiticas/monografias-de-agrotoxicos",
        "uso": "Base extraída das monografias de todos os ativos autorizados: culturas autorizadas e LMR por ativo. Consulta por ingrediente ativo."
      },
      {
        "titulo": "PARA — Programa de Análise de Resíduos de Agrotóxicos em Alimentos",
        "orgao": "ANVISA (gov.br)",
        "ano": 2023,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/agrotoxicos/programa-de-analise-de-residuos-em-alimentos",
        "uso": "Monitoramento em alimentos de origem vegetal (Portaria ANVISA 1.081/2023); não é a fonte de LMR para mel/leite."
      }
    ],
    "areas": [
      "mel_apicolas"
    ],
    "produtosPadraoIds": [
      "mel",
      "cera-de-abelhas",
      "propolis",
      "polen-apicola"
    ],
    "pacTemas": [
      "Boas práticas agropecuárias/apícolas",
      "Qualificação de fornecedores",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "Não generalizar LMR de amitraz para outros acaricidas/antibióticos/pesticidas: cada analito exige norma própria (IN 162/2022 para medicamento veterinário; LMR de agrotóxico é outra base normativa, em a_conferir). Tabela completa NÃO transcrita por desenho: LMR só vale na linha exata IFA × espécie × tecido do Anexo I da IN 162/2022 consolidada com IN 241/2023 e IN 381/2025, conferida no Painel de LMR da ANVISA na data do laudo. Exemplos registrados são ilustrativos e verificados. IFA do Anexo III (LMR não recomendado) não tem limite tolerado. Camarão/crustáceos: nenhuma linha específica localizada nos exemplos — não extrapolar de peixes sem enquadramento na RDC 730/2022 art. 12-A (peixes é categoria própria). Não registrar número genérico de agrotóxico para mel/leite. Achado analítico em mel/leite exige identificar o ativo e verificar: (1) se é medicamento veterinário/apícola -> IN 162/2022; (2) se é agrotóxico -> monografia do ativo (cultura autorizada? definição de resíduo?) e enquadramento do PNCRC/vigilância; sem LMR aplicável à matriz, não concluir conformidade por analogia com cultura vegetal.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "cyclospora-hortifruti-cru",
    "nome": "Cyclospora cayetanensis em hortifruti cru e ervas frescas",
    "categoria": "biologico",
    "ondeAparece": "Ervas frescas (coentro, manjericão), frutas vermelhas e folhosas consumidas cruas; oocistos de fezes humanas amadurecem no ambiente e contaminam água/solo de cultivo.",
    "setores": [
      "recebimento",
      "higienizacao",
      "preparo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Origem e água de cultivo do fornecedor; lavagem/higienização (reduz, não garante eliminação); rastreabilidade para recolhimento; atenção a importados de áreas endêmicas na sazonalidade.",
    "referenciasCientificas": [
      {
        "autores": "Almeria S, Cinar HN, Dubey JP",
        "ano": 2019,
        "titulo": "Cyclospora cayetanensis and Cyclosporiasis: An Update",
        "fonte": "Microorganisms (revisão citada em PMC8471761, 2021)",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8471761/",
        "achadoResumo": "Transmissão por oocistos em alimento/água contaminados por fezes; surtos sazonais ligados a produtos frescos crus como frutas vermelhas, manjericão, coentro e alfaces."
      },
      {
        "autores": "Boletim Epidemiológico Paulista",
        "ano": 2008,
        "titulo": "Primeiro surto de Cyclospora cayetanensis investigado no Brasil (General Salgado/SP, 2000)",
        "fonte": "BEPA 5(49)",
        "url": "https://periodicos.saude.sp.gov.br/BEPA182/article/download/38716/36457",
        "achadoResumo": "Surto hídrico: 350 casos, poço positivo por PCR — evidência BR é de água/surto, não prevalência em hortifruti."
      },
      {
        "autores": "Corbett, C. E. P. et al.",
        "ano": 2005,
        "titulo": "Retrospective study of Cyclospora cayetanensis at Clinical Hospital USP",
        "fonte": "Rev Soc Bras Med Trop 38(4):326-330",
        "url": "https://pubmed.ncbi.nlm.nih.gov/16082480/",
        "achadoResumo": "5.015 fezes (1996-2002): 14 casos (0,3%); prevalência BR desconhecida, três surtos relatados."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "hortifruti",
      "refeicoes_prontas"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Qualificação de fornecedores",
      "PPHO",
      "Rastreabilidade e Recall"
    ],
    "observacao": "PARCIAL (§65): sem critério brasileiro específico para Cyclospora em alimentos verificado na IN ANVISA 161/2022 nesta coleta (anexo não relido linha a linha: 'não verificado' não prova inexistência). Evidência BR: surto hídrico e casuística baixa; sem prevalência em hortifruti. Controle de origem/água/lavagem; manipulador não contamina no serviço (oocisto matura no ambiente).",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "stec-folhosas",
    "nome": "Escherichia coli produtora de toxina Shiga (STEC) em folhosas",
    "categoria": "biologico",
    "ondeAparece": "Alface e folhosas cruas; reservatório em ruminantes, via água agrícola contaminada, esterco e proximidade de pastagem; dose infectante baixa e sem etapa letal.",
    "setores": [
      "producao primaria",
      "recebimento",
      "higienizacao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Origem rastreável; avaliação de água de irrigação do fornecedor; higienização; não confiar só em sanitizante para eliminar STEC internalizada; cadeia do frio.",
    "referenciasCientificas": [
      {
        "autores": "CDC investigators (Bottichio L et al.)",
        "ano": 2021,
        "titulo": "Two multistate outbreaks of a reoccurring Shiga toxin-producing Escherichia coli strain associated with romaine lettuce: USA, 2018–2019",
        "fonte": "Epidemiology and Infection 150:e16",
        "url": "https://doi.org/10.1017/S0950268821002703",
        "achadoResumo": "Cepa recorrente de STEC O157 em alface romana causou 234 casos em 2 surtos; hipóteses: reservatório de água agrícola contaminado e gado em área adjacente."
      },
      {
        "autores": "MAPA/SDA-DIPOV",
        "ano": 2025,
        "titulo": "Identificação de perigos biológicos, químicos e físicos em alimentos de origem vegetal",
        "fonte": "MAPA, 1ª ed.",
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-vegetal/dipov-1/conteudo-da-inspecao-vegetal/publicacoes-pov/identificacao-de-perigos-biologicos-quimicos-e-fisicos-em-alimentos-de-origem-vegetal",
        "achadoResumo": "Estudos nacionais em vegetais mediram sobretudo Salmonella, E. coli genérica e indicadores, poucos patógenos específicos — falta declarada de dados BR."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 161/2022 — E. coli como indicador",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "uso": "Critério indicador; não é padrão específico para STEC"
      }
    ],
    "areas": [
      "hortifruti",
      "refeicoes_prontas"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Qualificação de fornecedores",
      "PPHO",
      "Água de Abastecimento"
    ],
    "observacao": "PARCIAL (§65): sem critério BR específico para STEC/stx em folhosas verificado na IN 161/2022 nesta coleta; E. coli genérica é indicador e não prova presença/ausência de STEC. Evidência nacional específica escassa (MAPA 2025). Controle preventivo de água/esterco/higiene/lavagem; stx só dirigido/investigativo.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "residuos-sanitizantes-qac",
    "nome": "Resíduos de sanitizantes (quaternário de amônio/BAC/DDAC) por enxágue insuficiente",
    "categoria": "quimico",
    "ondeAparece": "Superfícies de contato, tábuas, fatiadores e água de lavagem; dosagem acima do rótulo, sem enxágue quando exigido, ou produto não indicado para contato com alimento.",
    "setores": [
      "higienizacao",
      "preparo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Produto registrado e indicado para a superfície; diluição conferida (fita/kit); tempo de contato e enxágue conforme rótulo; armazenamento segregado e rotulado; treinamento.",
    "referenciasCientificas": [
      {
        "autores": "German Federal Institute for Risk Assessment (BfR)",
        "ano": 2012,
        "titulo": "Health Assessment of Benzalkonium Chloride Residues in Food",
        "fonte": "BfR Opinion (Zenodo)",
        "url": "https://explore.openaire.eu/search/publication?pid=10.5281%2Fzenodo.582062",
        "achadoResumo": "Resíduos de cloreto de benzalcônio acima do LMR padrão foram detectados em alimentos; picos elevados foram atribuídos a desinfecção de equipamentos e devem ser evitados; risco crônico improvável nas exposições estimadas, risco agudo não excluído em picos."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "transversal",
      "hortifruti",
      "refeicoes_prontas"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "PPHO",
      "Higiene, Treinamento e Saúde de Operários"
    ],
    "observacao": "Sem limite brasileiro específico para BAC/DDAC em alimento verificado nesta frente — não importar LMR europeu como limite legal BR. Controle por rótulo/registro do saneante (a_conferir RDC de saneantes vigente). Sem limite brasileiro específico de resíduo de BAC/DDAC em alimento verificado — não importar LMR europeu (0,1 mg/kg) como limite legal BR. Controle é por produto registrado p/ indústria alimentícia (RDC 774/2023 arts. 19-23), diluição/tempo de contato e enxágue conforme rótulo (art. 23), validação do PPHO e monitoramento de resíduo como critério interno/contratual, não como LMT legal. Genealogia saneantes: RDC 14/2007 revogada pela RDC 693/2022; RDC 774/2023 (DOU 22/02/2023) regula saneantes antimicrobianos — URL oficial do texto a conferir no DOU/AnvisaLegis antes de citar em documento fiscal.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "acrilamida-panificacao-frituras",
    "nome": "Acrilamida em panificação, biscoitos e frituras de amido",
    "categoria": "quimico",
    "ondeAparece": "Formação por reação de Maillard acima de ~120 °C em alimentos amiláceos (pães, biscoitos, batata frita, café); aumenta com escurecimento/tempo-temperatura.",
    "setores": [
      "forneamento",
      "fritura"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Controle de cor/tempo-temperatura de forno e fritura; receita e fermentação; não reutilizar óleo degradado em excesso; especificação de cor-alvo para biscoitos/torradas.",
    "referenciasCientificas": [
      {
        "autores": "EFSA CONTAM Panel",
        "ano": 2015,
        "titulo": "Scientific Opinion on acrylamide in food (divulgação EFSA 04/06/2015)",
        "fonte": "EFSA Journal / EFSA press release",
        "url": "http://www.efsa.europa.eu/en/press/news/150604",
        "achadoResumo": "EFSA reconfirmou que acrilamida em alimentos potencialmente aumenta risco de câncer em todas as idades; principais contribuintes: batata frita, café, biscoitos, crackers, pão crocante e pão macio."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "panificacao",
      "refeicoes_prontas"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "APPCC e processo",
      "Formulação e aditivos"
    ],
    "observacao": "Sem limite máximo brasileiro para acrilamida em alimentos verificado nesta frente — valores de referência europeus não são limite legal BR. Controle por mitigação de processo.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "arsenio-inorganico-arroz",
    "nome": "Arsênio inorgânico em arroz e derivados",
    "categoria": "quimico",
    "ondeAparece": "Arroz polido/integral e produtos à base de arroz; absorção da água/solo de cultivo alagado.",
    "setores": [
      "recebimento",
      "armazenamento"
    ],
    "limitesLegais": [
      {
        "parametro": "Arsênio inorgânico — arroz polido",
        "limite": "0,20",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo I, item 1.1 (nota: LMT para arsênio inorgânico)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      },
      {
        "parametro": "Arsênio inorgânico — arroz integral",
        "limite": "0,35",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo I, item 1.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Arsênio inorgânico — arroz polido",
        "limite": "0,20",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo I, 1.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      }
    ],
    "controles": "Origem do arroz; laudo de arsênio inorgânico (não só total) para produtos infantis/derivados; variedade e beneficiamento do fornecedor.",
    "referenciasCientificas": [
      {
        "autores": "EFSA CONTAM Panel",
        "ano": 2024,
        "titulo": "Update of the risk assessment of inorganic arsenic in food",
        "fonte": "EFSA Journal 22(1):e8488",
        "url": "https://doi.org/10.2903/j.efsa.2024.8488",
        "achadoResumo": "Arsênio inorgânico é carcinógeno genotóxico; EFSA usou margem de exposição com ponto de referência BMDL05 de 0,06 mcg/kg pc/dia (câncer de pele) e concluiu preocupação de saúde nas exposições europeias; arroz e derivados estão entre os principais contribuintes."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 160/2022, Anexo I",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "uso": "LMT verificados no DOU"
      }
    ],
    "areas": [
      "graos_cereais",
      "refeicoes_prontas"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Qualificação de fornecedores"
    ],
    "observacao": "Laudo deve especificar arsênio inorgânico quando a nota do LMT exige; arsênio total não é comparável diretamente ao limite de arroz.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "bacillus-cereus-arroz-cereais-cozidos",
    "nome": "Bacillus cereus (toxina emética/cereulida e diarreica) em arroz e cereais cozidos",
    "categoria": "biologico",
    "ondeAparece": "Arroz cozido, massas e preparações com cereais/molhos mantidas mornas ou resfriadas lentamente; esporos sobrevivem à cocção, germinam e produzem cereulida termorresistente.",
    "setores": [
      "coccao",
      "resfriamento",
      "distribuicao",
      "reaquecimento"
    ],
    "limitesLegais": [
      {
        "parametro": "Bacillus cereus presuntivo — alimentos preparados prontos com calor, com cereais/molhos",
        "limite": "n=5, c=1, m=10², M=5×10²",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, cat. 21(a)",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Bacillus cereus presuntivo",
        "limite": "m=10², M=5×10² (n=5,c=1)",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, cat. 21(a)",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente."
      }
    ],
    "controles": "Resfriamento rápido 60→10 °C em até 2 h; conservação quente >60 °C por no máximo 6 h ou refrigeração <5 °C; não reaproveitar arroz mantido morno; lotes menores.",
    "referenciasCientificas": [
      {
        "autores": "Woh PY, Ng C",
        "ano": 2024,
        "titulo": "Bacillus cereus in rice: A review on food poisoning, antimicrobial resistance, and control measures",
        "fonte": "Tropical Biomedicine 41(3):298-309",
        "url": "https://doi.org/10.47665/tb.41.3.010",
        "achadoResumo": "Revisão de 29 estudos: intoxicação ligada a manuseio e temperatura inadequados na cocção, resfriamento e reaquecimento do arroz; síndromes emética e diarreica."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC nº 216/2004, itens 4.8.15-4.8.16",
        "orgao": "ANVISA",
        "ano": 2004,
        "url": "https://www.macae.rj.gov.br/midia/conteudo/arquivos/1408926509.pdf",
        "uso": "Conservação quente >60 °C/6 h e resfriamento 60→10 °C em 2 h"
      }
    ],
    "areas": [
      "refeicoes_prontas",
      "graos_cereais"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Controle de Temperaturas",
      "APPCC e processo"
    ],
    "observacao": "Cereulida não é destruída por reaquecimento comum; controle é tempo-temperatura, não 'ferver de novo'.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "clostridium-perfringens-preparacoes-grande-volume",
    "nome": "Clostridium perfringens em preparações cozidas em grande volume resfriadas lentamente",
    "categoria": "biologico",
    "ondeAparece": "Molhos, sopas, feijoadas e preparações proteicas em cubas grandes; esporos germinam no resfriamento lento em ambiente de baixa oxigenação no interior do alimento.",
    "setores": [
      "coccao",
      "resfriamento",
      "armazenamento",
      "reaquecimento"
    ],
    "limitesLegais": [
      {
        "parametro": "Clostridium perfringens — alimentos preparados prontos com calor (preparações com carnes)",
        "limite": "n=5, c=1, m=10², M=5×10²",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, cat. 21(a)",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Resfriar em porções rasas/banho de gelo; 60→10 °C em até 2 h; reaquecer adequadamente; não manter morno prolongado; monitorar centro térmico.",
    "referenciasCientificas": [
      {
        "autores": "EFSA BIOHAZ Panel",
        "ano": 2005,
        "titulo": "Opinion related to Clostridium spp in foodstuffs",
        "fonte": "EFSA Journal 199:1-65",
        "url": "https://pta.agri.ee/media/2685/download",
        "achadoResumo": "Doença após ingestão de grande número de células vegetativas após abuso de temperatura no resfriamento ou armazenamento sem refrigeração; surtos ligados a produção em larga escala/food service; prevenção: resfriar rápido, manter <10-12 °C ou quente."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC nº 216/2004, itens 4.8.15-4.8.16",
        "orgao": "ANVISA",
        "ano": 2004,
        "url": "https://www.macae.rj.gov.br/midia/conteudo/arquivos/1408926509.pdf",
        "uso": "Tempo-temperatura em serviços de alimentação"
      }
    ],
    "areas": [
      "refeicoes_prontas"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Controle de Temperaturas"
    ],
    "observacao": "Critério legal citado é para preparações com carnes (cat. 21a); para sopas/molhos sem carne, enquadrar por similaridade (art. 3º IN 161) e registrar a justificativa — não extrapolar automaticamente.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "enterotoxina-estafilococica-confeitaria",
    "nome": "Enterotoxina estafilocócica em confeitaria com creme e recheios",
    "categoria": "biologico",
    "ondeAparece": "Bolos recheados, tortas com creme, salgados com recheio manipulados; S. aureus de pele/nariz do manipulador cresce em recheio morno e produz enterotoxina termorresistente.",
    "setores": [
      "preparo de recheio",
      "montagem",
      "exposicao"
    ],
    "limitesLegais": [
      {
        "parametro": "Estafilococos coagulase positiva — alimentos preparados prontos com calor",
        "limite": "n=5, c=2, m=10², M=10³",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, cat. 21(a)",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente."
      },
      {
        "parametro": "Enterotoxina estafilocócica — alimentos prontos para consumo (indústria)",
        "limite": "ausência (n=5, c=0)",
        "unidade": "ng/g (ausência)",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, cat. 22(b)",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Estafilococos coagulase positiva",
        "limite": "m=10², M=10³ (n=5,c=2)",
        "unidade": "UFC/g",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022",
        "artigo": "Anexo I, cat. 21(a)",
        "fonteUrl": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 12/2001 e RDC 331/2019+IN 60/2019 substituídas por RDC 724/2022+IN 161/2022 (DOU 06/07/2022, vigência 01/09/2022); IN 313/2024 alterou categorias 5 e 6 e revogou Anexo IV — sem alteração das categorias aqui citadas verificada nesta frente."
      }
    ],
    "controles": "Higiene e afastamento por lesões de pele; resfriar recheio rapidamente; refrigeração de tortas/bolos com creme; tempo de exposição controlado; não montar bolo morno com creme.",
    "referenciasCientificas": [
      {
        "autores": "Pereira ML et al.",
        "ano": 1994,
        "titulo": "Staphylococcal food poisoning from cream-filled cake in a metropolitan area of South-Eastern Brazil",
        "fonte": "Revista de Saúde Pública 28:406-409",
        "url": "http://www.scielo.br/j/rsp/a/hwDrDcYsdvXktZJMBLDtdQg/?format=pdf&lang=en&ilang=pt_BR",
        "achadoResumo": "12 pessoas adoeceram ~4 h após bolo com creme; S. aureus produtor de enterotoxina A isolado do bolo e do manipulador (nariz, unhas, lesão); bolo grande resfriado inadequadamente."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 161/2022",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucaonormativainn-161-de-1-dejulhode-2022-413366880",
        "uso": "Critérios para estafilococos/enterotoxina"
      }
    ],
    "areas": [
      "panificacao",
      "refeicoes_prontas"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Higiene, Treinamento e Saúde de Operários",
      "Controle de Temperaturas"
    ],
    "observacao": "Contagem baixa após aquecimento não exclui toxina pré-formada; em surto, pesquisar enterotoxina, não só S. aureus viável.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "desoxinivalenol-trigo-panificacao",
    "nome": "Desoxinivalenol (DON) em trigo, farinha e panificação",
    "categoria": "quimico",
    "ondeAparece": "Trigo e derivados, massas, biscoitos e produtos de panificação; Fusarium no campo (giberela), DON parcialmente estável ao forno.",
    "setores": [
      "recebimento de farinha",
      "armazenamento",
      "producao"
    ],
    "limitesLegais": [
      {
        "parametro": "DON — farinha de trigo, massas, crackers, biscoitos, outros produtos de panificação e outros cereais (exceto arroz/trigo integral)",
        "limite": "1000",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II, item 2.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      },
      {
        "parametro": "DON — trigo integral, trigo para quibe, farinha integral e farelo de trigo",
        "limite": "1250",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II, item 2.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      },
      {
        "parametro": "DON — trigo, milho e cevada em grãos para posterior processamento",
        "limite": "2000",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II, item 2.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Desoxinivalenol — farinha de trigo",
        "limite": "1000",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022",
        "artigo": "Anexo II, 2.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 7/2011 (micotoxinas) e normas de metais consolidadas em RDC 722/2022+IN 160/2022 (revoga IN 88/2021, IN 115/2021, IN 152/2022); IN 463/2026 alterou aflatoxinas (ver perigo específico)."
      }
    ],
    "controles": "Laudo de DON por lote de farinha/trigo; origem/safra; seleção de grãos; não assumir que fornear elimina DON.",
    "referenciasCientificas": [
      {
        "autores": "EFSA CONTAM Panel (Knutsen HK et al.)",
        "ano": 2017,
        "titulo": "Risks to human and animal health related to the presence of deoxynivalenol and its acetylated and modified forms in food and feed",
        "fonte": "EFSA Journal 15(9):4718",
        "url": "https://doi.org/10.2903/j.efsa.2017.4718",
        "achadoResumo": "DON ocorre predominantemente em grãos de cereais; exposição crônica média estimada acima da TDI de grupo (1 mcg/kg pc/dia) em bebês/crianças e, em alta exposição, adolescentes/adultos."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 160/2022, Anexo II",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "uso": "LMT por categoria"
      }
    ],
    "areas": [
      "graos_cereais",
      "panificacao"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Armazenamento e validade"
    ],
    "observacao": "Formas acetiladas/modificadas de DON não estão no LMT brasileiro citado; laudo só de DON pode subestimar exposição total (ressalva EFSA). Valores da §64 confirmados e vigentes. Não importar limites da UE (mais baixos) como se fossem brasileiros.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "fumonisinas-milho",
    "nome": "Fumonisinas (B1+B2) em milho e derivados",
    "categoria": "quimico",
    "ondeAparece": "Milho em grão, fubá, flocos e produtos à base de milho; Fusarium no campo, toxina estável ao processamento térmico comum.",
    "setores": [
      "recebimento",
      "armazenamento",
      "moagem"
    ],
    "limitesLegais": [
      {
        "parametro": "Fumonisinas B1+B2 — milho em grão (moagem úmida p/ amido: 5000)",
        "limite": "4000",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022 c/ IN 351/2025",
        "artigo": "Anexo II item 2.4",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=INM&numeroAto=00000351&seqAto=000&valorAno=2025&orgao=DC/ANVISA/MS&codTipo=&desItem=&desItemFim=&cod_menu=1696&cod_modulo=134&pesquisa=true",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 351/2025 reduziu de 5000 p/ 4000 (exceto moagem úmida)"
      },
      {
        "parametro": "Fumonisinas B1+B2 — farinha/creme/fubá/flocos/canjica/canjiquinha e outros produtos de milho",
        "limite": "2000",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022 c/ IN 351/2025",
        "artigo": "Anexo II item 2.4",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=INM&numeroAto=00000351&seqAto=000&valorAno=2025&orgao=DC/ANVISA/MS&codTipo=&desItem=&desItemFim=&cod_menu=1696&cod_modulo=134&pesquisa=true",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 351/2025 aumentou de 1500 p/ 2000"
      },
      {
        "parametro": "Fumonisinas B1+B2 — amido de milho",
        "limite": "1000",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022 c/ IN 351/2025",
        "artigo": "Anexo II item 2.4",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=INM&numeroAto=00000351&seqAto=000&valorAno=2025&orgao=DC/ANVISA/MS&codTipo=&desItem=&desItemFim=&cod_menu=1696&cod_modulo=134&pesquisa=true",
        "verificadoEm": "2026-12-11",
        "genealogia": "Mantido pela IN 351/2025"
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Fumonisinas B1+B2 — farinha/fubá/flocos de milho",
        "limite": "2000",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022 c/ IN 351/2025",
        "artigo": "Anexo II, item 2.4",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=INM&numeroAto=00000351&seqAto=000&valorAno=2025&orgao=DC/ANVISA/MS&codTipo=&desItem=&desItemFim=&cod_menu=1696&cod_modulo=134&pesquisa=true",
        "verificadoEm": "2026-12-11",
        "genealogia": "IN 351/2025 alterou o item 2.4 da IN 160/2022 (farinha 1500 -> 2000 mcg/kg)."
      }
    ],
    "controles": "Laudo por lote do fornecedor; seleção de grãos; umidade de armazenamento; diversificação de origem em safra problemática.",
    "referenciasCientificas": [
      {
        "autores": "EFSA CONTAM Panel",
        "ano": 2018,
        "titulo": "Appropriateness to set a group health-based guidance value for fumonisins and their modified forms",
        "fonte": "EFSA Journal",
        "url": "https://doi.org/10.2903/j.efsa.2018.5172",
        "achadoResumo": "Fumonisinas produzidas sobretudo por Fusarium verticillioides/proliferatum; ocorrência bem documentada em milho e derivados; FB1 causa toxicidade hepática e renal em estudos repetidos em roedores."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 160/2022, Anexo II",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "uso": "LMT vigentes verificados no DOU"
      }
    ],
    "areas": [
      "graos_cereais",
      "panificacao"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Armazenamento e validade"
    ],
    "observacao": "Conferir se minuta de atualização (2025) foi publicada até a data do laudo antes de trocar 5000/1500 — nesta frente só o texto de 2022 foi verificado como vigente, salvo aflatoxinas (IN 463/2026). Atualizar a ficha: grão 5000→4000 e farinha 1500→2000 desde 20/03/2025. Pipoca 2000 e infantil 200 do texto 2022 mantidos por não revogação expressa — sinalizar a interpretação.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "agua-processo-ecoli-coliformes",
    "nome": "E. coli/coliformes na água de abastecimento e de processo",
    "categoria": "biologico",
    "ondeAparece": "Água de lavagem de hortifruti, preparo, gelo e higienização; reservatório mal vedado, rede interna contaminada, poço sem tratamento ou cloro residual insuficiente.",
    "setores": [
      "reservatorio",
      "rede interna",
      "higienizacao",
      "preparo"
    ],
    "limitesLegais": [
      {
        "parametro": "Escherichia coli — água para consumo humano",
        "limite": "ausência",
        "unidade": "em 100 mL",
        "normaSlug": "portaria-gm-ms-888-2021",
        "norma": "Portaria GM/MS nº 888/2021 (Anexo XX da PRC nº 5/2017)",
        "artigo": "Anexo 1 (padrão microbiológico)",
        "fonteUrl": "https://bvsms.saude.gov.br/bvs/saudelegis/gm/2021/prt0888_07_05_2021.html",
        "verificadoEm": "2026-12-11",
        "genealogia": "Portaria 36/1990 → 1.469/2000 → 518/2004 → 2.914/2011 → Anexo XX PRC 5/2017 → Portaria GM/MS 888/2021, com ajuste da Portaria GM/MS 2.472/2021."
      },
      {
        "parametro": "Cloro residual livre — rede e pontos de consumo",
        "limite": "mínimo 0,2 (máximo 5)",
        "unidade": "mg/L",
        "normaSlug": "portaria-gm-ms-888-2021",
        "norma": "Portaria GM/MS nº 888/2021",
        "artigo": "Art. 32 do Anexo XX",
        "fonteUrl": "https://bvsms.saude.gov.br/bvs/saudelegis/gm/2021/prt0888_07_05_2021.html",
        "verificadoEm": "2026-12-11",
        "genealogia": "Idem genealogia acima; mínimo também pode ser 2 mg/L cloro combinado ou 0,2 mg/L dióxido de cloro."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "E. coli",
        "limite": "ausência",
        "unidade": "/100 mL",
        "normaSlug": "portaria-gm-ms-888-2021",
        "norma": "Portaria GM/MS nº 888/2021",
        "artigo": "Anexo XX, Anexo 1",
        "fonteUrl": "https://bvsms.saude.gov.br/bvs/saudelegis/gm/2021/prt0888_07_05_2021.html",
        "verificadoEm": "2026-12-11",
        "genealogia": "Ver genealogia no limite legal."
      },
      {
        "parametro": "Cloro residual livre",
        "limite": "0,2–5,0",
        "unidade": "mg/L",
        "normaSlug": "portaria-gm-ms-888-2021",
        "norma": "Portaria GM/MS nº 888/2021",
        "artigo": "Art. 32",
        "fonteUrl": "https://bvsms.saude.gov.br/bvs/saudelegis/gm/2021/prt0888_07_05_2021.html",
        "verificadoEm": "2026-12-11",
        "genealogia": "Ver genealogia no limite legal."
      }
    ],
    "controles": "Limpeza/desinfecção periódica de reservatório; cloro residual monitorado no ponto de uso; proteção de poço/captacao; laudo de potabilidade periódico; ação corretiva e recoleta após positivo.",
    "referenciasCientificas": [
      {
        "autores": "Ministério da Saúde",
        "ano": 2021,
        "titulo": "Portaria GM/MS nº 888/2021 — padrão de potabilidade",
        "fonte": "Diário Oficial da União / BVSMS",
        "url": "https://bvsms.saude.gov.br/bvs/saudelegis/gm/2021/prt0888_07_05_2021.html",
        "achadoResumo": "Define água para consumo humano incluindo preparação de alimentos e fixa ausência de E. coli e residual mínimo de desinfetante."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Portaria GM/MS nº 888/2021",
        "orgao": "Ministério da Saúde",
        "ano": 2021,
        "url": "https://bvsms.saude.gov.br/bvs/saudelegis/gm/2021/prt0888_07_05_2021.html",
        "uso": "Padrão de potabilidade vigente verificado"
      }
    ],
    "areas": [
      "agua",
      "transversal"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Água de Abastecimento"
    ],
    "observacao": "Responsabilidade do estabelecimento inclui rede interna/reservatório após o cavalete; laudo da concessionária não cobre caixa d'água do local. Anotação de aula da RT (graduação IFFar; validade conferida na §67): Pseudomonas e Aeromonas são formadores de biofilme e deteriorantes relevantes em água/superfícies (Pseudomonas em leite e pescado refrigerados; Aeromonas em pescado/água), mas os indicadores de potabilidade do laudo são E. coli/coliformes (e heterotróficas/cloro residual conforme a norma); água de processo sem controle de cloro/potabilidade contamina tudo o que toca. Em granja avícola, cloro residual mínimo de 3 ppm na água de bebida (IN MAPA 56/2007 com IN 18/2017, conferido na §67).",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "trichinella-spp-suinos-silvestres",
    "nome": "Trichinella spp. em suínos (inspecionado × silvestre/javali)",
    "categoria": "biologico",
    "ondeAparece": "Carne suína crua/malpassada; risco prático em javali/silvestre ou extensivo sem inspeção, não no industrial inspecionado.",
    "setores": [
      "abate",
      "inspeção",
      "varejo",
      "preparo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Não tratar suíno industrial inspecionado como fonte provável no Brasil; javali/artesanal sem inspeção: procedência, digestão artificial quando exigida (exportação/investigação) e cocção completa; nunca provar linguiça crua.",
    "referenciasCientificas": [
      {
        "autores": "Daguer, H. et al.",
        "ano": 2020,
        "titulo": "Absence of Trichinella spiralis in swine carcasses slaughtered in midwestern Paraná, Brazil",
        "fonte": "Semina: Ciências Agrárias 41(3):1073-1078",
        "url": "https://ojs.uel.br/revistas/uel/index.php/semagrarias/article/download/36814/27098/0",
        "achadoResumo": "735.902 amostras (2010-2013, 2018), 483 granjas/90 municípios PR/SC/RS: todas negativas para larvas de Trichinella spp."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "linguica",
      "linguica-colonial"
    ],
    "pacTemas": [
      "Controle de Matéria-Prima e Embalagens",
      "Qualificação de fornecedores"
    ],
    "observacao": "PARCIAL (§65): fechada para suíno doméstico inspecionado do Sul (735.902 negativos); parcial/aberta para ciclo silvestre (sorologia em javalis relatada sem larva demonstrada nesta coleta). Sem limite de produto; digestão artificial é exame, não laudo de varejo.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "sarcocystis-suihominis-suinos",
    "nome": "Sarcocystis zoonótico (S. suihominis) em suínos/embutidos",
    "categoria": "biologico",
    "ondeAparece": "Cistos em musculatura suína; embutido cru/malpassado artesanal sem inspeção ou javali.",
    "setores": [
      "produção primária",
      "abate",
      "embutidos",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Procedência inspecionada; cocção completa de fresco; congelamento só validado para o produto; PCR é monitoramento/investigação, não liberação de lote.",
    "referenciasCientificas": [
      {
        "autores": "Santa Maria/RS (SciELO)",
        "ano": 2022,
        "titulo": "Detection of Sarcocystis spp. and Toxoplasma gondii in swine and DNA in tissues and sausages",
        "fonte": "Rev Bras Parasitol Vet",
        "url": "https://www.scielo.br/j/rbpv/a/Wcd3jXSYLGrMqRMsmD9ppmJ/?lang=en",
        "achadoResumo": "Anticorpos 36,9% (31/84); DNA Sarcocystis spp. 67,9% (36/53) em tecidos/embutidos informais sem inspeção, sem espécie zoonótica identificada."
      },
      {
        "autores": "Vet Parasitol Reg Stud Reports (BVS/MEDLINE)",
        "ano": 2024,
        "titulo": "Molecular identification of Sarcocystis species in wild boar and pigs in Brazil",
        "fonte": "50:101020",
        "url": "https://search.bvsalud.org/portal/resource/en/mdl-38644041",
        "achadoResumo": "210 amostras: 31,9% positivas; das positivas 82,1% S. miescheriana e 11,9% S. suihominis zoonótica — primeira identificação molecular em Sus scrofa no Brasil segundo autores."
      }
    ],
    "fontesOficiais": [],
    "areas": [
      "carnes"
    ],
    "produtosPadraoIds": [
      "linguica",
      "linguica-colonial",
      "salame"
    ],
    "pacTemas": [
      "Controle de Matéria-Prima e Embalagens",
      "Qualificação de fornecedores"
    ],
    "observacao": "PARCIAL (§65): ocorrência BR demonstrada incl. S. suihominis (2024); DNA não prova cisto viável/dose; sem critério oficial de produto verificado. Doença humana geralmente leve. Não confundir com cisticercose nem S. miescheriana. Anotação de aula da RT (graduação IFFar; validade conferida na §67): macrocisto visível em suíno na inspeção não equivale a S. suihominis (zoonótico, microscópico e não detectável de forma confiável no visual; macrocistos confirmados são tipicamente S. miescheriana) e miosite eosinofílica é lesão clássica bovina — o destino de Sarcocystis spp. segue a extensão no RIISPOA (art. 168: intensa condena; leve em único ponto vai a cozimento após remoção), a conferir antes de decidir.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "alergia-propolis-polen-apicolas",
    "nome": "Alergia a própolis/pólen apícola por ingestão",
    "categoria": "alergenico",
    "ondeAparece": "Própolis (extrato/cápsula/spray), pólen apícola; menor exposição via mel. Atópicos/sensibilizados a pólen/apícolas.",
    "setores": [
      "beneficiamento",
      "envase",
      "rotulagem",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Declarar própolis/pólen no nome/ingredientes; advertência voluntária clara a alérgicos a apícolas/pólen, sem 'hipoalergênico'; reclamação/recolhimento; sem alegação terapêutica que induza uso por alérgico.",
    "referenciasCientificas": [
      {
        "autores": "Menniti-Ippolito, F. et al.",
        "ano": 2008,
        "titulo": "Surveillance of suspected adverse reactions: propolis",
        "fonte": "Drug Safety 31(5):419-423",
        "url": "https://openurl.ebsco.com/contentitem/doi%3A10.2165%252F00002018-200831050-00007?sid=ebsco:ocu:record&id=ebsco:doi:10.2165%2F00002018-200831050-00007&bquery=AU%20Ippolito,%20A.&page=1&link_origin=&searchDescription=",
        "achadoResumo": "Itália 2002-2007: 18 reações a própolis, 16 alérgicas, 6 hospital/emergência, 2 risco de vida; autores pedem advertência em rótulo."
      },
      {
        "autores": "CMAJ relato de caso",
        "ano": 2012,
        "titulo": "Anaphylaxis from bee pollen supplement",
        "fonte": "CMAJ 184(10):1167-1169",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC3394823/",
        "achadoResumo": "Anafilaxia minutos após pólen apícola em mulher com rinoconjuntivite sazonal; teste cutâneo fortemente positivo."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC ANVISA 727/2022 — rotulagem/alergênicos",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=RDC&numeroAto=00000727&seqAto=002&valorAno=2022&orgao=RDC/DC/ANVISA/MS&codTipo=&desItem=&desItemFim=&cod_menu=9434&cod_modulo=310&pesquisa=true",
        "uso": "Própolis/pólen não localizados como declaração obrigatória específica nesta coleta — conferir Anexo III vigente."
      }
    ],
    "areas": [
      "mel_apicolas",
      "mercado"
    ],
    "produtosPadraoIds": [
      "propolis",
      "polen-apicola",
      "mel"
    ],
    "pacTemas": [
      "Gestão de alergênicos",
      "Rotulagem"
    ],
    "observacao": "PARCIAL (§65): ingestão pode causar reação sistêmica rara/grave; literatura predominante é dermatite de contato. Sem advertência BR específica localizada — não afirmar exigência/proibição sem anexo vigente. Nicho suplemento/extrato, não mel comum em geral.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "cereulide-formulas-infantis",
    "nome": "Cereulida (Bacillus cereus) em fórmulas infantis/ingredientes",
    "categoria": "quimico",
    "ondeAparece": "Fórmula em pó/líquida e ingrediente lipídico contaminado; toxina termoestável sem bactéria viável.",
    "setores": [
      "ingredientes",
      "fabricação",
      "envase",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Qualificar fornecedor de lipídio (controle B. cereus/cereulida), rastrear lote de ingrediente, plano de recolhimento; contagem de B. cereus no acabado não exclui toxina pré-formada; cumprir proibição/recolhimento oficial.",
    "referenciasCientificas": [
      {
        "autores": "EFSA (Eskes, C. et al.)",
        "ano": 2026,
        "titulo": "Rapid risk assessment on ARfD of cereulide in infants",
        "fonte": "EFSA Journal 24(1):e9941",
        "url": "https://www.efsa.europa.eu/en/news/efsa-provides-rapid-risk-assessment-cereulide-infant-formula",
        "achadoResumo": "ARfD 0,014 µg/kg pc; >0,054 µg/L (infantil reconstituída) e >0,1 µg/L (seguimento) podem excedê-la — toxicológico europeu, NÃO limite legal BR."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "NT Conjunta 17/2026 MS/ANVISA — cereulida em fórmulas",
        "orgao": "MS/ANVISA",
        "ano": 2026,
        "url": "https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/notas-tecnicas/2026/nota-tecnica-conjunta-no-17-2026-cgzha-dedt-svsa-ms-e-anvisa.pdf",
        "uso": "Recolhimento/proibição (RE 32/2026) de lotes no Brasil, ingrediente óleo ARA; referência ISO 18465:2017."
      }
    ],
    "areas": [
      "leite",
      "transversal"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Rastreabilidade e Recall",
      "Controle de Matéria-Prima e Embalagens"
    ],
    "observacao": "PARCIAL (§65), relevante: evento BR 2026 + EFSA 2026, sem limite BR específico verificado; B. cereus presuntivo (IN 161) não substitui dosagem da toxina. Não gravar threshold europeu como lei BR. Fórmula fora do catálogo padrão atual.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "cronobacter-formulas-infantis",
    "nome": "Cronobacter spp. em fórmulas infantis em pó",
    "categoria": "biologico",
    "ondeAparece": "Fórmula em pó lactentes até 6 meses/dietoterápica; ambiente seco e ingredientes desidratados.",
    "setores": [
      "fabricação",
      "envase",
      "armazenamento",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Zoneamento seco, controle umidade/condensação, monitoramento ambiental, qualificar desidratados, instrução de reconstituição, recolhimento se detectar.",
    "referenciasCientificas": [
      {
        "autores": "Revisão brasileira SciELO",
        "ano": 2017,
        "titulo": "Cronobacter spp.: infecções, ocorrência e regulação no Brasil",
        "fonte": "Braz J Food Technol",
        "url": "https://www.scielo.br/j/bjft/a/nfDdLYSWdW6ZVrYqKmHpRzG/?lang=pt",
        "achadoResumo": "Casos BR 1997-2013 sobretudo neonatos; contaminação relatada em fórmulas desidratadas no Brasil e em temperos/farinhas/queijo/misturas infantis."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA 161/2022",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Critério só nas categorias infantis indicadas; não estender a lácteos comuns."
      }
    ],
    "areas": [
      "leite",
      "transversal"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Testes Microbiológicos e Físico-Químicos",
      "Qualificação de fornecedores",
      "Rastreabilidade e Recall"
    ],
    "observacao": "PARCIAL (§65): critério BR existe, específico de fórmula infantil; conferir valores no anexo oficial antes de laudo. Relevante só com fórmula/desidratado no escopo; fora do catálogo atual. Critério de Cronobacter/B. cereus em fórmula existe na IN 161/2022, mas os valores (n/c/m/M) ficam a conferir no anexo oficial antes de qualquer laudo — não transcritos de revisão.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "glaciamento-peso-liquido-pescado",
    "nome": "Glaciamento excessivo/peso líquido de pescado congelado",
    "categoria": "quimico",
    "ondeAparece": "Peixe/camarão/molusco glaciado pré-embalado; gelo contado no peso ou camada excessiva.",
    "setores": [
      "congelamento",
      "glaciamento",
      "embalagem",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Conteúdo efetivo de glaciado pré-embalado",
        "limite": "peso líquido declarado sem glaciamento (tolerâncias metrológicas)",
        "unidade": "g",
        "normaSlug": "portaria-inmetro-250-2021",
        "norma": "Portaria Inmetro nº 250/2021",
        "artigo": "Art. 1º e Anexo (desglaciamento)",
        "fonteUrl": "https://portaliq.mdic.gov.br/requisitos/instrumentos-de-medicao/metodologia-para-a-determinacao-do-conteudo-efetivo-em-pescados-moluscos-e-crustaceos-glaciados-pre-embalados-portaria-250-2021?layout=relatorio_item",
        "verificadoEm": "2026-12-11",
        "genealogia": "Inmetro 250/2021 revogou 485/2019 (art. 3º), vigência 02/08/2021; critério anterior já na Portaria Inmetro 005/2006 (informe ANVISA 2009). % máximo MAPA não registrado: depende da Portaria SDA/MAPA 1.712/2026 integral (a conferir); nenhum valor de norma revogada usado."
      }
    ],
    "parametrosLaudo": [
      {
        "parametro": "Peso desglaciado × declarado",
        "limite": "conforme conteúdo efetivo declarado",
        "unidade": "g",
        "normaSlug": "portaria-inmetro-250-2021",
        "norma": "Portaria Inmetro nº 250/2021",
        "artigo": "Anexo",
        "fonteUrl": "https://portaliq.mdic.gov.br/requisitos/instrumentos-de-medicao/metodologia-para-a-determinacao-do-conteudo-efetivo-em-pescados-moluscos-e-crustaceos-glaciados-pre-embalados-portaria-250-2021?layout=relatorio_item",
        "verificadoEm": "2026-12-11",
        "genealogia": "Ver limites_legais."
      }
    ],
    "controles": "Controlar imersão/drenagem, pesar antes/depois, declarar líquido sem gelo, verificar desglaciamento no recebimento, não vender gelo como produto a granel.",
    "referenciasCientificas": [
      {
        "autores": "Maia, E. L.; Lima, M. M.",
        "ano": 2022,
        "titulo": "Peso líquido e glaciamento em camarão cozido congelado",
        "fonte": "Nutrivisa 9:e11366",
        "url": "https://revistas.uece.br/index.php/nutrivisa/article/download/11366/9685",
        "achadoResumo": "Fortaleza, 2 marcas: uma 100% reprovada em peso líquido, glaciamento médio 17,8%; outra aprovada, 8,7% (percentuais do estudo, não limite)."
      },
      {
        "autores": "Instituto de Pesca/APTA",
        "ano": 2015,
        "titulo": "Glaciamento em filé de peixe congelado: métodos de peso",
        "fonte": "Bol Inst Pesca 41(4):899-906",
        "url": "https://institutodepesca.org/index.php/bip/article/download/1082/1059/3733",
        "achadoResumo": "Excesso de água é fraude relatada a órgãos do consumidor; métodos de desglaciamento não diferiram estatisticamente."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Portaria Inmetro 250/2021 (resumo oficial MDIC)",
        "orgao": "Inmetro/MDIC",
        "ano": 2021,
        "url": "https://portaliq.mdic.gov.br/requisitos/instrumentos-de-medicao/metodologia-para-a-determinacao-do-conteudo-efetivo-em-pescados-moluscos-e-crustaceos-glaciados-pre-embalados-portaria-250-2021?layout=relatorio_item",
        "uso": "Metodologia oficial; resumo não substitui RTM."
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "peixe-congelado",
      "camarao-congelado"
    ],
    "pacTemas": [
      "Controle de Fraudes",
      "Qualificação de fornecedores"
    ],
    "observacao": "Natureza qualidade/fraude econômica, não perigo direto. % máximo MAPA a conferir na 1.712/2026 integral. Diferença congelado×descongelado caseira não prova glaciamento sem método padronizado. Balbinotti: o peso líquido do rótulo próprio não pode incluir glaciamento do filé comprado; conferir % de glaciamento e se é filé com aditivos (notícia oficial MAPA cita limite de 5% de solução, sem artigo lido — a conferir no DOU da Portaria 1.712/2026).",
    "qualidadeFraude": true,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "substituicao-especie-pescado",
    "nome": "Substituição de espécie em pescado",
    "categoria": "quimico",
    "ondeAparece": "Filé/processado sem morfologia vendido com denominação de maior valor.",
    "setores": [
      "recebimento",
      "beneficiamento",
      "rotulagem",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Espécie+nome científico no documento, rastreabilidade, não misturar sob uma denominação, balcão não renomeia, DNA barcoding dirigido em alto valor.",
    "referenciasCientificas": [
      {
        "autores": "Neotropical Ichthyology",
        "ano": 2018,
        "titulo": "Molecular authentication of Pargo fillets by DNA barcoding",
        "fonte": "16(1):e170068",
        "url": "https://www.scielo.br/j/ni/a/r5TpQtMbSjd39YQDSr4wHmn/abstract/?lang=en&goto=previous&ilang=pt_BR",
        "achadoResumo": "142 filés 'pargo' Norte BR: 78% Lutjanus purpureus, 22% Rhomboplites aurorubens menor valor."
      },
      {
        "autores": "Heliyon",
        "ano": 2020,
        "titulo": "DNA barcoding reveals mislabeling in Brachyplatystoma fillets, Brazil",
        "fonte": "6(9):e04888",
        "url": "https://pubmed.ncbi.nlm.nih.gov/32984598",
        "achadoResumo": "305 filés dourada/piramutaba: substituição média 17% (26%/9%), geral menor valor."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "MAPA CSPES 2025 — genealogia IN 29/2015→53/2020",
        "orgao": "MAPA",
        "ano": 2025,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/camaras-setoriais-tematicas/documentos/camaras-setoriais/pescados/2025/26a-ro-10-12-2025/dipoa-priorizacao-das-demandas.pdf",
        "uso": "Confirma revogação/atualização em pauta."
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "peixe-congelado",
      "peixe-fresco"
    ],
    "pacTemas": [
      "Controle de Fraudes",
      "Qualificação de fornecedores",
      "Rotulagem"
    ],
    "observacao": "Natureza fraude/identidade; vira sanitário se espécie real traz histamina/alergênico/parasita/proibição ou mascara origem. DNA identifica espécie, não intenção (documento/preço/repetição/balanço).",
    "qualidadeFraude": true,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "substituicao-especie-carne",
    "nome": "Espécie não declarada em produtos cárneos",
    "categoria": "quimico",
    "ondeAparece": "Linguiça/hambúrguer/embutido moído com espécie não declarada.",
    "setores": [
      "fabricação",
      "embalagem",
      "rotulagem",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Formulação=rótulo, segregação/limpeza entre espécies, balanço de massa, qualificar moída/CMS, PCR dirigido; declarar todas as espécies.",
    "referenciasCientificas": [
      {
        "autores": "Carvalho, C. B. V. de",
        "ano": 2021,
        "titulo": "Análise genética de hambúrgueres bovinos no mercado brasileiro",
        "fonte": "Perícia Federal 1(47):63-68",
        "url": "https://fronteirasemcienciasforenses.apcf.org.br/wp-content/uploads/2023/08/CARVALHO-C.-B.-V.-DE.-Pericia-Federal-v.-1-n.-47-p.-63–68-2021.pdf",
        "achadoResumo": "54 hambúrgueres '100% bovinos', 5 marcas: COI 100% Bos taurus — contraexemplo, nem todo moído industrial está substituído."
      },
      {
        "autores": "UFMS/Famez",
        "ano": 2022,
        "titulo": "Indícios de irregularidades de matéria-prima em produtos cárneos",
        "fonte": "UFMS",
        "url": "https://www.ufms.br/pesquisa-encontra-indicios-de-irregularidades-de-materia-prima-em-amostras-de-produtos-carneos/",
        "achadoResumo": "Linguiça artesanal Campo Grande/MS PCR: só 16% de 40 conforme; hambúrguer 1/3 marcas conforme — local/artesanal, não prevalência nacional."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "RDC ANVISA 727/2022 — ingredientes",
        "orgao": "ANVISA",
        "ano": 2022,
        "url": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=RDC&numeroAto=00000727&seqAto=002&valorAno=2022&orgao=RDC/DC/ANVISA/MS&codTipo=&desItem=&desItemFim=&cod_menu=9434&cod_modulo=310&pesquisa=true",
        "uso": "Espécie não declarada = rotulagem irregular; RTIQ define denominação quando houver."
      }
    ],
    "areas": [
      "carnes",
      "mercado"
    ],
    "produtosPadraoIds": [
      "linguica",
      "hamburguer",
      "mortadela",
      "salsicha"
    ],
    "pacTemas": [
      "Controle de Fraudes",
      "Rotulagem",
      "Qualificação de fornecedores"
    ],
    "observacao": "Natureza fraude/identidade; sanitário se mascara alergênico/espécie de risco/matéria imprópria. PCR detecta traço de contato cruzado: interpretar com limiar/método, traço ≠ substituição sem quantificação/contexto. Sem tolerância numérica oficial verificada.",
    "qualidadeFraude": true,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "agua-adicionada-aves-rup",
    "nome": "Água em carcaças/cortes de frango (umidade/proteína)",
    "categoria": "quimico",
    "ondeAparece": "Absorção excessiva no pré-resfriamento por imersão ou água adicionada não declarada.",
    "setores": [
      "abate",
      "pré-resfriamento",
      "corte",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Controlar pré-resfriamento/drenagem, monitorar absorção por lote, umidade/proteína/RUP por corte quando indicado; injeção/marinada só com denominação/declaração.",
    "referenciasCientificas": [
      {
        "autores": "Scheuermann, G. N. et al. (Embrapa)",
        "ano": 2016,
        "titulo": "Umidade/proteína em cortes de frango: rever legislação?",
        "fonte": "Embrapa",
        "url": "https://ainfo.cnptia.embrapa.br/digital/bitstream/item/155701/1/final8383.pdf",
        "achadoResumo": "Genética/peso afetam umidade/proteína fisiológicas: RUP fora do parâmetro não prova sozinha injeção fraudulenta."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "MAPA — Portaria 557/2022 na lista vigente",
        "orgao": "MAPA",
        "ano": 2022,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao",
        "uso": "Existência/vigência; valores exigem anexo."
      }
    ],
    "areas": [
      "carnes",
      "mercado"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Controle de Fraudes",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "Natureza qualidade/fraude econômica. Parâmetro oficial existe, valores por corte não transcritos sem anexo integral (não usar tabela de edital). Interpretar com corte/pele/osso/linhagem/processo; dripping isolado não é parâmetro químico oficial.",
    "qualidadeFraude": true,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "amido-nao-declarado-requeijao",
    "nome": "Amido não declarado em requeijão",
    "categoria": "quimico",
    "ondeAparece": "Requeijão com amido sem denominação 'mistura de requeijão e amido'.",
    "setores": [
      "fabricação",
      "embalagem",
      "rotulagem",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Formulação conforme denominação; com amido, denominação/ingredientes correspondentes; teste dirigido; não mascarar falta de sólidos lácteos.",
    "referenciasCientificas": [
      {
        "autores": "MAPA operação oficial",
        "ano": 2023,
        "titulo": "Operação em nove estados para detecção de amido em requeijão",
        "fonte": "gov.br/MAPA",
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/noticias/2023/mapa-realiza-operacao-em-nove-estados-para-deteccao-de-amido-em-requeijao",
        "achadoResumo": "180 amostras/9 estados incl. RS; 179 analisadas LFDA, 9 com amido (5% não conformidade); MAPA: fraude econômica."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "MAPA — amido em requeijão 2023",
        "orgao": "MAPA",
        "ano": 2023,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/noticias/2023/mapa-realiza-operacao-em-nove-estados-para-deteccao-de-amido-em-requeijao",
        "uso": "Denominação 'Mistura de Requeijão e Amido' conforme RTIQ citado; número/artigo a conferir integral."
      }
    ],
    "areas": [
      "leite",
      "mercado"
    ],
    "produtosPadraoIds": [
      "requeijao"
    ],
    "pacTemas": [
      "Controle de Fraudes",
      "Rotulagem",
      "Qualificação de fornecedores"
    ],
    "observacao": "Natureza fraude econômica declarada pelo MAPA, não perigo direto do amido alimentar. Qualitativo basta p/ denominação; RTIQ número/artigo a conferir.",
    "qualidadeFraude": true,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "mel-abelhas-sem-ferrao-identidade",
    "nome": "Mel de abelhas sem ferrão sem RTIQ federal/RS",
    "categoria": "quimico",
    "ondeAparece": "Mel de meliponíneos vendido como Apis ou julgado por parâmetro de Apis; umidade alta, fermentação.",
    "setores": [
      "meliponário",
      "extração",
      "envase",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Identificar espécie/origem/processo, cadastro/autorização estadual, higiene dos potes, umidade/fermentação e validade; não rotular como Apis nem prometer RTIQ inexistente no RS.",
    "referenciasCientificas": [
      {
        "autores": "Vieira, T. R. et al.",
        "ano": 2023,
        "titulo": "Caracterização do mel de ASF do Vale do Taquari/RS para RTIQ",
        "fonte": "Res Soc Dev 12(3):e29312340846",
        "url": "https://rsdjournal.org/index.php/rsd/article/download/40846/33293/436326",
        "achadoResumo": "24 amostras: RS sem RTIQ de ASF, comercialização informal; umidade maior diferencial; diastase/HMF enquadramento parcial vs BA/AM/PR/SP."
      },
      {
        "autores": "Revisão méis nativos BR",
        "ano": 2024,
        "titulo": "Parâmetros de qualidade de méis de abelhas nativas brasileiras",
        "fonte": "Braz J Nat Sci 6(1)",
        "url": "http://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1164769/1/ParametrosQualidadeMeisAbelhasNativasBJNS6.2024.pdf",
        "achadoResumo": "Sem padrão nacional MAPA de mel de abelhas nativas; normas estaduais e proposta na literatura."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Decreto RS 57.372/2023 regulamenta Lei RS 14.763/2015",
        "orgao": "SEMA/SEAPI-RS",
        "ano": 2023,
        "url": "https://www.agricultura.rs.gov.br/publicado-decreto-estadual-que-regulamenta-a-meliponicultura",
        "uso": "Cadastro SOL + autorização sanitária Seapi p/ comercializar; IN SEMA 03/2014 a revisar em 12 meses — conferir revisão."
      },
      {
        "titulo": "IN SEMA-RS 03/2014 meliponíneos nativos",
        "orgao": "SEMA-RS",
        "ano": 2014,
        "url": "https://www.sema.rs.gov.br/upload/arquivos/202007/20141109-14313762262014-inst-normat-sema-n-03-criacao-abelhas-sem-ferrao-rs.pdf",
        "uso": "Art.1º §4º: produtos seguem normas específicas; IN é criação/conservação, não RTIQ do mel."
      },
      {
        "titulo": "Resolução SAA-SP 52/2017 RTIQ mel ASF (SP)",
        "orgao": "SAA-SP",
        "ano": 2017,
        "url": "https://www.defesa.agricultura.sp.gov.br/legislacoes/resolucao-saa-52-de-03-10-2017,1114.html",
        "uso": "RTIQ estadual existente (SP; BA/AM/PR citados) — vale no estado, não transplanta ao RS."
      }
    ],
    "areas": [
      "mel_apicolas",
      "mercado"
    ],
    "produtosPadraoIds": [
      "mel-de-abelhas-sem-ferrao"
    ],
    "pacTemas": [
      "Controle de Fraudes",
      "Rotulagem",
      "Armazenamento e validade"
    ],
    "observacao": "PARCIAL (§65), qualidade/identidade com interface sanitária (fermentação/higiene): sem RTIQ federal verificado e RS sem RTIQ até 2023; Decreto RS regula criação/cadastro, não parâmetros do mel. NÃO transplantar IN 11/2000 (Apis). Laudo caracteriza (umidade/acidez/açúcares/HMF/diastase/cinzas/insolúveis) sem aprovado/reprovado por norma inexistente. Conferir RTIQ gaúcho/revisão IN SEMA pós-2023.",
    "qualidadeFraude": true,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "indicadores-higiene-e-coli-aerobios",
    "nome": "Indicadores de higiene em carnes cruas (E. coli; aeróbios mesófilos excluídos pós-IN 313/2024)",
    "categoria": "biologico",
    "ondeAparece": "Carnes cruas/moídas de aves, bovina, suína e outras no varejo e na indústria; indicador de higiene de processo, não patógeno específico.",
    "setores": [
      "abatedouro",
      "desossa",
      "industrializacao",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "E. coli — carne de aves crua/moída (n=5, c=3, m=5x10², M=5x10³)",
        "limite": "5000",
        "unidade": "UFC/g (M)",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022 c/ IN 313/2024",
        "artigo": "Anexo I categorias 5a/5b",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "Redação da IN 313/2024"
      },
      {
        "parametro": "E. coli — carne bovina/outras crua (5/2/10/10²) e suína crua (5/3/10²/10³); cozidos/maturados/salgados/gorduras 5/2/<10/10²",
        "limite": "100",
        "unidade": "UFC/g (M, exceto suína crua M=10³)",
        "normaSlug": "in-anvisa-161-2022",
        "norma": "IN ANVISA nº 161/2022 c/ IN 313/2024",
        "artigo": "Anexo I categoria 6",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "verificadoEm": "2026-12-11",
        "genealogia": "Redação da IN 313/2024"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Higiene de abate/desossa, separação cru/cozido, cadeia do frio, autocontrole microbiológico por categoria exata da IN 161/2022; não cobrar aeróbios mesófilos onde a IN 313/2024 excluiu o critério.",
    "referenciasCientificas": [
      {
        "autores": "Bergamini, A.M.M.; Simões, M.; Irino, K.; Gomes, T.A.T.; Guth, B.E.C.",
        "ano": 2007,
        "titulo": "Prevalence and characteristics of Shiga toxin-producing Escherichia coli (STEC) strains in ground beef in São Paulo, Brazil",
        "fonte": "Brazilian Journal of Microbiology (SciELO)",
        "url": "http://www.scielo.br/scielo.php?script=sci_arttext&pid=S1517-83822007000300032&tlng=en",
        "achadoResumo": "250 amostras de carne moída crua (Ribeirão Preto e Campinas, 2002): STEC em 4/114 amostras de Ribeirão Preto (3,5%), com genes stx1/stx2 e ehxA; autores destacam carne moída como veículo importante e necessidade de vigilância."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 161/2022 consolidada com a IN 313/2024 (categorias 5 e 6)",
        "orgao": "ANVISA/MS",
        "ano": 2024,
        "url": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=9431&cod_modulo=310&link=S&numeroAto=00000161&orgao=ANVISA%2FMS&seqAto=000&tipo=INM&valorAno=2022",
        "uso": "Critérios de E. coli por subcategoria e exclusão de aeróbios mesófilos em carnes cruas/moídas/embutidos crus (mantido só em empanados 5c)."
      }
    ],
    "areas": [
      "carnes",
      "mercado"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Testes Microbiológicos e Físico-Químicos",
      "PPHO"
    ],
    "observacao": "Não cobrar aeróbios mesófilos em carnes cruas/moídas/embutidos crus de aves, bovina e suína: critério excluído pela IN 313/2024. Laudo antigo com esse limite está desatualizado.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "fosfatos-carnes-pescado",
    "nome": "Fosfatos adicionados em produtos cárneos (e pescado, a conferir)",
    "categoria": "quimico",
    "ondeAparece": "Produtos cárneos processados (retenção de água) e, potencialmente, filé de peixe com aditivos; excesso mascara água adicionada e altera identidade.",
    "setores": [
      "industrializacao",
      "beneficiamento",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Fosfatos adicionados como P2O5 — produtos cárneos 08.2 (sem considerar o fósforo natural)",
        "limite": "5000",
        "unidade": "mg/kg como P2O5 adicionado",
        "normaSlug": "in-anvisa-211-2023",
        "norma": "IN ANVISA nº 211/2023",
        "artigo": "Anexo III categoria 08.2",
        "fonteUrl": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "verificadoEm": "2026-12-11",
        "genealogia": "Consolidação RDC 778/2023+IN 211/2023"
      }
    ],
    "parametrosLaudo": [],
    "controles": "Formulação validada e dosagem conferida; laudo de fósforo total não basta (descontar o fósforo natural); para pescado reembalado, exigir especificação do fornecedor declarando se o filé é com aditivos e quais.",
    "referenciasCientificas": [],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 211/2023, Anexo III (aditivos por categoria)",
        "orgao": "ANVISA/MS",
        "ano": 2023,
        "url": "https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=INM&numeroAto=00000211&seqAto=000&valorAno=2023&orgao=DC/ANVISA/MS&cod_modulo=310&cod_menu=8542",
        "uso": "Fosfatos adicionados em cárneos 08.2 como P2O5."
      }
    ],
    "areas": [
      "carnes",
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "file-de-peixe-congelado-com-aditivos"
    ],
    "pacTemas": [
      "Formulação e aditivos",
      "Controle de Fraudes"
    ],
    "observacao": "Pescado: valor de fosfatos pós-IN 380/2025 citado na pesquisa §65 não foi transcrito do anexo — a conferir na IN 211/2023 vigente e na Portaria SDA/MAPA 1.712/2026 integral antes de laudar filé com aditivos.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "metais-leite-mel",
    "nome": "Metais contaminantes em leite e mel (Pb, Cd, As — IN 160/2022)",
    "categoria": "quimico",
    "ondeAparece": "Leite fluido e produtos lácteos sem adição/diluição/concentração; mel. Contaminação ambiental, água, ração e equipamentos.",
    "setores": [
      "recepcao",
      "industrializacao",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Chumbo — leite fluido pronto para o consumo e produtos lácteos sem adição, sem diluir nem concentrar",
        "limite": "0,02",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Chumbo — mel",
        "limite": "0,30",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.3",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — leite fluido e produtos lácteos sem adição, sem diluir nem concentrar",
        "limite": "0,05",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Cádmio — mel",
        "limite": "0,10",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.2",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Arsênio total — leite fluido pronto para o consumo e produtos lácteos sem adição, sem diluir nem concentrar",
        "limite": "0,05",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Arsênio total — mel",
        "limite": "0,30",
        "unidade": "mg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo I",
        "artigo": "Anexo I, item 1.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Qualificação de fornecedor e laudo por lote quando houver risco; controle de água e de equipamentos; não transplantar LMT de outra matriz.",
    "referenciasCientificas": [
      {
        "autores": "EFSA Panel on Contaminants in the Food Chain (CONTAM)",
        "ano": 2012,
        "titulo": "Scientific Opinion on the risk for public health related to the presence of mercury and methylmercury in food",
        "fonte": "EFSA Journal",
        "url": "https://doi.org/10.2903/j.efsa.2012.2985",
        "achadoResumo": "EFSA fixou ingestão semanal tolerável de metilmercúrio de 1,3 µg/kg de peso corporal; grandes consumidores de peixe, incluindo gestantes, podem excedê-la em até cerca de seis vezes."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 160/2022 — LMT de contaminantes (DOU nº 126, 06/07/2022, Seção 1, p. 227 ss.; texto integral conferido na reprodução oficial DGAV/PT do DOU)",
        "orgao": "ANVISA/MS (DOU/Imprensa Nacional)",
        "ano": 2022,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "uso": "Anexo I (metais, itens 1.1 As, 1.2 Cd, 1.3 Pb, 1.6 Hg), Anexo II (micotoxinas), Anexo III (3.1 benzo(a)pireno, 3.2 dioxinas/PCB). Reprodução integral aberta: https://www.dgav.pt/wp-content/uploads/2022/11/IN-No-160-DE-1°-DE-JULHO-DE-2022-Lista-contaminantes-e-toxinas.pdf"
      },
      {
        "titulo": "Regulação de alimentos: consolidação de atos normativos (RDC 722/2022 e IN 160/2022)",
        "orgao": "ANVISA (gov.br)",
        "ano": 2022,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2022/regulacao-de-alimentos-consolidacao-de-atos-normativos",
        "uso": "Genealogia oficial: RDC 722/2022 revisou a RDC 487/2021; IN 160/2022 revisou/consolidou IN 88/2021, 115/2021 e 152/2022, sem alteração de mérito."
      }
    ],
    "areas": [
      "leite",
      "mel_apicolas",
      "mercado"
    ],
    "produtosPadraoIds": [
      "leite-pasteurizado",
      "leite-em-po",
      "mel"
    ],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "IN 88/2021, IN 115/2021 e IN 152/2022 estão REVOGADAS pela IN 160/2022 (art. 6º) — não parametrizar laudo por elas nem pela RDC 42/2013. No item 1.2 (Cd) NÃO há linha específica para ovos/produtos de ovos nem para miúdos exceto fígado/rins: sem LMT específico nessas matrizes na IN 160/2022 (não transplantar o valor de carnes). Categoria de carnes abrange derivados crus, embutidos e empanados crus; produto cozido/transformado segue RDC 722/2022 art. 7º (derivação a partir do ingrediente listado).",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "dioxinas-pcb-produtos-origem-animal",
    "nome": "Dioxinas, furanos e PCB em produtos de origem animal (IN 160/2022, Anexo III)",
    "categoria": "quimico",
    "ondeAparece": "Gordura de carnes bovina/suína/aves, leite, ovos e músculo de pescado; contaminantes persistentes via ração/ambiente.",
    "setores": [
      "recepcao",
      "industrializacao",
      "varejo"
    ],
    "limitesLegais": [
      {
        "parametro": "Dioxinas/furanos/PCB — soma PCDD+PCDF+PCB, carne de bovinos (sobre o teor de gordura; fatores de equivalência tóxica OMS)",
        "limite": "4,0",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (art. 4º, parágrafo único)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos — soma PCDD+PCDF, carne de bovinos (sobre o teor de gordura)",
        "limite": "2,5",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (nota da linha)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos/PCB — soma PCDD+PCDF+PCB, carne de suínos (sobre o teor de gordura; fatores de equivalência tóxica OMS)",
        "limite": "1,25",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (art. 4º, parágrafo único)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos — soma PCDD+PCDF, carne de suínos (sobre o teor de gordura)",
        "limite": "1,0",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (nota da linha)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos/PCB — soma PCDD+PCDF+PCB, carne de aves (sobre o teor de gordura; fatores de equivalência tóxica OMS)",
        "limite": "3,0",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (art. 4º, parágrafo único)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos — soma PCDD+PCDF, carne de aves (sobre o teor de gordura)",
        "limite": "1,75",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (nota da linha)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos/PCB — soma PCDD+PCDF+PCB, leite (sobre o teor de gordura; fatores de equivalência tóxica OMS)",
        "limite": "5,5",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (art. 4º, parágrafo único)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos — soma PCDD+PCDF, leite (sobre o teor de gordura)",
        "limite": "2,5",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (nota da linha)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos/PCB — soma PCDD+PCDF+PCB, pescado (sobre o músculo; fatores de equivalência tóxica OMS)",
        "limite": "6,5",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (art. 4º, parágrafo único)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos — soma PCDD+PCDF, pescado (sobre o músculo)",
        "limite": "3,5",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (nota da linha)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos/PCB — soma PCDD+PCDF+PCB, ovos (sobre o teor de gordura; fatores de equivalência tóxica OMS)",
        "limite": "5,0",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (art. 4º, parágrafo único)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Dioxinas/furanos — soma PCDD+PCDF, ovos (sobre o teor de gordura)",
        "limite": "2,5",
        "unidade": "pg/g",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.2 (nota da linha)",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      },
      {
        "parametro": "Benzo(a)pireno — óleo de bagaço de oliva e/ou caroço de oliva (única categoria do item 3.1)",
        "limite": "2,0",
        "unidade": "mcg/kg",
        "normaSlug": "in-anvisa-160-2022",
        "norma": "IN ANVISA nº 160/2022, Anexo III",
        "artigo": "Item 3.1",
        "fonteUrl": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "verificadoEm": "2026-12-11",
        "genealogia": "RDC 42/2013 (MERCOSUL, contaminantes inorgânicos) e RDC 7/2011 (micotoxinas) -> RDC 487/2021 + IN 88/2021 (vigência 03/05/2021), alterada por IN 115/2021 e IN 152/2022 -> RDC 722/2022 (art. 12 revoga a RDC 487/2021; art. 6º remete os LMT à IN 160/2022) + IN 160/2022 (art. 6º revoga IN 88/2021, IN 115/2021 e IN 152/2022; vigência 01/09/2022; republicada/retificada no DOU de 19/10/2022). Consolidação sem alteração de mérito segundo a ANVISA (notícia 07/07/2022). Pós-2022: CP 1.289/2024 e CP 1.311/2025 (Pb em alimentos infantis, fumonisinas, melamina) sem publicação confirmada nesta coleta; IN 463/2026 alterou aflatoxinas (Anexo II). Valores antigos da RDC 42/2013 NÃO são a fonte vigente."
      }
    ],
    "parametrosLaudo": [],
    "controles": "Controle de ração e origem; monitoramento dirigido (PNCRC em SIF); dois tetos simultâneos por matriz (soma com PCB e soma só PCDD+PCDF), base gordura exceto pescado (músculo).",
    "referenciasCientificas": [],
    "fontesOficiais": [
      {
        "titulo": "IN ANVISA nº 160/2022 — LMT de contaminantes (DOU nº 126, 06/07/2022, Seção 1, p. 227 ss.; texto integral conferido na reprodução oficial DGAV/PT do DOU)",
        "orgao": "ANVISA/MS (DOU/Imprensa Nacional)",
        "ano": 2022,
        "url": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=227&data=06/07/2022&captchafield=firstAccess",
        "uso": "Anexo I (metais, itens 1.1 As, 1.2 Cd, 1.3 Pb, 1.6 Hg), Anexo II (micotoxinas), Anexo III (3.1 benzo(a)pireno, 3.2 dioxinas/PCB). Reprodução integral aberta: https://www.dgav.pt/wp-content/uploads/2022/11/IN-No-160-DE-1°-DE-JULHO-DE-2022-Lista-contaminantes-e-toxinas.pdf"
      }
    ],
    "areas": [
      "carnes",
      "leite",
      "pescado",
      "ovos",
      "mercado"
    ],
    "produtosPadraoIds": [
      "leite-pasteurizado",
      "peixe-congelado",
      "ovo-em-natureza-categoria-a"
    ],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Testes Microbiológicos e Físico-Químicos"
    ],
    "observacao": "Carne defumada/gordura defumada não têm categoria própria de benzo(a)pireno na IN 160/2022 item 3.1 (só óleo de bagaço de oliva). Não aplicar limite europeu de defumados como LMT brasileiro; controle por processo (fumaça, temperatura, gordura) e critério interno/exportação quando aplicável. Dioxinas/PCB: dois tetos simultâneos por matriz (soma com PCB e soma só PCDD+PCDF), base gordura exceto pescado (músculo).",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "quebra-cadeia-frio-descongelamento-recongelamento-pescado",
    "nome": "Quebra da cadeia do frio / descongelamento e recongelamento na reembalagem de pescado congelado",
    "categoria": "biologico",
    "ondeAparece": "Recebimento, armazenamento, fracionamento/reembalagem e expedição de filé de tilápia congelado comprado de fornecedor SISBI e reembalado com rótulo próprio (processo atual da Pescados Balbinotti). Sinais: gelo solto, blocos fundidos, desidratação/queimadura de frio.",
    "setores": [
      "recepcao",
      "armazenamento",
      "beneficiamento",
      "expedicao",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Temperatura do produto e do veículo no recebimento com registro; reembalar sem descongelar; se houver descongelamento para fracionar, tratar como etapa controlada (tempo/temperatura, higiene, recongelamento só se a norma vigente permitir); segregar lote com sinal de descongelamento prévio; calibração de termômetros e alarmes de câmara.",
    "referenciasCientificas": [
      {
        "autores": "Codex Alimentarius Commission",
        "ano": 1995,
        "titulo": "Standard for Quick Frozen Fish Fillets (CXS 190-1995)",
        "fonte": "FAO/WHO Codex Alimentarius",
        "url": "https://www.fao.org/input/download/standards/115/CXS_190e.pdf",
        "achadoResumo": "Congelamento rápido só se completa a -18 °C ou menos no centro térmico após estabilização (§2.2); conteúdo líquido declarado exclui o glaciamento (§6.2). Referencial internacional, não é limite brasileiro."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "MAPA e MPA assinam portaria que atualiza regras para produtos de peixe congelado (Portaria SDA/MAPA nº 1.712/2026)",
        "orgao": "MAPA/gov.br",
        "ano": 2026,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/noticias/2026/mapa-e-mpa-assinam-portaria-que-atualiza-regras-para-produtos-de-peixe-congelado",
        "uso": "Notícia oficial de 24/11/2026: novo RTIQ, controle de água adicionada, parasitas/Codex e rotulagem. Valores e artigos a conferir no texto integral do DOU."
      },
      {
        "titulo": "Portaria SDA/MAPA nº 1.712, de 23/11/2026 (DOU)",
        "orgao": "MAPA",
        "ano": 2026,
        "url": "https://www.in.gov.br/web/dou/-/portaria-sda/mapa-n-1.712-de-23-de-novembro-de-2026-745823636",
        "uso": "Texto integral ainda não lido nesta onda (acesso falhou em 11/12/2026): nenhum limite dela gravado; conferir escopo, glaciamento, temperaturas e prazos artigo a artigo."
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "peixe-congelado",
      "file-de-peixe-congelado-com-aditivos"
    ],
    "pacTemas": [
      "Controle de Temperaturas",
      "Armazenamento e validade"
    ],
    "observacao": "Sem limite numérico gravado: temperaturas de conservação/descongelamento/recongelamento da Portaria 1.712/2026 ficam a conferir no DOU integral. Não usar limites da IN MAPA 21/2017 (revogação a conferir). Anotação de aula da RT (graduação IFFar): o pescado deteriora por três vias — autólise, ação bacteriana e oxidação lipídica — porque tem muita umidade, pH próximo do neutro e tecido pouco firme; por isso a cadeia do frio não admite interrupção entre recebimento, manipulação e expedição.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "rotulagem-reembalagem-identidade-pescado",
    "nome": "Rotulagem e identidade na reembalagem de pescado de terceiro (denominação, lote, validade, selo)",
    "categoria": "alergenico",
    "ondeAparece": "Rótulo próprio sobre filé de tilápia congelado de fornecedor SISBI: denominação (com/sem aditivos), pele sim/não, aditivos, corante na ração, lote/validade de origem, identificação do reembalador e selo de inspeção aplicável.",
    "setores": [
      "beneficiamento",
      "expedicao",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Especificação do fornecedor com denominação exata, aditivos e corante na ração; preservar lote/validade originais ou novo lote rastreável ao de origem; conferência de rótulo por lote reembalado (checklist com foto); declaração de alergênico peixe; não presumir o selo aplicável ao reembalado — confirmar com o serviço de inspeção competente.",
    "referenciasCientificas": [],
    "fontesOficiais": [
      {
        "titulo": "MAPA e MPA assinam portaria que atualiza regras para produtos de peixe congelado (Portaria SDA/MAPA nº 1.712/2026)",
        "orgao": "MAPA/gov.br",
        "ano": 2026,
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/noticias/2026/mapa-e-mpa-assinam-portaria-que-atualiza-regras-para-produtos-de-peixe-congelado",
        "uso": "Rotulagem mais clara: pele, aditivos, mistura de espécies e corante na ração (notícia oficial 24/11/2026); artigos e prazo de adequação a conferir no DOU."
      },
      {
        "titulo": "Decreto nº 9.013/2017 (RIISPOA), texto consolidado no Planalto",
        "orgao": "Presidência da República / MAPA",
        "ano": 2017,
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "uso": "Base de inspeção, autocontrole e rotulagem de POA; artigos específicos da reembalagem a citar só após leitura dirigida."
      }
    ],
    "areas": [
      "pescado",
      "mercado"
    ],
    "produtosPadraoIds": [
      "peixe-congelado",
      "file-de-peixe-congelado-com-aditivos"
    ],
    "pacTemas": [
      "Rotulagem",
      "Gestão de alergênicos"
    ],
    "observacao": "Erro típico aqui não é fraude intencional (validade/lote/denominação) — por isso ficha própria, fora da visão de qualidade/fraude. Prazo de adequação de rotulagem da Portaria 1.712/2026 a conferir no DOU.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "rastreabilidade-recall-reembalagem-fornecedor-sisbi",
    "nome": "Rastreabilidade e recall na reembalagem (lote do fornecedor SISBI -> lote reembalado -> cliente)",
    "categoria": "quimico",
    "ondeAparece": "Reembalador é o elo visível para consumidor e fiscalização: sem vínculo lote-fornecedor -> lote-reembalado -> cliente, recall do fornecedor não se executa e o rótulo próprio vira responsabilidade sem prova de origem.",
    "setores": [
      "recepcao",
      "beneficiamento",
      "expedicao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Registro de entrada por lote do fornecedor (nota, selo SISBI, validade, temperatura); mapa lote de origem -> lote reembalado -> clientes; exercício de recolhimento simulado com balanço de massa; procedimento de recall com responsáveis e prazos; qualificação documental do fornecedor (especificação, laudos, declaração de aditivos).",
    "referenciasCientificas": [],
    "fontesOficiais": [
      {
        "titulo": "Decreto nº 9.013/2017 (RIISPOA), texto consolidado no Planalto",
        "orgao": "Presidência da República / MAPA",
        "ano": 2017,
        "url": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm",
        "uso": "Define rastreabilidade e exige autocontrole; artigos específicos de rastreabilidade/recolhimento a citar só após leitura dirigida."
      }
    ],
    "areas": [
      "pescado",
      "transversal",
      "mercado"
    ],
    "produtosPadraoIds": [
      "peixe-congelado",
      "file-de-peixe-congelado-com-aditivos"
    ],
    "pacTemas": [
      "Rastreabilidade e Recall",
      "Qualificação de fornecedores"
    ],
    "observacao": "Ficha de processo (não é perigo sanitário direto nem marcador de fraude): é o controle que sustenta as demais no modelo só-reembalagem. Categoria quimico é a menos inadequada do enum atual — revisar se um dia houver categoria de processo.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "shigella-manipulador-alimentos",
    "nome": "Shigella spp. via manipulador, água e alimentos crus",
    "categoria": "biologico",
    "ondeAparece": "Alimentos prontos manipulados após cocção (saladas, sanduíches, frutas cortadas), hortaliças irrigadas/lavadas com água contaminada e superfícies tocadas por manipulador com diarreia; dose infectante baixa e transmissão fecal-oral são o ponto central — o reservatório relevante é humano.",
    "setores": [
      "preparo",
      "montagem",
      "hortifruti",
      "varejo",
      "distribuicao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Afastamento de manipulador com diarreia conforme procedimento escrito e retorno só com critério de saúde ocupacional/vigilância; lavagem de mãos com água e sabão após banheiro e antes de manipular (álcool não substitui); não manipular pronto para consumo com mão nua; água potável e gelo de origem controlada para lavar crus; higienização de hortaliças com produto e tempo validados; em surto, preservar amostras/registros e acionar vigilância — investigação é do órgão, não do estabelecimento.",
    "referenciasCientificas": [
      {
        "autores": "Ministério da Saúde",
        "ano": 2025,
        "titulo": "Nota Técnica nº 19/2025-CGZV/DEDT/SVSA/MS — surtos de doenças de transmissão hídrica e alimentar",
        "fonte": "Ministério da Saúde/SVSA",
        "url": "https://sei.saude.gov.br/sei/controlador_externo.php?acao=documento_conferir&codigo_verificador=0046656587&codigo_crc=E3543233&hash_download=e679c2d9842f0c08e22cea4a0b0f350f74fea831150bea2407859b73a13e4f83f365141dcfb620b305e4af785f57b27175751b30d8d0c29603fa2347289a89ec&visualizacao=1&id_orgao_acesso_externo=0",
        "achadoResumo": "DTHA resultam de água/alimentos contaminados por bactérias, vírus, protozoários e outros agentes; orienta detecção, prevenção e controle de surtos, inclusive em eventos climáticos extremos."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Nota Técnica nº 19/2025-CGZV/DEDT/SVSA/MS",
        "orgao": "Ministério da Saúde",
        "ano": 2025,
        "url": "https://sei.saude.gov.br/sei/controlador_externo.php?acao=documento_conferir&codigo_verificador=0046656587&codigo_crc=E3543233&hash_download=e679c2d9842f0c08e22cea4a0b0f350f74fea831150bea2407859b73a13e4f83f365141dcfb620b305e4af785f57b27175751b30d8d0c29603fa2347289a89ec&visualizacao=1&id_orgao_acesso_externo=0",
        "uso": "Base oficial de conduta em surto de DTHA; não fixa padrão microbiológico de Shigella em alimento."
      }
    ],
    "areas": [
      "refeicoes_prontas",
      "hortifruti",
      "mercado",
      "transversal"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Higiene, Treinamento e Saúde de Operários",
      "PPHO",
      "Água de Abastecimento"
    ],
    "observacao": "QUARENTENA (§90, verificado 2026-12-11): nenhum padrão numérico de Shigella spp. por categoria foi confirmado na IN ANVISA 161/2022 nesta coleta — não cobrar ausência em 25 g como limite legal brasileiro sem conferir o Anexo I vigente categoria a categoria. Controle é preventivo (manipulador, mãos, água); pesquisa em alimento é investigação de surto. Afastamento/retorno: prazo exato a conferir na norma sanitária da jurisdição (serviço de alimentação × indústria), não fixado nesta ficha.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "hepatite-a-manipulador-alimentos",
    "nome": "Vírus da hepatite A via manipulador, água e moluscos/crus",
    "categoria": "biologico",
    "ondeAparece": "Alimentos prontos manipulados por pessoa infectada (inclusive antes dos sintomas), água contaminada, hortaliças/frutas cruas e moluscos bivalves de área contaminada por esgoto; incubação longa dificulta ligar caso ao lote.",
    "setores": [
      "preparo",
      "montagem",
      "hortifruti",
      "peixaria",
      "varejo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Saúde do manipulador com afastamento e comunicação à vigilância diante de icterícia/hepatite confirmada; lavagem de mãos com água e sabão; não manipular pronto para consumo com mão nua; água potável, gelo controlado e origem rastreável de moluscos/hortaliças cruas; cocção completa de moluscos quando o destino é cozido; vacinação é decisão de saúde pública/ocupacional — registrar orientação, não exigir como requisito sanitário do alimento sem base na jurisdição.",
    "referenciasCientificas": [
      {
        "autores": "MAPA/SDA-DIPOV",
        "ano": 2025,
        "titulo": "Identificação de perigos em alimentos de origem vegetal",
        "fonte": "MAPA, 1ª ed.",
        "url": "https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-vegetal/dipov-1/conteudo-da-inspecao-vegetal/publicacoes-pov/identificacao-de-perigos-biologicos-quimicos-e-fisicos-em-alimentos-de-origem-vegetal",
        "achadoResumo": "Norovírus e hepatite A são os principais vírus em vegetais/surtos na revisão; dados nacionais específicos escassos."
      },
      {
        "autores": "Secretaria Municipal de Saúde de Campo Grande/MS",
        "ano": 2024,
        "titulo": "Nota Técnica Conjunta nº 01/2024 — manejo de casos de hepatite A",
        "fonte": "Prefeitura de Campo Grande/MS",
        "url": "https://cdn.campogrande.ms.gov.br/portal/prod/uploads/sites/30/2024/11/NOTA-TECNICA-CONJUNTA-HEPATITE-A-1.pdf",
        "achadoResumo": "Transmissão fecal-oral por água/alimentos contaminados e mãos usadas no preparo; notificação no SINAN e comunicação imediata em surto."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Nota Técnica Conjunta nº 01/2024 — hepatite A",
        "orgao": "Secretaria Municipal de Saúde de Campo Grande/MS",
        "ano": 2024,
        "url": "https://cdn.campogrande.ms.gov.br/portal/prod/uploads/sites/30/2024/11/NOTA-TECNICA-CONJUNTA-HEPATITE-A-1.pdf",
        "uso": "Conduta de vigilância/notificação; norma municipal de manejo clínico, não padrão de alimento."
      }
    ],
    "areas": [
      "refeicoes_prontas",
      "hortifruti",
      "pescado",
      "mercado",
      "transversal"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Higiene, Treinamento e Saúde de Operários",
      "PPHO",
      "Água de Abastecimento",
      "Qualificação de fornecedores"
    ],
    "observacao": "QUARENTENA (§90, verificado 2026-12-11): sem padrão legal brasileiro para vírus da hepatite A em alimento confirmado nesta coleta; RT-qPCR é investigação epidemiológica e não prova infecciosidade nem libera lote. Período exato de afastamento do manipulador e vacinação de contatos: conferir guia de vigilância vigente e orientação da vigilância local antes de cobrar — não fixados nesta ficha.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "giardia-cryptosporidium-agua-hortifruti",
    "nome": "Giardia e Cryptosporidium em água de processo e hortifruti cru",
    "categoria": "biologico",
    "ondeAparece": "Água de lavagem de hortaliças/frutas, água de processo e gelo de origem superficial ou poço sem tratamento validado; cistos/oocistos resistem ao cloro nas doses usuais, então cloro residual sozinho não fecha o controle.",
    "setores": [
      "reservatorio",
      "rede interna",
      "higienizacao",
      "preparo",
      "hortifruti"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Fonte de água protegida e tratamento com barreira física (filtração) quando a origem é superficial; reservatório tampado, limpo e com registro; não usar água de enxurrada/poço raso sem tratamento para lavar crus; higienização de hortaliças não substitui água segura; em falha de tratamento ou turbidez alta, suspender uso em crus e registrar ação corretiva; monitoramento por indicadores do padrão de potabilidade e investigação de protozoários só com laboratório/método adequados.",
    "referenciasCientificas": [
      {
        "autores": "Ministério da Saúde",
        "ano": 2021,
        "titulo": "Portaria GM/MS nº 888/2021 — padrão de potabilidade (Anexo XX da PRC nº 5/2017)",
        "fonte": "Ministério da Saúde",
        "url": "https://www.semaepiracicaba.sp.gov.br/arquivos/Portaria_Potabilidade_Agua.pdf",
        "achadoResumo": "Procedimentos de controle/vigilância da água para consumo humano; monitoramento de oocistos de Cryptosporidium spp. aparece ligado à captação superficial e à avaliação de remoção no tratamento."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Portaria GM/MS nº 888/2021",
        "orgao": "Ministério da Saúde",
        "ano": 2021,
        "url": "https://bvsms.saude.gov.br/bvs/saudelegis/gm/2021/prt0888_07_05_2021.html",
        "uso": "Padrão de potabilidade vigente (mesma fonte da ficha de água §65); parâmetros de rotina são indicadores, não contagem de cistos no ponto de consumo."
      }
    ],
    "areas": [
      "agua",
      "hortifruti",
      "refeicoes_prontas",
      "transversal"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Água de Abastecimento",
      "PPHO",
      "Qualificação de fornecedores"
    ],
    "observacao": "QUARENTENA (§90, verificado 2026-12-11): nenhum VMP numérico de Giardia/Cryptosporidium no ponto de consumo foi confirmado na Portaria 888/2021 nesta coleta — não inventar limite de cistos/L. A norma trabalha com indicadores (E. coli, turbidez, cloro) e avaliação de remoção na captação/tratamento; artigo e gatilhos exatos do monitoramento de oocistos/esporos a conferir no texto consolidado antes de cobrar de fornecedor de água. Higienizante de hortaliça não é alegação de eliminação de oocistos.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "leptospirose-ambiente-alimentos",
    "nome": "Leptospira spp. por roedores, água de enchente e armazenamento",
    "categoria": "biologico",
    "ondeAparece": "Depósitos e áreas de armazenamento com roedores, alimentos/embalagens atingidos por água de enchente ou lama, reservatórios abertos e pisos alagados; a via é urina de roedor em água/solo/alimento e contato com pele/mucosa — risco é do ambiente e do trabalhador, não só do produto.",
    "setores": [
      "armazenamento",
      "recebimento",
      "residuos",
      "varejo",
      "expedicao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Controle integrado de pragas com vedação de acessos, remoção de abrigo/alimento e monitoramento registrado; alimentos e embalagens fora do piso, em recipientes fechados e íntegros; reservatório de água tampado e protegido; após enchente/alagamento: descartar alimento e embalagem porosa que contatou água contaminada, higienizar/desinfetar superfícies e registrar descarte — não reaproveitar por lavagem; EPI e orientação da equipe na limpeza pós-enchente; caso suspeito em trabalhador é notificação de saúde, não registro interno apenas.",
    "referenciasCientificas": [
      {
        "autores": "Ministério da Saúde",
        "ano": 2024,
        "titulo": "Guia de Vigilância em Saúde, 6ª ed. revisada, vol. 3 — Leptospirose",
        "fonte": "Ministério da Saúde (exemplar hospedado pela SMS Curitiba)",
        "url": "https://saude.curitiba.pr.gov.br/images/GuiaVigilancia6ed/Final_Leptospirose.pdf",
        "achadoResumo": "Roedores eliminam leptospira viva na urina contaminando água, solo e alimentos; infecção por contato com água/solo contaminados e, raramente, ingestão de água/alimentos contaminados; incubação de 1 a 30 dias."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Guia de Vigilância em Saúde 6ª ed. — Leptospirose",
        "orgao": "Ministério da Saúde",
        "ano": 2024,
        "url": "https://saude.curitiba.pr.gov.br/images/GuiaVigilancia6ed/Final_Leptospirose.pdf",
        "uso": "Reservatórios, transmissão e conduta de vigilância; não fixa padrão microbiológico em alimento."
      }
    ],
    "areas": [
      "transversal",
      "mercado",
      "graos_cereais"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Controle de Pragas",
      "Manutenção das Instalações e Equipamentos",
      "PPHO",
      "Água de Abastecimento"
    ],
    "observacao": "QUARENTENA (§90, verificado 2026-12-11): sem padrão legal de Leptospira em alimento — não pedir laudo de produto como rotina. Descarte pós-enchente e desinfecção seguem orientação da vigilância local; produto/concentração de desinfetante não fixados nesta ficha. Distinguir de matéria estranha de roedor (RDC 623/2022, ficha de pragas): aqui o perigo é a bactéria no ambiente/água, mesmo sem fragmento visível.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "resistencia-antimicrobianos-alimentos",
    "nome": "Resistência antimicrobiana (AMR) em bactérias de alimentos",
    "categoria": "biologico",
    "ondeAparece": "Bactérias resistentes (ex.: Salmonella spp. e E. coli de monitoramento) em carnes e outros alimentos de origem animal no varejo e na indústria; o risco é disseminação de resistência pela cadeia, não resíduo químico do medicamento — são fichas diferentes.",
    "setores": [
      "producao primaria",
      "recebimento",
      "industrializacao",
      "varejo",
      "preparo"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Uso prudente de antimicrobianos na produção primária sob responsabilidade veterinária, com registro por lote e carência respeitada (dose é prescrição, nunca do sistema); biosseguridade e higiene para reduzir necessidade de tratamento; prevenção de contaminação cruzada cru × pronto no varejo/preparo; qualificação de fornecedores com histórico sanitário; resultado de antibiograma de monitoramento é dado de vigilância/tendência — não transformar em critério de liberação/rejeição de lote sem norma ou contrato que o defina.",
    "referenciasCientificas": [
      {
        "autores": "ANVISA",
        "ano": 2025,
        "titulo": "Programa Nacional de Monitoramento de Microrganismos Resistentes e Resíduos de Antimicrobianos em Alimentos — Manual do Projeto Piloto (ciclo 2025-2026)",
        "fonte": "ANVISA/PRONAMAS",
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/fiscalizacao-e-monitoramento/programas-nacionais-de-monitoramento-de-alimentos/monitoramento-de-microrganismos-resistentes-e-residuos-de-antimicrobianos-em-alimentos/manuais-e-ficha-tecnica/manual/@@display-file/file",
        "achadoResumo": "AMR como ameaça de saúde pública sob Uma Só Saúde; piloto 2025-2026 coleta peito de frango com pele e osso no varejo para avaliar riscos, padrões e tendências."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "Manual do Projeto Piloto do Programa AMR (ciclo 2025-2026)",
        "orgao": "ANVISA",
        "ano": 2025,
        "url": "https://www.gov.br/anvisa/pt-br/assuntos/fiscalizacao-e-monitoramento/programas-nacionais-de-monitoramento-de-alimentos/monitoramento-de-microrganismos-resistentes-e-residuos-de-antimicrobianos-em-alimentos/manuais-e-ficha-tecnica/manual/@@display-file/file",
        "uso": "Monitoramento nacional em alimentos comercializados no varejo; programa de vigilância, não limite legal por lote."
      }
    ],
    "areas": [
      "carnes",
      "leite",
      "ovos",
      "pescado",
      "mercado",
      "transversal"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "Qualificação de fornecedores",
      "Controle de Matéria-Prima e Embalagens",
      "Rastreabilidade e Recall",
      "PPHO"
    ],
    "observacao": "QUARENTENA (§90, verificado 2026-12-11): nenhum limite legal brasileiro de resistência (percentual ou perfil) por alimento/lote foi confirmado — LMR de resíduo (IN 162/2022, fichas de resíduos) não mede resistência e não deve ser citado como se medisse. Pontos de corte de antibiograma são de método/laboratório (ex.: BrCAST citado no manual), a conferir antes de interpretar laudo. Programa AMR é piloto 2025-2026: conferir ciclo/matrizes vigentes antes de afirmar cobertura.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  },
  {
    "id": "listeria-ambiente-monitoramento",
    "nome": "Listeria spp./L. monocytogenes no ambiente de processo (monitoramento ambiental)",
    "categoria": "biologico",
    "ondeAparece": "Nichos úmidos e frios do ambiente pós-cocção: ralos, pisos, condensação, fatiadores, esteiras, câmaras e utensílios que contatam pronto para consumo; o ambiente é a fonte que recontamina o produto depois da etapa letal.",
    "setores": [
      "industrializacao",
      "fatiamento_embalagem",
      "camara fria",
      "varejo",
      "servico_alimentacao"
    ],
    "limitesLegais": [],
    "parametrosLaudo": [],
    "controles": "Programa de monitoramento ambiental por zonas (contato direto, proximidade, área de processo, áreas remotas) com pontos, frequência e responsáveis definidos pela RT; pesquisa de Listeria spp. como indicador de nicho e L. monocytogenes para decisão; positivo em zona de contato dispara higienização intensificada, investigação de nicho, reamostragem e avaliação do lote exposto — registrar tendência, não só resultado isolado; controle de condensação, ralos e fluxo cru × pronto; desmontagem e higienização validada de fatiadores/equipamentos; nunca usar jato de alta pressão em área de pronto para consumo durante produção.",
    "referenciasCientificas": [
      {
        "autores": "FSANZ",
        "ano": 2016,
        "titulo": "Imported food risk statement: uncooked ready-to-eat dried meat and Listeria monocytogenes",
        "fonte": "Food Standards Australia New Zealand",
        "url": "https://www.foodstandards.gov.au/sites/default/files/2023-11/Uncooked%20RTE%20dried%20meat%20and%20Listeria.pdf",
        "achadoResumo": "L. monocytogenes ocorre em áreas úmidas de ambientes de processamento; reduzir prevalência no ambiente e carga inicial no pronto para consumo reduz listeriose; cita o critério Codex CAC/GL 61-2007 para produto."
      }
    ],
    "fontesOficiais": [
      {
        "titulo": "IN nº 161/2022 — padrões microbiológicos (Anexo II: Listeria)",
        "orgao": "ANVISA/MS",
        "ano": 2022,
        "url": "https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880",
        "uso": "Limite no produto pronto para consumo e exceções de pesquisa regular do art. 4º; não fixa critério para ambiente."
      }
    ],
    "areas": [
      "transversal",
      "carnes",
      "leite",
      "pescado",
      "mercado",
      "refeicoes_prontas"
    ],
    "produtosPadraoIds": [],
    "pacTemas": [
      "PPHO",
      "Testes Microbiológicos e Físico-Químicos",
      "Controle de Temperaturas",
      "APPCC e processo"
    ],
    "observacao": "QUARENTENA (§90, verificado 2026-12-11): frequência de swab, número de pontos e critério de ação por zona são desenho do programa da RT/cliente ou exigência de esquema de certificação — não limite legal brasileiro confirmado nesta coleta; não apresentar plano de zonas estrangeiro como obrigação legal. Revisão 2026 da diretriz Codex CXG 61-2007 apareceu só em fontes não oficiais nesta coleta: conferir texto vigente no Codex antes de citar. Ficha complementa as de Listeria em produto (pescado/carnes/leite/prontos), sem duplicar limite de lactentes/fins especiais. Referência de consequência no produto (§93, relay Claude): Listeria monocytogenes em alimentos prontos para consumo em geral tem limite de máx. 100 UFC/g (10²) pela IN ANVISA nº 161/2022, art. 4º e Anexo II (verificado 2026-12-11, fonte oficial no campo fontes_oficiais) — limite de PRODUTO, não de ambiente/swab; por isso limites_legais desta ficha é vazio.",
    "qualidadeFraude": false,
    "criadoEm": "2026-12-11T00:00:00.000Z",
    "atualizadoEm": "2026-12-11T00:00:00.000Z"
  }
];
