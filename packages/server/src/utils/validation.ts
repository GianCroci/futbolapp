import { isFieldItems } from '@futbolapp/contracts';
export function badRequest(message: string): never {
  throw Object.assign(new Error(message), { statusCode: 400 });
}

export function text(value: unknown, label: string, max = 200): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    badRequest(`${label}: ingresá un texto de entre 1 y ${max} caracteres`);
  }
  return (value as string).trim();
}

export function date(value: unknown, label = 'Fecha'): Date {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(value))
    badRequest(`${label} inválida`);
  const parsed = new Date(value as string);
  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== (value as string).slice(0, 10)
  )
    badRequest(`${label} inválida`);
  return parsed;
}

export function integer(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max)
    badRequest(`${label}: debe estar entre ${min} y ${max}`);
  return value as number;
}

export function score(home: unknown, away: unknown) {
  if ((home != null) !== (away != null)) badRequest('Completá ambos marcadores o dejalos vacíos');
  if (home != null) integer(home, 'Goles local', 0, 99);
  if (away != null) integer(away, 'Goles visitante', 0, 99);
}

export const validItems = isFieldItems;
