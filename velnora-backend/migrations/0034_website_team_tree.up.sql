ALTER TABLE website_profiles
    ADD COLUMN parent_id BIGINT REFERENCES website_profiles(id) ON DELETE SET NULL,
    ADD CONSTRAINT website_profiles_team_parent CHECK (
        parent_id IS NULL OR (kind = 'team' AND parent_id <> id)
    );

CREATE INDEX website_profiles_parent_id_idx ON website_profiles(parent_id);
