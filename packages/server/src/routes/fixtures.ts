import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';

import { prisma } from '../config/prisma';
import { text, date as validDate, score, integer, badRequest } from '../utils/validation';
const router = Router({ mergeParams: true });
function validateFixture(data: Record<string, unknown>) {
  if ('opponent' in data) text(data.opponent, 'Rival');
  if (data.date) validDate(data.date);
  if (data.matchDay != null) integer(data.matchDay, 'Fecha del torneo', 1, 500);
  if (data.location != null && !['LOCAL', 'VISITANTE', 'NEUTRAL'].includes(data.location as string))
    badRequest('Localía inválida');
  score(data.scoreHome, data.scoreAway);
}

router.use(requireAuth);

// GET /api/teams/:teamId/fixtures — get all fixture entries + image
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthRequest;
    const teamId = req.params.teamId as string;

    const team = await prisma.team.findFirst({
      where: { id: teamId, userId: authReq.teamOwnerId ?? authReq.user!.userId },
      select: { fixtureImage: true },
    });
    if (!team) {
      res.status(404).json({ error: 'Equipo no encontrado' });
      return;
    }

    const entries = await prisma.fixtureEntry.findMany({
      where: { teamId },
      orderBy: [{ matchDay: { sort: 'asc', nulls: 'last' } }, { date: 'asc' }],
    });

    res.json({ entries, fixtureImage: team.fixtureImage });
  } catch (error) {
    next(error);
  }
});

// POST /api/teams/:teamId/fixtures — create fixture entry
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthRequest;
    const teamId = req.params.teamId as string;
    const { matchDay, date, opponent, location, scoreHome, scoreAway } = req.body;
    validateFixture(req.body);

    if (!opponent || typeof opponent !== 'string') {
      res.status(400).json({ error: 'El rival es requerido' });
      return;
    }

    const team = await prisma.team.findFirst({
      where: { id: teamId, userId: authReq.teamOwnerId ?? authReq.user!.userId },
    });
    if (!team) {
      res.status(404).json({ error: 'Equipo no encontrado' });
      return;
    }

    const entry = await prisma.fixtureEntry.create({
      data: {
        teamId,
        matchDay: matchDay ?? null,
        date: date || null,
        opponent,
        location: location || null,
        scoreHome: scoreHome ?? null,
        scoreAway: scoreAway ?? null,
      },
    });

    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
});

// PUT /api/teams/:teamId/fixtures/:id — update fixture entry
router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthRequest;
    const teamId = req.params.teamId as string;
    const entryId = req.params.id as string;
    const { matchDay, date, opponent, location, scoreHome, scoreAway } = req.body;
    validateFixture(req.body);

    const team = await prisma.team.findFirst({
      where: { id: teamId, userId: authReq.teamOwnerId ?? authReq.user!.userId },
    });
    if (!team) {
      res.status(404).json({ error: 'Equipo no encontrado' });
      return;
    }

    const entry = await prisma.fixtureEntry.findFirst({ where: { id: entryId, teamId } });
    if (!entry) {
      res.status(404).json({ error: 'Partido no encontrado' });
      return;
    }

    const updated = await prisma.fixtureEntry.update({
      where: { id: entryId },
      data: {
        matchDay: matchDay ?? null,
        date: date ?? null,
        opponent: opponent ?? entry.opponent,
        location: location ?? null,
        scoreHome: scoreHome ?? null,
        scoreAway: scoreAway ?? null,
      },
    });

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/teams/:teamId/fixtures/:id — delete fixture entry
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthRequest;
    const teamId = req.params.teamId as string;
    const entryId = req.params.id as string;

    const team = await prisma.team.findFirst({
      where: { id: teamId, userId: authReq.teamOwnerId ?? authReq.user!.userId },
    });
    if (!team) {
      res.status(404).json({ error: 'Equipo no encontrado' });
      return;
    }

    const entry = await prisma.fixtureEntry.findFirst({ where: { id: entryId, teamId } });
    if (!entry) {
      res.status(404).json({ error: 'Partido no encontrado' });
      return;
    }

    await prisma.fixtureEntry.delete({ where: { id: entryId } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// PATCH /api/teams/:teamId/fixtures/image — update fixture image (base64)
router.patch('/image', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthRequest;
    const teamId = req.params.teamId as string;
    const { fixtureImage } = req.body;
    if (
      fixtureImage &&
      (typeof fixtureImage !== 'string' ||
        fixtureImage.length > 1400000 ||
        !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(fixtureImage))
    )
      badRequest('Usá una imagen PNG, JPG o WebP de hasta 1 MB');

    if (typeof fixtureImage !== 'string' && fixtureImage !== null) {
      res.status(400).json({ error: 'La imagen debe ser texto base64 o null' });
      return;
    }

    const team = await prisma.team.findFirst({
      where: { id: teamId, userId: authReq.teamOwnerId ?? authReq.user!.userId },
    });
    if (!team) {
      res.status(404).json({ error: 'Equipo no encontrado' });
      return;
    }

    const updated = await prisma.team.update({
      where: { id: teamId },
      data: { fixtureImage },
      select: { fixtureImage: true },
    });

    res.json({ fixtureImage: updated.fixtureImage });
  } catch (error) {
    next(error);
  }
});

router.post('/mirror', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthRequest;
    const teamId = req.params.teamId as string;
    const result = await prisma.$transaction(
      async (tx) => {
        if (
          !(await tx.team.findFirst({
            where: { id: teamId, userId: authReq.teamOwnerId ?? authReq.user!.userId },
          }))
        )
          return null;
        const entries = await tx.fixtureEntry.findMany({
          where: { teamId },
          orderBy: { matchDay: 'asc' },
        });
        const firstLeg = entries.filter((e) => e.matchDay != null);
        if (!firstLeg.length) badRequest('Cargá al menos una fecha antes de generar la vuelta');
        // Request includes the original last round: retries never mirror the newly created leg.
        const lastRound = integer(req.body.lastRound, 'Última fecha de ida', 1, 250);
        const source = firstLeg.filter((e) => e.matchDay! <= lastRound);
        const target = source.map((e) => ({
          teamId,
          matchDay: e.matchDay! + lastRound,
          opponent: e.opponent,
          location:
            e.location === 'LOCAL'
              ? 'VISITANTE'
              : e.location === 'VISITANTE'
                ? 'LOCAL'
                : e.location,
        }));
        for (const entry of target) {
          const existing = entries.find((e) => e.matchDay === entry.matchDay);
          if (
            existing &&
            (existing.opponent !== entry.opponent || existing.location !== entry.location)
          )
            badRequest('Ya hay partidos diferentes en las fechas de vuelta');
          if (!existing) await tx.fixtureEntry.create({ data: entry });
        }
        return tx.fixtureEntry.findMany({ where: { teamId }, orderBy: { matchDay: 'asc' } });
      },
      { isolationLevel: 'Serializable' },
    );
    if (!result) {
      res.status(404).json({ error: 'Equipo no encontrado' });
      return;
    }
    res.json(result);
  } catch (error) {
    next(error);
  }
});
export default router;
