> Documento histórico de las migraciones de Prisma. El backend actual y sus migraciones Flyway viven en [misonce-backend](https://github.com/GianCroci/misonce-backend).

# Actualización del espacio de trabajo

No usar `prisma migrate reset` en una base con datos.

## Base nueva

Con `DATABASE_URL` apuntando a una base vacía, ejecutar desde `packages/server`:

```text
npx prisma generate
npx prisma migrate deploy
```

## Base que ya usa migrate

Hacer una copia y probar primero sobre su restauración. Ejecutar `npx prisma migrate status` y después `npx prisma migrate deploy`. Las migraciones de octubre crean los módulos que antes podían existir por `db push`, sin truncar tablas. Luego agregan temporada, estado, duración, disponibilidad, asistencia, roles y convocatorias.

Los partidos existentes con ambos marcadores se marcan como jugados para conservar sus estadísticas. Los demás quedan como borradores: revisarlos y marcar los realmente disputados. Por compatibilidad, la localía anterior queda como LOCAL; corregir manualmente los partidos que se jugaron de visitante, ya que no es posible inferirlo con seguridad.

## Base histórica creada solo con db push

Si `migrate status` muestra que no existe un historial aunque las tablas iniciales ya están creadas, no intentar aplicar a ciegas las migraciones iniciales: fallarán por tablas existentes.

1. Restaurar el backup en una base temporal.
2. Comparar su estructura con `schema.prisma` y con las cinco migraciones históricas de julio. Verificar realmente tablas, columnas, enums, índices y claves externas.
3. Solo si esa estructura corresponde a las migraciones históricas, registrar cada una como aplicada con `npx prisma migrate resolve --applied NOMBRE_DE_MIGRACION`. No marcar como aplicadas las nuevas migraciones de octubre si sus cambios no existen.
4. Aplicar `migrate deploy` a la copia y probar lectura, edición y exportación. Repetir el procedimiento validado en la base real.

El reconciliador de octubre contempla módulos existentes con la forma del esquema anterior. Si una tabla fue modificada por fuera del repositorio, resolver ese desvío antes de migrar. No elimina ni reconstruye tablas para ocultar diferencias.

## Autenticación

Configurar la misma audiencia de API en cliente y servidor. Antes se usaban ID tokens sin validar audiencia; ese flujo ya no se acepta. No se necesita el client secret de Auth0 para autenticar la SPA mediante PKCE. Configurar Allowed Callback URLs, Allowed Web Origins y Allowed Logout URLs con el dominio del despliegue.

## Recuperación

Guardar el artefacto de despliegue anterior y el backup. Las migraciones agregan campos y tablas; volver al código anterior no deshace datos. Si se requiere restaurar el backup, hacer primero una copia de las escrituras posteriores a la actualización y coordinar una ventana de mantenimiento.
