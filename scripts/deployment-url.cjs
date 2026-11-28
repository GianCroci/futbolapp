const { readFileSync } = require('node:fs');

const result = JSON.parse(readFileSync('.vercel/deployment.json', 'utf8'));
if (result.status === 'error') throw new Error('Vercel no pudo crear el despliegue');
const value = result.deployment?.url ?? result.url;
if (typeof value !== 'string') throw new Error('Vercel no devolvió la URL del despliegue');
const url = new URL(value.startsWith('https://') ? value : `https://${value}`);
if (url.protocol !== 'https:' || !url.hostname.endsWith('.vercel.app'))
  throw new Error('Vercel devolvió una URL de despliegue inválida');
console.log(`url=${url.origin}`);
