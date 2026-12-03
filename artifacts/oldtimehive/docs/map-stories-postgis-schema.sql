-- =============================================================================
-- Map Stories, Live Friends, Privacy Suite & Optional TikTok Place Reviews
-- PostgreSQL 15+ / PostGIS 3.4+ Production Schema & Spatial Queries
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Domain Enums
-- -----------------------------------------------------------------------------
CREATE TYPE location_audience AS ENUM ('all_friends', 'except_friends', 'only_friends');
CREATE TYPE location_precision AS ENUM ('exact', 'approx_500m');
CREATE TYPE story_visibility_tier AS ENUM ('friends_only', 'public_map_24h');

-- -----------------------------------------------------------------------------
-- 2. Privacy Controls & Friend Access Lists
-- -----------------------------------------------------------------------------
CREATE TABLE user_location_settings (
  user_id             UUID PRIMARY KEY,
  ghost_mode_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
  -- NULL when Ghost Mode is "Until Turned Off"; timestamp when 3h or 24h timer is active
  ghost_mode_until    TIMESTAMPTZ,
  audience            location_audience NOT NULL DEFAULT 'all_friends',
  precision           location_precision NOT NULL DEFAULT 'exact',
  actionmoji_id       TEXT NOT NULL DEFAULT 'listening',
  actionmoji_emoji    TEXT NOT NULL DEFAULT '🎧',
  actionmoji_label    TEXT NOT NULL DEFAULT 'Listening',
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- "My Friends, Except..." exclusion list
CREATE TABLE friend_exceptions (
  owner_user_id       UUID NOT NULL REFERENCES user_location_settings(user_id) ON DELETE CASCADE,
  excluded_friend_id  UUID NOT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (owner_user_id, excluded_friend_id)
);

-- "Only These Friends..." whitelist
CREATE TABLE friend_whitelist (
  owner_user_id       UUID NOT NULL REFERENCES user_location_settings(user_id) ON DELETE CASCADE,
  allowed_friend_id   UUID NOT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (owner_user_id, allowed_friend_id)
);

-- Mutual friendship graph (symmetric or canonicalized)
CREATE TABLE friendships (
  user_id             UUID NOT NULL,
  friend_id           UUID NOT NULL,
  is_close_friend     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, friend_id),
  CHECK (user_id <> friend_id)
);

-- -----------------------------------------------------------------------------
-- 3. Live Friend Locations & Strictly Private "My Footsteps" Trail
-- -----------------------------------------------------------------------------
CREATE TABLE user_live_locations (
  user_id             UUID PRIMARY KEY REFERENCES user_location_settings(user_id) ON DELETE CASCADE,
  geom                GEOGRAPHY(Point, 4326) NOT NULL,
  neighborhood        TEXT,
  city                TEXT,
  battery_pct         SMALLINT CHECK (battery_pct BETWEEN 0 AND 100),
  is_charging         BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_live_locations_geom
  ON user_live_locations USING GIST (geom);

-- Private Footsteps: Row-Level Security / app queries MUST restrict to owner_user_id = viewer_id
CREATE TABLE user_footsteps (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id       UUID NOT NULL,
  label               TEXT NOT NULL,
  geom                GEOGRAPHY(Point, 4326) NOT NULL,
  visited_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_footsteps_owner_time
  ON user_footsteps (owner_user_id, visited_at DESC);

-- -----------------------------------------------------------------------------
-- 4. Venues, 24h Ephemeral Map Stories & Permanent TikTok-Style Place Reviews
-- -----------------------------------------------------------------------------
CREATE TABLE venues (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                TEXT NOT NULL,
  category            TEXT NOT NULL,
  neighborhood        TEXT,
  city                TEXT NOT NULL,
  address             TEXT,
  price_level         TEXT,
  is_open             BOOLEAN NOT NULL DEFAULT TRUE,
  hours_label         TEXT,
  cover_url           TEXT,
  geom                GEOGRAPHY(Point, 4326) NOT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_venues_geom ON venues USING GIST (geom);

CREATE TABLE map_stories (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id           UUID NOT NULL,
  venue_id            UUID REFERENCES venues(id) ON DELETE SET NULL,
  media_url           TEXT NOT NULL,
  media_kind          TEXT NOT NULL CHECK (media_kind IN ('photo', 'video')),
  caption             TEXT,
  overlay_text        TEXT,
  stickers            TEXT[] NOT NULL DEFAULT '{}',
  -- Strict 3-tier publishing separation:
  -- 'friends_only' NEVER appears on public Snap Map or venue drawers even when venue_id is set
  visibility          story_visibility_tier NOT NULL DEFAULT 'friends_only',
  geom                GEOGRAPHY(Point, 4326) NOT NULL,
  views_count         INTEGER NOT NULL DEFAULT 0,
  reactions_count     INTEGER NOT NULL DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at          TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')
);

CREATE INDEX idx_map_stories_public_live_geom
  ON map_stories USING GIST (geom)
  WHERE visibility = 'public_map_24h';

CREATE INDEX idx_map_stories_venue_expiry
  ON map_stories (venue_id, expires_at DESC)
  WHERE visibility = 'public_map_24h';

-- Permanent opt-in TikTok-style Place Reviews (zero default map clutter; fetched on-demand)
CREATE TABLE place_reviews (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id            UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  author_id           UUID NOT NULL,
  source_story_id     UUID REFERENCES map_stories(id) ON DELETE SET NULL,
  media_url           TEXT NOT NULL,
  media_kind          TEXT NOT NULL CHECK (media_kind IN ('photo', 'video')),
  duration_seconds    SMALLINT,
  rating              SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  caption             TEXT NOT NULL,
  vibe_tags           TEXT[] NOT NULL DEFAULT '{}',
  helpful_count       INTEGER NOT NULL DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_place_reviews_venue_helpful
  ON place_reviews (venue_id, helpful_count DESC, created_at DESC);

CREATE TABLE place_review_helpful_votes (
  review_id           UUID NOT NULL REFERENCES place_reviews(id) ON DELETE CASCADE,
  voter_user_id       UUID NOT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (review_id, voter_user_id)
);

-- =============================================================================
-- QUERY A: Live Friends Visible to Viewer (Enforces Ghost Mode, Exceptions,
--          Whitelists, and Approximate 500m Location Blur)
-- Params: $1 = viewer_user_id (UUID)
--         $2 = min_lon, $3 = min_lat, $4 = max_lon, $5 = max_lat (viewport bbox)
-- =============================================================================
WITH active_friends AS (
  SELECT
    l.user_id,
    s.precision,
    s.actionmoji_emoji,
    s.actionmoji_label,
    l.neighborhood,
    l.city,
    l.battery_pct,
    l.is_charging,
    l.updated_at,
    -- Blur to a 500m grid cell in Web Mercator (EPSG:3857) when precision = 'approx_500m'
    CASE
      WHEN s.precision = 'approx_500m' THEN
        ST_Transform(
          ST_SnapToGrid(ST_Transform(l.geom::geometry, 3857), 500),
          4326
        )
      ELSE l.geom::geometry
    END AS display_geom
  FROM friendships f
  JOIN user_live_locations l ON l.user_id = f.friend_id
  JOIN user_location_settings s ON s.user_id = f.friend_id
  WHERE f.user_id = $1
    -- 1. Enforce Ghost Mode master switch + active timer
    AND NOT (
      s.ghost_mode_enabled = TRUE
      AND (s.ghost_mode_until IS NULL OR s.ghost_mode_until > NOW())
    )
    -- 2. Enforce Who Can See My Location audience matrix
    AND (
      s.audience = 'all_friends'
      OR (
        s.audience = 'except_friends'
        AND NOT EXISTS (
          SELECT 1
          FROM friend_exceptions ex
          WHERE ex.owner_user_id = f.friend_id
            AND ex.excluded_friend_id = $1
        )
      )
      OR (
        s.audience = 'only_friends'
        AND EXISTS (
          SELECT 1
          FROM friend_whitelist wl
          WHERE wl.owner_user_id = f.friend_id
            AND wl.allowed_friend_id = $1
        )
      )
    )
    -- 3. Viewport bounding box spatial filter
    AND ST_Intersects(
      l.geom::geometry,
      ST_MakeEnvelope($2, $3, $4, $5, 4326)
    )
)
SELECT
  user_id,
  ST_Y(display_geom) AS lat,
  ST_X(display_geom) AS lon,
  precision,
  actionmoji_emoji,
  actionmoji_label,
  neighborhood,
  city,
  battery_pct,
  is_charging,
  (updated_at > NOW() - INTERVAL '5 minutes') AS is_live,
  updated_at
FROM active_friends;

-- =============================================================================
-- QUERY B: Spatial Clustering for Stacked Public 24h Story Rings (DBSCAN)
-- Strictly filters visibility = 'public_map_24h' AND expires_at > NOW() so
-- 'friends_only' stories NEVER leak onto the public map or thermal heatmap.
-- Params: $1..$4 = viewport bbox (min_lon, min_lat, max_lon, max_lat)
--         $5     = cluster radius in meters (e.g., 120 when zoomed in, 650 zoomed out)
-- =============================================================================
WITH live_public_stories AS (
  SELECT
    ms.id,
    ms.venue_id,
    ms.media_url,
    ms.created_at,
    ms.views_count,
    ST_Transform(ms.geom::geometry, 3857) AS geom_3857,
    ms.geom::geometry AS geom_4326
  FROM map_stories ms
  WHERE ms.visibility = 'public_map_24h'
    AND ms.expires_at > NOW()
    AND ST_Intersects(
      ms.geom::geometry,
      ST_MakeEnvelope($1, $2, $3, $4, 4326)
    )
),
clustered AS (
  SELECT
    *,
    COALESCE(
      venue_id::text,
      'dbscan_' || ST_ClusterDBSCAN(geom_3857, eps => $5, minpoints => 1) OVER ()
    ) AS cluster_key
  FROM live_public_stories
)
SELECT
  cluster_key,
  MAX(venue_id::text)::uuid AS venue_id,
  COUNT(*)::int AS stack_count,
  ST_Y(ST_Centroid(ST_Collect(geom_4326))) AS cluster_lat,
  ST_X(ST_Centroid(ST_Collect(geom_4326))) AS cluster_lon,
  (ARRAY_AGG(media_url ORDER BY created_at DESC))[1] AS cover_media_url,
  MAX(created_at) AS latest_story_at,
  SUM(views_count)::int AS heat_weight
FROM clustered
GROUP BY cluster_key
ORDER BY stack_count DESC, latest_story_at DESC;

-- =============================================================================
-- QUERY C: On-Demand TikTok-Style Place Drawer Aggregation
-- Params: $1 = venue_id (UUID)
-- =============================================================================
SELECT
  v.id,
  v.name,
  v.category,
  v.neighborhood,
  v.city,
  v.is_open,
  v.hours_label,
  COALESCE(ROUND(AVG(pr.rating)::numeric, 1), 0.0) AS avg_rating,
  COUNT(DISTINCT pr.id)::int AS total_reviews,
  (
    SELECT COUNT(*)::int
    FROM map_stories ms
    WHERE ms.venue_id = v.id
      AND ms.visibility = 'public_map_24h'
      AND ms.expires_at > NOW()
  ) AS active_24h_story_count,
  (
    SELECT ARRAY_AGG(tag ORDER BY freq DESC)
    FROM (
      SELECT unnest(pr2.vibe_tags) AS tag, COUNT(*) AS freq
      FROM place_reviews pr2
      WHERE pr2.venue_id = v.id
      GROUP BY tag
      ORDER BY freq DESC
      LIMIT 6
    ) top_vibes
  ) AS top_vibe_pills
FROM venues v
LEFT JOIN place_reviews pr ON pr.venue_id = v.id
WHERE v.id = $1
GROUP BY v.id;
