-- 9Drive-style gateway: cache root folder id + virtual folders
ALTER TABLE connected_accounts
  ADD COLUMN IF NOT EXISTS google_root_folder_id text;

CREATE TABLE IF NOT EXISTS virtual_folders (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  parent_id text REFERENCES virtual_folders(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS virtual_folders_user_id_idx ON virtual_folders(user_id);
CREATE INDEX IF NOT EXISTS virtual_folders_parent_id_idx ON virtual_folders(parent_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'files_virtual_folder_id_fkey'
  ) THEN
    ALTER TABLE files
      ADD CONSTRAINT files_virtual_folder_id_fkey
      FOREIGN KEY (virtual_folder_id) REFERENCES virtual_folders(id) ON DELETE SET NULL;
  END IF;
END $$;

ALTER TABLE virtual_folders ENABLE ROW LEVEL SECURITY;
