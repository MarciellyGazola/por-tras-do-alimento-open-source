// Onda 3D — módulos interativos de treinamento: lógica pura de progresso.
// PLANO-ONDA3 §3.4; DECISOES-ONDA2 §29 Q10; tipos em ../types/domain.ts.
// Sem certificado na v1 (Q10).
//
// Regras:
// - o progresso é uma lista de TreinamentoProgresso (um registro por
//   lição concluída); registros duplicados da mesma lição contam uma
//   só vez;
// - só contam lições que pertencem ao treinamento (registro de outro
//   módulo não infla o percentual deste);
// - módulo vazio (sem lições) nunca está concluído e tem 0%.

import type {
  Treinamento,
  TreinamentoLicao,
  TreinamentoProgresso,
} from '../types/domain';

/** IDs das lições deste treinamento concluídas (sem duplicata). */
export function licoesConcluidas(
  treinamento: Treinamento,
  progresso: TreinamentoProgresso[],
): string[] {
  const idsDoModulo = new Set(treinamento.licoes.map((l) => l.id));
  const concluidas = new Set<string>();
  for (const p of progresso) {
    if (p.treinamentoId === treinamento.id && idsDoModulo.has(p.licaoId)) {
      concluidas.add(p.licaoId);
    }
  }
  return [...concluidas];
}

/** O módulo está concluído quando tem ao menos uma lição e todas estão concluídas. */
export function moduloConcluido(
  treinamento: Treinamento,
  progresso: TreinamentoProgresso[],
): boolean {
  if (treinamento.licoes.length === 0) return false;
  return licoesConcluidas(treinamento, progresso).length === treinamento.licoes.length;
}

/** Percentual inteiro (0–100) de lições concluídas; módulo vazio = 0. */
export function percentualModulo(
  treinamento: Treinamento,
  progresso: TreinamentoProgresso[],
): number {
  if (treinamento.licoes.length === 0) return 0;
  const pct =
    (licoesConcluidas(treinamento, progresso).length / treinamento.licoes.length) * 100;
  return Math.round(pct);
}

/** Próxima lição a fazer, na ordem do módulo; null quando tudo está concluído. */
export function proximaLicao(
  treinamento: Treinamento,
  progresso: TreinamentoProgresso[],
): TreinamentoLicao | null {
  const concluidas = new Set(licoesConcluidas(treinamento, progresso));
  const ordenadas = [...treinamento.licoes].sort((a, b) => a.ordem - b.ordem);
  for (const licao of ordenadas) {
    if (!concluidas.has(licao.id)) return licao;
  }
  return null;
}
