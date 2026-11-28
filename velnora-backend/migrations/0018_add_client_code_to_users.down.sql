-- 0018_add_client_code_to_users.down.sql
ALTER TABLE users DROP COLUMN IF EXISTS client_code;
