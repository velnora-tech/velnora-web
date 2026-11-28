-- 0017_add_discount_type.up.sql

ALTER TABLE services ADD COLUMN IF NOT EXISTS discount_type TEXT DEFAULT 'flat' CHECK (discount_type IN ('flat', 'percent'));
ALTER TABLE services ADD COLUMN IF NOT EXISTS discount_percent NUMERIC DEFAULT 0;
