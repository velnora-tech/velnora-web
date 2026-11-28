-- 0012_extend_assets.up.sql
ALTER TABLE assets ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS thumbnail_key TEXT;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS preview_key TEXT;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS parent_id BIGINT REFERENCES assets(id) ON DELETE SET NULL;

-- Update existing records to ensure NOT NULL constraints don't fail
UPDATE assets SET title = filename WHERE title IS NULL;
UPDATE assets SET category = 'Brand Assets' WHERE category IS NULL;

ALTER TABLE assets ALTER COLUMN title SET NOT NULL;
ALTER TABLE assets ALTER COLUMN category SET NOT NULL;

-- Add check constraint for category
ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_category_check;
ALTER TABLE assets ADD CONSTRAINT assets_category_check CHECK (category IN ('Posters', 'Banners', 'Logos', 'Videos', 'Social Posts', 'Flyers', 'Brochures', 'Website Images', 'Brand Assets'));
