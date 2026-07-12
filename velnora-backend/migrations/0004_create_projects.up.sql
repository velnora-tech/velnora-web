-- 0004_create_projects.up.sql
CREATE TABLE IF NOT EXISTS projects (
  id BIGSERIAL PRIMARY KEY,
  client_id BIGINT REFERENCES clients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phase TEXT NOT NULL CHECK (phase IN ('onboarding','strategy','execution','reporting')) DEFAULT 'onboarding',
  status TEXT NOT NULL CHECK (status IN ('active','completed')) DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
