import { prisma } from '../config/prisma';
import { text, badRequest, validItems } from '../utils/validation';

export async function getAllByUser(userId: string) {
  return prisma.exerciseTemplate.findMany({
    where: { userId },
    orderBy: { name: 'asc' },
  });
}

export async function create(userId: string, data: { name: string; diagram: any }) {
  data.name = text(data.name, 'Nombre');
  if (!validItems(data.diagram?.items)) badRequest('El diagrama contiene elementos inválidos');
  return prisma.exerciseTemplate.create({
    data: {
      userId,
      name: data.name,
      diagram: data.diagram,
    },
  });
}

export async function remove(id: string, userId: string) {
  const template = await prisma.exerciseTemplate.findFirst({
    where: { id, userId },
  });
  if (!template) return null;
  return prisma.exerciseTemplate.delete({ where: { id } });
}
