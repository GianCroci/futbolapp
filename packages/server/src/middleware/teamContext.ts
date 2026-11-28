import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { prisma } from '../config/prisma';

/** Resolve team scope once. The actor identity remains unchanged for global resources. */
export async function teamContext(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const team = await prisma.team.findUnique({
      where: { id: req.params.teamId as string },
      include: { members: { where: { userId: req.user!.userId } } },
    });
    const role = team?.userId === req.user!.userId ? 'OWNER' : team?.members[0]?.role;
    if (!team || !role) {
      res.status(404).json({ error: 'Equipo no encontrado' });
      return;
    }
    if (role === 'VIEWER' && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      res.status(403).json({ error: 'Tu acceso a este equipo es de solo lectura' });
      return;
    }
    if (role !== 'OWNER' && req.method === 'DELETE' && (req.path === '/' || req.path === '')) {
      res.status(403).json({ error: 'Solo el propietario puede eliminar el equipo' });
      return;
    }
    req.teamOwnerId = team.userId;
    req.teamRole = role;
    next();
  } catch (error) {
    next(error);
  }
}
