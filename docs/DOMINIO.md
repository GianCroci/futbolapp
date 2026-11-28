# Dominio de Mis once

El dominio es `misonce.com.ar`, registrado en NIC Argentina y asociado al proyecto existente de Vercel.

## DNS

En NIC Argentina, delegar el dominio a los servidores:

```text
ns1.vercel-dns.com
ns2.vercel-dns.com
```

Vercel administra los registros para este dominio y emite el certificado HTTPS después de validar la delegación. Comprobar en Settings → Domains del proyecto que la configuración sea válida y que `https://misonce.com.ar` funcione antes de cambiar la URL activa del pipeline.

## Autenticación y API

La aplicación Auth0 debe llamarse **Mis once** y permitir:

- Allowed Callback URLs: `https://misonce.com.ar/callback`.
- Allowed Logout URLs: `https://misonce.com.ar`.
- Allowed Web Origins: `https://misonce.com.ar`.

Agregar esos valores conservando los callbacks de desarrollo y los del dominio de Vercel que se sigan usando. En Production de Vercel, `CORS_ORIGIN` acepta una lista de orígenes separados por coma, sin barra final. Incluir el nuevo origen y los alias activos.

## Pipeline

La variable de GitHub Actions `PRODUCTION_URL` define qué dominio debe apuntar al despliegue preparado y dónde se verificará la API tras la promoción. Una vez activos DNS y HTTPS, configurarla en `https://misonce.com.ar` y ejecutar CI/CD desde `main`.

El cambio de marca conserva los identificadores técnicos de los workspaces, del proyecto Vercel y del almacenamiento del navegador para mantener la compatibilidad con las instalaciones existentes.
