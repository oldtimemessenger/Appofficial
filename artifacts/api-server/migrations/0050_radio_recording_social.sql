-- Audio recordings are private unless the owner explicitly shares them.
ALTER TABLE stations
  ADD COLUMN recording_visibility TEXT NOT NULL DEFAULT 'private'
  CHECK (recording_visibility IN ('private', 'public'));

CREATE TABLE IF NOT EXISTS radio_recording_comments (
  id TEXT PRIMARY KEY NOT NULL,
  station_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  body TEXT NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 1000),
  created_at INTEGER NOT NULL,
  FOREIGN KEY (station_id) REFERENCES stations (id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_radio_recording_comments_station_created
  ON radio_recording_comments (station_id, created_at DESC);

CREATE TABLE IF NOT EXISTS radio_recording_reactions (
  station_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  reaction TEXT NOT NULL CHECK (reaction IN ('heart', 'fire', 'laugh', 'wow', 'clap')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (station_id, user_id, reaction),
  FOREIGN KEY (station_id) REFERENCES stations (id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS radio_recording_facepops (
  id TEXT PRIMARY KEY NOT NULL,
  station_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  emoji TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (station_id) REFERENCES stations (id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_radio_recording_facepops_station_created
  ON radio_recording_facepops (station_id, created_at DESC);
