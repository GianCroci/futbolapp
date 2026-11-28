import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { getTeamStats } from '../services/stats.service';

import { prisma } from '../config/prisma';
import { FormationType } from '@prisma/client';
import { badRequest } from '../utils/validation';
import { summarizeResults } from '../utils/results';
const router = Router({ mergeParams: true });

router.use(requireAuth);

// GET /api/teams/:teamId/stats?from=&to= — get team stats
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthRequest;
    const teamId = req.params.teamId as string;
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;

    // Verify team belongs to user
    const team = await prisma.team.findFirst({
      where: { id: teamId, userId: authReq.teamOwnerId ?? authReq.user!.userId },
    });
    if (!team) {
      res.status(404).json({ error: 'Equipo no encontrado' });
      return;
    }

    const { season, opponent, formationType, participation } = req.query as Record<
      string,
      string | undefined
    >;
    if (participation && !['STARTER', 'SUBSTITUTE'].includes(participation))
      badRequest('Participación inválida');
    if (formationType && !Object.values(FormationType).includes(formationType as FormationType))
      badRequest('Esquema inválido');
    const stats = await getTeamStats(teamId, from ?? null, to ?? null, {
      season,
      opponent,
      formationType,
      participation,
    });
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

router.get('/summary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authReq = req as AuthRequest;
    const teamId = req.params.teamId as string;
    if (
      !(await prisma.team.findFirst({
        where: { id: teamId, userId: authReq.teamOwnerId ?? authReq.user!.userId },
      }))
    ) {
      res.status(404).json({ error: 'Equipo no encontrado' });
      return;
    }
    const matches = await prisma.formation.findMany({
      where: {
        teamId,
        status: 'PLAYED',
        ...(typeof req.query.season === 'string' && { season: req.query.season }),
      },
    });
    res.json({
      played: matches.length,
      results: summarizeResults(matches),
      seasons: [
        ...new Set(
          (
            await prisma.formation.findMany({
              where: { teamId },
              select: { season: true },
              distinct: ['season'],
            })
          ).map((f) => f.season),
        ),
      ],
    });
  } catch (error) {
    next(error);
  }
});
export default router;
