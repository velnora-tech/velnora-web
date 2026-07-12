-- 0005_create_tasks.up.sql
CREATE TABLE IF NOT EXISTS tasks (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('todo','in_progress','done')) DEFAULT 'todo',
  assignee_id BIGINT,
  due_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
