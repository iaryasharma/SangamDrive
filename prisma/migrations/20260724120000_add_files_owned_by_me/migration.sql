-- AlterTable
ALTER TABLE "files" ADD COLUMN IF NOT EXISTS "owned_by_me" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "files_owned_by_me_idx" ON "files"("owned_by_me");
