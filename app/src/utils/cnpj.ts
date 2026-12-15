import type { Estab } from '../types/domain';

export function onlyDigits(value: string | null | undefined): string {
  if (!value) return '';
  return value.replace(/\D/g, '');
}

export function formatCnpj(value: string | null | undefined): string {
  const digits = onlyDigits(value).slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  }
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

/**
 * Validates Brazilian CNPJ format and check digits.
 * Empty values are permitted when CNPJ is optional, unless requireNonEmpty is true.
 */
export function validateCnpj(value: string | null | undefined, requireNonEmpty = false): {
  valid: boolean;
  error?: string;
} {
  const digits = onlyDigits(value);
  if (!digits) {
    if (requireNonEmpty) {
      return { valid: false, error: 'Informe o CNPJ.' };
    }
    return { valid: true };
  }

  if (digits.length !== 14) {
    return { valid: false, error: 'CNPJ deve conter 14 dígitos (00.000.000/0000-00).' };
  }

  // Reject repeated identical digits (e.g. 00000000000000)
  if (/^(\d)\1{13}$/.test(digits)) {
    return { valid: false, error: 'CNPJ inválido.' };
  }

  const calcDigit = (base: string, weights: number[]): number => {
    let sum = 0;
    for (let i = 0; i < weights.length; i++) {
      sum += Number(base[i]) * weights[i];
    }
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };

  const firstWeights = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const secondWeights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const d1 = calcDigit(digits.slice(0, 12), firstWeights);
  const d2 = calcDigit(digits.slice(0, 13), secondWeights);

  if (d1 !== Number(digits[12]) || d2 !== Number(digits[13])) {
    return { valid: false, error: 'Dígitos verificadores do CNPJ não conferem.' };
  }

  return { valid: true };
}

export function findDuplicateCnpj(
  cnpj: string | null | undefined,
  existingClients: Estab[],
  ignoreId?: string
): Estab | null {
  const targetDigits = onlyDigits(cnpj);
  if (!targetDigits) return null;

  return (
    existingClients.find((client) => {
      if (ignoreId && client.id === ignoreId) return false;
      return onlyDigits(client.cnpj) === targetDigits;
    }) ?? null
  );
}
