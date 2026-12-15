import type { VisitaItem } from '../types/domain';
import { VISITA_ITENS_TEMPLATE, VISITA_SETORES_PADRAO } from '../utils/visitaRules';

/**
 * Onda §75 (frente A) — checklist de visita por segmento.
 *
 * Antes: 8 itens genéricos iguais para todo cliente
 * (VISITA_ITENS_TEMPLATE). Agora cada segmento tem uma base comum
 * enxuta + itens específicos observáveis em visita (o que
 * olhar/medir/conferir), reaproveitando o que fazia sentido do
 * checklist estratégico de diagnóstico §68
 * (scripts/modelos-rt/modelos-68.json) como item marcável.
 *
 * Regras de conteúdo:
 * - `fonte` só quando há exigência normativa clara e vigente
 *   (RDC ANVISA 216/2004 serviços; Portaria MAPA 368/1997 BPF de
 *   indústria POA; RIISPOA Decreto 9.013/2017; RDC ANVISA 655/2022
 *   recolhimento; IN ANVISA 161/2022 microbiológicos; Portaria
 *   SES-RS 799/2023 manipuladores 12h em serviços de alimentação;
 *   Portaria SES-RS 763/2021 alt. 656/2022 açougues/fiambrerias RS).
 *   Limites numéricos citados (70 °C cocção, >60 °C/6 h, 60→10 °C/2 h,
 *   <5 °C, 16/10/4 °C do açougue) são os já conferidos no sistema
 *   (§68/§72) — conferir a redação vigente antes de autuar/orientar.
 * - Item sem exigência normativa clara entra como boa prática, SEM
 *   fonte forçada. Nenhuma descrição traz limite numérico legal sem
 *   `fonte` no mesmo item (teste de regressão no .test.ts).
 * - Fórmula infantil fora de escopo; nenhum dado de cliente real.
 *
 * Decisão sobre `fonte` × VisitaItem: VisitaItem não tem campo
 * `fonte` e o PDF mostra `descricao`. Em vez de mudar o tipo/schema
 * (outras frentes editam em paralelo), `montarItensVisita` anexa a
 * fonte à descrição como sufixo discreto " [fonte]". Assim a fonte
 * aparece na tela, no PDF e na NC sincronizada do checklist (que
 * copia a descrição), sem migração. Custo: visitas antigas não
 * ganham a fonte retroativamente e o casamento legado de NC por
 * descrição idêntica não casa item novo com NC antiga digitada sem
 * o sufixo — o vínculo por `itemId` (§62) cobre o fluxo atual.
 */

export type SegmentoVisitaId =
  | 'geral'
  | 'pescado-reembalagem'
  | 'mercado-varejo'
  | 'carnes-embutidos'
  | 'leite'
  | 'ovos'
  | 'mel'
  | 'refeicoes-prontas'
  | 'granja-aves'
  | 'granja-suinos'
  | 'propriedade-leiteira';

export interface SegmentoVisita {
  id: SegmentoVisitaId;
  rotulo: string;
}

export const SEGMENTOS_VISITA: readonly SegmentoVisita[] = [
  { id: 'geral', rotulo: 'Geral' },
  { id: 'pescado-reembalagem', rotulo: 'Pescado / Reembalagem' },
  { id: 'mercado-varejo', rotulo: 'Mercado / Varejo' },
  { id: 'carnes-embutidos', rotulo: 'Carnes / Embutidos' },
  { id: 'leite', rotulo: 'Leite e derivados' },
  { id: 'ovos', rotulo: 'Ovos' },
  { id: 'mel', rotulo: 'Mel' },
  { id: 'refeicoes-prontas', rotulo: 'Refeições prontas / Serviços de alimentação' },
  { id: 'granja-aves', rotulo: 'Granja de aves (auditoria/biosseguridade)' },
  { id: 'granja-suinos', rotulo: 'Granja de suínos (auditoria/biosseguridade)' },
  { id: 'propriedade-leiteira', rotulo: 'Propriedade leiteira (ordenha/qualidade do leite cru)' },
] as const;

export interface ChecklistTemplateItem {
  setor: string;
  descricao: string;
  /** Norma vigente que sustenta o item; ausente = boa prática. */
  fonte?: string;
}

/**
 * Setores além de VISITA_SETORES_PADRAO usados pelos templates,
 * declarados aqui para a UI montar a lista de setores da visita
 * (Visita.setores) sem adivinhar texto livre.
 */
export const SETORES_VISITA_EXTENDIDOS = [
  'Área de Vendas e Exposição',
  'Documentação e Rastreabilidade',
] as const;

const FONTE_RDC_216 = 'RDC ANVISA 216/2004';
const FONTE_RIISPOA = 'RIISPOA (Decreto 9.013/2017)';
const FONTE_RECOLHIMENTO =
  'RDC ANVISA 655/2022 (rito Anvisa/Solicita; POA sob SIF: RIISPOA/DIPOA; SIM/SIE: rito local [confirmar])';
const FONTE_MICRO = 'IN ANVISA 161/2022';
const FONTE_SES_799 = 'Portaria SES-RS 799/2023';
const FONTE_SES_763 = 'Portaria SES-RS 763/2021 (alt. 656/2022)';

/**
 * Base comum enxuta de todos os segmentos específicos. O segmento
 * 'geral' NÃO usa esta base: ele reexporta os 8 itens atuais de
 * VISITA_ITENS_TEMPLATE sem duplicar texto.
 */
const BASE_COMUM: readonly ChecklistTemplateItem[] = [
  {
    setor: 'Recebimento',
    descricao:
      'Conferir nota fiscal, procedência, temperatura, integridade das embalagens e validade a cada entrega, com registro de recebimento preenchido',
  },
  {
    setor: 'Armazenamento e Câmaras Frias',
    descricao:
      'Estoque em PVPS (primeiro que vence, primeiro que sai), sobre estrados/prateleiras e afastado de piso e paredes; produto vencido ou avariado em quarentena identificada, fora do estoque vendável',
  },
  {
    setor: 'Armazenamento e Câmaras Frias',
    descricao:
      'Registros diários de temperatura de câmaras e equipamentos preenchidos sem lacunas e termômetros aferidos/calibrados',
  },
  {
    setor: 'Manipulação e Produção',
    descricao:
      'Fluxo sem cruzamento entre área suja e limpa e entre produto cru e pronto, com utensílios separados por uso',
  },
  {
    setor: 'Higienização e Controle de Pragas',
    descricao:
      'Superfícies, equipamentos e utensílios higienizados conforme POPs; saneantes regularizados, identificados na embalagem original e guardados separados dos alimentos',
  },
  {
    setor: 'Higienização e Controle de Pragas',
    descricao:
      'Telas milimetradas íntegras, ralos sifonados, ausência de sinais de vetores/pragas e comprovante de controle de pragas vigente arquivado',
  },
  {
    setor: 'Embalagem e Rotulagem',
    descricao:
      'Embalagens e fracionados identificados com lote, data de fabricação/abertura, validade e condições de conservação legíveis',
  },
  {
    setor: 'Vestiários, Sanitários e Manipuladores',
    descricao:
      'Manipuladores com uniforme limpo e touca, higiene das mãos observada, sem adornos; ASOs e registros de treinamento em dia e arquivados',
  },
  {
    setor: 'Documentação e Rastreabilidade',
    descricao:
      'Alvará/registro de inspeção vigente disponível, Manual de BPF e POPs acessíveis e procedimento de recolhimento/rastreabilidade de lote descrito e testável',
    fonte: FONTE_RECOLHIMENTO,
  },
];

const ESPECIFICOS: Record<Exclude<SegmentoVisitaId, 'geral'>, readonly ChecklistTemplateItem[]> = {
  'pescado-reembalagem': [
    {
      setor: 'Recebimento',
      descricao:
        'Fornecedor de pescado com inspeção oficial (SIF/SISBI/SIM) e nota fiscal casando espécie, quantidade e lote do filé recebido',
      fonte: FONTE_RIISPOA,
    },
    {
      setor: 'Recebimento',
      descricao:
        'Temperatura do produto congelado medida e registrada na chegada; ausência de sinais de descongelamento/recongelamento (gelo excessivo dentro da embalagem, embalagem deformada ou com líquido)',
    },
    {
      setor: 'Armazenamento e Câmaras Frias',
      descricao:
        'Câmara de congelados sem sobrecarga, produto abaixo da linha de carga do equipamento e termômetro visível e funcionando',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Reembalagem somente de produto íntegro; filés com odor, cor ou textura alterados segregados, identificados e registrados para devolução ou descarte',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Tempo do produto fora da câmara durante a reembalagem controlado, com retorno imediato ao congelamento e sem descongelar o filé para reembalar',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Produto glaciado: conferir por amostragem o peso líquido declarado no rótulo frente ao peso drenado, com registro da conferência',
      fonte: FONTE_RIISPOA,
    },
    {
      setor: 'Embalagem e Rotulagem',
      descricao:
        'Selagem da reembalagem íntegra, sem furos ou vazamento, em embalagem própria para congelamento e identificada por lote',
    },
    {
      setor: 'Embalagem e Rotulagem',
      descricao:
        'Rótulo do produto reembalado com denominação, lote rastreável ao lote do fornecedor, validade, conservação e identificação do registro de inspeção',
      fonte: FONTE_RIISPOA,
    },
    {
      setor: 'Documentação e Rastreabilidade',
      descricao:
        'Rastreabilidade lote do fornecedor → lote reembalado → cliente demonstrável em teste de recolhimento',
      fonte: FONTE_RECOLHIMENTO,
    },
    {
      setor: 'Documentação e Rastreabilidade',
      descricao:
        'Laudos de análises microbiológicas do fornecedor ou próprias arquivados e dentro do prazo quando exigidos para o produto',
      fonte: FONTE_MICRO,
    },
    {
      setor: 'Higienização e Controle de Pragas',
      descricao:
        'Bancadas e utensílios da reembalagem higienizados no início e no fim do turno, sem acúmulo de resíduo de pescado',
    },
    {
      setor: 'Armazenamento e Câmaras Frias',
      descricao:
        'Embalagens e insumos secos guardados separados do produto, sobre estrados e protegidos de umidade e pragas',
    },
    {
      setor: 'Expedição e Transporte',
      descricao:
        'Veículo/baú limpo e pré-resfriado, temperatura registrada na saída e produto nunca transportado junto com produtos químicos',
    },
    {
      setor: 'Vestiários, Sanitários e Manipuladores',
      descricao:
        'EPIs de câmara fria (jaqueta térmica e luvas) disponíveis, em bom estado e efetivamente usados na movimentação do congelado',
    },
  ],
  'mercado-varejo': [
    {
      setor: 'Área de Vendas e Exposição',
      descricao:
        'Ilhas e freezers de congelados com produto abaixo da linha de carga, sem gelo excessivo nas paredes e termômetro visível',
    },
    {
      setor: 'Área de Vendas e Exposição',
      descricao:
        'Balcão refrigerado de frios e laticínios com temperatura registrada e ausência de embalagem estufada, vazando ou com validade vencida',
    },
    {
      setor: 'Área de Vendas e Exposição',
      descricao:
        'Produto vencido ou avariado retirado da prateleira e mantido em quarentena identificada, fora da área de venda',
    },
    {
      setor: 'Área de Vendas e Exposição',
      descricao:
        'Fracionados de fiambreria etiquetados com lote, data de abertura e validade; fatiador higienizado entre produtos e ao fim do turno',
    },
    {
      setor: 'Área de Vendas e Exposição',
      descricao:
        'Hortifrúti exposto separado de carnes e de produtos de limpeza; secos na prateleira organizados em PVPS',
    },
    {
      setor: 'Área de Vendas e Exposição',
      descricao:
        'Ovos e leite expostos conforme a conservação do rótulo, sem ovos trincados nem embalagens de leite vazando',
    },
    {
      setor: 'Área de Vendas e Exposição',
      descricao:
        'Etiqueta de balança coerente com o rótulo do produto (peso, validade e identificação), sem etiqueta reaproveitada',
    },
    {
      setor: 'Recebimento',
      descricao:
        'Produtos de origem animal somente com carimbo/registro de inspeção oficial; ausência de produto clandestino no estoque e na prateleira',
      fonte: FONTE_RIISPOA,
    },
    {
      setor: 'Armazenamento e Câmaras Frias',
      descricao:
        'Produtos químicos e de limpeza armazenados e expostos separados dos alimentos, no depósito e na prateleira',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Áreas internas de manipulação (açougue, padaria ou fiambreria, quando houver) com fluxo e utensílios separados por espécie/produto',
    },
    {
      setor: 'Higienização e Controle de Pragas',
      descricao:
        'Balcões, prateleiras, carrinhos/cestas e piso da área de venda limpos, sem resíduo acumulado sob equipamentos',
    },
    {
      setor: 'Expedição e Transporte',
      descricao:
        'Entregas com produto refrigerado/congelado em caixa térmica limpa e separada de produtos químicos',
    },
  ],
  'carnes-embutidos': [
    {
      setor: 'Recebimento',
      descricao:
        'Notas fiscais dos fornecedores de carne por espécie com carimbo de inspeção (SIF/CISPOA/SIM) arquivadas e casando com o estoque',
      fonte: FONTE_RIISPOA,
    },
    {
      setor: 'Manipulação e Produção',
      descricao: 'Sala de corte climatizada com temperatura aferida em termômetro de parede ≤ 16 °C',
      fonte: FONTE_SES_763,
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Área de carne moída isolada e climatizada ≤ 10 °C, com a carne moída a ≤ 4 °C no momento da moagem',
      fonte: FONTE_SES_763,
    },
    {
      setor: 'Área de Vendas e Exposição',
      descricao:
        'Balcão expositor com carnes separadas por espécie e sem contato entre carne crua, produto pronto e embutidos',
      fonte: FONTE_SES_763,
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Tábuas e facas diferenciadas por espécie (bovina, suína, aves, pescado) e lavatório exclusivo para higienização das mãos na área de manipulação',
      fonte: FONTE_SES_763,
    },
    {
      setor: 'Documentação e Rastreabilidade',
      descricao:
        'Fabricação de embutidos somente com registro próprio no serviço de inspeção competente (SIM/CISPOA/SIF); ausência de produção sem registro',
      fonte: FONTE_RIISPOA,
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Balança de precisão calibrada e exclusiva para pesagem de aditivos (nitritos/nitratos nunca pesados "no olho"), com certificado de calibração vigente',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Formulação/receita padrão dos embutidos por escrito e ficha de lote registrando qual matéria-prima entrou em cada lote produzido',
    },
    {
      setor: 'Armazenamento e Câmaras Frias',
      descricao:
        'Tripas/envoltórios naturais salgados sob refrigeração e artificiais em local seco e protegido, identificados',
    },
    {
      setor: 'Armazenamento e Câmaras Frias',
      descricao:
        'Câmara de cura/maturação, quando houver, com temperatura e umidade monitoradas e registradas',
    },
    {
      setor: 'Embalagem e Rotulagem',
      descricao:
        'Rótulo dos embutidos com carimbo de inspeção, lote, validade, ingredientes e alergênicos declarados',
      fonte: FONTE_RIISPOA,
    },
    {
      setor: 'Documentação e Rastreabilidade',
      descricao:
        'Laudos de análise microbiológica dos lotes produzidos arquivados quando exigidos pelo serviço de inspeção',
      fonte: FONTE_MICRO,
    },
  ],
  leite: [
    {
      setor: 'Recebimento',
      descricao:
        'Leite cru recebido somente de fornecedores cadastrados e identificados, com temperatura de chegada medida e registrada a cada entrega',
    },
    {
      setor: 'Recebimento',
      descricao:
        'Testes rápidos de recepção (ex.: alizarol/acidez) realizados e registrados conforme POP; leite rejeitado segregado e com destino registrado',
    },
    {
      setor: 'Armazenamento e Câmaras Frias',
      descricao:
        'Tanque de resfriamento com temperatura registrada e higienização após cada esvaziamento registrada',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Beneficiamento/pasteurização com registro de tempo e temperatura por lote, conforme o processo aprovado do estabelecimento',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Separação física ou por utensílios/linhas identificadas entre leite cru e produto pasteurizado/derivado pronto',
    },
    {
      setor: 'Embalagem e Rotulagem',
      descricao:
        'Envase higiênico com selagem íntegra e rótulo com lote, fabricação, validade, conservação e registro de inspeção',
      fonte: FONTE_RIISPOA,
    },
    {
      setor: 'Armazenamento e Câmaras Frias',
      descricao:
        'Câmara de derivados em PVPS; queijos em maturação identificados por lote e data de entrada na câmara',
    },
    {
      setor: 'Documentação e Rastreabilidade',
      descricao:
        'Análises físico-químicas e microbiológicas do leite e dos derivados realizadas e laudos arquivados',
      fonte: FONTE_MICRO,
    },
    {
      setor: 'Higienização e Controle de Pragas',
      descricao:
        'Equipamentos e tubulações higienizados conforme POP (CIP ou manual), com saneantes identificados e guardados separados',
    },
    {
      setor: 'Expedição e Transporte',
      descricao:
        'Transporte refrigerado com temperatura registrada na saída e caixas/engradados limpos e íntegros',
    },
  ],
  ovos: [
    {
      setor: 'Recebimento',
      descricao:
        'Ovos recebidos de fornecedor identificado e com registro; ovos trincados, quebrados ou muito sujos segregados já no recebimento',
    },
    {
      setor: 'Armazenamento e Câmaras Frias',
      descricao:
        'Ovos armazenados na embalagem original, na conservação indicada no rótulo, em PVPS e afastados de químicos e produtos de odor forte; sem lavar os ovos para armazenar',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Classificação/ovoscopia, quando aplicável, com ovos impróprios retirados e descarte registrado',
    },
    {
      setor: 'Embalagem e Rotulagem',
      descricao:
        'Bandejas e caixas limpas e íntegras; rótulo com lote, validade, conservação e registro de inspeção',
      fonte: FONTE_RIISPOA,
    },
    {
      setor: 'Higienização e Controle de Pragas',
      descricao:
        'Área de classificação/estoque sem acúmulo de cascas e resíduos e sem presença de moscas sobre o produto',
    },
    {
      setor: 'Documentação e Rastreabilidade',
      descricao:
        'Rastreabilidade do lote de ovos até a granja/fornecedor e até o cliente demonstrável em teste de recolhimento',
      fonte: FONTE_RECOLHIMENTO,
    },
    {
      setor: 'Expedição e Transporte',
      descricao:
        'Transporte com ovos protegidos de impacto e calor excessivo, sem carga mista com produtos químicos',
    },
    {
      setor: 'Área de Vendas e Exposição',
      descricao:
        'Exposição para venda sem ovos trincados, dentro da validade e na conservação indicada no rótulo',
    },
  ],
  mel: [
    {
      setor: 'Recebimento',
      descricao:
        'Mel recebido de apiário/fornecedor identificado, em recipientes íntegros, limpos e identificados por lote de origem',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Decantação e filtragem com utensílios de grau alimentício limpos, sem contato do mel com materiais não alimentícios',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Aquecimento do mel, quando realizado, controlado e registrado por lote, sem superaquecimento do produto',
    },
    {
      setor: 'Embalagem e Rotulagem',
      descricao:
        'Envase em potes novos e limpos, com tampa e lacre íntegros e rótulo com lote, validade e registro de inspeção',
      fonte: FONTE_RIISPOA,
    },
    {
      setor: 'Armazenamento e Câmaras Frias',
      descricao:
        'Produto acabado armazenado em local seco, protegido de luz, calor e umidade, sobre estrados e em PVPS',
    },
    {
      setor: 'Higienização e Controle de Pragas',
      descricao:
        'Controle de abelhas e formigas na área de envase sem aplicação de inseticida sobre alimento, embalagens ou superfícies de contato',
    },
    {
      setor: 'Documentação e Rastreabilidade',
      descricao:
        'Rastreabilidade do lote envasado até a origem e até o cliente demonstrável em teste de recolhimento',
      fonte: FONTE_RECOLHIMENTO,
    },
  ],

  // §77: granja e propriedade leiteira — a pós (sanidade avícola,
  // suínos, bem-estar, bovinos/leite) mostrou que o sistema só tinha
  // segmentos de indústria/varejo; auditoria de granja (Intertek,
  // Saudi G.A.P., GRSC) e visita a produtor de leite não tinham
  // checklist. Itens observáveis; fonte só onde a frente B/C conferiu
  // norma vigente (IN 56/2007 aves, IN 78/2003 Salmonella reprodução,
  // IN 20/2016 Salmonella corte, Portaria 1.358/2025 GRSC, IN 113/2020
  // BEA suínos, IN 50/2013 notificação, IN 76/77/2018 leite).
  'granja-aves': [
    { setor: 'Documentação e Rastreabilidade', descricao: 'Registro da granja, GTA/movimentação, origem dos pintinhos/matrizes e destino dos lotes documentados e rastreáveis', fonte: 'IN MAPA 56/2007' },
    { setor: 'Higienização e Controle de Pragas', descricao: 'Barreira sanitária funcionando: cerca, portaria/controle de acesso, troca de roupa/calçado ou banho, vazio sanitário entre lotes registrado' },
    { setor: 'Recebimento', descricao: 'Ração, água e insumos de fornecedor identificado, armazenados protegidos de umidade, pragas e contaminação; silos e linhas inspecionados' },
    { setor: 'Manipulação e Produção', descricao: 'Água de bebida tratada e monitorada (cloro residual quando aplicável), bebedouros limpos e sem vazamento sobre a cama' },
    { setor: 'Documentação e Rastreabilidade', descricao: 'Programa de monitoramento de Salmonella executado e resultados arquivados por lote (reprodução e corte têm regras distintas)', fonte: 'IN MAPA 78/2003 e IN MAPA 20/2016' },
    { setor: 'Documentação e Rastreabilidade', descricao: 'Vacinação, medicamentos e antimicrobianos registrados por lote, com carência respeitada antes do abate/coleta e nenhum produto proibido em uso' },
    { setor: 'Manipulação e Produção', descricao: 'Mortalidade diária registrada, aves mortas removidas e destinadas (compostagem/incineração) sem acesso de animais; sinais de doença de notificação comunicados', fonte: 'IN MAPA 50/2013' },
    { setor: 'Higienização e Controle de Pragas', descricao: 'Controle de roedores, moscas e aves silvestres ativo (iscas mapeadas, telas, sem acúmulo de esterco/resíduo junto aos galpões)' },
    { setor: 'Manipulação e Produção', descricao: 'Bem-estar observável: lotação, cama seca, ventilação/temperatura, acesso a água e ração, aves sem lesão grave sem atendimento; manejo pré-abate e jejum registrados' },
    { setor: 'Expedição e Transporte', descricao: 'Carregamento e transporte com caixas limpas, lotação adequada e GTA emitida; tempo e condições registrados' },
    { setor: 'Manipulação e Produção', descricao: 'Indicadores BEA medidos (§87): mortalidade acumulada do lote (%), cama seca em pontos fixos e aves com lesão grave sem atendimento (nº) — meta da RT, sem limite legal inventado' },
  ],
  'granja-suinos': [
    { setor: 'Documentação e Rastreabilidade', descricao: 'Certificação/registro da granja vigente e documentação de reprodutores, sêmen e movimentação (GTA) rastreável por lote', fonte: 'Portaria SDA/MAPA 1.358/2025' },
    { setor: 'Higienização e Controle de Pragas', descricao: 'Biosseguridade externa: cerca, barreira sanitária, quarentena de animais de reposição, controle de visitas/veículos e vazio sanitário entre lotes' },
    { setor: 'Recebimento', descricao: 'Ração e insumos de origem identificada, fábrica/silos protegidos de pragas e umidade; sem uso de resíduo alimentar proibido' },
    { setor: 'Documentação e Rastreabilidade', descricao: 'Medicamentos e antimicrobianos com registro por lote, receita quando exigida, carência respeitada e nenhum proibido em estoque/uso' },
    { setor: 'Manipulação e Produção', descricao: 'Água de bebida tratada e monitorada; bebedouros funcionando e sem contaminação visível' },
    { setor: 'Manipulação e Produção', descricao: 'Mortalidade e abortos registrados, carcaças destinadas sem acesso de animais; sinais de doença de notificação comunicados de imediato', fonte: 'IN MAPA 50/2013' },
    { setor: 'Manipulação e Produção', descricao: 'Bem-estar observável: espaço, enriquecimento, caudofagia/lesões monitoradas, fêmeas em gestação/lactação atendidas, procedimentos dolorosos com protocolo', fonte: 'IN MAPA 113/2020' },
    { setor: 'Higienização e Controle de Pragas', descricao: 'Dejetos manejados sem contaminação de água/ambiente, controle de moscas e roedores ativo e mapeado' },
    { setor: 'Expedição e Transporte', descricao: 'Embarque e transporte com lotação, jejum e condições registrados; animais inaptos não embarcados' },
    { setor: 'Manipulação e Produção', descricao: 'Indicadores BEA medidos (§87): baías com caudofagia ativa (%), animais com lesão/claudicação grave (nº) e baías com enriquecimento funcional (%)', fonte: 'IN MAPA 113/2020' },
  ],
  'propriedade-leiteira': [
    { setor: 'Manipulação e Produção', descricao: 'Rotina de ordenha higiênica: tetos limpos e secos, pré e pós-dipping, ordenha de vacas com mastite por último e leite anormal descartado', fonte: 'IN MAPA 77/2018' },
    { setor: 'Manipulação e Produção', descricao: 'Teste de mastite (caneca/CMT) realizado e registrado; vacas em tratamento identificadas e leite fora do tanque durante a carência' },
    { setor: 'Documentação e Rastreabilidade', descricao: 'Tratamentos com medicamentos registrados por animal, com carência respeitada e destino do leite de descarte definido' },
    { setor: 'Armazenamento e Câmaras Frias', descricao: 'Tanque de resfriamento limpo, termômetro funcionando e temperatura do leite registrada; coleta dentro do prazo previsto', fonte: 'IN MAPA 76/2018' },
    { setor: 'Documentação e Rastreabilidade', descricao: 'Resultados de CCS, CPP/CBT e composição acompanhados por média geométrica, com plano de ação quando fora do padrão', fonte: 'IN MAPA 76/2018' },
    { setor: 'Higienização e Controle de Pragas', descricao: 'Sala de ordenha e utensílios higienizados, água potável disponível e saneantes identificados e separados' },
    { setor: 'Documentação e Rastreabilidade', descricao: 'Sanidade do rebanho documentada: brucelose/tuberculose (PNCEBT), vacinação e notificações em dia', fonte: 'IN MAPA 10/2017 e IN MAPA 50/2013' },
    { setor: 'Manipulação e Produção', descricao: 'Bem-estar observável: sombra, água, cama/local de descanso, cascos e escore corporal acompanhados, bezerras com colostro e abrigo adequados' },
    { setor: 'Recebimento', descricao: 'Ração, silagem e insumos armazenados protegidos, sem mofo visível nem acesso de animais ao cocho/estoque' },
    { setor: 'Manipulação e Produção', descricao: 'Indicadores BEA medidos (§87): vacas com claudicação visível (%), escore corporal por fase e mastite clínica do mês (%) com CCS do tanque — meta da RT' },
  ],
  'refeicoes-prontas': [
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Cocção com temperatura mínima de 70 °C no centro térmico, medida com sonda e registrada por preparação/lote',
      fonte: FONTE_RDC_216,
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Conservação a quente acima de 60 °C, com tempo de exposição controlado (máximo de 6 horas)',
      fonte: FONTE_RDC_216,
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Resfriamento de 60 °C a 10 °C em até 2 horas e armazenamento refrigerado abaixo de 5 °C, identificado com data, hora e validade',
      fonte: FONTE_RDC_216,
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Descongelamento sob refrigeração ou com cocção imediata, nunca em temperatura ambiente',
      fonte: FONTE_RDC_216,
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Higienização de hortifrúti com sanitizante na concentração e tempo do rótulo/POP, com registro quando previsto',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Utensílios e tábuas separados para alimento cru e pronto e lavatório exclusivo para mãos abastecido (sabonete líquido e papel toalha)',
      fonte: FONTE_RDC_216,
    },
    {
      setor: 'Área de Vendas e Exposição',
      descricao:
        'Buffet/distribuição com temperatura das cubas quente e fria monitorada, utensílio de serviço por preparação e sem misturar resto exposto com preparação nova',
    },
    {
      setor: 'Manipulação e Produção',
      descricao:
        'Sobras expostas ao consumo descartadas; reaproveitamento somente de sobra não exposta, dentro de procedimento, prazo e temperatura definidos',
    },
    {
      setor: 'Embalagem e Rotulagem',
      descricao:
        'Marmitas/bandejas etiquetadas com preparação, data e hora de produção, validade e alergênicos/dieta quando aplicável',
    },
    {
      setor: 'Expedição e Transporte',
      descricao:
        'Transporte de refeições em caixa térmica limpa, com temperatura registrada na saída e na chegada',
    },
    {
      setor: 'Vestiários, Sanitários e Manipuladores',
      descricao:
        'Treinamento de manipuladores de no mínimo 12 horas realizado, com certificado e lista de presença arquivados',
      fonte: FONTE_SES_799,
    },
    {
      setor: 'Documentação e Rastreabilidade',
      descricao:
        'POPs escritos disponíveis e acessíveis à equipe (higienização, controle de pragas, água, saúde dos manipuladores e recolhimento)',
      fonte: FONTE_RDC_216,
    },
  ],
};

/** Template (base + específicos) de um segmento; 'geral' = 8 itens atuais. */
export function itensTemplateSegmento(
  segmentoId: SegmentoVisitaId
): readonly ChecklistTemplateItem[] {
  if (segmentoId === 'geral') {
    return VISITA_ITENS_TEMPLATE.map((item) => ({
      setor: item.setor,
      descricao: item.descricao,
    }));
  }
  return [...BASE_COMUM, ...ESPECIFICOS[segmentoId]];
}

/** Setores usados pelo template, na ordem de VISITA_SETORES_PADRAO + estendidos. */
export function setoresDoTemplate(segmentoId: SegmentoVisitaId): string[] {
  const usados = new Set(itensTemplateSegmento(segmentoId).map((item) => item.setor));
  return [...VISITA_SETORES_PADRAO, ...SETORES_VISITA_EXTENDIDOS].filter((setor) =>
    usados.has(setor)
  );
}

function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/**
 * Palavras-chave por segmento, em ordem de especificidade: pescado
 * antes de carnes (frigorífico de pescado não é açougue), mel/ovos/
 * leite antes de mercado (mercado que vende mel continua mercado só
 * se o segmento cadastrado disser mercado — ver ordem de busca).
 */
const PALAVRAS_CHAVE: ReadonlyArray<readonly [SegmentoVisitaId, readonly string[]]> = [
  ['pescado-reembalagem', ['pescado', 'peixe', 'tilapia', 'reembalag', 'frigorifico de pescado']],
  // 'mel'/'ovo' com fronteira de palavra: senão casam "melhor"/"novo".
  ['mel', ['\\bmel\\b', 'apicultura', 'apiario', 'apicola']],
  ['granja-aves', ['granja de aves', 'aviario', 'avicultura', 'frango de corte', 'matrizeiro', 'incubatorio']],
  ['granja-suinos', ['granja de suinos', 'suinocultura', 'reprodutores suinos', 'grsc', 'creche de leitoes']],
  ['propriedade-leiteira', ['propriedade leiteira', 'fazenda leiteira', 'produtor de leite', 'ordenha mecanica']],
  ['ovos', ['\\bovos?\\b', 'postura', 'granja de ovos']],
  ['leite', ['leite', 'laticinio', 'queijaria', 'ordenha', 'derivados do leite']],
  [
    'refeicoes-prontas',
    [
      'refeicao',
      'refeicoes',
      'restaurante',
      'marmita',
      'cozinha industrial',
      'servico de alimentacao',
      'servicos de alimentacao',
      'padaria',
      'confeitaria',
      'lanchonete',
      'buffet',
    ],
  ],
  [
    'carnes-embutidos',
    ['acougue', 'embutido', 'fiambreria', 'charcutaria', 'carne', 'frigorifico', 'abatedouro'],
  ],
  ['mercado-varejo', ['mercado', 'supermercado', 'minimercado', 'mercearia', 'varejo']],
];

function inferirDeTexto(texto: string): SegmentoVisitaId | null {
  const normalizado = normalizarTexto(texto);
  for (const [segmentoId, palavras] of PALAVRAS_CHAVE) {
    if (palavras.some((palavra) => new RegExp(palavra).test(normalizado))) return segmentoId;
  }
  return null;
}

/**
 * Mapeia o texto livre do cadastro (segmento do cliente e, se ele
 * não disser nada, o nome) para o id do template. O segmento
 * cadastrado manda: o nome só é consultado quando o segmento não
 * casa com nenhum segmento conhecido. Default: 'geral'.
 */
export function inferirSegmentoVisita(
  segmentoCliente: string | null | undefined,
  nomeCliente?: string | null
): SegmentoVisitaId {
  if (segmentoCliente?.trim()) {
    const doSegmento = inferirDeTexto(segmentoCliente);
    if (doSegmento) return doSegmento;
  }
  if (nomeCliente?.trim()) {
    const doNome = inferirDeTexto(nomeCliente);
    if (doNome) return doNome;
  }
  return 'geral';
}

/**
 * Monta os VisitaItem de uma visita nova a partir do template do
 * segmento: situacao 'NE', obs null e fonte (quando houver) como
 * sufixo " [fonte]" na descrição (decisão documentada no topo).
 * Id desconhecido cai para 'geral' em vez de quebrar a visita.
 */
export function montarItensVisita(
  segmentoId: SegmentoVisitaId,
  gerarId: () => string
): VisitaItem[] {
  const conhecido = SEGMENTOS_VISITA.some((segmento) => segmento.id === segmentoId);
  return itensTemplateSegmento(conhecido ? segmentoId : 'geral').map((item) => ({
    id: gerarId(),
    setor: item.setor,
    descricao: item.fonte ? `${item.descricao} [${item.fonte}]` : item.descricao,
    situacao: 'NE',
    obs: null,
  }));
}

export interface ResumoAvaliacaoChecklist {
  total: number;
  /** C + NC + NA (tudo que já foi julgado). */
  avaliados: number;
  conformes: number;
  naoConformes: number;
  /** Itens NA ("não se aplica"): fora do denominador do %. */
  naoSeAplica: number;
  naoAvaliados: number;
  /** Denominador do % de conformidade: só C + NC (NA e NE fora). */
  julgados: number;
  /**
   * % de conformidade sobre C+NC (NA fora do denominador), 1 casa
   * decimal; null quando nada foi julgado como C/NC — nunca 0% nem
   * 100% inventados sobre poucos itens (A29).
   */
  pctConformidade: number | null;
  /** Ex.: "3 de 22 avaliados" — sempre ao lado do %. */
  rotulo: string;
}

/**
 * Resumo honesto do checklist (A29): o % sozinho infla quando poucos
 * itens foram avaliados ("100%" com 2 de 22). Quem exibe deve
 * mostrar `rotulo` junto do `pctConformidade`.
 */
export function resumoAvaliacaoChecklist(
  itens: ReadonlyArray<Pick<VisitaItem, 'situacao'>>
): ResumoAvaliacaoChecklist {
  let conformes = 0;
  let naoConformes = 0;
  let naoAvaliados = 0;
  let naoSeAplica = 0;
  for (const item of itens) {
    if (item.situacao === 'C') conformes += 1;
    else if (item.situacao === 'NC') naoConformes += 1;
    else if (item.situacao === 'NA') naoSeAplica += 1;
    else naoAvaliados += 1;
  }
  const total = itens.length;
  const avaliados = conformes + naoConformes + naoSeAplica;
  const julgados = conformes + naoConformes;
  return {
    total,
    avaliados,
    conformes,
    naoConformes,
    naoSeAplica,
    naoAvaliados,
    julgados,
    pctConformidade:
      julgados > 0 ? Math.round((conformes / julgados) * 1000) / 10 : null,
    rotulo: `${avaliados} de ${total} avaliados`,
  };
}

/**
 * Texto único da conformidade do checklist p/ tela/PDF/pacote:
 * recalculado dos itens (nunca o `pct` gravado, que pode ser legado)
 * e com o denominador explícito — NA fora, NE fora. Sem item
 * julgado C/NC não há % (nem 0% nem 100% inventados).
 * Ex.: "75,0% (3 de 4 julgados C/NC; N/A fora do denominador: 1 ·
 * 5 de 6 avaliados)".
 */
export function formatarConformidadeChecklist(
  resumo: ResumoAvaliacaoChecklist
): string {
  if (resumo.pctConformidade === null) {
    return (
      `sem % de conformidade (nenhum item julgado C/NC; ` +
      `N/A fora do denominador: ${resumo.naoSeAplica} · ${resumo.rotulo})`
    );
  }
  const pct = resumo.pctConformidade.toFixed(1).replace('.', ',');
  return (
    `${pct}% (${resumo.conformes} de ${resumo.julgados} julgados C/NC; ` +
    `N/A fora do denominador: ${resumo.naoSeAplica} · ${resumo.rotulo})`
  );
}
