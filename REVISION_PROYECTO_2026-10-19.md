# Revisión de FutbolApp — 19 de octubre de 2026

> Decisión posterior del producto: fixture y formación conservan rival, fecha y resultado independientes. Se implementó una selección opcional del próximo fixture para precargar la formación. Las recomendaciones de unificar o sincronizar resultados de este diagnóstico quedan reemplazadas por esa decisión. La implementación y sus límites se describen en `docs/IMPLEMENTACION.md`.

## Alcance y evidencia

Revisión del checkout actual, incluidos cambios locales existentes. Se inspeccionaron estructura, esquema Prisma y migraciones, rutas y servicios del servidor, autenticación, stores, páginas, editor táctico, exportación y pruebas. No se modificó código de la aplicación ni se ejecutaron migraciones o escrituras sobre una base de datos.

Verificación ejecutada:

- `npm run build`: correcto en servidor y cliente.
- `npm run test -w packages/client`: 41 pruebas correctas en 5 archivos.
- Bundle principal del cliente: 1.711,60 kB minificado, 505,73 kB gzip; Vite advierte sobre su tamaño. Es tamaño de archivo, no una medición de tiempo de carga.
- No se encontró suite de pruebas de servidor ni configuración de CI versionada.

Los defectos descritos se deducen del código y sus contratos. No se intentó explotar permisos contra usuarios reales, ni se verificaron Auth0, Gemini o PostgreSQL mediante credenciales reales. La evaluación de usabilidad se basa en componentes e interacciones implementadas, sin una prueba visual completa en navegador. Tampoco se hizo una auditoría de vulnerabilidades de dependencias ni de infraestructura desplegada.

## Evaluación general

El producto tiene un alcance coherente para el trabajo de un entrenador: equipos, plantel, esquemas y convocatorias, eventos y cambios, estadísticas, fixture, lesiones, entrenamientos con diagramas y plantillas, exportación PDF y consultas con IA. El stack React/TypeScript, Express y PostgreSQL con Prisma es suficiente para seguir creciendo sin reescribirlo.

Las fortalezas incluyen separación inicial entre rutas y servicios, TypeScript estricto, restricciones e índices básicos en Prisma, controles de propiedad en gran parte de los recursos, Helmet, estados vacíos, confirmaciones de borrado, presets tácticos, diagramas reutilizables, límites de consulta e historial en IA y aviso de proveedor externo. La landing se carga de manera diferida y distingue sus datos ilustrativos.

La principal deuda está en autorización, conservación de historial, consistencia del dominio y estados de guardado. Es un MVP con amplitud funcional, pero requiere estabilización antes de confiarle datos reales de varios equipos.

## Problemas que priorizaría

### 1. Modificación de eventos fuera de la formación autorizada — crítica

Archivos: `packages/server/src/routes/matchEvents.ts`, `packages/server/src/services/matchEvent.service.ts:71`.

El PUT valida que la formación de la URL pertenezca al usuario, pero luego actualiza el evento solo por `eventId`. No comprueba que ese evento pertenezca a esa formación. Un usuario autenticado con una formación propia y el identificador de un evento ajeno podría modificarlo. La lectura y el borrado sí incluyen la formación en su alcance.

Corregir la consulta de modificación para incluir formación y propiedad; responder 404 ante discrepancias. Probar con dos usuarios, equipos y eventos distintos, comprobando que la operación cruzada no escribe nada.

### 2. Se pueden asociar jugadores ajenos a una formación — crítica

Archivo: `packages/server/src/services/formation.service.ts:68` y `:112`.

La creación y edición verifican el equipo, pero usan los `playerId` recibidos sin comprobar que todos pertenezcan a ese equipo. La FK solo exige que el jugador exista. Esto permite cruzar equipos, incluso de distintos propietarios, y la respuesta incluye datos de los jugadores asociados.

Validar todos los IDs contra `teamId`, rechazar duplicados y efectuar la escritura de manera atómica. Añadir pruebas de pertenencia tanto para POST como para PUT.

### 3. La API acepta ID tokens sin validar audiencia — alta

Archivos: `packages/client/src/hooks/useAuth.ts:43`, `packages/server/src/middleware/auth.ts:43`.

El cliente usa `getIdTokenClaims()` como credencial de API y el servidor verifica emisor y firma, pero omite `audience`. Un token emitido por el mismo tenant para otra aplicación no queda excluido por audiencia. La firma válida no demuestra que el token esté destinado a esta API.

Usar access tokens destinados a la API, solicitar la audiencia correspondiente y validarla junto con emisor, algoritmo y expiración. Ajustar la resolución del perfil: un access token puede no contener email o nombre. Referencia: [guía oficial de Auth0 para Express](https://developer.auth0.com/resources/guides/api/express/basic-authorization/typescript).

### 4. Editar una formación puede perder jugadores y calificaciones — alta

Archivo: `packages/server/src/services/formation.service.ts:99`.

Primero se ejecuta `deleteMany` de FormationPlayer y después la actualización con nuevas filas, fuera de una transacción conjunta. Si la segunda operación falla, se pierde la alineación anterior. Aun si sale bien, las filas nuevas no copian `rating`, por lo que las calificaciones desaparecen. Eventos y sustituciones pueden quedar asociados a jugadores que ya no integran la alineación.

Usar transacción y actualizar por jugador conservando metadatos; definir restricciones para cambios de plantel en partidos con eventos. Verificar rollback y conservación de notas.

### 5. Borrar un jugador elimina historial deportivo — alta

Archivo: `packages/server/prisma/schema.prisma`, relaciones con `onDelete: Cascade`.

La eliminación de un jugador borra sus participaciones, eventos, lesiones y sustituciones relacionadas. Cambian retrospectivamente las estadísticas y puede desaparecer un cambio que también afecta el cómputo de otro jugador. La confirmación actual solo pregunta por eliminar al jugador.

Introducir archivado o baja del plantel conservando el historial. A futuro separar identidad del jugador de su pertenencia a un equipo y temporada.

### 6. Las migraciones versionadas no reproducen el esquema actual — alta

Archivos: `packages/server/prisma/schema.prisma`, `packages/server/prisma/migrations`, `.gitignore`.

El esquema contiene FixtureEntry, Injury, TrainingSession, TrainingStage, ExerciseTemplate y fixtureImage, pero no aparecen en las migraciones disponibles. Aplicar exclusivamente ese historial no crea todos los recursos que utiliza la aplicación. Además, `.gitignore` ignora `prisma/migrations/`, aunque varias migraciones antiguas ya están versionadas.

Reconciliar historial y esquema sin resetear datos existentes; versionar las migraciones faltantes, corregir el ignore y verificar instalación desde una base vacía y actualización de una base con datos. Incorporar un comando de despliegue con migraciones y generación del cliente Prisma.

## Exactitud del modelo futbolístico

### 7. Planificar una formación ya genera participación estadística — alta

Archivos: `packages/server/src/services/stats.service.ts`, `packages/server/src/services/insights.service.ts`.

Se recorren todas las formaciones y se asignan 90 minutos a los titulares sin sustitución. No existe estado que distinga borrador, planificación, partido en curso y finalizado. Una alineación del próximo fin de semana puede sumar una aparición y 90 minutos hoy.

Crear una entidad de partido con estado y contabilizar solo participaciones confirmadas. Permitir guardar borradores incompletos.

### 8. Fixture y formación duplican el partido

Ambos guardan rival, fecha y resultado, sin relación entre sí. Cargar un resultado en fixture no alimenta por sí mismo las estadísticas de las formaciones. Las divergencias son inevitables si el usuario mantiene dos registros manualmente.

Modelo sugerido: Team → Season → Competition/Match; Match → Lineup, MatchEvent, Substitution y PlayerAppearance. Una formación táctica reutilizable puede existir independientemente del partido. La migración debe conservar los registros existentes y resolver asociaciones dudosas de manera explícita.

### 9. La localía no está modelada donde se calculan resultados

La IA trata `scoreHome` como goles propios, mientras la interfaz muestra campos de goles local/visitante. Formation no tiene localía, aunque FixtureEntry sí la guarda como texto. En un partido de visitante, interpretar local como propio puede invertir victoria y derrota.

Elegir una convención única: `goalsFor/goalsAgainst`, o marcador local/visitante más `homeAway`. Aplicarla a interfaz, exportación, estadísticas e IA.

### 10. Minutos, cambios y expulsiones necesitan una sola regla — alta

Archivos: `stats.service.ts`, `insights.service.ts`, `substitution.service.ts`.

Se permiten cambios hasta el minuto 120, pero los cálculos asumen duración 90. Un suplente que entra en el 100 obtiene un valor negativo y termina sin participación contabilizada; un titular puede recibir más de 90 sin que exista duración del partido. Las expulsiones no acortan minutos. Los minutos de FormationPlayer tampoco son la fuente que usan estos cálculos.

El servicio de cambios exige que quien sale sea titular original, así que no permite sacar a un suplente que ingresó. Tampoco impide que el mismo titular salga más de una vez. La comprobación de ingreso previo no está respaldada por una restricción que evite carreras entre solicitudes.

Crear un cálculo compartido de intervalos de participación, con duración del partido, secuencia de cambios, expulsiones y reglas de reingreso configurables. Usarlo en estadísticas, IA y PDF.

### 11. Las reglas de convocatorias están rígidas y parcialmente validadas

La interfaz exige 11 titulares y 6–12 suplentes: no permite guardar un once sin banco o una idea a medio armar. El servidor exige total 17–23 y máximo 12 suplentes, pero no valida exactamente 11 titulares. Tampoco valida sistemáticamente slots únicos, duplicación de jugadores, pertenencia, límites de coordenadas y todos los tipos de metadatos.

Separar borrador de convocatoria confirmada. Configurar modalidad, cantidad de titulares, banco y duración por equipo o competencia. Centralizar reglas que compartan cliente y servidor.

### 12. Lesiones: fecha estimada y alta efectiva están mezcladas

`recoveryDate` determina si una lesión está activa. Si se carga una recuperación futura como estimación, la lógica de IA la considera recuperada por no ser null. El PUT transforma una recuperación vacía en undefined, impidiendo limpiarla explícitamente.

Separar fecha estimada, alta real y disponibilidad deportiva. Definir estados como lesionado, recuperación y disponible, y permitir corregir el alta. Añadir avisos al convocar jugadores no disponibles sin asumir restricciones médicas automáticas.

## Interfaz, edición y estados

### 13. Formularios de equipos y jugadores no sincronizan las props — alta

Archivos: `packages/client/src/components/teams/TeamForm.tsx:13`, `packages/client/src/components/players/PlayerForm.tsx:27`.

Los valores iniciales se usan solo en `useState`. Los padres mantienen montados los formularios y cambian qué entidad se edita. Abrir edición después del primer render puede mostrar campos vacíos o datos de una edición anterior. También puede persistir un borrador cancelado.

Reinicializar al abrir o cambiar de entidad, o montar el formulario con una clave de identidad. Probar crear → cancelar → editar A → editar B.

### 14. No se puede limpiar el dorsal de un jugador

Archivo: `packages/server/src/routes/players.ts:131`.

La interfaz envía null si se deja vacío, pero el PUT calcula `Number(null)`, que es 0, y lo rechaza por rango. El POST sí acepta ausencia de dorsal. Diferenciar null de número y unificar el contrato.

### 15. Un entrenamiento puede inicializarse con la sesión anterior — alta

Archivo: `packages/client/src/pages/TrainingSessionDetail.tsx:59`.

El store conserva `currentSession`. Al entrar a otra sesión, la inicialización local acepta cualquier sesión no nula y marca `initializedRef`, sin comprobar `currentSession.id === id`. Puede fijar datos del entrenamiento anterior antes de que termine el fetch. Cambiar el parámetro de ruta tampoco reinicia expresamente esa referencia.

Sincronizar por identidad, limpiar el recurso previo y descartar respuestas obsoletas. Probar navegar de A a B con red lenta y verificar que guardar B no copie diagramas de A.

### 16. Guardar un campo desmonta el editor de entrenamientos

El store usa el mismo `isLoading` para cargar y para cada mutación. La página devuelve solo un spinner cuando es true. Un guardado al perder foco desmonta el contenido, incluido FieldEditor, y puede interrumpir la siguiente interacción y perder su historial local de deshacer.

Separar carga inicial, guardado por campo y mutaciones. Mantener el formulario visible, mostrar estado guardando/guardado/error y conservar posibilidad de reintento. Algunas acciones absorben errores en el store y el padre cierra o limpia formularios como si hubieran terminado bien.

### 17. Proteger trabajo sin guardar

Se registra dirty de diagramas, pero no se encontró bloqueo de navegación ni recuperación de borrador. Las formaciones tampoco tienen protección de salida. Añadir borrador local por usuario y recurso, aviso al salir y recuperación tras recarga. Definir una experiencia consistente entre guardado por blur, manual y automático.

### 18. Los stores globales necesitan alcance e identidad

Players, currentFormation, currentSession y otros datos no están particionados por equipo o usuario. Los fetch no cancelan solicitudes anteriores ni rechazan respuestas desactualizadas; muchos conservan el dato anterior al fallar. Logout limpia autenticación, pero no todos los stores del dominio.

Particionar caché por recurso/usuario, limpiar al cerrar sesión y controlar concurrencia. Una solución de caché de servidor es una opción, aunque se puede resolver con Zustand y convenciones claras sin cambiar de biblioteca.

### 19. Autenticación: renovación y recuperación incompletas

El ID token se copia a localStorage, no se pide un access token vigente por operación y no hay recuperación central de 401. Si falla la obtención inicial, `syncedRef` ya está marcado y ProtectedRoute puede quedar esperando un token sin ofrecer reintento. `useAuth` se usa desde varios componentes y cada instancia tiene su propia referencia de sincronización.

Centralizar la inicialización y obtención de credenciales, definir errores y reintento, renovar mediante el SDK y eliminar duplicación de estado. Revisar almacenamiento del token según el despliegue y el modelo de amenazas.

### 20. Editor de entrenamientos orientado al mouse

Archivos: `FieldCanvas.tsx`, `FieldEditor.tsx`.

Las interacciones principales usan onMouseDown, onMouseMove y onMouseUp, sin handlers equivalentes de pointer/touch. Esto deja sin resolver el arrastre táctil de forma robusta. Migrar a Pointer Events, captura de puntero y controles accesibles; validar en teléfono y tablet reales.

### 21. Accesibilidad y errores recuperables

El Modal común cierra con Escape y bloquea scroll, pero carece de semántica de diálogo, confinamiento y restauración de foco. Hay tarjetas navegables mediante div con onClick. Revisar navegación por teclado, labels, anuncios de error y foco del menú móvil.

Unificar mensajes de errores: varios stores muestran el mensaje genérico de Axios o solo registran en consola; la carga fallida puede parecer ausencia de datos. Añadir reintento y mantener visible la entrada que falló. Incorporar un límite de errores de React para fallas inesperadas.

### 22. Fechas y documentos

Varias fechas se guardan como UTC a medianoche y se muestran con `toLocaleDateString('es-AR')`. En UTC−3, una fecha sin hora puede aparecer el día anterior. Diferenciar fechas de calendario de instantes con hora y centralizar formato.

El PDF ya existe: mejorar salto de línea de nombres/rivales largos, soporte tipográfico, pruebas con muchas filas y aviso si falla la captura de cancha, que hoy se omite silenciosamente. Mantener fechas y minutos coherentes con las otras vistas.

## Integración con IA

### 23. El rol assistant se envía sin traducir a Gemini — alta

Archivo: `packages/server/src/config/llm.ts:77`.

El historial interno usa `user | assistant`, y se envía ese rol literalmente al proveedor. Gemini requiere `user | model`. La primera consulta sin historial puede funcionar y una continuación con una respuesta previa fallar. Traducir assistant a model en el adaptador. Referencia: [Content de la API de Gemini](https://ai.google.dev/api/generate-content#Content).

### 24. El historial puede invalidar la siguiente pregunta

El servidor limita cada mensaje histórico a 1.000 caracteres, pero la respuesta de IA puede ser mucho más extensa. El cliente reenvía esa respuesta completa. Una respuesta válida puede provocar un 400 al continuar. Unificar presupuestos de historial, recortar con criterio o resumir en servidor y probar respuestas largas.

### 25. Contexto incompleto y antigüedad mal seleccionada

`buildTeamContext` ordena formaciones por fecha de creación ascendente; `renderTeamContext` toma las primeras 50. Con más partidos, el detalle disponible corresponde a los más antiguos. Además, se usa fecha de creación en lugar de `matchDate`, y el listado de jugadores se deriva de participaciones: un plantel cargado sin formaciones puede describirse como sin jugadores.

Consultar plantel explícitamente, filtrar por temporada y fecha del partido, priorizar el período consultado y avisar qué muestra se utilizó. No cargar todos los datos para después recortar solo una parte del texto.

### 26. El prompt no garantiza ausencia de invenciones

Los comentarios del código afirman cero fabricación por construcción, pero instrucciones y agregados no garantizan que un modelo reproduzca cifras correctamente. Calcular rankings, comparaciones y muestras con código, proporcionar IDs de partidos y validar salidas estructuradas cuando corresponda. Evaluar casos sin datos, muestra pequeña, contradicciones e instrucciones insertadas en nombres o preguntas.

### 27. Costos, disponibilidad y minimización de datos

No se encontraron cuotas por usuario ni timeout de Axios para Gemini; el rate limit de JWKS protege obtención de claves, no consultas de IA. Definir timeout, cancelación, límites, métricas de latencia y consumo y caché de agregados. El historial local crece sin una política explícita de retención.

El aviso de proveedor externo es una buena base, pero el contexto incluye nombres y detalles de lesiones. Enviar solo información necesaria para la consulta, excluir notas sensibles por defecto y ofrecer controles de historial y borrado. El mensaje de configuración debe dirigirse al usuario final sin pedirle configurar una API key del servidor.

## Backend, rendimiento y operación

### 28. Validación desigual y contratos duplicados

Introducir esquemas de entrada comunes para creación y actualización: strings vacíos y largos, enums, UUID, fechas válidas, marcador completo, enteros y rangos, coordenadas, diagramas e IDs únicos. TypeScript no valida JSON recibido. Hoy el PATCH de marcador puede dejar solo un lado informado aunque el POST/PUT exigen ambos.

`reorderStages` comprueba pertenencia y longitud, pero permite IDs duplicados que omiten otra etapa. El validador de diagramas solo comprueba array de items, sin validar cada objeto ni IDs únicos. Las plantillas aceptan un diagrama arbitrario.

Tipos de dominio y payloads se repiten entre cliente y servidor; conviene un paquete de contratos o generación desde OpenAPI. Evitar any en payloads importantes. Mapear errores de dominio y Prisma a respuestas estables, sin depender de fragmentos de texto en inglés.

### 29. Muchos PrismaClient y escrituras de perfil por solicitud

Hay instancias separadas en servicios y rutas. Centralizar un PrismaClient y el cierre ordenado reduce dispersión y riesgo de multiplicación de pools. El middleware busca y puede actualizar el perfil del usuario en cada solicitud. Resolver identidad sin reescribir el perfil constantemente; manejar creación concurrente mediante operación apropiada y evitar email vacío como valor único compartido.

### 30. Listados y agregaciones sin límites

No se encontró paginación; las estadísticas y la IA cargan formaciones, jugadores y eventos completos. Añadir límites y filtros por temporada, consultas con select, agregados y caché según medición. Evaluar índices compuestos como equipo/fecha del partido cuando las consultas lo justifiquen.

El bundle principal requiere división por rutas: estadísticas/gráficos, constructor táctico, entrenamientos y carga de PDF bajo demanda. La landing tiene lazy load, pero la aplicación principal importa las demás páginas de forma directa.

### 31. Subida de imágenes de fixture

Se serializa el archivo completo a base64 en JSON y se guarda en Team. Express usa su límite JSON predeterminado de 100 kB, por lo que imágenes normales pueden superar el límite; base64 además aumenta tamaño. El callback asíncrono de FileReader no tiene un manejo de rechazo que restablezca siempre `isUploading`.

Usar almacenamiento de archivos con límites y validación, o compresión y un límite explícito acotado para el MVP. Manejar errores en el callback y ofrecer reintento. Referencia: [express.json](https://expressjs.com/en/4x/api/express.html#express.json).

La generación de vuelta del fixture realiza varios POST independientes: un fallo deja una creación parcial y un reintento puede duplicar encuentros. Hacerla atómica o idempotente en el servidor.

### 32. Falta una base operativa reproducible

Agregar README con requisitos, variables, Auth0, base de datos, migraciones, seed, arranque, pruebas y despliegue. Ya hay `.env.example`; documentar qué configuración es pública y cuál del servidor. Definir versiones de Node/npm y comandos de validación.

Agregar CI con instalación reproducible, generación Prisma, build, pruebas y validación de migraciones en PostgreSQL temporal. Incorporar pruebas de integración del backend y unas pocas de extremo a extremo de alto valor.

Documentar proxy `/api` y fallback de SPA en producción: el proxy de Vite solo resuelve desarrollo. Incorporar logs estructurados, correlación de errores, readiness con base de datos, cierre ordenado y una política de backups con restauración comprobada. No se puede inferir desde este repositorio que tales mecanismos existan o falten en un despliegue externo.

Revisar artefactos de configuración generados/versionados, como `vite.config.js` y `tsconfig.node.tsbuildinfo`, para evitar fuentes de configuración divergentes. Actualizar la especificación de entrenamientos: aún describe un único `{items}`, mientras el código usa `{diagrams:[...]}`.

## Funcionalidades que agregaría

Orden propuesto según dependencia y utilidad para el flujo actual; son propuestas de producto, no defectos.

| Prioridad | Incorporación | Valor concreto |
|---|---|---|
| Alta | Temporadas, competiciones y partido unificado | Conecta fixture, convocatoria, resultado y estadísticas sin doble carga. |
| Alta | Disponibilidad y asistencia | Permite saber con quién contar para la práctica y el partido. |
| Alta | Importación de plantel desde CSV y exportación de datos | Reduce la carga inicial y permite recuperar información fuera de la aplicación. |
| Alta | Duplicar formación y entrenamiento; borradores | Reutiliza trabajo semanal y permite preparar ideas incompletas. |
| Alta | Calendario conjunto | Próximos partidos y prácticas con horario, lugar y estado. |
| Alta | Panel del próximo compromiso | Próximo rival, jugadores disponibles, convocatoria pendiente y última práctica en una sola vista. |
| Media | Cuerpo técnico y permisos | Propietario, entrenador, ayudante y lector con invitaciones por equipo. Requiere resolver primero autorización. |
| Media | Historial individual | Posiciones alternativas, pierna hábil, participaciones, observaciones y evolución por temporada. |
| Media | Biblioteca de ejercicios completa | Etiquetas, objetivo, duración, cantidad de jugadores, materiales, edición y duplicación. Ya existen plantillas de diagramas. |
| Media | Planificación semanal de entrenamientos | Etapas con duración y objetivo, ejercicios por etapa y relación opcional con equipo. |
| Media | Estadísticas por contexto | Por 90 minutos, titular/suplente, rival, esquema y período; siempre con tamaño de muestra. |
| Media | Convocatorias con confirmación | Ya hay texto de citación; sumar enlace con permiso limitado y respuesta de disponibilidad. |
| Media | Exportación de entrenamientos y reportes de temporada | Complementa el PDF actual de formación. |
| Posterior | Video y análisis de rival | Clips con marcas de tiempo y notas vinculadas a un partido. |
| Posterior | PWA, recuperación sin conexión y sincronización | Facilita uso en cancha, después de definir conflictos y guardado confiable. |
| Posterior | Comparador de alternativas tácticas | Combina disponibilidad y datos validados; muestra criterios y permite decisión manual. |

Antes de ampliar el alcance, elegir el usuario principal: DT de fútbol amateur, academia o club con categorías. Esa decisión define duración, modalidad, banco, permisos y profundidad de estadísticas. El esquema actual presupone principalmente fútbol de 11.

## Secuencia de trabajo recomendada

1. **Confiabilidad y seguridad.** Cerrar autorización de eventos y jugadores; corregir tokens, transacción y conservación de ratings; reconciliar migraciones; añadir pruebas de regresión del servidor.
2. **Operación diaria.** Corregir formularios, identidad de sesiones, expiración, errores, guardados y editor táctil; proteger borradores y cerrar sesión limpiando los datos de dominio.
3. **Dominio y estadísticas.** Unificar partido y fixture, introducir temporada, estado, localía y duración; calcular participaciones una sola vez y separar lesiones previstas de altas reales.
4. **Valor de producto.** Importar plantel, duplicar trabajo, asistencia/disponibilidad, calendario y biblioteca de ejercicios. Después, cuerpo técnico, reportes e IA más verificable.

Cada bloque debe cerrar con criterios de aceptación concretos: dos usuarios no pueden cruzar recursos; un guardado fallido conserva la versión anterior; editar no borra calificaciones; una formación futura no suma minutos; un cambio en prórroga se calcula bien; navegar entre sesiones no mezcla datos; continuar una conversación larga funciona.

No recomendaría una reescritura ni separar microservicios. La inversión con mejor retorno para este código es consolidar sus reglas, conectar los módulos existentes y automatizar comprobaciones de los flujos críticos.
