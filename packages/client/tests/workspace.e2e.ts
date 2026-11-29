import { test, expect, Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
const artifact = (name: string) =>
  fileURLToPath(new URL(`../../../artifacts/${name}`, import.meta.url));
const team = {
  id: 'team-1',
  userId: 'user-1',
  name: 'Club del Barrio',
  season: '2026',
  competition: 'Liga del Sur',
  starters: 11,
  maxSubs: 12,
  matchDuration: 90,
  _count: { players: 20, formations: 4 },
};
const players = Array.from({ length: 20 }, (_, i) => ({
  id: `player-${i}`,
  teamId: team.id,
  name: [
    'Lucas Díaz',
    'Tomás Vera',
    'Nicolás Paz',
    'Juan Romero',
    'Matías Silva',
    'Bruno Acosta',
    'Santiago Luna',
    'Franco Ríos',
    'Lautaro Pérez',
    'Agustín Costa',
    'Joaquín Medina',
    'Pedro Flores',
    'Facundo Ruiz',
    'Martín Suárez',
    'Diego Soto',
    'Alan Torres',
    'Manuel López',
    'Ramiro Vega',
    'Enzo Gil',
    'Iván Benítez',
  ][i],
  dorsal: i + 1,
  position: i === 0 ? 'ARQUERO' : 'DEFENSOR_CENTRAL',
  availability: i === 3 ? 'DOUBTFUL' : 'AVAILABLE',
}));
const fixture = {
  id: 'fixture-1',
  teamId: team.id,
  opponent: 'Unión del Parque',
  date: '2026-10-25',
  location: 'VISITANTE',
  matchDay: 8,
  scoreHome: null,
  scoreAway: null,
  team: { name: team.name },
};
const stages = [
  {
    id: 'stage-1',
    name: 'Activación y movilidad',
    order: 0,
    duration: 15,
    notes: 'Movilidad con pelota',
    objective: 'Preparar al equipo',
  },
  {
    id: 'stage-2',
    name: 'Rondo y presión',
    order: 1,
    duration: 25,
    notes: '',
    objective: 'Recuperar tras pérdida',
  },
  {
    id: 'stage-3',
    name: 'Juego condicionado',
    order: 2,
    duration: 30,
    notes: '',
    objective: 'Progresar por dentro',
  },
];
const session = {
  id: 'session-1',
  userId: 'user-1',
  teamId: team.id,
  name: 'Presión tras pérdida',
  date: '2026-10-22T00:00:00.000Z',
  objective: 'Recuperar en cinco segundos y volver a atacar.',
  location: 'Cancha auxiliar',
  generalNotes: 'Dos bloques de trabajo. Llevar pecheras.',
  stages,
  attendance: [],
  diagram: {
    diagrams: [
      {
        id: 'diagram-1',
        name: 'Rondo 4 contra 2',
        items: [
          { id: 'a', type: 'player', x: 25, y: 25, rotation: 0, label: '1' },
          { id: 'b', type: 'player', x: 75, y: 25, rotation: 0, label: '2' },
          { id: 'c', type: 'cone', x: 50, y: 65, rotation: 0 },
        ],
      },
    ],
  },
};
async function mockApi(page: Page) {
  let training = structuredClone(session);
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();
    const body = method === 'GET' ? {} : route.request().postDataJSON() || {};
    let data: unknown = [];
    if (path === '/api/auth/me')
      data = { id: 'user-1', name: 'Martín Castro', email: 'dt@example.test' };
    else if (path === '/api/auth/plan') data = { plan: 'FREE', teamsUsed: 1, teamLimit: 1 };
    else if (path === '/api/workspace/overview')
      data = {
        teams: [team],
        fixtures: [fixture],
        sessions: [{ ...training, team: { name: team.name } }],
        drafts: [
          {
            id: 'draft-1',
            teamId: team.id,
            name: 'Plan B · presión alta',
            team: { name: team.name },
          },
        ],
      };
    else if (path === '/api/teams') data = [team];
    else if (path === '/api/teams/team-1') data = team;
    else if (path.endsWith('/players')) data = players;
    else if (path.endsWith('/fixtures')) data = { entries: [fixture], fixtureImage: null };
    else if (path === '/api/training-sessions') data = [training];
    else if (path === '/api/training-sessions/session-1') {
      if (method === 'PUT') training = { ...training, ...body };
      data = training;
    } else if (path.startsWith('/api/training-stages/stage-') && url.searchParams.get('sessionId') === 'session-1') {
      const id = path.split('/').pop();
      training.stages = training.stages.map((s) => (s.id === id ? { ...s, ...body } : s));
      data = training.stages.find((s) => s.id === id);
    } else if (path === '/api/exercise-templates')
      data = [
        {
          id: 'template-1',
          name: 'Rondo con apoyos',
          objective: 'Encontrar al tercer hombre',
          duration: 15,
          playerCount: 8,
          tags: ['posesión'],
          materials: 'Conos y pelotas',
          diagram: training.diagram.diagrams[0],
        },
      ];
    else if (path.endsWith('/formations') && method === 'POST')
      data = { id: 'new-formation', ...body };
    else if (path === '/api/formations/new-formation' && url.searchParams.get('teamId') === team.id)
      data = {
        id: 'new-formation',
        name: 'Mi borrador',
        teamId: team.id,
        status: 'DRAFT',
        players: [],
        formationType: 'F_4_4_2',
      };
    await route.fulfill({ json: data });
  });
}
async function open(page: Page, screen: string) {
  await page.goto(`/tests/workspace-harness.html?screen=${encodeURIComponent(screen)}`);
}
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-19T15:00:00Z'));
  await mockApi(page);
});
test('dashboard y navegación sin desbordes', async ({ page }, info) => {
  await open(page, '/dashboard');
  await expect(page.getByRole('heading', { name: 'Tu mesa de trabajo.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Plan Gratis' })).toBeVisible();
  await expect(page.getByText('1 de 1 planteles propios')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Crear equipo' })).toBeDisabled();
  await expect(
    page.getByRole('heading', { name: 'Club del Barrio vs. Unión del Parque' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /Club del Barrio/ }).first()).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
  ).toBeTruthy();
  await page.screenshot({ path: artifact(`dashboard-${info.project.name}.png`), fullPage: true });
});
test('el fixture se elige y se puede desvincular; un borrador incompleto se guarda', async ({
  page,
}) => {
  await open(page, '/teams/team-1/formations/new');
  await expect(page.getByRole('heading', { name: 'El partido empieza acá.' })).toBeVisible();
  await page.getByLabel('Partido del fixture (opcional)').selectOption('fixture-1');
  await page.getByText('Fecha, rival y resultado', { exact: true }).click();
  await expect(page.getByLabel('Rival', { exact: true })).toHaveValue('Unión del Parque');
  await expect(page.getByLabel('Localía del equipo')).toHaveValue('VISITANTE');
  await page.getByLabel('Partido del fixture (opcional)').selectOption('');
  await page.getByLabel('Nombre de la formación').fill('Mi borrador');
  const request = page.waitForRequest(
    (r) => r.url().endsWith('/formations') && r.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Guardar borrador', exact: true }).first().click();
  const body = (await request).postDataJSON();
  expect(body.fixtureEntryId).toBeNull();
  expect(body.players).toHaveLength(0);
  expect(body.status).toBe('DRAFT');
});
test('pizarra asigna jugadores y se adapta al teléfono', async ({ page }, info) => {
  await open(page, '/teams/team-1/formations/new?fixture=fixture-1');
  await expect(page.getByLabel('Nombre de la formación')).toHaveValue('vs. Unión del Parque');
  const handle = page.getByRole('button', { name: 'Arrastrar a Lucas Díaz' });
  await expect(handle).toHaveCSS('cursor', 'grab');
  if (info.project.name === 'desktop') {
    const goalkeeper = page.getByRole('button', { name: 'GK: posición vacía' });
    await goalkeeper.scrollIntoViewIfNeeded();
    const from = (await handle.boundingBox())!;
    const to = (await goalkeeper.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x - 12, from.y + from.height / 2, { steps: 3 });
    await expect(handle).toHaveCSS('cursor', 'grabbing');
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    await page.mouse.up();
  } else {
    await page.locator('.roster-player').first().click();
  }
  await expect(page.getByRole('button', { name: 'GK: Lucas Díaz', exact: true })).toBeVisible();
  await expect(handle).toHaveCount(0);
  const lines = page.getByRole('button', { name: 'GK: Lucas Díaz', exact: true }).locator('.pitch-player-name > span');
  await expect(lines).toHaveText(['Lucas', 'Díaz']);
  for (let i = 1; i < 11; i++) await page.locator('.roster-player').first().click();
  await page.getByLabel('Esquema táctico').selectOption('F_4_3_3');
  await expect(page.locator('.roster-row')).toHaveCount(9);
  await expect(page.getByRole('heading', { name: 'Banco de suplentes' })).toBeVisible();
  await page.getByRole('button', { name: /Pedro Flores/ }).filter({ has: page.locator('strong') }).click();
  await expect(page.locator('.roster-row')).toHaveCount(8);
  await page.getByRole('button', { name: 'Quitar suplente: Pedro Flores' }).click();
  await expect(page.locator('.roster-row')).toHaveCount(9);
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
  ).toBeTruthy();
  await page.screenshot({ path: artifact(`formaciones-${info.project.name}.png`), fullPage: true });
  if (info.project.name === 'mobile') {
    const portrait = (await page.locator('.tactics-pitch').boundingBox())!;
    await page.setViewportSize({ width: 844, height: 390 });
    const landscape = (await page.locator('.tactics-pitch').boundingBox())!;
    expect(landscape.width).toBeLessThan(portrait.width);
    expect(landscape.height).toBeLessThan(390 * 0.74);
    expect(landscape.width / landscape.height).toBeCloseTo(4 / 5, 2);
    await expect(page.locator('.roster-row')).toHaveCount(9);
    await page.screenshot({ path: artifact('formaciones-landscape.png'), fullPage: true });
  }
});
test('planificación conserva el editor al guardar y muestra la duración', async ({
  page,
}, info) => {
  await open(page, '/entrenamientos/session-1');
  await expect(page.getByRole('heading', { name: '70 minutos de trabajo' })).toBeVisible();
  const svg = page.locator('svg[aria-label^="Pizarra de ejercicios"]');
  await expect(svg).toBeVisible();
  const before = await svg.elementHandle();
  await page.getByText('Datos y contexto de la sesión', { exact: false }).click();
  await page.getByLabel('Lugar', { exact: true }).fill('Cancha principal');
  await page.getByLabel('Objetivo de la sesión').click();
  await expect(page.getByText('Guardando cambios…')).toHaveCount(0);
  expect(await before?.evaluate((el) => el.isConnected)).toBeTruthy();
  await page.getByText('Datos y contexto de la sesión', { exact: false }).click();
  await page.getByRole('button', { name: 'Cono', exact: true }).click();
  const bounds = await svg.boundingBox();
  const point = { x: bounds!.width * 0.18, y: Math.min(bounds!.height * 0.6, 250) };
  if (info.project.name === 'mobile') await svg.tap({ position: point });
  else await svg.click({ position: point });
  await expect(page.getByText('4 elementos', { exact: true })).toBeVisible();
  const diagramRequest = page.waitForRequest(
    (r) =>
      r.method() === 'PUT' &&
      r.url().endsWith('/training-sessions/session-1') &&
      !!r.postDataJSON().diagram,
  );
  await page.getByRole('button', { name: 'Guardar diagrama', exact: true }).click();
  expect((await diagramRequest).postDataJSON().diagram.diagrams[0].items).toHaveLength(4);
  await expect(
    page.getByRole('heading', { name: 'Presión tras pérdida', exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
  ).toBeTruthy();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: artifact(`entrenamiento-${info.project.name}.png`),
    fullPage: true,
  });
});
test('pizarra horizontal permite editar grupos, deshacer, acercar y ampliar', async ({
  page,
}, info) => {
  await open(page, '/entrenamientos/session-1');
  const editor = page.locator('.tactical-editor'),
    svg = page.locator('.tactical-pitch');
  await expect(svg).toBeVisible();
  const bounds = await svg.boundingBox();
  expect(bounds!.width / bounds!.height).toBeCloseTo(113 / 76, 1);
  await page.getByRole('button', { name: 'Jugador 1 en cancha', exact: true }).click();
  const circle = svg.locator('g[data-item-id="a"] > g circle').first();
  const marker = await circle.boundingBox();
  expect(marker!.width / marker!.height).toBeCloseTo(1, 2);
  if (info.project.name === 'desktop') {
    const player = svg.locator('g[data-item-id="a"]').first();
    const before = await player.getAttribute('transform');
    await page.mouse.move(marker!.x + marker!.width / 2, marker!.y + marker!.height / 2);
    await page.mouse.down();
    await page.mouse.move(marker!.x + marker!.width / 2 + 55, marker!.y + marker!.height / 2 + 20, {
      steps: 12,
    });
    await page.mouse.up();
    expect(await player.getAttribute('transform')).not.toBe(before);
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    await expect(player).toHaveAttribute('transform', before!);
    await page.getByRole('button', { name: 'Jugador 1 en cancha', exact: true }).click();
  } else {
    const player = svg.locator('g[data-item-id="a"]').first();
    const before = await player.getAttribute('transform');
    const touch = await page.context().newCDPSession(page);
    const x = marker!.x + marker!.width / 2,
      y = marker!.y + marker!.height / 2;
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 6; step++)
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + step * 5, y: y + step * 2 }],
      });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    expect(await player.getAttribute('transform')).not.toBe(before);
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    await expect(player).toHaveAttribute('transform', before!);
    await page.getByRole('button', { name: 'Jugador 1 en cancha', exact: true }).click();
    await touch.detach();
  }
  await page.getByRole('button', { name: 'Duplicar selección', exact: true }).click();
  await expect(page.getByText('4 elementos', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
  await expect(page.getByText('3 elementos', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Rehacer', exact: true }).click();
  await expect(page.getByText('4 elementos', { exact: true })).toBeVisible();
  await editor.press('Control+a');
  await expect(page.getByText('4 elementos seleccionados', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Duplicar selección', exact: true }).click();
  await expect(page.getByText('8 elementos', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Acercar', exact: true }).click();
  await expect(page.getByLabel('Nivel de zoom')).toHaveText('120%');
  if (info.project.name === 'desktop') {
    await page.getByRole('button', { name: 'Mover vista', exact: true }).click();
    const before = await svg.getAttribute('viewBox'),
      box = await svg.boundingBox();
    await page.mouse.move(box!.x + box!.width * 0.5, box!.y + box!.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width * 0.6, box!.y + box!.height * 0.5, { steps: 8 });
    await page.mouse.up();
    expect(await svg.getAttribute('viewBox')).not.toBe(before);
  }
  await page.getByRole('button', { name: 'Ajustar cancha a la pantalla', exact: true }).click();
  await expect(page.getByLabel('Nivel de zoom')).toHaveText('100%');
  await page.getByRole('button', { name: 'Ampliar pizarra', exact: true }).click();
  await expect(editor).toHaveClass(/is-expanded/);
  await editor.press('Escape');
  await expect(editor).not.toHaveClass(/is-expanded/);
  const request = page.waitForRequest(
    (r) =>
      r.method() === 'PUT' &&
      r.url().endsWith('/training-sessions/session-1') &&
      !!r.postDataJSON().diagram,
  );
  await page.getByRole('button', { name: 'Guardar diagrama', exact: true }).click();
  const items = (await request).postDataJSON().diagram.diagrams[0].items;
  expect(items).toHaveLength(8);
  expect(new Set(items.map((item: { id: string }) => item.id)).size).toBe(8);
  expect(
    items.every(
      (item: { x: number; y: number }) =>
        item.x >= 0 && item.x <= 100 && item.y >= 0 && item.y <= 100,
    ),
  ).toBeTruthy();
  await editor.screenshot({ path: artifact('pizarra-nueva-' + info.project.name + '.png') });
});

test('pizarra coloca varios conos con la misma herramienta y dibuja flechas desde la cola', async ({
  page,
}, info) => {
  await open(page, '/entrenamientos/session-1');
  const svg = page.locator('.tactical-pitch');
  await expect(svg).toBeVisible();
  await page.getByRole('button', { name: 'Cono', exact: true }).click();
  const box = await svg.boundingBox();
  for (const x of [0.2, 0.35]) {
    const position = { x: box!.width * x, y: box!.height * 0.25 };
    if (info.project.name === 'mobile') await svg.tap({ position });
    else await svg.click({ position });
  }
  await expect(page.getByText('5 elementos', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cono', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  if (info.project.name === 'desktop') {
    await page.getByRole('button', { name: 'Flecha', exact: true }).click();
    await svg.scrollIntoViewIfNeeded();
    const field = await svg.boundingBox();
    await page.mouse.move(field!.x + field!.width * 0.5, field!.y + field!.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(field!.x + field!.width * 0.7, field!.y + field!.height * 0.2, {
      steps: 10,
    });
    await page.mouse.up();
    await expect(page.getByText('6 elementos', { exact: true })).toBeVisible();
    const request = page.waitForRequest(
      (r) =>
        r.method() === 'PUT' &&
        r.url().endsWith('/training-sessions/session-1') &&
        !!r.postDataJSON().diagram,
    );
    await page.getByRole('button', { name: 'Guardar diagrama', exact: true }).click();
    const arrow = (await request)
      .postDataJSON()
      .diagram.diagrams[0].items.find((i: { type: string }) => i.type === 'arrow');
    expect(arrow.rotation).toBeCloseTo(90, 0);
    expect(arrow.x).toBeGreaterThan(55);
    expect(arrow.x).toBeLessThan(65);
  }
});

test('edición de equipo e importación muestran valores y vista previa correctos', async ({
  page,
}) => {
  await open(page, '/teams/team-1');
  await page.getByRole('button', { name: 'Editar', exact: true }).first().click();
  await expect(page.getByLabel('Nombre del equipo')).toHaveValue('Club del Barrio');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByLabel('Archivo CSV del plantel').setInputFiles({
    name: 'plantel.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('name,position,dorsal\nJugador nuevo,ARQUERO,24'),
  });
  await expect(page.getByRole('dialog', { name: 'Importar 1 jugadores' })).toBeVisible();
  await expect(page.getByText('Jugador nuevo', { exact: true })).toBeVisible();
  const request = page.waitForRequest((r) => r.url().endsWith('/import-players'));
  await page.getByRole('button', { name: 'Confirmar importación' }).click();
  expect((await request).postDataJSON().players).toEqual([
    { name: 'Jugador nuevo', position: 'ARQUERO', dorsal: 24 },
  ]);
});
test('biblioteca y agenda muestran datos sin duplicar partidos', async ({ page }) => {
  await open(page, '/ejercicios');
  await expect(page.getByRole('heading', { name: 'Rondo con apoyos' })).toBeVisible();
  await page.getByRole('button', { name: 'Crear ejercicio' }).click();
  await expect(page.getByLabel('Objetivo', { exact: true })).toBeVisible();
  await open(page, '/calendario');
  await page.getByLabel('Mes', { exact: true }).fill('2026-10');
  await expect(
    page.getByRole('heading', { name: 'Club del Barrio vs. Unión del Parque' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Presión tras pérdida' })).toBeVisible();
});
