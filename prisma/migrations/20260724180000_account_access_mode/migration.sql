-- Per-account OAuth access level (managed = drive.file, full = drive).
-- Existing rows were connected under full Drive scope before this change.
ALTER TABLE "connected_accounts"
  ADD COLUMN IF NOT EXISTS "access_mode" "drive_view_mode" NOT NULL DEFAULT 'managed';

UPDATE "connected_accounts" SET "access_mode" = 'full';
