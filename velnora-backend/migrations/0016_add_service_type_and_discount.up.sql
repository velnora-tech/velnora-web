-- 0016_add_service_type_and_discount.up.sql

ALTER TABLE services ADD COLUMN IF NOT EXISTS service_type TEXT DEFAULT 'other' CHECK (service_type IN ('branding', 'social', 'development', 'marketing', 'other'));
ALTER TABLE services ADD COLUMN IF NOT EXISTS discount_price NUMERIC DEFAULT 0;

-- Update existing records to logical service types
UPDATE services SET service_type = 'social' WHERE name IN ('Social Media Post', 'Carousel', 'Starter', 'Growth');
UPDATE services SET service_type = 'branding' WHERE name IN ('Logo Design', 'Business Card/Flyer');
UPDATE services SET service_type = 'marketing' WHERE name = 'Premium';
