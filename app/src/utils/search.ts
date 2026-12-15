/**
 * Normalizes strings for accent-insensitive, case-insensitive search.
 */
export function normalizeSearch(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function matchesAccentInsensitive(
  query: string,
  fields: Array<string | null | undefined>
): boolean {
  const normalizedQuery = normalizeSearch(query);
  if (!normalizedQuery) return true;

  const digitsQuery = normalizedQuery.replace(/\D/g, '');

  return fields.some((field) => {
    if (!field) return false;
    if (normalizeSearch(field).includes(normalizedQuery)) return true;
    if (digitsQuery.length >= 3 && field.replace(/\D/g, '').includes(digitsQuery)) {
      return true;
    }
    return false;
  });
}
