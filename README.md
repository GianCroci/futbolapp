# Mis once

Espacio de trabajo para entrenadores: equipos y plantel, formaciones independientes o vinculadas opcionalmente al fixture, estadísticas, disponibilidad, entrenamientos, biblioteca de ejercicios y cuerpo técnico.

Dominio de la aplicación: [misonce.com.ar](https://misonce.com.ar). Ver [configuración del dominio](docs/DOMINIO.md).

## Desarrollo

Requisitos: Node.js 22.12 o superior, npm y PostgreSQL 16 o superior. Docker es opcional.

1. Ejecutar `npm ci` desde la raíz. El repositorio usa workspaces y `.npmrc` registra el modo de resolución de dependencias compatible con ellos.
2. Copiar `packages/server/.env.example` a `packages/server/.env` y `packages/client/.env.example` a `packages/client/.env`. Completar dominio, client ID y audiencia reales de Auth0 y la conexión PostgreSQL. No versionar credenciales.
3. Ejecutar `npm run db:generate -w packages/server`.
4. En una base nueva, ejecutar `npm run db:migrate -w packages/server`. En una instalación existente, leer primero [la guía de migración](docs/MIGRACION.md).
5. Ejecutar `npm run dev`. Cliente: `http://localhost:5173`; servidor: `http://localhost:3001`.

Auth0 debe tener una aplicación SPA con callback `http://localhost:5173/callback`, origen web y logout `http://localhost:5173`. Crear una API con el identificador usado por `AUTH0_AUDIENCE` y `VITE_AUTH0_AUDIENCE`; ambos deben coincidir. Autorizar access tokens RS256 y configurar refresh token rotation para mantener la sesión. Los ID tokens de la SPA se rechazan como credenciales de API.

La caché de Auth0 se conserva en `sessionStorage`, separada por tenant y aplicación. Permite recargar la misma pestaña o alternar emulación de dispositivos sin perder una sesión vigente. El SDK sigue gestionando vencimiento y renovación; cerrar sesión elimina sus entradas. No se almacenan tokens en `localStorage` ni en el service worker. Si el navegador bloquea el almacenamiento de sesión, se usa memoria como respaldo.

Gemini es opcional. Configurar `GEMINI_API_KEY` y `LLM_MODEL` con un modelo disponible en la cuenta del proveedor. Si falta la clave, el resto del producto sigue funcionando.

## Flujos principales

- **Fixture y formación son independientes.** Elegir un encuentro precarga rival, fecha y localía. No modifica ni sincroniza resultados. El vínculo puede omitirse o quitarse; borrar un encuentro del fixture no borra la formación.
- **Borrador / planificada / jugada.** Se pueden guardar formaciones incompletas en borrador. Confirmar requiere la cantidad de titulares definida para el equipo. Solo las marcadas como jugadas alimentan las estadísticas y la IA.
- **Historial.** Dar de baja un jugador lo archiva y libera su dorsal, conservando participaciones, eventos y calificaciones.
- **Entrenamientos.** Pueden ser independientes o asociarse a un equipo para registrar asistencia. Se agrupan opcionalmente en semanas de trabajo con nombre, inicio y objetivo; eliminar una semana conserva sus sesiones. Los campos se guardan al salir; los diagramas tienen guardado explícito y recuperación de borradores por cuenta y recurso. Ver [semanas de entrenamiento](docs/SEMANAS_ENTRENAMIENTO.md).
- **Roles.** El propietario administra invitaciones y puede eliminar el equipo. Los ayudantes editan sus recursos deportivos; los lectores consultan. Los entrenamientos vinculados se comparten con el cuerpo técnico del equipo. Los entrenamientos independientes y la biblioteca pertenecen a su cuenta.
- **Convocatorias.** Cada jugador obtiene un enlace personal revocable para confirmar o rechazar asistencia. Regenerar enlaces invalida los anteriores. No se envían mensajes automáticamente.
- **Importación.** CSV UTF-8 con encabezado `name,position,dorsal`; la interfaz ofrece un modelo y vista previa. Las posiciones usan los identificadores del selector. Una importación con conflictos no escribe filas parcialmente.
- **Sin conexión.** La aplicación informa la desconexión y conserva borradores locales. Al volver, se recuperan de forma explícita para evitar sobrescribir cambios del servidor. La PWA muestra una pantalla de recuperación si una navegación falla. No almacena respuestas de API ni tokens en el service worker.

## Verificación

```text
npm run build
npm run test
npx playwright install chromium
npm run test:e2e
npm audit
```

El servidor incluye pruebas de audiencia de tokens, aislamiento, reglas deportivas y ejecución del historial de migraciones en PostgreSQL embebido (PGlite). La CI también aplica las migraciones a PostgreSQL real. Las pruebas de navegador usan una entrada de desarrollo con identidad y datos ficticios: `packages/client/tests/workspace-harness.html`. Esa entrada no se incluye en el build de producción y no introduce un bypass de autenticación en la aplicación.

Capturas de escritorio y móvil se generan en `artifacts/`; no se versionan. Las pruebas con dobles del proveedor no sustituyen una comprobación de Auth0 y Gemini con la configuración real del despliegue.

## Producción y operación

### Vercel

La rama principal es `main`. GitHub Actions verifica los cambios y publica producción cuando todos los checks pasan; ver [CI/CD](docs/CI_CD.md) para el flujo, credenciales y operación. La integración Git nativa de Vercel está deshabilitada para que las publicaciones pasen por ese pipeline.

El proyecto se despliega desde la raíz del repositorio con `vercel.json`, usando Node.js 22. El cliente se publica desde `packages/client/dist` y `api/index.ts` expone Express como función, conservando las rutas `/api/*` y el fallback de navegación de React Router. La instalación usa `npm ci --include=dev` para disponer de las herramientas de compilación incluso con `NODE_ENV=production`. El build genera Prisma Client antes de compilar. La API se ejecuta en São Paulo (`gru1`), junto a la base PostgreSQL de producción.

1. Vincular el proyecto con `vercel link` desde la raíz.
2. Crear una base PostgreSQL de producción en el plan gratuito del proveedor elegido y configurar `DATABASE_URL` en Vercel. Una conexión a `localhost` no sirve en producción.
3. Configurar en Production las variables de `packages/server/.env.example` y `packages/client/.env.example` con valores reales. `NODE_ENV` debe ser `production`. No publicar secretos en variables `VITE_*`. Gemini es opcional.
4. Aplicar las migraciones con `npm run db:migrate -w packages/server`, inyectando la conexión de producción en `DATABASE_URL`. Las migraciones no se ejecutan automáticamente en builds ni en previews.
5. Configurar `CORS_ORIGIN` con el dominio definitivo. En Auth0, agregar `https://DOMINIO/callback` a Allowed Callback URLs y `https://DOMINIO` a Allowed Web Origins y Allowed Logout URLs. La audiencia del servidor y del cliente debe coincidir con el identificador de la API en Auth0.
6. Publicar con `vercel --prod` y comprobar `/`, una ruta interna, `/api/health` y `/api/ready`. Readiness debe responder `200` antes de considerar operativo el despliegue.

Los archivos `.env` locales se excluyen de las cargas de la CLI mediante `.vercelignore`; las variables de producción se administran en Vercel. Mantener las bases de Preview y Production separadas.

### Servidor propio

1. Inyectar variables del servidor de forma segura. Las variables `VITE_*` se incluyen en el cliente y no deben contener secretos.
2. Ejecutar instalación reproducible, generación Prisma, migraciones y `npm run build`.
3. Servir `packages/client/dist` con fallback de SPA a `index.html`; redirigir `/api/*` al servidor Express. El proxy de Vite solo funciona en desarrollo. No servir el árbol fuente ni la entrada de pruebas.
4. Ejecutar `npm run start -w packages/server`. Configurar `CORS_ORIGIN` con el origen público permitido y HTTPS en el proxy.
5. Usar `/api/health` para liveness y `/api/ready` para comprobar conexión con PostgreSQL. Las respuestas llevan `X-Request-Id`.

El límite de IA es de 10 consultas/minuto por usuario dentro de cada proceso. En despliegues con varias réplicas debe complementarse con un límite compartido en el gateway. Se limitan longitud e historial y hay un timeout del proveedor de 30 segundos. No se envían descripciones médicas al proveedor; el contexto informa indisponibilidad de forma genérica.

Hacer backups PostgreSQL antes de migrar y periódicamente según el uso del producto. Usar `pg_dump` en formato custom con credenciales inyectadas mediante las variables estándar de PostgreSQL, almacenar la copia fuera del servidor y comprobar su restauración en una base temporal con `pg_restore`. El respaldo JSON por equipo es una exportación de datos, no reemplaza un backup de base de datos.

Los archivos del fixture se limitan a PNG/JPG/WebP de 1 MB. El MVP conserva base64 en PostgreSQL; para volúmenes grandes conviene migrar esos archivos a almacenamiento de objetos con URLs firmadas. La exportación PDF y los gráficos se cargan bajo demanda.

Los listados de formaciones y entrenamientos usan páginas de 24 elementos y permiten cargar las siguientes. La actualización del tablero y de los entrenamientos incluye la versión leída para detectar conflictos de edición; ante un conflicto se conserva el borrador y se pide recargar. Los registros operativos son JSON con identificador, método, plantilla de ruta, estado y duración, sin cuerpos ni tokens.

## Estructura

- `packages/client`: React, Zustand, React Router, Tailwind y Vite.
- `packages/server`: Express, Prisma y servicios de dominio.
- `packages/contracts`: tipos y validadores compartidos sin dependencias de infraestructura.
- `docs`: migración y contrato de API.
