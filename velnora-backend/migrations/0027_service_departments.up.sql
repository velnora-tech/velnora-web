CREATE TABLE service_departments (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    pillar TEXT NOT NULL CHECK (pillar IN ('CREATE', 'MARKET', 'GROW')),
    scope TEXT NOT NULL,
    deliverables TEXT[] NOT NULL DEFAULT '{}',
    fulfillment TEXT NOT NULL DEFAULT '',
    icon TEXT NOT NULL DEFAULT 'other',
    sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
    published BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO service_departments (name, pillar, scope, deliverables, fulfillment, icon, sort_order) VALUES
    ('Branding & Brand Identity', 'CREATE', 'Brand strategy, logo design, visual identity, brand guidelines, messaging, packaging, and comprehensive rebranding.', ARRAY['Logo suite', 'Visual identity system', 'Brand guidelines', 'Marketing brand assets'], 'In-House Core', 'branding', 10),
    ('Website Development & UI/UX Design', 'CREATE', 'UX research, wireframes, interactive prototypes, high-converting business websites, landing pages, e-commerce, and maintenance.', ARRAY['Information architecture & sitemap', 'UI designs', 'Figma prototypes', 'Responsive Next.js website', 'Turnkey handover'], 'In-House Core', 'web', 20),
    ('Content Creation & Creative Production', 'CREATE', 'Graphic design, product photography, promotional videos, commercial editing, motion graphics, and persuasive copywriting.', ARRAY['Marketing graphics', 'Product photography', 'Short-form & long-form video', 'Motion assets', 'Omnichannel campaign content'], 'In-House Core', 'content', 30),
    ('Social Media Marketing & Management', 'MARKET', 'Social strategy, account optimisation, content calendars, posts, carousels, reels, publishing schedule, and community management.', ARRAY['Monthly content plan', 'Social creatives', 'Captions & copy', 'Publishing calendar', 'Performance analytics report'], 'In-House Core', 'social', 40),
    ('Performance Marketing & Paid Advertising', 'MARKET', 'Meta Ads, Google Ads, audience targeting, campaign setup, conversion pixels, retargeting funnels, and continuous bid optimisation.', ARRAY['Campaign strategy plan', 'Ad creative variations', 'Tracking setup & pixels', 'Audited performance reports'], 'In-House & Partner Network', 'performance', 50),
    ('Search Engine Optimisation (SEO)', 'MARKET', 'Comprehensive SEO audits, high-intent keyword research, on-page optimization, technical Core Web Vitals, local SEO, and content SEO.', ARRAY['Technical SEO audit', 'Keyword roadmap', 'On-page recommendations', 'Progress & ranking reports'], 'In-House & Partner Network', 'seo', 60),
    ('Email Marketing & Customer Retention', 'MARKET', 'Email retention strategy, weekly newsletters, promotional launches, automated lifecycle sequences, and subscriber lead nurturing.', ARRAY['Custom email templates', 'Campaign copy & visuals', 'Automated flow architecture', 'Open & conversion analytics'], 'In-House Core', 'email', 70),
    ('Growth Strategy, Lead Generation & Consulting', 'GROW', 'Market research, competitor benchmarking, growth roadmap formulation, outbound/inbound lead generation, sales funnels, and conversion rate optimisation (CRO).', ARRAY['Business performance audit', 'Strategic growth roadmap', 'Lead generation playbook', 'Performance tracking review'], 'In-House Leadership', 'growth', 80);
