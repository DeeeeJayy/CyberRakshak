CREATE TYPE "CommunityCaseType" AS ENUM ('REPORT', 'APPEAL');
CREATE TYPE "CommunityCaseStatus" AS ENUM ('OPEN', 'REVIEWED', 'DISMISSED', 'ACTIONED');

CREATE TABLE "CommunityCase" (
    "id" TEXT NOT NULL,
    "type" "CommunityCaseType" NOT NULL,
    "status" "CommunityCaseStatus" NOT NULL DEFAULT 'OPEN',
    "reason" VARCHAR(40) NOT NULL,
    "details" VARCHAR(1000),
    "decisionNote" VARCHAR(500),
    "reporterId" TEXT,
    "postId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CommunityCase_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CommunityCase_status_createdAt_idx" ON "CommunityCase"("status", "createdAt");
CREATE INDEX "CommunityCase_postId_type_idx" ON "CommunityCase"("postId", "type");
CREATE INDEX "CommunityCase_reporterId_postId_type_status_idx" ON "CommunityCase"("reporterId", "postId", "type", "status");
ALTER TABLE "CommunityCase" ADD CONSTRAINT "CommunityCase_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CommunityCase" ADD CONSTRAINT "CommunityCase_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
