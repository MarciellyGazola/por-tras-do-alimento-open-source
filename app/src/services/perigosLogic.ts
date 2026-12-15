import type { Perigo } from '../types/domain';

/** Visões da biblioteca de perigos (onda §65). */
export type PerigoVisao = 'todas' | 'qualidade_fraude';

/**
 * A visão de qualidade/fraude é um filtro sobre a MESMA biblioteca
 * (decisão da Marci, §64/§65): marcador fica na ficha, sem duplicar.
 * Ficha legada sem o campo fica fora; ficha nova da RT marcada entra.
 */
export function perigoNaVisao(perigo: Perigo, visao: PerigoVisao): boolean {
  if (visao === 'qualidade_fraude') return perigo.qualidadeFraude === true;
  return true;
}

export function contarQualidadeFraude(perigos: Perigo[]): number {
  return perigos.filter((p) => perigoNaVisao(p, 'qualidade_fraude')).length;
}
