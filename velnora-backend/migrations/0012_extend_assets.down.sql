-- 0012_extend_assets.down.sql
ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_category_check;
ALTER TABLE assets DROP COLUMN IF EXISTS parent_id;
ALTER TABLE assets DROP COLUMN IF EXISTS version;
ALTER TABLE assets DROP COLUMN IF EXISTS category;
ALTER TABLE assets DROP COLUMN IF EXISTS preview_key;
ALTER TABLE assets DROP COLUMN IF EXISTS thumbnail_key;
ALTER TABLE assets DROP COLUMN IF EXISTS description;
ALTER TABLE assets DROP COLUMN IF EXISTS title;
