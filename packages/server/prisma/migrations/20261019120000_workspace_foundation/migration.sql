-- Reconcile modules previously installed using db push. Existing rows are preserved.
ALTER TABLE "Team" ADD COLUMN IF NOT EXISTS "fixtureImage" TEXT;
CREATE TABLE IF NOT EXISTS "FixtureEntry" (
  "id" TEXT PRIMARY KEY, "teamId" TEXT NOT NULL REFERENCES "Team"("id") ON DELETE CASCADE,
  "matchDay" INTEGER, "date" TEXT, "opponent" TEXT NOT NULL, "location" TEXT,
  "scoreHome" INTEGER, "scoreAway" INTEGER, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX IF NOT EXISTS "FixtureEntry_teamId_idx" ON "FixtureEntry"("teamId");
CREATE TABLE IF NOT EXISTS "Injury" (
  "id" TEXT PRIMARY KEY, "playerId" TEXT NOT NULL REFERENCES "Player"("id") ON DELETE CASCADE,
  "teamId" TEXT NOT NULL, "injuryType" TEXT NOT NULL, "incidentDate" TIMESTAMP(3) NOT NULL,
  "recoveryDate" TIMESTAMP(3), "notes" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX IF NOT EXISTS "Injury_teamId_idx" ON "Injury"("teamId");
CREATE INDEX IF NOT EXISTS "Injury_playerId_idx" ON "Injury"("playerId");
CREATE TABLE IF NOT EXISTS "TrainingSession" (
  "id" TEXT PRIMARY KEY, "userId" TEXT NOT NULL, "name" TEXT NOT NULL, "date" TIMESTAMP(3) NOT NULL,
  "generalNotes" TEXT, "diagram" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
ALTER TABLE "TrainingSession" ADD COLUMN IF NOT EXISTS "diagram" JSONB;
CREATE INDEX IF NOT EXISTS "TrainingSession_userId_idx" ON "TrainingSession"("userId");
CREATE TABLE IF NOT EXISTS "TrainingStage" (
  "id" TEXT PRIMARY KEY, "sessionId" TEXT NOT NULL REFERENCES "TrainingSession"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL, "order" INTEGER NOT NULL, "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX IF NOT EXISTS "TrainingStage_sessionId_idx" ON "TrainingStage"("sessionId");
CREATE TABLE IF NOT EXISTS "ExerciseTemplate" (
  "id" TEXT PRIMARY KEY, "userId" TEXT NOT NULL, "name" TEXT NOT NULL, "diagram" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX IF NOT EXISTS "ExerciseTemplate_userId_idx" ON "ExerciseTemplate"("userId");

ALTER TABLE "Team" ADD COLUMN "season" TEXT NOT NULL DEFAULT '2026', ADD COLUMN "competition" TEXT,
  ADD COLUMN "matchDuration" INTEGER NOT NULL DEFAULT 90, ADD COLUMN "starters" INTEGER NOT NULL DEFAULT 11, ADD COLUMN "maxSubs" INTEGER NOT NULL DEFAULT 12;
ALTER TABLE "Player" ADD COLUMN "archivedAt" TIMESTAMP(3), ADD COLUMN "availability" TEXT NOT NULL DEFAULT 'AVAILABLE',
  ADD COLUMN "preferredFoot" TEXT, ADD COLUMN "alternatePositions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], ADD COLUMN "notes" TEXT;
ALTER TABLE "Formation" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'DRAFT', ADD COLUMN "season" TEXT NOT NULL DEFAULT '2026',
  ADD COLUMN "location" TEXT NOT NULL DEFAULT 'LOCAL', ADD COLUMN "duration" INTEGER NOT NULL DEFAULT 90,
  ADD COLUMN "fixtureEntryId" TEXT REFERENCES "FixtureEntry"("id") ON DELETE SET NULL, ADD COLUMN "videoUrl" TEXT, ADD COLUMN "videoNotes" TEXT;
-- Completed legacy matches remain in statistics; empty/future plans do not gain minutes.
UPDATE "Formation" SET "status" = 'PLAYED' WHERE "scoreHome" IS NOT NULL AND "scoreAway" IS NOT NULL;
CREATE INDEX "Formation_teamId_matchDate_idx" ON "Formation"("teamId", "matchDate");
ALTER TABLE "Injury" ADD COLUMN "expectedRecoveryDate" TIMESTAMP(3);
ALTER TABLE "TrainingSession" ADD COLUMN "teamId" TEXT REFERENCES "Team"("id") ON DELETE SET NULL, ADD COLUMN "objective" TEXT, ADD COLUMN "location" TEXT;
ALTER TABLE "TrainingStage" ADD COLUMN "duration" INTEGER NOT NULL DEFAULT 15, ADD COLUMN "objective" TEXT;
ALTER TABLE "ExerciseTemplate" ADD COLUMN "objective" TEXT, ADD COLUMN "duration" INTEGER NOT NULL DEFAULT 15,
  ADD COLUMN "playerCount" INTEGER, ADD COLUMN "materials" TEXT, ADD COLUMN "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
CREATE TABLE "TrainingAttendance" (
  "id" TEXT PRIMARY KEY, "sessionId" TEXT NOT NULL REFERENCES "TrainingSession"("id") ON DELETE CASCADE,
  "playerId" TEXT NOT NULL REFERENCES "Player"("id") ON DELETE CASCADE, "status" TEXT NOT NULL DEFAULT 'PENDING'
);
CREATE UNIQUE INDEX "TrainingAttendance_sessionId_playerId_key" ON "TrainingAttendance"("sessionId", "playerId");
CREATE INDEX "TrainingAttendance_playerId_idx" ON "TrainingAttendance"("playerId");
