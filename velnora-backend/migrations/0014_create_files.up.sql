CREATE TABLE IF NOT EXISTS files (
    id BIGSERIAL PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,
    bucket TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    content_type TEXT NOT NULL,
    content_length BIGINT NOT NULL,
    checksum TEXT,
    folder_path TEXT NOT NULL,
    uploaded_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);
