-- 0018_add_client_code_to_users.up.sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS client_code TEXT UNIQUE;

-- Populate client_code for all existing client users mathematically: A001, A002... B001 etc.
UPDATE users
SET client_code = chr(65 + ((id - 1) / 999)::integer) || lpad((((id - 1) % 999) + 1)::text, 3, '0')
WHERE role = 'client' AND client_code IS NULL;
