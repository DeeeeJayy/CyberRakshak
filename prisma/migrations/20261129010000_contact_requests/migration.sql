CREATE TYPE "ContactRequestStatus" AS ENUM ('OPEN', 'CONTACTED', 'RESOLVED');

CREATE TABLE "ContactRequest" (
  "id" TEXT NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "email" VARCHAR(255) NOT NULL,
  "phone" VARCHAR(30),
  "topic" VARCHAR(80) NOT NULL,
  "message" VARCHAR(3000) NOT NULL,
  "status" "ContactRequestStatus" NOT NULL DEFAULT 'OPEN',
  "userId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ContactRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ContactRequest_status_createdAt_idx" ON "ContactRequest"("status", "createdAt");
CREATE INDEX "ContactRequest_email_createdAt_idx" ON "ContactRequest"("email", "createdAt");
