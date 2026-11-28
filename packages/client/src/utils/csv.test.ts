import { describe, it, expect } from 'vitest';
import { parseCsv, csvCell } from './csv';
import { calendarDate } from './dates';
describe('importación y fechas de calendario', () => {
  it('lee comas, saltos y comillas escapadas dentro de campos', () => {
    expect(parseCsv('name,position,dorsal\n"Pérez, Juan ""el nueve""",ARQUERO,1')[1]).toEqual(['Pérez, Juan "el nueve"', 'ARQUERO', '1']);
  });
  it('admite CSV separado por punto y coma y BOM', () => expect(parseCsv('\uFEFFname;position;dorsal\r\nJuan;ARQUERO;1')[1]).toEqual(['Juan', 'ARQUERO', '1']));
  it('rechaza comillas incompletas', () => expect(() => parseCsv('name\n"Juan')).toThrow());
  it('neutraliza fórmulas al exportar', () => expect(csvCell('=SUM(A1)')).toBe('"\'=SUM(A1)"'));
  it('preserva el día de una fecha sin hora', () => expect(calendarDate('2026-10-19T00:00:00Z', { day: 'numeric' })).toBe('19'));
});
