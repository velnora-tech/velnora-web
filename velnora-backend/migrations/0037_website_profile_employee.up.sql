ALTER TABLE website_profiles ADD COLUMN employee_id BIGINT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE website_profiles ADD CONSTRAINT website_profiles_employee_kind
    CHECK (employee_id IS NULL OR kind = 'team');
CREATE UNIQUE INDEX website_profiles_employee_idx ON website_profiles(employee_id) WHERE employee_id IS NOT NULL;
