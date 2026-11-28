ALTER TABLE users ADD COLUMN manager_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN staff_title TEXT NOT NULL DEFAULT '',
    ADD CONSTRAINT users_manager_not_self CHECK (manager_id <> id);
CREATE INDEX users_manager_id_idx ON users(manager_id);

CREATE TABLE assignment_phases (
    id SMALLINT PRIMARY KEY,
    label TEXT NOT NULL,
    owner_id BIGINT REFERENCES users(id) ON DELETE SET NULL
);
INSERT INTO assignment_phases (id, label) VALUES
    (1, 'Client contact'), (2, 'Design'), (3, 'Development'),
    (4, 'Product review'), (5, 'Delivery');

ALTER TABLE creative_requests
    ADD COLUMN phase_id SMALLINT REFERENCES assignment_phases(id),
    ADD COLUMN design_approved_at TIMESTAMPTZ,
    ADD COLUMN design_review_round INTEGER NOT NULL DEFAULT 0;
CREATE INDEX creative_requests_phase_id_idx ON creative_requests(phase_id);
