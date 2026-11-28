CREATE TABLE "TeamMember" (
  "id" TEXT PRIMARY KEY, "teamId" TEXT NOT NULL REFERENCES "Team"("id") ON DELETE CASCADE,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE, "role" TEXT NOT NULL DEFAULT 'VIEWER'
);
CREATE UNIQUE INDEX "TeamMember_teamId_userId_key" ON "TeamMember"("teamId", "userId");
CREATE INDEX "TeamMember_userId_idx" ON "TeamMember"("userId");
CREATE TABLE "TeamInvitation" (
  "id" TEXT PRIMARY KEY, "teamId" TEXT NOT NULL REFERENCES "Team"("id") ON DELETE CASCADE,
  "tokenHash" TEXT NOT NULL, "role" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "TeamInvitation_tokenHash_key" ON "TeamInvitation"("tokenHash");
CREATE TABLE "CallupResponse" (
  "id" TEXT PRIMARY KEY, "formationId" TEXT NOT NULL REFERENCES "Formation"("id") ON DELETE CASCADE,
  "playerId" TEXT NOT NULL REFERENCES "Player"("id") ON DELETE CASCADE,
  "tokenHash" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'PENDING', "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "CallupResponse_tokenHash_key" ON "CallupResponse"("tokenHash");
CREATE UNIQUE INDEX "CallupResponse_formationId_playerId_key" ON "CallupResponse"("formationId", "playerId");
