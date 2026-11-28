import { badRequest } from './validation';
interface Participant {
  playerId: string;
  isSubstitute: boolean;
}
interface Change {
  playerOutId: string;
  playerInId: string;
  minute: number;
}
interface Event {
  playerId: string;
  eventType: string;
  minute: number | null;
}
export function validateMatchTimeline(
  players: Participant[],
  changes: Change[],
  events: Event[],
  duration: number,
) {
  const field = new Set(players.filter((p) => !p.isSubstitute).map((p) => p.playerId));
  const roster = new Set(players.map((p) => p.playerId));
  const used = new Set(field);
  const timeline = [
    ...changes.map((c) => ({ minute: c.minute, order: 0, change: c, event: null as Event | null })),
    ...events
      .filter((e) => e.minute !== null)
      .map((e) => ({ minute: e.minute!, order: 1, change: null as Change | null, event: e })),
  ].sort((a, b) => a.minute - b.minute || a.order - b.order);
  for (const row of timeline) {
    if (!Number.isInteger(row.minute) || row.minute < 0 || row.minute > duration)
      badRequest(`El minuto debe estar entre 0 y ${duration}`);
    if (row.change) {
      const c = row.change;
      if (
        c.playerInId === c.playerOutId ||
        !field.has(c.playerOutId) ||
        !roster.has(c.playerInId) ||
        used.has(c.playerInId)
      )
        badRequest(
          'El cambio no es válido: debe salir un jugador en cancha e ingresar un suplente que todavía no participó',
        );
      field.delete(c.playerOutId);
      field.add(c.playerInId);
      used.add(c.playerInId);
    } else if (row.event) {
      const event = row.event;
      if (!field.has(event.playerId))
        badRequest('El evento corresponde a un jugador que no estaba en cancha en ese minuto');
      if (event.eventType === 'RED_CARD') field.delete(event.playerId);
    }
  }
}
