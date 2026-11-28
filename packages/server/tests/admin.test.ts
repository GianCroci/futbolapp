import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  $transaction: vi.fn(),
  $queryRaw: vi.fn(),
  user: { update: vi.fn() },
  adminPlanChange: { create: vi.fn() },
}));
vi.mock('../src/config/prisma', () => ({ prisma: db }));
import { requireAdmin } from '../src/middleware/admin';
import { changeAccountPlan } from '../src/services/admin.service';

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((run) => run(db));
});
afterEach(() => vi.unstubAllEnvs());

function authorize(user?: Record<string, unknown>) {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn(), setHeader: vi.fn() };
  const next = vi.fn();
  requireAdmin({ user, body: { isAdmin: true } } as never, res as never, next);
  return { res, next };
}

describe('permisos de administración', () => {
  it('rechaza solicitudes sin identidad y cuentas comunes aunque declaren privilegios', () => {
    vi.stubEnv('ADMIN_USER_IDS', 'owner');
    expect(authorize().res.status).toHaveBeenCalledWith(401);
    const attempt = authorize({ userId: 'other', email: 'owner', isAdmin: true, role: 'ADMIN' });
    expect(attempt.res.status).toHaveBeenCalledWith(403);
    expect(attempt.next).not.toHaveBeenCalled();
  });
  it('autoriza solo IDs exactos configurados en el servidor', () => {
    vi.stubEnv('ADMIN_USER_IDS', 'owner, second ');
    expect(authorize({ userId: 'owner' }).next).toHaveBeenCalledOnce();
    expect(authorize({ userId: 'own' }).res.status).toHaveBeenCalledWith(403);
    vi.stubEnv('ADMIN_USER_IDS', '');
    expect(authorize({ userId: 'owner' }).res.status).toHaveBeenCalledWith(403);
  });
});

describe('cambio auditado de plan', () => {
  it('registra el operador y los valores anterior y nuevo', async () => {
    db.$queryRaw.mockResolvedValue([{ plan: 'FREE' }]);
    await expect(changeAccountPlan('owner', 'account', 'GOLD', 'FREE')).resolves.toEqual({
      plan: 'GOLD',
    });
    expect(db.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'account' }, data: { plan: 'GOLD' } }),
    );
    expect(db.adminPlanChange.create).toHaveBeenCalledWith({
      data: { actorId: 'owner', targetId: 'account', previousPlan: 'FREE', nextPlan: 'GOLD' },
    });
  });
  it('no sobrescribe un plan que cambió ni duplica la auditoría de un reintento', async () => {
    db.$queryRaw.mockResolvedValue([{ plan: 'SILVER' }]);
    await expect(changeAccountPlan('owner', 'account', 'GOLD', 'FREE')).rejects.toMatchObject({
      statusCode: 409,
    });
    await expect(changeAccountPlan('owner', 'account', 'SILVER', 'FREE')).resolves.toEqual({
      plan: 'SILVER',
    });
    expect(db.user.update).not.toHaveBeenCalled();
    expect(db.adminPlanChange.create).not.toHaveBeenCalled();
  });
});
