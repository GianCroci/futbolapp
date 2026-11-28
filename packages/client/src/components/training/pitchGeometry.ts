import { FieldItem } from '../../types';
export const PITCH = { length: 105, width: 68, margin: 4 };
export const ITEM_UNIT = 0.68;
export type Point = { x: number; y: number };
export const toPitch = (point: Point): Point => ({ x: point.x * 1.05, y: point.y * 0.68 });
export const toStored = (point: Point): Point => ({ x: point.x / 1.05, y: point.y / 0.68 });
export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
export function moveSelection(items: FieldItem[], ids: string[], dx: number, dy: number) {
  const selected = items.filter((item) => ids.includes(item.id));
  if (!selected.length) return items;
  const x = clamp(
    dx,
    -Math.min(...selected.map((i) => i.x)),
    100 - Math.max(...selected.map((i) => i.x)),
  );
  const y = clamp(
    dy,
    -Math.min(...selected.map((i) => i.y)),
    100 - Math.max(...selected.map((i) => i.y)),
  );
  return items.map((item) =>
    ids.includes(item.id)
      ? { ...item, x: clamp(item.x + x, 0, 100), y: clamp(item.y + y, 0, 100) }
      : item,
  );
}
export function arrowBetween(start: Point, end: Point): Omit<FieldItem, 'id' | 'type'> {
  const dx = end.x - start.x,
    dy = end.y - start.y;
  return {
    ...toStored({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }),
    rotation: (Math.atan2(dy, dx) * 180) / Math.PI + 90,
    length: clamp(Math.hypot(dx, dy) / ITEM_UNIT, 3, 60),
  };
}
