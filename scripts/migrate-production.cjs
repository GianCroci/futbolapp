const { readFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const dotenv = require('dotenv');

const settings = dotenv.parse(readFileSync('.vercel/.env.production.local'));
const connection = settings.DATABASE_URL_UNPOOLED ?? settings.POSTGRES_URL_NON_POOLING;
if (!connection) throw new Error('Falta la conexión directa de PostgreSQL de producción');

const result = spawnSync(
  process.execPath,
  [
    'node_modules/prisma/build/index.js',
    'migrate',
    'deploy',
    '--schema',
    'packages/server/prisma/schema.prisma',
  ],
  { stdio: 'inherit', env: { ...process.env, DATABASE_URL: connection } },
);
if (result.error) throw new Error('No se pudo ejecutar Prisma Migrate');
process.exit(result.status ?? 1);
