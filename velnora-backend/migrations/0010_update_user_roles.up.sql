-- 0010_update_user_roles.up.sql
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('team', 'client', 'admin', 'employee'));
