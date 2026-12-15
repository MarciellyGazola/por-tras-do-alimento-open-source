// Onda §98 (consenso §96/§97) — painel de prontidão pré-produção.
//
// Lógica pura (sem banco/rede): gates manuais que a Marci marca um a
// um, medidor de cota por estimativa e trava anti-dado-real do demo.
//
// Regras que estas funções fazem cumprir:
//   1. NADA nasce "feito": sem marcação manual válida da Marci, todo
//      gate é pendente. Estado corrompido/desconhecido volta a
//      pendente — nunca vira feito por acidente.
//   2. Dois grupos (Perplexity §97): o que bloqueia QUALQUER dado de
//      cliente e o que bloqueia só o SEGUNDO cliente — o piloto com
//      um cliente não trava no segundo grupo.
//   3. Região: decisão da Marci (11/12/2026) de NÃO migrar — o banco
//      fica em us-east-1. O gate não é "migrar para sa-east-1"; é
//      formalizar a justificativa LGPD da transferência internacional
//      via cláusulas-padrão da Resolução CD/ANPD 19/2024.
//   4. Cota é ESTIMATIVA com limites de referência configuráveis —
//      não é medição oficial do provedor. Sem dado de uso, o medidor
//      diz "sem dado", nunca inventa percentual.

export type GrupoGate = 'bloqueia-qualquer-dado' | 'bloqueia-segundo-cliente';

export interface GateProntidao {
  id: string;
  titulo: string;
  /** O que precisa estar verdadeiramente feito para marcar. */
  descricao: string;
  grupo: GrupoGate;
}

export const GATES_PRONTIDAO: GateProntidao[] = [
  {
    id: 'mfa',
    titulo: 'MFA ativado na conta',
    descricao:
      'Autenticação em dois fatores ativa na conta do banco/provedor e testada com um login novo.',
    grupo: 'bloqueia-qualquer-dado',
  },
  {
    id: 'senha-drive-trocada',
    titulo: 'Senha que esteve em texto puro no Drive trocada',
    descricao:
      'Senha antiga invalidada em todos os lugares onde era usada e arquivo em texto puro removido/neutralizado.',
    grupo: 'bloqueia-qualquer-dado',
  },
  {
    id: 'service-role-rotacionada',
    titulo: 'Chave service_role rotacionada',
    descricao:
      'Chave service_role que esteve em arquivo do Drive rotacionada no provedor, arquivo removido/neutralizado e chave nova fora de arquivo compartilhado.',
    grupo: 'bloqueia-qualquer-dado',
  },
  {
    id: 'regiao-us-east-1-formalizada',
    titulo: 'Região us-east-1 mantida — justificativa LGPD formalizada',
    descricao:
      'Decisão registrada de não migrar (banco fica em us-east-1). Falta formalizar a transferência internacional: justificativa LGPD + cláusulas-padrão da Resolução CD/ANPD 19/2024 com o fornecedor.',
    grupo: 'bloqueia-qualquer-dado',
  },
  {
    id: 'migracoes-045-043-testadas',
    titulo: 'Migrações 045 → 043 testadas em projeto de teste',
    descricao:
      '045 (RLS por dono) aplicada e verificada, depois 043 (automação) aplicada e verificada — incluindo teste de leitura restrita da automação — antes de qualquer aplicação em produção.',
    grupo: 'bloqueia-qualquer-dado',
  },
  {
    id: 'contrato-operadora',
    titulo: 'Contrato de operadora LGPD por cliente',
    descricao:
      'Modelo de contrato/cláusula de operadora pronto e assinado com o cliente antes de os dados dele entrarem.',
    grupo: 'bloqueia-qualquer-dado',
  },
  // Bloco 0 — consenso relay 13/12/2026 (docs/BLOCO0-SEGURANCA.md).
  {
    id: 'env-local-aistudio-removido',
    titulo: '.env.local removido do AI Studio antes de publicar',
    descricao:
      'O .env.local reaparece a cada upload de ZIP no AI Studio: conferir e remover sem abrir o arquivo, antes de qualquer publicação. Nunca dado real no AI Studio.',
    grupo: 'bloqueia-qualquer-dado',
  },
  {
    id: 'manual-bpf-infectado-neutralizado',
    titulo: 'Manual BPF infectado neutralizado (sem abrir)',
    descricao:
      'Arquivo infectado no Drive excluído/neutralizado sem ser aberto, e cópia limpa obtida de fonte confiável se ainda for necessária.',
    grupo: 'bloqueia-qualquer-dado',
  },
  {
    id: 'plano-incidente-retencao',
    titulo: 'Plano de incidente e matriz de retenção aprovados',
    descricao:
      'Plano de incidente e matriz de retenção (docs/BLOCO0-SEGURANCA.md) revisados e aprovados; prazos marcados "a definir" fechados com profissional habilitado/contador.',
    grupo: 'bloqueia-qualquer-dado',
  },
  {
    id: 'log-leitura-ativo',
    titulo: 'Log de leitura mínimo ativo',
    descricao:
      'Migração 062 (log_leitura append-only) aplicada teste→produção e leitura de anexo/documento registrando recurso+id (nunca conteúdo), antes do primeiro cliente real.',
    grupo: 'bloqueia-qualquer-dado',
  },
  {
    id: 'backup-externo-fora-do-provedor',
    titulo: 'Backup criptografado guardado fora do provedor',
    descricao:
      'Cópia do backup criptografado fora do provedor do banco (outra nuvem/pen drive), senha separada do arquivo, e data registrada no painel de operação de segurança.',
    grupo: 'bloqueia-qualquer-dado',
  },
  {
    id: 'backup-restore-testado',
    titulo: 'Restore de backup testado',
    descricao:
      'Backup restaurado de verdade em ambiente de teste (não só gerado), incluindo o criptografado: script restore-testado verde e dados/contagens conferidos após o restore.',
    grupo: 'bloqueia-segundo-cliente',
  },
  {
    id: 'antipausa-cota-monitoradas',
    titulo: 'Antipausa e cota com rotina de conferência',
    descricao:
      'Rotina registrada de conferir atividade do projeto gratuito (risco de pausa) e cota (storage/banco/egress) no painel do provedor, com os alertas de 70%/85% acompanhados.',
    grupo: 'bloqueia-segundo-cliente',
  },
  {
    id: 'chave-backup-recuperavel',
    titulo: 'Chave/senha do backup recuperável',
    descricao:
      'Senha do backup criptografado guardada separada do arquivo, com caminho de recuperação testado — sem ela o backup não abre.',
    grupo: 'bloqueia-segundo-cliente',
  },
];

export interface MarcacaoGate {
  feito: boolean;
  /** ISO da marcação manual; null quando pendente. */
  marcadoEm: string | null;
}

export type EstadoProntidao = Record<string, MarcacaoGate>;

/** Estado inicial: tudo pendente, nada afirmado como feito. */
export function estadoInicialProntidao(): EstadoProntidao {
  const estado: EstadoProntidao = {};
  for (const gate of GATES_PRONTIDAO) {
    estado[gate.id] = { feito: false, marcadoEm: null };
  }
  return estado;
}

/**
 * Normaliza o que veio do localStorage (ou de qualquer fonte não
 * confiável). Só aceita gate conhecido com `feito === true` E
 * `marcadoEm` ISO válido — qualquer outra coisa volta a pendente.
 */
export function normalizarEstadoProntidao(bruto: unknown): EstadoProntidao {
  const estado = estadoInicialProntidao();
  if (!bruto || typeof bruto !== 'object') return estado;
  const registro = bruto as Record<string, unknown>;
  for (const gate of GATES_PRONTIDAO) {
    const valor = registro[gate.id];
    if (!valor || typeof valor !== 'object') continue;
    const { feito, marcadoEm } = valor as {
      feito?: unknown;
      marcadoEm?: unknown;
    };
    if (
      feito === true &&
      typeof marcadoEm === 'string' &&
      !Number.isNaN(Date.parse(marcadoEm))
    ) {
      estado[gate.id] = { feito: true, marcadoEm };
    }
  }
  return estado;
}

/** Marca/desmarca um gate (ação manual da Marci). Id desconhecido: no-op. */
export function alternarGate(
  estado: EstadoProntidao,
  gateId: string,
  agoraISO: string
): EstadoProntidao {
  if (!GATES_PRONTIDAO.some((g) => g.id === gateId)) return estado;
  const atual = estado[gateId] ?? { feito: false, marcadoEm: null };
  return {
    ...estado,
    [gateId]: atual.feito
      ? { feito: false, marcadoEm: null }
      : { feito: true, marcadoEm: agoraISO },
  };
}

export interface ResumoGrupoProntidao {
  grupo: GrupoGate;
  total: number;
  feitos: number;
  pendentes: GateProntidao[];
  completo: boolean;
}

export interface ResumoProntidao {
  grupos: ResumoGrupoProntidao[];
  /** Todos os gates "bloqueia qualquer dado" marcados. */
  podeReceberPrimeiroDado: boolean;
  /** Primeiro dado liberado E grupo do segundo cliente completo. */
  podeReceberSegundoCliente: boolean;
  totalGates: number;
  totalFeitos: number;
}

export function resumoProntidao(estado: EstadoProntidao): ResumoProntidao {
  const grupos: ResumoGrupoProntidao[] = (
    ['bloqueia-qualquer-dado', 'bloqueia-segundo-cliente'] as GrupoGate[]
  ).map((grupo) => {
    const gates = GATES_PRONTIDAO.filter((g) => g.grupo === grupo);
    const pendentes = gates.filter((g) => estado[g.id]?.feito !== true);
    return {
      grupo,
      total: gates.length,
      feitos: gates.length - pendentes.length,
      pendentes,
      completo: pendentes.length === 0,
    };
  });
  const primeiro = grupos[0].completo;
  return {
    grupos,
    podeReceberPrimeiroDado: primeiro,
    podeReceberSegundoCliente: primeiro && grupos[1].completo,
    totalGates: GATES_PRONTIDAO.length,
    totalFeitos: grupos.reduce((acc, g) => acc + g.feitos, 0),
  };
}

// ---------------------------------------------------------------------------
// Medidor de cota (estimativa)
// ---------------------------------------------------------------------------

export type RecursoCota = 'storage' | 'db' | 'egress';

export interface UsoCota {
  /** Bytes de arquivos (anexos) — estimativa local. */
  storageBytes?: number | null;
  /** Bytes estimados do banco (ex.: tamanho do JSON exportável). */
  dbBytes?: number | null;
  /** Bytes de egress no mês — informado manualmente (sem medição). */
  egressBytesMes?: number | null;
}

export interface LimitesCota {
  storageBytes: number;
  dbBytes: number;
  egressBytesMes: number;
}

/**
 * Limites de REFERÊNCIA (plano gratuito típico do provedor atual),
 * configuráveis — conferir no painel do provedor antes de confiar.
 * Não são medição nem promessa do plano contratado.
 */
export const LIMITES_COTA_REFERENCIA: LimitesCota = {
  storageBytes: 1_000_000_000, // ~1 GB
  dbBytes: 500_000_000, // ~500 MB
  egressBytesMes: 5_000_000_000, // ~5 GB/mês
};

export type NivelCota = 'sem-dado' | 'ok' | 'atencao' | 'critico' | 'estourado';

export interface ItemCota {
  recurso: RecursoCota;
  rotulo: string;
  usoBytes: number | null;
  limiteBytes: number;
  /** 0–100+ (pode passar de 100); null sem dado de uso. */
  percentual: number | null;
  nivel: NivelCota;
  mensagem: string;
}

const ROTULOS_COTA: Record<RecursoCota, string> = {
  storage: 'Storage (arquivos)',
  db: 'Banco de dados',
  egress: 'Egress (saída/mês)',
};

function nivelDoPercentual(percentual: number): NivelCota {
  if (percentual >= 100) return 'estourado';
  if (percentual >= 85) return 'critico';
  if (percentual >= 70) return 'atencao';
  return 'ok';
}

/**
 * Avalia uso × limite por recurso. Alertas em 70% (atenção) e 85%
 * (crítico). Uso ausente/inválido/negativo → 'sem-dado', sem percentual
 * inventado. Limite inválido também vira 'sem-dado'.
 */
export function avaliarCota(
  uso: UsoCota,
  limites: LimitesCota = LIMITES_COTA_REFERENCIA
): ItemCota[] {
  const entradas: Array<[RecursoCota, number | null | undefined, number]> = [
    ['storage', uso.storageBytes, limites.storageBytes],
    ['db', uso.dbBytes, limites.dbBytes],
    ['egress', uso.egressBytesMes, limites.egressBytesMes],
  ];
  return entradas.map(([recurso, usoBytes, limiteBytes]) => {
    const rotulo = ROTULOS_COTA[recurso];
    if (
      usoBytes === null ||
      usoBytes === undefined ||
      !Number.isFinite(usoBytes) ||
      usoBytes < 0 ||
      !Number.isFinite(limiteBytes) ||
      limiteBytes <= 0
    ) {
      return {
        recurso,
        rotulo,
        usoBytes: null,
        limiteBytes,
        percentual: null,
        nivel: 'sem-dado' as NivelCota,
        mensagem: `${rotulo}: sem dado de uso — estimativa indisponível.`,
      };
    }
    const percentual = (usoBytes / limiteBytes) * 100;
    const nivel = nivelDoPercentual(percentual);
    const pct = percentual.toFixed(1).replace('.', ',');
    const mensagem =
      nivel === 'estourado'
        ? `${rotulo}: ${pct}% do limite de referência — acima da cota estimada.`
        : nivel === 'critico'
          ? `${rotulo}: ${pct}% do limite de referência — alerta crítico (≥85%).`
          : nivel === 'atencao'
            ? `${rotulo}: ${pct}% do limite de referência — atenção (≥70%).`
            : `${rotulo}: ${pct}% do limite de referência.`;
    return { recurso, rotulo, usoBytes, limiteBytes, percentual, nivel, mensagem };
  });
}

/** Só os itens que pedem atenção (≥70%), do mais cheio para o menos. */
export function alertasCota(itens: ItemCota[]): ItemCota[] {
  return itens
    .filter((i) => i.nivel === 'atencao' || i.nivel === 'critico' || i.nivel === 'estourado')
    .sort((a, b) => (b.percentual ?? 0) - (a.percentual ?? 0));
}

// ---------------------------------------------------------------------------
// Trava anti-dado-real do demo
// ---------------------------------------------------------------------------

export interface TravaDemo {
  demo: boolean;
  /** Importação de backup real bloqueada neste ambiente. */
  importacaoBloqueada: boolean;
  mensagem: string | null;
}

/**
 * No modo demo (dados fictícios locais), importar backup real é
 * bloqueado: dado real não entra em ambiente de demonstração.
 * Fora do demo, nada é bloqueado por esta trava.
 */
export function travaDemo(mode: 'supabase' | 'demo'): TravaDemo {
  if (mode !== 'demo') {
    return { demo: false, importacaoBloqueada: false, mensagem: null };
  }
  return {
    demo: true,
    importacaoBloqueada: true,
    mensagem:
      'Ambiente demo (dados fictícios): importação de backup real bloqueada. Entre com a conta para importar dados reais.',
  };
}
