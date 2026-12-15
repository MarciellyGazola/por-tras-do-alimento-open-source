// ============================================================================
// Rotulagem — dados normativos e de composição (Onda 3C).
// CONTRATO (v1.5) §3 regras 7 e 10; §8; PLANO-ONDA3 §3.3;
// DECISOES-ONDA2 §29 (Q1, Q4, Q5, Q6, Q13 e adendo RTIQ).
//
// FONTES OFICIAIS — todas conferidas em 10/12/2026:
//   - IN Anvisa nº 75/2020 (DOU 09/10/2020, Ed. 195, Seção 1, p. 113;
//     em vigor desde 09/10/2022): Anexos II (VDR), III (arredondamento),
//     IV (quantidades não significativas), V Grupo V (porções), VI
//     (nº de porções), XV (limites da lupa), XVI (lupa vedada), XXII
//     (fatores de conversão de energia) e XXIII.
//     Texto oficial (espelho do DOU no PDF da FAO, mesmo conteúdo):
//     http://faolex.fao.org/docs/pdf/bra228293.pdf
//   - RDC Anvisa nº 429/2020 — TEXTO CONSOLIDADO (não o texto-base de
//     2020), conferido em 10/12/2026 em:
//     https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RDC&numeroAto=00000429&seqAto=000&valorAno=2020&orgao=RDC%2FDC%2FANVISA%2FMS&cod_modulo=310&cod_menu=9431
//     Normas alteradoras incorporadas ao consolidado:
//       * RDC nº 729, de 01/07/2022 (arts. 2º, 4º, 5º, 24 e 49;
//         revoga os arts. 35–37, 40, 44 e 46). PARCIALMENTE
//         REVOGADA (verificação 10/12/2026): art. 3º revogado pela
//         RDC 902/2024; arts. 5º, 6º e 7º revogados pela Res. 976/2025
//         (art. 56, XVII). Seguem em vigor os arts. 2º e 8º — os que
//         alteram/revogam dispositivos da RDC 429/2020 — e as
//         alterações já incorporadas ao consolidado NÃO se desfazem
//         (sem repristinação, como no caso da RDC 460/2020 abaixo).
//       * RDC nº 819, de 09/10/2023 (art. 50-A — esgotamento de
//         estoque de embalagens até 09/10/2024);
//       * Res. Anvisa nº 976, de 05/06/2025 (art. 24, §3º —
//         alegações: lactose RDC 715/2022, suplementos RDC 243/2018,
//         fórmulas infantis/enteral RDC 976/2025; revoga os arts. 38,
//         39, 41, 42, 43 e 45 — art. 56, XVI).
//     RDC 460/2020 — revogada POR INTEIRO pela Res. 976/2025
//     (art. 56, XV), MAS as alterações que ela já tinha incorporado
//     à RDC 429/2020 CONTINUAM no texto consolidado (a revogação da
//     norma alteradora não desfaz as alterações incorporadas — não há
//     repristinação): art. 5º §9º, art. 7º §2º, art. 8º §6º, art. 12
//     §5º I–II e art. 24 §1º — todas sobre fórmulas infantis/enterais
//     e dietoterápicas, fora do escopo da v1 (nenhum produto da
//     carteira). O mesmo vale para o item 19 do Anexo XVI da IN
//     75/2020, incluído pela RDC 460/2020 (art. 29, DOU 23/12/2020)
//     e mantido no texto vigente — ver ALIMENTOS_LUPA_VEDADA_ANEXO_XVI
//     abaixo. Conferência da revisão: 10/12/2026, no texto consolidado
//     (anvisalegis) e no texto da Res. 976/2025 (DOU 11/06/2025).
//     Pontos usados daqui: art. 5º (ordem dos itens), art. 7º §1º
//     (energia e %VD em inteiros), art. 8º (colunas 100 g/ml + porção),
//     art. 9º VIII/IX (porção p/ alimento sem porção no Anexo V),
//     art. 10 (nº de porções, Anexo VI), art. 12 (%VD sobre
//     quantidades arredondadas da porção; §2º %VD zero se não
//     significativo; §5º nota de rodapé), art. 18 (lupa obrigatória
//     ≥ Anexo XV; §2º itens 1–6 do Anexo XVI com adição), art. 19
//     (limites no alimento tal como exposto à venda), art. 32 §1º
//     (energia por cálculo indireto, fatores do Anexo XXII, sobre os
//     valores arredondados), art. 49 (revoga RDC 360/2003 — os VDR
//     antigos NÃO valem mais).
//   - RDC Anvisa nº 727/2022 (DOU 06/07/2022; em vigor 01/09/2022):
//     arts. 11–12 (lista de ingredientes), 13–15 (alergênicos),
//     18–19 (lactose), 25–26 (poliois/aspartame), 34 e Anexo IV
//     (instruções p/ carne crua suína e de aves), Anexo II (nomes
//     genéricos), Anexo III (18 alergênicos). Texto oficial conferido
//     em 10/12/2026 em:
//     https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&tipo=RDC&numeroAto=00000727&seqAto=002&valorAno=2022&orgao=RDC/DC/ANVISA/MS&codTipo=&desItem=&desItemFim=&cod_menu=9434&cod_modulo=310&pesquisa=true
//     OBSERVAÇÃO (não é escopo da 3C, só registro): os arts. 21, II e
//     27 da RDC 727/2022 citam a RDC 360/2003 e a RDC 359/2003, ambas
//     revogadas pela RDC 429/2020, art. 49, XI–XII — o texto
//     consolidado mantém a citação ("ou outra que lhe vier a
//     substituir"); a 3C segue a RDC 429/2020 + IN 75/2020, que são
//     as normas vigentes de rotulagem nutricional.
//   - Lei nº 10.674/2003 (Planalto, conferida em 10/12/2026):
//     https://www.planalto.gov.br/ccivil_03/leis/2003/l10.674.htm
//     art. 1º — "contém Glúten" ou "não contém Glúten".
//   - TACO/UNICAMP — Tabela Brasileira de Composição de Alimentos,
//     4ª edição revisada e ampliada (NEPA/UNICAMP, Campinas, 2011):
//     https://moqueca.de/pesquisa/nepa-taco-alimentos-2011/
//     (texto integral conferido em 10/12/2026). TBCA/USP é o padrão
//     (§29 Q4): os 6 ingredientes foram conferidos na TBCA 7.3
//     (USP/FoRC, 2025) em 10/12/2026 e a fonte foi trocada onde
//     houve divergência (toucinho BRC0169F, sal BRC0018L, alho
//     BRC0010B, pimenta BRC0797B, água BRC0170H — ver
//     COMPOSICAO_REFERENCIA). O pernil suíno cru NÃO tem entrada
//     específica na TBCA (só a média de cortes BRC0154F e outros
//     cortes) — mantém a TACO #436. A TACO é a alternativa prevista
//     em §29 Q4 para o que a TBCA não cobre.
//   - RTIQ linguiça — IN MAPA nº 4/2000, Anexo III: texto oficial
//     transcrito e conferido na verificação de 10/12/2026 (grupo B;
//     DOU 05/04/2000). Limites centesimais 4.2.2 conferidos contra o
//     código — sem divergência. CMS: proibida em frescais e
//     dessecadas (4.2.3.1); até 20% em cozidas (4.2.3.2); a
//     declaração no rótulo é exigida pela nota do item 2.2 (Tipos
//     Calabresa, Portuguesa e Paio) — não pelo 4.2.3.2, que fixa só
//     o limite. A 3C valida SÓ os limites centesimais.
//
// VALORES NULOS: null = dado ausente na fonte (nunca inventado). No
// cálculo, null vira 0 com aviso (rotulagemLogic.ts). Exceções
// documentadas abaixo: sal e água têm zeros POR DEFINIÇÃO química
// (NaCl puro; H2O pura) — não são valores medidos inventados.
// ============================================================================

import type { Alergenico, NutricaoPor100g } from '../types/domain';

// ---------------------------------------------------------------------------
// IN 75/2020 — Anexo II: VDR (alimentos em geral). CUIDADO: circulam na
// web os valores ANTIGOS da RDC 360/2003 (proteínas 75 g, gorduras
// 55 g, saturadas 22 g, sódio 2.400 mg) — revogada pela RDC 429/2020,
// art. 49, XII. NÃO usar os antigos.
// ---------------------------------------------------------------------------

export const VDR_ANEXO_II: Record<string, { valor: number; unidade: 'kcal' | 'g' | 'mg' }> = {
  valorEnergetico: { valor: 2000, unidade: 'kcal' },
  carboidratos: { valor: 300, unidade: 'g' },
  acucaresAdicionados: { valor: 50, unidade: 'g' },
  proteinas: { valor: 50, unidade: 'g' },
  gordurasTotais: { valor: 65, unidade: 'g' },
  gordurasSaturadas: { valor: 20, unidade: 'g' },
  gordurasTrans: { valor: 2, unidade: 'g' },
  fibras: { valor: 25, unidade: 'g' },
  sodio: { valor: 2000, unidade: 'mg' },
  calcio: { valor: 1000, unidade: 'mg' },
};

// ---------------------------------------------------------------------------
// IN 75/2020 — Anexo XXII: fatores de conversão p/ valor energético.
// Escopo da v1: carboidratos 4, proteínas 4, gorduras 9 kcal/g.
// Poliois, álcool, ácidos orgânicos e fibras solúveis estão fora do
// escopo v1 (sem dado discriminado na TACO p/ estes ingredientes).
// ---------------------------------------------------------------------------

export const FATORES_ENERGIA_ANEXO_XXII = {
  carboidratos: 4,
  proteinas: 4,
  gorduras: 9,
} as const;

// ---------------------------------------------------------------------------
// IN 75/2020 — Anexo IV: quantidades não significativas (forma de
// expressão "0"). Limiares p/ "demais alimentos" (por 100 g/ml E por
// porção). As condições compostas (ex.: gorduras totais exige
// saturadas e trans também não significativas) estão implementadas em
// rotulagemLogic.ts.
// ---------------------------------------------------------------------------

export const LIMIARES_NAO_SIGNIFICATIVOS_ANEXO_IV = {
  valorEnergeticoKcal: 4,
  carboidratos: 0.5,
  acucaresTotais: 0.5,
  // açúcares adicionados: sem limiar numérico — só o critério "sem
  // açúcares adicionados" + atender o Anexo XX ("sem adição").
  lactose: 0.1,
  proteinas: 0.5,
  gordurasTotais: 0.5,
  gordurasSaturadas: 0.1,
  gordurasTrans: 0.1,
  colesterolMg: 5,
  fibras: 0.5,
  sodioMg: 5,
} as const;

// ---------------------------------------------------------------------------
// IN 75/2020 — Anexo V, Grupo V: Carnes e ovos (energia média da porção
// 125 kcal). Transcrito INTEGRALMENTE do texto oficial em 10/12/2026.
// "Ovo" traz literalmente "x gramas" no texto oficial — sem número:
// porcaoGramas null + nota de pendência (a RT define a porção).
// ---------------------------------------------------------------------------

export interface PorcaoAnexoV {
  grupo: string;
  produto: string;
  /** Porção em g ou ml; null quando o texto oficial não traz número
   *  (ex.: "x gramas", "quantidade suficiente para preparar ..."). */
  porcaoGramas: number | null;
  medidaCaseira: string;
  nota?: string;
}

export const FONTE_PORCOES = 'IN Anvisa nº 75/2020, Anexo V, Grupo V (DOU 09/10/2020)';
export const VERSAO_PORCOES = 'IN 75/2020 (texto original; sem alteração posterior)';

export const PORCOES_ANEXO_V_GRUPO_V: PorcaoAnexoV[] = [
  { grupo: 'V — Carnes e ovos', produto: 'Almôndegas à base de carnes', porcaoGramas: 80, medidaCaseira: 'Unidades' },
  { grupo: 'V — Carnes e ovos', produto: 'Anchovas em conserva', porcaoGramas: 15, medidaCaseira: 'Colheres de sopa' },
  { grupo: 'V — Carnes e ovos', produto: 'Apresuntado e corned beef', porcaoGramas: 30, medidaCaseira: 'Fatias' },
  { grupo: 'V — Carnes e ovos', produto: 'Atum, sardinha, pescado, mariscos, outros peixes em conserva com ou sem molhos', porcaoGramas: 60, medidaCaseira: 'Unidades ou colheres de sopa' },
  { grupo: 'V — Carnes e ovos', produto: 'Caviar', porcaoGramas: 10, medidaCaseira: 'Colheres de chá' },
  { grupo: 'V — Carnes e ovos', produto: 'Charque', porcaoGramas: 30, medidaCaseira: 'Frações ou pratos' },
  { grupo: 'V — Carnes e ovos', produto: 'Hambúrguer à base de carnes', porcaoGramas: 80, medidaCaseira: 'Unidades' },
  { grupo: 'V — Carnes e ovos', produto: 'Linguiça, salsicha, todos os tipos', porcaoGramas: 50, medidaCaseira: 'Unidades ou frações' },
  { grupo: 'V — Carnes e ovos', produto: 'Kani-kama', porcaoGramas: 20, medidaCaseira: 'Unidades ou colheres de sopa' },
  { grupo: 'V — Carnes e ovos', produto: 'Preparações de carnes temperadas, defumadas, cozidas ou não', porcaoGramas: 100, medidaCaseira: 'Unidades' },
  { grupo: 'V — Carnes e ovos', produto: 'Preparações de carnes com farinhas ou empanadas', porcaoGramas: 130, medidaCaseira: 'Unidades' },
  { grupo: 'V — Carnes e ovos', produto: 'Embutidos, fiambre e presunto', porcaoGramas: 40, medidaCaseira: 'Unidades ou fatias' },
  { grupo: 'V — Carnes e ovos', produto: 'Peito de peru, blanquet', porcaoGramas: 60, medidaCaseira: 'Unidades ou fatias' },
  { grupo: 'V — Carnes e ovos', produto: 'Patês (presunto, fígado e bacon etc.)', porcaoGramas: 10, medidaCaseira: 'Colheres de chá' },
  {
    grupo: 'V — Carnes e ovos',
    produto: 'Ovo',
    porcaoGramas: null,
    medidaCaseira: 'Unidades',
    nota: 'PENDENTE: o texto oficial traz literalmente "x gramas" — sem número. A RT define a porção (RDC 429/2020, art. 9º, VIII/IX).',
  },
];

// ---------------------------------------------------------------------------
// IN 75/2020 — Anexo XV: limites da rotulagem nutricional frontal (lupa).
// IN 75/2020 — Anexo XVI: alimentos com rotulagem frontal vedada.
// Itens 1–6 são CONDICIONAIS (vedação só quando NÃO há adição de
// ingredientes que agreguem os nutrientes — RDC 429/2020, art. 18,
// §2º: com adição, a lupa se aplica só aos nutrientes alterados).
// Itens 7–19 são vedação ABSOLUTA. O item 19 ("Fórmulas
// dietoterápicas para erros inatos do metabolismo") foi incluído
// pela RDC 460/2020, art. 29 (DOU 23/12/2020) e continua no texto
// vigente — a revogação da RDC 460/2020 pela Res. 976/2025 (art. 56,
// XV) não desfez a inclusão. Conferido em 10/12/2026 no texto da
// IN 75/2020 e no DOU da RDC 460/2020.
// ---------------------------------------------------------------------------

export const LIMITES_LUPA_ANEXO_XV = {
  solido: { acucaresAdicionados: 15, gordurasSaturadas: 6, sodio: 600 },
  liquido: { acucaresAdicionados: 7.5, gordurasSaturadas: 3, sodio: 300 },
} as const;

export interface ItemLupaVedada {
  item: number;
  descricao: string;
  condicional: boolean;
}

export const ALIMENTOS_LUPA_VEDADA_ANEXO_XVI: ItemLupaVedada[] = [
  { item: 1, descricao: 'Frutas, hortaliças, leguminosas, tubérculos, cereais, nozes, castanhas, sementes e cogumelos', condicional: true },
  { item: 2, descricao: 'Farinhas', condicional: true },
  { item: 3, descricao: 'Carnes e pescados embalados, refrigerados ou congelados', condicional: true },
  { item: 4, descricao: 'Ovos', condicional: true },
  { item: 5, descricao: 'Leites fermentados', condicional: true },
  { item: 6, descricao: 'Queijos', condicional: true },
  { item: 7, descricao: 'Leites de todas as espécies de animais mamíferos', condicional: false },
  { item: 8, descricao: 'Leite em pó', condicional: false },
  { item: 9, descricao: 'Azeite de oliva e outros óleos vegetais, prensados a frio ou refinados', condicional: false },
  { item: 10, descricao: 'Sal destinado ao consumo humano', condicional: false },
  { item: 11, descricao: 'Fórmulas infantis', condicional: false },
  { item: 12, descricao: 'Fórmulas para nutrição enteral', condicional: false },
  { item: 13, descricao: 'Alimentos para controle de peso', condicional: false },
  { item: 14, descricao: 'Suplementos alimentares', condicional: false },
  { item: 15, descricao: 'Bebidas alcoólicas', condicional: false },
  { item: 16, descricao: 'Produtos destinados exclusivamente ao processamento industrial', condicional: false },
  { item: 17, descricao: 'Produtos destinados exclusivamente aos serviços de alimentação', condicional: false },
  { item: 18, descricao: 'Aditivos alimentares e coadjuvantes de tecnologia', condicional: false },
  { item: 19, descricao: 'Fórmulas dietoterápicas para erros inatos do metabolismo', condicional: false },
];

// ---------------------------------------------------------------------------
// RDC 727/2022 — Anexo III: 18 principais alimentos que causam alergias
// alimentares. `nomeFrase` é o nome usado na advertência (arts. 13–14);
// no caso dos crustáceos, a advertência inclui o nome comum das
// espécies (art. 13, parágrafo único; art. 14, §2º).
// ---------------------------------------------------------------------------

export interface AlergenicoAnexoIII {
  id: Alergenico;
  nomeAnexoIII: string;
  nomeFrase: string;
}

export const ALERGENICOS_ANEXO_III: AlergenicoAnexoIII[] = [
  { id: 'trigo-centeio-cevada-aveia', nomeAnexoIII: 'Trigo, centeio, cevada, aveia e suas estirpes hibridizadas', nomeFrase: 'TRIGO' },
  { id: 'crustaceos', nomeAnexoIII: 'Crustáceos', nomeFrase: 'CRUSTÁCEOS' },
  { id: 'ovos', nomeAnexoIII: 'Ovos', nomeFrase: 'OVOS' },
  { id: 'peixes', nomeAnexoIII: 'Peixes', nomeFrase: 'PEIXES' },
  { id: 'amendoim', nomeAnexoIII: 'Amendoim', nomeFrase: 'AMENDOIM' },
  { id: 'soja', nomeAnexoIII: 'Soja', nomeFrase: 'SOJA' },
  { id: 'leites', nomeAnexoIII: 'Leites de todas as espécies de animais mamíferos', nomeFrase: 'LEITE' },
  { id: 'amendoa', nomeAnexoIII: 'Amêndoa (Prunus dulcis)', nomeFrase: 'AMÊNDOA' },
  { id: 'avelas', nomeAnexoIII: 'Avelãs (Corylus spp.)', nomeFrase: 'AVELÃS' },
  { id: 'castanha-de-caju', nomeAnexoIII: 'Castanha-de-caju (Anacardium occidentale)', nomeFrase: 'CASTANHA-DE-CAJU' },
  { id: 'castanha-do-brasil', nomeAnexoIII: 'Castanha-do-brasil ou castanha-do-pará (Bertholletia excelsa)', nomeFrase: 'CASTANHA-DO-BRASIL' },
  { id: 'macadamias', nomeAnexoIII: 'Macadâmias (Macadamia spp.)', nomeFrase: 'MACADÂMIAS' },
  { id: 'nozes', nomeAnexoIII: 'Nozes (Juglans spp.)', nomeFrase: 'NOZES' },
  { id: 'pecas', nomeAnexoIII: 'Pecãs (Carya spp.)', nomeFrase: 'PECÃS' },
  { id: 'pistaches', nomeAnexoIII: 'Pistaches (Pistacia spp.)', nomeFrase: 'PISTACHES' },
  { id: 'pinoli', nomeAnexoIII: 'Pinoli (Pinus spp.)', nomeFrase: 'PINOLI' },
  { id: 'castanhas', nomeAnexoIII: 'Castanhas (Castanea spp.)', nomeFrase: 'CASTANHAS' },
  { id: 'latex-natural', nomeAnexoIII: 'Látex natural', nomeFrase: 'LÁTEX NATURAL' },
];

// ---------------------------------------------------------------------------
// RDC 727/2022 — art. 18: lactose > 100 mg por 100 g ou 100 ml do
// alimento tal como exposto à venda → "CONTÉM LACTOSE". (§1º fórmulas
// infantis > 10 mg/100 kcal; §2º nutrição enteral ≥ 25 mg/100 kcal —
// fora do escopo v1.)
// ---------------------------------------------------------------------------

export const LIMIAR_LACTOSE_MG_POR_100G = 100;

// ---------------------------------------------------------------------------
// RDC 727/2022 — art. 34 e Anexo IV: instruções obrigatórias de
// preparo, uso e conservação p/ carnes suínas cruas (incl. toucinho,
// embutidos) e carnes de aves cruas. O texto "Este alimento, se
// manuseado incorretamente ou consumido cru, pode causar danos à
// saúde. Para sua segurança, siga as instruções abaixo:" é em negrito
// no rótulo — aqui vai como primeira linha, com a marcação documentada.
// ---------------------------------------------------------------------------

export const INSTRUCOES_CARNE_CRUA_ANEXO_IV_RDC727: Record<'refrigerado' | 'congelado', string[]> = {
  refrigerado: [
    'Este alimento, se manuseado incorretamente ou consumido cru, pode causar danos à saúde. Para sua segurança, siga as instruções abaixo:',
    'Mantenha refrigerado até o momento do preparo.',
    'Mantenha o produto cru separado dos outros alimentos.',
    'Não lave o produto cru antes do manuseio.',
    'Lave com água e sabão as superfícies de trabalho (incluindo as tábuas de corte), utensílios e mãos depois de manusear o produto cru.',
    'Consuma somente após cozido, frito ou assado completamente.',
  ],
  congelado: [
    'Este alimento, se manuseado incorretamente ou consumido cru, pode causar danos à saúde. Para sua segurança, siga as instruções abaixo:',
    'Mantenha congelado. Descongele somente no refrigerador ou no micro-ondas.',
    'Mantenha o produto cru separado dos outros alimentos.',
    'Não lave o produto cru antes do manuseio.',
    'Lave com água e sabão as superfícies de trabalho (incluindo as tábuas de corte), utensílios e mãos depois de manusear o produto cru.',
    'Consuma somente após cozido, frito ou assado completamente.',
  ],
};

// ---------------------------------------------------------------------------
// RTIQ linguiça — IN MAPA nº 4/2000, Anexo III (texto oficial
// transcrito e conferido em 10/12/2026 — ver cabeçalho).
// Cálcio em % (base seca). Só os limites centesimais — nenhuma regra
// sobre CMS aqui (as regras de CMS vivem em fichaTecnicaLogic.ts).
// ---------------------------------------------------------------------------

export interface LimitesRTIQLinguica {
  umidadeMax: number; // %
  gorduraMax: number; // %
  proteinaMin: number; // %
  calcioBaseSecaMax: number; // % (base seca)
}

export const LIMITES_RTIQ_LINGUICA: Record<'frescal' | 'cozida' | 'dessecada', LimitesRTIQLinguica> = {
  frescal: { umidadeMax: 70, gorduraMax: 30, proteinaMin: 12, calcioBaseSecaMax: 0.1 },
  cozida: { umidadeMax: 60, gorduraMax: 35, proteinaMin: 14, calcioBaseSecaMax: 0.3 },
  dessecada: { umidadeMax: 55, gorduraMax: 30, proteinaMin: 15, calcioBaseSecaMax: 0.1 },
};

// ---------------------------------------------------------------------------
// Composição dos 6 ingredientes da receita de referência (§29) —
// fonte padrão TBCA 7.3 (USP/FoRC, 2025), conferida em 10/12/2026;
// TACO/UNICAMP 4ª ed. (2011) só onde a TBCA não cobre (pernil).
// Valores por 100 g de parte comestível. "Tr" (traço) e "NA" (não
// analisado) viram null — nunca 0 inventado — exceto sal e água
// (zeros por definição, ver abaixo).
//
// NOTAS POR INGREDIENTE (registrar, não inventar):
//   - pernil (TACO #436): gorduras trans não informadas na Tabela 2
//     (células em branco) → null; fibra "NA" → null. TBCA 7.3 sem
//     entrada específica p/ pernil cru — TACO mantida.
//   - toucinho (TBCA BRC0169F): carboidrato 1,64 e trans 0,21 —
//     ausentes na TACO; açúcares totais não informados → null.
//   - alho (TBCA BRC0010B): carboidrato = "Total carbohydrates"
//     (25,8 = disponíveis 22,6 + fibra 3,19); açúcares totais não
//     informados → null.
//   - sal (TBCA BRC0018L): carb/proteína/lipídeos/fibra "NA" na
//     TBCA. Zeros por definição química (NaCl puro não tem energia,
//     proteína, gordura, carboidrato nem fibra): energia,
//     carboidratos, açúcares, proteínas, gorduras e fibra = 0.
//     Corrobora a ficha PNAE (sal refinado: energia 0, sódio
//     39.944 mg/100 g).
//   - pimenta-do-reino (TBCA BRC0797B): NÃO consta na TACO 4ª ed.
//     (só aparece em receitas). Entrada TBCA é o grão ("grain",
//     dado importado) — não há pimenta moída na TBCA.
//   - água (TBCA BRC0170H): zeros por definição (H2O pura):
//     umidade 100, energia/macros/sódio 0; cálcio 0,00 na TBCA.
// ---------------------------------------------------------------------------

export interface ComposicaoIngredienteReferencia {
  nome: string;
  codigoTabela: string; // código da tabela (TACO #nº ou TBCA BRCxxxx)
  fonte: 'taco' | 'tbca';
  versaoTabela: string;
  nutricao: NutricaoPor100g;
  obs: string;
}

export const COMPOSICAO_REFERENCIA: ComposicaoIngredienteReferencia[] = [
  {
    nome: 'Pernil suíno, cru',
    codigoTabela: 'TACO #436 — Porco, pernil, cru',
    fonte: 'taco',
    versaoTabela: 'TACO 4ª ed. (NEPA/UNICAMP, 2011), Tabelas 1 e 2',
    nutricao: {
      energiaKcal: 186,
      carboidratos: 0,
      acucaresTotais: 0,
      acucaresAdicionados: 0,
      proteinas: 20.1,
      gordurasTotais: 11.1,
      gordurasSaturadas: 4.2,
      gordurasTrans: null,
      fibras: null,
      sodio: 102,
      umidade: 67.1,
      calcio: 13,
    },
    obs: 'TBCA 7.3 conferida em 10/12/2026: sem entrada específica p/ pernil suíno cru (só a média de cortes BRC0154F e outros cortes) — mantida a TACO #436; a média não foi usada, pois é outro alimento. Gorduras trans não informadas na Tabela 2 (células em branco); fibra "NA" na Tabela 1.',
  },
  {
    nome: 'Toucinho suíno, cru',
    codigoTabela: 'TBCA BRC0169F — Meat, pork, bacon, raw, Brazil',
    fonte: 'tbca',
    versaoTabela: 'TBCA 7.3, USP/FoRC, 2025',
    nutricao: {
      energiaKcal: 599,
      carboidratos: 1.64,
      acucaresTotais: null,
      acucaresAdicionados: null,
      proteinas: 9.76,
      gordurasTotais: 61.5,
      gordurasSaturadas: 21.5,
      gordurasTrans: 0.21,
      fibras: 0,
      sodio: 49.6,
      umidade: 26.0,
      calcio: 2.39,
    },
    obs: 'TBCA 7.3 (BRC0169F), conferida em 10/12/2026 — diverge da TACO #444 em quase tudo (energia 599 vs 593; proteína 9,76 vs 11,5; lipídeos 61,5 vs 60,3; saturadas 21,5 vs 17,7; trans 0,21 vs ausente; carboidrato 1,64 vs 0). Açúcares totais não informados; "Added sugar" NA. Ressalva: valores da página de medidas caseiras da TBCA (cópia consultada em 10/12/2026; a página estatística não carregou).',
  },
  {
    nome: 'Sal',
    codigoTabela: 'TBCA BRC0018L — Salt, coarse, Brazil',
    fonte: 'tbca',
    versaoTabela: 'TBCA 7.3, USP/FoRC, 2025',
    nutricao: {
      energiaKcal: 0,
      carboidratos: 0,
      acucaresTotais: 0,
      acucaresAdicionados: 0,
      proteinas: 0,
      gordurasTotais: 0,
      gordurasSaturadas: 0,
      gordurasTrans: 0,
      fibras: 0,
      sodio: 39943,
      umidade: 0.41,
      calcio: 23.9,
    },
    obs: 'TBCA 7.3 (BRC0018L), conferida em 10/12/2026 — umidade 0,41 (TACO: 0,4) e cálcio 23,9 (TACO: NA/null). Carb/proteína/lipídeos/fibra "NA" na TBCA; zeros por definição química (NaCl puro).',
  },
  {
    nome: 'Alho, cru',
    codigoTabela: 'TBCA BRC0010B — Garlic, raw, Brazil',
    fonte: 'tbca',
    versaoTabela: 'TBCA 7.3, USP/FoRC, 2025',
    nutricao: {
      energiaKcal: 121,
      carboidratos: 25.8,
      acucaresTotais: null,
      acucaresAdicionados: 0,
      proteinas: 5.7,
      gordurasTotais: 0.2,
      gordurasSaturadas: 0.04,
      gordurasTrans: 0,
      fibras: 3.19,
      sodio: 5.43,
      umidade: 67.1,
      calcio: 13.7,
    },
    obs: 'TBCA 7.3 (BRC0010B), conferida em 10/12/2026 — diverge da TACO #82 em quase tudo (energia 121 vs 113; carboidrato 25,8 vs 23,9; proteína 5,70 vs 7,0; fibra 3,19 vs 4,3; cálcio 13,7 vs 14; sódio 5,43 vs 5; saturadas 0,04 e trans 0,00, ausentes na TACO). Carboidrato = "Total carbohydrates" (25,8 = disponíveis 22,6 + fibra 3,19). Açúcares totais não informados.',
  },
  {
    nome: 'Pimenta-do-reino',
    codigoTabela: 'TBCA BRC0797B — Pepper, black, grain, Brazil (Piper nigrum)',
    fonte: 'tbca',
    versaoTabela: 'TBCA 7.3, USP/FoRC, 2025',
    nutricao: {
      energiaKcal: 298,
      carboidratos: 69.4,
      acucaresTotais: null,
      acucaresAdicionados: 0,
      proteinas: 10.4,
      gordurasTotais: 3.26,
      gordurasSaturadas: 1.33,
      gordurasTrans: 0,
      fibras: 25.3,
      sodio: 20,
      umidade: 12.5,
      calcio: 443,
    },
    obs: 'TBCA 7.3 (BRC0797B), conferida em 10/12/2026 — ausente na TACO 4ª ed.; agora com valores. A entrada é pimenta-do-reino em GRÃO ("grain", dado importado), não moída — a TBCA não tem entrada de pimenta moída; a composição do grão é a referência usada. Açúcares totais não informados; "Added sugar" 0,00.',
  },
  {
    nome: 'Água / gelo',
    codigoTabela: 'TBCA BRC0170H — Beverage, water (for calculation in NutriReceitas)',
    fonte: 'tbca',
    versaoTabela: 'TBCA 7.3, USP/FoRC, 2025',
    nutricao: {
      energiaKcal: 0,
      carboidratos: 0,
      acucaresTotais: 0,
      acucaresAdicionados: 0,
      proteinas: 0,
      gordurasTotais: 0,
      gordurasSaturadas: 0,
      gordurasTrans: 0,
      fibras: 0,
      sodio: 0,
      umidade: 100,
      calcio: 0,
    },
    obs: 'TBCA 7.3 (BRC0170H), conferida em 10/12/2026 — idêntica aos zeros por definição (H2O pura), exceto o cálcio: 0,00 na TBCA (era null na TACO).',
  },
];
