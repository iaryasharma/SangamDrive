-- Phase 3 finalize (mirrored from Supabase MCP migration phase3_finalize_models)

CREATE TYPE "connected_account_status" AS ENUM ('healthy', 'reconnect_required');

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "email" TEXT,
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "files" DROP CONSTRAINT IF EXISTS "files_connected_account_id_fkey";
DROP TABLE IF EXISTS "files";
DROP TABLE IF EXISTS "connected_accounts";

CREATE TABLE "connected_accounts" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "google_email" TEXT NOT NULL,
  "google_account_id" TEXT,
  "encrypted_access_token" TEXT NOT NULL,
  "encrypted_refresh_token" TEXT NOT NULL,
  "access_token_expires_at" TIMESTAMP(3) NOT NULL,
  "status" "connected_account_status" NOT NULL DEFAULT 'healthy',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "connected_accounts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "files" (
  "id" TEXT NOT NULL,
  "connected_account_id" TEXT NOT NULL,
  "google_file_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "size_bytes" BIGINT NOT NULL,
  "web_view_link" TEXT,
  "virtual_folder_id" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "connected_accounts_user_id_google_email_key" ON "connected_accounts"("user_id", "google_email");
CREATE INDEX "connected_accounts_user_id_idx" ON "connected_accounts"("user_id");
CREATE UNIQUE INDEX "files_connected_account_id_google_file_id_key" ON "files"("connected_account_id", "google_file_id");
CREATE INDEX "files_connected_account_id_idx" ON "files"("connected_account_id");
CREATE INDEX "files_virtual_folder_id_idx" ON "files"("virtual_folder_id");

ALTER TABLE "connected_accounts"
  ADD CONSTRAINT "connected_accounts_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "files"
  ADD CONSTRAINT "files_connected_account_id_fkey"
  FOREIGN KEY ("connected_account_id") REFERENCES "connected_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "connected_accounts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "files" ENABLE ROW LEVEL SECURITY;
