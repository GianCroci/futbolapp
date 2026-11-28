import { expect, test } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: { id: 'responsive-user', name: 'Cuenta de prueba', email: 'coach@example.test' },
    }),
  );
  await page.route('https://auth-session.test/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Salida confirmada</h1>' }),
  );
});
test('la sesión del SDK real sobrevive a cambios de viewport y recarga sin perder el borrador', async ({
  page,
}) => {
  await page.goto('/tests/auth-session-harness.html?seed=1');
  await expect(page.getByRole('heading', { name: 'Sesión activa' })).toBeVisible();
  await page.getByLabel('Nota de entrenamiento').fill('Presionar después de perder la pelota');
  for (const viewport of [
    { width: 844, height: 390 },
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(page.getByRole('heading', { name: 'Sesión activa' })).toBeVisible();
    await expect(page.getByLabel('Nota de entrenamiento')).toHaveValue(
      'Presionar después de perder la pelota',
    );
  }
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Sesión activa' })).toBeVisible();
  await page.getByRole('button', { name: 'Recuperar nota', exact: true }).click();
  await expect(page.getByLabel('Nota de entrenamiento')).toHaveValue(
    'Presionar después de perder la pelota',
  );
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).some((key) => key.startsWith('futbolapp:auth0:')),
    ),
  ).toBe(false);
});
test('cerrar sesión borra la caché del SDK y no reaparece al volver a cargar', async ({ page }) => {
  await page.goto('/tests/auth-session-harness.html?seed=1');
  await expect(page.getByRole('heading', { name: 'Sesión activa' })).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Salida confirmada' })).toBeVisible();
  await page.goto('/tests/auth-session-harness.html');
  await expect(page.getByRole('heading', { name: 'Ingreso requerido' })).toBeVisible();
  expect(
    await page.evaluate(() =>
      Object.keys(sessionStorage).filter((key) => key.startsWith('futbolapp:auth0:')),
    ),
  ).toEqual([]);
});
test('una pestaña sin sesión no accede por conservar solamente el perfil del usuario', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'futbolapp-auth',
      JSON.stringify({ state: { user: { id: 'old-user', name: 'Perfil anterior' } }, version: 0 }),
    ),
  );
  await page.goto('/tests/auth-session-harness.html');
  await expect(page.getByRole('heading', { name: 'Ingreso requerido' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sesión activa' })).toHaveCount(0);
});
