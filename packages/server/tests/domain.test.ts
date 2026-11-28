import { describe, it, expect } from 'vitest';
import { participationMinutes } from '../src/utils/participation';
import { validateMatchTimeline } from '../src/utils/matchTimeline';
import { summarizeResults } from '../src/utils/results';
import { date, validItems } from '../src/utils/validation';
const players = [
  { playerId: 'a', isSubstitute: false },
  { playerId: 'b', isSubstitute: true },
  { playerId: 'c', isSubstitute: true },
];
describe('participación y reglas deportivas', () => {
  it('calcula prórroga y salida de un suplente sin minutos negativos', () => {
    const changes = [
      { playerOutId: 'a', playerInId: 'b', minute: 100 },
      { playerOutId: 'b', playerInId: 'c', minute: 110 },
    ];
    expect(() => validateMatchTimeline(players, changes, [], 120)).not.toThrow();
    expect([...participationMinutes(players, changes, [], 120)]).toEqual([
      ['a', 100],
      ['b', 10],
      ['c', 10],
    ]);
  });
  it('una expulsión limita los minutos', () => {
    const events = [{ playerId: 'a', eventType: 'RED_CARD', minute: 25 }];
    expect(participationMinutes(players, [], events, 90).get('a')).toBe(25);
  });
  it('rechaza dos salidas del mismo jugador', () => {
    expect(() =>
      validateMatchTimeline(
        players,
        [
          { playerOutId: 'a', playerInId: 'b', minute: 30 },
          { playerOutId: 'a', playerInId: 'c', minute: 45 },
        ],
        [],
        90,
      ),
    ).toThrow();
  });
  it('rechaza cambios anteriores al ingreso y reingresos', () => {
    expect(() =>
      validateMatchTimeline(players, [{ playerOutId: 'b', playerInId: 'c', minute: 10 }], [], 90),
    ).toThrow();
    expect(() =>
      validateMatchTimeline(
        players,
        [
          { playerOutId: 'a', playerInId: 'b', minute: 30 },
          { playerOutId: 'b', playerInId: 'a', minute: 50 },
        ],
        [],
        90,
      ),
    ).toThrow();
  });
  it('no acepta un gol de un suplente que todavía no ingresó', () => {
    expect(() =>
      validateMatchTimeline(players, [], [{ playerId: 'b', eventType: 'GOAL', minute: 10 }], 90),
    ).toThrow();
  });
  it('respeta duración configurable', () => {
    expect(() =>
      validateMatchTimeline(players, [{ playerOutId: 'a', playerInId: 'b', minute: 65 }], [], 60),
    ).toThrow();
    expect(participationMinutes(players, [], [], 60).get('a')).toBe(60);
  });
  it('interpreta correctamente resultados de visitante', () => {
    expect(
      summarizeResults([
        {
          formationType: 'F_4_4_2',
          scoreHome: 1,
          scoreAway: 3,
          location: 'VISITANTE',
          duration: 90,
        },
      ])[0],
    ).toMatchObject({ wins: 1, goalsFor: 3, goalsAgainst: 1, pointsPerMatch: 3, matches: 1 });
  });
});
describe('validación de entradas', () => {
  it.each(['2026-02-30', 'no-es-fecha', '', '2026-13-01'])('rechaza fecha imposible %s', (value) =>
    expect(() => date(value)).toThrow(),
  );
  it('valida diagramas de forma profunda', () => {
    const item = { id: 'a', type: 'cone', x: 25, y: 30, rotation: 0 };
    expect(validItems([item])).toBe(true);
    expect(validItems([{ ...item, x: 101 }])).toBe(false);
    expect(validItems([item, item])).toBe(false);
    expect(validItems([{ ...item, type: 'script' }])).toBe(false);
  });
});
