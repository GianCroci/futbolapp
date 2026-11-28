import { Router, Request, Response, NextFunction } from 'express';
import { randomBytes, createHash } from 'crypto';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { prisma } from '../config/prisma';
import { badRequest } from '../utils/validation';
import { insightsLimit } from '../middleware/rateLimit';
const router = Router();
export const publicRoutes = Router();
router.use(requireAuth);
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const token = () => randomBytes(32).toString('base64url');
const handle =
  (fn: (req: AuthRequest, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthRequest, res)).catch(next);
  };
async function owner(teamId: string, userId: string) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team)
    throw Object.assign(new Error('Solo el propietario puede administrar accesos'), {
      statusCode: 403,
    });
  return team;
}
router.get(
  '/teams/:teamId/members',
  handle(async (req, res) => {
    await owner(req.params.teamId as string, req.user!.userId);
    return res.json(
      await prisma.teamMember.findMany({
        where: { teamId: req.params.teamId as string },
        include: { user: { select: { name: true, email: true } } },
      }),
    );
  }),
);
router.post(
  '/teams/:teamId/invitations',
  handle(async (req, res) => {
    await owner(req.params.teamId as string, req.user!.userId);
    if (!['EDITOR', 'VIEWER'].includes(req.body.role)) badRequest('Rol inválido');
    const raw = token();
    await prisma.teamInvitation.create({
      data: {
        teamId: req.params.teamId as string,
        role: req.body.role,
        tokenHash: hash(raw),
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    });
    return res.status(201).json({ token: raw });
  }),
);
router.post(
  '/accept',
  handle(async (req, res) => {
    if (typeof req.body.token !== 'string' || req.body.token.length > 200)
      badRequest('Invitación inválida');
    const result = await prisma.$transaction(
      async (tx) => {
        const invite = await tx.teamInvitation.findUnique({
          where: { tokenHash: hash(req.body.token) },
          include: { team: true },
        });
        if (!invite || invite.expiresAt < new Date())
          badRequest('La invitación expiró o ya fue utilizada');
        if (invite.team.userId !== req.user!.userId)
          await tx.teamMember.upsert({
            where: { teamId_userId: { teamId: invite.teamId, userId: req.user!.userId } },
            create: { teamId: invite.teamId, userId: req.user!.userId, role: invite.role },
            update: { role: invite.role },
          });
        await tx.teamInvitation.delete({ where: { id: invite.id } });
        return { teamId: invite.teamId, name: invite.team.name };
      },
      { isolationLevel: 'Serializable' },
    );
    return res.json(result);
  }),
);
router.delete(
  '/teams/:teamId/members/:memberId',
  handle(async (req, res) => {
    await owner(req.params.teamId as string, req.user!.userId);
    await prisma.teamMember.deleteMany({
      where: { id: req.params.memberId as string, teamId: req.params.teamId as string },
    });
    return res.status(204).send();
  }),
);
router.delete(
  '/teams/:teamId/invitations',
  handle(async (req, res) => {
    await owner(req.params.teamId as string, req.user!.userId);
    await prisma.teamInvitation.deleteMany({ where: { teamId: req.params.teamId as string } });
    return res.status(204).send();
  }),
);
async function formationForStaff(id: string, userId: string) {
  const formation = await prisma.formation.findFirst({
    where: { id, team: { OR: [{ userId }, { members: { some: { userId, role: 'EDITOR' } } }] } },
    include: { players: { include: { player: true } } },
  });
  if (!formation) throw Object.assign(new Error('Formación no encontrada'), { statusCode: 404 });
  return formation;
}
router.get(
  '/formations/:id/callups',
  handle(async (req, res) => {
    await formationForStaff(req.params.id as string, req.user!.userId);
    return res.json(
      await prisma.callupResponse.findMany({
        where: { formationId: req.params.id as string },
        select: { playerId: true, status: true, updatedAt: true },
      }),
    );
  }),
);
router.post(
  '/formations/:id/callups',
  handle(async (req, res) => {
    const formation = await formationForStaff(req.params.id as string, req.user!.userId);
    if (!formation.players.length) badRequest('Agregá jugadores a la formación primero');
    const links = formation.players.map((p) => ({
      playerId: p.playerId,
      name: p.player.name,
      token: token(),
    }));
    await prisma.$transaction(
      links.map((link) =>
        prisma.callupResponse.upsert({
          where: { formationId_playerId: { formationId: formation.id, playerId: link.playerId } },
          create: {
            formationId: formation.id,
            playerId: link.playerId,
            tokenHash: hash(link.token),
          },
          update: { tokenHash: hash(link.token) },
        }),
      ),
    );
    return res.json(links);
  }),
);
router.delete(
  '/formations/:id/callups',
  handle(async (req, res) => {
    await formationForStaff(req.params.id as string, req.user!.userId);
    await prisma.callupResponse.deleteMany({ where: { formationId: req.params.id as string } });
    return res.status(204).send();
  }),
);
publicRoutes.use('/callups', insightsLimit);
publicRoutes.get(
  '/callups/:token',
  handle(async (req, res) => {
    const call = await prisma.callupResponse.findUnique({
      where: { tokenHash: hash(req.params.token as string) },
      include: {
        player: { select: { name: true } },
        formation: { select: { name: true, opponent: true, matchDate: true } },
      },
    });
    if (!call) return res.status(404).json({ error: 'El enlace no existe o fue revocado' });
    return res.json({ player: call.player.name, formation: call.formation, status: call.status });
  }),
);
publicRoutes.post(
  '/callups/:token',
  handle(async (req, res) => {
    if (!['CONFIRMED', 'DECLINED'].includes(req.body.status)) badRequest('Respuesta inválida');
    const call = await prisma.callupResponse.findUnique({
      where: { tokenHash: hash(req.params.token as string) },
    });
    if (!call) return res.status(404).json({ error: 'El enlace no existe o fue revocado' });
    await prisma.callupResponse.update({
      where: { id: call.id },
      data: { status: req.body.status },
    });
    return res.json({ status: req.body.status });
  }),
);
export default router;
