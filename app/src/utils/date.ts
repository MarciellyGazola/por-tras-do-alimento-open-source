import type { ValidadeStatus } from '../types/domain';

const MS_PER_DAY = 86_400_000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats an ISO date (YYYY-MM-DD or full ISO timestamp) as DD/MM/AAAA.
 */
export function formatDateBR(value: string | null | undefined): string {
  if (!value) return '—';

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch;
    return `${day}/${month}/${year}`;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';

  return `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()}`;
}

export function formatDateTimeBR(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()} ${pad2(parsed.getHours())}:${pad2(parsed.getMinutes())}`;
}

/**
 * Applies DD/MM/AAAA mask while typing.
 */
export function maskDateBR(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Parses DD/MM/AAAA (or YYYY-MM-DD) into YYYY-MM-DD after validating real calendar dates.
 */
export function parseDateBRToISO(input: string | null | undefined): {
  iso: string | null;
  error?: string;
} {
  const trimmed = (input ?? '').trim();
  if (!trimmed) return { iso: null };

  // Also accept ISO YYYY-MM-DD directly (for imports)
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return { iso: `${year}-${pad2(month)}-${pad2(day)}` };
    }
    return { iso: null, error: 'Data inválida.' };
  }

  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!brMatch) {
    return { iso: null, error: 'Use o formato DD/MM/AAAA.' };
  }

  const day = Number(brMatch[1]);
  const month = Number(brMatch[2]);
  const year = Number(brMatch[3]);

  if (!isValidCalendarDate(year, month, day)) {
    return { iso: null, error: 'Data inexistente no calendário.' };
  }

  return { iso: `${year}-${pad2(month)}-${pad2(day)}` };
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2150 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

/**
 * Computes whole days between reference date (today local midnight) and validade (YYYY-MM-DD).
 * Negative => already expired. 0 => expires today. Positive => days remaining.
 */
export function daysUntilValidade(
  validadeISO: string | null | undefined,
  referenceDate: Date = new Date()
): number | null {
  if (!validadeISO) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(validadeISO.trim());
  if (!match) return null;

  const targetUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const refUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  return Math.round((targetUtc - refUtc) / MS_PER_DAY);
}

export function getValidadeStatus(
  validadeISO: string | null | undefined,
  referenceDate: Date = new Date()
): ValidadeStatus {
  const days = daysUntilValidade(validadeISO, referenceDate);
  if (days === null) return 'sem_validade';
  if (days < 0) return 'vencido';
  if (days <= 60) return 'vencendo';
  return 'em_dia';
}

export function describeDaysDelta(days: number | null): string {
  if (days === null) return 'Sem validade';
  if (days < -1) return `Vencido há ${Math.abs(days)} dias`;
  if (days === -1) return 'Vencido há 1 dia';
  if (days === 0) return 'Vence hoje';
  if (days === 1) return 'Vence amanhã';
  return `Vence em ${days} dias`;
}

export function addDaysToISO(baseDate: Date, offsetDays: number): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function toISODateLocal(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}
