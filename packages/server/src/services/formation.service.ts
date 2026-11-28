import { FormationType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { badRequest, text, integer, score, date } from '../utils/validation';
import { validateMatchTimeline } from '../utils/matchTimeline';

const include = { players: { include: { player: true } } } as const;
export interface FormationPlayerInput {
  playerId: string;
  positionX: number;
  positionY: number;
  slotPosition: string;
  isSubstitute?: boolean;
  subInMinute?: number | null;
  subOutMinute?: number | null;
}
export interface FormationInput {
  name: string;
  formationType?: FormationType | null;
  matchDate?: string | null;
  scoreHome?: number | null;
  scoreAway?: number | null;
  opponent?: string | null;
  status?: string;
  location?: string;
  duration?: number;
  season?: string;
  fixtureEntryId?: string | null;
  expectedUpdatedAt?: string;
  players: FormationPlayerInput[];
}
export async function listFormations(teamId: string, userId: string, limit = 24, cursor?: string) {
  if (!(await prisma.team.findFirst({ where: { id: teamId, userId } }))) return null;
  return prisma.formation.findMany({
    where: { teamId },
    include: { _count: { select: { players: true } } },
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
    take: limit + 1,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
  });
}
export async function getFormation(teamId: string, formationId: string, userId: string) {
  return prisma.formation.findFirst({
    where: { id: formationId, teamId, team: { userId } },
    include,
  });
}
async function validate(
  teamId: string,
  userId: string,
  input: FormationInput,
  tx: Prisma.TransactionClient,
) {
  const team = await tx.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;
  const name = text(input.name, 'Nombre');
  const status = input.status ?? 'DRAFT';
  if (!['DRAFT', 'PLANNED', 'PLAYED'].includes(status)) badRequest('Estado inválido');
  const location = input.location ?? 'LOCAL';
  if (!['LOCAL', 'VISITANTE', 'NEUTRAL'].includes(location)) badRequest('Localía inválida');
  const duration = integer(input.duration ?? team.matchDuration, 'Duración', 10, 150);
  if (input.formationType != null && !Object.values(FormationType).includes(input.formationType))
    badRequest('Esquema inválido');
  score(input.scoreHome, input.scoreAway);
  if (!Array.isArray(input.players) || input.players.length > team.starters + team.maxSubs)
    badRequest('Cantidad de jugadores inválida');
  const ids = input.players.map((p) => p?.playerId);
  if (new Set(ids).size !== ids.length || ids.some((id) => typeof id !== 'string'))
    badRequest('No se puede repetir un jugador');
  const available = await tx.player.findMany({
    where: { id: { in: ids }, teamId },
    select: { id: true },
  });
  if (available.length !== ids.length) badRequest('Todos los jugadores deben pertenecer al equipo');
  const starters = input.players.filter((p) => !p.isSubstitute);
  if (starters.length > team.starters || (status !== 'DRAFT' && starters.length !== team.starters))
    badRequest(`La formación confirmada requiere ${team.starters} titulares`);
  if (input.players.length - starters.length > team.maxSubs) badRequest('Demasiados suplentes');
  if (new Set(input.players.map((p) => p.slotPosition)).size !== input.players.length)
    badRequest('No se pueden repetir posiciones en la cancha');
  for (const p of input.players) {
    text(p.slotPosition, 'Posición', 30);
    for (const coord of [p.positionX, p.positionY])
      if (typeof coord !== 'number' || !Number.isFinite(coord) || coord < 0 || coord > 100)
        badRequest('Coordenadas fuera de la cancha');
    if (p.isSubstitute !== undefined && typeof p.isSubstitute !== 'boolean')
      badRequest('Tipo de suplente inválido');
    for (const minute of [p.subInMinute, p.subOutMinute])
      if (minute != null) integer(minute, 'Minuto', 0, duration);
  }
  if (
    input.fixtureEntryId &&
    !(await tx.fixtureEntry.findFirst({ where: { id: input.fixtureEntryId, teamId } }))
  )
    badRequest('El partido del fixture no pertenece al equipo');
  return {
    name,
    status,
    location,
    duration,
    season: text(input.season ?? team.season, 'Temporada', 40),
    formationType: input.formationType ?? null,
    matchDate: input.matchDate ? date(input.matchDate) : null,
    scoreHome: input.scoreHome ?? null,
    scoreAway: input.scoreAway ?? null,
    opponent: input.opponent ? text(input.opponent, 'Rival') : null,
    fixtureEntryId: input.fixtureEntryId || null,
  };
}
export async function createFormation(teamId: string, userId: string, input: FormationInput) {
  return prisma.$transaction(async (tx) => {
    const data = await validate(teamId, userId, input, tx);
    if (!data) return null;
    return tx.formation.create({
      data: { ...data, teamId, players: { create: input.players.map(playerData) } },
      include,
    });
  });
}
export async function updateFormation(
  teamId: string,
  formationId: string,
  userId: string,
  input: FormationInput,
) {
  return prisma.$transaction(
    async (tx) => {
      const formation = await tx.formation.findFirst({
        where: { id: formationId, teamId, team: { userId } },
        include: { events: true, substitutions: true },
      });
      if (!formation) return null;
      if (
        input.expectedUpdatedAt &&
        new Date(input.expectedUpdatedAt).getTime() !== formation.updatedAt.getTime()
      )
        throw Object.assign(
          new Error(
            'La formación cambió desde que la abriste. Recargá para revisar la nueva versión; tu borrador local se conserva.',
          ),
          { statusCode: 409 },
        );
      const data = await validate(teamId, userId, input, tx);
      if (!data) return null;
      const ids = new Set(input.players.map((p) => p.playerId));
      validateMatchTimeline(
        input.players.map((p) => ({ ...p, isSubstitute: p.isSubstitute ?? false })),
        formation.substitutions,
        formation.events,
        data.duration,
      );
      if (
        formation.events.some((e) => !ids.has(e.playerId)) ||
        formation.substitutions.some((s) => !ids.has(s.playerInId) || !ids.has(s.playerOutId))
      )
        badRequest('No se puede quitar un jugador con eventos o cambios registrados');
      await tx.formationPlayer.deleteMany({
        where: { formationId, playerId: { notIn: [...ids] } },
      });
      await tx.callupResponse.deleteMany({ where: { formationId, playerId: { notIn: [...ids] } } });
      for (const raw of input.players) {
        const player = playerData(raw);
        await tx.formationPlayer.upsert({
          where: { formationId_playerId: { formationId, playerId: player.playerId } },
          create: { ...player, formationId },
          update: player,
        });
      }
      return tx.formation.update({ where: { id: formationId }, data, include });
    },
    { isolationLevel: 'Serializable' },
  );
}
function playerData(p: FormationPlayerInput) {
  return {
    playerId: p.playerId,
    positionX: p.positionX,
    positionY: p.positionY,
    slotPosition: p.slotPosition,
    isSubstitute: p.isSubstitute ?? false,
    subInMinute: p.subInMinute ?? null,
    subOutMinute: p.subOutMinute ?? null,
  };
}
export async function deleteFormation(teamId: string, formationId: string, userId: string) {
  const result = await prisma.formation.deleteMany({
    where: { id: formationId, teamId, team: { userId } },
  });
  return result.count > 0;
}
export async function updatePlayerRating(
  teamId: string,
  formationId: string,
  playerId: string,
  userId: string,
  rating: number | null,
) {
  if (rating !== null) integer(rating, 'Puntaje', 1, 10);
  if (!(await getFormation(teamId, formationId, userId))) return null;
  const found = await prisma.formationPlayer.findUnique({
    where: { formationId_playerId: { formationId, playerId } },
  });
  return found
    ? prisma.formationPlayer.update({
        where: { id: found.id },
        data: { rating },
        include: { player: true },
      })
    : null;
}
export { FormationType };
