import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  MessageCircle,
  Radio,
  Search,
  Send,
  X,
} from "lucide-react";

export interface LiveSportEvent {
  id: string;
  sport: string;
  league: string;
  status: "in" | "pre" | "post";
  clock: string;
  home_code: string;
  home_name: string;
  home_color: string;
  home_score: number;
  away_code: string;
  away_name: string;
  away_color: string;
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

export interface LiveSportsFeedProps {
  /** Base URL of your deployed Cloudflare Worker, e.g. https://oldtime-live-sports.<subdomain>.workers.dev */
  apiBaseUrl?: string;
  currentUser?: {
    username: string;
    name?: string;
    avatarUrl?: string;
  };
  onOpenProfile?: () => void;
}

const SPORT_TABS = [
  { id: "all", label: "All" },
  { id: "soccer", label: "Soccer" },
  { id: "nba", label: "NBA" },
  { id: "nfl", label: "NFL" },
  { id: "mlb", label: "MLB" },
  { id: "nhl", label: "NHL" },
  { id: "ufc", label: "UFC" },
  { id: "f1", label: "F1" },
  { id: "tennis", label: "Tennis" },
  { id: "cricket", label: "Cricket" },
  { id: "golf", label: "Golf" },
  { id: "rugby", label: "Rugby" },
] as const;

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function relativeTime(ts: number): string {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 15) return "Just now";
  if (diff < 60) return `${diff}s ago`;
  const m = Math.floor(diff / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function renderWithHashtags(text: string): React.ReactNode[] {
  return text.split(/(#[a-zA-Z0-9_]+)/g).map((chunk, i) =>
    chunk.startsWith("#") && chunk.length > 1 ? (
      <span key={i} className="font-semibold text-blue-400">
        {chunk}
      </span>
    ) : (
      <React.Fragment key={i}>{chunk}</React.Fragment>
    )
  );
}

function safeImageUrl(raw?: string): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.startsWith("/")) return s;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === "https:") return parsed.toString();
  } catch {
    return "";
  }
  return "";
}

function buildWsEndpoint(apiBaseUrl: string, threadId: string): string {
  const base = apiBaseUrl ? new URL(apiBaseUrl) : new URL(window.location.origin);
  const proto = base.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${base.host}/ws/match/${encodeURIComponent(threadId)}`;
}

export const LiveSportsFeed: React.FC<LiveSportsFeedProps> = ({
  apiBaseUrl = "",
  currentUser = { username: "sportsfan", name: "Sports Fan" },
  onOpenProfile,
}) => {
  const base = apiBaseUrl.replace(/\/+$/, "");
  const [activeSport, setActiveSport] = useState<string>("soccer");
  const [events, setEvents] = useState<LiveSportEvent[]>([]);
  const [liveSports, setLiveSports] = useState<Record<string, number>>({});
  const [totalPosts, setTotalPosts] = useState<number>(0);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [posts, setPosts] = useState<MatchThreadPost[]>([]);
  const [wsOnline, setWsOnline] = useState<boolean>(false);
  const [composerOpen, setComposerOpen] = useState<boolean>(false);
  const [draft, setDraft] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const loadScoreboard = useCallback(
    async (sport: string) => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${base}/api/sports?sport=${encodeURIComponent(sport)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to load live scoreboard.");
        const data = (await res.json()) as {
          events?: LiveSportEvent[];
          liveSports?: Record<string, number>;
          totalPosts?: number;
        };
        setEvents(Array.isArray(data.events) ? data.events : []);
        setLiveSports(data.liveSports || {});
        setTotalPosts(Number(data.totalPosts || 0));
        setSelectedIndex(0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load sports feed.");
      } finally {
        setLoading(false);
      }
    },
    [base]
  );

  useEffect(() => {
    void loadScoreboard(activeSport);
  }, [activeSport, loadScoreboard]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter((ev) =>
      `${ev.home_name} ${ev.away_name} ${ev.home_code} ${ev.away_code} ${ev.league}`
        .toLowerCase()
        .includes(q)
    );
  }, [events, searchQuery]);

  const safeIndex = filteredEvents.length
    ? Math.max(0, Math.min(selectedIndex, filteredEvents.length - 1))
    : 0;
  const activeEvent = filteredEvents[safeIndex] || null;
  const threadId = activeEvent?.thread_id || "";

  useEffect(() => {
    if (!threadId) {
      setPosts([]);
      return;
    }
    let cancelled = false;
    fetch(`${base}/api/thread/${encodeURIComponent(threadId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { posts?: MatchThreadPost[] }) => {
        if (!cancelled) setPosts(Array.isArray(d.posts) ? d.posts : []);
      })
      .catch(() => {
        if (!cancelled) setPosts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [base, threadId]);

  useEffect(() => {
    if (!threadId) return;
    let closed = false;
    let ws: WebSocket | null = null;
    let retryTimer: number | null = null;
    let pingTimer: number | null = null;
    let tries = 0;

    const connect = () => {
      if (closed) return;
      ws = new WebSocket(buildWsEndpoint(base, threadId));
      ws.onopen = () => {
        if (closed) return;
        tries = 0;
        setWsOnline(true);
        pingTimer = window.setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "ping" }));
        }, 25_000);
      };
      ws.onmessage = (event) => {
        if (closed || typeof event.data !== "string") return;
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            post?: MatchThreadPost;
            event?: LiveSportEvent;
          };
          if (msg.type === "post:new" && msg.post) {
            const p = msg.post;
            setPosts((prev) => (prev.some((x) => x.id === p.id) ? prev : [p, ...prev].slice(0, 100)));
            if (!p.is_system_event) setTotalPosts((n) => n + 1);
          }
          if ((msg.type === "match:update" || msg.type === "post:new") && msg.event) {
            const updated = msg.event;
            setEvents((prev) => prev.map((e) => (e.id === updated.id ? { ...e, ...updated } : e)));
          }
        } catch {}
      };
      ws.onclose = () => {
        if (pingTimer) window.clearInterval(pingTimer);
        setWsOnline(false);
        if (!closed && tries < 6) {
          tries += 1;
          retryTimer = window.setTimeout(connect, 1500 * tries);
        }
      };
      ws.onerror = () => ws?.close();
    };

    connect();
    return () => {
      closed = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      if (pingTimer) window.clearInterval(pingTimer);
      ws?.close();
    };
  }, [base, threadId]);

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent || !draft.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${base}/api/thread/${encodeURIComponent(activeEvent.thread_id)}/post`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: currentUser.username,
          avatar_url: safeImageUrl(currentUser.avatarUrl),
          content: draft.trim(),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { post?: MatchThreadPost; event?: LiveSportEvent };
        if (data.post) {
          const created = data.post;
          setPosts((prev) => (prev.some((x) => x.id === created.id) ? prev : [created, ...prev]));
        }
        if (data.event) {
          const updated = data.event;
          setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? { ...ev, ...updated } : ev)));
        }
        setDraft("");
        setComposerOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const totalLive = Object.values(liveSports).reduce((a, b) => a + b, 0);
  const hashtag = activeEvent ? `#${activeEvent.home_code}vs${activeEvent.away_code}` : "";
  const avatarSrc = safeImageUrl(currentUser.avatarUrl);

  return (
    <div className="min-h-dvh bg-[#0D0F14] text-slate-100 flex justify-center">
      <div className="relative w-full max-w-xl min-h-dvh flex flex-col border-x border-white/5">
        {/* 1. Top Header Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-[#0D0F14]/95 backdrop-blur border-b border-white/5">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              if (searchOpen) setSearchQuery("");
            }}
            aria-label="Search games"
            className="w-10 h-10 rounded-full bg-[#161B24] border border-white/10 grid place-items-center text-slate-200 hover:bg-[#1E2532]"
          >
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>

          <h1 className="text-base font-extrabold tracking-[0.09em] uppercase text-white">
            LIVE SPORTS
          </h1>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Profile"
            className="w-10 h-10 rounded-full bg-[#1C222D] border border-white/15 overflow-hidden grid place-items-center text-sm font-bold text-white"
          >
            {avatarSrc ? (
              <img src={avatarSrc} alt={currentUser.username} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              (currentUser.name || currentUser.username).charAt(0).toUpperCase()
            )}
          </button>
        </header>

        {searchOpen && (
          <div className="px-4 pt-3">
            <div className="flex items-center gap-2 px-3 h-11 rounded-xl bg-[#161B24] border border-white/10">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Search team, code, or league..."
                className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 outline-none"
              />
            </div>
          </div>
        )}

        {/* 2. Horizontal Sport Category Pills */}
        <nav className="px-4 pt-3 pb-2 overflow-x-auto no-scrollbar" aria-label="Sports categories">
          <div className="flex items-center gap-2 min-w-max">
            {SPORT_TABS.map((tab) => {
              const isActive = activeSport === tab.id;
              const liveCount = tab.id === "all" ? totalLive : Number(liveSports[tab.id] || 0);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSport(tab.id)}
                  className={`relative min-h-[38px] px-4 rounded-full text-sm font-semibold transition ${
                    isActive
                      ? "bg-white text-[#0D0F14] font-bold"
                      : "bg-[#1C222D] text-slate-400 hover:text-slate-200 border border-white/5"
                  }`}
                >
                  {tab.label}
                  {liveCount > 0 && (
                    <span className="absolute top-0.5 right-1 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-[#0D0F14]" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Scrollable Content */}
        <main className="flex-1 px-4 pt-2 pb-28 space-y-6">
          {/* 3. Trending Games Hero Section */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold tracking-tight text-white">Trending Games</h2>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 tabular-nums">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                <span>
                  Trending • {formatCompact(Math.max(totalPosts, activeEvent?.post_count || 0))} live posts
                </span>
              </div>
            </div>

            {loading ? (
              <div className="h-64 rounded-2xl bg-[#161B24] border border-white/5 animate-pulse" />
            ) : error ? (
              <div className="p-6 rounded-2xl bg-[#161B24] border border-white/10 text-center space-y-3">
                <p className="text-sm text-slate-200">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadScoreboard(activeSport)}
                  className="px-4 py-2 rounded-xl bg-[#1E2A42] text-sm font-semibold text-white"
                >
                  Retry
                </button>
              </div>
            ) : !activeEvent ? (
              <div className="p-6 rounded-2xl bg-[#161B24] border border-white/10 text-center space-y-3 text-sm text-slate-400">
                <p>No live or upcoming games found for this category.</p>
              </div>
            ) : (
              <>
                <article
                  onTouchStart={(e) => {
                    if (e.touches.length === 1) {
                      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                    }
                  }}
                  onTouchEnd={(e) => {
                    if (!touchStartRef.current || filteredEvents.length <= 1) return;
                    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
                    touchStartRef.current = null;
                    if (dx < -45) setSelectedIndex((i) => Math.min(filteredEvents.length - 1, i + 1));
                    if (dx > 45) setSelectedIndex((i) => Math.max(0, i - 1));
                  }}
                  className="relative overflow-hidden rounded-3xl bg-[#161B24] border border-white/10 p-4 space-y-4 shadow-2xl"
                >
                  <div
                    className="pointer-events-none absolute -top-10 -left-10 w-44 h-44 rounded-full blur-3xl opacity-25"
                    style={{ backgroundColor: activeEvent.home_color }}
                  />
                  <div
                    className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full blur-3xl opacity-25"
                    style={{ backgroundColor: activeEvent.away_color }}
                  />

                  <div className="relative z-10 flex flex-col items-center gap-1">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold tracking-wider tabular-nums ${
                        activeEvent.status === "in"
                          ? "bg-red-600 text-white"
                          : "bg-slate-800 text-slate-200"
                      }`}
                    >
                      {activeEvent.status === "in" && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      {activeEvent.status === "in" ? `LIVE ${activeEvent.clock}` : activeEvent.clock}
                    </span>
                    <span className="text-xs font-medium text-slate-400">{activeEvent.league}</span>
                  </div>

                  <div className="relative z-10 grid grid-cols-3 items-center gap-3 py-1">
                    <div className="flex flex-col items-center gap-1.5 min-w-0">
                      <div
                        className="w-16 h-16 rounded-full grid place-items-center text-white text-base font-extrabold tracking-wide border-2 border-white/20 shadow-lg"
                        style={{ backgroundColor: activeEvent.home_color }}
                      >
                        {activeEvent.home_code}
                      </div>
                      <span className="text-sm font-extrabold text-white">{activeEvent.home_code}</span>
                      <span className="text-xs text-slate-400 truncate max-w-full">
                        {activeEvent.home_name}
                      </span>
                    </div>

                    <div className="flex flex-col items-center gap-2">
                      <div className="text-4xl font-extrabold tracking-tight tabular-nums text-white">
                        {activeEvent.status === "pre"
                          ? "VS"
                          : `${activeEvent.home_score} - ${activeEvent.away_score}`}
                      </div>
                      {filteredEvents.length > 1 && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={safeIndex === 0}
                            onClick={() => setSelectedIndex((i) => Math.max(0, i - 1))}
                            aria-label="Previous game"
                            className="w-7 h-7 rounded-full bg-[#0D0F14]/80 border border-white/10 grid place-items-center disabled:opacity-30"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <span className="text-xs text-slate-400 tabular-nums">
                            {safeIndex + 1}/{filteredEvents.length}
                          </span>
                          <button
                            type="button"
                            disabled={safeIndex >= filteredEvents.length - 1}
                            onClick={() => setSelectedIndex((i) => Math.min(filteredEvents.length - 1, i + 1))}
                            aria-label="Next game"
                            className="w-7 h-7 rounded-full bg-[#0D0F14]/80 border border-white/10 grid place-items-center disabled:opacity-30"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-center gap-1.5 min-w-0">
                      <div
                        className="w-16 h-16 rounded-full grid place-items-center text-white text-base font-extrabold tracking-wide border-2 border-white/20 shadow-lg"
                        style={{ backgroundColor: activeEvent.away_color }}
                      >
                        {activeEvent.away_code}
                      </div>
                      <span className="text-sm font-extrabold text-white">{activeEvent.away_code}</span>
                      <span className="text-xs text-slate-400 truncate max-w-full">
                        {activeEvent.away_name}
                      </span>
                    </div>
                  </div>

                  {/* Embedded Deterministic Key Moments Box */}
                  <div className="relative z-10 rounded-2xl bg-[#0D0F14]/80 border border-white/10 p-3.5 space-y-2">
                    <div className="text-xs font-bold text-slate-200">Key Moments</div>
                    <ul className="space-y-1.5 text-sm text-slate-300">
                      {(activeEvent.factual_summary.slice(0, 3) || []).map((moment, i) => (
                        <li key={i} className="flex items-start gap-2 leading-snug">
                          <span className="text-blue-400 font-bold">•</span>
                          <span>{moment}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>

                {filteredEvents.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pt-3 no-scrollbar">
                    {filteredEvents.map((ev, idx) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        className={`shrink-0 px-3 py-2 rounded-xl border text-xs transition ${
                          idx === safeIndex
                            ? "bg-[#1E2636] border-blue-400/60 text-white"
                            : "bg-[#161B24] border-white/5 text-slate-300"
                        }`}
                      >
                        <div className="font-bold tabular-nums">
                          {ev.home_code} {ev.status === "pre" ? "vs" : `${ev.home_score}-${ev.away_score}`} {ev.away_code}
                        </div>
                        <div className={ev.status === "in" ? "text-red-400 font-semibold" : "text-slate-400"}>
                          {ev.clock}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          {/* 4. Match Thread Live Community Feed */}
          {activeEvent && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-lg font-bold text-white">Match Thread</h2>
                  <span className="text-xs font-bold text-blue-400">{hashtag}</span>
                </div>
                <span className={`inline-flex items-center gap-1 text-xs font-semibold ${wsOnline ? "text-emerald-400" : "text-slate-400"}`}>
                  <Radio className="w-3.5 h-3.5" />
                  {wsOnline ? "Live" : "Connecting"}
                </span>
              </div>

              {posts.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#161B24] border border-white/5 text-center text-sm text-slate-400">
                  No replies yet. Tap Join Live Thread to post with {hashtag}.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {posts.map((post) =>
                    post.is_system_event ? (
                      <div
                        key={post.id}
                        className="p-3.5 rounded-2xl bg-gradient-to-r from-red-500/15 to-blue-500/10 border border-red-400/30 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-extrabold tracking-wider text-red-300">SCORE ALERT</span>
                          <span className="text-slate-400">{relativeTime(post.created_at)}</span>
                        </div>
                        <p className="text-sm font-semibold text-white">
                          {renderWithHashtags(post.content)}
                        </p>
                      </div>
                    ) : (
                      <article
                        key={post.id}
                        className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#161B24] border border-white/5"
                      >
                        <div className="w-9 h-9 rounded-full bg-[#232B3A] overflow-hidden shrink-0 grid place-items-center text-xs font-bold text-white">
                          {safeImageUrl(post.avatar_url) ? (
                            <img
                              src={safeImageUrl(post.avatar_url)}
                              alt={`@${post.username}`}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            post.username.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 text-xs">
                            <strong className="text-sm font-bold text-white truncate">
                              @{post.username}
                            </strong>
                            <span className="text-slate-500">·</span>
                            <time className="text-slate-400 shrink-0">{relativeTime(post.created_at)}</time>
                          </div>
                          <p className="text-sm leading-relaxed text-slate-200 break-words">
                            {renderWithHashtags(post.content)}
                          </p>
                        </div>
                      </article>
                    )
                  )}
                </div>
              )}
            </section>
          )}
        </main>

        {/* Sticky Bottom CTA */}
        {activeEvent && (
          <div className="sticky bottom-0 z-20 p-4 bg-gradient-to-t from-[#0D0F14] via-[#0D0F14]/95 to-transparent">
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="w-full h-12 rounded-2xl bg-[#1E2A42] hover:bg-[#253554] border border-blue-400/25 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xl transition active:scale-[0.985]"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Join Live Thread</span>
            </button>
          </div>
        )}

        {/* Quick-Reply Composer Modal */}
        {composerOpen && activeEvent && (
          <div
            onClick={(e) => e.target === e.currentTarget && setComposerOpen(false)}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm flex items-end justify-center p-3"
          >
            <form
              onSubmit={(e) => void handlePostSubmit(e)}
              className="w-full max-w-lg rounded-3xl bg-[#161B24] border border-white/10 p-4 space-y-3 shadow-2xl"
            >
              <div className="w-10 h-1 rounded-full bg-slate-600 mx-auto" />
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {activeEvent.home_code} vs {activeEvent.away_code}
                  </h3>
                  <p className="text-xs text-slate-400">Replying as @{currentUser.username}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  aria-label="Close"
                  className="w-9 h-9 rounded-full bg-[#1C222D] grid place-items-center text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={3}
                maxLength={280}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Post live into ${hashtag}...`}
                className="w-full rounded-2xl bg-[#0D0F14] border border-white/10 p-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-blue-400 resize-none"
              />
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => (d.includes(hashtag) ? d : `${d.trim()} ${hashtag} `.trimStart().slice(0, 280)))
                  }
                  className="px-3 py-1.5 rounded-xl bg-blue-500/15 border border-blue-400/30 text-xs font-bold text-blue-300"
                >
                  + {hashtag}
                </button>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 tabular-nums">{draft.length}/280</span>
                  <button
                    type="submit"
                    disabled={submitting || !draft.trim()}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-xs font-bold text-white inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? "Posting..." : "Post Live"}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveSportsFeed;
