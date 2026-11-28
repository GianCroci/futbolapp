const { readFileSync } = require('node:fs');
const { setTimeout: delay } = require('node:timers/promises');

async function promote() {
  const { VERCEL_TOKEN, VERCEL_PROJECT_ID, VERCEL_ORG_ID, PRODUCTION_URL } = process.env;
  if (!VERCEL_TOKEN || !VERCEL_PROJECT_ID || !VERCEL_ORG_ID || !PRODUCTION_URL)
    throw new Error('Falta la configuración de Vercel para producción');

  const result = JSON.parse(readFileSync('.vercel/deployment.json', 'utf8'));
  const deploymentId = result.deployment?.id ?? result.id;
  if (typeof deploymentId !== 'string' || !/^dpl_[a-zA-Z0-9]+$/.test(deploymentId))
    throw new Error('Falta el identificador del despliegue preparado');

  // Team-scoped tokens can promote projects but cannot query /v2/user,
  // which the CLI's promote command uses to resolve its display context.
  const projectPath = `/projects/${encodeURIComponent(VERCEL_PROJECT_ID)}`;
  const production = new URL(PRODUCTION_URL);
  if (production.protocol !== 'https:') throw new Error('Producción requiere una URL HTTPS');
  async function request(path, options = {}) {
    const url = new URL(path, 'https://api.vercel.com');
    url.searchParams.set('teamId', VERCEL_ORG_ID);
    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${VERCEL_TOKEN}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`La API de Vercel respondió HTTP ${response.status}`);
    return response;
  }

  async function isAssigned() {
    const alias = await (
      await request(`/v4/aliases/${encodeURIComponent(production.hostname)}`)
    ).json();
    return alias.projectId === VERCEL_PROJECT_ID && alias.deploymentId === deploymentId;
  }

  if (await isAssigned()) {
    console.log(`Producción ya apunta al despliegue ${deploymentId}`);
    return;
  }

  await request(`/v10${projectPath}/promote/${deploymentId}`, {
    method: 'POST',
    body: '{}',
  });

  for (let attempt = 0; attempt < 40; attempt++) {
    if (await isAssigned()) {
      console.log(`Producción promovida al despliegue ${deploymentId}`);
      return;
    }
    await delay(3000);
  }
  throw new Error('La promoción de producción no terminó dentro de dos minutos');
}

promote().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
