const two = (n: number) => String(n).padStart(2, '0');

/**
 * Día del calendario del teléfono, `aaaa-mm-dd`. Con `toISOString()` sería el de
 * Londres: un turno de noche en España apuntaría su práctica al día anterior.
 */
export function localDay(date: Date = new Date()): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
