// Bloco 0 (consenso relay 13/12/2026, 4x1) — log de leitura mínimo.
//
// Registra QUEM leu O QUÊ (recurso + id) e QUANDO — nunca conteúdo.
// ASO/dado sensível: só o id do anexo entra; nome, CPF e texto do
// documento jamais vão para o log (allowlist fechada, sem texto livre).
// Espelha os CHECKs da migração 062 (aplicada 13/12/2026): o app
// valida antes para nunca depender do erro do banco. Ligado no
// repositório nos pontos de URL assinada (anexo/recebido/exigência),
// best-effort: falha do log nunca bloqueia a leitura, mas é contada.

export const RECURSOS_LOG_LEITURA = [
  'anexo',
  'estab',
  'visita',
  'checklist',
  'documento',
  'exigencia',
  'financeiro',
  'backup',
  'exportacao',
] as const;
export type RecursoLogLeitura = (typeof RECURSOS_LOG_LEITURA)[number];

export const ACOES_LOG_LEITURA = [
  'leitura',
  'download',
  'exportacao',
  'impressao',
] as const;
export type AcaoLogLeitura = (typeof ACOES_LOG_LEITURA)[number];

export interface RegistroLogLeitura {
  recurso: RecursoLogLeitura;
  recurso_id: string | null;
  acao: AcaoLogLeitura;
}

const MAX_RECURSO_ID = 128;

/**
 * Monta o registro ou devolve null se algo sair da allowlist.
 * Id com cara de dado pessoal (espaço, @, CPF formatado) é recusado:
 * id é identificador interno, não nome de pessoa/arquivo.
 */
export function montarRegistroLogLeitura(entrada: {
  recurso: unknown;
  recursoId?: unknown;
  acao?: unknown;
}): RegistroLogLeitura | null {
  const { recurso, recursoId, acao } = entrada;
  if (
    typeof recurso !== 'string' ||
    !(RECURSOS_LOG_LEITURA as readonly string[]).includes(recurso)
  ) {
    return null;
  }
  const acaoFinal = acao === undefined ? 'leitura' : acao;
  if (
    typeof acaoFinal !== 'string' ||
    !(ACOES_LOG_LEITURA as readonly string[]).includes(acaoFinal)
  ) {
    return null;
  }
  let id: string | null = null;
  if (recursoId !== undefined && recursoId !== null) {
    if (typeof recursoId !== 'string') return null;
    id = recursoId.trim();
    // Id interno é UUID ou slug [A-Za-z0-9_-] (generateId/checklist
    // composto). Qualquer outra coisa — nome de arquivo, caminho,
    // URL assinada, e-mail, CPF/telefone só dígitos, JWT — é recusada:
    // o log não pode virar canal de vazamento de conteúdo/segredo.
    if (
      id.length === 0 ||
      id.length > MAX_RECURSO_ID ||
      !/^[A-Za-z0-9_-]+$/.test(id) ||
      /^\d{11}$/.test(id) ||
      /^eyJ/.test(id)
    ) {
      return null;
    }
  }
  return {
    recurso: recurso as RecursoLogLeitura,
    recurso_id: id,
    acao: acaoFinal as AcaoLogLeitura,
  };
}

// ---------------------------------------------------------------------------
// Deduplicação em janela + resumo para revisão (incidente/auditoria)
// ---------------------------------------------------------------------------

export interface DeduplicadorLogLeitura {
  /** true se deve registrar; false se é repetição dentro da janela. */
  deveRegistrar(registro: RegistroLogLeitura, agoraMs: number): boolean;
  tamanho(): number;
}

/**
 * Abrir o mesmo anexo várias vezes seguidas (preview, re-render) não
 * precisa de N linhas idênticas: mesma chave recurso+id+ação dentro
 * da janela é suprimida. Fora da janela, registra de novo — o rastro
 * de "voltou a ler depois" se mantém. Memória limitada (poda antiga).
 */
export function criarDeduplicadorLogLeitura(
  janelaMs = 60_000,
  maxChaves = 500
): DeduplicadorLogLeitura {
  const ultimos = new Map<string, number>();
  return {
    deveRegistrar(registro, agoraMs) {
      const chave = `${registro.recurso}|${registro.recurso_id ?? ''}|${registro.acao}`;
      const anterior = ultimos.get(chave);
      if (anterior !== undefined && agoraMs - anterior < janelaMs) {
        return false;
      }
      ultimos.set(chave, agoraMs);
      if (ultimos.size > maxChaves) {
        for (const [k, t] of ultimos) {
          if (agoraMs - t >= janelaMs) ultimos.delete(k);
          if (ultimos.size <= maxChaves) break;
        }
      }
      return true;
    },
    tamanho: () => ultimos.size,
  };
}

export interface LinhaLogLeitura extends RegistroLogLeitura {
  criado_em: string;
}

export interface ResumoLogLeitura {
  total: number;
  porRecurso: Record<string, number>;
  porAcao: Record<string, number>;
  recursosDistintos: number;
  primeiraEm: string | null;
  ultimaEm: string | null;
}

/** Resumo contável do log (sem conteúdo) para revisão de incidente. */
export function resumirLogLeitura(linhas: LinhaLogLeitura[]): ResumoLogLeitura {
  const porRecurso: Record<string, number> = {};
  const porAcao: Record<string, number> = {};
  const distintos = new Set<string>();
  let primeira: string | null = null;
  let ultima: string | null = null;
  for (const linha of linhas) {
    porRecurso[linha.recurso] = (porRecurso[linha.recurso] ?? 0) + 1;
    porAcao[linha.acao] = (porAcao[linha.acao] ?? 0) + 1;
    if (linha.recurso_id) distintos.add(`${linha.recurso}:${linha.recurso_id}`);
    if (!primeira || linha.criado_em < primeira) primeira = linha.criado_em;
    if (!ultima || linha.criado_em > ultima) ultima = linha.criado_em;
  }
  return {
    total: linhas.length,
    porRecurso,
    porAcao,
    recursosDistintos: distintos.size,
    primeiraEm: primeira,
    ultimaEm: ultima,
  };
}
