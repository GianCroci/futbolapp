import { prisma } from '../config/prisma';
import { validateMatchTimeline } from '../utils/matchTimeline';
export async function createSubstitution(
  formationId: string,
  playerOutId: string,
  playerInId: string,
  minute: number,
) {
  return prisma.$transaction(
    async (tx) => {
      const formation = await tx.formation.findUniqueOrThrow({
        where: { id: formationId },
        include: { players: true, substitutions: true, events: true },
      });
      validateMatchTimeline(
        formation.players,
        [...formation.substitutions, { playerInId, playerOutId, minute }],
        formation.events,
        formation.duration,
      );
      return tx.substitution.create({
        data: { formationId, playerOutId, playerInId, minute },
        include: { playerOut: true, playerIn: true },
      });
    },
    { isolationLevel: 'Serializable' },
  );
}
export async function listSubstitutions(formationId: string) {
  return prisma.substitution.findMany({
    where: { formationId },
    include: { playerOut: true, playerIn: true },
    orderBy: { minute: 'asc' },
  });
}
export async function deleteSubstitution(formationId: string, substitutionId: string) {
  return prisma.$transaction(
    async (tx) => {
      const formation = await tx.formation.findUniqueOrThrow({
        where: { id: formationId },
        include: { players: true, substitutions: true, events: true },
      });
      const change = formation.substitutions.find((s) => s.id === substitutionId);
      if (!change) return null;
      validateMatchTimeline(
        formation.players,
        formation.substitutions.filter((s) => s.id !== substitutionId),
        formation.events,
        formation.duration,
      );
      await tx.substitution.delete({ where: { id: substitutionId } });
      return change;
    },
    { isolationLevel: 'Serializable' },
  );
}
