-- Close-Friends Real-Time Suite ("Oldtime Pulse")
-- Covers: Live Home-Screen Photo Widget, Shared Scribbles, Bomb Snaps, Daily 2-Min Roulette,
-- Instant Walkie-Talkie PTT, Haptic Strikes, Ambient Presence, Streaks & App Icon Unlocks.

CREATE TABLE IF NOT EXISTS pulse_friend_permissions (
  owner_id TEXT NOT NULL,
  friend_id TEXT NOT NULL,
  can_walkie_talkie INTEGER NOT NULL DEFAULT 1 CHECK (can_walkie_talkie IN (0, 1)),
  show_on_widget INTEGER NOT NULL DEFAULT 1 CHECK (show_on_widget IN (0, 1)),
  streak_count INTEGER NOT NULL DEFAULT 0 CHECK (streak_count >= 0),
  last_interaction_date TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (owner_id, friend_id),
  FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (friend_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS pulse_friend_permissions_friend_idx
  ON pulse_friend_permissions (friend_id, owner_id);

CREATE TABLE IF NOT EXISTS pulse_user_settings (
  user_id TEXT PRIMARY KEY NOT NULL,
  walkie_live INTEGER NOT NULL DEFAULT 1 CHECK (walkie_live IN (0, 1)),
  respect_dnd INTEGER NOT NULL DEFAULT 1 CHECK (respect_dnd IN (0, 1)),
  dnd_active INTEGER NOT NULL DEFAULT 0 CHECK (dnd_active IN (0, 1)),
  share_battery INTEGER NOT NULL DEFAULT 1 CHECK (share_battery IN (0, 1)),
  battery_pct INTEGER CHECK (battery_pct IS NULL OR (battery_pct >= 0 AND battery_pct <= 100)),
  is_charging INTEGER NOT NULL DEFAULT 0 CHECK (is_charging IN (0, 1)),
  now_playing TEXT NOT NULL DEFAULT '',
  activity_state TEXT NOT NULL DEFAULT 'chilling' CHECK (activity_state IN ('chilling', 'walking', 'driving', 'working', 'offline')),
  active_app_icon TEXT NOT NULL DEFAULT 'classic',
  apns_device_token TEXT,
  voip_push_token TEXT,
  fcm_token TEXT,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS widget_snaps (
  id TEXT PRIMARY KEY NOT NULL,
  sender_id TEXT NOT NULL,
  image_key TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
  caption TEXT NOT NULL DEFAULT '',
  recipient_ids_json TEXT NOT NULL DEFAULT '[]',
  scribble_layers_json TEXT NOT NULL DEFAULT '[]',
  reactions_json TEXT NOT NULL DEFAULT '[]',
  bomb_mode TEXT NOT NULL DEFAULT 'none' CHECK (bomb_mode IN ('none', '3s', '1view')),
  roulette_date TEXT,
  expires_at INTEGER,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS widget_snaps_created_idx
  ON widget_snaps (created_at DESC);

CREATE INDEX IF NOT EXISTS widget_snaps_roulette_idx
  ON widget_snaps (roulette_date, created_at DESC);

CREATE TABLE IF NOT EXISTS widget_snap_views (
  snap_id TEXT NOT NULL,
  viewer_id TEXT NOT NULL,
  viewed_at INTEGER NOT NULL,
  detonated_at INTEGER,
  screenshot_at INTEGER,
  PRIMARY KEY (snap_id, viewer_id),
  FOREIGN KEY (snap_id) REFERENCES widget_snaps (id) ON DELETE CASCADE,
  FOREIGN KEY (viewer_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS walkie_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  sender_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended', 'blocked_dnd', 'blocked_muted')),
  started_at INTEGER NOT NULL,
  ended_at INTEGER,
  FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (recipient_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS walkie_sessions_recipient_idx
  ON walkie_sessions (recipient_id, started_at DESC);

CREATE TABLE IF NOT EXISTS haptic_strikes (
  id TEXT PRIMARY KEY NOT NULL,
  sender_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  strike_type TEXT NOT NULL CHECK (strike_type IN ('slam', 'kiss', 'heart')),
  created_at INTEGER NOT NULL,
  FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (recipient_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS haptic_strikes_recipient_idx
  ON haptic_strikes (recipient_id, created_at DESC);

CREATE TABLE IF NOT EXISTS pulse_ws_tickets (
  token_hash TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  session_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS pulse_ws_tickets_expires_idx
  ON pulse_ws_tickets (expires_at);
