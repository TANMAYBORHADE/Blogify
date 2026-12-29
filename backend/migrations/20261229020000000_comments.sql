-- Up Migration
CREATE TABLE comments (
  id BIGSERIAL PRIMARY KEY,
  blog_id BIGINT NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
  author_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX comments_blog_page ON comments (blog_id, id DESC);
CREATE INDEX comments_author ON comments (author_id);

-- Down Migration
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM comments) THEN
    RAISE EXCEPTION 'Back up and clear comments before removing the table';
  END IF;
END $$;
DROP TABLE comments;
