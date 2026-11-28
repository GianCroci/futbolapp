import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { badRequest, date, text } from '../utils/validation';

export function weekScope(userId: string, write = false): Prisma.TrainingWeekWhereInput {
  return {
    OR: [
      { userId, teamId: null },
      {
        team: {
          OR: [{ userId }, { members: { some: { userId, ...(write && { role: 'EDITOR' }) } } }],
        },
      },
    ],
  };
}

export async function listWeeks(userId: string) {
  const weeks = await prisma.trainingWeek.findMany({
    where: weekScope(userId),
    orderBy: [{ startDate: 'desc' }, { id: 'desc' }],
    include: {
      _count: { select: { sessions: true } },
      team: { select: { userId: true, members: { where: { userId }, select: { role: true } } } },
    },
  });
  return weeks.map((week) => ({
    ...week,
    accessRole:
      week.userId === userId ||
      week.team?.userId === userId ||
      week.team?.members.some((m) => m.role === 'EDITOR')
        ? 'EDITOR'
        : 'VIEWER',
  }));
}

export async function saveWeek(
  userId: string,
  input: { name: string; startDate: string; objective?: string; teamId?: string | null },
  id?: string,
) {
  const name = text(input.name, 'Nombre de la semana');
  const startDate = date(input.startDate, 'Inicio de semana');
  const objective = input.objective ? text(input.objective, 'Objetivo', 1000) : null;
  if (id) {
    const current = await prisma.trainingWeek.findFirst({
      where: { id, ...weekScope(userId, true) },
    });
    if (!current) return null;
    // The team is fixed: moving a week must never expose its existing sessions to another team.
    return prisma.trainingWeek.update({ where: { id }, data: { name, startDate, objective } });
  }
  const team = input.teamId
    ? await prisma.team.findFirst({
        where: {
          id: input.teamId,
          OR: [{ userId }, { members: { some: { userId, role: 'EDITOR' } } }],
        },
      })
    : null;
  if (input.teamId && !team) badRequest('No tenés permiso para planificar con ese equipo');
  return prisma.trainingWeek.create({
    data: { userId: team?.userId ?? userId, teamId: team?.id ?? null, name, startDate, objective },
  });
}

export async function removeWeek(userId: string, id: string) {
  const week = await prisma.trainingWeek.findFirst({ where: { id, ...weekScope(userId, true) } });
  if (!week) return null;
  // SetNull preserves all training sessions, diagrams and attendance.
  await prisma.trainingWeek.delete({ where: { id } });
  return true;
}

export async function validateWeek(
  userId: string,
  weekId: unknown,
  teamId: string | null,
  ownerId: string,
) {
  if (typeof weekId !== 'string' || !weekId) badRequest('Semana inválida');
  const week = await prisma.trainingWeek.findFirst({
    where: { id: weekId, ...weekScope(userId, true) },
  });
  if (!week || week.teamId !== teamId || week.userId !== ownerId)
    badRequest('Elegí una semana del mismo equipo o de tu planificación personal');
  return week;
}
