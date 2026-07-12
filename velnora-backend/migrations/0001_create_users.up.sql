-- 0001_create_users.up.sql
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('team','client')),
  name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
