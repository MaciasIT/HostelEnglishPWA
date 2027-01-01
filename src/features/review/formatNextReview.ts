/** «mañana», «dentro de 3 días»… contando días de calendario locales. */
export function formatNextReview(dueDate: string, now: Date = new Date()): string {
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((midnight(new Date(dueDate)) - midnight(now)) / 86_400_000);
  if (days <= 0) return 'hoy';
  return days === 1 ? 'mañana' : `dentro de ${days} días`;
}
