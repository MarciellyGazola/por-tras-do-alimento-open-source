// Onda 3 (12/12/2026) — ciclo de evidência do plano de ação das NCs
// de visita: status / evidência / prazo / verificado, para TODA NC
// (simples ou RNC formal, com ou sem caso técnico vinculado).
//
// Tudo vive no JSONB `visitas.ncs` (sem migração SQL): `planoStatus`,
// `evidenciaPlano`, `evidenciaAnexoId`, `evidenciaEm`, `verificadoEm`,
// `verificadoPor`, `verificacaoObs`, `historicoPlano`.
//
// Regras honestas (nada é inventado nem fechado sozinho):
// - NC legada sem `planoStatus` deriva o status do que existe:
//   evidência registrada → aguardando verificação; verificação
//   eficaz do caso vinculado (§59) → verificada eficaz; senão aberta.
//   Ação/prazo preenchidos NÃO viram "em andamento" sozinhos.
// - "Aguardando verificação" e "verificada eficaz" exigem evidência
//   (texto ou anexo). "Verificada eficaz"/"não eficaz" exigem data e
//   quem verificou; "não eficaz" exige observação (o que falhou).
// - Reabrir (voltar p/ em andamento/aberta) preserva evidência e
//   verificação anteriores no histórico — nada é apagado.
// Funções puras: hoje injetado, nenhum acesso a banco/rede.

import {
  PLANO_ACAO_STATUS,
  PLANO_ACAO_STATUS_LABEL,
  type PlanoAcaoStatus,
  type VerificacaoEficacia,
  type Visita,
  type VisitaNc,
} from '../types/domain';
import { formatDateBR, toISODateLocal } from '../utils/date';
import { diasAtePrazo, prazoVerificacaoNc } from './similaridadeRnc';

export { PLANO_ACAO_STATUS_LABEL };
export type { PlanoAcaoStatus };

export function ehPlanoAcaoStatus(valor: unknown): valor is PlanoAcaoStatus {
  return (
    typeof valor === 'string' &&
    (PLANO_ACAO_STATUS as readonly string[]).includes(valor)
  );
}

/** Evidência registrada = descrição da prova ou anexo vinculado. */
export function temEvidenciaPlano(
  nc: Pick<VisitaNc, 'evidenciaPlano' | 'evidenciaAnexoId'>
): boolean {
  return Boolean(nc.evidenciaPlano?.trim() || nc.evidenciaAnexoId?.trim());
}

/**
 * Status efetivo do plano de ação. Explícito manda; legado deriva:
 * verificação eficaz do caso (§59, na data da visita ou depois) fecha;
 * evidência sem verificação aguarda verificação; resto é aberta.
 */
export function statusEfetivoPlano(
  nc: VisitaNc,
  visitaData?: string | null,
  verificacoes?: VerificacaoEficacia[]
): PlanoAcaoStatus {
  if (ehPlanoAcaoStatus(nc.planoStatus)) return nc.planoStatus;
  if (nc.casoId && verificacoes && visitaData) {
    const eficaz = verificacoes.some(
      (v) =>
        v.casoId === nc.casoId &&
        v.resultado === 'eficaz' &&
        v.verificadoEm >= visitaData
    );
    if (eficaz) return 'verificada-eficaz';
  }
  if (temEvidenciaPlano(nc)) return 'aguardando-verificacao';
  return 'aberta';
}

/** NC fechada de verdade = verificada eficaz (explícita ou via caso). */
export function ncFechadaPlano(
  nc: VisitaNc,
  visitaData?: string | null,
  verificacoes?: VerificacaoEficacia[]
): boolean {
  return statusEfetivoPlano(nc, visitaData, verificacoes) === 'verificada-eficaz';
}

export interface TransicaoPlanoInput {
  hoje?: string; // YYYY-MM-DD (padrão: hoje local)
  /** Quem verifica (obrigatório p/ verificada eficaz / não eficaz). */
  verificadoPor?: string | null;
  verificadoEm?: string | null; // YYYY-MM-DD (padrão: hoje)
  verificacaoObs?: string | null;
  evidenciaPlano?: string | null;
  evidenciaAnexoId?: string | null;
  evidenciaEm?: string | null;
  nota?: string | null;
}

export type ResultadoTransicao =
  | { ok: true; nc: VisitaNc }
  | { ok: false; erro: string };

/**
 * Aplica a transição de status validando o ciclo. Não muta a NC
 * original; registra a transição em `historicoPlano` (teto 50).
 */
export function aplicarTransicaoPlano(
  nc: VisitaNc,
  novoStatus: PlanoAcaoStatus,
  input: TransicaoPlanoInput = {}
): ResultadoTransicao {
  const hoje = input.hoje ?? toISODateLocal(new Date());
  const de = statusEfetivoPlano(nc);

  const evidenciaPlano =
    input.evidenciaPlano !== undefined
      ? input.evidenciaPlano?.trim() || null
      : (nc.evidenciaPlano ?? null);
  const evidenciaAnexoId =
    input.evidenciaAnexoId !== undefined
      ? input.evidenciaAnexoId?.trim() || null
      : (nc.evidenciaAnexoId ?? null);
  const temEvidencia = Boolean(evidenciaPlano || evidenciaAnexoId);

  if (
    (novoStatus === 'aguardando-verificacao' ||
      novoStatus === 'verificada-eficaz') &&
    !temEvidencia
  ) {
    return {
      ok: false,
      erro: 'Registre a evidência da correção (o que foi visto ou o anexo) antes de aguardar/verificar.',
    };
  }

  const verificadoPor =
    input.verificadoPor !== undefined
      ? input.verificadoPor?.trim() || null
      : (nc.verificadoPor ?? null);
  const verificacaoObs =
    input.verificacaoObs !== undefined
      ? input.verificacaoObs?.trim() || null
      : (nc.verificacaoObs ?? null);

  if (novoStatus === 'verificada-eficaz' || novoStatus === 'nao-eficaz') {
    if (!verificadoPor) {
      return { ok: false, erro: 'Informe quem verificou antes de concluir a verificação.' };
    }
    if (novoStatus === 'nao-eficaz' && !verificacaoObs) {
      return {
        ok: false,
        erro: 'Descreva o que não foi eficaz — sem isso o plano reabre sem aprendizado.',
      };
    }
  }

  const ehVerificacao =
    novoStatus === 'verificada-eficaz' || novoStatus === 'nao-eficaz';
  const historico = [
    ...(nc.historicoPlano ?? []),
    { em: hoje, de, para: novoStatus, nota: input.nota?.trim() || null },
  ].slice(-50);

  return {
    ok: true,
    nc: {
      ...nc,
      planoStatus: novoStatus,
      evidenciaPlano,
      evidenciaAnexoId,
      evidenciaEm:
        input.evidenciaEm !== undefined
          ? input.evidenciaEm
          : temEvidencia && !nc.evidenciaEm
            ? hoje
            : (nc.evidenciaEm ?? null),
      // Verificação nova carimba data/quem/obs; reabrir preserva o
      // registro anterior (a trilha fica no histórico).
      verificadoEm: ehVerificacao
        ? (input.verificadoEm ?? hoje)
        : (nc.verificadoEm ?? null),
      verificadoPor,
      verificacaoObs,
      historicoPlano: historico,
    },
  };
}

/** O que falta para o plano andar, na ordem em que a RT resolve. */
export function pendenciasPlano(nc: VisitaNc): string[] {
  const status = statusEfetivoPlano(nc);
  if (status === 'verificada-eficaz') return [];
  const pendencias: string[] = [];
  if (!nc.acaoCorretiva?.trim()) pendencias.push('ação corretiva');
  if (!nc.prazo) pendencias.push('prazo');
  if (!nc.responsavel?.trim()) pendencias.push('responsável');
  if (
    (status === 'aguardando-evidencia' ||
      status === 'aguardando-verificacao' ||
      status === 'nao-eficaz') &&
    !temEvidenciaPlano(nc)
  ) {
    pendencias.push('evidência da correção');
  }
  if (status === 'aguardando-verificacao') pendencias.push('verificação da RT');
  if (status === 'nao-eficaz') pendencias.push('nova ação corretiva');
  return pendencias;
}

export interface PrazoPlanoInfo {
  /** Data cobrada agora: prazo da ação ou, aguardando verificação, o prazo de verificação. */
  data: string | null;
  tipo: 'acao' | 'verificacao' | null;
  diasRestantes: number | null; // negativo = vencido
  estado: 'sem-prazo' | 'vencido' | 'vence-hoje' | 'vencendo' | 'em-dia' | 'concluido';
  rotulo: string;
}

/**
 * Prazo que o ciclo cobra neste momento: enquanto a correção não foi
 * evidenciada, cobra o prazo da ação; aguardando verificação, cobra o
 * prazo de verificação derivado (§59: criticidade a partir do prazo
 * da ação, com override `prazoVerificacao`).
 */
export function prazoPlanoInfo(
  nc: VisitaNc,
  visitaData: string | null,
  hoje?: string | Date
): PrazoPlanoInfo {
  const status = statusEfetivoPlano(nc, visitaData);
  if (status === 'verificada-eficaz') {
    return {
      data: nc.verificadoEm ?? null,
      tipo: null,
      diasRestantes: null,
      estado: 'concluido',
      rotulo: nc.verificadoEm
        ? `Verificada em ${formatDateBR(nc.verificadoEm)}`
        : 'Verificada eficaz',
    };
  }
  const hojeIso = hoje instanceof Date ? toISODateLocal(hoje) : (hoje ?? toISODateLocal(new Date()));
  const aguardandoVerificacao = status === 'aguardando-verificacao';
  const data = aguardandoVerificacao
    ? prazoVerificacaoNc(nc, visitaData)
    : nc.prazo;
  const tipo = aguardandoVerificacao ? 'verificacao' : 'acao';
  if (!data) {
    return {
      data: null,
      tipo,
      diasRestantes: null,
      estado: 'sem-prazo',
      rotulo: aguardandoVerificacao ? 'Sem prazo de verificação' : 'Sem prazo',
    };
  }
  const dias = diasAtePrazo(data, hojeIso);
  const nome = aguardandoVerificacao ? 'Verificação' : 'Prazo';
  if (dias < 0) {
    return {
      data,
      tipo,
      diasRestantes: dias,
      estado: 'vencido',
      rotulo: `${nome} vencido há ${Math.abs(dias)} ${Math.abs(dias) === 1 ? 'dia' : 'dias'} (${formatDateBR(data)})`,
    };
  }
  if (dias === 0) {
    return { data, tipo, diasRestantes: 0, estado: 'vence-hoje', rotulo: `${nome} vence hoje (${formatDateBR(data)})` };
  }
  return {
    data,
    tipo,
    diasRestantes: dias,
    estado: dias <= 7 ? 'vencendo' : 'em-dia',
    rotulo: `${nome} ${formatDateBR(data)} (em ${dias} ${dias === 1 ? 'dia' : 'dias'})`,
  };
}

export interface ResumoPlanoAcao {
  total: number;
  porStatus: Record<PlanoAcaoStatus, number>;
  abertas: number; // total − verificadas eficazes
  verificadas: number;
  aguardandoEvidencia: number;
  aguardandoVerificacao: number;
  vencidas: number; // prazo cobrado vencido (ação ou verificação)
  semPrazo: number;
  semEvidencia: number; // não verificadas e sem evidência registrada
}

/** Resumo do ciclo numa lista de visitas (ou numa visita só). */
export function resumoPlanoAcao(
  visitas: Pick<Visita, 'data' | 'ncs'>[],
  hoje?: string | Date,
  verificacoes?: VerificacaoEficacia[]
): ResumoPlanoAcao {
  const porStatus = Object.fromEntries(
    PLANO_ACAO_STATUS.map((s) => [s, 0])
  ) as Record<PlanoAcaoStatus, number>;
  let total = 0;
  let vencidas = 0;
  let semPrazo = 0;
  let semEvidencia = 0;
  for (const visita of visitas) {
    for (const nc of visita.ncs) {
      total += 1;
      const status = statusEfetivoPlano(nc, visita.data, verificacoes);
      porStatus[status] += 1;
      const prazo = prazoPlanoInfo(nc, visita.data, hoje);
      if (prazo.estado === 'vencido') vencidas += 1;
      if (prazo.estado === 'sem-prazo') semPrazo += 1;
      if (status !== 'verificada-eficaz' && !temEvidenciaPlano(nc)) {
        semEvidencia += 1;
      }
    }
  }
  const verificadas = porStatus['verificada-eficaz'];
  return {
    total,
    porStatus,
    abertas: total - verificadas,
    verificadas,
    aguardandoEvidencia: porStatus['aguardando-evidencia'],
    aguardandoVerificacao: porStatus['aguardando-verificacao'],
    vencidas,
    semPrazo,
    semEvidencia,
  };
}

/** Linha curta do ciclo p/ listas, PDF e pacote pós-visita. */
export function linhaPlanoAcao(nc: VisitaNc, visitaData: string | null): string {
  const status = statusEfetivoPlano(nc, visitaData);
  const partes = [PLANO_ACAO_STATUS_LABEL[status]];
  if (nc.prazo) partes.push(`prazo ${formatDateBR(nc.prazo)}`);
  if (nc.responsavel?.trim()) partes.push(`resp. ${nc.responsavel.trim()}`);
  if (temEvidenciaPlano(nc)) {
    partes.push(
      nc.evidenciaEm
        ? `evidência em ${formatDateBR(nc.evidenciaEm)}`
        : 'evidência registrada'
    );
  }
  if (status === 'verificada-eficaz' || status === 'nao-eficaz') {
    if (nc.verificadoEm) partes.push(`verificado em ${formatDateBR(nc.verificadoEm)}`);
    if (nc.verificadoPor?.trim()) partes.push(`por ${nc.verificadoPor.trim()}`);
  }
  return partes.join(' · ');
}
