import 'dotenv/config';
import { ACCOUNT_PLANS, type AccountPlan } from '@futbolapp/contracts';
import { prisma } from '../src/config/prisma';

async function main() {
  const [email, rawPlan, ...extra] = process.argv.slice(2);
  const plan = rawPlan?.toUpperCase();
  if (!email || !plan || !Object.hasOwn(ACCOUNT_PLANS, plan) || extra.length) {
    console.error('Uso: npm run plan:set -w packages/server -- correo FREE|SILVER|GOLD');
    process.exitCode = 1;
    return;
  }
  const account = await prisma.user.update({
    where: { email: email.trim() },
    data: { plan: plan as AccountPlan },
    select: { plan: true, _count: { select: { teams: true } } },
  });
  const { name, teamLimit } = ACCOUNT_PLANS[account.plan];
  console.log(
    `Plan ${name} asignado. Planteles existentes: ${account._count.teams}. Cupo: ${teamLimit}.`,
  );
}

void main()
  .catch((error: { code?: string }) => {
    console.error(
      error.code === 'P2025'
        ? 'No hay una cuenta con ese correo exacto.'
        : 'No se pudo asignar el plan. Revisá la conexión y las migraciones.',
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
