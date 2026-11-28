import { Request, Response, NextFunction } from 'express';
const windows = new Map<string, { count: number; until: number }>();
/** Process-local protection. Configure a shared gateway limit when running multiple replicas. */
export function insightsLimit(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  if (windows.size > 10000)
    for (const [key, window] of windows) if (window.until < now) windows.delete(key);
  const key = (req as Request & { user?: { userId: string } }).user?.userId || req.ip || 'unknown';
  const current = windows.get(key);
  const window = current && current.until > now ? current : { count: 0, until: now + 60000 };
  window.count++;
  windows.set(key, window);
  if (window.count > 10) {
    res.setHeader('Retry-After', Math.ceil((window.until - now) / 1000));
    res
      .status(429)
      .json({ error: 'Alcanzaste las 10 consultas por minuto. Esperá un momento para continuar.' });
    return;
  }
  next();
}
