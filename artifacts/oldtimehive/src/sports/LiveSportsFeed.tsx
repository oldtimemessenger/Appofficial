import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronRight,
  Flame,
  Hash,
  Image as ImageIcon,
  OtBookmark,
  OtComment,
  OtHeart,
  OtRepost,
  OtShare,
  Plus,
  Search,
  Send,
  Trophy,
  X,
} from "../community/icons";
import "./live-sports.css";

export interface LiveSportEvent {
  id: string;
  sport: string;
  league: string;
  status: "in" | "pre" | "post";
  clock: string;
  home_code: string;
  home_name: string;
  home_color: string;
  home_logo?: string;
  home_score: number;
  away_code: string;
  away_name: string;
  away_color: string;
  away_logo?: string;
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

export interface LiveSportsUser {
  id?: string;
  username: string;
  name?: string;
  avatar?: string;
}

export interface LiveSportsFeedProps {
  apiBaseUrl?: string;
  currentUser?: LiveSportsUser | null;
  embedded?: boolean;
  onClose?: () => void;
  onOpenProfile?: () => void;
}

interface SportsTopic {
  id: string;
  name: string;
  category: string;
  sport: string;
  logo?: string;
  keywords: string[];
}

interface SportsReply {
  id: string;
  authorName: string;
  handle: string;
  avatarBg: string;
  text: string;
  createdAt: number;
  likes: number;
  liked?: boolean;
}

interface SportsPost {
  id: string;
  sport: string;
  topicId?: string;
  topicLabel?: string;
  eventId?: string;
  matchBadge?: string;
  authorName: string;
  handle: string;
  verified?: boolean;
  avatarBg: string;
  avatarUrl?: string;
  text: string;
  mediaUrl?: string;
  createdAt: number;
  likes: number;
  reposts: number;
  liked?: boolean;
  reposted?: boolean;
  bookmarked?: boolean;
  replies: SportsReply[];
}

type PrimaryTab = "for-you" | "trending" | "scores" | "topics";

const SPORTS_POSTS_STORAGE_KEY = "oldtime_sports_feed_posts_v4";
const FOLLOWED_TOPICS_STORAGE_KEY = "oldtime_sports_followed_topics_v1";
const DISMISSED_TOPICS_STORAGE_KEY = "oldtime_sports_dismissed_topics_v1";

const SPORTS_TOPICS: SportsTopic[] = [
  { id: "topic-soccer", name: "Soccer", category: "Sport", sport: "soccer", keywords: ["soccer", "ucl", "arsenal", "madrid", "goal", "premier", "football"] },
  { id: "topic-nba", name: "NBA", category: "Basketball", sport: "nba", logo: "https://a.espncdn.com/i/teamlogos/leagues/500/nba.png", keywords: ["nba", "celtics", "lakers", "tatum", "lebron", "dunk", "hoops"] },
  { id: "topic-nfl", name: "NFL", category: "Football", sport: "nfl", logo: "https://a.espncdn.com/i/teamlogos/leagues/500/nfl.png", keywords: ["nfl", "bills", "chiefs", "mahomes", "allen", "touchdown", "4th"] },
  { id: "topic-ucl", name: "Champions League", category: "Soccer", sport: "soccer", logo: "https://a.espncdn.com/i/leaguelogos/soccer/500/2.png", keywords: ["ucl", "champions", "arsenal", "madrid", "saka", "rice"] },
  { id: "topic-ufc", name: "UFC", category: "Combat Sports", sport: "ufc", logo: "https://a.espncdn.com/i/teamlogos/leagues/500/ufc.png", keywords: ["ufc", "mma", "pereira", "ankalaev", "fight", "round"] },
  { id: "topic-f1", name: "Formula 1", category: "Motorsport", sport: "f1", logo: "https://a.espncdn.com/i/teamlogos/leagues/500/f1.png", keywords: ["f1", "formula", "norris", "verstappen", "drs", "lap", "miamigp"] },
  { id: "topic-mlb", name: "MLB", category: "Baseball", sport: "mlb", logo: "https://a.espncdn.com/i/teamlogos/leagues/500/mlb.png", keywords: ["mlb", "dodgers", "yankees", "ohtani", "hr", "inning"] },
  { id: "topic-tennis", name: "Tennis", category: "Sport", sport: "tennis", keywords: ["tennis", "atp", "wta", "set", "serve", "slam"] },
  { id: "topic-nhl", name: "NHL", category: "Hockey", sport: "nhl", logo: "https://a.espncdn.com/i/teamlogos/leagues/500/nhl.png", keywords: ["nhl", "hockey", "goalie", "powerplay", "playoffs"] },
  { id: "topic-premier", name: "Premier League", category: "Soccer", sport: "soccer", logo: "https://a.espncdn.com/i/leaguelogos/soccer/500/23.png", keywords: ["premier", "arsenal", "liverpool", "city", "chelsea", "saka"] },
  { id: "topic-lakers", name: "Lakers", category: "NBA Team", sport: "nba", logo: "https://a.espncdn.com/i/teamlogos/nba/500/lal.png", keywords: ["lakers", "lal", "lebron", "davis", "ad"] },
  { id: "topic-celtics", name: "Celtics", category: "NBA Team", sport: "nba", logo: "https://a.espncdn.com/i/teamlogos/nba/500/bos.png", keywords: ["celtics", "bos", "tatum", "brown", "boston"] },
  { id: "topic-arsenal", name: "Arsenal", category: "Soccer Club", sport: "soccer", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/359.png", keywords: ["arsenal", "ars", "saka", "rice", "emirates"] },
  { id: "topic-chiefs", name: "Chiefs", category: "NFL Team", sport: "nfl", logo: "https://a.espncdn.com/i/teamlogos/nfl/500/kc.png", keywords: ["chiefs", "kc", "mahomes", "kelce"] },
];

const DEFAULT_FOLLOWED_TOPICS = ["topic-soccer", "topic-nba", "topic-nfl"];

const SCORE_FILTER_PILLS = [
  { id: "all", label: "All" },
  { id: "soccer", label: "Soccer" },
  { id: "nba", label: "NBA" },
  { id: "nfl", label: "NFL" },
  { id: "mlb", label: "MLB" },
  { id: "ufc", label: "UFC" },
  { id: "f1", label: "F1" },
  { id: "tennis", label: "Tennis" },
  { id: "nhl", label: "NHL" },
] as const;

function SportGlyph({ sport, size = 15 }: { sport: string; size?: number }) {
  const s = (sport || "").toLowerCase();
  const baseProps = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    style: { flexShrink: 0 },
    "aria-hidden": true as const,
  };

  if (s === "all") return <Flame size={size} />;

  // Soccer ball
  if (s === "soccer") {
    return (
      <svg {...baseProps}>
        <circle cx="12" cy="12" r="9.5" />
        <polygon points="12,8.1 15.6,10.7 14.2,15 9.8,15 8.4,10.7" />
        <path d="M12 2.5V8.1M15.6 10.7l5.4-1.7M14.2 15l3.5 4.7M9.8 15l-3.5 4.7M8.4 10.7L3 9" />
      </svg>
    );
  }

  // Basketball
  if (s === "nba") {
    return (
      <svg {...baseProps}>
        <circle cx="12" cy="12" r="9.5" />
        <path d="M12 2.5v19" />
        <path d="M2.5 12h19" />
        <path d="M5.4 5.2a9.5 9.5 0 0 1 0 13.6" />
        <path d="M18.6 5.2a9.5 9.5 0 0 0 0 13.6" />
      </svg>
    );
  }

  // American football
  if (s === "nfl") {
    return (
      <svg {...baseProps}>
        <path d="M18.6 5.4c3.1 3.1 1.9 9.1-2.5 13.5S5.7 21.7 2.6 18.6 3.5 9.5 7.9 5.1 15.5 2.3 18.6 5.4Z" />
        <path d="M8.8 15.2 15.2 8.8" />
        <path d="m10 11.4 2.6 2.6M11.6 9.8l2.6 2.6M8.4 13l2.6 2.6" />
      </svg>
    );
  }

  // Baseball
  if (s === "mlb") {
    return (
      <svg {...baseProps}>
        <circle cx="12" cy="12" r="9.5" />
        <path d="M6.4 4.7a10.5 10.5 0 0 1 0 14.6" />
        <path d="M17.6 4.7a10.5 10.5 0 0 0 0 14.6" />
        <path d="M7.6 9.2h1.6M7.9 12h1.7M7.6 14.8h1.6M14.8 9.2h1.6M14.4 12h1.7M14.8 14.8h1.6" />
      </svg>
    );
  }

  // MMA / UFC Octagon
  if (s === "ufc") {
    return (
      <svg {...baseProps}>
        <polygon points="8.2,2.8 15.8,2.8 21.2,8.2 21.2,15.8 15.8,21.2 8.2,21.2 2.8,15.8 2.8,8.2" />
        <polygon points="9.6,6.4 14.4,6.4 17.6,9.6 17.6,14.4 14.4,17.6 9.6,17.6 6.4,14.4 6.4,9.6" />
      </svg>
    );
  }

  // Motorsport checkered flag
  if (s === "f1") {
    return (
      <svg {...baseProps}>
        <path d="M5 21V4" />
        <path d="M5 4h13.5l-2 4.5 2 4.5H5" />
        <path d="M9.5 4v9M14 4v9M5 8.5h11.5" />
      </svg>
    );
  }

  // Tennis ball
  if (s === "tennis") {
    return (
      <svg {...baseProps}>
        <circle cx="12" cy="12" r="9.5" />
        <path d="M4.6 6.2a8.2 8.2 0 0 1 0 11.6" />
        <path d="M19.4 6.2a8.2 8.2 0 0 0 0 11.6" />
      </svg>
    );
  }

  // Ice hockey sticks & puck
  if (s === "nhl") {
    return (
      <svg {...baseProps}>
        <path d="M5 4.5 14.5 18h4a1.5 1.5 0 0 0 1.5-1.5" />
        <path d="M19 4.5 9.5 18h-4A1.5 1.5 0 0 1 4 16.5" />
        <rect x="9.5" y="19.5" width="5" height="2" rx="1" />
      </svg>
    );
  }

  return <Trophy size={size} />;
}

function TopicIconBadge({ topic }: { topic: SportsTopic }) {
  const [failed, setFailed] = useState(false);
  const src = safeImageSrc(topic.logo);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <span className="ls-topic-icon-ring has-logo">
        <img
          src={src}
          alt={topic.name}
          className="ls-topic-logo"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  return (
    <span className="ls-topic-icon-ring">
      <SportGlyph sport={topic.sport} size={17} />
    </span>
  );
}

function safeImageSrc(raw?: string): string {
  const s = String(raw || "").trim();
  if (!s || /^oldtime-media:/i.test(s)) return "";
  if (s.startsWith("/") || s.startsWith("data:image/")) return s;
  try {
    const u = new URL(s);
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
  } catch {
    return "";
  }
  return "";
}

function TeamLogo({
  logo,
  name,
  code,
  color,
}: {
  logo?: string;
  name: string;
  code: string;
  color: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = safeImageSrc(logo);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        className="ls-team-logo w-6 h-6 object-contain rounded-full"
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    );
  }

  const safeColor = /^#[0-9a-f]{3,8}$/i.test(color || "") ? color : "#2563eb";
  const label = (code || "TM").slice(0, 3).toUpperCase();
  return (
    <span
      className="ls-crest w-6 h-6 rounded-full"
      style={{ background: safeColor }}
      aria-label={name}
    >
      <span className="ls-crest-code">{label}</span>
    </span>
  );
}

function loadStringArray(key: string, fallback: string[]): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(String);
    }
  } catch {
    // ignore
  }
  return fallback;
}

function loadStoredSportsPosts(): SportsPost[] {
  try {
    const raw = localStorage.getItem(SPORTS_POSTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function formatCompactCount(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

function relativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 15) return "now";
  if (diffSec < 60) return `${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function renderRichSportsText(
  text: string,
  onTagClick: (tag: string) => void
): React.ReactNode[] {
  const parts = text.split(/(#[a-zA-Z0-9_]{2,32})/g);
  return parts.map((part, idx) =>
    part.startsWith("#") && part.length > 2 ? (
      <button
        key={idx}
        type="button"
        className="ls-hashtag-btn"
        onClick={(e) => {
          e.stopPropagation();
          onTagClick(part.slice(1));
        }}
      >
        {part}
      </button>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function formatClockBadge(ev: LiveSportEvent): { text: string; isLive: boolean } {
  if (ev.status === "in") {
    const cleaned = (ev.clock || "").replace(/^LIVE\s*/i, "").trim();
    return { text: cleaned ? `LIVE · ${cleaned}` : "LIVE", isLive: true };
  }
  if (ev.status === "post") {
    return { text: ev.clock || "Final", isLive: false };
  }
  return { text: ev.clock || "Scheduled", isLive: false };
}

export const LiveSportsFeed: React.FC<LiveSportsFeedProps> = ({
  apiBaseUrl = "",
  currentUser = null,
  embedded = false,
  onClose,
}) => {
  const base = apiBaseUrl.replace(/\/+$/, "");

  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>("for-you");
  const [scoreSportFilter, setScoreSportFilter] = useState<string>("all");
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const [followedTopicIds, setFollowedTopicIds] = useState<string[]>(() =>
    loadStringArray(FOLLOWED_TOPICS_STORAGE_KEY, DEFAULT_FOLLOWED_TOPICS)
  );
  const [dismissedTopicIds, setDismissedTopicIds] = useState<string[]>(() =>
    loadStringArray(DISMISSED_TOPICS_STORAGE_KEY, [])
  );

  const [events, setEvents] = useState<LiveSportEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState<boolean>(true);

  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [feedPosts, setFeedPosts] = useState<SportsPost[]>(() => loadStoredSportsPosts());
  const [composerText, setComposerText] = useState<string>("");
  const [composerMedia, setComposerMedia] = useState<string>("");
  const [composerEventId, setComposerEventId] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [expandedReplyPostId, setExpandedReplyPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [toastMsg, setToastMsg] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [, setTick] = useState<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? "" : curr)), 2200);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SPORTS_POSTS_STORAGE_KEY, JSON.stringify(feedPosts.slice(0, 80)));
    } catch {
      // ignore
    }
  }, [feedPosts]);

  useEffect(() => {
    try {
      localStorage.setItem(FOLLOWED_TOPICS_STORAGE_KEY, JSON.stringify(followedTopicIds));
    } catch {
      // ignore
    }
  }, [followedTopicIds]);

  useEffect(() => {
    try {
      localStorage.setItem(DISMISSED_TOPICS_STORAGE_KEY, JSON.stringify(dismissedTopicIds));
    } catch {
      // ignore
    }
  }, [dismissedTopicIds]);

  const fetchEvents = useCallback(
    async (sport: string) => {
      setLoadingEvents(true);
      try {
        const res = await fetch(`${base}/api/sports?sport=${encodeURIComponent(sport)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("unavailable");
        const data = (await res.json()) as { events?: LiveSportEvent[] };
        const live = Array.isArray(data.events) ? data.events : [];
        setEvents(live);
      } catch {
        setEvents([]);
      } finally {
        setLoadingEvents(false);
      }
    },
    [base]
  );

  useEffect(() => {
    void fetchEvents("all");
  }, [fetchEvents]);

  const activeTopic = useMemo(
    () => SPORTS_TOPICS.find((t) => t.id === activeTopicId) || null,
    [activeTopicId]
  );

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  const eventMap = useMemo(() => {
    const map = new Map<string, LiveSportEvent>();
    for (const ev of events) map.set(ev.id, ev);
    return map;
  }, [events]);

  useEffect(() => {
    if (!selectedEvent?.thread_id) return;
    let cancelled = false;
    fetch(`${base}/api/thread/${encodeURIComponent(selectedEvent.thread_id)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { posts?: MatchThreadPost[] } | null) => {
        if (cancelled || !data || !Array.isArray(data.posts) || !data.posts.length) return;
        const mapped: SportsPost[] = data.posts
          .filter((p) => !p.is_system_event)
          .map((p) => ({
            id: `srv-${p.id}`,
            sport: selectedEvent.sport,
            topicLabel: selectedEvent.league,
            eventId: selectedEvent.id,
            matchBadge: `${selectedEvent.home_code} ${selectedEvent.home_score}–${selectedEvent.away_score} ${selectedEvent.away_code}`,
            authorName: p.username,
            handle: p.username.replace(/^@/, ""),
            avatarBg: "#2563eb",
            avatarUrl: p.avatar_url,
            text: p.content,
            createdAt: p.created_at || Date.now(),
            likes: 0,
            reposts: 0,
            replies: [],
          }));
        setFeedPosts((prev) => {
          const existing = new Set(prev.map((x) => x.id));
          const fresh = mapped.filter((x) => !existing.has(x.id));
          return fresh.length ? [...fresh, ...prev] : prev;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [base, selectedEvent]);

  const toggleFollowTopic = (topicId: string, label?: string) => {
    setDismissedTopicIds((prev) => prev.filter((id) => id !== topicId));
    setFollowedTopicIds((prev) => {
      const exists = prev.includes(topicId);
      const next = exists ? prev.filter((id) => id !== topicId) : [...prev, topicId];
      if (label) showToast(exists ? `Unfollowed ${label}` : `Following ${label}`);
      return next;
    });
  };

  const dismissTopic = (topicId: string, label?: string) => {
    setFollowedTopicIds((prev) => prev.filter((id) => id !== topicId));
    setDismissedTopicIds((prev) => (prev.includes(topicId) ? prev : [...prev, topicId]));
    if (label) showToast(`Fewer posts like ${label}`);
  };

  const openTopic = (topicId: string) => {
    setSelectedEventId(null);
    setActiveTopicId(topicId);
    setPrimaryTab("for-you");
  };

  const openEvent = (ev: LiveSportEvent) => {
    setActiveTopicId(null);
    setSelectedEventId(ev.id);
    setComposerEventId(ev.id);
    setPrimaryTab("for-you");
  };

  const followedSportsSet = useMemo(() => {
    const set = new Set<string>();
    for (const id of followedTopicIds) {
      const t = SPORTS_TOPICS.find((x) => x.id === id);
      if (t) set.add(t.sport);
    }
    return set;
  }, [followedTopicIds]);

  const suggestedTopics = useMemo(
    () => SPORTS_TOPICS.filter((t) => !dismissedTopicIds.includes(t.id)),
    [dismissedTopicIds]
  );

  const visibleEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (activeTopic && ev.sport !== activeTopic.sport) return false;
      if (!activeTopic && primaryTab === "scores" && scoreSportFilter !== "all" && ev.sport !== scoreSportFilter) {
        return false;
      }
      if (!q) return true;
      return (
        ev.home_name.toLowerCase().includes(q) ||
        ev.away_name.toLowerCase().includes(q) ||
        ev.home_code.toLowerCase().includes(q) ||
        ev.away_code.toLowerCase().includes(q) ||
        ev.league.toLowerCase().includes(q)
      );
    });
  }, [events, activeTopic, primaryTab, scoreSportFilter, searchQuery]);

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = feedPosts.filter((p) => {
      if (selectedEventId && p.eventId !== selectedEventId) return false;
      if (activeTopic) {
        const hay = `${p.text} ${p.matchBadge || ""} ${p.topicLabel || ""} ${p.sport}`.toLowerCase();
        const matchesTopic =
          p.topicId === activeTopic.id ||
          p.sport === activeTopic.sport ||
          activeTopic.keywords.some((kw) => hay.includes(kw));
        if (!matchesTopic) return false;
      }
      if (!q) return true;
      return (
        p.text.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q) ||
        (p.topicLabel || "").toLowerCase().includes(q) ||
        (p.matchBadge || "").toLowerCase().includes(q)
      );
    });

    if (!selectedEventId && !activeTopic && primaryTab === "for-you") {
      return [...filtered].sort((a, b) => {
        const aBoost =
          (a.topicId && followedTopicIds.includes(a.topicId) ? 2 : 0) +
          (followedSportsSet.has(a.sport) ? 1 : 0);
        const bBoost =
          (b.topicId && followedTopicIds.includes(b.topicId) ? 2 : 0) +
          (followedSportsSet.has(b.sport) ? 1 : 0);
        if (bBoost !== aBoost) return bBoost - aBoost;
        return b.createdAt - a.createdAt;
      });
    }
    return filtered;
  }, [feedPosts, selectedEventId, activeTopic, primaryTab, followedTopicIds, followedSportsSet, searchQuery]);

  const topicPostCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const topic of SPORTS_TOPICS) {
      let n = 0;
      for (const p of feedPosts) {
        const hay = `${p.text} ${p.matchBadge || ""} ${p.topicLabel || ""} ${p.sport}`.toLowerCase();
        if (
          p.topicId === topic.id ||
          p.sport === topic.sport ||
          topic.keywords.some((kw) => hay.includes(kw))
        ) {
          n += 1;
        }
      }
      counts.set(topic.id, n);
    }
    return counts;
  }, [feedPosts]);

  const formatTopicSubtitle = (topic: SportsTopic) => {
    const count = topicPostCounts.get(topic.id) || 0;
    return count > 0
      ? `${topic.category} · ${formatCompactCount(count)} ${count === 1 ? "post" : "posts"}`
      : topic.category;
  };

  const trendingItems = useMemo(() => {
    const liveMatches = events.slice(0, 8).map((ev) => ({
      kind: "event" as const,
      id: ev.id,
      kicker: `${ev.league} · ${ev.status === "in" ? "Live" : ev.clock || "Scheduled"}`,
      title: `${ev.home_name} vs ${ev.away_name}`,
      meta: ev.post_count > 0 ? `${formatCompactCount(ev.post_count)} posts` : ev.factual_summary?.[0] || ev.league,
      event: ev,
    }));
    const topicTrends = SPORTS_TOPICS.slice(0, 6).map((t) => {
      const count = topicPostCounts.get(t.id) || 0;
      return {
        kind: "topic" as const,
        id: t.id,
        kicker: t.category,
        title: t.name,
        meta: count > 0 ? `${formatCompactCount(count)} ${count === 1 ? "post" : "posts"}` : "Topic",
        topic: t,
      };
    });
    return [...liveMatches, ...topicTrends];
  }, [events, topicPostCounts]);

  const meName = currentUser?.name || currentUser?.username || "Fan";
  const meHandle = (currentUser?.username || "member").replace(/^@/, "");
  const meAvatar = safeImageSrc(currentUser?.avatar);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setComposerMedia(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handlePublishPost = async () => {
    const clean = composerText.trim();
    if (!clean || submitting) return;
    setSubmitting(true);
    const taggedEvent =
      events.find((e) => e.id === (composerEventId || selectedEventId || "")) || null;
    const postSport = taggedEvent?.sport || activeTopic?.sport || "soccer";
    const postTopic =
      activeTopic || SPORTS_TOPICS.find((t) => t.sport === postSport) || SPORTS_TOPICS[0];

    const newPost: SportsPost = {
      id: `sp-u-${Date.now()}`,
      sport: postSport,
      topicId: postTopic?.id,
      topicLabel: taggedEvent?.league || postTopic?.name || "Sports",
      eventId: taggedEvent?.id,
      matchBadge: taggedEvent
        ? `${taggedEvent.home_code} ${taggedEvent.home_score}–${taggedEvent.away_score} ${taggedEvent.away_code} · ${taggedEvent.clock}`
        : undefined,
      authorName: meName,
      handle: meHandle,
      avatarBg: "#1d9bf0",
      avatarUrl: meAvatar || undefined,
      text: clean,
      mediaUrl: composerMedia || undefined,
      createdAt: Date.now(),
      likes: 1,
      reposts: 0,
      liked: true,
      replies: [],
    };

    setFeedPosts((prev) => [newPost, ...prev]);
    setComposerText("");
    setComposerMedia("");
    showToast("Posted");

    if (taggedEvent?.thread_id) {
      fetch(`${base}/api/thread/${encodeURIComponent(taggedEvent.thread_id)}/post`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: meHandle,
          avatar_url: meAvatar,
          content: clean,
        }),
      }).catch(() => {});
    }
    setSubmitting(false);
  };

  const toggleLike = (postId: string) => {
    setFeedPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, liked: !p.liked, likes: Math.max(0, p.likes + (p.liked ? -1 : 1)) }
          : p
      )
    );
  };

  const toggleRepost = (postId: string) => {
    setFeedPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              reposted: !p.reposted,
              reposts: Math.max(0, p.reposts + (p.reposted ? -1 : 1)),
            }
          : p
      )
    );
  };

  const toggleBookmark = (postId: string) => {
    setFeedPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, bookmarked: !p.bookmarked } : p))
    );
  };

  const handleSharePost = (post: SportsPost) => {
    const shareText = `@${post.handle}: ${post.text}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    showToast("Copied link");
  };

  const handleAddReply = (postId: string) => {
    const text = (replyDrafts[postId] || "").trim();
    if (!text) return;
    const reply: SportsReply = {
      id: `sr-${Date.now()}`,
      authorName: meName,
      handle: meHandle,
      avatarBg: "#1d9bf0",
      text,
      createdAt: Date.now(),
      likes: 0,
    };
    setFeedPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, replies: [...p.replies, reply] } : p))
    );
    setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
  };

  const handleBackNavigation = () => {
    if (selectedEventId) {
      setSelectedEventId(null);
      return;
    }
    if (activeTopicId) {
      setActiveTopicId(null);
      return;
    }
    onClose?.();
  };

  const showBackBtn = Boolean(selectedEventId || activeTopicId || onClose);
  const headerTitle = selectedEvent
    ? `${selectedEvent.home_code} vs ${selectedEvent.away_code}`
    : activeTopic
      ? activeTopic.name
      : "Sports";
  const headerSub = selectedEvent
    ? selectedEvent.league
    : activeTopic
      ? formatTopicSubtitle(activeTopic)
      : null;

  const renderPostArticle = (post: SportsPost) => {
    const repliesOpen = expandedReplyPostId === post.id;
    const safeAvatar = safeImageSrc(post.avatarUrl);
    const linkedEvent = post.eventId ? eventMap.get(post.eventId) || null : null;
    const postTopic =
      (post.topicId && SPORTS_TOPICS.find((t) => t.id === post.topicId)) ||
      SPORTS_TOPICS.find((t) => t.sport === post.sport) ||
      null;
    const topicFollowed = postTopic ? followedTopicIds.includes(postTopic.id) : false;

    return (
      <article key={post.id} className="ls-post-card">
        {postTopic && !activeTopicId && !selectedEventId && (
          <div className="ls-post-topic-kicker">
            <span className="ls-post-topic-ic">
              <SportGlyph sport={postTopic.sport} size={13} />
            </span>
            <button
              type="button"
              className="ls-post-topic-link"
              onClick={() => openTopic(postTopic.id)}
            >
              {postTopic.name}
            </button>
            <span className="ls-post-topic-sep">·</span>
            <button
              type="button"
              className={`ls-post-topic-follow${topicFollowed ? " is-on" : ""}`}
              onClick={() => toggleFollowTopic(postTopic.id, postTopic.name)}
            >
              {topicFollowed ? "Following" : "Follow"}
            </button>
          </div>
        )}

        <div className="ls-post-row">
          <div className="ls-post-avatar" style={{ background: post.avatarBg }}>
            {safeAvatar ? (
              <img src={safeAvatar} alt="" />
            ) : (
              post.authorName.slice(0, 1).toUpperCase()
            )}
          </div>

          <div className="ls-post-content">
            <header className="ls-post-head">
              <span className="ls-post-name">{post.authorName}</span>
              {post.verified && (
                <span className="ls-verified" aria-label="Verified">
                  <BadgeCheck size={14} />
                </span>
              )}
              <span className="ls-post-handle">@{post.handle}</span>
              <span className="ls-post-time">· {relativeTime(post.createdAt)}</span>
            </header>

            <p className="ls-post-text">
              {renderRichSportsText(post.text, (tag) => {
                const match = SPORTS_TOPICS.find(
                  (t) =>
                    t.name.toLowerCase().replace(/\s+/g, "") === tag.toLowerCase() ||
                    t.keywords.includes(tag.toLowerCase())
                );
                if (match) {
                  openTopic(match.id);
                } else {
                  setSearchOpen(true);
                  setSearchQuery(`#${tag}`);
                }
              })}
            </p>

            {/* Embedded Compact Match Card inside Post */}
            {linkedEvent && !selectedEventId && (
              <button
                type="button"
                className="ls-embed-match"
                onClick={() => openEvent(linkedEvent)}
              >
                <div className="ls-embed-match-top">
                  <span>{linkedEvent.league}</span>
                  <span className={linkedEvent.status === "in" ? "is-live" : ""}>
                    {formatClockBadge(linkedEvent).text}
                  </span>
                </div>
                <div className="ls-embed-match-teams">
                  <span className="ls-embed-side">
                    <TeamLogo
                      logo={linkedEvent.home_logo}
                      name={linkedEvent.home_name}
                      code={linkedEvent.home_code}
                      color={linkedEvent.home_color}
                    />
                    <strong>{linkedEvent.home_name}</strong>
                    <b className="ls-tabular">{linkedEvent.home_score}</b>
                  </span>
                  <span className="ls-embed-vs">–</span>
                  <span className="ls-embed-side">
                    <b className="ls-tabular">{linkedEvent.away_score}</b>
                    <strong>{linkedEvent.away_name}</strong>
                    <TeamLogo
                      logo={linkedEvent.away_logo}
                      name={linkedEvent.away_name}
                      code={linkedEvent.away_code}
                      color={linkedEvent.away_color}
                    />
                  </span>
                </div>
              </button>
            )}

            {post.mediaUrl && (
              <div className="ls-post-media">
                <img src={post.mediaUrl} alt="" loading="lazy" />
              </div>
            )}

            <div className="ls-post-actions">
              <button
                type="button"
                className={`ls-act-btn${repliesOpen ? " is-active" : ""}`}
                onClick={() =>
                  setExpandedReplyPostId((curr) => (curr === post.id ? null : post.id))
                }
                aria-label="Reply"
              >
                <OtComment size={17} />
                {post.replies.length > 0 && (
                  <span className="ls-tabular">{formatCompactCount(post.replies.length)}</span>
                )}
              </button>

              <button
                type="button"
                className={`ls-act-btn${post.reposted ? " is-reposted" : ""}`}
                onClick={() => toggleRepost(post.id)}
                aria-label="Repost"
              >
                <OtRepost size={18} />
                {post.reposts > 0 && (
                  <span className="ls-tabular">{formatCompactCount(post.reposts)}</span>
                )}
              </button>

              <button
                type="button"
                className={`ls-act-btn${post.liked ? " is-liked" : ""}`}
                onClick={() => toggleLike(post.id)}
                aria-label="Like"
              >
                <OtHeart size={17} fill={post.liked ? "currentColor" : "none"} />
                {post.likes > 0 && (
                  <span className="ls-tabular">{formatCompactCount(post.likes)}</span>
                )}
              </button>

              <button
                type="button"
                className={`ls-act-btn${post.bookmarked ? " is-saved" : ""}`}
                onClick={() => toggleBookmark(post.id)}
                aria-label="Bookmark"
              >
                <OtBookmark size={17} fill={post.bookmarked ? "currentColor" : "none"} />
              </button>

              <button
                type="button"
                className="ls-act-btn"
                onClick={() => handleSharePost(post)}
                aria-label="Share"
              >
                <OtShare size={17} />
              </button>
            </div>

            {repliesOpen && (
              <div className="ls-replies-drawer">
                {post.replies.map((r) => (
                  <div key={r.id} className="ls-reply-item">
                    <span className="ls-reply-avatar" style={{ background: r.avatarBg }}>
                      {r.authorName.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="ls-reply-body">
                      <div className="ls-reply-meta">
                        <strong>{r.authorName}</strong>
                        <span>@{r.handle}</span>
                        <span>· {relativeTime(r.createdAt)}</span>
                      </div>
                      <p>{r.text}</p>
                    </div>
                  </div>
                ))}
                <div className="ls-reply-form">
                  <input
                    type="text"
                    value={replyDrafts[post.id] || ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [post.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddReply(post.id);
                    }}
                    placeholder={`Reply to @${post.handle}`}
                  />
                  <button
                    type="button"
                    className="ls-reply-send"
                    disabled={!(replyDrafts[post.id] || "").trim()}
                    onClick={() => handleAddReply(post.id)}
                    aria-label="Reply"
                  >
                    <Send size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className={embedded ? "ls-root ls-root-embedded" : "ls-root"}>
      <div className="ls-shell">
        {/* Clean Top Header — zero person avatar */}
        <header className="ls-header">
          <div className="ls-header-left">
            {showBackBtn && (
              <button
                type="button"
                className="ls-icon-btn"
                onClick={handleBackNavigation}
                aria-label="Back"
              >
                <ArrowLeft size={19} />
              </button>
            )}
            <div className="ls-header-titles">
              <h1 className="ls-title">{headerTitle}</h1>
              {headerSub && <span className="ls-header-sub">{headerSub}</span>}
            </div>
          </div>

          <div className="ls-header-right">
            {activeTopic ? (
              <button
                type="button"
                className={`ls-follow-pill${followedTopicIds.includes(activeTopic.id) ? " is-following" : ""}`}
                onClick={() => toggleFollowTopic(activeTopic.id, activeTopic.name)}
              >
                {followedTopicIds.includes(activeTopic.id) ? "Following" : "Follow"}
              </button>
            ) : (
              <button
                type="button"
                className={`ls-icon-btn${searchOpen ? " is-active" : ""}`}
                onClick={() => {
                  setSearchOpen((v) => !v);
                  window.setTimeout(() => searchInputRef.current?.focus(), 40);
                }}
                aria-label="Search sports"
              >
                <Search size={18} />
              </button>
            )}
          </div>
        </header>

        {/* Search Input */}
        {searchOpen && (
          <div className="ls-search-bar">
            <Search size={16} className="ls-search-ic" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search teams, topics, or posts"
            />
            {searchQuery && (
              <button
                type="button"
                className="ls-search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>
        )}

        {/* Underline Tab Bar (hidden when drilled into a single Match/Topic) */}
        {!selectedEvent && !activeTopic && (
          <nav className="ls-underline-tabs" aria-label="Sports views">
            {(
              [
                { id: "for-you", label: "For you" },
                { id: "trending", label: "Trending" },
                { id: "scores", label: "Scores" },
                { id: "topics", label: "Topics" },
              ] as const
            ).map((tab) => {
              const active = primaryTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`ls-underline-tab${active ? " is-active" : ""}`}
                  onClick={() => setPrimaryTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  {active && <i className="ls-tab-bar" aria-hidden="true" />}
                </button>
              );
            })}
          </nav>
        )}

        {/* Main Scrollable Stream */}
        <div className="ls-stream">
          {/* Selected Match Hero Scoreboard */}
          {selectedEvent && (
            <section className="ls-match-hero" aria-label="Match scoreboard">
              <div className="ls-match-hero-meta">
                <span>{selectedEvent.league}</span>
                <span className={selectedEvent.status === "in" ? "is-live" : ""}>
                  {formatClockBadge(selectedEvent).text}
                </span>
              </div>
              <div className="ls-match-hero-grid">
                <div className="ls-match-hero-team">
                  <TeamLogo
                    logo={selectedEvent.home_logo}
                    name={selectedEvent.home_name}
                    code={selectedEvent.home_code}
                    color={selectedEvent.home_color}
                  />
                  <span>{selectedEvent.home_name}</span>
                </div>
                <div className="ls-match-hero-score ls-tabular">
                  {selectedEvent.home_score} – {selectedEvent.away_score}
                </div>
                <div className="ls-match-hero-team is-right">
                  <span>{selectedEvent.away_name}</span>
                  <TeamLogo
                    logo={selectedEvent.away_logo}
                    name={selectedEvent.away_name}
                    code={selectedEvent.away_code}
                    color={selectedEvent.away_color}
                  />
                </div>
              </div>
              {selectedEvent.factual_summary?.length > 0 && (
                <div className="ls-match-hero-notes">
                  {selectedEvent.factual_summary.slice(0, 2).map((line, i) => (
                    <span key={i}>{line}</span>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 1: TRENDING */}
          {primaryTab === "trending" && !selectedEvent && !activeTopic && (
            <section className="ls-trending-list" aria-label="Trending sports topics">
              {trendingItems.map((item, idx) => (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  className="ls-trending-row"
                  onClick={() => {
                    if (item.kind === "event") openEvent(item.event);
                    else openTopic(item.topic.id);
                  }}
                >
                  <div className="ls-trending-body">
                    <span className="ls-trending-kicker">
                      {idx + 1} · {item.kicker}
                    </span>
                    <strong className="ls-trending-title">{item.title}</strong>
                    <span className="ls-trending-meta ls-tabular">{item.meta}</span>
                  </div>
                  <ChevronRight size={17} className="ls-trending-chev" />
                </button>
              ))}
            </section>
          )}

          {/* TAB 2: SCORES */}
          {primaryTab === "scores" && !selectedEvent && !activeTopic && (
            <section className="ls-scores-page" aria-label="Live scores">
              <div className="ls-filter-strip">
                {SCORE_FILTER_PILLS.map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    className={`ls-filter-chip${scoreSportFilter === pill.id ? " is-active" : ""}`}
                    onClick={() => setScoreSportFilter(pill.id)}
                  >
                    <SportGlyph sport={pill.id} size={13} />
                    <span>{pill.label}</span>
                  </button>
                ))}
              </div>

              {visibleEvents.length === 0 ? (
                loadingEvents ? (
                  <div className="ot-duo-loader" role="status" aria-label="Loading live scores">
                    <span className="ot-duo-loader-stage" aria-hidden="true">
                      <i className="ot-duo-dot is-a" />
                      <i className="ot-duo-dot is-b" />
                    </span>
                  </div>
                ) : (
                  <div className="ls-empty-feed">
                    <Trophy size={24} />
                    <h3>No games right now</h3>
                    <p>Check back when matches are live or try another sport.</p>
                  </div>
                )
              ) : (
                <div className="ls-scores-grid">
                  {visibleEvents.map((ev) => {
                    const badge = formatClockBadge(ev);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        className="ls-score-card ls-score-card-full"
                        onClick={() => openEvent(ev)}
                      >
                        <div className="ls-score-card-top">
                          <span className="ls-score-league">{ev.league}</span>
                          <span className={`ls-score-clock${badge.isLive ? " is-live" : ""}`}>
                            {badge.text}
                          </span>
                        </div>
                        <div className="ls-score-teams">
                          <div className="ls-score-row">
                            <span className="ls-team-left">
                              <TeamLogo
                                logo={ev.home_logo}
                                name={ev.home_name}
                                code={ev.home_code}
                                color={ev.home_color}
                              />
                              <span className="ls-team-name">{ev.home_name}</span>
                            </span>
                            <span className="ls-team-pts">{ev.home_score}</span>
                          </div>
                          <div className="ls-score-row">
                            <span className="ls-team-left">
                              <TeamLogo
                                logo={ev.away_logo}
                                name={ev.away_name}
                                code={ev.away_code}
                                color={ev.away_color}
                              />
                              <span className="ls-team-name">{ev.away_name}</span>
                            </span>
                            <span className="ls-team-pts">{ev.away_score}</span>
                          </div>
                        </div>
                        <div className="ls-score-foot">
                          <span>{ev.factual_summary?.[0] || ev.league}</span>
                          {ev.post_count > 0 && (
                            <span className="ls-score-count ls-tabular">
                              {formatCompactCount(ev.post_count)} posts
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TAB 3: TOPICS DIRECTORY */}
          {primaryTab === "topics" && !selectedEvent && !activeTopic && (
            <section className="ls-topics-page" aria-label="Sports topics">
              <div className="ls-topics-block">
                <h2 className="ls-topics-heading">Following</h2>
                {followedTopicIds.length === 0 ? (
                  <p className="ls-topics-empty">Follow topics below to personalize Sports.</p>
                ) : (
                  <div className="ls-topics-list">
                    {SPORTS_TOPICS.filter((t) => followedTopicIds.includes(t.id)).map((topic) => (
                      <div key={topic.id} className="ls-topic-row">
                        <button
                          type="button"
                          className="ls-topic-row-main"
                          onClick={() => openTopic(topic.id)}
                        >
                          <TopicIconBadge topic={topic} />
                          <span className="ls-topic-row-copy">
                            <strong>{topic.name}</strong>
                            <span>{formatTopicSubtitle(topic)}</span>
                          </span>
                        </button>
                        <button
                          type="button"
                          className="ls-follow-pill is-following"
                          onClick={() => toggleFollowTopic(topic.id, topic.name)}
                        >
                          Following
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="ls-topics-block">
                <h2 className="ls-topics-heading">Suggested Topics</h2>
                <div className="ls-topics-list">
                  {SPORTS_TOPICS.filter((t) => !followedTopicIds.includes(t.id)).map((topic) => (
                    <div key={topic.id} className="ls-topic-row">
                      <button
                        type="button"
                        className="ls-topic-row-main"
                        onClick={() => openTopic(topic.id)}
                      >
                        <TopicIconBadge topic={topic} />
                        <span className="ls-topic-row-copy">
                          <strong>{topic.name}</strong>
                          <span>{formatTopicSubtitle(topic)}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="ls-follow-pill"
                        onClick={() => toggleFollowTopic(topic.id, topic.name)}
                      >
                        Follow
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* TAB 4: FOR YOU TIMELINE (and Match / Topic Sub-Views) */}
          {(primaryTab === "for-you" || selectedEvent || activeTopic) && (
            <>
              {/* Compact Live Scoreboard Carousel */}
              {!selectedEvent && visibleEvents.length > 0 && (
                <section className="ls-scoreboard-section" aria-label="Live scores">
                  <div className="ls-section-head">
                    <span className="ls-section-label">
                      {loadingEvents ? "Updating scores…" : "Scores"}
                    </span>
                    <button
                      type="button"
                      className="ls-text-btn"
                      onClick={() => setPrimaryTab("scores")}
                    >
                      See all
                    </button>
                  </div>

                  <div className="ls-scoreboard-strip">
                    {visibleEvents.slice(0, 10).map((ev) => {
                      const badge = formatClockBadge(ev);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          className="ls-score-card"
                          onClick={() => openEvent(ev)}
                        >
                          <div className="ls-score-card-top">
                            <span className="ls-score-league">{ev.league}</span>
                            <span className={`ls-score-clock${badge.isLive ? " is-live" : ""}`}>
                              {badge.text}
                            </span>
                          </div>
                          <div className="ls-score-teams">
                            <div className="ls-score-row">
                              <span className="ls-team-left">
                                <TeamLogo
                                  logo={ev.home_logo}
                                  name={ev.home_name}
                                  code={ev.home_code}
                                  color={ev.home_color}
                                />
                                <span className="ls-team-name">{ev.home_name}</span>
                              </span>
                              <span className="ls-team-pts">{ev.home_score}</span>
                            </div>
                            <div className="ls-score-row">
                              <span className="ls-team-left">
                                <TeamLogo
                                  logo={ev.away_logo}
                                  name={ev.away_name}
                                  code={ev.away_code}
                                  color={ev.away_color}
                                />
                                <span className="ls-team-name">{ev.away_name}</span>
                              </span>
                              <span className="ls-team-pts">{ev.away_score}</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Inline Composer */}
              <section className="ls-composer-box" aria-label="Post">
                <div className="ls-composer-main">
                  <textarea
                    className="ls-composer-input"
                    rows={2}
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    placeholder={
                      selectedEvent
                        ? `Post about ${selectedEvent.home_name} vs ${selectedEvent.away_name}`
                        : activeTopic
                          ? `Post in ${activeTopic.name}`
                          : "What's happening in sports?"
                    }
                  />

                  {composerMedia && (
                    <div className="ls-composer-preview">
                      <img src={composerMedia} alt="" />
                      <button
                        type="button"
                        className="ls-composer-preview-x"
                        onClick={() => setComposerMedia("")}
                        aria-label="Remove image"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}

                  <div className="ls-composer-bar">
                    <div className="ls-composer-tools">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        style={{ display: "none" }}
                      />
                      <button
                        type="button"
                        className="ls-tool-btn"
                        onClick={() => fileInputRef.current?.click()}
                        aria-label="Add photo"
                      >
                        <ImageIcon size={17} />
                      </button>

                      <select
                        className="ls-game-select"
                        aria-label="Tag game"
                        value={composerEventId || selectedEventId || ""}
                        onChange={(e) => setComposerEventId(e.target.value)}
                      >
                        <option value="">All Sports</option>
                        {events.slice(0, 14).map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.home_code} vs {ev.away_code} · {ev.league}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      className="ls-post-btn"
                      disabled={!composerText.trim() || submitting}
                      onClick={() => void handlePublishPost()}
                    >
                      Post
                    </button>
                  </div>
                </div>
              </section>

              {/* Timeline Posts + Inline Topics to Follow Shelf */}
              <section className="ls-feed-list" aria-label="Sports timeline">
                {visiblePosts.length === 0 ? (
                  <div className="ls-empty-feed">
                    <Hash size={24} />
                    <h3>No posts yet</h3>
                    <p>Start the conversation above.</p>
                  </div>
                ) : (
                  visiblePosts.map((post, index) => (
                    <React.Fragment key={post.id}>
                      {renderPostArticle(post)}

                      {/* Inline "Topics to follow" module injected after post #2 */}
                      {index === 1 && !selectedEvent && !activeTopic && suggestedTopics.length > 0 && (
                        <section className="ls-topics-shelf" aria-label="Topics to follow">
                          <div className="ls-topics-shelf-head">
                            <h2>Topics to follow</h2>
                            <button
                              type="button"
                              className="ls-text-btn"
                              onClick={() => setPrimaryTab("topics")}
                            >
                              More Topics
                            </button>
                          </div>
                          <div className="ls-topic-pill-grid">
                            {suggestedTopics.slice(0, 10).map((topic) => {
                              const isOn = followedTopicIds.includes(topic.id);
                              return (
                                <div
                                  key={topic.id}
                                  className={`ls-topic-chip${isOn ? " is-following" : ""}`}
                                >
                                  <button
                                    type="button"
                                    className="ls-topic-chip-label"
                                    onClick={() => openTopic(topic.id)}
                                  >
                                    {topic.name}
                                  </button>
                                  <button
                                    type="button"
                                    className="ls-topic-chip-act"
                                    onClick={() => toggleFollowTopic(topic.id, topic.name)}
                                    aria-label={isOn ? `Unfollow ${topic.name}` : `Follow ${topic.name}`}
                                  >
                                    {isOn ? <Check size={14} /> : <Plus size={14} />}
                                  </button>
                                  <button
                                    type="button"
                                    className="ls-topic-chip-x"
                                    onClick={() => dismissTopic(topic.id, topic.name)}
                                    aria-label={`Not interested in ${topic.name}`}
                                  >
                                    <X size={13} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      )}
                    </React.Fragment>
                  ))
                )}
              </section>
            </>
          )}
        </div>

        {toastMsg && (
          <div className="ls-toast" role="status">
            {toastMsg}
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveSportsFeed;
