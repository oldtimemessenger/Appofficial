-- ============================================================================
-- Cloudflare D1 (SQLite) Schema — Live Sports Feed & Community Match Threads
-- 100% Zero-Cost Architecture (Cloudflare D1 + Durable Objects + Workers)
-- ============================================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS live_events (
  id TEXT PRIMARY KEY,
  sport TEXT NOT NULL,                    -- 'soccer' | 'nba' | 'nfl' | 'mlb' | 'nhl' | 'ufc' | 'f1' | 'tennis' | 'cricket' | 'golf' | 'rugby'
  league TEXT NOT NULL,                   -- e.g. 'English Premier League', 'NBA', 'KBO League', 'IPL'
  status TEXT NOT NULL DEFAULT 'pre',     -- 'in' (live) | 'pre' (upcoming) | 'post' (final)
  clock TEXT NOT NULL DEFAULT '',         -- e.g. "67'", "Q3 4:12", "Lap 44/57", "FINAL"
  home_code TEXT NOT NULL,                -- 3-letter badge code e.g. 'ARS'
  home_name TEXT NOT NULL,                -- Full team/fighter/driver name e.g. 'Arsenal'
  home_color TEXT NOT NULL DEFAULT '#DC2626',
  home_score INTEGER NOT NULL DEFAULT 0,
  away_code TEXT NOT NULL,                -- 3-letter badge code e.g. 'CHE'
  away_name TEXT NOT NULL,                -- Full team/fighter/driver name e.g. 'Chelsea'
  away_color TEXT NOT NULL DEFAULT '#2563EB',
  away_score INTEGER NOT NULL DEFAULT 0,
  factual_summary TEXT NOT NULL DEFAULT '[]', -- JSON array of deterministic Key Moments strings
  post_count INTEGER NOT NULL DEFAULT 0,
  recent_posts_5m INTEGER NOT NULL DEFAULT 0,
  trending_score REAL NOT NULL DEFAULT 0,
  start_time TEXT NOT NULL,               -- ISO-8601 UTC timestamp
  thread_id TEXT NOT NULL UNIQUE,         -- e.g. 'match-soccer-704512'
  updated_at INTEGER NOT NULL             -- Unix epoch milliseconds
);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  username TEXT NOT NULL,
  avatar_url TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  is_system_event INTEGER NOT NULL DEFAULT 0, -- 0 = user post, 1 = automatic score/moment alert
  created_at INTEGER NOT NULL                 -- Unix epoch milliseconds
);

-- Fast lookups for sport filtering & trending feed sorting
CREATE INDEX IF NOT EXISTS idx_live_events_sport_trending
  ON live_events (sport, trending_score DESC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_live_events_trending
  ON live_events (trending_score DESC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_live_events_thread_id
  ON live_events (thread_id);

-- Fast lookups for Match Thread streams, 5-minute activity counts & 24h cleanup
CREATE INDEX IF NOT EXISTS idx_posts_thread_created
  ON posts (thread_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_posts_created
  ON posts (created_at);
