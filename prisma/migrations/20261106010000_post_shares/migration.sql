CREATE TABLE "PostShare" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PostShare_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PostShare_userId_postId_key" ON "PostShare"("userId", "postId");
CREATE INDEX "PostShare_postId_createdAt_idx" ON "PostShare"("postId", "createdAt");
CREATE INDEX "PostShare_userId_createdAt_idx" ON "PostShare"("userId", "createdAt");
ALTER TABLE "PostShare" ADD CONSTRAINT "PostShare_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PostShare" ADD CONSTRAINT "PostShare_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
