# CI/CD

`main` es la rama principal y la única que publica producción. El workflow [CI/CD](../.github/workflows/ci.yml) se ejecuta con cada push, con los pull requests hacia `main` y de forma manual desde GitHub Actions.

## Verificación

El job `checks` instala desde el lockfile con Node.js 22 y ejecuta la compilación del frontend, las pruebas unitarias, la auditoría de dependencias y Playwright en escritorio y móvil. Playwright usa respuestas simuladas con el contrato de Spring Boot. Las capturas y los resultados se conservan siete días. Las pruebas de Java y PostgreSQL se ejecutan en [misonce-backend](https://github.com/GianCroci/misonce-backend).

## Producción

El job `Deploy production` requiere que `checks` termine correctamente. Solo se ejecuta para `main` y usa el entorno GitHub `production`. Las publicaciones se serializan.

1. Compila el frontend con las variables públicas de Auth0 y genera el artefacto estático con las rutas de `vercel.json`.
2. Sube el artefacto con `--prebuilt --prod --skip-domain`, sin cambiar todavía el dominio público.
3. Espera la respuesta de `/api/ready` en Render.
4. Verifica `/api/health` y `/api/ready` en el despliegue preparado.
5. Promueve ese mismo artefacto al dominio público y vuelve a comprobar la web y PostgreSQL.

La promoción usa la API de Vercel con el equipo y el proyecto explícitos, y espera a que termine la asignación de dominios. Esto permite usar un token limitado al equipo sin depender de consultas del perfil personal de la CLI.

Un fallo antes de la promoción conserva el despliegue público anterior. El backend Spring Boot se publica por separado en Render cuando pasan los checks de Java.

La integración Git nativa está deshabilitada en `vercel.json` para que no publique por fuera del pipeline. La autenticación de Vercel usa un token de automatización, independiente de la sesión local de la CLI.

## Configuración en GitHub

En Settings → Secrets and variables → Actions:

| Tipo | Nombre | Valor |
| --- | --- | --- |
| Secret | `VERCEL_TOKEN` | Token de Vercel con acceso al proyecto; renovar antes de su vencimiento. |
| Variable | `VERCEL_ORG_ID` | `team_4WQkEeEch84Sg3KWyHGD0ioJ` |
| Variable | `VERCEL_PROJECT_ID` | `prj_8o9FmB3d6SggGtOAW5TuB9BDVLCn` |
| Variable | `PRODUCTION_URL` | Origen público activo para la promoción y sus verificaciones. El destino es `https://misonce.com.ar`; durante la propagación DNS puede usarse la URL de Vercel. |
| Variable | `VITE_AUTH0_DOMAIN` | Dominio del tenant de Auth0. |
| Variable | `VITE_AUTH0_CLIENT_ID` | Identificador público de la aplicación SPA. |
| Variable | `VITE_AUTH0_AUDIENCE` | Audiencia configurada en Spring Boot. |

Las credenciales de PostgreSQL y de las integraciones del backend se administran en Render y Neon.

## Trabajo diario

Crear una rama desde `main`, abrir un PR hacia `main` y esperar el check `checks` antes de integrarlo. El push de la integración inicia la verificación y el despliegue. Para reintentar producción sin cambiar código, ejecutar el workflow manualmente seleccionando `main`. El enlace de producción queda en el entorno y en el resumen de la ejecución.

Para revertir la aplicación, promover desde Vercel un despliegue anterior compatible con el esquema vigente. Una reversión de aplicación no revierte PostgreSQL.
