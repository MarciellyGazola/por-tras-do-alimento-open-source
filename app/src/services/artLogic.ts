// ============================================================================
// ARTs — validações de regras da Res. CFMV nº 1.562/2023 (puras, testáveis)
// O sistema é só registro/controle: o cadastro da ART é no Siscad; o número
// da ART vem do CRMV e o sistema nunca gera número.
// Regras aplicadas aqui (espelham a migração 008):
//   - tomador: cliente cadastrado (estabId) OU nome do tomador.
//   - vigência máxima de 12 meses (art. 10, §1º): dataValidade <=
//     dataInicio + 12 meses.
//   - ART de emissão de documento NÃO tem vigência (art. 10, §2º): datas
//     nulas e subtipo obrigatório.
//   - Suplência exige o número da ART do titular.
//   - Baixada/cancelada exige motivo + data da baixa (art. 19 — motivo
//     obrigatório no cancelamento).
//   - Status é dado armazenado: NÃO há transição automática (nada de
//     "vencida automática"); alerta de vencimento é trabalho futuro.
// ============================================================================

import {
  ART_TIPOS,
  type Art,
  type ArtInput,
  type ArtTipo,
} from '../types/domain';

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateOnly(value: string | null | undefined): value is string {
  if (!value || !DATE_ONLY_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

/** Soma meses corridos a uma data YYYY-MM-DD (ex.: 2026-01-31 + 1 = 2026-02-28). */
export function addMonthsISO(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  const targetMonth = base.getUTCMonth() + months;
  const targetYear = base.getUTCFullYear() + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const day = Math.min(d, lastDay);
  const out = new Date(Date.UTC(targetYear, normalizedMonth, day));
  return out.toISOString().slice(0, 10);
}

/**
 * Valida um ArtInput e devolve a lista de erros (vazia = válido).
 * Usada pelo modal e pelo repositório (Supabase e Demo).
 */
export function validateArtInput(input: ArtInput): string[] {
  const errors: string[] = [];

  if (!input.atividade.trim()) {
    errors.push('Informe a atividade da ART.');
  }

  if (!input.estabId && !input.tomadorNome?.trim()) {
    errors.push('Informe o cliente ou o nome do tomador da ART.');
  }

  if (!ART_TIPOS.includes(input.tipoArt as ArtTipo)) {
    errors.push('Selecione o tipo da ART.');
  }

  // ART de emissão de documento não tem vigência (art. 10, §2º).
  if (input.tipoArt === 'emissao_documento') {
    if (input.dataInicio || input.dataValidade) {
      errors.push(
        'ART de emissão de documento não tem vigência (art. 10, §2º) — deixe início e fim em branco.'
      );
    }
    if (!input.subtipo?.trim()) {
      errors.push('Informe o subtipo da ART de emissão de documento.');
    }
  }

  // Suplência exige o número da ART do titular.
  if (input.tipoArt === 'suplencia' && !input.artTitularNumero?.trim()) {
    errors.push('Informe o número da ART do titular (suplência).');
  }

  // Vigência: fim >= início e no máximo 12 meses (art. 10, §1º).
  if (input.dataInicio && input.dataValidade) {
    if (!isValidDateOnly(input.dataInicio) || !isValidDateOnly(input.dataValidade)) {
      errors.push('Informe datas de vigência válidas.');
    } else {
      if (input.dataValidade < input.dataInicio) {
        errors.push('O fim da vigência não pode ser anterior ao início.');
      } else if (input.dataValidade > addMonthsISO(input.dataInicio, 12)) {
        errors.push('A vigência máxima da ART é de 12 meses (art. 10, §1º).');
      }
    }
  }

  // Baixa/cancelamento exige motivo + data (art. 19).
  if (input.status === 'baixada' || input.status === 'cancelada') {
    if (!input.motivoBaixa) {
      errors.push('Informe o motivo da baixa/cancelamento da ART.');
    }
    if (!input.dataBaixa) {
      errors.push('Informe a data da baixa/cancelamento da ART.');
    }
  }

  if (input.remuneracao !== null && input.remuneracao !== undefined) {
    if (!Number.isFinite(input.remuneracao) || input.remuneracao < 0) {
      errors.push('A remuneração não pode ser negativa.');
    }
  }
  if (input.taxaValor !== null && input.taxaValor !== undefined) {
    if (!Number.isFinite(input.taxaValor) || input.taxaValor < 0) {
      errors.push('O valor da taxa não pode ser negativo.');
    }
  }

  return errors;
}

/** Valida um PacInput (regras mínimas; o resto é texto livre). */
export function validatePacInput(input: {
  estabId: string;
  numero: string;
  titulo: string;
  prazoArquivamentoMeses: number | null;
}): string[] {
  const errors: string[] = [];
  if (!input.estabId.trim()) {
    errors.push('Selecione o cliente do PAC.');
  }
  if (!input.numero.trim()) {
    errors.push('Informe o número do PAC (ex.: PAC 01).');
  }
  if (!input.titulo.trim()) {
    errors.push('Informe o título do PAC.');
  }
  if (
    input.prazoArquivamentoMeses !== null &&
    input.prazoArquivamentoMeses !== undefined &&
    (!Number.isFinite(input.prazoArquivamentoMeses) ||
      input.prazoArquivamentoMeses < 0)
  ) {
    errors.push('O prazo de arquivamento não pode ser negativo.');
  }
  return errors;
}

/** Hoje em YYYY-MM-DD (horário local da RT, America/Sao_Paulo). */
export function todayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** true quando a ART tem fim de vigência anterior a hoje. */
export function isArtVencida(art: Art, today: string = todayISO()): boolean {
  return Boolean(art.dataValidade && art.dataValidade < today);
}

/**
 * Monta o input da ART de renovação a partir da ART original (art. 17:
 * renovação = mesmo RT + mesmo tomador, pedida antes do vencimento).
 * Copia tipo, tomador e atividade (+ ramo, local, carga horária e
 * remuneração, que fazem parte do mesmo vínculo); número, datas, taxa e
 * baixa ficam em branco — a renovação nasce como rascunho e a RT
 * preenche os dados novos após o cadastro no Siscad.
 */
export function buildRenewalArtInput(art: Art): ArtInput {
  return {
    estabId: art.estabId,
    tomadorNome: art.tomadorNome,
    tomadorCpfCnpj: art.tomadorCpfCnpj,
    numero: null,
    tipoArt: art.tipoArt,
    subtipo: art.subtipo,
    artTitularNumero: art.artTitularNumero,
    ramoAtividade: art.ramoAtividade,
    atividade: art.atividade,
    dataInicio: null,
    dataEmissao: null,
    dataValidade: null,
    dataHomologacao: null,
    localAtuacao: art.localAtuacao,
    cargaHoraria: art.cargaHoraria,
    remuneracao: art.remuneracao,
    taxaValor: null,
    taxaStatus: null,
    taxaPagamentoEm: null,
    status: 'rascunho',
    motivoBaixa: null,
    dataBaixa: null,
    renovacaoDeId: art.id,
    anexoId: null,
    obs: null,
  };
}
