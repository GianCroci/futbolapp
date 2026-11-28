import { PGlite } from '@electric-sql/pglite';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
describe('migraciones en PostgreSQL embebido', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    const root = resolve('prisma/migrations');
    for (const migration of readdirSync(root, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort()) {
      if (migration === '20261019120000_workspace_foundation')
        await db.exec(
          `INSERT INTO "User" (id,"auth0Id",email,"updatedAt") VALUES ('u','auth0|u','u@example.test',now()); INSERT INTO "Team" (id,name,"userId","updatedAt") VALUES ('t','Equipo','u',now()); INSERT INTO "Player" (id,name,position,"teamId","updatedAt") VALUES ('p','Jugador','ARQUERO','t',now()); INSERT INTO "Formation" (id,name,"teamId","scoreHome","scoreAway","updatedAt") VALUES ('f','Partido','t',2,1,now()); INSERT INTO "FormationPlayer" (id,"formationId","playerId","positionX","positionY","slotPosition",rating) VALUES ('fp','f','p',50,5,'GK',8);`,
        );
      await db.exec(readFileSync(resolve(root, migration, 'migration.sql'), 'utf8'));
    }
  }, 30000);
  afterAll(async () => {
    await db?.close();
  });
  it('crea todos los módulos desde una base vacía', async () => {
    const { rows } = await db.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE schemaname='public'",
    );
    expect(rows.map((r) => r.tablename)).toEqual(
      expect.arrayContaining([
        'FixtureEntry',
        'Injury',
        'TrainingSession',
        'TrainingWeek',
        'TrainingStage',
        'ExerciseTemplate',
        'TrainingAttendance',
        'TeamMember',
        'TeamInvitation',
        'CallupResponse',
      ]),
    );
  });
  it('incorpora el plan Gratis a cuentas anteriores sin cambiar sus planteles', async () => {
    expect((await db.query(`SELECT plan FROM "User" WHERE id='u'`)).rows).toEqual([{ plan: 'FREE' }]);
    expect((await db.query(`SELECT id FROM "Team" WHERE "userId"='u'`)).rows).toEqual([{ id: 't' }]);
  });
  it('mantiene las reglas de actualización de relaciones alineadas con Prisma', async () => {
    const { rows } = await db.query<{ conname: string; confupdtype: string }>(
      "SELECT conname, confupdtype FROM pg_constraint WHERE contype='f' AND connamespace='public'::regnamespace",
    );
    expect(rows.length).toBeGreaterThan(12);
    expect(rows.filter((row) => row.confupdtype !== 'c')).toEqual([]);
  });
  it('conserva resultados y calificaciones anteriores', async () => {
    expect((await db.query('SELECT status FROM "Formation" WHERE id=\'f\'')).rows[0]).toEqual({
      status: 'PLAYED',
    });
    expect(
      (await db.query('SELECT rating FROM "FormationPlayer" WHERE id=\'fp\'')).rows[0],
    ).toEqual({ rating: 8 });
  });
  it('el archivado conserva participaciones', async () => {
    await db.exec('UPDATE "Player" SET "archivedAt"=now(),dorsal=NULL WHERE id=\'p\'');
    expect(
      (await db.query('SELECT id FROM "FormationPlayer" WHERE "playerId"=\'p\'')).rows,
    ).toHaveLength(1);
  });
  it('eliminar una semana conserva las cinco sesiones y sus etapas', async () => {
    await db.exec(`INSERT INTO "TrainingWeek" (id,"userId",name,"startDate","updatedAt") VALUES ('w','u','Semana 1','2026-10-19',now());
      INSERT INTO "TrainingSession" (id,"userId",name,date,"weekId","updatedAt") SELECT 'ws' || n,'u','Sesión ' || n,'2026-10-19'::timestamp + n * interval '1 day','w',now() FROM generate_series(1,5) n;
      INSERT INTO "TrainingStage" (id,"sessionId",name,"order","updatedAt") VALUES ('wstage','ws1','Rondo',0,now());
      DELETE FROM "TrainingWeek" WHERE id='w';`);
    expect(
      (
        await db.query(
          'SELECT id FROM "TrainingSession" WHERE id LIKE \'ws%\' AND "weekId" IS NULL',
        )
      ).rows,
    ).toHaveLength(5);
    expect(
      (await db.query('SELECT id FROM "TrainingStage" WHERE id=\'wstage\'')).rows,
    ).toHaveLength(1);
  });
  it('el vínculo con fixture es opcional y no sincroniza resultados', async () => {
    await db.exec(
      `INSERT INTO "FixtureEntry" (id,"teamId",opponent,"updatedAt") VALUES ('fx','t','Rival',now()); UPDATE "Formation" SET "fixtureEntryId"='fx' WHERE id='f'; UPDATE "FixtureEntry" SET "scoreHome"=0,"scoreAway"=3 WHERE id='fx';`,
    );
    expect(
      (await db.query('SELECT "scoreHome","scoreAway" FROM "Formation" WHERE id=\'f\'')).rows[0],
    ).toEqual({ scoreHome: 2, scoreAway: 1 });
    await db.exec('DELETE FROM "FixtureEntry" WHERE id=\'fx\'');
    expect(
      (await db.query('SELECT "fixtureEntryId" FROM "Formation" WHERE id=\'f\'')).rows[0],
    ).toEqual({ fixtureEntryId: null });
  });
});
