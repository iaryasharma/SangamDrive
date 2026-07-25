ALTER TABLE files ADD COLUMN IF NOT EXISTS google_parent_id text;
ALTER TABLE files ADD COLUMN IF NOT EXISTS is_folder boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS files_google_parent_id_idx ON files(google_parent_id);
CREATE INDEX IF NOT EXISTS files_connected_parent_idx ON files(connected_account_id, google_parent_id);
