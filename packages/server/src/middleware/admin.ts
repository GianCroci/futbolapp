import { NextFunction, Request, Response } from 'express';
import type { AuthRequest } from './auth';

export function isAdminUser(userId: string): boolean {
  return (
    !!userId && (process.env.ADMIN_USER_IDS ?? '').split(',').some((id) => id.trim() === userId)
  );
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store');
  const identity = (req as AuthRequest).user;
  if (!identity) {
    res.status(401).json({ error: 'Iniciá sesión para continuar' });
    return;
  }
  if (!isAdminUser(identity.userId)) {
    res.status(403).json({ error: 'No tenés acceso a Administración' });
    return;
  }
  next();
}
