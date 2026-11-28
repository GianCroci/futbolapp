import { Router, Request, Response, NextFunction } from 'express';
import { Position, Prisma } from '@prisma/client';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { teamContext } from '../middleware/teamContext';
import { trainingScope } from '../utils/trainingAccess';
import { prisma } from '../config/prisma';
import { badRequest, text, date, integer, validItems } from '../utils/validation';

const router = Router();
router.use(requireAuth);
router.use('/teams/:teamId', teamContext);
const handle =
  (fn: (req: AuthRequest, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthRequest, res)).catch(next);
  };
async function ownedTeam(id: string, userId: string) {
  const team = await prisma.team.findFirst({
    where: { id, OR: [{ userId }, { members: { some: { userId } } }] },
  });
  if (!team) throw Object.assign(new Error('Equipo no encontrado'), { statusCode: 404 });
  return team;
}

router.get(
  '/overview',
  handle(async (req, res) => {
    const userId = req.user!.userId;
    const from = typeof req.query.from === 'string' ? date(req.query.from) : undefined;
    const to = typeof req.query.to === 'string' ? date(req.query.to) : undefined;
    const dateRange = {
      ...(from && { gte: from }),
      ...(to && { lte: new Date(to.getTime() + 86400000 - 1) }),
    };
    const fixtureRange = {
      ...(from && { gte: from.toISOString().slice(0, 10) }),
      ...(to && { lte: to.toISOString().slice(0, 10) }),
    };
    const [teams, sessions, fixtures, drafts] = await Promise.all([
      prisma.team.findMany({
        where: { OR: [{ userId }, { members: { some: { userId } } }] },
        include: {
          _count: { select: { players: { where: { archivedAt: null } }, formations: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.trainingSession.findMany({
        where: { ...trainingScope(userId), ...((from || to) && { date: dateRange }) },
        include: { stages: true, team: { select: { name: true } } },
        orderBy: { date: 'asc' },
        take: 500,
      }),
      prisma.fixtureEntry.findMany({
        where: {
          team: { OR: [{ userId }, { members: { some: { userId } } }] },
          ...((from || to) && { OR: [{ date: fixtureRange }, { date: null }] }),
        },
        include: { team: { select: { name: true } } },
        orderBy: [{ date: 'asc' }, { matchDay: 'asc' }],
        take: 500,
      }),
      prisma.formation.findMany({
        where: { team: { OR: [{ userId }, { members: { some: { userId } } }] }, status: 'DRAFT' },
        include: { team: { select: { name: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 6,
      }),
    ]);
    return res.json({ teams, sessions, fixtures, drafts });
  }),
);

router.patch(
  '/teams/:teamId/settings',
  handle(async (req, res) => {
    const team = await ownedTeam(req.params.teamId as string, req.user!.userId);
    const data = {
      season: text(req.body.season ?? team.season, 'Temporada', 40),
      competition: req.body.competition ? text(req.body.competition, 'Competencia', 200) : null,
      matchDuration: integer(req.body.matchDuration ?? team.matchDuration, 'Duración', 10, 150),
      starters: integer(req.body.starters ?? team.starters, 'Titulares', 5, 11),
      maxSubs: integer(req.body.maxSubs ?? team.maxSubs, 'Suplentes', 0, 15),
    };
    return res.json(await prisma.team.update({ where: { id: team.id }, data }));
  }),
);

router.get(
  '/teams/:teamId/export',
  handle(async (req, res) => {
    const team = await ownedTeam(req.params.teamId as string, req.user!.userId);
    const [players, formations, fixtures, injuries, training] = await Promise.all([
      prisma.player.findMany({ where: { teamId: team.id } }),
      prisma.formation.findMany({
        where: { teamId: team.id },
        include: { players: true, events: true, substitutions: true },
      }),
      prisma.fixtureEntry.findMany({ where: { teamId: team.id } }),
      prisma.injury.findMany({ where: { teamId: team.id } }),
      prisma.trainingSession.findMany({
        where: { teamId: team.id },
        include: { stages: true, attendance: true },
      }),
    ]);
    res.setHeader('Content-Disposition', 'attachment; filename="equipo.json"');
    return res.json({
      version: 1,
      exportedAt: new Date().toISOString(),
      team,
      players,
      formations,
      fixtures,
      injuries,
      training,
    });
  }),
);

router.post(
  '/teams/:teamId/import-players',
  handle(async (req, res) => {
    const team = await ownedTeam(req.params.teamId as string, req.user!.userId);
    if (
      !Array.isArray(req.body.players) ||
      !req.body.players.length ||
      req.body.players.length > 200
    )
      badRequest('Importá entre 1 y 200 jugadores');
    const players = req.body.players.map((row: Record<string, unknown>) => {
      const name = text(row.name, 'Nombre');
      if (!Object.values(Position).includes(row.position as Position))
        badRequest(`Posición inválida para ${name}`);
      return {
        name,
        position: row.position as Position,
        dorsal:
          row.dorsal == null || row.dorsal === ''
            ? null
            : integer(Number(row.dorsal), 'Dorsal', 1, 99),
        teamId: team.id,
      };
    });
    return res
      .status(201)
      .json(
        await prisma.$transaction(
          players.map((p: Prisma.PlayerCreateManyInput) => prisma.player.create({ data: p })),
        ),
      );
  }),
);

router.patch(
  '/teams/:teamId/players/:playerId/profile',
  handle(async (req, res) => {
    await ownedTeam(req.params.teamId as string, req.user!.userId);
    const player = await prisma.player.findFirst({
      where: { id: req.params.playerId as string, teamId: req.params.teamId as string },
    });
    if (!player) return res.status(404).json({ error: 'Jugador no encontrado' });
    const data: Prisma.PlayerUpdateInput = {};
    if ('availability' in req.body) {
      if (!['AVAILABLE', 'DOUBTFUL', 'UNAVAILABLE', 'SUSPENDED'].includes(req.body.availability))
        badRequest('Disponibilidad inválida');
      data.availability = req.body.availability;
    }
    if ('preferredFoot' in req.body) {
      if (
        req.body.preferredFoot != null &&
        !['RIGHT', 'LEFT', 'BOTH'].includes(req.body.preferredFoot)
      )
        badRequest('Pierna hábil inválida');
      data.preferredFoot = req.body.preferredFoot;
    }
    if ('notes' in req.body)
      data.notes = req.body.notes ? text(req.body.notes, 'Observaciones', 5000) : null;
    if ('alternatePositions' in req.body) {
      if (
        !Array.isArray(req.body.alternatePositions) ||
        !req.body.alternatePositions.every((p: Position) => Object.values(Position).includes(p))
      )
        badRequest('Posiciones inválidas');
      data.alternatePositions = [...new Set(req.body.alternatePositions)] as string[];
    }
    if ('archived' in req.body) {
      if (typeof req.body.archived !== 'boolean') badRequest('Estado inválido');
      data.archivedAt = req.body.archived ? new Date() : null;
    }
    return res.json(await prisma.player.update({ where: { id: player.id }, data }));
  }),
);

router.get(
  '/teams/:teamId/players/:playerId/history',
  handle(async (req, res) => {
    await ownedTeam(req.params.teamId as string, req.user!.userId);
    const player = await prisma.player.findFirst({
      where: { id: req.params.playerId as string, teamId: req.params.teamId as string },
      include: {
        formations: {
          include: {
            formation: {
              select: {
                id: true,
                name: true,
                matchDate: true,
                opponent: true,
                status: true,
                season: true,
              },
            },
          },
          orderBy: { formation: { date: 'desc' } },
          take: 100,
        },
        injuries: { orderBy: { incidentDate: 'desc' } },
        matchEvents: { orderBy: { minute: 'asc' } },
      },
    });
    return player ? res.json(player) : res.status(404).json({ error: 'Jugador no encontrado' });
  }),
);

router.post(
  '/training/:id/duplicate',
  handle(async (req, res) => {
    const source = await prisma.trainingSession.findFirst({
      where: { id: req.params.id as string, ...trainingScope(req.user!.userId, true) },
      include: { stages: true },
    });
    if (!source) return res.status(404).json({ error: 'Entrenamiento no encontrado' });
    return res.status(201).json(
      await prisma.trainingSession.create({
        data: {
          userId: source.teamId ? source.userId : req.user!.userId,
          name: `${source.name.slice(0, 180)} · copia`,
          weekId: source.weekId,
          date: req.body.date ? date(req.body.date) : new Date(),
          generalNotes: source.generalNotes,
          teamId: source.teamId,
          objective: source.objective,
          location: source.location,
          diagram: source.diagram ?? Prisma.JsonNull,
          stages: {
            create: source.stages.map((s) => ({
              name: s.name,
              notes: s.notes,
              order: s.order,
              duration: s.duration,
              objective: s.objective,
              exercises: s.exercises ?? Prisma.JsonNull,
            })),
          },
        },
        include: { stages: true },
      }),
    );
  }),
);

router.put(
  '/training/:id/attendance',
  handle(async (req, res) => {
    const session = await prisma.trainingSession.findFirst({
      where: { id: req.params.id as string, ...trainingScope(req.user!.userId, true) },
    });
    if (!session?.teamId)
      return res
        .status(404)
        .json({ error: 'Asociá el entrenamiento a un equipo para registrar asistencia' });
    if (!Array.isArray(req.body.attendance) || req.body.attendance.length > 200)
      badRequest('Asistencia inválida');
    const rows: { playerId: string; status: string }[] = req.body.attendance;
    if (
      new Set(rows.map((r) => r.playerId)).size !== rows.length ||
      rows.some((r) => !['PENDING', 'PRESENT', 'ABSENT', 'EXCUSED'].includes(r.status))
    )
      badRequest('Estados de asistencia inválidos');
    const count = await prisma.player.count({
      where: { teamId: session.teamId, id: { in: rows.map((r) => r.playerId) } },
    });
    if (count !== rows.length) badRequest('Todos los jugadores deben pertenecer al equipo');
    await prisma.$transaction(
      rows.map((r) =>
        prisma.trainingAttendance.upsert({
          where: { sessionId_playerId: { sessionId: session.id, playerId: r.playerId } },
          create: { sessionId: session.id, ...r },
          update: { status: r.status },
        }),
      ),
    );
    return res.json(await prisma.trainingAttendance.findMany({ where: { sessionId: session.id } }));
  }),
);

router.put(
  '/templates/:id',
  handle(async (req, res) => {
    const source = await prisma.exerciseTemplate.findFirst({
      where: { id: req.params.id as string, userId: req.user!.userId },
    });
    if (!source) return res.status(404).json({ error: 'Ejercicio no encontrado' });
    if (req.body.diagram !== undefined && !validItems(req.body.diagram?.items))
      badRequest('Diagrama inválido');
    const tags = req.body.tags ?? source.tags;
    if (
      !Array.isArray(tags) ||
      tags.length > 10 ||
      !tags.every((t) => typeof t === 'string' && t.length <= 40)
    )
      badRequest('Etiquetas inválidas');
    return res.json(
      await prisma.exerciseTemplate.update({
        where: { id: source.id },
        data: {
          name: text(req.body.name ?? source.name, 'Nombre'),
          objective: req.body.objective ? text(req.body.objective, 'Objetivo', 1000) : null,
          duration: integer(req.body.duration ?? source.duration, 'Duración', 1, 240),
          playerCount:
            req.body.playerCount == null
              ? null
              : integer(req.body.playerCount, 'Jugadores', 1, 100),
          materials: req.body.materials ? text(req.body.materials, 'Materiales', 1000) : null,
          tags,
          ...(req.body.diagram !== undefined && { diagram: req.body.diagram }),
        },
      }),
    );
  }),
);
export default router;
