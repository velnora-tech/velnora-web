CREATE TABLE discord_workflow_outbox (
    id BIGSERIAL PRIMARY KEY,
    entity TEXT NOT NULL,
    entity_id BIGINT NOT NULL,
    project_id BIGINT,
    action TEXT NOT NULL,
    before_state JSONB NOT NULL,
    after_state JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    available_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    attempts INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX discord_workflow_outbox_ready ON discord_workflow_outbox (available_at, id);

CREATE FUNCTION enqueue_discord_workflow_event() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    before_row JSONB := '{}'::jsonb;
    after_row JSONB := '{}'::jsonb;
    subject JSONB;
    fields TEXT[];
    before_fields JSONB;
    after_fields JSONB;
    event_project BIGINT;
BEGIN
    IF current_setting('velnora.discord_workflow', true) IS DISTINCT FROM 'on' THEN
        RETURN NULL;
    END IF;

    IF TG_OP <> 'INSERT' THEN before_row := to_jsonb(OLD); END IF;
    IF TG_OP <> 'DELETE' THEN after_row := to_jsonb(NEW); END IF;
    subject := CASE WHEN TG_OP = 'DELETE' THEN before_row ELSE after_row END;

    CASE TG_TABLE_NAME
        WHEN 'projects' THEN
            fields := ARRAY['phase', 'verification_phase', 'status', 'assigned_to', 'delivery_date'];
            event_project := (subject->>'id')::bigint;
        WHEN 'tasks' THEN
            fields := ARRAY['status', 'assignee_id', 'due_date'];
            event_project := (subject->>'project_id')::bigint;
        WHEN 'creative_requests' THEN
            fields := ARRAY['status', 'progress', 'assigned_to', 'deadline', 'expected_delivery'];
            event_project := (subject->>'project_id')::bigint;
        WHEN 'assets' THEN
            fields := ARRAY['status'];
            event_project := (subject->>'project_id')::bigint;
    END CASE;

    SELECT COALESCE(jsonb_object_agg(field, before_row->field) FILTER (WHERE before_row ? field), '{}'::jsonb),
           COALESCE(jsonb_object_agg(field, after_row->field) FILTER (WHERE after_row ? field), '{}'::jsonb)
    INTO before_fields, after_fields
    FROM unnest(fields) AS selected(field)
    WHERE TG_OP <> 'UPDATE' OR before_row->field IS DISTINCT FROM after_row->field;

    IF TG_OP <> 'UPDATE' OR after_fields <> '{}'::jsonb THEN
        INSERT INTO discord_workflow_outbox (entity, entity_id, project_id, action, before_state, after_state)
        VALUES (TG_TABLE_NAME, (subject->>'id')::bigint, event_project, lower(TG_OP), before_fields, after_fields);
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER discord_project_workflow AFTER INSERT OR UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION enqueue_discord_workflow_event();
CREATE TRIGGER discord_task_workflow AFTER INSERT OR UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION enqueue_discord_workflow_event();
CREATE TRIGGER discord_brief_workflow AFTER INSERT OR UPDATE OR DELETE ON creative_requests
    FOR EACH ROW EXECUTE FUNCTION enqueue_discord_workflow_event();
CREATE TRIGGER discord_asset_workflow AFTER UPDATE OF status ON assets
    FOR EACH ROW EXECUTE FUNCTION enqueue_discord_workflow_event();
