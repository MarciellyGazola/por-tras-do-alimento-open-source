// Bloco 0 / gates pré-dado-real (13/12/2026) — operação de segurança.
//
// Lógica pura (sem banco/rede/segredo) para o que dá para automatizar
// em código sem painel: saúde do backup externo + restore testado,
// antipausa do plano gratuito, projeção de cota, retenção operacional
// e checklist de incidente. Nada aqui apaga dado, rotaciona chave,
// troca senha ou ativa MFA — isso é painel (Marci). Eliminação NUNCA
// é automática: no máximo vira "revisar" para decisão humana.
//
// Regras que estas funções fazem cumprir:
//   1. Sem dado informado, o estado é "nunca/sem-dado" — nunca "ok".
//   2. Cópia antiga de backup só pode ser descartada com restore
//      testado recente E outra cópia externa restante.
//   3. Prazo legal/fiscal não inventado: sem prazo definido por
//      profissional, retenção vira revisão, não eliminação.
//   4. Incidente: conter e preservar evidência antes de concluir;
//      cliente é avisado de imediato; prazo ANPD não presumido.

function diasEntre(deIso: string, ateIso: string): number | null {
  const de = Date.parse(`${deIso.slice(0, 10)}T00:00:00.000Z`);
  const ate = Date.parse(`${ateIso.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(de) || Number.isNaN(ate)) return null;
  return Math.round((ate - de) / 86_400_000);
}

function dataValida(iso: string | null | undefined): iso is string {
  return (
    typeof iso === 'string' &&
    /^\d{4}-\d{2}-\d{2}/.test(iso) &&
    diasEntre(iso, iso) === 0
  );
}

// ---------------------------------------------------------------------------
// Backup externo + restore testado
// ---------------------------------------------------------------------------

export type NivelOperacao = 'ok' | 'atencao' | 'vencido' | 'nunca' | 'sem-dado';

export interface EntradaSaudeBackup {
  /** YYYY-MM-DD do último backup guardado FORA do provedor, ou null. */
  ultimoBackupExternoEm: string | null;
  /** YYYY-MM-DD do último restore testado de verdade, ou null. */
  ultimoRestoreTestadoEm: string | null;
  /** Quantas cópias externas existem hoje (0 = nenhuma). */
  copiasExternas: number;
  /** Frequência alvo do backup externo (dias). Padrão 30. */
  frequenciaDias?: number;
  /** Restore deve ser retestado a cada N dias. Padrão 90. */
  restoreACadaDias?: number;
}

export interface SaudeBackup {
  backup: { nivel: NivelOperacao; idadeDias: number | null; mensagem: string };
  restore: { nivel: NivelOperacao; idadeDias: number | null; mensagem: string };
  copias: { nivel: NivelOperacao; mensagem: string };
  /** Só true com restore recente e ≥2 cópias (sobra uma após descartar). */
  podeDescartarCopiaAntiga: boolean;
  /** Próxima ação concreta, ou null se tudo em dia. */
  proximaAcao: string | null;
}

function nivelPorIdade(
  idade: number | null,
  limiteDias: number
): NivelOperacao {
  if (idade === null) return 'nunca';
  if (idade < 0) return 'sem-dado'; // data futura = registro errado
  if (idade > limiteDias) return 'vencido';
  if (idade >= Math.ceil(limiteDias * 0.8)) return 'atencao';
  return 'ok';
}

export function avaliarSaudeBackup(
  entrada: EntradaSaudeBackup,
  hojeIso: string
): SaudeBackup {
  const frequencia = entrada.frequenciaDias ?? 30;
  const restoreACada = entrada.restoreACadaDias ?? 90;
  const idadeBackup = dataValida(entrada.ultimoBackupExternoEm)
    ? diasEntre(entrada.ultimoBackupExternoEm, hojeIso)
    : null;
  const idadeRestore = dataValida(entrada.ultimoRestoreTestadoEm)
    ? diasEntre(entrada.ultimoRestoreTestadoEm, hojeIso)
    : null;
  const nivelBackup = nivelPorIdade(idadeBackup, frequencia);
  const nivelRestore = nivelPorIdade(idadeRestore, restoreACada);
  const copias = Number.isFinite(entrada.copiasExternas)
    ? Math.max(0, Math.floor(entrada.copiasExternas))
    : 0;
  const nivelCopias: NivelOperacao =
    copias === 0 ? 'nunca' : copias === 1 ? 'atencao' : 'ok';

  const podeDescartarCopiaAntiga =
    copias >= 2 && (nivelRestore === 'ok' || nivelRestore === 'atencao');

  const proximaAcao =
    copias === 0 || nivelBackup === 'nunca'
      ? 'Gerar o backup criptografado e guardar uma cópia fora do provedor (senha separada do arquivo).'
      : nivelBackup === 'vencido' || nivelBackup === 'sem-dado'
        ? 'Backup externo vencido ou com data inválida: gerar um novo e guardar fora do provedor.'
        : nivelRestore === 'nunca' || nivelRestore === 'vencido' || nivelRestore === 'sem-dado'
          ? 'Testar o restore do backup mais recente (script restore-testado) e registrar a data.'
          : copias === 1
            ? 'Guardar uma segunda cópia externa em lugar diferente da primeira.'
            : nivelBackup === 'atencao' || nivelRestore === 'atencao'
              ? 'Backup/restore perto do vencimento: programar o próximo ciclo.'
              : null;

  return {
    backup: {
      nivel: nivelBackup,
      idadeDias: idadeBackup,
      mensagem:
        nivelBackup === 'nunca'
          ? 'Nenhum backup externo registrado.'
          : nivelBackup === 'sem-dado'
            ? 'Data do backup externo inválida/futura — conferir o registro.'
            : `Último backup externo há ${idadeBackup} dia(s) (alvo: a cada ${frequencia}).`,
    },
    restore: {
      nivel: nivelRestore,
      idadeDias: idadeRestore,
      mensagem:
        nivelRestore === 'nunca'
          ? 'Restore nunca testado — backup não testado não é backup.'
          : nivelRestore === 'sem-dado'
            ? 'Data do restore inválida/futura — conferir o registro.'
            : `Restore testado há ${idadeRestore} dia(s) (retestar a cada ${restoreACada}).`,
    },
    copias: {
      nivel: nivelCopias,
      mensagem:
        copias === 0
          ? 'Nenhuma cópia fora do provedor.'
          : copias === 1
            ? 'Uma cópia externa — se ela se perder, não há outra.'
            : `${copias} cópias externas.`,
    },
    podeDescartarCopiaAntiga,
    proximaAcao,
  };
}

// ---------------------------------------------------------------------------
// Antipausa (plano gratuito pausa projeto sem atividade)
// ---------------------------------------------------------------------------

export interface AvaliacaoAntipausa {
  nivel: NivelOperacao;
  diasSemAtividade: number | null;
  /** Dias até o limiar configurado (negativo = já passou). */
  diasAteLimiar: number | null;
  mensagem: string;
}

/**
 * O limiar é CONFIGURÁVEL e de referência: conferir a regra vigente
 * no painel do provedor antes de confiar. Sem data de última
 * atividade, o resultado é "sem-dado" — nunca presumido em dia.
 * A mitigação é atividade real no projeto (login/uso), nunca tráfego
 * artificial para enganar o provedor.
 */
export function avaliarAntipausa(
  ultimaAtividadeEm: string | null,
  hojeIso: string,
  limiarDias = 6
): AvaliacaoAntipausa {
  if (!dataValida(ultimaAtividadeEm)) {
    return {
      nivel: 'sem-dado',
      diasSemAtividade: null,
      diasAteLimiar: null,
      mensagem:
        'Sem registro de última atividade no projeto — conferir no painel do provedor (projeto gratuito pode pausar sem uso).',
    };
  }
  const dias = diasEntre(ultimaAtividadeEm, hojeIso);
  if (dias === null || dias < 0) {
    return {
      nivel: 'sem-dado',
      diasSemAtividade: null,
      diasAteLimiar: null,
      mensagem: 'Data de última atividade inválida/futura — conferir o registro.',
    };
  }
  const diasAteLimiar = limiarDias - dias;
  const nivel: NivelOperacao =
    diasAteLimiar < 0 ? 'vencido' : diasAteLimiar <= 1 ? 'atencao' : 'ok';
  return {
    nivel,
    diasSemAtividade: dias,
    diasAteLimiar,
    mensagem:
      nivel === 'vencido'
        ? `${dias} dia(s) sem atividade registrada — risco de pausa do projeto gratuito; entrar e usar o sistema, e conferir o painel.`
        : nivel === 'atencao'
          ? `${dias} dia(s) sem atividade registrada — perto do limiar de referência (${limiarDias} dias); usar o sistema hoje.`
          : `${dias} dia(s) sem atividade registrada (limiar de referência: ${limiarDias} dias — conferir no painel).`,
  };
}

// ---------------------------------------------------------------------------
// Projeção de cota (quando estoura, no ritmo atual)
// ---------------------------------------------------------------------------

export interface ProjecaoCota {
  /** Dias até 70/85/100% no ritmo informado; null = não dá para projetar. */
  diasAte70: number | null;
  diasAte85: number | null;
  diasAte100: number | null;
  mensagem: string;
}

/**
 * Projeção linear simples a partir do crescimento informado (bytes/
 * dia). Sem crescimento conhecido, não inventa data. Já acima do
 * marco = 0 dias.
 */
export function projetarCota(
  usoBytes: number | null | undefined,
  limiteBytes: number,
  crescimentoBytesDia: number | null | undefined
): ProjecaoCota {
  const semProjecao = (mensagem: string): ProjecaoCota => ({
    diasAte70: null,
    diasAte85: null,
    diasAte100: null,
    mensagem,
  });
  if (
    usoBytes === null ||
    usoBytes === undefined ||
    !Number.isFinite(usoBytes) ||
    usoBytes < 0 ||
    !Number.isFinite(limiteBytes) ||
    limiteBytes <= 0
  ) {
    return semProjecao('Sem dado de uso/limite — projeção indisponível.');
  }
  if (
    crescimentoBytesDia === null ||
    crescimentoBytesDia === undefined ||
    !Number.isFinite(crescimentoBytesDia) ||
    crescimentoBytesDia <= 0
  ) {
    return semProjecao(
      'Sem ritmo de crescimento informado — não dá para projetar quando a cota estoura.'
    );
  }
  const diasAte = (fracao: number): number =>
    usoBytes >= limiteBytes * fracao
      ? 0
      : Math.ceil((limiteBytes * fracao - usoBytes) / crescimentoBytesDia);
  const diasAte100 = diasAte(1);
  return {
    diasAte70: diasAte(0.7),
    diasAte85: diasAte(0.85),
    diasAte100,
    mensagem:
      diasAte100 === 0
        ? 'Já acima do limite de referência — agir agora (limpar anexos grandes ou rever o plano).'
        : `No ritmo informado, o limite de referência é atingido em ~${diasAte100} dia(s) (estimativa linear).`,
  };
}

// ---------------------------------------------------------------------------
// Retenção operacional (matriz executável; eliminação nunca automática)
// ---------------------------------------------------------------------------

export type TipoRetencao =
  | 'cadastro-cliente'
  | 'anexo'
  | 'aso'
  | 'visita-checklist-nc'
  | 'exigencia-sim'
  | 'financeiro'
  | 'backup-criptografado'
  | 'log-leitura'
  | 'demo';

export interface ItemMatrizRetencao {
  tipo: TipoRetencao;
  rotulo: string;
  regra: string;
  /** true quando o prazo depende de profissional (não inventado aqui). */
  prazoADefinir: boolean;
}

export const MATRIZ_RETENCAO: ItemMatrizRetencao[] = [
  {
    tipo: 'cadastro-cliente',
    rotulo: 'Cadastro do cliente',
    regra: 'Enquanto durar a relação; depois, arquivado (nunca apagado no automático).',
    prazoADefinir: false,
  },
  {
    tipo: 'anexo',
    rotulo: 'Anexos (alvarás, licenças, laudos)',
    regra: 'Vigência + histórico do cliente arquivado; vencido não apaga sozinho.',
    prazoADefinir: false,
  },
  {
    tipo: 'aso',
    rotulo: 'ASO (dado sensível de saúde)',
    regra: 'Mínimo necessário à finalidade, acesso restrito; finalidade encerrada = revisar eliminação com prioridade.',
    prazoADefinir: true,
  },
  {
    tipo: 'visita-checklist-nc',
    rotulo: 'Visitas, checklist, NCs, assinaturas',
    regra: 'Histórico técnico do cliente, arquivado junto; registro emitido não se apaga.',
    prazoADefinir: false,
  },
  {
    tipo: 'exigencia-sim',
    rotulo: 'Exigências/respostas SIM',
    regra: 'Registro permanente por desenho (sem DELETE).',
    prazoADefinir: false,
  },
  {
    tipo: 'financeiro',
    rotulo: 'Financeiro/recibos',
    regra: 'Prazo fiscal fechado com o contador; só depois + confirmação.',
    prazoADefinir: true,
  },
  {
    tipo: 'backup-criptografado',
    rotulo: 'Backup criptografado',
    regra: 'Cópias rotativas, senha fora do arquivo; descartar antiga só com restore testado da nova.',
    prazoADefinir: false,
  },
  {
    tipo: 'log-leitura',
    rotulo: 'Log de leitura',
    regra: 'Append-only (sem UPDATE/DELETE pelo app); retenção fechada com profissional.',
    prazoADefinir: true,
  },
  {
    tipo: 'demo',
    rotulo: 'Demo/AI Studio',
    regra: 'Só dado fictício; nunca dado real.',
    prazoADefinir: false,
  },
];

export type AcaoRetencao = 'manter' | 'arquivar' | 'revisar-eliminacao' | 'permanente';

export interface AvaliacaoRetencao {
  tipo: TipoRetencao;
  acao: AcaoRetencao;
  /** Sempre false: eliminação é decisão humana registrada. */
  eliminacaoAutomatica: false;
  prioridade: 'normal' | 'alta';
  motivo: string;
}

export function avaliarRetencao(
  tipo: TipoRetencao,
  contexto: {
    relacaoAtiva?: boolean;
    finalidadeEncerrada?: boolean;
    /** Prazo (dias) definido por profissional; null = ainda a definir. */
    prazoDefinidoDias?: number | null;
    idadeDias?: number | null;
  } = {}
): AvaliacaoRetencao {
  const base = { tipo, eliminacaoAutomatica: false as const };
  if (tipo === 'exigencia-sim') {
    return { ...base, acao: 'permanente', prioridade: 'normal', motivo: 'Registro SIM permanente por desenho.' };
  }
  if (tipo === 'demo') {
    return { ...base, acao: 'manter', prioridade: 'normal', motivo: 'Demo só tem dado fictício; dado real nunca entra.' };
  }
  if (tipo === 'aso' && contexto.finalidadeEncerrada) {
    return {
      ...base,
      acao: 'revisar-eliminacao',
      prioridade: 'alta',
      motivo: 'ASO é dado sensível e a finalidade acabou: revisar eliminação com prioridade (prazo com profissional).',
    };
  }
  if (tipo === 'financeiro' || tipo === 'log-leitura' || tipo === 'aso') {
    const prazo = contexto.prazoDefinidoDias;
    if (prazo === null || prazo === undefined) {
      return {
        ...base,
        acao: 'manter',
        prioridade: 'normal',
        motivo: 'Prazo ainda a definir com profissional/contador — manter até fechar; não inventar prazo.',
      };
    }
    if (
      contexto.idadeDias !== null &&
      contexto.idadeDias !== undefined &&
      contexto.idadeDias >= prazo
    ) {
      return {
        ...base,
        acao: 'revisar-eliminacao',
        prioridade: tipo === 'aso' ? 'alta' : 'normal',
        motivo: 'Prazo definido atingido: revisar eliminação com confirmação explícita.',
      };
    }
    return { ...base, acao: 'manter', prioridade: 'normal', motivo: 'Dentro do prazo definido.' };
  }
  if (contexto.relacaoAtiva === false) {
    return {
      ...base,
      acao: 'arquivar',
      prioridade: 'normal',
      motivo: 'Relação encerrada: arquivar junto do cliente, sem apagar.',
    };
  }
  return { ...base, acao: 'manter', prioridade: 'normal', motivo: 'Relação/finalidade ativa.' };
}

// ---------------------------------------------------------------------------
// Incidente (checklist ordenado + resumo sem segredo)
// ---------------------------------------------------------------------------

export interface PassoIncidente {
  id: string;
  titulo: string;
  detalhe: string;
}

export const PASSOS_INCIDENTE: PassoIncidente[] = [
  {
    id: 'conter',
    titulo: 'Conter',
    detalhe: 'Trocar senha, revogar sessões e rotacionar chaves no painel; pausar automação se a suspeita for nela.',
  },
  {
    id: 'avisar-cliente',
    titulo: 'Avisar o cliente contratante de imediato',
    detalhe: 'Sem esperar a avaliação completa.',
  },
  {
    id: 'preservar-evidencia',
    titulo: 'Preservar evidência',
    detalhe: 'Não apagar logs; anotar data/hora e o que foi acessado (log de leitura), prints do painel. Nunca abrir arquivo suspeito/infectado para "investigar".',
  },
  {
    id: 'avaliar',
    titulo: 'Avaliar alcance',
    detalhe: 'Quais clientes/titulares e dados (ASO = sensível, prioridade máxima); acesso ou exfiltração.',
  },
  {
    id: 'comunicar-anpd-titulares',
    titulo: 'Comunicar ANPD e titulares (art. 48 LGPD)',
    detalhe: 'Prazo e forma confirmados na regulamentação vigente com profissional habilitado — não presumir.',
  },
  {
    id: 'corrigir-registrar',
    titulo: 'Corrigir e registrar',
    detalhe: 'Causa, correção e mudança de processo registrados; gates afetados voltam a pendentes até reverificar.',
  },
];

export interface AvaliacaoIncidente {
  total: number;
  feitos: number;
  /** Primeiro passo pendente na ordem, ou null se completo. */
  proximoPasso: PassoIncidente | null;
  completo: boolean;
  /** Avisos de ordem (ex.: concluir sem conter/preservar). */
  alertas: string[];
}

export function avaliarIncidente(passosFeitos: string[]): AvaliacaoIncidente {
  const conhecidos = new Set(PASSOS_INCIDENTE.map((p) => p.id));
  const feitos = new Set(passosFeitos.filter((id) => conhecidos.has(id)));
  const proximo = PASSOS_INCIDENTE.find((p) => !feitos.has(p.id)) ?? null;
  const alertas: string[] = [];
  if (feitos.has('comunicar-anpd-titulares') && !feitos.has('avaliar')) {
    alertas.push('Comunicação marcada antes de avaliar o alcance — conferir a ordem.');
  }
  if (feitos.has('corrigir-registrar') && !feitos.has('preservar-evidencia')) {
    alertas.push('Correção marcada sem preservar evidência — o rastro pode se perder.');
  }
  if (feitos.size > 0 && !feitos.has('conter')) {
    alertas.push('Incidente em andamento sem contenção marcada — conter primeiro.');
  }
  return {
    total: PASSOS_INCIDENTE.length,
    feitos: feitos.size,
    proximoPasso: proximo,
    completo: proximo === null,
    alertas,
  };
}

/**
 * Remove cara de segredo de um texto livre antes de ele virar registro
 * de incidente (JWT, atribuição senha/chave/token, URL com senha,
 * chave privada). Não é garantia absoluta — é a última trava; o
 * registro nunca deve receber segredo de propósito.
 */
export function sanitizarTextoIncidente(texto: string): string {
  return texto
    .replace(/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, '[removido]')
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '[removido]')
    .replace(
      /\b(senha|password|token|secret|chave|api[_-]?key)\b\s*[:=]\s*\S+/gi,
      '$1=[removido]'
    )
    .replace(/(\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:)[^@\s]+@/gi, '$1[removido]@')
    .slice(0, 2000);
}

export function gerarResumoIncidente(entrada: {
  detectadoEm: string;
  descricao: string;
  passosFeitos: string[];
}): string {
  const avaliacao = avaliarIncidente(entrada.passosFeitos);
  const feitos = PASSOS_INCIDENTE.filter((p) =>
    entrada.passosFeitos.includes(p.id)
  ).map((p) => p.titulo);
  return [
    `Incidente detectado em ${entrada.detectadoEm}.`,
    `Descrição: ${sanitizarTextoIncidente(entrada.descricao)}`,
    `Passos feitos (${avaliacao.feitos}/${avaliacao.total}): ${feitos.join('; ') || 'nenhum'}.`,
    avaliacao.completo
      ? 'Checklist completo.'
      : `Próximo passo: ${avaliacao.proximoPasso?.titulo}.`,
    ...avaliacao.alertas.map((a) => `Alerta: ${a}`),
  ].join('\n');
}
