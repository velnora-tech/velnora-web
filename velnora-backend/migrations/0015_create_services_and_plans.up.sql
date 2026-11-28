-- 0015_create_services_and_plans.up.sql

CREATE TABLE IF NOT EXISTS services (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('single', 'monthly')),
  price NUMERIC NOT NULL,
  price_suffix TEXT NOT NULL,
  features TEXT[] NOT NULL DEFAULT '{}',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Alter leads table to add budget and message fields
ALTER TABLE leads ADD COLUMN IF NOT EXISTS budget TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS message TEXT;

-- Seed default single services and monthly plans
INSERT INTO services (name, category, price, price_suffix, features, description) VALUES
('Social Media Post', 'single', 149, 'onwards', ARRAY[]::TEXT[], 'High-quality custom social media graphics designed to elevate your brand presence.'),
('Carousel', 'single', 399, 'onwards', ARRAY[]::TEXT[], 'Multi-slide interactive carousel posts that increase engagement and dwell time.'),
('Logo Design', 'single', 1499, 'onwards', ARRAY[]::TEXT[], 'Professional custom logo concepts reflecting your brand core values.'),
('Business Card/Flyer', 'single', 499, 'onwards', ARRAY[]::TEXT[], 'Stunning, print-ready business cards or marketing flyers tailored to your brand.'),

('Starter', 'monthly', 1499, 'month', ARRAY['12 Social Media Posts', 'Caption Writing', 'Basic Hashtag Research', 'Monthly Content Calendar'], 'Perfect package for getting started and maintaining a steady social media presence.'),
('Growth', 'monthly', 2999, 'month', ARRAY['16 Posts', '4 Reels', 'Story Designs', 'Captions', 'Monthly Performance Report'], 'For growing brands looking to expand their reach with both static and video content.'),
('Premium', 'monthly', 4999, 'month', ARRAY['20 Posts', '8 Reels', 'Story Designs', 'Content Strategy', 'Basic Community Management'], 'Comprehensive package for established brands wanting maximum impact and engagement.');
