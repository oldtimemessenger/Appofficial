/**
 * Oldtime Live Sports — 100% Cloudflare Edge Backend
 * Stack: Cloudflare Workers + Cloudflare D1 (SQLite) + Cloudflare Durable Objects (WebSockets)
 * Cost: $0/month on Cloudflare Free Tier
 *
 * Copyright & Trademark Safety:
 * - Zero AI calls & zero scraped articles: deterministic rule/template Key Moments from raw ESPN facts.
 * - Zero external team or league logos: circular colored team abbreviation badges only.
 */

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

const ESPN_FEEDS = [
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

function hashColor(code, fallbackIndex = 0) {
  const clean = String(code || "").toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return DEFAULT_TEAM_PALETTE[(hash + fallbackIndex) % DEFAULT_TEAM_PALETTE.length];
}

function normalizeHexColor(raw, code, fallbackIndex = 0) {
  const stripped = String(raw || "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(stripped)) {
    // Avoid near-black team badges on dark cards
    const r = parseInt(stripped.slice(0, 2), 16);
    const g = parseInt(stripped.slice(2, 4), 16);
    const b = parseInt(stripped.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (luminance < 0.14) return hashColor(code, fallbackIndex);
    return `#${stripped.toUpperCase()}`;
  }
  return hashColor(code, fallbackIndex);
}

function makeCode(rawAbbr, name) {
  const abbr = String(rawAbbr || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (abbr.length >= 2 && abbr.length <= 4) return abbr.slice(0, 3);
  const words = String(name || "TBD").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] || ""}${words[1].slice(0, 2)}`.toUpperCase();
  }
  return String(words[0] || "TBD").slice(0, 3).toUpperCase();
}

function safeAvatarUrl(raw) {
  const str = String(raw || "").trim().slice(0, 500);
  if (!str) return "";
  if (str.startsWith("/")) return str;
  try {
    const parsed = new URL(str);
    if (parsed.protocol === "https:") return parsed.toString();
  } catch {
    // Disallow invalid or unsafe schemes
  }
  return "";
}

function sanitizeUsername(raw) {
  const clean = String(raw || "fan")
    .trim()
    .replace(/^@+/, "")
    .replace(/[^a-zA-Z0-9._-]/g, "")
    .slice(0, 32);
  return clean || "sportsfan";
}

function sportEmoji(sport, league = "") {
  const l = String(league || "").toLowerCase();
  if (l.includes("esports")) return "🎮";
  if (l.includes("streetball") || l.includes("basket")) return "🏀";
  if (l.includes("football") && !l.includes("soccer")) return "🏈";
  switch (sport) {
    case "soccer": return "⚽";
    case "nba": return "🏀";
    case "nfl": return "🏈";
    case "mlb": return "⚾";
    case "nhl": return "🏒";
    case "ufc": return "🥊";
    case "f1": return "🏎️";
    case "tennis": return "🎾";
    case "cricket": return "🏏";
    case "golf": return "⛳";
    case "rugby": return "🏉";
    default: return "🏟️";
  }
}

function formatLeagueFromSlug(slug, fallback) {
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

/**
 * Deterministic Non-AI Summary Engine
 * Converts raw ESPN scoreboard JSON facts into concise, copyright-safe Key Moments bullets.
 */
function buildDeterministicKeyMoments({
  sport,
  status,
  clock,
  period,
  homeName,
  awayName,
  homeCode,
  awayCode,
  homeScore,
  awayScore,
  homeTeamId,
  competition,
  startTime,
}) {
  const moments = [];
  const icon = sportEmoji(sport);
  const details = Array.isArray(competition?.details) ? competition.details : [];

  // 1. Soccer / NHL / NFL / MLB scoring details from ESPN competition.details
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
          moments.push(`${icon} ${prefix}${athlete}${qualifier} scores for ${teamLabel} ${scoreTag} ${icon}`);
        } else {
          moments.push(`${icon} ${prefix}${teamLabel} scores ${scoreTag} ${icon}`);
        }
        if (isHomeEvent) runningHome = Math.max(0, runningHome - 1);
        else runningAway = Math.max(0, runningAway - 1);
      } else if (isCard && athlete) {
        const cardEmoji = item?.redCard ? "🟥" : "🟨";
        const prefix = clockText ? `${clockText} — ` : "";
        moments.push(`${cardEmoji} ${prefix}${athlete} (${teamLabel}) booked`);
      }
    }
  }

  // 2. Last play / current situation fact (NBA / NFL / MLB / NHL)
  const lastPlayText = String(competition?.situation?.lastPlay?.text || "").trim();
  if (lastPlayText && moments.length < 3) {
    const trimmed = lastPlayText.length > 84 ? `${lastPlayText.slice(0, 81)}...` : lastPlayText;
    moments.push(`${icon} ${clock ? `${clock} — ` : ""}${trimmed}`);
  }

  // 3. Period / Halftime factual milestone
  if (status === "in" && moments.length < 3) {
    if (sport === "soccer" && (period >= 2 || /HT/i.test(clock))) {
      moments.push(`🌓 HT — ${homeName} vs ${awayName} level at the break`);
    } else if (period >= 2) {
      const margin = Math.abs(homeScore - awayScore);
      const leader = homeScore === awayScore
        ? `Tied ${homeScore} - ${awayScore}`
        : `${homeScore > awayScore ? homeName : awayName} leads by ${margin}`;
      moments.push(`⏱️ ${clock || `P${period}`} — ${leader} (${homeCode} ${homeScore}-${awayScore} ${awayCode})`);
    }
  }

  // 4. Status-aware deterministic baseline facts so every card has crisp factual context
  if (moments.length < 3) {
    if (status === "in") {
      if (homeScore === awayScore) {
        moments.push(`🔥 All square at ${homeScore}-${awayScore} (${clock || "LIVE"})`);
      } else {
        const leader = homeScore > awayScore ? homeName : awayName;
        moments.push(`📈 ${leader} in front ${homeScore}-${awayScore} • ${clock || "In progress"}`);
      }
    } else if (status === "post") {
      if (homeScore === awayScore) {
        moments.push(`🏁 Full Time — ${homeName} ${homeScore} - ${awayScore} ${awayName}`);
      } else {
        const winner = homeScore > awayScore ? homeName : awayName;
        const winnerScore = Math.max(homeScore, awayScore);
        const loserScore = Math.min(homeScore, awayScore);
        moments.push(`🏁 Final — ${winner} wins ${winnerScore}-${loserScore}`);
      }
    } else {
      const kickoff = formatUtcKickoff(startTime);
      moments.push(`🗓️ Scheduled kickoff: ${kickoff}`);
      moments.push(`💬 Thread open — drop pre-match predictions for #${homeCode}vs${awayCode}`);
    }
  }

  // Venue fact if still under 3 items
  const venue = String(competition?.venue?.fullName || "").trim();
  if (venue && moments.length < 3) {
    moments.push(`📍 Venue: ${venue}`);
  }

  return moments.slice(0, 3);
}

function formatUtcKickoff(iso) {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "Upcoming";
    return dt.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }) + " UTC";
  } catch {
    return "Upcoming";
  }
}

function computeTrendingScore({ status, homeScore, awayScore, postCount, recentPosts5m, sport }) {
  const diff = Math.abs(Number(homeScore || 0) - Number(awayScore || 0));
  let closeGameBonus = 0;
  if (status === "in") {
    closeGameBonus += 60; // Active live matches surface first
    if (sport === "nba" && diff <= 8) closeGameBonus += 35;
    else if (sport === "nfl" && diff <= 7) closeGameBonus += 35;
    else if (diff <= 1) closeGameBonus += 40;
    else if (diff <= 2) closeGameBonus += 20;
  } else if (status === "pre") {
    closeGameBonus += 15;
  } else {
    closeGameBonus += 5;
  }
  return Number((recentPosts5m * 10 + postCount + closeGameBonus).toFixed(2));
}

function normalizeEspnEvents(ev, feed) {
  const results = [];
  const sport = feed.sport;
  const leagueName =
    sport === "soccer"
      ? formatLeagueFromSlug(ev?.season?.slug, feed.league)
      : String(ev?.league?.name || feed.league);

  // Tennis events nest active matches inside ev.groupings[].competitions[]
  if (feed.isTennis && Array.isArray(ev?.groupings) && ev.groupings.length > 0) {
    for (const grp of ev.groupings) {
      const comps = Array.isArray(grp?.competitions) ? grp.competitions : [];
      for (const comp of comps.slice(0, 4)) {
        const competitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
        if (competitors.length < 2) continue;
        const p1 = competitors[0];
        const p2 = competitors[1];
        const p1Name = String(p1?.athlete?.shortName || p1?.athlete?.displayName || p1?.team?.displayName || "Player 1").trim();
        const p2Name = String(p2?.athlete?.shortName || p2?.athlete?.displayName || p2?.team?.displayName || "Player 2").trim();
        const homeCode = makeCode(p1?.athlete?.flag?.alt || "", p1Name);
        const awayCode = makeCode(p2?.athlete?.flag?.alt || "", p2Name);
        const homeSets = Array.isArray(p1?.linescores) ? p1.linescores.filter((s) => s?.winner).length : 0;
        const awaySets = Array.isArray(p2?.linescores) ? p2.linescores.filter((s) => s?.winner).length : 0;
        const rawState = String(comp?.status?.type?.state || ev?.status?.type?.state || "pre").toLowerCase();
        const status = rawState === "in" ? "in" : rawState === "post" ? "post" : "pre";
        const clock = String(comp?.status?.type?.shortDetail || (status === "in" ? "LIVE" : status === "post" ? "FINAL" : "UPCOMING")).trim();
        const eventId = `${sport}-${String(comp.id || ev.id).replace(/[^a-zA-Z0-9_-]/g, "")}`;
        const setLine = Array.isArray(p1?.linescores) && p1.linescores.length > 0
          ? p1.linescores.map((s, idx) => `${s.value ?? 0}-${p2?.linescores?.[idx]?.value ?? 0}`).join(", ")
          : "";
        const moments = [
          `🎾 ${String(ev?.shortName || ev?.name || leagueName)} — ${String(grp?.grouping?.displayName || "Singles")}`,
          setLine ? `📊 Sets: ${setLine}` : `🗓️ ${formatUtcKickoff(comp.date || ev.date)}`,
          status === "in" ? `🔥 Live court battle: ${p1Name} vs ${p2Name}` : `💬 Match Thread open for #${homeCode}vs${awayCode}`,
        ];
        results.push({
          id: eventId,
          sport,
          league: leagueName,
          status,
          clock,
          home_code: homeCode,
          home_name: p1Name,
          home_color: hashColor(homeCode, 0),
          home_score: homeSets,
          away_code: awayCode,
          away_name: p2Name,
          away_color: hashColor(awayCode, 1),
          away_score: awaySets,
          factual_summary: JSON.stringify(moments),
          factual_summary_list: moments,
          start_time: String(comp.date || ev.date || new Date().toISOString()),
          thread_id: `match-${eventId}`,
          is_local: 0,
          city: "",
          creator_id: "",
          updated_at: Date.now(),
        });
      }
    }
    return results;
  }

  // Motorsport (F1/NASCAR/IndyCar) & Golf (PGA/LPGA) leaderboard events
  if (feed.isLeaderboard) {
    const comps = Array.isArray(ev?.competitions) ? ev.competitions : [];
    const comp = comps[comps.length - 1];
    if (!comp) return results;
    const competitors = Array.isArray(comp.competitors) ? [...comp.competitors].sort((a, b) => Number(a.order || 999) - Number(b.order || 999)) : [];
    if (competitors.length < 2) return results;
    const leader1 = competitors[0];
    const leader2 = competitors[1];
    const leader3 = competitors[2];
    const p1Name = String(leader1?.athlete?.shortName || leader1?.athlete?.displayName || "P1").trim();
    const p2Name = String(leader2?.athlete?.shortName || leader2?.athlete?.displayName || "P2").trim();
    const p3Name = String(leader3?.athlete?.shortName || leader3?.athlete?.displayName || "").trim();
    const homeCode = makeCode(leader1?.athlete?.shortName?.split(" ").pop(), p1Name);
    const awayCode = makeCode(leader2?.athlete?.shortName?.split(" ").pop(), p2Name);
    const rawState = String(comp?.status?.type?.state || ev?.status?.type?.state || "pre").toLowerCase();
    const status = rawState === "in" ? "in" : rawState === "post" ? "post" : "pre";
    const clock = String(comp?.status?.type?.shortDetail || ev?.status?.type?.shortDetail || (status === "in" ? "LIVE" : status === "post" ? "FINAL" : "UPCOMING")).trim();
    const eventId = `${sport}-${String(ev.id || `${homeCode}-${awayCode}`).replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const icon = sportEmoji(sport);
    const moments = [
      `${icon} ${String(ev?.shortName || ev?.name || leagueName)}`,
      `🥇 P1 ${p1Name} • 🥈 P2 ${p2Name}${p3Name ? ` • 🥉 P3 ${p3Name}` : ""}`,
      comp?.venue?.fullName || ev?.circuit?.fullName
        ? `📍 ${String(comp?.venue?.fullName || ev?.circuit?.fullName)}`
        : `🗓️ ${formatUtcKickoff(comp.date || ev.date)}`,
    ];
    results.push({
      id: eventId,
      sport,
      league: leagueName,
      status,
      clock,
      home_code: homeCode,
      home_name: p1Name,
      home_color: hashColor(homeCode, 0),
      home_score: 1,
      away_code: awayCode,
      away_name: p2Name,
      away_color: hashColor(awayCode, 1),
      away_score: 2,
      factual_summary: JSON.stringify(moments),
      factual_summary_list: moments,
      start_time: String(comp.date || ev.date || new Date().toISOString()),
      thread_id: `match-${eventId}`,
      is_local: 0,
      city: "",
      creator_id: "",
      updated_at: Date.now(),
    });
    return results;
  }

  // Standard 2-competitor matchup (Soccer, NBA/WNBA/NCAA, NFL/NCAAF, MLB, NHL, UFC, Rugby)
  const competition = ev?.competitions?.[0];
  if (!competition) return results;
  const competitors = Array.isArray(competition.competitors) ? competition.competitors : [];
  if (competitors.length < 2) return results;

  const homeComp = competitors.find((c) => c.homeAway === "home") || competitors[0];
  const awayComp = competitors.find((c) => c.homeAway === "away") || competitors[1];

  const homeEntity = homeComp.team || homeComp.athlete || {};
  const awayEntity = awayComp.team || awayComp.athlete || {};

  const homeName = String(homeEntity.shortDisplayName || homeEntity.displayName || homeEntity.name || "Home").trim();
  const awayName = String(awayEntity.shortDisplayName || awayEntity.displayName || awayEntity.name || "Away").trim();
  const homeCode = makeCode(homeEntity.abbreviation, homeName);
  const awayCode = makeCode(awayEntity.abbreviation, awayName);
  const homeColor = normalizeHexColor(homeEntity.color, homeCode, 0);
  const awayColor = normalizeHexColor(awayEntity.color, awayCode, 1);

  const rawState = String(ev?.status?.type?.state || competition?.status?.type?.state || "pre").toLowerCase();
  const status = rawState === "in" ? "in" : rawState === "post" ? "post" : "pre";
  const period = Number(ev?.status?.period || competition?.status?.period || 0);
  const clockRaw = String(
    ev?.status?.type?.shortDetail ||
      ev?.status?.displayClock ||
      competition?.status?.type?.shortDetail ||
      ""
  ).trim();
  const clock = status === "in" ? (clockRaw || "LIVE") : status === "post" ? "FINAL" : (clockRaw || "UPCOMING");

  const homeScore = Number.parseInt(String(homeComp.score ?? "0"), 10) || 0;
  const awayScore = Number.parseInt(String(awayComp.score ?? "0"), 10) || 0;
  const eventId = `${sport}-${String(ev.id || `${homeCode}-${awayCode}`).replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const threadId = `match-${eventId}`;
  const startTime = String(ev.date || competition.date || new Date().toISOString());

  const factualSummary = buildDeterministicKeyMoments({
    sport,
    status,
    clock,
    period,
    homeName,
    awayName,
    homeCode,
    awayCode,
    homeScore,
    awayScore,
    homeTeamId: homeComp.id || homeEntity.id,
    competition,
    startTime,
  });

  results.push({
    id: eventId,
    sport,
    league: leagueName,
    status,
    clock,
    home_code: homeCode,
    home_name: homeName,
    home_color: homeColor,
    home_score: homeScore,
    away_code: awayCode,
    away_name: awayName,
    away_color: awayColor,
    away_score: awayScore,
    factual_summary: JSON.stringify(factualSummary),
    factual_summary_list: factualSummary,
    start_time: startTime,
    thread_id: threadId,
    is_local: 0,
    city: "",
    creator_id: "",
    updated_at: Date.now(),
  });
  return results;
}

/**
 * Layer 2 Optional Adapter: API-Sports Baseball (KBO South Korea id:5 & NPB Japan id:2)
 * Activated automatically when Wrangler secret API_SPORTS_KEY is configured.
 */
async function fetchApiSportsBaseball(env) {
  const apiKey = String(env?.API_SPORTS_KEY || "").trim();
  if (!apiKey) return [];
  const today = new Date().toISOString().slice(0, 10);
  try {
    const res = await fetch(`https://v1.baseball.api-sports.io/games?date=${today}`, {
      headers: { "x-apisports-key": apiKey, Accept: "application/json" },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const games = Array.isArray(data?.response) ? data.response : [];
    const out = [];
    for (const g of games) {
      const leagueId = Number(g?.league?.id || 0);
      if (leagueId !== 5 && leagueId !== 2) continue; // 5 = KBO, 2 = NPB
      const league = leagueId === 5 ? "KBO League (KR)" : "NPB (JP)";
      const homeName = String(g?.teams?.home?.name || "Home").trim();
      const awayName = String(g?.teams?.away?.name || "Away").trim();
      const homeCode = makeCode("", homeName);
      const awayCode = makeCode("", awayName);
      const homeScore = Number(g?.scores?.home?.total ?? 0) || 0;
      const awayScore = Number(g?.scores?.away?.total ?? 0) || 0;
      const stShort = String(g?.status?.short || "NS").toUpperCase();
      const status = stShort.startsWith("IN") ? "in" : ["FT", "AOT", "FIN"].includes(stShort) ? "post" : "pre";
      const clock = status === "in" ? String(g?.status?.long || stShort) : status === "post" ? "FINAL" : formatUtcKickoff(g?.date);
      const id = `mlb-intl-${String(g.id || `${homeCode}-${awayCode}`).replace(/[^a-zA-Z0-9_-]/g, "")}`;
      const moments = [
        `⚾ ${league}: ${homeName} ${homeScore} - ${awayScore} ${awayName}`,
        status === "in" ? `🔥 Live — ${clock}` : status === "post" ? `🏁 Final Score: ${homeCode} ${homeScore}-${awayScore} ${awayCode}` : `🗓️ First Pitch: ${formatUtcKickoff(g?.date)}`,
        `💬 International Baseball Thread #${homeCode}vs${awayCode}`,
      ];
      out.push({
        id,
        sport: "mlb",
        league,
        status,
        clock,
        home_code: homeCode,
        home_name: homeName,
        home_color: hashColor(homeCode, 0),
        home_score: homeScore,
        away_code: awayCode,
        away_name: awayName,
        away_color: hashColor(awayCode, 1),
        away_score: awayScore,
        factual_summary: JSON.stringify(moments),
        factual_summary_list: moments,
        start_time: String(g?.date || new Date().toISOString()),
        thread_id: `match-${id}`,
        is_local: 0,
        city: "",
        creator_id: "",
        updated_at: Date.now(),
      });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Layer 2 Optional Adapter: API-Sports Basketball (EuroLeague id:120 & International)
 */
async function fetchApiSportsBasketball(env) {
  const apiKey = String(env?.API_SPORTS_KEY || "").trim();
  if (!apiKey) return [];
  const today = new Date().toISOString().slice(0, 10);
  try {
    const res = await fetch(`https://v1.basketball.api-sports.io/games?date=${today}`, {
      headers: { "x-apisports-key": apiKey, Accept: "application/json" },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const games = Array.isArray(data?.response) ? data.response : [];
    const out = [];
    for (const g of games) {
      const leagueId = Number(g?.league?.id || 0);
      if (leagueId !== 120) continue; // 120 = EuroLeague
      const league = String(g?.league?.name || "EuroLeague");
      const homeName = String(g?.teams?.home?.name || "Home").trim();
      const awayName = String(g?.teams?.away?.name || "Away").trim();
      const homeCode = makeCode("", homeName);
      const awayCode = makeCode("", awayName);
      const homeScore = Number(g?.scores?.home?.total ?? 0) || 0;
      const awayScore = Number(g?.scores?.away?.total ?? 0) || 0;
      const stShort = String(g?.status?.short || "NS").toUpperCase();
      const status = ["Q1", "Q2", "Q3", "Q4", "OT", "HT"].includes(stShort) ? "in" : ["FT", "AOT"].includes(stShort) ? "post" : "pre";
      const clock = status === "in" ? `${stShort} ${g?.status?.timer || ""}`.trim() : status === "post" ? "FINAL" : formatUtcKickoff(g?.date);
      const id = `nba-euro-${String(g.id || `${homeCode}-${awayCode}`).replace(/[^a-zA-Z0-9_-]/g, "")}`;
      const moments = [
        `🏀 ${league}: ${homeName} ${homeScore} - ${awayScore} ${awayName}`,
        status === "in" ? `⏱️ Live — ${clock}` : `🗓️ Tipoff: ${formatUtcKickoff(g?.date)}`,
        `💬 EuroLeague Match Thread #${homeCode}vs${awayCode}`,
      ];
      out.push({
        id,
        sport: "nba",
        league,
        status,
        clock,
        home_code: homeCode,
        home_name: homeName,
        home_color: hashColor(homeCode, 0),
        home_score: homeScore,
        away_code: awayCode,
        away_name: awayName,
        away_color: hashColor(awayCode, 1),
        away_score: awayScore,
        factual_summary: JSON.stringify(moments),
        factual_summary_list: moments,
        start_time: String(g?.date || new Date().toISOString()),
        thread_id: `match-${id}`,
        is_local: 0,
        city: "",
        creator_id: "",
        updated_at: Date.now(),
      });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Layer 2 Optional Adapter: CricketData.org (International Test/ODI/T20 & IPL)
 * Activated automatically when Wrangler secret CRICKET_API_KEY is configured.
 */
async function fetchCricketData(env) {
  const apiKey = String(env?.CRICKET_API_KEY || "").trim();
  if (!apiKey) return [];
  try {
    const res = await fetch(`https://api.cricapi.com/v1/currentMatches?apikey=${encodeURIComponent(apiKey)}&offset=0`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const matches = Array.isArray(data?.data) ? data.data.slice(0, 14) : [];
    const out = [];
    for (const m of matches) {
      const teams = Array.isArray(m?.teams) ? m.teams : [];
      if (teams.length < 2) continue;
      const homeName = String(teams[0] || "Team 1").trim();
      const awayName = String(teams[1] || "Team 2").trim();
      const homeInfo = Array.isArray(m?.teamInfo) ? m.teamInfo[0] : null;
      const awayInfo = Array.isArray(m?.teamInfo) ? m.teamInfo[1] : null;
      const homeCode = makeCode(homeInfo?.shortname, homeName);
      const awayCode = makeCode(awayInfo?.shortname, awayName);
      const scores = Array.isArray(m?.score) ? m.score : [];
      const homeScore = Number(scores[0]?.r ?? 0) || 0;
      const awayScore = Number(scores[1]?.r ?? 0) || 0;
      const status = m?.matchEnded ? "post" : m?.matchStarted ? "in" : "pre";
      const clock = status === "in"
        ? (scores[0]?.o ? `${scores[0].o} ov` : "LIVE")
        : status === "post"
        ? "FINAL"
        : formatUtcKickoff(m?.dateTimeGMT || m?.date);
      const league = String(m?.matchType || "Cricket").toUpperCase();
      const id = `cricket-${String(m.id || `${homeCode}-${awayCode}`).replace(/[^a-zA-Z0-9_-]/g, "")}`;
      const scoreSummary = scores
        .slice(0, 2)
        .map((s) => `${s.inning || ""}: ${s.r ?? 0}/${s.w ?? 0} (${s.o ?? 0} ov)`)
        .join(" • ");
      const moments = [
        `🏏 ${String(m?.status || `${homeName} vs ${awayName}`).slice(0, 90)}`,
        scoreSummary ? `📊 ${scoreSummary.slice(0, 95)}` : `🗓️ ${formatUtcKickoff(m?.dateTimeGMT || m?.date)}`,
        m?.venue ? `📍 Venue: ${String(m.venue).slice(0, 70)}` : `💬 Join Cricket Thread #${homeCode}vs${awayCode}`,
      ];
      out.push({
        id,
        sport: "cricket",
        league: `${league} Cricket`,
        status,
        clock,
        home_code: homeCode,
        home_name: homeName,
        home_color: hashColor(homeCode, 0),
        home_score: homeScore,
        away_code: awayCode,
        away_name: awayName,
        away_color: hashColor(awayCode, 1),
        away_score: awayScore,
        factual_summary: JSON.stringify(moments),
        factual_summary_list: moments,
        start_time: String(m?.dateTimeGMT || m?.date || new Date().toISOString()),
        thread_id: `match-${id}`,
        is_local: 0,
        city: "",
        creator_id: "",
        updated_at: Date.now(),
      });
    }
    return out;
  } catch {
    return [];
  }
}

function corsHeaders(request, env) {
  const configured = String(env.ALLOWED_ORIGIN || "").trim();
  const reqOrigin = request.headers.get("Origin") || "";
  let allowOrigin = configured || reqOrigin || "*";
  if (configured && reqOrigin && reqOrigin === configured) {
    allowOrigin = reqOrigin;
  } else if (reqOrigin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(reqOrigin)) {
    allowOrigin = reqOrigin;
  }
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}

function jsonResponse(payload, status, request, env) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(request, env),
    },
  });
}

async function broadcastToRoom(env, threadId, message) {
  if (!env.MATCH_ROOM || !THREAD_ID_RE.test(threadId)) return;
  try {
    const id = env.MATCH_ROOM.idFromName(threadId);
    const stub = env.MATCH_ROOM.get(id);
    await stub.fetch("https://match-room.internal/broadcast", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message),
    });
  } catch (err) {
    console.error("Broadcast error:", err);
  }
}

async function syncAllEspnFeeds(env) {
  const now = Date.now();
  const fiveMinutesAgo = now - 5 * 60 * 1000;
  const fetchedEvents = [];

  await Promise.allSettled([
    ...ESPN_FEEDS.map(async (feed) => {
      try {
        const res = await fetch(feed.url, {
          headers: { "Accept": "application/json", "User-Agent": "OldtimeLiveSports/2.0" },
        });
        if (!res.ok) return;
        const data = await res.json();
        const rawEvents = Array.isArray(data?.events) ? data.events.slice(0, feed.maxEvents || 12) : [];
        for (const ev of rawEvents) {
          const normalizedList = normalizeEspnEvents(ev, feed);
          for (const item of normalizedList) fetchedEvents.push(item);
        }
      } catch (err) {
        console.warn(`ESPN sync failed for ${feed.league}:`, err?.message || err);
      }
    }),
    fetchApiSportsBaseball(env).then((items) => fetchedEvents.push(...items)),
    fetchApiSportsBasketball(env).then((items) => fetchedEvents.push(...items)),
    fetchCricketData(env).then((items) => fetchedEvents.push(...items)),
  ]);

  for (const ev of fetchedEvents) {
    // Read existing row to detect live score changes & preserve post counts
    const existing = await env.DB.prepare(
      "SELECT home_score, away_score, clock, status, factual_summary FROM live_events WHERE id = ?"
    )
      .bind(ev.id)
      .first();

    const stats = await env.DB.prepare(
      "SELECT COUNT(*) AS total_posts, SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS recent_posts FROM posts WHERE thread_id = ? AND is_system_event = 0"
    )
      .bind(fiveMinutesAgo, ev.thread_id)
      .first();

    const postCount = Number(stats?.total_posts || 0);
    const recentPosts5m = Number(stats?.recent_posts || 0);
    const trendingScore = computeTrendingScore({
      status: ev.status,
      homeScore: ev.home_score,
      awayScore: ev.away_score,
      postCount,
      recentPosts5m,
      sport: ev.sport,
    });

    await env.DB.prepare(
      `INSERT INTO live_events (
        id, sport, league, status, clock,
        home_code, home_name, home_color, home_score,
        away_code, away_name, away_color, away_score,
        factual_summary, post_count, recent_posts_5m, trending_score,
        start_time, thread_id, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        league = excluded.league,
        status = excluded.status,
        clock = excluded.clock,
        home_code = excluded.home_code,
        home_name = excluded.home_name,
        home_color = excluded.home_color,
        home_score = excluded.home_score,
        away_code = excluded.away_code,
        away_name = excluded.away_name,
        away_color = excluded.away_color,
        away_score = excluded.away_score,
        factual_summary = excluded.factual_summary,
        post_count = excluded.post_count,
        recent_posts_5m = excluded.recent_posts_5m,
        trending_score = excluded.trending_score,
        start_time = excluded.start_time,
        updated_at = excluded.updated_at`
    )
      .bind(
        ev.id,
        ev.sport,
        ev.league,
        ev.status,
        ev.clock,
        ev.home_code,
        ev.home_name,
        ev.home_color,
        ev.home_score,
        ev.away_code,
        ev.away_name,
        ev.away_color,
        ev.away_score,
        ev.factual_summary,
        postCount,
        recentPosts5m,
        trendingScore,
        ev.start_time,
        ev.thread_id,
        now
      )
      .run();

    const scoreChanged =
      existing &&
      (Number(existing.home_score) !== ev.home_score || Number(existing.away_score) !== ev.away_score);
    const clockOrSummaryChanged =
      existing &&
      (existing.clock !== ev.clock ||
        existing.status !== ev.status ||
        existing.factual_summary !== ev.factual_summary);

    if (scoreChanged) {
      const icon = sportEmoji(ev.sport);
      const scoringTeam = ev.home_score > Number(existing.home_score) ? ev.home_name : ev.away_name;
      const alertContent = `${icon} SCORE UPDATE (${ev.clock}): ${scoringTeam} scores! ${ev.home_code} ${ev.home_score} - ${ev.away_score} ${ev.away_code} #${ev.home_code}vs${ev.away_code}`;
      const alertPost = {
        id: `sys-${crypto.randomUUID()}`,
        thread_id: ev.thread_id,
        username: "LiveScore",
        avatar_url: "",
        content: alertContent,
        is_system_event: 1,
        created_at: now,
      };

      await env.DB.prepare(
        "INSERT INTO posts (id, thread_id, username, avatar_url, content, is_system_event, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
        .bind(
          alertPost.id,
          alertPost.thread_id,
          alertPost.username,
          alertPost.avatar_url,
          alertPost.content,
          alertPost.is_system_event,
          alertPost.created_at
        )
        .run();

      await broadcastToRoom(env, ev.thread_id, {
        type: "post:new",
        post: alertPost,
      });
    }

    if (scoreChanged || clockOrSummaryChanged) {
      await broadcastToRoom(env, ev.thread_id, {
        type: "match:update",
        event: {
          ...ev,
          factual_summary: ev.factual_summary_list,
          post_count: postCount,
          recent_posts_5m: recentPosts5m,
          trending_score: trendingScore,
        },
      });
    }
  }

  // Optional 24-hour retention cleanup to keep Cloudflare D1 storage near zero
  const ttlHours = Number(env.POST_TTL_HOURS ?? 24);
  if (Number.isFinite(ttlHours) && ttlHours > 0) {
    const cutoff = now - ttlHours * 60 * 60 * 1000;
    await env.DB.prepare("DELETE FROM posts WHERE created_at < ?").bind(cutoff).run();
  }

  return fetchedEvents.length;
}

function hydrateEventRow(row) {
  let moments = [];
  try {
    const parsed = JSON.parse(row.factual_summary || "[]");
    if (Array.isArray(parsed)) moments = parsed;
  } catch {
    moments = [];
  }
  return {
    ...row,
    factual_summary: moments,
  };
}

/**
 * Durable Object: MatchRoomDO
 * Manages per-match WebSocket rooms using the Hibernation API ($0 free tier).
 */
export class MatchRoomDO {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request) {
    const url = new URL(request.url);

    // Internal broadcast endpoint invoked by Worker REST/Cron handlers
    if (request.method === "POST" && url.pathname === "/broadcast") {
      const payload = await request.text();
      const sockets = this.state.getWebSockets();
      for (const ws of sockets) {
        try {
          ws.send(payload);
        } catch {
          try {
            ws.close(1011, "Send failed");
          } catch {}
        }
      }
      return new Response(JSON.stringify({ delivered: sockets.length }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // Client WebSocket upgrade
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);

    const activeCount = this.state.getWebSockets().length;
    server.send(JSON.stringify({ type: "room:connected", viewers: activeCount }));

    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, message) {
    if (typeof message === "string" && message.length < 256) {
      try {
        const parsed = JSON.parse(message);
        if (parsed?.type === "ping") {
          ws.send(JSON.stringify({ type: "pong", ts: Date.now() }));
        }
      } catch {
        // Ignore malformed pings
      }
    }
  }

  webSocketClose(ws) {
    try {
      ws.close();
    } catch {}
  }

  webSocketError(ws) {
    try {
      ws.close();
    } catch {}
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    // 1. WebSocket Upgrade: GET /ws/match/:id
    const wsMatch = pathname.match(/^\/ws\/match\/([^/]+)$/);
    if (wsMatch && request.method === "GET") {
      const threadId = decodeURIComponent(wsMatch[1]);
      if (!THREAD_ID_RE.test(threadId)) {
        return jsonResponse({ error: "Invalid match thread id" }, 400, request, env);
      }
      const roomId = env.MATCH_ROOM.idFromName(threadId);
      const stub = env.MATCH_ROOM.get(roomId);
      return stub.fetch(request);
    }

    // 2. GET /api/sports?sport=all|soccer|nba|nfl|mlb|nhl|ufc|f1|tennis|cricket|golf|rugby
    if (pathname === "/api/sports" && request.method === "GET") {
      const sportParam = String(url.searchParams.get("sport") || "all").toLowerCase();
      const sport = VALID_SPORTS.has(sportParam) ? sportParam : "all";

      const queryEvents = async () => {
        if (sport === "all") {
          const result = await env.DB.prepare(
            "SELECT * FROM live_events ORDER BY CASE status WHEN 'in' THEN 0 WHEN 'pre' THEN 1 ELSE 2 END, trending_score DESC, updated_at DESC LIMIT 80"
          ).all();
          return result.results || [];
        }
        const result = await env.DB.prepare(
          "SELECT * FROM live_events WHERE sport = ? ORDER BY CASE status WHEN 'in' THEN 0 WHEN 'pre' THEN 1 ELSE 2 END, trending_score DESC, updated_at DESC LIMIT 50"
        )
          .bind(sport)
          .all();
        return result.results || [];
      };

      let rows = await queryEvents();

      // Cold-start bootstrap if D1 hasn't run its first cron yet
      if (rows.length === 0) {
        await syncAllEspnFeeds(env);
        rows = await queryEvents();
      }

      const liveSportRows = await env.DB.prepare(
        "SELECT sport, COUNT(*) AS live_count FROM live_events WHERE status = 'in' GROUP BY sport"
      ).all();
      const liveSports = {};
      for (const item of liveSportRows.results || []) {
        liveSports[item.sport] = Number(item.live_count || 0);
      }

      const totalLivePostsRow = await env.DB.prepare(
        "SELECT COALESCE(SUM(post_count), 0) AS total FROM live_events"
      ).first();

      return jsonResponse(
        {
          events: rows.map(hydrateEventRow),
          liveSports,
          totalPosts: Number(totalLivePostsRow?.total || 0),
          syncedAt: Date.now(),
        },
        200,
        request,
        env
      );
    }

    // 3. GET /api/thread/:id
    const threadGetMatch = pathname.match(/^\/api\/thread\/([^/]+)$/);
    if (threadGetMatch && request.method === "GET") {
      const threadId = decodeURIComponent(threadGetMatch[1]);
      if (!THREAD_ID_RE.test(threadId)) {
        return jsonResponse({ error: "Invalid thread id" }, 400, request, env);
      }
      const result = await env.DB.prepare(
        "SELECT id, thread_id, username, avatar_url, content, is_system_event, created_at FROM posts WHERE thread_id = ? ORDER BY created_at DESC LIMIT 80"
      )
        .bind(threadId)
        .all();
      return jsonResponse({ threadId, posts: result.results || [] }, 200, request, env);
    }

    // 4. POST /api/thread/:id/post
    const threadPostMatch = pathname.match(/^\/api\/thread\/([^/]+)\/post$/);
    if (threadPostMatch && request.method === "POST") {
      const threadId = decodeURIComponent(threadPostMatch[1]);
      if (!THREAD_ID_RE.test(threadId)) {
        return jsonResponse({ error: "Invalid thread id" }, 400, request, env);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: "Invalid JSON payload" }, 400, request, env);
      }

      const content = String(body?.content || "").trim().slice(0, 280);
      if (!content) {
        return jsonResponse({ error: "Post content is required" }, 400, request, env);
      }

      const username = sanitizeUsername(body?.username);
      const avatarUrl = safeAvatarUrl(body?.avatar_url);
      const now = Date.now();
      const post = {
        id: `p-${crypto.randomUUID()}`,
        thread_id: threadId,
        username,
        avatar_url: avatarUrl,
        content,
        is_system_event: 0,
        created_at: now,
      };

      await env.DB.prepare(
        "INSERT INTO posts (id, thread_id, username, avatar_url, content, is_system_event, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)"
      )
        .bind(post.id, post.thread_id, post.username, post.avatar_url, post.content, post.created_at)
        .run();

      // Recompute live trending_score for this match
      const eventRow = await env.DB.prepare("SELECT * FROM live_events WHERE thread_id = ?")
        .bind(threadId)
        .first();

      let updatedEvent = null;
      if (eventRow) {
        const fiveMinAgo = now - 5 * 60 * 1000;
        const stats = await env.DB.prepare(
          "SELECT COUNT(*) AS total_posts, SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS recent_posts FROM posts WHERE thread_id = ? AND is_system_event = 0"
        )
          .bind(fiveMinAgo, threadId)
          .first();

        const postCount = Number(stats?.total_posts || 0);
        const recentPosts5m = Number(stats?.recent_posts || 0);
        const trendingScore = computeTrendingScore({
          status: eventRow.status,
          homeScore: eventRow.home_score,
          awayScore: eventRow.away_score,
          postCount,
          recentPosts5m,
          sport: eventRow.sport,
        });

        await env.DB.prepare(
          "UPDATE live_events SET post_count = ?, recent_posts_5m = ?, trending_score = ?, updated_at = ? WHERE id = ?"
        )
          .bind(postCount, recentPosts5m, trendingScore, now, eventRow.id)
          .run();

        updatedEvent = hydrateEventRow({
          ...eventRow,
          post_count: postCount,
          recent_posts_5m: recentPosts5m,
          trending_score: trendingScore,
          updated_at: now,
        });
      }

      // Broadcast instantaneously to all connected WebSocket listeners in this match room
      ctx.waitUntil(
        broadcastToRoom(env, threadId, {
          type: "post:new",
          post,
          event: updatedEvent,
        })
      );

      return jsonResponse({ post, event: updatedEvent }, 201, request, env);
    }

    return jsonResponse({ error: "Not found" }, 404, request, env);
  },

  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(syncAllEspnFeeds(env));
  },
};
