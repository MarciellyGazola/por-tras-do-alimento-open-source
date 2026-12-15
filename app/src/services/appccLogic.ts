// §89 — APPCC completo + plano de amostragem IN 161/2022.
//
// Objeto APPCC na coleção tipada de operação (tipo `estudo-appcc`,
// migração 048): equipe, descrição do produto/uso pretendido,
// fluxograma ligado ao §72 (modelo de variante + etapas confirmadas
// in loco), perigos por etapa com decisão PCC/PPRO pela árvore de
// decisão, limites críticos COM fonte, monitoramento, ação corretiva,
// verificação e registros. Documento gerado é rascunho da RT —
// [preencher] onde falta dado, nunca valor presumido.
//
// Plano de amostragem (tipo `plano-amostragem`): recorte das
// categorias da IN ANVISA nº 161/2022 (Anexo I + Anexo II Listeria)
// relevantes aos clientes da RT (carnes, pescado, ovos, leite,
// refeições/semielaborados), conferido 2026-12-11 no texto da norma
// (DOU 06/07/2022, vigência 01/09/2022; categorias 5/6 já com a
// alteração da IN nº 313/2024 — ex.: Salmonella em suína crua c=1,
// Anexo IV revogado). Quarentena: categoria fora do recorte ou
// produto não categorizado = conferir no texto oficial vigente
// (similaridade de natureza/processo, art. 3º, I) antes de cobrar;
// RTIQ/ norma do serviço de inspeção pode coexistir — o laudo deve
// dizer qual norma foi usada. Fórmula infantil fora do escopo.
//
// APPCC: princípios Codex (CXG 1-1969, rev. 2022) em palavras
// próprias; nenhuma exigência de esquema privado reproduzida.
// Jurisdição: APPCC é método de autocontrole — o que é exigido
// (plano formal × PACs) depende de SIF/SIE/SIM/vigilância do cliente.

import { dadoTexto } from './operacaoLogic';

export const FONTE_IN161 =
  'IN ANVISA nº 161/2022 (DOU 06/07/2022; vigência 01/09/2022), com IN nº 313/2024 nas categorias 5/6 — conferido 2026-12-11';
export const FONTE_IN161_URL =
  'https://www.in.gov.br/en/web/dou/-/instrucao-normativa-in-n-161-de-1-de-julho-de-2022-413366880';

// ===========================================================================
// 1. Árvore de decisão PCC/PPRO (por perigo × etapa)
// ===========================================================================

export interface RespostasArvoreDecisao {
  /** Q1: existem medidas de controle para o perigo nesta etapa? */
  medidasControle: boolean;
  /** Q2: a etapa é desenhada para eliminar/reduzir o perigo a nível aceitável? */
  etapaElimina: boolean;
  /** Q3: contaminação pode ocorrer/aumentar acima do aceitável nesta etapa? */
  podeExceder: boolean;
  /** Q4: etapa posterior elimina/reduz o perigo a nível aceitável? */
  etapaPosteriorElimina: boolean;
}

export type DecisaoEtapa = 'PCC' | 'PPRO' | 'controle-geral' | 'revisar-processo';

export interface ResultadoDecisao {
  decisao: DecisaoEtapa;
  justificativa: string;
}

/**
 * Árvore clássica de 4 perguntas. Sem medida de controle e com risco
 * de exceder = revisar processo/produto (não nasce PCC no papel).
 * Controle importante mas sem limite crítico mensurável em tempo real
 * = PPRO (programa de pré-requisito operacional, monitorado por PAC).
 */
export function decidirPccPpro(r: RespostasArvoreDecisao): ResultadoDecisao {
  if (!r.medidasControle) {
    return r.podeExceder
      ? { decisao: 'revisar-processo', justificativa: 'Sem medida de controle e o perigo pode exceder o aceitável: modificar etapa/processo/produto antes de classificar.' }
      : { decisao: 'controle-geral', justificativa: 'Sem medida específica nesta etapa e sem risco de exceder: controle geral (BPF/PAC).' };
  }
  if (r.etapaElimina) {
    return { decisao: 'PCC', justificativa: 'Etapa desenhada para eliminar/reduzir o perigo a nível aceitável.' };
  }
  if (!r.podeExceder) {
    return { decisao: 'PPRO', justificativa: 'Há controle, mas a contaminação não tende a exceder o aceitável nesta etapa: monitorar como PPRO/PAC.' };
  }
  if (r.etapaPosteriorElimina) {
    return { decisao: 'PPRO', justificativa: 'Etapa posterior elimina/reduz o perigo: aqui é PPRO; o PCC fica na etapa posterior.' };
  }
  return { decisao: 'PCC', justificativa: 'Perigo pode exceder o aceitável e nenhuma etapa posterior elimina: PCC nesta etapa.' };
}

// ===========================================================================
// 2. Estudo APPCC — estrutura, completude e documento
// ===========================================================================

export interface EtapaAppcc {
  etapa: string;
  perigo: string;
  categoriaPerigo: 'biologico' | 'quimico' | 'fisico' | 'alergenico' | '';
  medidaControle: string;
  decisao: DecisaoEtapa | '';
  limiteCritico: string;
  /** Fonte do limite (norma/artigo ou validação) — sem fonte, quarentena. */
  fonteLimite: string;
  monitoramento: string; // o quê, como, frequência, quem
  acaoCorretiva: string;
  verificacao: string;
  registro: string;
}

/**
 * Uma etapa por linha, campos separados por " | ":
 * etapa | perigo | decisão(PCC/PPRO) | limite crítico | fonte do limite |
 * monitoramento | ação corretiva | verificação | registro
 * Medida de controle entra no perigo com "→" ou em linha própria do estudo.
 */
export function parseEtapasAppcc(texto: string): EtapaAppcc[] {
  return texto
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((linha) => {
      const p = linha.split('|').map((s) => s.trim());
      const dec = (p[2] ?? '').toUpperCase();
      return {
        etapa: p[0] ?? '',
        perigo: p[1] ?? '',
        categoriaPerigo: '',
        medidaControle: '',
        decisao: dec === 'PCC' ? 'PCC' : dec === 'PPRO' ? 'PPRO' : '',
        limiteCritico: p[3] ?? '',
        fonteLimite: p[4] ?? '',
        monitoramento: p[5] ?? '',
        acaoCorretiva: p[6] ?? '',
        verificacao: p[7] ?? '',
        registro: p[8] ?? '',
      } satisfies EtapaAppcc;
    });
}

export function etapasParaTexto(etapas: EtapaAppcc[]): string {
  return etapas
    .map((e) =>
      [e.etapa, e.perigo, e.decisao, e.limiteCritico, e.fonteLimite, e.monitoramento, e.acaoCorretiva, e.verificacao, e.registro].join(' | '),
    )
    .join('\n');
}

export interface AvaliacaoAppcc {
  secoes: Array<{ id: string; titulo: string; ok: boolean; faltando: string }>;
  pct: number;
  pccs: number;
  ppros: number;
  /** PCC sem limite/fonte/monitoramento/ação — trava de quarentena. */
  problemas: string[];
}

const SECOES: Array<[string, string, string]> = [
  ['equipe', 'Equipe APPCC (nomes/funções, sem CPF)', 'equipe'],
  ['produto', 'Descrição do produto', 'descricaoProduto'],
  ['uso', 'Uso pretendido e público (incl. vulneráveis)', 'usoPretendido'],
  ['fluxograma', 'Fluxograma ligado (§72) e confirmado in loco', 'fluxogramaModelo'],
  ['etapas', 'Perigos por etapa com decisão PCC/PPRO', 'etapasTexto'],
  ['verificacao', 'Verificação do plano (revisão, calibração, análises)', 'verificacaoPlano'],
  ['registros', 'Registros e arquivamento (prazo)', 'registrosPlano'],
];

export function avaliarEstudoAppcc(dados: Record<string, unknown>): AvaliacaoAppcc {
  const secoes = SECOES.map(([id, titulo, chave]) => {
    const ok = Boolean(dadoTexto(dados, chave));
    return { id, titulo, ok, faltando: ok ? '' : titulo };
  });
  const etapas = parseEtapasAppcc(dadoTexto(dados, 'etapasTexto') ?? '');
  const problemas: string[] = [];
  for (const e of etapas) {
    if (!e.etapa || !e.perigo) problemas.push(`Linha incompleta: "${e.etapa || e.perigo || '(vazia)'}" precisa de etapa e perigo.`);
    if (e.decisao === 'PCC') {
      if (!e.limiteCritico) problemas.push(`PCC ${e.etapa}: sem limite crítico.`);
      if (e.limiteCritico && !e.fonteLimite)
        problemas.push(`PCC ${e.etapa}: limite sem fonte — quarentena normativa, não cobrar sem norma/validação.`);
      if (!e.monitoramento) problemas.push(`PCC ${e.etapa}: sem monitoramento (o quê/como/frequência/quem).`);
      if (!e.acaoCorretiva) problemas.push(`PCC ${e.etapa}: sem ação corretiva.`);
    }
  }
  const okCount = secoes.filter((s) => s.ok).length;
  return {
    secoes,
    pct: Math.round((okCount / secoes.length) * 100),
    pccs: etapas.filter((e) => e.decisao === 'PCC').length,
    ppros: etapas.filter((e) => e.decisao === 'PPRO').length,
    problemas,
  };
}

/** Documento do estudo (rascunho da RT; [preencher] onde falta). */
export function documentoEstudoAppcc(
  titulo: string,
  dados: Record<string, unknown>,
): string {
  const g = (k: string, rotulo: string) => dadoTexto(dados, k) ?? `[preencher: ${rotulo}]`;
  const etapas = parseEtapasAppcc(dadoTexto(dados, 'etapasTexto') ?? '');
  const linhas = etapas.length
    ? etapas
        .map(
          (e, i) =>
            `${i + 1}. ${e.etapa} — perigo: ${e.perigo} — decisão: ${e.decisao || '[preencher: PCC/PPRO pela árvore de decisão]'}` +
            (e.decisao === 'PCC'
              ? `\n   Limite crítico: ${e.limiteCritico || '[preencher]'} (fonte: ${e.fonteLimite || '[preencher: norma/validação — sem fonte não se cobra]'})` +
                `\n   Monitoramento: ${e.monitoramento || '[preencher: o quê/como/frequência/quem]'}` +
                `\n   Ação corretiva: ${e.acaoCorretiva || '[preencher]'} · Verificação: ${e.verificacao || '[preencher]'} · Registro: ${e.registro || '[preencher]'}`
              : `\n   Controle: ${e.monitoramento || '[preencher: PAC/PPRO que monitora]'} · Registro: ${e.registro || '[preencher]'}`),
        )
        .join('\n')
    : '[preencher: perigos por etapa]';
  return [
    `ESTUDO APPCC — ${titulo}`,
    `Produto: ${g('produtoNome', 'produto')} · Jurisdição: ${g('jurisdicao', 'SIF/SIE/SIM/vigilância — o exigido depende dela')}`,
    `Responsável técnico: {{responsavel_tecnico}} — {{crmv}} · Data: {{data}} · Versão: ${g('versao', 'versão/revisão')}`,
    '',
    '1. EQUIPE APPCC',
    g('equipe', 'nomes e funções (sem CPF)'),
    '',
    '2. DESCRIÇÃO DO PRODUTO',
    g('descricaoProduto', 'composição, processo, embalagem, validade, conservação'),
    '',
    '3. USO PRETENDIDO',
    g('usoPretendido', 'uso, preparo pelo consumidor e público vulnerável'),
    '',
    '4. FLUXOGRAMA',
    `Modelo/variante (§72): ${g('fluxogramaModelo', 'variante do segmento')} · Confirmado in loco em: ${g('fluxogramaConfirmadoEm', 'data da confirmação no chão de fábrica')}`,
    '',
    '5. PERIGOS POR ETAPA, PCC/PPRO, LIMITES, MONITORAMENTO E AÇÃO CORRETIVA',
    linhas,
    '',
    '6. VERIFICAÇÃO DO PLANO',
    g('verificacaoPlano', 'revisão do plano, calibração, análises de verificação e frequência'),
    '',
    '7. REGISTROS E ARQUIVAMENTO',
    g('registrosPlano', 'quais registros, onde ficam e por quanto tempo'),
    '',
    'Nota: rascunho de autocontrole da RT. Limite crítico só vale com a fonte citada; exigência formal de plano APPCC × PACs se confere na jurisdição do estabelecimento.',
  ].join('\n');
}

// ===========================================================================
// 3. Plano de amostragem IN 161/2022 — recorte conferido
// ===========================================================================

export interface ParametroAmostragem {
  parametro: string;
  n: number;
  c: number;
  /** m como texto da norma ("Aus", "10", "5×10²", "<10"…). */
  m: string;
  /** M como texto; "—" em plano de duas classes. */
  M: string;
  /** Valores numéricos p/ avaliador (null = ausência/qualitativo). */
  mNum: number | null;
  MNum: number | null;
}

export interface CategoriaAmostragem {
  id: string;
  /** Ex.: "6c · Embutidos crus (linguiças frescais)". */
  titulo: string;
  anexo: 'I' | 'II';
  parametros: ParametroAmostragem[];
  nota?: string;
}

const p = (
  parametro: string,
  n: number,
  c: number,
  m: string,
  M: string,
  mNum: number | null = null,
  MNum: number | null = null,
): ParametroAmostragem => ({ parametro, n, c, m, M, mNum, MNum });

const aus = (parametro: string, n: number, c = 0) => p(parametro, n, c, 'Aus', '—');
const histamina = (limite: string) =>
  p(`Histamina (mg/kg) — só peixes com alto teor de histidina (famílias listadas): ${limite}`, 9, 0, limite, '—');

export const CATEGORIAS_AMOSTRAGEM: CategoriaAmostragem[] = [
  { id: '5a', anexo: 'I', titulo: '5a · Carne de aves crua/miúdos, temperada ou não, refrigerada/congelada', parametros: [
    aus('Salmonella Enteritidis/25g', 5), aus('Salmonella Typhimurium/25g', 5),
    p('Escherichia coli/g', 5, 3, '5×10²', '5×10³', 500, 5000),
    p('Aeróbios mesófilos/g (exceto miúdos)', 5, 3, '10⁵', '10⁶', 100000, 1000000),
    p('Aeróbios mesófilos/g (só miúdos)', 5, 3, '5×10⁵', '5×10⁶', 500000, 5000000),
  ], nota: 'Salmonela monofásica em 5a/5b conta como Typhimurium (art. 3º, III).' },
  { id: '5b', anexo: 'I', titulo: '5b · Moída/picada de aves crua (hambúrguer, almôndega, linguiça frescal de aves)', parametros: [
    aus('Salmonella Enteritidis/25g', 5), aus('Salmonella Typhimurium/25g', 5),
    p('Escherichia coli/g', 5, 3, '5×10²', '5×10³', 500, 5000),
    p('Aeróbios mesófilos/g', 5, 3, '10⁵', '10⁶', 100000, 1000000),
  ] },
  { id: '5c', anexo: 'I', titulo: '5c · Semielaborados de aves empanados (nuggets, steaks, fingers)', parametros: [
    aus('Salmonella/25g', 5),
    p('Estafilococos coagulase positiva/g', 5, 2, '10²', '10⁴', 100, 10000),
    p('Escherichia coli/g', 5, 3, '5×10', '5×10²', 50, 500),
    p('Aeróbios mesófilos/g', 5, 3, '10⁴', '10⁵', 10000, 100000),
  ] },
  { id: '5d', anexo: 'I', titulo: '5d · Aves cozidas/defumadas/embutidas (mortadela, salsicha, presunto, patê)', parametros: [
    aus('Salmonella/25g', 10),
    p('Clostridium perfringens/g', 5, 1, '10²', '10³', 100, 1000),
    p('Estafilococos coagulase positiva/g', 5, 1, '10²', '10³', 100, 1000),
    p('Escherichia coli/g', 5, 2, '<10', '10²', 10, 100),
  ] },
  { id: '6a', anexo: 'I', titulo: '6a · Carne crua bovina/suína/outras, miúdos, toucinho e pele', parametros: [
    aus('Salmonella/25g — bovina e outras', 5), aus('Salmonella/25g — suína (c=1 pós-IN 313/2024)', 5, 1),
    p('Escherichia coli/g — bovina e outras', 5, 2, '10', '10²', 10, 100),
    p('Escherichia coli/g — suína', 5, 3, '10²', '10³', 100, 1000),
    p('Aeróbios mesófilos/g (exceto miúdos)', 5, 3, '10⁵', '10⁶', 100000, 1000000),
    p('Aeróbios mesófilos/g (só miúdos)', 5, 3, '5×10⁵', '5×10⁶', 500000, 5000000),
  ], nota: 'Produto cárneo misto 5/6: vale a categoria específica menos restritiva (art. 3º, II).' },
  { id: '6b', anexo: 'I', titulo: '6b · Carne moída/moldados crus (hambúrguer, almôndega, quibe)', parametros: [
    aus('Salmonella/25g — bovina e outras', 5), aus('Salmonella/25g — suína (c=1)', 5, 1),
    p('Escherichia coli/g — suína', 5, 3, '10²', '10³', 100, 1000),
    p('Escherichia coli/g — bovina e outras', 5, 2, '10', '10²', 10, 100),
    p('Estafilococos coagulase positiva/g', 5, 2, '10²', '10⁴', 100, 10000),
    p('Aeróbios mesófilos/g', 5, 3, '10⁵', '10⁶', 100000, 1000000),
  ] },
  { id: '6c', anexo: 'I', titulo: '6c · Embutidos crus (linguiças frescais)', parametros: [
    aus('Salmonella/25g — bovina e outras', 5), aus('Salmonella/25g — suína (c=1)', 5, 1),
    p('Escherichia coli/g — suína', 5, 3, '10²', '10³', 100, 1000),
    p('Escherichia coli/g — bovina e outras', 5, 2, '10', '10²', 10, 100),
    p('Aeróbios mesófilos/g', 5, 3, '10⁵', '10⁶', 100000, 1000000),
  ] },
  { id: '6d', anexo: 'I', titulo: '6d · Maturados/dessecados (presunto cru, copa, salame, charque, jerked beef)', parametros: [
    aus('Salmonella/25g', 5),
    p('Estafilococos coagulase positiva/g', 5, 1, '10²', '10³', 100, 1000),
    p('Escherichia coli/g', 5, 2, '<10', '10²', 10, 100),
  ] },
  { id: '6f', anexo: 'I', titulo: '6f · Cozidos/curados/defumados/embutidos (mortadela, salsicha, presunto, patê)', parametros: [
    aus('Salmonella/25g', 10),
    p('Clostridium perfringens/g', 5, 1, '10²', '10³', 100, 1000),
    p('Estafilococos coagulase positiva/g', 5, 1, '10²', '10³', 100, 1000),
    p('Escherichia coli/g', 5, 2, '<10', '10²', 10, 100),
  ] },
  { id: '6g', anexo: 'I', titulo: '6g · Gorduras de origem animal (banha e bacon)', parametros: [
    aus('Salmonella/25g', 5),
    p('Estafilococos coagulase positiva/g', 5, 1, '5×10²', '3×10³', 500, 3000),
    p('Escherichia coli/g', 5, 2, '<10', '10²', 10, 100),
  ] },
  { id: '7a', anexo: 'I', titulo: '7a · Pescado cru (peixe, crustáceo, molusco, miúdos) fresco/resfriado/congelado', parametros: [
    histamina('média da amostra composta (9 un.) ≤100; nenhuma unidade >200'),
    aus('Salmonella/25g', 5),
    p('Estafilococos coagulase positiva/g', 5, 2, '10²', '10³', 100, 1000),
    p('Escherichia coli/g — não consumido cru', 5, 2, '50', '5×10²', 50, 500),
    p('Escherichia coli/g — consumido cru', 5, 2, '10', '10²', 10, 100),
  ], nota: 'Tilápia não é espécie formadora clássica de histamina — parâmetro só nas famílias listadas.' },
  { id: '7c', anexo: 'I', titulo: '7c · Moída/picada de pescado crua (hambúrguer, empanado cru, linguiça crua)', parametros: [
    histamina('média da amostra composta (9 un.) ≤100; nenhuma unidade >200'),
    aus('Salmonella/25g', 5),
    p('Estafilococos coagulase positiva/g', 5, 2, '10²', '10³', 100, 1000),
    p('Escherichia coli/g', 5, 2, '50', '5×10²', 50, 500),
  ] },
  { id: '7d', anexo: 'I', titulo: '7d · Pescado salgado/salgado seco, anchovado ou em salmoura', parametros: [
    histamina('média da amostra composta (9 un.) ≤200; nenhuma unidade >400'),
    aus('Salmonella/25g', 5),
    p('Escherichia coli/g', 5, 2, '<10', '10²', 10, 100),
  ], nota: 'RTIQ MAPA do salgado pode trazer outro número — laudo diz qual norma usou.' },
  { id: '7e', anexo: 'I', titulo: '7e · Semielaborados de pescado (desidratado, defumado, empanado, nuggets)', parametros: [
    histamina('média da amostra composta (9 un.) ≤100; nenhuma unidade >200'),
    aus('Salmonella/25g', 5),
    p('Estafilococos coagulase positiva/g', 5, 2, '10²', '10⁴', 100, 10000),
    p('Escherichia coli/g', 5, 3, '50', '5×10²', 50, 500),
  ] },
  { id: '8a', anexo: 'I', titulo: '8a · Ovo íntegro cru (clara e gema)', parametros: [aus('Salmonella/25g', 5)] },
  { id: '8b', anexo: 'I', titulo: '8b · Gema/clara/mistura/derivados de ovos pasteurizados', parametros: [
    aus('Salmonella/25g', 5),
    p('Enterobacteriaceae/g', 5, 2, '10', '10²', 10, 100),
  ] },
  { id: '9a', anexo: 'I', titulo: '9a · Leite pasteurizado', parametros: [
    p('Enterobacteriaceae/mL', 5, 0, '10', '—', 10, null),
  ], nota: 'RTIQ do leite (IN MAPA 76/2018) coexiste — conferir qual norma o laudo usa.' },
  { id: '9b', anexo: 'I', titulo: '9b · Queijos', parametros: [
    aus('Enterotoxinas estafilocócicas (ng/g)', 5),
    aus('Salmonella/25g', 5),
    p('Estafilococos coagulase positiva/g', 5, 2, '10²', '10³', 100, 1000),
    p('Escherichia coli/g — ralado ou em pó', 5, 2, '10²', '5×10²', 100, 500),
    p('Escherichia coli/g — umidade <46%', 5, 2, '10', '10²', 10, 100),
    p('Escherichia coli/g — umidade ≥46%', 5, 1, '10²', '10³', 100, 1000),
    p('Bolores e leveduras/g — só ralado ou em pó', 5, 2, '5×10²', '5×10³', 500, 5000),
  ], nota: 'Método de enterotoxina: limite de detecção ≤1 ng/g (art. 3º, IV).' },
  { id: '9e', anexo: 'I', titulo: '9e · Lácteos em pó (leite, compostos, soro, concentrados proteicos)', parametros: [
    aus('Enterotoxinas estafilocócicas (ng/g)', 5),
    aus('Salmonella/25g', 10),
    p('Enterobacteriaceae/g', 5, 0, '10', '—', 10, null),
    p('Estafilococos coagulase positiva/g', 5, 1, '10', '10²', 10, 100),
    p('Aeróbios mesófilos/g', 5, 2, '3×10⁴', '10⁵', 30000, 100000),
  ] },
  { id: '21a', anexo: 'I', titulo: '21a · Preparados prontos p/ consumo com emprego de calor', parametros: [
    aus('Salmonella/25g', 5),
    p('Bacillus cereus presuntivo/g — só com cereais/molhos', 5, 1, '10²', '5×10²', 100, 500),
    p('Clostridium perfringens/g — só com carnes', 5, 1, '10²', '5×10²', 100, 500),
    p('Estafilococos coagulase positiva/g', 5, 2, '10²', '10³', 100, 1000),
    p('Escherichia coli/g', 5, 2, '10', '20', 10, 20),
  ] },
  { id: '21b', anexo: 'I', titulo: '21b · Prontos p/ consumo de origem animal sem calor (consumidos crus)', parametros: [
    aus('Salmonella/25g', 5),
    p('Estafilococos coagulase positiva/g', 5, 1, '10²', '10³', 100, 1000),
    p('Escherichia coli/g', 5, 2, '10', '10²', 10, 100),
  ] },
  { id: '22a', anexo: 'I', titulo: '22a · Alimentos semielaborados', parametros: [
    aus('Salmonella/25g', 5),
    p('Bacillus cereus presuntivo/g — só cereais/molhos', 5, 1, '10²', '10³', 100, 1000),
    p('Clostridium perfringens/g — só com carnes', 5, 2, '10²', '10³', 100, 1000),
    p('Estafilococos coagulase positiva/g', 5, 2, '5×10²', '5×10³', 500, 5000),
    p('Escherichia coli/g', 5, 3, '5×10', '5×10²', 50, 500),
    p('Bolores e leveduras/g — só refrigerados', 5, 1, '10²', '10⁴', 100, 10000),
  ] },
  { id: '22b', anexo: 'I', titulo: '22b · Alimentos prontos para o consumo', parametros: [
    aus('Salmonella/25g', 5),
    aus('Enterotoxina estafilocócica (ng/g)', 5),
    p('Bacillus cereus presuntivo/g — só cereais/molhos', 5, 1, '10²', '5×10²', 100, 500),
    p('Clostridium perfringens/g — só com carnes', 5, 1, '10²', '5×10²', 100, 500),
    p('Estafilococos coagulase positiva/g', 5, 2, '10²', '10³', 100, 1000),
    p('Escherichia coli/g', 5, 2, '10', '20', 10, 20),
  ], nota: 'Método de enterotoxina: limite de detecção ≤1 ng/g (art. 3º, IV).' },
  { id: 'anexo2', anexo: 'II', titulo: 'Anexo II · Listeria monocytogenes em prontos para o consumo', parametros: [
    p('Listeria monocytogenes/g ou mL', 5, 0, '10²', '—', 100, null),
  ], nota: 'Exceções de pesquisa regular no art. 4º (validade <5 dias, pH≤4,4, aw≤0,92, mel, pães, chocolate etc.) — conferir antes de cobrar.' },
];

export function categoriaAmostragem(id: string): CategoriaAmostragem | null {
  return CATEGORIAS_AMOSTRAGEM.find((c) => c.id === id) ?? null;
}

export type ResultadoPlano = 'aceitavel' | 'aceitavel-intermediarias' | 'inaceitavel' | 'indicativo';

export interface AvaliacaoPlano {
  resultado: ResultadoPlano;
  leitura: string;
  intermediarias: number;
  acimaM: number;
}

/**
 * Avalia resultados de um parâmetro contra n/c/m/M.
 * `resultados`: números (UFC/g) ou 'presenca'/'ausencia'.
 * n diferente do plano = amostra indicativa (não representativa).
 */
export function avaliarPlanoAmostragem(
  param: ParametroAmostragem,
  resultados: Array<number | 'presenca' | 'ausencia'>,
): AvaliacaoPlano {
  if (resultados.length !== param.n) {
    return {
      resultado: 'indicativo',
      intermediarias: 0,
      acimaM: 0,
      leitura: `Amostra indicativa: plano pede n=${param.n} unidades do mesmo lote; vieram ${resultados.length}. Não decide lote como representativa.`,
    };
  }
  let intermediarias = 0;
  let acimaM = 0;
  for (const r of resultados) {
    if (param.mNum === null) {
      // Qualitativo (Aus): presença conta como intermediária tolerável até c.
      if (r === 'presenca' || (typeof r === 'number' && r > 0)) intermediarias += 1;
      continue;
    }
    const v = typeof r === 'number' ? r : r === 'presenca' ? Infinity : 0;
    if (param.MNum !== null && v > param.MNum) acimaM += 1;
    else if (v > param.mNum) intermediarias += 1;
  }
  if (acimaM > 0) {
    return { resultado: 'inaceitavel', intermediarias, acimaM, leitura: `${acimaM} unidade(s) acima de M (${param.M}) — qualidade inaceitável pelo plano.` };
  }
  if (intermediarias > param.c) {
    return {
      resultado: 'inaceitavel',
      intermediarias,
      acimaM,
      leitura: param.mNum === null
        ? `${intermediarias} presença(s) com c=${param.c} — qualidade inaceitável pelo plano.`
        : `${intermediarias} unidade(s) entre m e M, acima do c=${param.c} tolerado — qualidade inaceitável pelo plano.`,
    };
  }
  if (intermediarias > 0) {
    return { resultado: 'aceitavel-intermediarias', intermediarias, acimaM, leitura: `Aceitável pelo plano, com ${intermediarias} unidade(s) intermediária(s) dentro do c=${param.c} — acompanhar tendência do processo.` };
  }
  return { resultado: 'aceitavel', intermediarias: 0, acimaM: 0, leitura: 'Aceitável pelo plano (todas as unidades ≤ m / ausência).' };
}

/** Documento do plano de amostragem do cliente (rascunho da RT). */
export function documentoPlanoAmostragem(
  titulo: string,
  dados: Record<string, unknown>,
): string {
  const cat = categoriaAmostragem(dadoTexto(dados, 'categoriaId') ?? '');
  const g = (k: string, rotulo: string) => dadoTexto(dados, k) ?? `[preencher: ${rotulo}]`;
  const tabela = cat
    ? cat.parametros
        .map((prm) => `• ${prm.parametro} — n=${prm.n}, c=${prm.c}, m=${prm.m}, M=${prm.M}`)
        .join('\n')
    : '[preencher: categoria da IN 161/2022 — fora do recorte, conferir no texto oficial vigente]';
  return [
    `PLANO DE AMOSTRAGEM MICROBIOLÓGICA — ${titulo}`,
    `Produto: ${g('produtoNome', 'produto')} · Categoria: ${cat ? cat.titulo : g('categoriaTexto', 'categoria IN 161/2022')}`,
    `Responsável técnico: {{responsavel_tecnico}} — {{crmv}} · Data: {{data}}`,
    '',
    `PARÂMETROS (IN ANVISA nº 161/2022, Anexo ${cat?.anexo ?? 'I'})`,
    tabela,
    cat?.nota ? `Nota: ${cat.nota}` : '',
    '',
    `Frequência: ${g('frequencia', 'frequência de coleta (decisão da RT/jurisdição — a IN fixa o plano, não a frequência da empresa)')}`,
    `Laboratório: ${g('laboratorio', 'laboratório e método')} · Coleta: unidades aleatórias do mesmo lote, análise individual.`,
    `Ação se inaceitável: ${g('acaoInaceitavel', 'segregação do lote, investigação, destino e comunicação conforme jurisdição')}`,
    '',
    `Fonte: ${FONTE_IN161}. ${FONTE_IN161_URL}`,
    'Quarentena: produto não categorizado entra por similaridade (art. 3º, I); RTIQ/norma do serviço de inspeção pode coexistir — o laudo deve dizer qual norma foi usada.',
  ]
    .filter((l) => l !== '')
    .join('\n');
}
