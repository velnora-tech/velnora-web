-- 0016_add_service_type_and_discount.down.sql

ALTER TABLE services DROP COLUMN IF EXISTS service_type;
ALTER TABLE services DROP COLUMN IF EXISTS discount_price;
