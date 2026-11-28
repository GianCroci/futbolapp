import { Router, Request, Response, NextFunction } from 'express';
import axios from 'axios';
import { auth0Config } from '../config/auth0';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { prisma } from '../config/prisma';
import { getAccountPlan } from '../services/team.service';
import { isAdminUser } from '../middleware/admin';
import { requestPasswordReset } from '../services/passwordReset.service';

const router = Router();
router.post('/password-reset', requireAuth, async (req, res, next) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    await requestPasswordReset((req as AuthRequest).user!, req.headers.authorization!);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
router.get('/plan', requireAuth, async (req, res, next) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    res.json(await getAccountPlan((req as AuthRequest).user!.userId));
  } catch (error) {
    next(error);
  }
});
// The SPA exchanges its own PKCE code with Auth0. This API only accepts access tokens.
router.get('/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const identity = (req as AuthRequest).user!;
    let user = await prisma.user.findUnique({ where: { id: identity.userId } });
    if (!user) {
      res.status(404).json({ error: 'Usuario no encontrado' });
      return;
    }
    if (user.email.endsWith('@identity.local')) {
      try {
        const { data: profile } = await axios.get(`https://${auth0Config.domain}/userinfo`, {
          headers: { Authorization: req.headers.authorization },
          timeout: 8000,
        });
        if (profile.sub === identity.sub)
          user = await prisma.user.update({
            where: { id: user.id },
            data: {
              ...(profile.email && { email: profile.email }),
              ...(profile.name && { name: profile.name }),
              ...(profile.picture && { picture: profile.picture }),
            },
          });
      } catch {
        /* Optional profile enrichment never changes the verified owner. */
      }
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      picture: user.picture,
      isAdmin: isAdminUser(user.id),
    });
  } catch (error) {
    next(error);
  }
});
export default router;
