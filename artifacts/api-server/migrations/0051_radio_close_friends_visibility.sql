ALTER TABLE stations
  ADD COLUMN close_friends_only INTEGER NOT NULL DEFAULT 0
  CHECK (close_friends_only IN (0, 1));
