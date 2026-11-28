-- 0019_create_social_captions.up.sql

CREATE TABLE IF NOT EXISTS social_captions (
  id                   BIGSERIAL PRIMARY KEY,
  raw_update           TEXT      NOT NULL,
  instagram_caption    TEXT      NOT NULL DEFAULT '',
  instagram_hashtags   TEXT[]    NOT NULL DEFAULT '{}',
  linkedin_caption     TEXT      NOT NULL DEFAULT '',
  linkedin_hashtags    TEXT[]    NOT NULL DEFAULT '{}',
  facebook_caption     TEXT      NOT NULL DEFAULT '',
  facebook_hashtags    TEXT[]    NOT NULL DEFAULT '{}',
  whatsapp_caption     TEXT      NOT NULL DEFAULT '',
  whatsapp_hashtags    TEXT[]    NOT NULL DEFAULT '{}',
  created_by           BIGINT    REFERENCES users(id) ON DELETE SET NULL,
  created_at           TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_social_captions_created_by ON social_captions(created_by);
CREATE INDEX IF NOT EXISTS idx_social_captions_created_at ON social_captions(created_at DESC);
