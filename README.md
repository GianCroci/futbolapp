# Mis once

Espacio de trabajo para entrenadores: equipos y plantel, formaciones independientes o vinculadas opcionalmente al fixture, estadísticas, disponibilidad, entrenamientos, biblioteca de ejercicios y cuerpo técnico.

Dominio de la aplicación: [misonce.com.ar](https://misonce.com.ar). Ver [configuración del dominio](docs/DOMINIO.md).

## Backend Spring Boot

La API vive en [misonce-backend](https://github.com/GianCroci/misonce-backend). Este repositorio contiene el frontend React y su configuración de publicación en Vercel.

## Desarrollo

Requisitos del frontend: Node.js 22.12 o superior y npm. Para arrancar la API con Java 25 y PostgreSQL, seguí el README de misonce-backend.

1. Ejecutá `npm ci` desde la raíz.
2. Copiá `packages/client/.env.example` a `packages/client/.env` y completá las tres variables públicas de Auth0.
3. Levantá Spring Boot y ejecutá `npm run dev`. Vite sirve el cliente en `http://localhost:5173` y reenvía `/api` a `http://127.0.0.1:8080`. Si Java escucha en otra dirección, configurá `SPRING_API_PROXY_TARGET` al iniciar Vite.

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

Las pruebas de navegador usan una entrada de desarrollo con identidad y una API simulada que responde con el contrato de Spring Boot. La entrada se encuentra en `packages/client/tests/workspace-harness.html` y queda fuera del build de producción. Las pruebas de Java y PostgreSQL se ejecutan en el repositorio del backend.

Capturas de escritorio y móvil se generan en `artifacts/`; no se versionan. Las pruebas con dobles del proveedor no sustituyen una comprobación de Auth0 y Gemini con la configuración real del despliegue.

## Producción y operación

### Vercel

La rama principal es `main`. GitHub Actions verifica los cambios y publica producción cuando todos los checks pasan; ver [CI/CD](docs/CI_CD.md) para el flujo, credenciales y operación. La integración Git nativa de Vercel está deshabilitada para que las publicaciones pasen por ese pipeline.

Vercel sirve el frontend desde `packages/client/dist` y reenvía `/api` al backend Spring Boot de Render según `vercel.json`. El pipeline genera el artefacto estático y verifica `/api/ready` antes de promoverlo. Java se publica desde su propio repositorio cuando pasan sus checks.

PostgreSQL, Gemini y la configuración del servidor se administran en Render y Neon. Las variables `VITE_*` se incorporan al frontend durante la compilación y deben contener sólo configuración pública.

Hacer backups PostgreSQL antes de migrar y periódicamente según el uso del producto. Usar `pg_dump` en formato custom con credenciales inyectadas mediante las variables estándar de PostgreSQL, almacenar la copia fuera del servidor y comprobar su restauración en una base temporal con `pg_restore`. El respaldo JSON por equipo es una exportación de datos, no reemplaza un backup de base de datos.

Los archivos del fixture se limitan a PNG/JPG/WebP de 1 MB. El MVP conserva base64 en PostgreSQL; para volúmenes grandes conviene migrar esos archivos a almacenamiento de objetos con URLs firmadas. La exportación PDF y los gráficos se cargan bajo demanda.

Los listados de formaciones y entrenamientos usan páginas de 24 elementos y permiten cargar las siguientes. La actualización del tablero y de los entrenamientos incluye la versión leída para detectar conflictos de edición; ante un conflicto se conserva el borrador y se pide recargar. Los registros operativos son JSON con identificador, método, plantilla de ruta, estado y duración, sin cuerpos ni tokens.

## Estructura

- `packages/client`: React, Zustand, React Router, Tailwind y Vite.
- `packages/contracts`: tipos y validadores compartidos sin dependencias de infraestructura.
- `docs`: migración y contrato de API.
