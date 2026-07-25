-- Add Google Drive thumbnail URL for Drive-like previews
ALTER TABLE files ADD COLUMN IF NOT EXISTS thumbnail_url text;
