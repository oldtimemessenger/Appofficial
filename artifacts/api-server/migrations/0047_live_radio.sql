-- Live Radio & Audio Story ("ON AIR") Schema for Cloudflare D1
-- Tables: stations, daily_usage, station_participants, radio_room_tickets

CREATE TABLE IF NOT EXISTS stations (
  id TEXT PRIMARY KEY NOT NULL,
  host_id TEXT NOT NULL,
  title TEXT NOT NULL,
  cover_url TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL CHECK (visibility IN ('friends', 'public')) DEFAULT 'public',
  status TEXT NOT NULL CHECK (status IN ('live', 'ended')) DEFAULT 'live',
  record_enabled INTEGER NOT NULL DEFAULT 0,
  recording_url TEXT,
  recording_mime TEXT,
  recording_duration_sec INTEGER NOT NULL DEFAULT 0,
  waveform_json TEXT,
  peak_listeners INTEGER NOT NULL DEFAULT 1,
  started_at INTEGER NOT NULL,
  ended_at INTEGER,
  FOREIGN KEY (host_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_stations_status_started
  ON stations (status, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_stations_host_status
  ON stations (host_id, status);

CREATE TABLE IF NOT EXISTS daily_usage (
  user_id TEXT NOT NULL,
  date_key TEXT NOT NULL,
  seconds_used INTEGER NOT NULL DEFAULT 0,
  is_verified INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, date_key),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_daily_usage_date
  ON daily_usage (date_key);

CREATE TABLE IF NOT EXISTS station_participants (
  station_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('host', 'speaker', 'listener')) DEFAULT 'listener',
  hand_raised INTEGER NOT NULL DEFAULT 0,
  is_muted INTEGER NOT NULL DEFAULT 0,
  joined_at INTEGER NOT NULL,
  last_heartbeat_at INTEGER NOT NULL,
  PRIMARY KEY (station_id, user_id),
  FOREIGN KEY (station_id) REFERENCES stations (id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_station_participants_role
  ON station_participants (station_id, role);

CREATE TABLE IF NOT EXISTS radio_room_tickets (
  token_hash TEXT PRIMARY KEY NOT NULL,
  station_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  session_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (station_id) REFERENCES stations (id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_radio_room_tickets_expires
  ON radio_room_tickets (expires_at);
