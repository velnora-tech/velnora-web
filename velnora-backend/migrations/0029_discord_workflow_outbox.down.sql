DROP TRIGGER IF EXISTS discord_asset_workflow ON assets;
DROP TRIGGER IF EXISTS discord_brief_workflow ON creative_requests;
DROP TRIGGER IF EXISTS discord_task_workflow ON tasks;
DROP TRIGGER IF EXISTS discord_project_workflow ON projects;
DROP FUNCTION IF EXISTS enqueue_discord_workflow_event();
DROP TABLE IF EXISTS discord_workflow_outbox;
