import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const client = new URL('../packages/client/dist/', import.meta.url);
const output = new URL('../.vercel/output/', import.meta.url);
const staticFiles = new URL('static/', output);
const { routes } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));

if (!existsSync(new URL('index.html', client))) {
  throw new Error('Falta compilar el frontend');
}
if (existsSync(output)) {
  throw new Error('El artefacto de Vercel debe prepararse en una carpeta de salida vacía');
}

mkdirSync(output, { recursive: true });
cpSync(client, staticFiles, { recursive: true });
writeFileSync(new URL('config.json', output), JSON.stringify({ version: 3, routes }));
