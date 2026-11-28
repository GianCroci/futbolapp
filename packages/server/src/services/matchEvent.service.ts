import { MatchEventType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { validateMatchTimeline } from '../utils/matchTimeline';
import { badRequest } from '../utils/validation';

export async function createEvent(
  formationId: string,
  playerId: string,
  eventType: MatchEventType,
  minute?: number | null,
) {
  return prisma.$transaction(
    async (tx) => {
      const formation = await tx.formation.findUniqueOrThrow({
        where: { id: formationId },
        include: { players: true, substitutions: true, events: true },
      });
      if (!formation.players.some((p) => p.playerId === playerId))
        badRequest('El jugador no pertenece a esta formación');
      validateMatchTimeline(
        formation.players,
        formation.substitutions,
        [...formation.events, { playerId, eventType, minute: minute ?? null }],
        formation.duration,
      );
      return tx.matchEvent.create({
        data: { formationId, playerId, eventType, minute: minute ?? null },
        include: { player: true },
      });
    },
    { isolationLevel: 'Serializable' },
  );
}
export async function listEvents(formationId: string) {
  return prisma.matchEvent.findMany({
    where: { formationId },
    include: { player: true },
    orderBy: { minute: 'asc' },
  });
}
export async function deleteEvent(formationId: string, eventId: string) {
  const result = await prisma.matchEvent.deleteMany({ where: { id: eventId, formationId } });
  return result.count > 0;
}
export async function updateEvent(
  formationId: string,
  eventId: string,
  data: { minute?: number | null; eventType?: MatchEventType },
) {
  return prisma.$transaction(
    async (tx) => {
      const formation = await tx.formation.findUniqueOrThrow({
        where: { id: formationId },
        include: { players: true, substitutions: true, events: true },
      });
      if (!formation.events.some((e) => e.id === eventId)) return null;
      validateMatchTimeline(
        formation.players,
        formation.substitutions,
        formation.events.map((e) => (e.id === eventId ? { ...e, ...data } : e)),
        formation.duration,
      );
      return tx.matchEvent.update({ where: { id: eventId }, data, include: { player: true } });
    },
    { isolationLevel: 'Serializable' },
  );
}
