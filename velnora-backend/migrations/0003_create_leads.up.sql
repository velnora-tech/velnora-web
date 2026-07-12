-- 0003_create_leads.up.sql
CREATE TABLE IF NOT EXISTS leads (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  company TEXT,
  status TEXT NOT NULL CHECK (status IN ('new','contacted','proposal','won','lost')) DEFAULT 'new',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
