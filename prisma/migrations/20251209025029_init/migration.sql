-- CreateTable
CREATE TABLE "FacilitatorCheck" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "facilitatorAddr" TEXT NOT NULL,
    "rpcUrl" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "balanceWei" TEXT,
    "balanceAvax" REAL,
    "latencyMs" INTEGER,
    "errorMessage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ErrorInterpretation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rawErrorJson" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "recommendedActions" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SetupValidation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rpcUrl" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "facilitatorAddr" TEXT NOT NULL,
    "agentAddr" TEXT,
    "usesErc4337" BOOLEAN NOT NULL,
    "isValid" BOOLEAN NOT NULL,
    "issues" TEXT NOT NULL,
    "warnings" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "AgentTrustCache" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "agentAddr" TEXT NOT NULL,
    "avgRating" REAL NOT NULL,
    "totalJobs" INTEGER NOT NULL,
    "totalVolumeUsd" REAL NOT NULL,
    "lastFeedbackAt" DATETIME,
    "cachedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "FacilitatorCheck_facilitatorAddr_idx" ON "FacilitatorCheck"("facilitatorAddr");

-- CreateIndex
CREATE INDEX "FacilitatorCheck_createdAt_idx" ON "FacilitatorCheck"("createdAt");

-- CreateIndex
CREATE INDEX "ErrorInterpretation_category_idx" ON "ErrorInterpretation"("category");

-- CreateIndex
CREATE INDEX "ErrorInterpretation_createdAt_idx" ON "ErrorInterpretation"("createdAt");

-- CreateIndex
CREATE INDEX "SetupValidation_facilitatorAddr_idx" ON "SetupValidation"("facilitatorAddr");

-- CreateIndex
CREATE INDEX "SetupValidation_createdAt_idx" ON "SetupValidation"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AgentTrustCache_agentAddr_key" ON "AgentTrustCache"("agentAddr");

-- CreateIndex
CREATE INDEX "AgentTrustCache_agentAddr_idx" ON "AgentTrustCache"("agentAddr");
