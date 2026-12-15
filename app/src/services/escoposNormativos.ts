// Onda §78 (frente B) — escopos normativos com fonte + data.
//
// QUARENTENA NORMATIVA (§78): afirmação de relay (Claude/Gemini) não é
// fonte. Cada nota abaixo foi conferida em fonte oficial (Anvisa,
// MAPA, DOU, EUR-Lex) em 11/12/2026 antes de virar texto do sistema;
// o que não foi conferido fica marcado [confirmar]/a conferir no
// próprio texto, nunca como fato.
//
// Jurisdição sem exceção (inclusive pescado): regra de SIF/DIPOA não
// se impõe a SIM/municipal sem SISBI; rito Anvisa (RDC 655/2022,
// Solicita) não se confunde com rito POA sob SIF (RIISPOA/DIPOA) nem
// com o rito do serviço de inspeção local.

/** Data da conferência das notas deste módulo (fontes oficiais). */
export const ESCOPOS_CONFERIDOS_EM = '11/12/2026';

export interface NotaEscopoNorma {
  /** Escopo de aplicação, em linguagem da RT. */
  escopo: string;
  /** Fonte oficial conferida (nome, sem URL inventada). */
  fonte: string;
  conferidoEm: string;
}

/**
 * Notas de escopo por slug do monitor de normas. Exibidas na tela de
 * Legislação junto da norma — a norma nunca aparece "solta", sem dizer
 * a quem ela se aplica.
 */
export const NOTAS_ESCOPO_NORMA: Record<string, NotaEscopoNorma> = {
  'rdc-anvisa-655-2022': {
    escopo:
      'Rito Anvisa: recolhimento de alimentos e sua comunicação à Anvisa e aos consumidores; relatórios do recolhimento são peticionados no sistema Solicita. Não confundir com o rito de POA sob SIF (RIISPOA/DIPOA) nem com o rito do serviço de inspeção local (SIM/SIE) — o rito local é [confirmar] na norma do serviço.',
    fonte: 'Anvisa — Perguntas e Respostas: Recolhimento de Alimentos; webinar Anvisa de recolhimento (Solicita)',
    conferidoEm: ESCOPOS_CONFERIDOS_EM,
  },
  'in-mapa-9-2009': {
    escopo:
      'Escopo restrito: procedimentos de controle de Listeria monocytogenes em produtos de origem animal PRONTOS PARA O CONSUMO com pH > 4,4, atividade de água (Aw) > 0,92 e cloreto de sódio < 10%, fabricados em estabelecimentos fiscalizados pelo SIF. Não aplicar por esta IN a produto cru, nem a produto fora desses parâmetros, nem impor o programa SIF a SIM/municipal sem SISBI.',
    fonte: 'MAPA — lista oficial de legislação de inspeção de POA; Anuário dos Programas de Controle de Alimentos de Origem Animal do DIPOA — fonte oficial (página/lista), texto integral a conferir',
    conferidoEm: ESCOPOS_CONFERIDOS_EM,
  },
  'portaria-sda-mapa-1485-2025': {
    escopo:
      'Escopo DIPOA/SIF: padrão de nomenclatura, produto padronizado e categoria de POA para fins de registro no DIPOA/SDA (art. 1º); o mesmo padrão é referenciado para cadastro no e-SISBI. Não impor como exigência a estabelecimento sob SIM sem SISBI — nesse caso vale a norma do serviço municipal [confirmar].',
    fonte: 'DOU — Portaria SDA/MAPA nº 1.485, de 17/12/2025; MAPA — página SISBI-POA — fonte oficial (página/lista), texto integral a conferir',
    conferidoEm: ESCOPOS_CONFERIDOS_EM,
  },
  'rdc-anvisa-56-2012': {
    escopo:
      'BPA (bisfenol A): limite de migração específica (LME) de 0,05 mg/kg na lista positiva de monômeros para materiais plásticos em contato com alimentos (RDC 56/2012 c/ RDC 589/2021) — escopo Anvisa/Brasil. A UE é mais rígida: o Regulamento (UE) 2024/3190 proíbe o uso de BPA em materiais em contato com alimentos (com transições próprias); não usar o LME brasileiro para produto destinado à UE.',
    fonte: 'Anvisa — página Bisfenol A; EUR-Lex — Regulamento (UE) 2024/3190',
    conferidoEm: ESCOPOS_CONFERIDOS_EM,
  },
  'rdc-anvisa-589-2021': {
    escopo:
      'BPA (bisfenol A): esta RDC reduziu o LME de migração específica de 0,6 para 0,05 mg/kg (altera a RDC 56/2012, lista positiva de monômeros) — escopo Anvisa/Brasil, materiais plásticos em contato com alimentos. A UE é mais rígida: Regulamento (UE) 2024/3190 proíbe o uso de BPA nesses materiais (transições próprias).',
    fonte: 'Anvisa — página Bisfenol A; EUR-Lex — Regulamento (UE) 2024/3190',
    conferidoEm: ESCOPOS_CONFERIDOS_EM,
  },
};

export function notaEscopoNorma(slug: string): NotaEscopoNorma | null {
  return NOTAS_ESCOPO_NORMA[slug] ?? null;
}

// ---------------------------------------------------------------------------
// Vigência com fonte + data (§78 item 1e)
// ---------------------------------------------------------------------------

/**
 * Rótulo de status do monitor sem afirmar "vigente/fechada" no vazio:
 * com data de conferência registrada, diz quando a fonte foi
 * conferida; sem data, declara a ausência em vez de esconder.
 */
export function rotuloVigencia(
  status: 'vigente' | 'a conferir' | 'revogada',
  verificadaEmISO: string | null
): string {
  const data = verificadaEmISO ? formatarDataBR(verificadaEmISO) : null;
  if (status === 'vigente') {
    return data
      ? `Vigente — fonte conferida em ${data}`
      : 'Vigente — sem data de conferência registrada';
  }
  if (status === 'revogada') {
    return data
      ? `Revogada — fonte conferida em ${data}`
      : 'Revogada — sem data de conferência registrada';
  }
  return 'A conferir';
}

function formatarDataBR(iso: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return null;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

// ---------------------------------------------------------------------------
// Mock recall — ritos separados (§78 item 1a)
// ---------------------------------------------------------------------------

export type RitoRecolhimento = 'anvisa-solicita' | 'poa-sif-riispoa' | 'local-sim-sie' | 'declarar';

export interface RitoRecolhimentoInfo {
  rito: RitoRecolhimento;
  rotulo: string;
  descricao: string;
}

export const RITOS_RECOLHIMENTO: Record<RitoRecolhimento, RitoRecolhimentoInfo> = {
  'anvisa-solicita': {
    rito: 'anvisa-solicita',
    rotulo: 'Rito Anvisa/Solicita (RDC 655/2022)',
    descricao:
      'Recolhimento de alimentos com comunicação à Anvisa e aos consumidores (RDC 655/2022); relatórios peticionados no sistema Solicita. Fonte: Anvisa (perguntas e respostas de recolhimento), conferida em 11/12/2026. §78: vigência a conferir — fonte fraca (P&R, sem texto publicado no DOU); não afirmar vigente até norma publicada+data.',
  },
  'poa-sif-riispoa': {
    rito: 'poa-sif-riispoa',
    rotulo: 'Rito POA sob SIF (RIISPOA/DIPOA)',
    descricao:
      'Produto de origem animal sob inspeção federal: recolhimento/autocontrole no âmbito do SIF/DIPOA (RIISPOA, Decreto 9.013/2017 — inspeção de comércio interestadual/internacional é competência DIPOA/SIF). Não aplicar este rito a SIM/municipal sem SISBI. Fonte: RIISPOA arts. 2º–3º, conferido em 11/12/2026; detalhe operacional do rito [confirmar] no DIPOA.',
  },
  'local-sim-sie': {
    rito: 'local-sim-sie',
    rotulo: 'Rito do serviço local (SIM/SIE)',
    descricao:
      'Estabelecimento sob inspeção municipal/estadual: o recolhimento segue a norma do serviço local (SIM/SIE) [confirmar rito, prazos e comunicação na norma local]. Não impor rito SIF/DIPOA nem presumir o rito Anvisa/Solicita sem conferir a jurisdição.',
  },
  declarar: {
    rito: 'declarar',
    rotulo: 'Jurisdição a declarar',
    descricao:
      'Declare a jurisdição do estabelecimento (SIF/SISBI, SIE, SIM/municipal ou vigilância sanitária/Anvisa) para separar o rito do recolhimento: Anvisa/Solicita (RDC 655/2022) × POA sob SIF (RIISPOA/DIPOA) × serviço local (SIM/SIE) [confirmar].',
  },
};

/**
 * Sugere o rito a partir do texto de inspeção/jurisdição declarado.
 * É sugestão para a RT confirmar — nunca decisão automática: um mesmo
 * estabelecimento pode ter obrigações em mais de um rito [confirmar].
 */
export function ritoRecolhimentoSugerido(
  inspecaoTexto: string | null | undefined
): RitoRecolhimentoInfo {
  const t = (inspecaoTexto ?? '').toLowerCase();
  if (/\bsif\b|sisbi|dipoa|inspeção federal|inspecao federal/.test(t)) {
    return RITOS_RECOLHIMENTO['poa-sif-riispoa'];
  }
  if (/\bsim\b|\bsie\b|municipal|estadual/.test(t)) {
    return RITOS_RECOLHIMENTO['local-sim-sie'];
  }
  if (/anvisa|vigilância|vigilancia|visa\b/.test(t)) {
    return RITOS_RECOLHIMENTO['anvisa-solicita'];
  }
  return RITOS_RECOLHIMENTO['declarar'];
}

// ---------------------------------------------------------------------------
// IN MAPA 9/2009 — escopo Listeria (§78 item 1b)
// ---------------------------------------------------------------------------

export interface EntradaEscopoIn9 {
  /** Produto pronto para o consumo (RTE)? null = não declarado. */
  prontoParaConsumo: boolean | null;
  ph: number | null;
  aw: number | null;
  /** Cloreto de sódio em %. */
  naclPct: number | null;
}

export interface ResultadoEscopoIn9 {
  /** true = dentro do escopo; false = fora; null = falta declarar. */
  dentro: boolean | null;
  motivo: string;
}

/**
 * A IN MAPA 9/2009 só alcança POA pronto para o consumo com
 * pH > 4,4, Aw > 0,92 e NaCl < 10% (estabelecimentos sob SIF).
 * Produto cru está fora por definição — nunca cobrar Listeria por
 * esta IN em produto cru. Parâmetro não declarado = não conclui.
 */
export function avaliarEscopoIn9Listeria(e: EntradaEscopoIn9): ResultadoEscopoIn9 {
  if (e.prontoParaConsumo === false) {
    return {
      dentro: false,
      motivo:
        'Fora do escopo da IN MAPA 9/2009: produto não é pronto para o consumo (produto cru não entra por esta IN).',
    };
  }
  if (e.prontoParaConsumo === null) {
    return {
      dentro: null,
      motivo:
        'Declarar se o produto é pronto para o consumo: a IN MAPA 9/2009 só alcança POA pronto para o consumo (pH > 4,4, Aw > 0,92, NaCl < 10%, sob SIF).',
    };
  }
  const faltando: string[] = [];
  if (e.ph === null) faltando.push('pH');
  if (e.aw === null) faltando.push('Aw');
  if (e.naclPct === null) faltando.push('NaCl (%)');
  if (faltando.length > 0) {
    return {
      dentro: null,
      motivo: `Falta declarar ${faltando.join(', ')} para fechar o escopo da IN MAPA 9/2009 (pH > 4,4, Aw > 0,92, NaCl < 10%).`,
    };
  }
  const fora: string[] = [];
  if (!(e.ph! > 4.4)) fora.push(`pH ${e.ph} não é > 4,4`);
  if (!(e.aw! > 0.92)) fora.push(`Aw ${e.aw} não é > 0,92`);
  if (!(e.naclPct! < 10)) fora.push(`NaCl ${e.naclPct}% não é < 10%`);
  if (fora.length > 0) {
    return {
      dentro: false,
      motivo: `Fora do escopo da IN MAPA 9/2009: ${fora.join('; ')}.`,
    };
  }
  return {
    dentro: true,
    motivo:
      'Dentro do escopo da IN MAPA 9/2009 (pronto para o consumo, pH > 4,4, Aw > 0,92, NaCl < 10%) — programa de controle de Listeria em estabelecimento sob SIF; para SIM/municipal sem SISBI, [confirmar] exigência local equivalente.',
  };
}
