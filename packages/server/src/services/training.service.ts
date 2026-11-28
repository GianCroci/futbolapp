import { AppError } from '../middleware/error';
import { badRequest, text, date, integer, validItems } from '../utils/validation';

import { prisma } from '../config/prisma';
import { Prisma } from '@prisma/client';
import { trainingScope } from '../utils/trainingAccess';
import { validateWeek } from './trainingWeeks.service';

interface CreateTrainingData {
  weekId?: string | null;
  name: string;
  date: string;
  generalNotes?: string;
  teamId?: string | null;
  objective?: string | null;
  location?: string | null;
}

interface UpdateTrainingData {
  weekId?: string | null;
  expectedUpdatedAt?: string;
  name?: string;
  date?: string;
  generalNotes?: string;
  diagram?: any;
  teamId?: string | null;
  objective?: string | null;
  location?: string | null;
}

interface CreateStageData {
  name: string;
  notes?: string;
}

interface UpdateStageData {
  expectedUpdatedAt?: string;
  name?: string;
  notes?: string;
  duration?: number;
  objective?: string | null;
  exerciseIds?: string[];
}

/**
 * Validate a `diagram` payload for update().
 * Accepts `null`/`undefined` (clearing the column) or the new shape
 * `{ diagrams: [{ id: string, name: string, items: array }] }`.
 * Legacy `{ items }` writes are intentionally rejected — the client always
 * sends the new shape.
 */
export function isValidDiagramsPayload(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value !== 'object' || Array.isArray(value)) return false;

  const diagrams = (value as { diagrams?: unknown }).diagrams;
  if (!Array.isArray(diagrams)) return false;

  if (diagrams.length > 30 || new Set(diagrams.map((d) => d?.id)).size !== diagrams.length)
    return false;
  return diagrams.every((entry) => {
    if (typeof entry !== 'object' || entry === null) return false;
    const { id, name, items } = entry as Record<string, unknown>;
    return (
      typeof id === 'string' &&
      id.length > 0 &&
      typeof name === 'string' &&
      name.length > 0 &&
      validItems(items)
    );
  });
}

export async function getAllByUser(userId: string, limit = 24, cursor?: string, weekId?: string) {
  const sessions = await prisma.trainingSession.findMany({
    where: {
      ...trainingScope(userId),
      ...(weekId !== undefined && { weekId: weekId === 'none' ? null : weekId }),
    },
    include: {
      week: true,
      _count: { select: { stages: true } },
      stages: { orderBy: { order: 'asc' } },
      team: { select: { userId: true, members: { where: { userId }, select: { role: true } } } },
    },
    orderBy: [{ date: weekId && weekId !== 'none' ? 'asc' : 'desc' }, { id: 'desc' }],
    take: limit + 1,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
  });
  return sessions.map((session) => ({
    ...session,
    accessRole:
      session.userId === userId || session.team?.members.some((member) => member.role === 'EDITOR')
        ? 'EDITOR'
        : 'VIEWER',
  }));
}

export async function getById(id: string, userId: string) {
  const session = await prisma.trainingSession.findFirst({
    where: { id, ...trainingScope(userId) },
    include: {
      week: true,
      team: { select: { userId: true, members: { where: { userId }, select: { role: true } } } },
      attendance: true,
      stages: { orderBy: { order: 'asc' } },
    },
  });
  if (!session) return null;
  const editable =
    session.userId === userId ||
    session.team?.userId === userId ||
    session.team?.members.some((m) => m.role === 'EDITOR');
  return { ...session, accessRole: editable ? 'EDITOR' : 'VIEWER' };
}

export async function create(userId: string, data: CreateTrainingData) {
  text(data.name, 'Nombre');
  date(data.date);
  const team = data.teamId
    ? await prisma.team.findFirst({
        where: {
          id: data.teamId,
          OR: [{ userId }, { members: { some: { userId, role: 'EDITOR' } } }],
        },
      })
    : null;
  if (data.teamId && !team) badRequest('No tenés permiso para planificar con ese equipo');
  if (data.weekId)
    await validateWeek(userId, data.weekId, team?.id ?? null, team?.userId ?? userId);
  return prisma.$transaction(async (tx) => {
    const session = await tx.trainingSession.create({
      data: {
        userId: team?.userId ?? userId,
        weekId: data.weekId || null,
        name: text(data.name, 'Nombre'),
        date: new Date(data.date),
        generalNotes: data.generalNotes ?? null,
        teamId: data.teamId || null,
        objective: data.objective || null,
        location: data.location || null,
      },
    });

    await tx.trainingStage.createMany({
      data: [
        { sessionId: session.id, name: 'Entrada en calor', order: 0 },
        { sessionId: session.id, name: 'Puesta a punto', order: 1 },
        { sessionId: session.id, name: 'Ejercicio principal', order: 2 },
      ],
    });

    return tx.trainingSession.findUniqueOrThrow({
      where: { id: session.id },
      include: { week: true, stages: { orderBy: { order: 'asc' } } },
    });
  });
}

export async function update(id: string, userId: string, data: UpdateTrainingData) {
  if (data.name !== undefined) data.name = text(data.name, 'Nombre');
  if (data.date !== undefined) date(data.date);
  if (data.generalNotes) text(data.generalNotes, 'Notas', 10000);
  if (data.objective) text(data.objective, 'Objetivo', 1000);
  if (data.location) text(data.location, 'Lugar', 200);
  const targetTeam = data.teamId
    ? await prisma.team.findFirst({
        where: {
          id: data.teamId,
          OR: [{ userId }, { members: { some: { userId, role: 'EDITOR' } } }],
        },
      })
    : null;
  if (data.teamId && !targetTeam) badRequest('Equipo inválido');
  if (data.diagram !== undefined && !isValidDiagramsPayload(data.diagram)) {
    const error = new Error('Formato inválido del campo diagrama') as AppError;
    error.statusCode = 400;
    throw error;
  }

  return prisma.$transaction(
    async (tx) => {
      const session = await tx.trainingSession.findFirst({
        where: { id, ...trainingScope(userId, true) },
      });
      if (!session) return null;
      assertVersion(data.expectedUpdatedAt, session.updatedAt);
      const nextTeamId = data.teamId !== undefined ? data.teamId || null : session.teamId;
      const nextOwner = data.teamId !== undefined ? (targetTeam?.userId ?? userId) : session.userId;
      if (data.weekId) await validateWeek(userId, data.weekId, nextTeamId, nextOwner);
      if (
        session.teamId &&
        data.teamId !== undefined &&
        data.teamId !== session.teamId &&
        session.userId !== userId
      )
        badRequest('Solo el propietario puede cambiar el equipo de esta sesión');
      if (data.teamId !== undefined && data.teamId !== session.teamId)
        await tx.trainingAttendance.deleteMany({ where: { sessionId: id } });
      return tx.trainingSession.update({
        where: { id },
        data: {
          ...(data.weekId !== undefined
            ? { weekId: data.weekId || null }
            : nextTeamId !== session.teamId
              ? { weekId: null }
              : {}),
          ...(data.name !== undefined && { name: data.name }),
          ...(data.date !== undefined && { date: new Date(data.date) }),
          ...(data.generalNotes !== undefined && { generalNotes: data.generalNotes }),
          ...(data.diagram !== undefined && {
            diagram: data.diagram === null ? Prisma.DbNull : data.diagram,
          }),
          ...(data.teamId !== undefined && { teamId: data.teamId || null }),
          ...(data.teamId !== undefined && { userId: targetTeam?.userId ?? userId }),
          ...(data.objective !== undefined && { objective: data.objective }),
          ...(data.location !== undefined && { location: data.location }),
        },
        include: { week: true, attendance: true, stages: { orderBy: { order: 'asc' } } },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

function assertVersion(expected: string | undefined, actual: Date) {
  if (expected && new Date(expected).getTime() !== actual.getTime()) {
    throw Object.assign(
      new Error(
        'La planificación cambió desde que la abriste. Recargá para revisar la nueva versión; el borrador del diagrama se conserva.',
      ),
      { statusCode: 409 },
    );
  }
}

export async function remove(id: string, userId: string) {
  const session = await prisma.trainingSession.findFirst({
    where: { id, ...trainingScope(userId, true) },
  });
  if (!session) return null;

  await prisma.trainingSession.delete({ where: { id } });
}

export async function addStage(sessionId: string, userId: string, data: CreateStageData) {
  text(data.name, 'Nombre de etapa');
  const session = await prisma.trainingSession.findFirst({
    where: { id: sessionId, ...trainingScope(userId, true) },
  });
  if (!session) return null;

  const maxStage = await prisma.trainingStage.aggregate({
    where: { sessionId },
    _max: { order: true },
  });

  const nextOrder = (maxStage._max.order ?? -1) + 1;

  return prisma.trainingStage.create({
    data: {
      sessionId,
      name: data.name,
      order: nextOrder,
      notes: data.notes ?? null,
    },
  });
}

export async function updateStage(
  sessionId: string,
  stageId: string,
  userId: string,
  data: UpdateStageData,
) {
  if (data.name !== undefined) data.name = text(data.name, 'Nombre de etapa');
  if (data.duration !== undefined) integer(data.duration, 'Duración', 1, 240);
  if (data.objective) text(data.objective, 'Objetivo', 1000);
  const session = await prisma.trainingSession.findFirst({
    where: { id: sessionId, ...trainingScope(userId, true) },
  });
  if (!session) return null;

  const stage = await prisma.trainingStage.findFirst({ where: { id: stageId, sessionId } });
  if (!stage) return null;
  assertVersion(data.expectedUpdatedAt, stage.updatedAt);

  let exercises: Prisma.InputJsonValue | undefined;
  if (data.exerciseIds !== undefined) {
    if (
      !Array.isArray(data.exerciseIds) ||
      data.exerciseIds.length > 15 ||
      data.exerciseIds.some((id) => typeof id !== 'string') ||
      new Set(data.exerciseIds).size !== data.exerciseIds.length
    )
      badRequest('Ejercicios inválidos');
    const templates = await prisma.exerciseTemplate.findMany({
      where: { id: { in: data.exerciseIds }, userId },
    });
    const stored = Array.isArray(stage.exercises) ? stage.exercises : [];
    exercises = data.exerciseIds.map((id) => {
      const snapshot = stored.find(
        (value) => value && typeof value === 'object' && !Array.isArray(value) && value.id === id,
      );
      if (snapshot) return snapshot;
      const template = templates.find((t) => t.id === id);
      if (!template) badRequest('Los nuevos ejercicios deben pertenecer a tu biblioteca');
      if (!validItems((template.diagram as { items?: unknown })?.items))
        badRequest('El diagrama del ejercicio es inválido');
      return {
        id: template.id,
        name: template.name,
        duration: template.duration,
        diagram: template.diagram,
        objective: template.objective,
      };
    }) as Prisma.InputJsonValue;
  }

  return prisma.trainingStage
    .update({
      where: { id: stageId, updatedAt: stage.updatedAt },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.notes !== undefined && { notes: data.notes }),
        ...(data.duration !== undefined && { duration: data.duration }),
        ...(data.objective !== undefined && { objective: data.objective }),
        ...(exercises !== undefined && { exercises }),
      },
    })
    .catch((error: { code?: string }) => {
      if (error.code === 'P2025')
        throw Object.assign(
          new Error('Otra persona modificó esta etapa. Recargá antes de continuar.'),
          { statusCode: 409 },
        );
      throw error;
    });
}

export async function removeStage(sessionId: string, stageId: string, userId: string) {
  const session = await prisma.trainingSession.findFirst({
    where: { id: sessionId, ...trainingScope(userId, true) },
  });
  if (!session) return null;

  const stage = await prisma.trainingStage.findFirst({ where: { id: stageId, sessionId } });
  if (!stage) return null;

  await prisma.trainingStage.delete({ where: { id: stageId } });
}

export async function reorderStages(sessionId: string, userId: string, order: string[]) {
  const session = await prisma.trainingSession.findFirst({
    where: { id: sessionId, ...trainingScope(userId, true) },
  });
  if (!session) return null;

  const existingStages = await prisma.trainingStage.findMany({
    where: { sessionId },
    select: { id: true },
  });

  const validIds = new Set(existingStages.map((s) => s.id));

  for (const id of order) {
    if (!validIds.has(id)) {
      throw new Error(`La etapa ${id} no pertenece a esta sesión`);
    }
  }

  if (order.length !== existingStages.length || new Set(order).size !== order.length) {
    throw new Error('El orden debe incluir todas las etapas de la sesión');
  }

  await prisma.$transaction(
    order.map((stageId, index) =>
      prisma.trainingStage.update({
        where: { id: stageId },
        data: { order: index },
      }),
    ),
  );

  return prisma.trainingStage.findMany({
    where: { sessionId },
    orderBy: { order: 'asc' },
  });
}
