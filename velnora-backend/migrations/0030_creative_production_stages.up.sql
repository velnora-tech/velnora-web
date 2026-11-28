ALTER TABLE creative_requests DROP CONSTRAINT creative_requests_status_check;
ALTER TABLE creative_requests ADD CONSTRAINT creative_requests_status_check
    CHECK (status IN ('pending', 'assigned', 'working', 'designing', 'development',
                      'review', 'completed', 'approved', 'rejected', 'needs_revision'));
