import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { prisma } from './config/prisma';

const PORT = process.env.PORT || 3001;

for (const name of ['DATABASE_URL', 'AUTH0_DOMAIN', 'AUTH0_AUDIENCE'])
  if (!process.env[name]) throw new Error(`Falta ${name}. Revisá packages/server/.env.example`);
const server = app.listen(PORT, () => {
  console.log(`⚽ FutbolApp API running on http://localhost:${PORT}`);
});
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, () => {
    server.close(() => {
      void prisma.$disconnect().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10000).unref();
  });
