# Oldtime Live Sports — 100% Cloudflare Setup & Deploy Guide

Run the entire Live Sports Feed, SQLite database (D1), real-time Match Thread WebSockets (Durable Objects), and 1-minute ESPN auto-sync Cron Trigger inside your Cloudflare account for **$0**.

## 1. Prerequisites

```bash
cd cloudflare-live-sports
npx wrangler login
```

## 2. Create the Cloudflare D1 Database

```bash
npx wrangler d1 create live-sports-db
```

Copy the `database_id` printed in the terminal and paste it into `wrangler.toml`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "live-sports-db"
database_id = "<PASTE_YOUR_DATABASE_ID_HERE>"
```

## 3. Apply `schema.sql` to D1 (Remote Production & Local Dev)

```bash
# Production D1
npx wrangler d1 execute live-sports-db --remote --file=./schema.sql

# Local D1 (optional for local wrangler dev)
npx wrangler d1 execute live-sports-db --local --file=./schema.sql
```

## 4. Optional: Enable International Leagues (KBO, NPB, EuroLeague, Cricket/IPL)

All major global sports (World Soccer via `soccer/all`, NBA/WNBA/NCAAB, NFL/NCAAF, MLB/College Baseball, NHL, UFC, F1/NASCAR/IndyCar, ATP/WTA Tennis, PGA/LPGA Golf, Rugby) work out of the box with **$0 and zero keys**.

To also merge **KBO (South Korea Baseball)**, **NPB (Japan Baseball)**, **EuroLeague Basketball**, and **International/IPL Cricket**, optionally add free-tier keys as Wrangler secrets:

```bash
# Optional: API-Sports free tier (100 req/day) -> KBO, NPB, EuroLeague
npx wrangler secret put API_SPORTS_KEY

# Optional: CricketData.org free tier (100 hits/day) -> IPL, T20, ODI, Tests
npx wrangler secret put CRICKET_API_KEY
```

## 5. Deploy the Worker + Durable Object + Cron Trigger

```bash
npx wrangler deploy
```

Your Worker will immediately:
- Sync global live games across **All Global Soccer, NBA/WNBA/NCAA, NFL/NCAAF, MLB, NHL, UFC, F1/NASCAR/IndyCar, Tennis, Golf, Rugby** (+ optional **KBO, NPB, EuroLeague, Cricket/IPL**) every minute via `[triggers] crons = ["* * * * *"]`.
- Generate copyright-safe deterministic **Key Moments** without any AI calls or external logo URLs.
- Auto-prune Match Thread posts older than `POST_TTL_HOURS` (`24` by default in `wrangler.toml`, set `"0"` to disable).
- Broadcast live score alerts, Key Moments, and user replies instantaneously via `MatchRoomDO` WebSockets at `wss://<your-worker>.workers.dev/ws/match/:threadId`.

## 6. Connect Frontend (`LiveSportsFeed.tsx`)

Point `VITE_LIVE_SPORTS_API` (optional) to your deployed Worker URL, or route `/api/sports`, `/api/thread/*`, and `/ws/match/*` directly to this Worker via Cloudflare Pages Service Bindings or Custom Routes.
