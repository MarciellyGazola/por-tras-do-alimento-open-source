import type {
  ProdutoPadrao,
  ProdutoPadraoCategoria,
} from '../types/domain';

/**
 * Onda §91 — catálogo nível 3 + RTIQ.
 *
 * O §60 entregou 173 denominações-padrão (145 nível 1, 28 nível 2).
 * O nível 3 NÃO inventa parâmetro: é a camada de leitura que, para
 * cada linha, declara (a) qual é o RTIQ aplicável e se ele está
 * confirmado em fonte oficial ou em quarentena, (b) a regra de
 * jurisdição (SIF/SIE/SIM) que decide onde esse RTIQ pode ser
 * cobrado, e (c) os temas de PAC ligados à categoria/processo.
 *
 * Base conferida em fonte oficial em 2026-12-11:
 * - RIISPOA (Decreto nº 9.013/2017), art. 273: o MAPA estabelece
 *   RTIQ para os produtos de origem animal; o parágrafo único diz
 *   que o RTIQ contempla definição, tecnologia de obtenção,
 *   ingredientes autorizados e, no que couber, parâmetros
 *   microbiológicos, físico-químicos e requisitos de rotulagem.
 * - RIISPOA, art. 74: o estabelecimento dispõe de programas de
 *   autocontrole (PAC) desenvolvidos, implantados, mantidos,
 *   monitorados e verificados por ele mesmo, incluindo, quando
 *   aplicável, BPF, PPHO e APPCC.
 * - Lei nº 7.889/1989 (altera a Lei nº 1.283/1950), art. 4º: a
 *   competência segue o âmbito de comércio — MAPA (SIF) no
 *   interestadual/internacional, estado (SIE) no intermunicipal,
 *   município (SIM) no comércio só municipal.
 *
 * Quarentena normativa (regra do relay): linha conferida em espelho,
 * só-definição (nível 2), definição em portaria sem RTIQ de
 * parâmetros confirmado ou norma em revisão NÃO vira fato cobrado —
 * aparece como "a conferir" com o motivo.
 */

export const CATALOGO_NIVEL3_FONTES = {
  riispoa273:
    'RIISPOA (Decreto nº 9.013/2017), art. 273 — RTIQ estabelecido pelo MAPA',
  riispoa74:
    'RIISPOA (Decreto nº 9.013/2017), art. 74 — programas de autocontrole (PAC), incl. BPF/PPHO/APPCC quando aplicável',
  lei7889:
    'Lei nº 7.889/1989, art. 4º — competência por âmbito de comércio (SIF/SIE/SIM)',
  verificadoEm: '2026-12-11',
} as const;

/**
 * Temas de PAC por categoria. Vocabulário idêntico ao `pacTemas` das
 * fichas de perigos (§65/§90) para o vínculo catálogo↔PAC↔perigo
 * fechar sem tradução. É sugestão de ligação por categoria/processo,
 * não exigência legal por produto: quem decide o PAC do cliente é a
 * RT, conforme jurisdição e processo real.
 */
export const PAC_TEMAS_POR_CATEGORIA: Record<
  ProdutoPadraoCategoria,
  string[]
> = {
  carnes: [
    'Controle de Matéria-Prima e Embalagens',
    'Qualificação de fornecedores',
    'PPHO',
    'Controle de Temperaturas',
    'Formulação e aditivos',
    'Controle de Fraudes',
    'Testes Microbiológicos e Físico-Químicos',
    'Rotulagem',
    'Rastreabilidade e Recall',
    'APPCC e processo',
  ],
  leite: [
    'Controle de Matéria-Prima e Embalagens',
    'Qualificação de fornecedores',
    'PPHO',
    'Controle de Temperaturas',
    'Testes Microbiológicos e Físico-Químicos',
    'Controle de Fraudes',
    'Rotulagem',
    'Rastreabilidade e Recall',
    'APPCC e processo',
  ],
  ovos: [
    'Controle de Matéria-Prima e Embalagens',
    'Qualificação de fornecedores',
    'PPHO',
    'Controle de Temperaturas',
    'Testes Microbiológicos e Físico-Químicos',
    'Gestão de alergênicos',
    'Rotulagem',
    'Rastreabilidade e Recall',
  ],
  pescado: [
    'Controle de Matéria-Prima e Embalagens',
    'Qualificação de fornecedores',
    'PPHO',
    'Controle de Temperaturas',
    'Testes Microbiológicos e Físico-Químicos',
    'Controle de Fraudes',
    'Rotulagem',
    'Rastreabilidade e Recall',
    'APPCC e processo',
  ],
  mel_apicolas: [
    'Boas práticas agropecuárias/apícolas',
    'Qualificação de fornecedores',
    'Controle de Matéria-Prima e Embalagens',
    'PPHO',
    'Controle de Fraudes',
    'Testes Microbiológicos e Físico-Químicos',
    'Rotulagem',
    'Rastreabilidade e Recall',
  ],
};

export type RtiqStatusNivel3 =
  | 'confirmado'
  | 'quarentena'
  | 'sem-rtiq-parametros';

export interface RtiqAplicavelNivel3 {
  status: RtiqStatusNivel3;
  /** Norma do RTIQ/definição já curada no §60 (nunca inventada aqui). */
  normaRef: string;
  artigoRef: string;
  fonteUrl: string;
  fonteOficial: boolean;
  /** Por que está confirmado ou em quarentena — texto para a RT. */
  motivo: string;
}

export type JurisdicaoEsferaNivel3 =
  | 'federal-mapa'
  | 'estadual'
  | 'municipal'
  | 'vigilancia-sanitaria'
  | 'multipla';

/**
 * Rótulo da esfera normativa do RTIQ de referência (§93, relay
 * Gemini). NULL/ausente = "A conferir" — nunca "Conforme" nem
 * "Não se aplica": ausência de curadoria não é conformidade.
 */
export function rotuloJurisdicaoEsfera(
  esfera: JurisdicaoEsferaNivel3 | null | undefined
): string {
  switch (esfera) {
    case 'federal-mapa':
      return 'Federal (MAPA/SIF) — referência';
    case 'estadual':
      return 'Estadual (SIE) — referência';
    case 'municipal':
      return 'Municipal (SIM) — referência';
    case 'vigilancia-sanitaria':
      return 'Vigilância sanitária — referência';
    case 'multipla':
      return 'Múltiplas esferas — conferir a do cliente';
    default:
      return 'A conferir';
  }
}

export interface JurisdicaoNivel3 {
  /**
   * Esfera normativa do RTIQ de referência; null = não curado
   * (UI: "A conferir"). Não é o serviço de inspeção do cliente.
   */
  esfera: JurisdicaoEsferaNivel3 | null;
  regra: string;
  /** Sempre verdadeiro: RTIQ do MAPA não se impõe a SIM sem equivalência. */
  conferirNormaLocal: boolean;
  observacao: string;
}

export interface ProdutoPadraoNivel3 {
  produtoPadraoId: string;
  rtiq: RtiqAplicavelNivel3;
  jurisdicao: JurisdicaoNivel3;
  pacTemas: string[];
  /** true quando algo da linha está "a conferir" (quarentena). */
  emQuarentena: boolean;
}

function rtiqDoProduto(p: ProdutoPadrao): RtiqAplicavelNivel3 {
  const base = {
    normaRef: p.normaRef,
    artigoRef: p.artigoRef,
    fonteUrl: p.fonteUrl,
    fonteOficial: p.fonteOficial,
  };
  if (p.status === 'revogada') {
    return {
      ...base,
      status: 'quarentena',
      motivo: 'Padrão revogado — não cobrar; conferir o substituto vigente.',
    };
  }
  if (p.nivel === 2) {
    return {
      ...base,
      status: 'sem-rtiq-parametros',
      motivo:
        'Nível 2: só definição, sem RTIQ de parâmetros confirmado — parâmetro físico-químico/microbiológico a conferir na fonte oficial antes de cobrar.',
    };
  }
  if (p.fonteTipo !== 'rtiq') {
    return {
      ...base,
      status: 'quarentena',
      motivo:
        'Definição em portaria/RIISPOA sem RTIQ de parâmetros confirmado nesta linha — conferir se há RTIQ específico vigente antes de cobrar parâmetro.',
    };
  }
  if (!p.fonteOficial) {
    return {
      ...base,
      status: 'quarentena',
      motivo:
        'RTIQ identificado, mas referência conferida em espelho — conferir na fonte oficial (DOU/MAPA) antes de cobrar.',
    };
  }
  if (p.revisaoEmTramitacao) {
    return {
      ...base,
      status: 'quarentena',
      motivo:
        'RTIQ em revisão em tramitação — cobrar pelo texto vigente e acompanhar a publicação da revisão.',
    };
  }
  return {
    ...base,
    status: 'confirmado',
    motivo:
      'RTIQ aplicável conferido em fonte oficial na curadoria do catálogo (§60).',
  };
}

function jurisdicaoDoProduto(p: ProdutoPadrao): JurisdicaoNivel3 {
  const isento = p.isentoRegistro427b
    ? ' Linha isenta de registro pelo art. 427-B do RIISPOA — isenção de registro não é isenção de inspeção nem de padrão.'
    : '';
  return {
    esfera: null,
    regra:
      'RTIQ do MAPA é a referência federal (SIF). SIE e SIM seguem a competência por âmbito de comércio (Lei nº 7.889/1989, art. 4º): intermunicipal = estado, só municipal = município.',
    conferirNormaLocal: true,
    observacao:
      `Não impor regra SIF/DIPOA a estabelecimento SIM/SIE sem equivalência (SISBI-POA) ou adoção na norma local — conferir a legislação do serviço de inspeção do cliente antes de cobrar.${isento}`,
  };
}

/** Enriquece uma linha do catálogo com a camada nível 3 (§91). */
export function enriquecerProdutoPadraoNivel3(
  p: ProdutoPadrao
): ProdutoPadraoNivel3 {
  const rtiq = rtiqDoProduto(p);
  return {
    produtoPadraoId: p.id,
    rtiq,
    jurisdicao: jurisdicaoDoProduto(p),
    pacTemas: [...PAC_TEMAS_POR_CATEGORIA[p.categoria]],
    emQuarentena: rtiq.status !== 'confirmado',
  };
}

export interface ResumoCatalogoNivel3 {
  total: number;
  rtiqConfirmado: number;
  quarentena: number;
  semRtiqParametros: number;
  porCategoria: Record<
    ProdutoPadraoCategoria,
    { total: number; confirmado: number; quarentena: number }
  >;
}

/** Contagens honestas do nível 3 para o cabeçalho do catálogo. */
export function resumoCatalogoNivel3(
  catalogo: ProdutoPadrao[]
): ResumoCatalogoNivel3 {
  const porCategoria = Object.fromEntries(
    (Object.keys(PAC_TEMAS_POR_CATEGORIA) as ProdutoPadraoCategoria[]).map(
      (c) => [c, { total: 0, confirmado: 0, quarentena: 0 }]
    )
  ) as ResumoCatalogoNivel3['porCategoria'];
  const resumo: ResumoCatalogoNivel3 = {
    total: catalogo.length,
    rtiqConfirmado: 0,
    quarentena: 0,
    semRtiqParametros: 0,
    porCategoria,
  };
  for (const p of catalogo) {
    const n3 = enriquecerProdutoPadraoNivel3(p);
    const cat = porCategoria[p.categoria];
    cat.total += 1;
    if (n3.rtiq.status === 'confirmado') {
      resumo.rtiqConfirmado += 1;
      cat.confirmado += 1;
    } else {
      resumo.quarentena += 1;
      cat.quarentena += 1;
      if (n3.rtiq.status === 'sem-rtiq-parametros') {
        resumo.semRtiqParametros += 1;
      }
    }
  }
  return resumo;
}
