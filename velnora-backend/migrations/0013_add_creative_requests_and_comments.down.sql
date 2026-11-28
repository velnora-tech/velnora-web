-- 0013_add_creative_requests_and_comments.down.sql

DROP TABLE IF EXISTS creative_request_history;
DROP TABLE IF EXISTS creative_comments;
DROP TABLE IF EXISTS creative_request_references;
DROP TABLE IF EXISTS creative_requests;

ALTER TABLE assets DROP COLUMN IF EXISTS download_count;
ALTER TABLE assets DROP COLUMN IF EXISTS tags;
ALTER TABLE assets DROP COLUMN IF EXISTS file_size;
ALTER TABLE assets DROP COLUMN IF EXISTS dimensions;
