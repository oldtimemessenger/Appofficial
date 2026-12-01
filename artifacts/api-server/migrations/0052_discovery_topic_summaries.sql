ALTER TABLE discovery_topics
  ADD COLUMN summary TEXT NOT NULL DEFAULT '';

ALTER TABLE discovery_topics
  ADD COLUMN summary_updated_at INTEGER NOT NULL DEFAULT 0;
