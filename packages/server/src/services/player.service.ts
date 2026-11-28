import { Position, Prisma } from '@prisma/client';

import { prisma } from '../config/prisma';

interface PlayerInput {
  name: string;
  position: Position;
  dorsal?: number | null;
}

export async function listPlayers(teamId: string, userId: string, positions?: string[], archived = false) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;

  const where: Prisma.PlayerWhereInput = { teamId, archivedAt: archived ? { not: null } : null };
  if (positions && positions.length > 0) {
    const valid = positions.filter((p): p is Position =>
      Object.values(Position).includes(p as Position),
    );
    if (valid.length > 0) {
      where.position = { in: valid };
    }
  }

  return prisma.player.findMany({
    where,
    orderBy: [{ dorsal: { sort: 'asc', nulls: 'last' } }, { name: 'asc' }],
  });
}

export async function getPlayer(teamId: string, playerId: string, userId: string) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;

  return prisma.player.findFirst({
    where: { id: playerId, teamId },
  });
}

export async function createPlayer(teamId: string, userId: string, data: PlayerInput) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;

  return prisma.player.create({
    data: {
      name: data.name,
      position: data.position,
      dorsal: data.dorsal ?? null,
      teamId,
    },
  });
}

export async function updatePlayer(
  teamId: string,
  playerId: string,
  userId: string,
  data: Partial<PlayerInput>,
) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;

  const player = await prisma.player.findFirst({ where: { id: playerId, teamId } });
  if (!player) return null;

  return prisma.player.update({
    where: { id: playerId },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.position !== undefined && { position: data.position }),
      ...(data.dorsal !== undefined && { dorsal: data.dorsal }),
    },
  });
}

export async function deletePlayer(teamId: string, playerId: string, userId: string) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return false;

  const player = await prisma.player.findFirst({ where: { id: playerId, teamId } });
  if (!player) return false;

  await prisma.player.update({
    where: { id: playerId },
    data: { archivedAt: new Date(), dorsal: null },
  });
  return true;
}
