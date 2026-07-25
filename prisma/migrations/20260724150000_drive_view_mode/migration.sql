-- Drive view mode: managed (SangamDrive folder only) vs full Drive.
CREATE TYPE "drive_view_mode" AS ENUM ('managed', 'full');

ALTER TABLE "users"
ADD COLUMN "drive_view_mode" "drive_view_mode" NOT NULL DEFAULT 'managed';
