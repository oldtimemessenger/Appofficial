import crypto from "node:crypto";
import type http from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Duplex } from "node:stream";

export interface LiveSportEvent {
  id: string;
  sport: string;
  league: string;
  status: "in" | "pre" | "post";
  clock: string;
  home_code: string;
  home_name: string;
  home_color: string;
  home_logo: string;
  home_score: number;
  away_code: string;
  away_name: string;
  away_color: string;
  away_logo: string;
  away_score: number;
  factual_summary: string[];
  post_count: number;
  recent_posts_5m: number;
  trending_score: number;
  start_time: string;
  thread_id: string;
  updated_at: number;
}

export interface MatchThreadPost {
  id: string;
  thread_id: string;
  username: string;
  avatar_url: string;
  content: string;
  is_system_event: number;
  created_at: number;
}

const VALID_SPORTS = new Set([
  "all",
  "soccer",
  "nba",
  "nfl",
  "mlb",
  "nhl",
  "ufc",
  "f1",
  "tennis",
  "cricket",
  "golf",
  "rugby",
]);
const THREAD_ID_RE = /^[a-zA-Z0-9_-]{2,80}$/;
const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

interface EspnFeedDef {
  sport: string;
  league: string;
  url: string;
  maxEvents?: number;
  isLeaderboard?: boolean;
  isTennis?: boolean;
}

const ESPN_FEEDS: EspnFeedDef[] = [
  // Layer 1: All Major & International Sports (Zero-Key ESPN Endpoints)
  { sport: "soccer", league: "World Soccer", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard", maxEvents: 36 },
  { sport: "nba", league: "NBA", url: "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard", maxEvents: 14 },
  { sport: "nba", league: "WNBA", url: "https://site.api.espn.com/apis/site/v2/sports/basketball/wnba/scoreboard", maxEvents: 8 },
  { sport: "nba", league: "NCAA Basketball", url: "https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard", maxEvents: 10 },
  { sport: "nfl", league: "NFL", url: "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard", maxEvents: 14 },
  { sport: "nfl", league: "NCAA Football", url: "https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard", maxEvents: 10 },
  { sport: "mlb", league: "MLB", url: "https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/scoreboard", maxEvents: 14 },
  { sport: "mlb", league: "College Baseball", url: "https://site.api.espn.com/apis/site/v2/sports/baseball/college-baseball/scoreboard", maxEvents: 8 },
  { sport: "nhl", league: "NHL", url: "https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard", maxEvents: 14 },
  { sport: "ufc", league: "UFC", url: "https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard", maxEvents: 10 },
  { sport: "f1", league: "Formula 1", url: "https://site.api.espn.com/apis/site/v2/sports/racing/f1/scoreboard", maxEvents: 6, isLeaderboard: true },
  { sport: "f1", league: "NASCAR", url: "https://site.api.espn.com/apis/site/v2/sports/racing/nascar-premier/scoreboard", maxEvents: 4, isLeaderboard: true },
  { sport: "f1", league: "IndyCar", url: "https://site.api.espn.com/apis/site/v2/sports/racing/irl/scoreboard", maxEvents: 4, isLeaderboard: true },
  { sport: "tennis", league: "ATP Tour", url: "https://site.api.espn.com/apis/site/v2/sports/tennis/atp/scoreboard", maxEvents: 10, isTennis: true },
  { sport: "tennis", league: "WTA Tour", url: "https://site.api.espn.com/apis/site/v2/sports/tennis/wta/scoreboard", maxEvents: 10, isTennis: true },
  { sport: "golf", league: "PGA Tour", url: "https://site.api.espn.com/apis/site/v2/sports/golf/pga/scoreboard", maxEvents: 4, isLeaderboard: true },
  { sport: "golf", league: "LPGA", url: "https://site.api.espn.com/apis/site/v2/sports/golf/lpga/scoreboard", maxEvents: 4, isLeaderboard: true },
  { sport: "rugby", league: "Premiership Rugby", url: "https://site.api.espn.com/apis/site/v2/sports/rugby/267979/scoreboard", maxEvents: 8 },
  { sport: "rugby", league: "Six Nations & Int'l", url: "https://site.api.espn.com/apis/site/v2/sports/rugby/180659/scoreboard", maxEvents: 8 },
  { sport: "rugby", league: "International Rugby", url: "https://site.api.espn.com/apis/site/v2/sports/rugby/289234/scoreboard", maxEvents: 8 },
];

const DEFAULT_TEAM_PALETTE = [
  "#DC2626", "#2563EB", "#059669", "#D97706",
  "#7C3AED", "#DB2777", "#0891B2", "#EA580C",
];

function hashColor(code: string, fallbackIndex = 0): string {
  const clean = String(code || "").toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return DEFAULT_TEAM_PALETTE[(hash + fallbackIndex) % DEFAULT_TEAM_PALETTE.length];
}

function normalizeHexColor(raw: unknown, code: string, fallbackIndex = 0): string {
  const stripped = String(raw || "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(stripped)) {
    const r = parseInt(stripped.slice(0, 2), 16);
    const g = parseInt(stripped.slice(2, 4), 16);
    const b = parseInt(stripped.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (luminance < 0.14) return hashColor(code, fallbackIndex);
    return `#${stripped.toUpperCase()}`;
  }
  return hashColor(code, fallbackIndex);
}

function makeCode(rawAbbr: unknown, name: string): string {
  const abbr = String(rawAbbr || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (abbr.length >= 2 && abbr.length <= 4) return abbr.slice(0, 3);
  const words = String(name || "TBD").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] || ""}${words[1].slice(0, 2)}`.toUpperCase();
  }
  return String(words[0] || "TBD").slice(0, 3).toUpperCase();
}

function safeAvatarUrl(raw: unknown): string {
  const str = String(raw || "").trim().slice(0, 500);
  if (!str) return "";
  if (str.startsWith("/")) return str;
  try {
    const parsed = new URL(str);
    if (parsed.protocol === "https:") return parsed.toString();
  } catch {
    // Reject unsafe URL schemes
  }
  return "";
}

function sanitizeUsername(raw: unknown): string {
  const clean = String(raw || "fan")
    .trim()
    .replace(/^@+/, "")
    .replace(/[^a-zA-Z0-9._-]/g, "")
    .slice(0, 32);
  return clean || "sportsfan";
}

function extractEntityLogo(entity: any, comp?: any): string {
  const candidates = [
    entity?.logo,
    Array.isArray(entity?.logos) ? entity.logos[0]?.href : "",
    comp?.team?.logo,
    Array.isArray(comp?.team?.logos) ? comp.team.logos[0]?.href : "",
    entity?.flag?.href,
    comp?.athlete?.flag?.href,
    entity?.headshot?.href,
    comp?.athlete?.headshot?.href,
  ];
  for (const candidate of candidates) {
    const clean = safeAvatarUrl(candidate);
    if (clean) return clean;
  }
  return "";
}

function formatLeagueFromSlug(slug: unknown, fallback: string): string {
  const raw = String(slug || "").trim();
  if (!raw) return fallback;
  const cleaned = raw.replace(/^\d{4}(?:-\d{2,4})?-/, "").replace(/-/g, " ").trim();
  if (!cleaned) return fallback;
  return cleaned
    .split(/\s+/)
    .map((w) => {
      const upper = w.toUpperCase();
      if (["MLS", "UEFA", "FIFA", "CONCACAF", "AFCON", "FA", "EFL", "KBO", "NPB", "IPL", "ATP", "WTA", "PGA", "LPGA", "UFC", "NBA", "WNBA", "NFL", "MLB", "NHL", "NCAA"].includes(upper)) {
        return upper;
      }
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ")
    .slice(0, 48);
}

function formatUtcKickoff(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "Upcoming";
    return (
      dt.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC",
      }) + " UTC"
    );
  } catch {
    return "Upcoming";
  }
}

function buildDeterministicKeyMoments(input: {
  sport: string;
  status: "in" | "pre" | "post";
  clock: string;
  period: number;
  homeName: string;
  awayName: string;
  homeCode: string;
  awayCode: string;
  homeScore: number;
  awayScore: number;
  homeTeamId: string;
  competition: any;
  startTime: string;
}): string[] {
  const {
    sport, status, clock, period, homeName, awayName, homeCode, awayCode,
    homeScore, awayScore, homeTeamId, competition, startTime,
  } = input;
  const moments: string[] = [];
  const details = Array.isArray(competition?.details) ? competition.details : [];

  if (details.length > 0) {
    const chronological = [...details].reverse();
    let runningHome = homeScore;
    let runningAway = awayScore;
    for (const item of chronological) {
      if (moments.length >= 3) break;
      const clockText = String(item?.clock?.displayValue || "").trim();
      const typeText = String(item?.type?.text || "").trim();
      const isGoal = Boolean(item?.scoringPlay) || /goal|penalty|touchdown|home run/i.test(typeText);
      const isCard = Boolean(item?.redCard || item?.yellowCard) || /card/i.test(typeText);
      const athlete = item?.athletesInvolved?.[0]?.shortName || item?.athletesInvolved?.[0]?.displayName || "";
      const isHomeEvent = String(item?.team?.id || "") === String(homeTeamId || "");
      const teamLabel = isHomeEvent ? homeName : awayName;

      if (isGoal) {
        const scoreTag = `(${runningHome}-${runningAway})`;
        const qualifier = item?.ownGoal ? " (OG)" : item?.penaltyKick ? " (Pen)" : "";
        const prefix = clockText ? `${clockText} — ` : "";
        if (athlete) {
          moments.push(`${prefix}${athlete}${qualifier} scores for ${teamLabel} ${scoreTag}`);
        } else {
          moments.push(`${prefix}${teamLabel} scores ${scoreTag}`);
        }
        if (isHomeEvent) runningHome = Math.max(0, runningHome - 1);
        else runningAway = Math.max(0, runningAway - 1);
      } else if (isCard && athlete) {
        const cardLabel = item?.redCard ? "Red card" : "Yellow card";
        const prefix = clockText ? `${clockText} — ` : "";
        moments.push(`${prefix}${cardLabel}: ${athlete} (${teamLabel})`);
      }
    }
  }

  const lastPlayText = String(competition?.situation?.lastPlay?.text || "").trim();
  if (lastPlayText && moments.length < 3) {
    const trimmed = lastPlayText.length > 84 ? `${lastPlayText.slice(0, 81)}...` : lastPlayText;
    moments.push(`${clock ? `${clock} — ` : ""}${trimmed}`);
  }

  if (status === "in" && moments.length < 3) {
    if (sport === "soccer" && (period >= 2 || /HT/i.test(clock))) {
      moments.push(`HT — ${homeName} vs ${awayName} level at the break`);
    } else if (period >= 2) {
      const margin = Math.abs(homeScore - awayScore);
      const leader = homeScore === awayScore
        ? `Tied ${homeScore}-${awayScore}`
        : `${homeScore > awayScore ? homeName : awayName} leads by ${margin}`;
      moments.push(`${clock || `P${period}`} — ${leader} (${homeCode} ${homeScore}-${awayScore} ${awayCode})`);
    }
  }

  if (moments.length < 3) {
    if (status === "in") {
      if (homeScore === awayScore) {
        moments.push(`All square at ${homeScore}-${awayScore} (${clock || "LIVE"})`);
      } else {
        const leader = homeScore > awayScore ? homeName : awayName;
        moments.push(`${leader} in front ${homeScore}-${awayScore} · ${clock || "In progress"}`);
      }
    } else if (status === "post") {
      if (homeScore === awayScore) {
        moments.push(`Full Time — ${homeName} ${homeScore}-${awayScore} ${awayName}`);
      } else {
        const winner = homeScore > awayScore ? homeName : awayName;
        const winnerScore = Math.max(homeScore, awayScore);
        const loserScore = Math.min(homeScore, awayScore);
        moments.push(`Final — ${winner} wins ${winnerScore}-${loserScore}`);
      }
    } else {
      moments.push(`Scheduled: ${formatUtcKickoff(startTime)}`);
      moments.push(`Live discussion open for #${homeCode}vs${awayCode}`);
    }
  }

  const venue = String(competition?.venue?.fullName || "").trim();
  if (venue && moments.length < 3) {
    moments.push(`Venue: ${venue}`);
  }

  return moments.slice(0, 3);
}

function computeTrendingScore(params: {
  status: "in" | "pre" | "post";
  homeScore: number;
  awayScore: number;
  postCount: number;
  recentPosts5m: number;
  sport: string;
}): number {
  const diff = Math.abs(params.homeScore - params.awayScore);
  let closeGameBonus = 0;
  if (params.status === "in") {
    closeGameBonus += 60;
    if (params.sport === "nba" && diff <= 8) closeGameBonus += 35;
    else if (params.sport === "nfl" && diff <= 7) closeGameBonus += 35;
    else if (diff <= 1) closeGameBonus += 40;
    else if (diff <= 2) closeGameBonus += 20;
  } else if (params.status === "pre") {
    closeGameBonus += 15;
  } else {
    closeGameBonus += 5;
  }
  return Number((params.recentPosts5m * 10 + params.postCount + closeGameBonus).toFixed(2));
}

function encodeWsTextFrame(text: string): Buffer {
  const payload = Buffer.from(text, "utf8");
  const len = payload.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function encodeWsPongFrame(payload: Buffer): Buffer {
  const len = Math.min(payload.length, 125);
  const frame = Buffer.alloc(2 + len);
  frame[0] = 0x8a;
  frame[1] = len;
  payload.copy(frame, 2, 0, len);
  return frame;
}

class LiveSportsRuntime {
  private events = new Map<string, LiveSportEvent>();
  private postsByThread = new Map<string, MatchThreadPost[]>();
  private rooms = new Map<string, Set<Duplex>>();
  private lastSyncAt = 0;
  private syncingPromise: Promise<void> | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  startBackgroundSync(): void {
    if (this.timer) return;
    void this.syncNow();
    this.timer = setInterval(() => {
      void this.syncNow();
    }, 60_000);
    if (typeof this.timer.unref === "function") this.timer.unref();
  }

  private getThreadStats(threadId: string, now: number): { postCount: number; recentPosts5m: number } {
    const list = this.postsByThread.get(threadId) || [];
    const fiveMinAgo = now - 5 * 60 * 1000;
    let postCount = 0;
    let recentPosts5m = 0;
    for (const p of list) {
      if (p.is_system_event) continue;
      postCount += 1;
      if (p.created_at >= fiveMinAgo) recentPosts5m += 1;
    }
    return { postCount, recentPosts5m };
  }

  broadcast(threadId: string, payload: unknown): void {
    const sockets = this.rooms.get(threadId);
    if (!sockets || sockets.size === 0) return;
    const frame = encodeWsTextFrame(JSON.stringify(payload));
    for (const sock of sockets) {
      if (sock.destroyed || !sock.writable) {
        sockets.delete(sock);
        continue;
      }
      try {
        sock.write(frame);
      } catch {
        sockets.delete(sock);
        try { sock.destroy(); } catch {}
      }
    }
  }

  async ensureSynced(): Promise<void> {
    if (this.events.size > 0 && Date.now() - this.lastSyncAt < 55_000) return;
    await this.syncNow();
  }

  private upsertSyncedEvent(incoming: Omit<LiveSportEvent, "post_count" | "recent_posts_5m" | "trending_score" | "updated_at">, now: number): void {
    const { postCount, recentPosts5m } = this.getThreadStats(incoming.thread_id, now);
    const trendingScore = computeTrendingScore({
      status: incoming.status,
      homeScore: incoming.home_score,
      awayScore: incoming.away_score,
      postCount,
      recentPosts5m,
      sport: incoming.sport,
    });

    const prev = this.events.get(incoming.id);
    const nextEvent: LiveSportEvent = {
      ...incoming,
      post_count: postCount,
      recent_posts_5m: recentPosts5m,
      trending_score: trendingScore,
      updated_at: now,
    };

    this.events.set(incoming.id, nextEvent);

    const scoreChanged =
      Boolean(prev) && (prev!.home_score !== incoming.home_score || prev!.away_score !== incoming.away_score);
    const detailChanged =
      Boolean(prev) &&
      (prev!.clock !== incoming.clock ||
        prev!.status !== incoming.status ||
        JSON.stringify(prev!.factual_summary) !== JSON.stringify(incoming.factual_summary));

    if (scoreChanged && prev) {
      const scoringTeam = incoming.home_score > prev.home_score ? incoming.home_name : incoming.away_name;
      const alertPost: MatchThreadPost = {
        id: `sys-${crypto.randomUUID()}`,
        thread_id: incoming.thread_id,
        username: "LiveScore",
        avatar_url: "",
        content: `SCORE UPDATE (${incoming.clock}): ${scoringTeam} scores — ${incoming.home_code} ${incoming.home_score} - ${incoming.away_score} ${incoming.away_code} #${incoming.home_code}vs${incoming.away_code}`,
        is_system_event: 1,
        created_at: now,
      };
      const existingPosts = this.postsByThread.get(incoming.thread_id) || [];
      existingPosts.unshift(alertPost);
      this.postsByThread.set(incoming.thread_id, existingPosts.slice(0, 120));
      this.broadcast(incoming.thread_id, { type: "post:new", post: alertPost, event: nextEvent });
    }

    if (scoreChanged || detailChanged) {
      this.broadcast(incoming.thread_id, { type: "match:update", event: nextEvent });
    }
  }

  private async syncOptionalInternationalFeeds(now: number): Promise<void> {
    const apiSportsKey = String(process.env.API_SPORTS_KEY || "").trim();
    const cricketKey = String(process.env.CRICKET_API_KEY || "").trim();
    const today = new Date().toISOString().slice(0, 10);

    const tasks: Promise<void>[] = [];

    if (apiSportsKey) {
      // KBO (South Korea, id: 5) & NPB (Japan, id: 2)
      tasks.push(
        (async () => {
          try {
            const res = await fetch(`https://v1.baseball.api-sports.io/games?date=${today}`, {
              headers: { "x-apisports-key": apiSportsKey, Accept: "application/json" },
              signal: AbortSignal.timeout(9000),
            });
            if (!res.ok) return;
            const data = (await res.json()) as { response?: any[] };
            for (const g of Array.isArray(data?.response) ? data.response : []) {
              const lid = Number(g?.league?.id || 0);
              if (lid !== 5 && lid !== 2) continue;
              const league = lid === 5 ? "KBO League (KR)" : "NPB (JP)";
              const homeName = String(g?.teams?.home?.name || "Home").trim();
              const awayName = String(g?.teams?.away?.name || "Away").trim();
              const homeCode = makeCode("", homeName);
              const awayCode = makeCode("", awayName);
              const homeScore = Number(g?.scores?.home?.total ?? 0) || 0;
              const awayScore = Number(g?.scores?.away?.total ?? 0) || 0;
              const st = String(g?.status?.short || "NS").toUpperCase();
              const status: "in" | "pre" | "post" = st.startsWith("IN") ? "in" : ["FT", "AOT", "FIN"].includes(st) ? "post" : "pre";
              const clock = status === "in" ? String(g?.status?.long || st) : status === "post" ? "FINAL" : formatUtcKickoff(g?.date);
              const id = `mlb-intl-${String(g.id || `${homeCode}-${awayCode}`).replace(/[^a-zA-Z0-9_-]/g, "")}`;
              this.upsertSyncedEvent({
                id,
                sport: "mlb",
                league,
                status,
                clock,
                home_code: homeCode,
                home_name: homeName,
                home_color: hashColor(homeCode, 0),
                home_logo: safeAvatarUrl(g?.teams?.home?.logo),
                home_score: homeScore,
                away_code: awayCode,
                away_name: awayName,
                away_color: hashColor(awayCode, 1),
                away_logo: safeAvatarUrl(g?.teams?.away?.logo),
                away_score: awayScore,
                factual_summary: [
                  `${league}: ${homeName} ${homeScore} - ${awayScore} ${awayName}`,
                  status === "in" ? `Live — ${clock}` : `First Pitch: ${formatUtcKickoff(g?.date)}`,
                  `Join discussion #${homeCode}vs${awayCode}`,
                ],
                start_time: String(g?.date || new Date().toISOString()),
                thread_id: `match-${id}`,
              }, now);
            }
          } catch {}
        })()
      );

      // EuroLeague Basketball (id: 120)
      tasks.push(
        (async () => {
          try {
            const res = await fetch(`https://v1.basketball.api-sports.io/games?date=${today}`, {
              headers: { "x-apisports-key": apiSportsKey, Accept: "application/json" },
              signal: AbortSignal.timeout(9000),
            });
            if (!res.ok) return;
            const data = (await res.json()) as { response?: any[] };
            for (const g of Array.isArray(data?.response) ? data.response : []) {
              if (Number(g?.league?.id || 0) !== 120) continue;
              const league = String(g?.league?.name || "EuroLeague");
              const homeName = String(g?.teams?.home?.name || "Home").trim();
              const awayName = String(g?.teams?.away?.name || "Away").trim();
              const homeCode = makeCode("", homeName);
              const awayCode = makeCode("", awayName);
              const homeScore = Number(g?.scores?.home?.total ?? 0) || 0;
              const awayScore = Number(g?.scores?.away?.total ?? 0) || 0;
              const st = String(g?.status?.short || "NS").toUpperCase();
              const status: "in" | "pre" | "post" = ["Q1", "Q2", "Q3", "Q4", "OT", "HT"].includes(st) ? "in" : ["FT", "AOT"].includes(st) ? "post" : "pre";
              const clock = status === "in" ? `${st} ${g?.status?.timer || ""}`.trim() : status === "post" ? "FINAL" : formatUtcKickoff(g?.date);
              const id = `nba-euro-${String(g.id || `${homeCode}-${awayCode}`).replace(/[^a-zA-Z0-9_-]/g, "")}`;
              this.upsertSyncedEvent({
                id,
                sport: "nba",
                league,
                status,
                clock,
                home_code: homeCode,
                home_name: homeName,
                home_color: hashColor(homeCode, 0),
                home_logo: safeAvatarUrl(g?.teams?.home?.logo),
                home_score: homeScore,
                away_code: awayCode,
                away_name: awayName,
                away_color: hashColor(awayCode, 1),
                away_logo: safeAvatarUrl(g?.teams?.away?.logo),
                away_score: awayScore,
                factual_summary: [
                  `${league}: ${homeName} ${homeScore} - ${awayScore} ${awayName}`,
                  status === "in" ? `Live — ${clock}` : `Tipoff: ${formatUtcKickoff(g?.date)}`,
                  `EuroLeague #${homeCode}vs${awayCode}`,
                ],
                start_time: String(g?.date || new Date().toISOString()),
                thread_id: `match-${id}`,
              }, now);
            }
          } catch {}
        })()
      );
    }

    if (cricketKey) {
      tasks.push(
        (async () => {
          try {
            const res = await fetch(`https://api.cricapi.com/v1/currentMatches?apikey=${encodeURIComponent(cricketKey)}&offset=0`, {
              headers: { Accept: "application/json" },
              signal: AbortSignal.timeout(9000),
            });
            if (!res.ok) return;
            const data = (await res.json()) as { data?: any[] };
            for (const m of (Array.isArray(data?.data) ? data.data : []).slice(0, 14)) {
              const teams = Array.isArray(m?.teams) ? m.teams : [];
              if (teams.length < 2) continue;
              const homeName = String(teams[0] || "Team 1").trim();
              const awayName = String(teams[1] || "Team 2").trim();
              const homeCode = makeCode(m?.teamInfo?.[0]?.shortname, homeName);
              const awayCode = makeCode(m?.teamInfo?.[1]?.shortname, awayName);
              const scores = Array.isArray(m?.score) ? m.score : [];
              const homeScore = Number(scores[0]?.r ?? 0) || 0;
              const awayScore = Number(scores[1]?.r ?? 0) || 0;
              const status: "in" | "pre" | "post" = m?.matchEnded ? "post" : m?.matchStarted ? "in" : "pre";
              const clock = status === "in" ? (scores[0]?.o ? `${scores[0].o} ov` : "LIVE") : status === "post" ? "FINAL" : formatUtcKickoff(m?.dateTimeGMT || m?.date);
              const league = `${String(m?.matchType || "T20").toUpperCase()} Cricket`;
              const id = `cricket-${String(m.id || `${homeCode}-${awayCode}`).replace(/[^a-zA-Z0-9_-]/g, "")}`;
              this.upsertSyncedEvent({
                id,
                sport: "cricket",
                league,
                status,
                clock,
                home_code: homeCode,
                home_name: homeName,
                home_color: hashColor(homeCode, 0),
                home_logo: safeAvatarUrl(m?.teamInfo?.[0]?.img),
                home_score: homeScore,
                away_code: awayCode,
                away_name: awayName,
                away_color: hashColor(awayCode, 1),
                away_logo: safeAvatarUrl(m?.teamInfo?.[1]?.img),
                away_score: awayScore,
                factual_summary: [
                  String(m?.status || `${homeName} vs ${awayName}`).slice(0, 90),
                  scores.length ? scores.slice(0, 2).map((s: any) => `${s.r ?? 0}/${s.w ?? 0} (${s.o ?? 0} ov)`).join(" · ") : formatUtcKickoff(m?.dateTimeGMT || m?.date),
                  m?.venue ? `Venue: ${String(m.venue).slice(0, 70)}` : `Cricket #${homeCode}vs${awayCode}`,
                ],
                start_time: String(m?.dateTimeGMT || m?.date || new Date().toISOString()),
                thread_id: `match-${id}`,
              }, now);
            }
          } catch {}
        })()
      );
    }

    if (tasks.length) await Promise.allSettled(tasks);
  }

  async syncNow(): Promise<void> {
    if (this.syncingPromise) return this.syncingPromise;
    this.syncingPromise = (async () => {
      const now = Date.now();
      await Promise.allSettled([
        ...ESPN_FEEDS.map(async (feed) => {
          try {
            const res = await fetch(feed.url, {
              headers: { Accept: "application/json", "User-Agent": "OldtimeLiveSports/2.0" },
              signal: AbortSignal.timeout(9000),
            });
            if (!res.ok) return;
            const data = (await res.json()) as { events?: any[] };
            const rawEvents = Array.isArray(data?.events) ? data.events.slice(0, feed.maxEvents || 12) : [];
            for (const ev of rawEvents) {
              const leagueName =
                feed.sport === "soccer"
                  ? formatLeagueFromSlug(ev?.season?.slug, feed.league)
                  : String(ev?.league?.name || feed.league);

              // Tennis groupings
              if (feed.isTennis && Array.isArray(ev?.groupings) && ev.groupings.length > 0) {
                for (const grp of ev.groupings) {
                  for (const comp of (Array.isArray(grp?.competitions) ? grp.competitions : []).slice(0, 4)) {
                    const competitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
                    if (competitors.length < 2) continue;
                    const p1 = competitors[0];
                    const p2 = competitors[1];
                    const p1Name = String(p1?.athlete?.shortName || p1?.athlete?.displayName || "Player 1").trim();
                    const p2Name = String(p2?.athlete?.shortName || p2?.athlete?.displayName || "Player 2").trim();
                    const homeCode = makeCode(p1?.athlete?.flag?.alt, p1Name);
                    const awayCode = makeCode(p2?.athlete?.flag?.alt, p2Name);
                    const homeSets = Array.isArray(p1?.linescores) ? p1.linescores.filter((s: any) => s?.winner).length : 0;
                    const awaySets = Array.isArray(p2?.linescores) ? p2.linescores.filter((s: any) => s?.winner).length : 0;
                    const rawState = String(comp?.status?.type?.state || ev?.status?.type?.state || "pre").toLowerCase();
                    const status: "in" | "pre" | "post" = rawState === "in" ? "in" : rawState === "post" ? "post" : "pre";
                    const clock = String(comp?.status?.type?.shortDetail || (status === "in" ? "LIVE" : status === "post" ? "FINAL" : "UPCOMING")).trim();
                    const id = `${feed.sport}-${String(comp.id || ev.id).replace(/[^a-zA-Z0-9_-]/g, "")}`;
                    this.upsertSyncedEvent({
                      id,
                      sport: feed.sport,
                      league: leagueName,
                      status,
                      clock,
                      home_code: homeCode,
                      home_name: p1Name,
                      home_color: hashColor(homeCode, 0),
                      home_logo: extractEntityLogo(p1?.athlete, p1),
                      home_score: homeSets,
                      away_code: awayCode,
                      away_name: p2Name,
                      away_color: hashColor(awayCode, 1),
                      away_logo: extractEntityLogo(p2?.athlete, p2),
                      away_score: awaySets,
                      factual_summary: [
                        `${String(ev?.shortName || ev?.name || leagueName)} — ${String(grp?.grouping?.displayName || "Singles")}`,
                        formatUtcKickoff(comp.date || ev.date),
                        `Tennis #${homeCode}vs${awayCode}`,
                      ],
                      start_time: String(comp.date || ev.date || new Date().toISOString()),
                      thread_id: `match-${id}`,
                    }, now);
                  }
                }
                continue;
              }

              // Motorsport (F1/NASCAR/IndyCar) & Golf leaderboards
              if (feed.isLeaderboard) {
                const comps = Array.isArray(ev?.competitions) ? ev.competitions : [];
                const comp = comps[comps.length - 1];
                const competitors = Array.isArray(comp?.competitors)
                  ? [...comp.competitors].sort((a: any, b: any) => Number(a.order || 999) - Number(b.order || 999))
                  : [];
                if (competitors.length < 2) continue;
                const l1 = competitors[0];
                const l2 = competitors[1];
                const l3 = competitors[2];
                const p1Name = String(l1?.athlete?.shortName || l1?.athlete?.displayName || "P1").trim();
                const p2Name = String(l2?.athlete?.shortName || l2?.athlete?.displayName || "P2").trim();
                const p3Name = String(l3?.athlete?.shortName || l3?.athlete?.displayName || "").trim();
                const homeCode = makeCode(String(p1Name).split(" ").pop(), p1Name);
                const awayCode = makeCode(String(p2Name).split(" ").pop(), p2Name);
                const rawState = String(comp?.status?.type?.state || ev?.status?.type?.state || "pre").toLowerCase();
                const status: "in" | "pre" | "post" = rawState === "in" ? "in" : rawState === "post" ? "post" : "pre";
                const clock = String(comp?.status?.type?.shortDetail || ev?.status?.type?.shortDetail || (status === "in" ? "LIVE" : status === "post" ? "FINAL" : "UPCOMING")).trim();
                const id = `${feed.sport}-${String(ev.id || `${homeCode}-${awayCode}`).replace(/[^a-zA-Z0-9_-]/g, "")}`;
                this.upsertSyncedEvent({
                  id,
                  sport: feed.sport,
                  league: leagueName,
                  status,
                  clock,
                  home_code: homeCode,
                  home_name: p1Name,
                  home_color: hashColor(homeCode, 0),
                  home_logo: extractEntityLogo(l1?.athlete, l1),
                  home_score: 1,
                  away_code: awayCode,
                  away_name: p2Name,
                  away_color: hashColor(awayCode, 1),
                  away_logo: extractEntityLogo(l2?.athlete, l2),
                  away_score: 2,
                  factual_summary: [
                    String(ev?.shortName || ev?.name || leagueName),
                    `P1 ${p1Name} · P2 ${p2Name}${p3Name ? ` · P3 ${p3Name}` : ""}`,
                    comp?.venue?.fullName || ev?.circuit?.fullName
                      ? String(comp?.venue?.fullName || ev?.circuit?.fullName)
                      : formatUtcKickoff(comp?.date || ev?.date),
                  ],
                  start_time: String(comp?.date || ev?.date || new Date().toISOString()),
                  thread_id: `match-${id}`,
                }, now);
                continue;
              }

              // Standard 2-competitor game
              const comp = ev?.competitions?.[0];
              const competitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
              if (competitors.length < 2) continue;

              const homeComp = competitors.find((c: any) => c.homeAway === "home") || competitors[0];
              const awayComp = competitors.find((c: any) => c.homeAway === "away") || competitors[1];
              const homeEntity = homeComp.team || homeComp.athlete || {};
              const awayEntity = awayComp.team || awayComp.athlete || {};

              const homeName = String(homeEntity.shortDisplayName || homeEntity.displayName || homeEntity.name || "Home").trim();
              const awayName = String(awayEntity.shortDisplayName || awayEntity.displayName || awayEntity.name || "Away").trim();
              const homeCode = makeCode(homeEntity.abbreviation, homeName);
              const awayCode = makeCode(awayEntity.abbreviation, awayName);
              const homeColor = normalizeHexColor(homeEntity.color, homeCode, 0);
              const awayColor = normalizeHexColor(awayEntity.color, awayCode, 1);

              const rawState = String(ev?.status?.type?.state || comp?.status?.type?.state || "pre").toLowerCase();
              const status: "in" | "pre" | "post" = rawState === "in" ? "in" : rawState === "post" ? "post" : "pre";
              const period = Number(ev?.status?.period || comp?.status?.period || 0);
              const clockRaw = String(
                ev?.status?.type?.shortDetail || ev?.status?.displayClock || comp?.status?.type?.shortDetail || ""
              ).trim();
              const clock = status === "in" ? (clockRaw || "LIVE") : status === "post" ? "FINAL" : (clockRaw || "UPCOMING");

              const homeScore = Number.parseInt(String(homeComp.score ?? "0"), 10) || 0;
              const awayScore = Number.parseInt(String(awayComp.score ?? "0"), 10) || 0;
              const id = `${feed.sport}-${String(ev.id || `${homeCode}-${awayCode}`).replace(/[^a-zA-Z0-9_-]/g, "")}`;
              const threadId = `match-${id}`;
              const startTime = String(ev.date || comp.date || new Date().toISOString());

              const moments = buildDeterministicKeyMoments({
                sport: feed.sport,
                status,
                clock,
                period,
                homeName,
                awayName,
                homeCode,
                awayCode,
                homeScore,
                awayScore,
                homeTeamId: String(homeComp.id || homeEntity.id || ""),
                competition: comp,
                startTime,
              });

              const homeLogo = extractEntityLogo(homeEntity, homeComp);
              const awayLogo = extractEntityLogo(awayEntity, awayComp);

              this.upsertSyncedEvent({
                id,
                sport: feed.sport,
                league: leagueName,
                status,
                clock,
                home_code: homeCode,
                home_name: homeName,
                home_color: homeColor,
                home_logo: homeLogo,
                home_score: homeScore,
                away_code: awayCode,
                away_name: awayName,
                away_color: awayColor,
                away_logo: awayLogo,
                away_score: awayScore,
                factual_summary: moments,
                start_time: startTime,
                thread_id: threadId,
              }, now);
            }
          } catch {
            // Skip unavailable league endpoint gracefully
          }
        }),
        this.syncOptionalInternationalFeeds(now),
      ]);

      // 24h auto-prune of posts
      const cutoff = now - 24 * 60 * 60 * 1000;
      for (const [tid, list] of this.postsByThread.entries()) {
        const filtered = list.filter((p) => p.created_at >= cutoff);
        if (filtered.length !== list.length) this.postsByThread.set(tid, filtered);
      }

      this.lastSyncAt = Date.now();
    })().finally(() => {
      this.syncingPromise = null;
    });
    return this.syncingPromise;
  }

  getEvents(sportParam: string): {
    events: LiveSportEvent[];
    liveSports: Record<string, number>;
    totalPosts: number;
    syncedAt: number;
  } {
    const sport = VALID_SPORTS.has(sportParam) ? sportParam : "all";
    const all = [...this.events.values()];
    const liveSports: Record<string, number> = {};
    let totalPosts = 0;

    for (const ev of all) {
      totalPosts += ev.post_count;
      if (ev.status === "in") {
        liveSports[ev.sport] = (liveSports[ev.sport] || 0) + 1;
      }
    }

    const rank = (s: string) => (s === "in" ? 0 : s === "pre" ? 1 : 2);
    const filtered = (sport === "all" ? all : all.filter((e) => e.sport === sport)).sort((a, b) => {
      const rDiff = rank(a.status) - rank(b.status);
      if (rDiff !== 0) return rDiff;
      if (b.trending_score !== a.trending_score) return b.trending_score - a.trending_score;
      return a.start_time.localeCompare(b.start_time);
    });

    return {
      events: filtered.slice(0, 80),
      liveSports,
      totalPosts,
      syncedAt: this.lastSyncAt || Date.now(),
    };
  }

  getThreadPosts(threadId: string): MatchThreadPost[] {
    return (this.postsByThread.get(threadId) || []).slice(0, 80);
  }

  addPost(threadId: string, input: { username: unknown; avatar_url: unknown; content: unknown }): {
    post: MatchThreadPost;
    event: LiveSportEvent | null;
  } | { error: string } {
    const content = String(input.content || "").trim().slice(0, 280);
    if (!content) return { error: "Post content is required" };
    const now = Date.now();
    const post: MatchThreadPost = {
      id: `p-${crypto.randomUUID()}`,
      thread_id: threadId,
      username: sanitizeUsername(input.username),
      avatar_url: safeAvatarUrl(input.avatar_url),
      content,
      is_system_event: 0,
      created_at: now,
    };

    const existing = this.postsByThread.get(threadId) || [];
    existing.unshift(post);
    this.postsByThread.set(threadId, existing.slice(0, 120));

    let updatedEvent: LiveSportEvent | null = null;
    for (const ev of this.events.values()) {
      if (ev.thread_id === threadId) {
        const { postCount, recentPosts5m } = this.getThreadStats(threadId, now);
        ev.post_count = postCount;
        ev.recent_posts_5m = recentPosts5m;
        ev.trending_score = computeTrendingScore({
          status: ev.status,
          homeScore: ev.home_score,
          awayScore: ev.away_score,
          postCount,
          recentPosts5m,
          sport: ev.sport,
        });
        ev.updated_at = now;
        updatedEvent = ev;
        break;
      }
    }

    this.broadcast(threadId, { type: "post:new", post, event: updatedEvent });
    return { post, event: updatedEvent };
  }

  handleWsUpgrade(request: IncomingMessage, socket: Duplex): boolean {
    const reqUrl = new URL(request.url || "/", "http://localhost");
    const match = reqUrl.pathname.match(/^\/ws\/match\/([^/]+)$/);
    if (!match) return false;

    const threadId = decodeURIComponent(match[1]);
    if (!THREAD_ID_RE.test(threadId)) {
      socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
      return true;
    }

    const key = request.headers["sec-websocket-key"];
    if (!key || typeof key !== "string") {
      socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
      return true;
    }

    const accept = crypto.createHash("sha1").update(key + WS_GUID).digest("base64");
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\n" +
      "Upgrade: websocket\r\n" +
      "Connection: Upgrade\r\n" +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
    );

    let set = this.rooms.get(threadId);
    if (!set) {
      set = new Set();
      this.rooms.set(threadId, set);
    }
    set.add(socket);

    try {
      socket.write(encodeWsTextFrame(JSON.stringify({ type: "room:connected", viewers: set.size })));
    } catch {}

    const cleanup = () => {
      const room = this.rooms.get(threadId);
      if (room) {
        room.delete(socket);
        if (room.size === 0) this.rooms.delete(threadId);
      }
    };

    socket.on("data", (buf: Buffer) => {
      if (buf.length < 2) return;
      const opcode = buf[0] & 0x0f;
      if (opcode === 0x8) {
        cleanup();
        try { socket.end(); } catch {}
      } else if (opcode === 0x9) {
        // Respond to WS ping with pong
        try { socket.write(encodeWsPongFrame(Buffer.alloc(0))); } catch {}
      }
    });
    socket.on("close", cleanup);
    socket.on("error", cleanup);
    return true;
  }
}

const runtime = new LiveSportsRuntime();

function writeJson(response: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": String(Buffer.byteLength(body)),
  });
  response.end(body);
}

export function attachLiveSportsRoutes(
  middlewares: { use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void },
  httpServer: http.Server | null
): void {
  runtime.startBackgroundSync();

  middlewares.use((request, response, next) => {
    const rawUrl = request.url || "";
    const parsed = new URL(rawUrl, "http://localhost");
    const pathname = parsed.pathname;
    const method = (request.method || "GET").toUpperCase();

    // 1. Exact GET /api/sports (does NOT shadow /api/sports/workouts/...)
    if (pathname === "/api/sports" && method === "GET") {
      const sport = String(parsed.searchParams.get("sport") || "all").toLowerCase();
      void runtime
        .ensureSynced()
        .then(() => {
          writeJson(response, 200, runtime.getEvents(sport));
        })
        .catch(() => {
          writeJson(response, 200, runtime.getEvents(sport));
        });
      return;
    }

    // 2. GET /api/thread/:id
    const threadGet = pathname.match(/^\/api\/thread\/([^/]+)$/);
    if (threadGet && method === "GET") {
      const threadId = decodeURIComponent(threadGet[1]);
      if (!THREAD_ID_RE.test(threadId)) {
        writeJson(response, 400, { error: "Invalid thread id" });
        return;
      }
      writeJson(response, 200, { threadId, posts: runtime.getThreadPosts(threadId) });
      return;
    }

    // 3. POST /api/thread/:id/post
    const threadPost = pathname.match(/^\/api\/thread\/([^/]+)\/post$/);
    if (threadPost && method === "POST") {
      const threadId = decodeURIComponent(threadPost[1]);
      if (!THREAD_ID_RE.test(threadId)) {
        writeJson(response, 400, { error: "Invalid thread id" });
        return;
      }
      const chunks: Buffer[] = [];
      let totalBytes = 0;
      request.on("data", (chunk) => {
        totalBytes += chunk.length;
        if (totalBytes <= 16_384) chunks.push(Buffer.from(chunk));
      });
      request.on("end", () => {
        try {
          const parsedBody = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
          const result = runtime.addPost(threadId, parsedBody);
          if ("error" in result) {
            writeJson(response, 400, result);
            return;
          }
          writeJson(response, 201, result);
        } catch {
          writeJson(response, 400, { error: "Invalid JSON body" });
        }
      });
      return;
    }

    next();
  });

  if (httpServer) {
    httpServer.on("upgrade", (request: IncomingMessage, socket: Duplex) => {
      if (request.url?.startsWith("/ws/match/")) {
        runtime.handleWsUpgrade(request, socket);
      }
    });
  }
}
