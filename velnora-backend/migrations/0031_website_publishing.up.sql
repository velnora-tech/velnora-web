ALTER TABLE case_studies ADD COLUMN published BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE website_profiles (
    id BIGSERIAL PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('team', 'testimonial')),
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    photo TEXT NOT NULL DEFAULT '',
    published BOOLEAN NOT NULL DEFAULT FALSE
);
