import { prisma } from '../config/prisma';
import { badRequest } from '../utils/validation';

interface CreateInjuryData {
  playerId: string;
  injuryType: string;
  incidentDate: Date;
  recoveryDate?: Date | null;
  expectedRecoveryDate?: Date | null;
  notes?: string;
}

interface UpdateInjuryData {
  injuryType?: string;
  incidentDate?: Date;
  recoveryDate?: Date | null;
  expectedRecoveryDate?: Date | null;
  notes?: string;
}

export async function getAllByTeam(teamId: string, userId: string) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;

  return prisma.injury.findMany({
    where: { teamId },
    include: {
      player: { select: { name: true } },
    },
    orderBy: { incidentDate: 'desc' },
  });
}

export async function create(teamId: string, userId: string, data: CreateInjuryData) {
  if (
    !Number.isFinite(data.incidentDate.getTime()) ||
    (data.recoveryDate && !Number.isFinite(data.recoveryDate.getTime()))
  )
    badRequest('Fecha inválida');
  if (data.recoveryDate && data.recoveryDate > new Date())
    badRequest('El alta real no puede ser futura. Usá la fecha estimada.');
  if (
    data.expectedRecoveryDate &&
    (!Number.isFinite(data.expectedRecoveryDate.getTime()) ||
      data.expectedRecoveryDate < data.incidentDate)
  )
    badRequest('La recuperación estimada debe ser posterior a la lesión');
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;

  const player = await prisma.player.findFirst({ where: { id: data.playerId, teamId } });
  if (!player) {
    throw new Error('El jugador no pertenece a este equipo');
  }

  if (data.recoveryDate && data.incidentDate > data.recoveryDate) {
    throw new Error('La fecha de recuperación no puede ser anterior a la fecha de lesión');
  }

  return prisma.injury.create({
    data: {
      playerId: data.playerId,
      teamId,
      injuryType: data.injuryType,
      incidentDate: data.incidentDate,
      recoveryDate: data.recoveryDate ?? null,
      expectedRecoveryDate: data.expectedRecoveryDate ?? null,
      notes: data.notes ?? null,
    },
    include: {
      player: { select: { name: true } },
    },
  });
}

export async function update(id: string, teamId: string, userId: string, data: UpdateInjuryData) {
  if (data.incidentDate && !Number.isFinite(data.incidentDate.getTime()))
    badRequest('Fecha inválida');
  if (
    data.recoveryDate &&
    (!Number.isFinite(data.recoveryDate.getTime()) || data.recoveryDate > new Date())
  )
    badRequest('El alta real debe ser una fecha válida y no puede ser futura');
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;

  const injury = await prisma.injury.findFirst({ where: { id, teamId } });
  if (!injury) return null;

  // If recoveryDate is being set/changed, validate against incidentDate
  const effectiveIncidentDate = data.incidentDate ?? injury.incidentDate;
  if (
    data.expectedRecoveryDate &&
    (!Number.isFinite(data.expectedRecoveryDate.getTime()) ||
      data.expectedRecoveryDate < effectiveIncidentDate)
  )
    badRequest('La recuperación estimada debe ser posterior a la lesión');
  const effectiveRecoveryDate =
    data.recoveryDate !== undefined ? data.recoveryDate : injury.recoveryDate;

  if (effectiveRecoveryDate && effectiveIncidentDate > effectiveRecoveryDate) {
    throw new Error('La fecha de recuperación no puede ser anterior a la fecha de lesión');
  }

  return prisma.injury.update({
    where: { id },
    data: {
      ...(data.injuryType !== undefined && { injuryType: data.injuryType }),
      ...(data.incidentDate !== undefined && { incidentDate: data.incidentDate }),
      ...(data.recoveryDate !== undefined && { recoveryDate: data.recoveryDate }),
      ...(data.expectedRecoveryDate !== undefined && {
        expectedRecoveryDate: data.expectedRecoveryDate,
      }),
      ...(data.notes !== undefined && { notes: data.notes }),
    },
    include: {
      player: { select: { name: true } },
    },
  });
}

export async function remove(id: string, teamId: string, userId: string) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;

  const injury = await prisma.injury.findFirst({ where: { id, teamId } });
  if (!injury) return null;

  await prisma.injury.delete({ where: { id } });
}

export async function markRecovered(id: string, teamId: string, userId: string) {
  const team = await prisma.team.findFirst({ where: { id: teamId, userId } });
  if (!team) return null;

  const injury = await prisma.injury.findFirst({ where: { id, teamId } });
  if (!injury) return null;

  if (injury.recoveryDate) {
    throw new Error('La lesión ya ha sido marcada como recuperada');
  }

  return prisma.injury.update({
    where: { id },
    data: { recoveryDate: new Date() },
    include: {
      player: { select: { name: true } },
    },
  });
}
