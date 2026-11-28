# Implementación de la revisión — 19/10/2026

## Decisión del producto

Fixture y formación mantienen sus resultados independientes. El dashboard, la agenda y el editor permiten elegir un fixture para copiar rival, fecha y localía. La formación puede crearse sin fixture y desvincularse después. Guardar o jugar una formación no actualiza el fixture; eliminar un fixture conserva la formación.

## Cambios entregados

| Área | Implementación |
|---|---|
| Seguridad | Aislamiento de jugadores, eventos y formaciones; validación de firma, emisor, expiración y audiencia de access tokens; permisos de lectura y edición por equipo. |
| Integridad | Escrituras transaccionales, conservación de ratings al editar, archivo y restauración de jugadores, validación de cronología deportiva y detección de edición simultánea. |
| Datos | Migraciones reproducibles, Prisma compartido, contratos comunes, temporada, competencia, localía, duración y reglas configurables. |
| Formación | Interfaz nueva, elección opcional de fixture, borrador incompleto, duplicación, selección por clic o arrastre, teclado, banco, cambio de esquema sin perder jugadores y recuperación local. |
| Estadísticas | Solo formaciones jugadas; minutos compartidos con IA, cambios y rojas; resultado según localía; temporada, fechas, rival, esquema y titular/suplente; tasas por 90, muestra por esquema, CSV e impresión/PDF. |
| Plantel | Importación CSV con vista previa y transacción, exportación CSV y respaldo JSON por equipo, disponibilidad, posiciones alternativas, pierna hábil, observaciones e historial. |
| Salud | Fecha estimada de recuperación separada de alta real; limpieza de fechas y validación; contexto de IA sin descripciones médicas. |
| Dashboard y agenda | Próximo partido, próxima práctica, borradores recientes, equipos propios/compartidos y agenda mensual conjunta. |
| Entrenamiento | Diseño nuevo, equipo opcional, objetivo y lugar, etapas con tiempos y objetivos, duración total, ejercicios de biblioteca por etapa, asistencia, duplicación e impresión/PDF. |
| Pizarra | Cancha horizontal en proporción 105 × 68, marcadores sin deformación, zoom y desplazamiento, selección múltiple, duplicación, deshacer/rehacer, atajos y vista ampliada. Previsualización local durante arrastres, compatibilidad con diagramas existentes y guardado explícito con recuperación de borradores. |
| Biblioteca | Edición y duplicación de ejercicios, etiquetas, objetivo, materiales, duración y cantidad de jugadores; las etapas conservan sus copias aunque se elimine la plantilla original. |
| Colaboración | Propietario, editor y lector; enlaces de invitación de un uso y con vencimiento; revocación; entrenamientos compartidos al vincularlos al equipo. |
| Convocatoria | Enlaces personales revocables con confirmación/rechazo; cada enlace permite consultar y responder únicamente su convocatoria. |
| Video y táctica | URL HTTPS y notas con marcas de tiempo por formación; comparación descriptiva de resultados por esquema, con tamaño de muestra y contexto. |
| IA | Traducción de roles de Gemini, límites compartidos de pregunta/historial, timeout, errores recuperables, límite de consultas y selección de partidos recientes. |
| Accesibilidad | Modales con foco y Escape, etiquetas, acceso al contenido, navegación móvil, estados vacíos, errores y avisos de conexión. |
| Rendimiento | Paginación de formaciones y entrenamientos, consultas de agenda por rango, carga diferida de PDF/gráficos, límites de imágenes y diagramas. |
| Operación | README, guía de migración y contrato de API; health/readiness; logs JSON con request ID; CI para build, migraciones, pruebas, auditoría y navegador. |

## Verificación y límites

Se ejecutaron build del servidor y cliente, 51 pruebas del servidor y 54 del cliente, historial SQL en PostgreSQL embebido y 24 pruebas de navegador con datos ficticios en escritorio y móvil. Todas aprobaron. Se incluyen seis verificaciones con el SDK real de Auth0 para cambios de viewport, recarga, recuperación de borradores, logout y rechazo de perfiles sin sesión; también se verifica crear una semana con cinco sesiones, mover sesiones y eliminar la agrupación sin perder entrenamientos. `npm audit` informó cero vulnerabilidades en la revisión inicial. Las capturas se generan en `artifacts/`. La CI está preparada; su ejecución remota depende de subir los cambios al repositorio.

Se actualizó la base local real `futbolapp` en PostgreSQL 18 después de corregir su conexión y crear un respaldo custom con `pg_dump`. Se aplicaron las cuatro migraciones nuevas y Prisma confirmó las nueve migraciones al día y ninguna diferencia entre esquema real y modelo. Se verificaron conteos y huellas de los valores anteriores de las doce tablas, sin pérdida de datos. El backup y la verificación están en `artifacts/database/2026-10-19T17-15-50-056Z/`, excluidos de Git. La API respondió 200 en `/api/health` y `/api/ready`.

Gemini respondió correctamente una consulta mínima con la clave y el modelo existentes. En Auth0 se autorizó, con confirmación del propietario, el acceso delegado de la aplicación existente `futbolapp` a `FutbolApp API` (`http://localhost:3001`). No se habilitó acceso machine-to-machine, anónimo ni a la API de administración. El panel confirmó la creación del grant y la prueba de autorización dejó de rechazar la audiencia; sin sesión devuelve `login_required`, como corresponde. Se verificaron tipo SPA, callback, logout y origen web de `http://localhost:5173`. FutbolApp carga su pantalla de ingreso real; la comprobación del acceso a equipos requiere completar el ingreso con la cuenta habitual. Se mantienen las credenciales existentes y la validación de audiencia en la API.

La recuperación sin conexión usa borradores locales y restauración explícita. La PWA aporta instalación y pantalla de contingencia; todavía no mantiene una réplica de datos privados ni una cola automática de escrituras sin conexión. Los archivos del fixture siguen en base64 con límite de tamaño. El almacenamiento de objetos, los backups programados y un rate limit distribuido necesitan infraestructura del despliegue. La comparación táctica es descriptiva: no genera un once óptimo ni reemplaza la decisión del entrenador. Video admite enlaces y notas; no recorta ni aloja clips.

Los enlaces de invitación y convocatoria se muestran para compartir manualmente. No se enviaron correos ni mensajes. El respaldo JSON es exportación; no es un importador integral de equipos ni sustituye un backup PostgreSQL.
