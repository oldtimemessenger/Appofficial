CREATE TABLE web_push_subscriptions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX web_push_subscriptions_user_updated_idx
  ON web_push_subscriptions(user_id, updated_at DESC);

CREATE TABLE pending_call_invites (
  call_id TEXT PRIMARY KEY NOT NULL,
  recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  caller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conversation_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX pending_call_invites_recipient_expiry_idx
  ON pending_call_invites(recipient_id, expires_at);
CREATE INDEX pending_call_invites_expiry_idx
  ON pending_call_invites(expires_at);
