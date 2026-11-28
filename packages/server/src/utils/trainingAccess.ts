import { Prisma } from '@prisma/client';
export function trainingScope(userId: string, write = false): Prisma.TrainingSessionWhereInput {
  return { OR: [{ userId, teamId: null }, { team: { OR: [{ userId }, { members: { some: { userId, ...(write && { role: 'EDITOR' }) } } }] } }] };
}
