CREATE FUNCTION start_linked_brief_intake() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    SELECT u.id INTO NEW.assigned_to
    FROM assignment_phases p JOIN users u ON u.id = p.owner_id
    WHERE p.id = 1 AND u.removed_at IS NULL AND u.role IN ('admin', 'team', 'employee', 'hr')
    FOR SHARE OF p, u;

    IF NEW.assigned_to IS NOT NULL THEN
        NEW.phase_id := 1;
        NEW.status := 'working';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER start_linked_brief_intake
BEFORE INSERT ON creative_requests
FOR EACH ROW WHEN (NEW.project_id IS NOT NULL AND NEW.phase_id IS NULL
                   AND NEW.status = 'pending' AND NEW.assigned_to IS NULL)
EXECUTE FUNCTION start_linked_brief_intake();

-- Bring previously submitted, unstarted project briefs into intake.
WITH intake_owner AS (
    SELECT u.id
    FROM assignment_phases p JOIN users u ON u.id = p.owner_id
    WHERE p.id = 1 AND u.removed_at IS NULL AND u.role IN ('admin', 'team', 'employee', 'hr')
    FOR SHARE OF p, u
), started AS (
    UPDATE creative_requests cr
    SET phase_id = 1, assigned_to = intake_owner.id, status = 'working', updated_at = now()
    FROM intake_owner
    WHERE cr.project_id IS NOT NULL AND cr.phase_id IS NULL
      AND cr.status IN ('pending', 'assigned') AND cr.progress = 0
    RETURNING cr.id, cr.assigned_to
)
INSERT INTO creative_request_history (creative_request_id, status, changed_by, notes)
SELECT id, 'working', assigned_to, 'Automatically routed to client contact during workflow upgrade.'
FROM started;
