import { Router } from 'express';
import { ACCOUNT_PLANS, type AccountPlan } from '@futbolapp/contracts';
import { requireAuth, type AuthRequest } from '../middleware/auth';
import { requireAdmin } from '../middleware/admin';
import { listAccounts, changeAccountPlan } from '../services/admin.service';
import { badRequest, integer } from '../utils/validation';

const router = Router();
router.use(requireAuth, requireAdmin);

router.get('/users', async (req, res, next) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (query.length > 200) badRequest('La búsqueda admite hasta 200 caracteres');
    const page =
      req.query.page === undefined ? 1 : integer(Number(req.query.page), 'Página', 1, 10000);
    res.json(await listAccounts(query, req.query.active === 'true', page));
  } catch (error) {
    next(error);
  }
});

function validPlan(value: unknown): value is AccountPlan {
  return typeof value === 'string' && Object.hasOwn(ACCOUNT_PLANS, value);
}

router.put('/users/:id/plan', async (req, res, next) => {
  try {
    const { plan, expectedPlan } = req.body ?? {};
    if (!validPlan(plan) || !validPlan(expectedPlan)) badRequest('Plan inválido');
    res.json(
      await changeAccountPlan(
        (req as AuthRequest).user!.userId,
        req.params.id as string,
        plan,
        expectedPlan,
      ),
    );
  } catch (error) {
    next(error);
  }
});

export default router;
