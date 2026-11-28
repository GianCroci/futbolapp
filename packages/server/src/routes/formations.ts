import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import * as service from '../services/formation.service';
import { prisma } from '../config/prisma';
import { badRequest, text, date, score, integer } from '../utils/validation';

const router = Router({ mergeParams: true });
router.use(requireAuth);
const handle =
  (fn: (req: AuthRequest, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthRequest, res)).catch(next);
  };
router.get(
  '/',
  handle(async (req, res) => {
    const limit = integer(Number(req.query.limit || 24), 'Tamaño de página', 1, 100);
    const result = await service.listFormations(
      req.params.teamId as string,
      req.teamOwnerId ?? req.user!.userId,
      limit,
      typeof req.query.cursor === 'string' ? req.query.cursor : undefined,
    );
    if (!result) return res.status(404).json({ error: 'Equipo no encontrado' });
    res.setHeader('X-Next-Cursor', result.length > limit ? result[limit - 1].id : '');
    return res.json(result.slice(0, limit));
  }),
);
router.get(
  '/:formationId',
  handle(async (req, res) => {
    const result = await service.getFormation(
      req.params.teamId as string,
      req.params.formationId as string,
      req.teamOwnerId ?? req.user!.userId,
    );
    return result
      ? res.json({ ...result, accessRole: req.teamRole })
      : res.status(404).json({ error: 'Formación no encontrada' });
  }),
);
router.post(
  '/',
  handle(async (req, res) => {
    const result = await service.createFormation(
      req.params.teamId as string,
      req.teamOwnerId ?? req.user!.userId,
      req.body,
    );
    return result
      ? res.status(201).json(result)
      : res.status(404).json({ error: 'Equipo no encontrado' });
  }),
);
router.put(
  '/:formationId',
  handle(async (req, res) => {
    const result = await service.updateFormation(
      req.params.teamId as string,
      req.params.formationId as string,
      req.teamOwnerId ?? req.user!.userId,
      req.body,
    );
    return result ? res.json(result) : res.status(404).json({ error: 'Formación no encontrada' });
  }),
);
router.delete(
  '/:formationId',
  handle(async (req, res) => {
    const result = await service.deleteFormation(
      req.params.teamId as string,
      req.params.formationId as string,
      req.teamOwnerId ?? req.user!.userId,
    );
    return result
      ? res.status(204).send()
      : res.status(404).json({ error: 'Formación no encontrada' });
  }),
);
router.patch(
  '/:formationId/players/:playerId/rating',
  handle(async (req, res) => {
    const result = await service.updatePlayerRating(
      req.params.teamId as string,
      req.params.formationId as string,
      req.params.playerId as string,
      req.teamOwnerId ?? req.user!.userId,
      req.body.rating,
    );
    return result ? res.json(result) : res.status(404).json({ error: 'Jugador no encontrado' });
  }),
);
router.post(
  '/:formationId/duplicate',
  handle(async (req, res) => {
    const source = await service.getFormation(
      req.params.teamId as string,
      req.params.formationId as string,
      req.teamOwnerId ?? req.user!.userId,
    );
    if (!source) return res.status(404).json({ error: 'Formación no encontrada' });
    const result = await service.createFormation(
      source.teamId,
      req.teamOwnerId ?? req.user!.userId,
      {
        name: `${source.name.slice(0, 180)} · copia`,
        status: 'DRAFT',
        formationType: source.formationType,
        season: source.season,
        duration: source.duration,
        location: source.location,
        players: source.players
          .filter((p) => !p.player.archivedAt)
          .map((p) => ({
            playerId: p.playerId,
            positionX: p.positionX,
            positionY: p.positionY,
            slotPosition: p.slotPosition,
            isSubstitute: p.isSubstitute,
          })),
      },
    );
    return res.status(201).json(result);
  }),
);
router.patch(
  '/:formationId',
  handle(async (req, res) => {
    const current = await service.getFormation(
      req.params.teamId as string,
      req.params.formationId as string,
      req.teamOwnerId ?? req.user!.userId,
    );
    if (!current) return res.status(404).json({ error: 'Formación no encontrada' });
    const data: Record<string, unknown> = {};
    for (const key of ['comments', 'opponent', 'videoNotes'] as const)
      if (key in req.body) {
        const value = req.body[key];
        data[key] =
          value == null || value === '' ? null : text(value, key, key === 'opponent' ? 200 : 10000);
      }
    if ('videoUrl' in req.body) {
      const value = req.body.videoUrl;
      if (value && (typeof value !== 'string' || !/^https:\/\//.test(value)))
        badRequest('Usá un enlace HTTPS para el video');
      data.videoUrl = value || null;
    }
    if ('matchDate' in req.body)
      data.matchDate = req.body.matchDate ? date(req.body.matchDate) : null;
    if ('scoreHome' in req.body || 'scoreAway' in req.body) {
      const home = 'scoreHome' in req.body ? req.body.scoreHome : current.scoreHome;
      const away = 'scoreAway' in req.body ? req.body.scoreAway : current.scoreAway;
      score(home, away);
      data.scoreHome = home;
      data.scoreAway = away;
    }
    if ('status' in req.body) {
      if (!['DRAFT', 'PLANNED', 'PLAYED'].includes(req.body.status)) badRequest('Estado inválido');
      const team = await prisma.team.findUniqueOrThrow({ where: { id: current.teamId } });
      if (
        req.body.status !== 'DRAFT' &&
        current.players.filter((p) => !p.isSubstitute).length !== team.starters
      )
        badRequest(`Completá los ${team.starters} titulares antes de confirmar`);
      data.status = req.body.status;
    }
    if ('duration' in req.body) data.duration = integer(req.body.duration, 'Duración', 10, 150);
    if (!Object.keys(data).length) badRequest('No hay campos para actualizar');
    return res.json(await prisma.formation.update({ where: { id: current.id }, data }));
  }),
);
export default router;
