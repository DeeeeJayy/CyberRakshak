CREATE TABLE "CommunityMedia" (
  "id" VARCHAR(36) NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityMedia_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommunityMedia_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "CommunityMedia_userId_createdAt_idx" ON "CommunityMedia"("userId", "createdAt");
ALTER TABLE "Post" ADD COLUMN "imageId" TEXT;
ALTER TABLE "Post" ADD COLUMN "imageAlt" VARCHAR(160);
CREATE UNIQUE INDEX "Post_imageId_key" ON "Post"("imageId");
ALTER TABLE "Post" ADD CONSTRAINT "Post_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "CommunityMedia"("id") ON DELETE SET NULL ON UPDATE CASCADE;
