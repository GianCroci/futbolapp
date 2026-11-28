import axios from 'axios';
import { auth0Config } from '../config/auth0';

const requests = new Map<string, number>();
const cooldown = 60_000;

export async function requestPasswordReset(
  identity: { sub: string; userId: string },
  authorization: string,
) {
  if (!identity.sub.startsWith('auth0|')) {
    throw Object.assign(
      new Error('Cambiá la contraseña desde el proveedor con el que iniciás sesión.'),
      { statusCode: 400 },
    );
  }
  const { domain, clientId, databaseConnection } = auth0Config;
  if (!domain || !clientId || !databaseConnection) {
    throw Object.assign(
      new Error(
        'El cambio de contraseña no está disponible desde el perfil. Usá «Olvidé mi contraseña» al iniciar sesión.',
      ),
      { statusCode: 503 },
    );
  }

  const now = Date.now();
  for (const [id, expires] of requests) if (expires <= now) requests.delete(id);
  if (requests.has(identity.userId)) {
    throw Object.assign(new Error('Esperá un minuto antes de pedir otro enlace.'), {
      statusCode: 429,
    });
  }
  requests.set(identity.userId, now + cooldown);

  try {
    const base = `https://${domain}`;
    const { data: profile } = await axios.get<{ sub?: string; email?: string }>(
      `${base}/userinfo`,
      {
        headers: { Authorization: authorization },
        timeout: 8000,
        maxRedirects: 0,
      },
    );
    if (
      profile.sub !== identity.sub ||
      typeof profile.email !== 'string' ||
      !profile.email.trim()
    ) {
      throw new Error('No se pudo confirmar el correo de esta sesión');
    }
    await axios.post(
      `${base}/dbconnections/change_password`,
      {
        client_id: clientId,
        connection: databaseConnection,
        email: profile.email,
      },
      { timeout: 8000, maxRedirects: 0 },
    );
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 429) {
      throw Object.assign(new Error('Esperá un momento antes de pedir otro enlace.'), {
        statusCode: 429,
      });
    }
    // Do not forward provider payloads, request headers, or email addresses to error logs.
    throw Object.assign(
      new Error(
        'No pudimos pedir el enlace desde el perfil. Intentá de nuevo o usá «Olvidé mi contraseña» al iniciar sesión.',
      ),
      { statusCode: 502 },
    );
  }
}
