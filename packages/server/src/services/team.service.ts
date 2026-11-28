import { prisma } from '../config/prisma';
import { text } from '../utils/validation';
import { Prisma } from '@prisma/client';
import { ACCOUNT_PLANS, type AccountPlan, type AccountPlanUsage } from '@futbolapp/contracts';

export async function listTeams(userId: string) {
  const teams = await prisma.team.findMany({
    where: { OR: [{ userId }, { members: { some: { userId } } }] },
    include: {
      members: { where: { userId }, select: { role: true } },
      _count: { select: { players: { where: { archivedAt: null } }, formations: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return teams.map(({ members, ...team }) => ({
    ...team,
    accessRole: team.userId === userId ? 'OWNER' : members[0]?.role || 'VIEWER',
  }));
}

export async function getTeam(teamId: string, userId: string) {
  return prisma.team.findFirst({
    where: { id: teamId, userId },
    include: {
      _count: { select: { players: { where: { archivedAt: null } }, formations: true } },
    },
  });
}

export async function getAccountPlan(userId: string): Promise<AccountPlanUsage> {
  const account = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { plan: true, _count: { select: { teams: true } } },
  });
  return {
    plan: account.plan,
    teamsUsed: account._count.teams,
    teamLimit: ACCOUNT_PLANS[account.plan].teamLimit,
  };
}

export async function createTeam(name: string, userId: string) {
  const teamName = text(name, 'Nombre del equipo');
  return prisma.$transaction(
    async (tx) => {
      // Lock the account before counting. A concurrent create waits, then sees the committed team.
      const [account] = await tx.$queryRaw<{ plan: AccountPlan }[]>`
      SELECT "plan" FROM "User" WHERE "id" = ${userId} FOR UPDATE
    `;
      if (!account) throw Object.assign(new Error('Usuario no encontrado'), { statusCode: 404 });
      const { name: planName, teamLimit } = ACCOUNT_PLANS[account.plan];
      const used = await tx.team.count({ where: { userId } });
      if (used >= teamLimit) {
        const unit = teamLimit === 1 ? 'plantel' : 'planteles';
        throw Object.assign(
          new Error(
            `El plan ${planName} admite hasta ${teamLimit} ${unit}. Alcanzaste el límite de tu plan.`,
          ),
          { statusCode: 409 },
        );
      }
      return tx.team.create({
        data: { name: teamName, userId, season: String(new Date().getFullYear()) },
        include: {
          _count: { select: { players: { where: { archivedAt: null } }, formations: true } },
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
  );
}

export async function updateTeam(teamId: string, userId: string, name: string) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;

  return prisma.team.update({
    where: { id: teamId },
    data: { name: text(name, 'Nombre del equipo') },
    include: {
      _count: { select: { players: { where: { archivedAt: null } }, formations: true } },
    },
  });
}

export async function deleteTeam(teamId: string, userId: string) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return false;

  await prisma.team.delete({ where: { id: teamId } });
  return true;
}
