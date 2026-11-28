export function calendarDate(
  value?: string | null,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' },
): string {
  if (!value) return 'A confirmar';
  const parsed = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? 'A confirmar'
    : parsed.toLocaleDateString('es-AR', options);
}
export function today() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
