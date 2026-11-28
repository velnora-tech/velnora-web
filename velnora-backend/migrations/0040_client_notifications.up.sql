CREATE TABLE client_notifications (
    id BIGSERIAL PRIMARY KEY,
    client_id BIGINT NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE,
    brief_id BIGINT REFERENCES creative_requests(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    read_at TIMESTAMPTZ,
    CHECK ((project_id IS NULL) <> (brief_id IS NULL))
);

ALTER TABLE client_notifications ENABLE ROW LEVEL SECURITY;

CREATE INDEX client_notifications_feed_idx ON client_notifications (client_id, id DESC);

CREATE FUNCTION record_client_work_update() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    details TEXT[] := '{}';
    event_title TEXT;
    record_title TEXT;
BEGIN
    IF NEW.client_id IS NULL OR NEW.client_id <= 0 THEN
        RETURN NEW;
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status THEN
        details := array_append(details, 'Status: ' || replace(NEW.status, '_', ' '));
    END IF;

    IF TG_TABLE_NAME = 'projects' THEN
        event_title := 'Workspace updated';
        record_title := NEW.name;
        IF NEW.phase IS DISTINCT FROM OLD.phase THEN
            details := array_append(details, 'Phase: ' || replace(NEW.phase, '_', ' '));
        END IF;
        IF to_jsonb(NEW)->>'verification_phase' IS DISTINCT FROM to_jsonb(OLD)->>'verification_phase' THEN
            details := array_append(details, 'Verification phase: ' || (to_jsonb(NEW)->>'verification_phase'));
        END IF;
    ELSE
        event_title := 'Brief updated';
        record_title := NEW.title;
        IF NEW.progress IS DISTINCT FROM OLD.progress THEN
            details := array_append(details, format('Progress: %s%%', NEW.progress));
        END IF;
        IF NEW.phase_id IS DISTINCT FROM OLD.phase_id THEN
            details := array_append(details, (
                SELECT 'Phase: ' || label FROM assignment_phases WHERE id = NEW.phase_id
            ));
        END IF;
        IF NEW.design_approved_at IS DISTINCT FROM OLD.design_approved_at AND NEW.design_approved_at IS NOT NULL THEN
            details := array_append(details, 'Design approved');
        END IF;
    END IF;

    IF cardinality(array_remove(details, NULL)) > 0 THEN
        INSERT INTO client_notifications (client_id, project_id, brief_id, title, message)
        SELECT u.id,
               CASE WHEN TG_TABLE_NAME = 'projects' THEN NEW.id END,
               CASE WHEN TG_TABLE_NAME = 'creative_requests' THEN NEW.id END,
               event_title, record_title || ' · ' || array_to_string(details, ' · ')
        FROM users u
        WHERE u.id = NEW.client_id AND u.role = 'client' AND u.removed_at IS NULL;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER record_client_project_update
AFTER UPDATE ON projects
FOR EACH ROW EXECUTE FUNCTION record_client_work_update();

CREATE TRIGGER record_client_brief_update
AFTER UPDATE OF status, progress, phase_id, design_approved_at ON creative_requests
FOR EACH ROW EXECUTE FUNCTION record_client_work_update();
