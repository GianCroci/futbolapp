import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { id: 'user-1', name: 'DT de prueba', email: 'dt@example.test', picture: null } }));
});

test('una cuenta común no puede ver usuarios al abrir administración por URL', async ({ page }) => {
  await page.route('**/api/admin/users?*', (route) =>
    route.fulfill({ status: 403, json: { error: 'No tenés acceso a Administración' } }),
  );
  await page.goto('/tests/workspace-harness.html?screen=/admin');
  await expect(page.getByRole('heading', { name: 'Acceso restringido' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Usuarios' })).toHaveCount(0);
});

test('administración muestra actividad y guarda un cambio de plan', async ({ page }, info) => {
  const account = {
    id: 'u1',
    name: 'DT de prueba',
    email: 'dt@example.test',
    plan: 'FREE',
    lastSeenAt: '2026-11-11T15:00:00Z',
    _count: { teams: 1 },
  };
  await page.route('**/api/admin/users?*', (route) =>
    route.fulfill({ json: { users: [account], total: 1, active: 1, hasNext: false } }),
  );
  await page.route('**/api/admin/users/u1/plan', (route) => {
    expect(route.request().method()).toBe('PUT');
    expect(route.request().postDataJSON()).toEqual({ plan: 'GOLD', expectedPlan: 'FREE' });
    account.plan = 'GOLD';
    return route.fulfill({ json: { plan: 'GOLD' } });
  });
  await page.goto('/tests/workspace-harness.html?screen=/admin');
  await expect(page.getByText('ACTIVAS EN 30 DÍAS', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cambiar plan de dt@example.test' }).click();
  await page.getByRole('combobox', { name: 'Nuevo plan' }).selectOption('GOLD');
  await page.getByRole('button', { name: 'Guardar plan' }).click();
  await expect(page.getByText('Gold · 1 de 5 planteles')).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
  ).toBeTruthy();
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: fileURLToPath(new URL(`../../../artifacts/admin-${info.project.name}.png`, import.meta.url)), fullPage: true });
});
