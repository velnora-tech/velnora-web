-- 0017_add_discount_type.down.sql

ALTER TABLE services DROP COLUMN IF EXISTS discount_type;
ALTER TABLE services DROP COLUMN IF EXISTS discount_percent;
