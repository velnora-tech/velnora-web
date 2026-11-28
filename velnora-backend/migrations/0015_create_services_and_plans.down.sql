-- 0015_create_services_and_plans.down.sql

DROP TABLE IF EXISTS services;

ALTER TABLE leads DROP COLUMN IF EXISTS budget;
ALTER TABLE leads DROP COLUMN IF EXISTS message;
