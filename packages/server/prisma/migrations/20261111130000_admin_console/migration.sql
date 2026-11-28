ALTER TABLE "User" ADD COLUMN "lastSeenAt" TIMESTAMP(3);
CREATE INDEX "User_lastSeenAt_idx" ON "User"("lastSeenAt");

CREATE TABLE "AdminPlanChange" (
  "id" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "previousPlan" "AccountPlan" NOT NULL,
  "nextPlan" "AccountPlan" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminPlanChange_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AdminPlanChange_targetId_createdAt_idx" ON "AdminPlanChange"("targetId", "createdAt");
