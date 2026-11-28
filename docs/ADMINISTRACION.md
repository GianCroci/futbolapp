# Administración de FutbolApp

El panel `/admin` comparte el despliegue de la aplicación. Cada llamada a `/api/admin` requiere un token válido para la API y un ID autorizado en el servidor. El enlace en el menú es informativo: abrir la URL directamente no da acceso. No existe una ruta pública para darse permiso de administrador.

Para habilitar el panel, iniciá sesión con la cuenta administradora, buscá su UUID interno (`User.id`) en la base o en la respuesta autenticada de `GET /api/auth/me`, y configurá `ADMIN_USER_IDS` en el entorno del **servidor**. Ejemplo: `ADMIN_USER_IDS="<uuid-interno>"`. Si hay más de uno, se separan con comas. Reiniciá el servidor y volvé a cargar la app. Con la variable vacía, nadie tiene acceso. No usar correo ni una variable `VITE_*`. Para quitar el permiso, retiralo de la lista y reiniciá todas las instancias.

Usá una cuenta dedicada para administrar y habilitá MFA en Auth0 antes de darle acceso en producción. Si alguien toma el control de una sesión administradora válida, puede operar con sus permisos. Para un entorno más exigente, sumar una red privada o una puerta de acceso adicional al panel y su API; separar solo el frontend no aísla las operaciones.

El panel lista cuentas, plan, planteles propios y última actividad. «Activas en 30 días» significa que hicieron una solicitud autenticada en ese período. La actividad se registra desde la migración, con una resolución aproximada de 15 minutos; una cuenta sin marca histórica aparece como «Sin actividad registrada».

Cambiar un plan no cobra ni elimina planteles. Se registra el UUID del operador, el de la cuenta, el plan anterior, el nuevo y la fecha en `AdminPlanChange`. Los cambios desde el panel son atómicos con el registro; el comando de mantenimiento anterior queda reservado para operación directa de la base.
