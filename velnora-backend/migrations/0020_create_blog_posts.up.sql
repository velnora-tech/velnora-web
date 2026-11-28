-- 0020_create_blog_posts.up.sql

CREATE TABLE IF NOT EXISTS blog_posts (
  id            BIGSERIAL PRIMARY KEY,
  category      TEXT      NOT NULL,
  read_time     TEXT      NOT NULL,
  date          TEXT      NOT NULL,
  author_name   TEXT      NOT NULL,
  author_role   TEXT      NOT NULL DEFAULT '',
  author_avatar TEXT      NOT NULL DEFAULT '',
  title         TEXT      NOT NULL,
  excerpt       TEXT      NOT NULL,
  image         TEXT      NOT NULL,
  badge_style   TEXT      NOT NULL DEFAULT 'bg-purple-500/20 text-purple-300 border-purple-400/30',
  created_at    TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at    TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_category ON blog_posts(category);
CREATE INDEX IF NOT EXISTS idx_blog_posts_created_at ON blog_posts(created_at DESC);

-- Seed initial curated articles if table is empty
INSERT INTO blog_posts (category, read_time, date, author_name, author_role, author_avatar, title, excerpt, image, badge_style)
SELECT 'SEO & Growth', '8 min read', 'Aug 16, 2026', 'Alex Vance', 'Head of Growth', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop', 'Why Most SEO Strategies Fail in Year 2 (And How to Fix Yours)', 'The graveyard of abandoned SEO campaigns is full of brands who treated it like a one-time project. Here is the sustainable framework that scales search revenue.', 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=800&auto=format&fit=crop', 'bg-purple-500/20 text-purple-300 border-purple-400/30'
WHERE NOT EXISTS (SELECT 1 FROM blog_posts LIMIT 1);

INSERT INTO blog_posts (category, read_time, date, author_name, author_role, author_avatar, title, excerpt, image, badge_style)
SELECT 'Analytics & Data', '5 min read', 'Aug 12, 2026', 'Elena Rostova', 'Data Architect', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=200&auto=format&fit=crop', 'GA4 Is Now Mandatory: Everything Your Marketing Team Needs to Know', 'Universal Analytics is officially deprecated. If you have not configured custom event parameters and attribution funnels, your team is flying blind.', 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=800&auto=format&fit=crop', 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30'
WHERE NOT EXISTS (SELECT 1 FROM blog_posts WHERE title LIKE 'GA4%');

INSERT INTO blog_posts (category, read_time, date, author_name, author_role, author_avatar, title, excerpt, image, badge_style)
SELECT 'Content Strategy', '6 min read', 'Aug 08, 2026', 'Marcus Chen', 'Creative Director', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop', 'The Content Formats That Actually Convert (Data From 50+ Enterprise Clients)', 'After analyzing over 50+ client campaigns across B2B & SaaS, we identified clear winners. Long-form video storytelling and interactive carousels lead ROI.', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop', 'bg-pink-500/20 text-pink-300 border-pink-400/30'
WHERE NOT EXISTS (SELECT 1 FROM blog_posts WHERE title LIKE 'The Content Formats%');
