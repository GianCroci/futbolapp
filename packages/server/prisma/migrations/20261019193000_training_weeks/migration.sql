CREATE TABLE "TrainingWeek" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "teamId" TEXT,
  "name" TEXT NOT NULL,
  "startDate" TIMESTAMP(3) NOT NULL,
  "objective" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TrainingWeek_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "TrainingSession" ADD COLUMN "weekId" TEXT;
CREATE INDEX "TrainingWeek_userId_startDate_idx" ON "TrainingWeek"("userId", "startDate");
CREATE INDEX "TrainingWeek_teamId_idx" ON "TrainingWeek"("teamId");
CREATE INDEX "TrainingSession_weekId_date_idx" ON "TrainingSession"("weekId", "date");
ALTER TABLE "TrainingWeek" ADD CONSTRAINT "TrainingWeek_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TrainingSession" ADD CONSTRAINT "TrainingSession_weekId_fkey" FOREIGN KEY ("weekId") REFERENCES "TrainingWeek"("id") ON DELETE SET NULL ON UPDATE CASCADE;
