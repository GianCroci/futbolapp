import { prisma } from '../config/prisma';

interface Auth0Profile {
  sub: string;
  email?: string;
  name?: string;
  picture?: string;
}

export async function findOrCreateUser(profile: Auth0Profile) {
  const { sub, email, name, picture } = profile;

  if (!sub || typeof sub !== 'string') throw new Error('Identidad inválida');
  const existing = await prisma.user.findUnique({ where: { auth0Id: sub } });
  const now = new Date();
  if (existing) {
    const cutoff = new Date(now.getTime() - 15 * 60 * 1000);
    if (!existing.lastSeenAt || existing.lastSeenAt < cutoff) {
      void prisma.user
        .updateMany({
          where: { id: existing.id, OR: [{ lastSeenAt: null }, { lastSeenAt: { lt: cutoff } }] },
          data: { lastSeenAt: now },
        })
        .catch(() => console.warn('[Auth] No se pudo registrar actividad'));
    }
    return existing;
  }
  return prisma.user.upsert({
    where: { auth0Id: sub },
    update: {},
    create: {
      auth0Id: sub,
      lastSeenAt: now,
      email: email || `${encodeURIComponent(sub)}@identity.local`,
      name: name || null,
      picture: picture || null,
    },
  });
}

export async function getUserByAuth0Id(auth0Id: string) {
  return prisma.user.findUnique({ where: { auth0Id } });
}
