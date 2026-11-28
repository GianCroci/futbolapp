# Semanas de trabajo

En Entrenamientos, **Crear semana** permite definir un nombre (por ejemplo, “Semana 1”), inicio y objetivo opcional. La semana puede ser personal o pertenecer a un equipo; los miembros mantienen sus permisos de lectura o edición.

Seleccioná la tarjeta de una semana y usá **Planificar entrenamiento**. La nueva sesión queda asociada a esa semana y su equipo. Se propone el primer día libre de los siete días a partir del inicio; la fecha sigue siendo editable. Podés crear cinco sesiones o la cantidad que necesites. Al volver desde una sesión, se abre su semana.

El selector de semana en cada sesión permite incorporar entrenamientos existentes, moverlos a otra semana del mismo equipo o dejarlos en **Sin semana**. Cambiar el equipo de una sesión desvincula su semana anterior. El equipo de una semana existente permanece fijo para evitar exponer sus sesiones a otro equipo.

Eliminar una semana elimina solo la agrupación: las sesiones, etapas, diagramas y asistencia se conservan. Los entrenamientos anteriores a esta funcionalidad quedan sin semana hasta que los agrupes.

Migración aplicada: `20261019193000_training_weeks`. Agrega `TrainingWeek` y una relación opcional `TrainingSession.weekId` con eliminación `SET NULL`. El filtro de sesiones por semana se aplica en el servidor antes de paginar y mantiene los permisos de acceso. Dentro de cada semana las sesiones se ordenan por fecha ascendente.
