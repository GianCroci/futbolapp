import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test('crea una semana con cinco sesiones y conserva las sesiones al quitar la agrupación', async ({
  page,
}, info) => {
  const weeks: any[] = [];
  const sessions: any[] = [];
  const version = '2026-10-19T12:00:00Z';
  await page.route('**/api/**', async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    const path = url.pathname,
      method = request.method();
    const body = method === 'GET' ? {} : request.postDataJSON() || {};
    let data: any = [];
    if (path === '/api/training-sessions/weeks') {
      if (method === 'POST') {
        data = { ...body, id: 'week-1', accessRole: 'EDITOR' };
        weeks.push(data);
      } else
        data = weeks.map((w) => ({
          ...w,
          _count: { sessions: sessions.filter((s) => s.weekId === w.id).length },
        }));
    } else if (path === '/api/training-sessions/weeks/week-1') {
      if (method === 'DELETE') {
        weeks.length = 0;
        sessions.forEach((s) => {
          s.weekId = null;
          s.week = null;
        });
      } else {
        Object.assign(weeks[0], body);
        data = weeks[0];
      }
    } else if (path === '/api/training-sessions') {
      if (method === 'POST') {
        data = {
          ...body,
          id: `session-${sessions.length + 1}`,
          userId: 'user-1',
          accessRole: 'EDITOR',
          stages: [],
          diagram: null,
          createdAt: version,
          updatedAt: version,
          week: weeks.find((w) => w.id === body.weekId) || null,
        };
        sessions.push(data);
      } else
        data = sessions.filter(
          (s) =>
            !url.searchParams.get('weekId') ||
            (url.searchParams.get('weekId') === 'none'
              ? !s.weekId
              : s.weekId === url.searchParams.get('weekId')),
        );
    } else if (/\/training-sessions\/session-/.test(path)) {
      data = sessions.find((s) => s.id === path.split('/').pop());
      if (method === 'PUT') Object.assign(data, body);
    }
    await route.fulfill({ json: data });
  });
  await page.goto('/tests/workspace-harness.html?screen=/entrenamientos');
  await page.getByRole('button', { name: 'Crear semana', exact: true }).click();
  await page.getByLabel('Nombre de la semana').fill('Semana 1');
  await page.getByLabel('Inicio de semana').fill('2026-10-19');
  await page.getByLabel('Objetivo semanal (opcional)').fill('Presión tras pérdida');
  await page.getByRole('dialog').getByRole('button', { name: 'Crear semana', exact: true }).click();
  for (let day = 1; day <= 5; day++) {
    await page.getByRole('button', { name: 'Planificar entrenamiento', exact: true }).click();
    await expect(page.getByLabel('Semana de trabajo', { exact: true })).toHaveValue('week-1');
    await expect(page.getByLabel('Fecha', { exact: true })).toHaveValue(`2026-10-${18 + day}`);
    await page.getByLabel('Nombre', { exact: true }).fill(`Sesión ${day}`);
    await page.getByRole('button', { name: 'Crear planificación', exact: true }).click();
    await expect(page.getByRole('heading', { name: `Sesión ${day}`, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Volver a entrenamientos', exact: true }).click();
  }
  await expect(page.getByText('5 sesiones', { exact: true })).toBeVisible();
  await expect(page.locator('.training-card')).toHaveCount(5);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
  ).toBeTruthy();
  await page.screenshot({
    path: fileURLToPath(
      new URL(`../../../artifacts/semanas-${info.project.name}.png`, import.meta.url),
    ),
    fullPage: true,
  });
  await page.getByLabel('Semana de Sesión 1', { exact: true }).selectOption('');
  await expect(page.locator('.training-card')).toHaveCount(4);
  await page.getByRole('button', { name: 'Sin semana', exact: true }).click();
  await expect(page.locator('.training-card')).toHaveCount(1);
  await page.getByLabel('Semana de Sesión 1', { exact: true }).selectOption('week-1');
  await expect(page.locator('.training-card')).toHaveCount(0);
  await page.locator('.work-week-open').click();
  await expect(page.locator('.training-card')).toHaveCount(5);
  await page.getByRole('button', { name: 'Eliminar semana Semana 1', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page.locator('.work-week')).toHaveCount(0);
  await expect(page.locator('.training-card')).toHaveCount(5);
  expect(sessions.every((s) => s.weekId === null)).toBeTruthy();
});
