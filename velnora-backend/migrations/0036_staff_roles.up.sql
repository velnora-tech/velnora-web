CREATE TABLE staff_roles (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
    lead_id BIGINT REFERENCES users(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX staff_roles_title_idx ON staff_roles(lower(title));
INSERT INTO staff_roles (title) VALUES ('Founder'), ('Co-Founder'), ('Head of Development'),
    ('Head of Marketing'), ('Head of Design'), ('Head of Product');
CREATE TABLE staff_role_qualifications (
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT REFERENCES staff_roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);
ALTER TABLE assignment_phases ADD COLUMN role_id BIGINT REFERENCES staff_roles(id);
UPDATE assignment_phases AS p SET role_id = r.id
FROM staff_roles AS r
WHERE p.owner_id IS NULL AND r.title = CASE p.id
    WHEN 1 THEN 'Head of Marketing' WHEN 2 THEN 'Head of Design'
    WHEN 3 THEN 'Head of Development' WHEN 4 THEN 'Head of Product' WHEN 5 THEN 'Founder' END;
CREATE TABLE assignment_collaborators (
    brief_id BIGINT REFERENCES creative_requests(id) ON DELETE CASCADE,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (brief_id, user_id)
);
CREATE INDEX assignment_collaborators_user_idx ON assignment_collaborators(user_id);
