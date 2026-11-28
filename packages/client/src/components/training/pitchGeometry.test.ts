import { describe, expect, it } from 'vitest';
import { arrowBetween, ITEM_UNIT, moveSelection, toPitch, toStored } from './pitchGeometry';
import type { FieldItem } from '../../types';
describe('geometría de la pizarra', () => {
  it('conserva las posiciones normalizadas existentes al convertir una cancha de 105 por 68', () => {
    expect(toPitch({ x: 100, y: 100 })).toEqual({ x: 105, y: 68 });
    const point = { x: 25, y: 72 };
    expect(toStored(toPitch(point)).x).toBeCloseTo(point.x);
    expect(toStored(toPitch(point)).y).toBeCloseTo(point.y);
  });
  it('una flecha va desde la cola hasta la punta, centrada y con una longitud física coherente', () => {
    const arrow = arrowBetween({ x: 20, y: 10 }, { x: 40, y: 10 });
    const center = toPitch(arrow);
    expect(center.x).toBeCloseTo(30);
    expect(center.y).toBeCloseTo(10);
    expect(arrow.rotation).toBeCloseTo(90);
    expect(arrow.length! * ITEM_UNIT).toBeCloseTo(20);
  });
  it('mueve una selección contra el borde sin comprimir las distancias entre jugadores', () => {
    const items: FieldItem[] = [
      { id: 'a', type: 'player', x: 80, y: 20, rotation: 0 },
      { id: 'b', type: 'player', x: 95, y: 30, rotation: 0 },
      { id: 'c', type: 'cone', x: 10, y: 10, rotation: 0 },
    ];
    const moved = moveSelection(items, ['a', 'b'], 20, -50);
    expect(moved[0]).toMatchObject({ x: 85, y: 0 });
    expect(moved[1]).toMatchObject({ x: 100, y: 10 });
    expect(moved[1].x - moved[0].x).toBe(15);
    expect(moved[2]).toEqual(items[2]);
  });
});
