import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: { id: 'user-1', name: 'Martín Castro', email: 'dt@example.test', picture: null },
    }),
  );
  await page.route('**/api/auth/plan', (route) =>
    route.fulfill({ json: { plan: 'FREE', teamsUsed: 1, teamLimit: 1 } }),
  );
});

test('el perfil muestra la cuenta y solicita el enlace sin enviar correo ni contraseña desde la UI', async ({
  page,
}) => {
  await page.route('**/api/auth/password-reset', (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postData()).toBeNull();
    return route.fulfill({ status: 204 });
  });
  await page.goto('/tests/workspace-harness.html?screen=/perfil');
  await expect(page.getByRole('heading', { name: 'Mi perfil' })).toBeVisible();
  await expect(page.getByText('dt@example.test', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Plan Gratis' })).toBeVisible();
  await page.getByRole('button', { name: 'Solicitar enlace de cambio' }).click();
  await expect(page.getByText(/Solicitud recibida/)).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
  ).toBeTruthy();
});

test('las cuentas de Google gestionan su contraseña fuera de FutbolApp', async ({ page }) => {
  await page.goto('/tests/workspace-harness.html?screen=/perfil&provider=google');
  await expect(page.getByText(/Ingresás con Google/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Solicitar enlace de cambio' })).toHaveCount(0);
});
