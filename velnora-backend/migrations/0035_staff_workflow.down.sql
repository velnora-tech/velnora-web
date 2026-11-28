ALTER TABLE creative_requests DROP COLUMN design_review_round, DROP COLUMN design_approved_at, DROP COLUMN phase_id;
DROP TABLE assignment_phases;
ALTER TABLE users DROP CONSTRAINT users_manager_not_self, DROP COLUMN staff_title, DROP COLUMN manager_id;
