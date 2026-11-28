-- 0013_add_creative_requests_and_comments.up.sql

-- 1. Extend assets table
ALTER TABLE assets ADD COLUMN IF NOT EXISTS dimensions TEXT;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS file_size BIGINT DEFAULT 0;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS tags TEXT DEFAULT '';
ALTER TABLE assets ADD COLUMN IF NOT EXISTS download_count INT NOT NULL DEFAULT 0;

-- 2. Create creative_requests table
CREATE TABLE IF NOT EXISTS creative_requests (
    id BIGSERIAL PRIMARY KEY,
    client_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id BIGINT REFERENCES projects(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    service_type TEXT NOT NULL,
    priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    deadline TIMESTAMP WITH TIME ZONE,
    target_audience TEXT,
    platform TEXT,
    dimensions TEXT,
    reference_links TEXT,
    expected_deliverables TEXT,
    brand_guidelines TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'working', 'review', 'completed', 'approved', 'rejected', 'needs_revision')),
    assigned_to BIGINT REFERENCES users(id) ON DELETE SET NULL,
    progress INT NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    expected_delivery TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Create creative_request_references table
CREATE TABLE IF NOT EXISTS creative_request_references (
    id BIGSERIAL PRIMARY KEY,
    creative_request_id BIGINT NOT NULL REFERENCES creative_requests(id) ON DELETE CASCADE,
    s3_key TEXT NOT NULL,
    filename TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. Create creative_comments table
CREATE TABLE IF NOT EXISTS creative_comments (
    id BIGSERIAL PRIMARY KEY,
    creative_request_id BIGINT REFERENCES creative_requests(id) ON DELETE CASCADE,
    asset_id BIGINT REFERENCES assets(id) ON DELETE CASCADE,
    sender_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    attachment_key TEXT,
    attachment_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    CONSTRAINT creative_comments_ref_check CHECK (creative_request_id IS NOT NULL OR asset_id IS NOT NULL)
);

-- 5. Create creative_request_history table
CREATE TABLE IF NOT EXISTS creative_request_history (
    id BIGSERIAL PRIMARY KEY,
    creative_request_id BIGINT NOT NULL REFERENCES creative_requests(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    changed_by BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
