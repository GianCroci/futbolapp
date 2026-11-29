# Contrato histórico de la API de Node

La API vigente es Spring Boot. Consultá su Swagger local en `http://localhost:8080/swagger-ui/index.html` y el [repositorio del backend](https://github.com/GianCroci/misonce-backend). Este resumen conserva el contrato anterior como referencia de migración.

Las rutas privadas requieren `Authorization: Bearer ACCESS_TOKEN`, con emisor, firma, expiración y audiencia de la API válidos. Los recursos de equipos se resuelven mediante propietario o membresía. Un identificador ajeno devuelve 404; un lector que intenta escribir devuelve 403.

| Ruta                                                          | Operación                                                                                                                   |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/auth/me`                                            | Usuario actual.                                                                                                             |
| `GET/POST /api/teams`                                         | Equipos propios o compartidos / crear equipo propio.                                                                        |
| `GET/PUT/DELETE /api/teams/:id`                               | Consultar, renombrar o eliminar (solo propietario).                                                                         |
| `GET/POST /api/teams/:id/players`                             | Plantel activo / agregar jugador.                                                                                           |
| `PUT/DELETE /api/teams/:id/players/:playerId`                 | Editar / archivar conservando historial.                                                                                    |
| `GET/POST /api/teams/:id/formations`                          | Listar / crear borrador, planificación o partido jugado.                                                                    |
| `GET/PUT/PATCH/DELETE /api/teams/:id/formations/:formationId` | Consultar, actualizar transaccionalmente, editar metadatos o eliminar.                                                      |
| `POST /api/teams/:id/formations/:formationId/duplicate`       | Copia sin resultado, eventos ni calificaciones.                                                                             |
| `.../events` y `.../substitutions`                            | Eventos y cambios acotados a la formación y a su línea temporal.                                                            |
| `GET /api/teams/:id/stats`                                    | Estadísticas de jugadas; filtros `from`, `to`, `season`, `opponent`, `formationType`, `participation` (STARTER/SUBSTITUTE). |
| `GET /api/teams/:id/stats/summary`                            | Muestra y comparación de resultados por esquema; filtro de temporada.                                                       |
| `GET/POST /api/teams/:id/fixtures`                            | Fixture independiente.                                                                                                      |
| `POST /api/teams/:id/fixtures/mirror`                         | Vuelta atómica e idempotente para un `lastRound` dado.                                                                      |
| `.../injuries`                                                | Lesiones con fecha estimada separada del alta real.                                                                         |
| `POST /api/teams/:id/insights/query`                          | Pregunta de hasta 1000 caracteres; hasta 10 turnos de 12000 caracteres.                                                     |
| `/api/training-sessions`                                      | Sesiones independientes propias o vinculadas a un equipo con permisos del cuerpo técnico.                                   |
| `.../:id/stages`                                              | Etapas con duración, objetivo, orden y `exerciseIds` de la biblioteca; conserva una copia de cada ejercicio.                |
| `/api/exercise-templates`                                     | Biblioteca personal de diagramas.                                                                                           |
| `GET /api/workspace/overview`                                 | Equipos, fixture, prácticas y borradores para dashboard y agenda.                                                           |
| `PATCH /api/workspace/teams/:id/settings`                     | Temporada, competencia y reglas.                                                                                            |
| `POST /api/workspace/teams/:id/import-players`                | Importación atómica de hasta 200 filas validadas.                                                                           |
| `GET /api/workspace/teams/:id/export`                         | Exportación JSON del equipo.                                                                                                |
| `PATCH .../players/:playerId/profile`                         | Disponibilidad, observaciones y posiciones alternativas.                                                                    |
| `GET .../players/:playerId/history`                           | Participaciones y notas del jugador.                                                                                        |
| `POST /api/workspace/training/:id/duplicate`                  | Copia de sesión y etapas, sin asistencia.                                                                                   |
| `PUT /api/workspace/training/:id/attendance`                  | Asistencia del equipo vinculado.                                                                                            |
| `PUT /api/workspace/templates/:id`                            | Edición de diagrama y metadatos de ejercicio.                                                                               |
| `/api/collaboration/teams/:id/members`                        | Miembros, administrados por propietario.                                                                                    |
| `POST /api/collaboration/teams/:id/invitations`               | Enlace de un solo uso por 7 días. Roles EDITOR/VIEWER.                                                                      |
| `POST /api/collaboration/accept`                              | Aceptar invitación con identidad autenticada.                                                                               |
| `/api/collaboration/formations/:id/callups`                   | Generar, consultar o revocar enlaces de convocatoria.                                                                       |
| `GET/POST /api/public/callups/:token`                         | Consultar y responder exclusivamente la convocatoria del portador.                                                          |

Los diagramas se almacenan como `{ diagrams: [{ id, name, items }] }` en una sesión, o `{ items }` en una plantilla. Cada item contiene `id`, `type`, `x`, `y` y `rotation`, con escala, longitud y etiqueta opcionales. Los tipos admitidos y límites de historial están en `@futbolapp/contracts`.

Errores: 400 validación, 401 autenticación, 403 permisos de lectura, 404 recurso ausente/inaccesible, 409 conflicto, 413 tamaño, 429 límite de consultas, 502 fallo del proveedor, 503 configuración o disponibilidad. La respuesta es `{ error: string }`, sin detalles internos en producción.

La elección de un fixture no escribe su marcador. `fixtureEntryId` puede ser null y su pertenencia se valida. La actualización de jugadores mantiene las calificaciones y rechaza quitar personas con eventos o cambios registrados.

`GET .../formations` y `GET /api/training-sessions` reciben `limit` (1–100, predeterminado 24) y `cursor`. La respuesta mantiene un array y entrega `X-Next-Cursor` cuando hay otra página. Las actualizaciones completas de formación, sesión y etapa aceptan `expectedUpdatedAt`; si la versión cambió devuelven 409. Las sesiones guardan diagramas y las etapas guardan ejercicios por separado.
