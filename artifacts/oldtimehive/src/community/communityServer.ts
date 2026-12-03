import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { CommPost, CommReply, CommReport, CommState, CustomFeed } from "./types";
import { autoBuildCustomFeed, createInitialCommState } from "./seedData";

const STATE_FILE = path.resolve(import.meta.dirname, "../../.comm-hub-state.json");

let cachedState: CommState | null = null;

function ensureModerationFields(state: CommState): CommState {
  if (!Array.isArray(state.hiddenPostIds)) state.hiddenPostIds = [];
  if (!Array.isArray(state.blockedAuthorIds)) state.blockedAuthorIds = [];
  if (!Array.isArray(state.reports)) state.reports = [];
  return state;
}

function loadState(): CommState {
  if (cachedState) return ensureModerationFields(cachedState);
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, "utf8");
      const parsed = JSON.parse(raw) as CommState;
      if (parsed && Number(parsed.version) >= 2 && Array.isArray(parsed.posts) && Array.isArray(parsed.feeds) && Array.isArray(parsed.profiles)) {
        cachedState = ensureModerationFields(parsed);
        return cachedState;
      }
    }
  } catch {
    // Fall back to clean live state
  }
  cachedState = ensureModerationFields(createInitialCommState());
  return cachedState;
}

function saveState(state: CommState): void {
  state.updatedAt = Date.now();
  cachedState = state;
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state), "utf8");
  } catch {
    // Ignore read-only filesystem environments
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "access-control-allow-headers": "content-type",
    "content-length": String(Buffer.byteLength(body)),
  });
  res.end(body);
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function extractHashtags(text: string, extra: string[] = []): string[] {
  const tags = new Set<string>();
  const matches = text.match(/#[a-zA-Z0-9_]{2,32}/g) || [];
  for (const m of matches) tags.add(m.slice(1).toLowerCase());
  for (const e of extra) {
    const clean = String(e || "").replace(/^#/, "").trim().toLowerCase();
    if (clean) tags.add(clean);
  }
  return [...tags].slice(0, 8);
}

const BLOCKED_SAFETY_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(csam|child\s*porn|cp\s*links?|underage\s*nudes?)\b/i,
    reason: "This content violates our zero-tolerance child safety policy.",
  },
  {
    pattern: /\b(kill\s+yourself|kys\b|commit\s+suicide|how\s+to\s+hang\s+yourself)\b/i,
    reason: "Content encouraging self-harm or suicide is not allowed under Community Guidelines.",
  },
  {
    pattern: /\b(i\s+will\s+kill\s+you|shoot\s+up\s+the\s+school|bomb\s+threat)\b/i,
    reason: "Threats of violence are not allowed under Community Guidelines.",
  },
  {
    pattern: /\b(send\s+crypto\s+to\s+double|free\s+ssn\s+lookup|buy\s+stolen\s+cards|carding\s+method)\b/i,
    reason: "Fraud, phishing, and scam solicitations are not allowed under Community Guidelines.",
  },
];

function moderateCommunityText(text: string): string | null {
  const normalized = String(text || "").trim();
  if (!normalized) return null;
  for (const rule of BLOCKED_SAFETY_PATTERNS) {
    if (rule.pattern.test(normalized)) {
      return rule.reason;
    }
  }
  return null;
}

function anonymizeAuthorToken(rawAuthorId: string): string {
  const hash = crypto
    .createHash("sha256")
    .update(`oldtime-anon-v1:${rawAuthorId || "member"}`)
    .digest("hex")
    .slice(0, 12);
  return `anon_${hash}`;
}

export function attachCommunityHubRoutes(middlewares: {
  use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void;
}): void {
  middlewares.use((req, res, next) => {
    const urlStr = req.url || "";
    if (!urlStr.startsWith("/api/comm")) {
      next();
      return;
    }
    if ((req.method || "GET").toUpperCase() === "OPTIONS") {
      res.writeHead(204, {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
        "access-control-allow-headers": "content-type",
      });
      res.end();
      return;
    }

    void (async () => {
      try {
        const parsedUrl = new URL(urlStr, "http://localhost");
        const pathname = parsedUrl.pathname;
        const method = (req.method || "GET").toUpperCase();
        const state = loadState();

        // GET /api/comm/state
        if (method === "GET" && pathname === "/api/comm/state") {
          sendJson(res, 200, state);
          return;
        }

        // POST /api/comm/posts — create new post / anonymous post / multi-part thread / ghost post / poll / quote
        if (method === "POST" && pathname === "/api/comm/posts") {
          const body = await readJsonBody(req);
          const text = String(body.text || "").trim().slice(0, 1200);
          if (!text) {
            sendJson(res, 400, { error: "Post text is required." });
            return;
          }
          const rawParts = Array.isArray(body.threadParts)
            ? body.threadParts.map((p) => String(p || "").trim().slice(0, 1000)).filter(Boolean)
            : [];
          const safetyRejection = moderateCommunityText([text, ...rawParts].join("\n"));
          if (safetyRejection) {
            sendJson(res, 400, { error: safetyRejection });
            return;
          }

          const isGhost = body.isGhost === true;
          const isAnonymous = body.isAnonymous === true;
          const rawAuthorId = String(body.authorId || "me");
          const extraTags = Array.isArray(body.hashtags) ? body.hashtags.map(String) : [];
          const hashtags = extractHashtags(
            [text, ...rawParts].join(" "),
            isGhost ? [...extraTags, "ghost"] : extraTags
          );
          const pollOptionsRaw = Array.isArray(body.pollOptions)
            ? body.pollOptions.map((o) => String(o || "").trim().slice(0, 80)).filter(Boolean)
            : [];
          const poll =
            pollOptionsRaw.length >= 2
              ? {
                  options: pollOptionsRaw.slice(0, 4).map((label, idx) => ({
                    id: `opt-${Date.now()}-${idx}`,
                    label,
                    votes: 0,
                  })),
                  votedOptionId: null,
                  endsAt: Date.now() + 24 * 3_600_000,
                }
              : null;

          const now = Date.now();
          const newPost: CommPost = {
            id: `post-${now}-${Math.random().toString(36).slice(2, 6)}`,
            authorId: isAnonymous ? anonymizeAuthorToken(rawAuthorId) : rawAuthorId,
            ownerId: rawAuthorId,
            isAnonymous,
            authorHandle: isAnonymous ? "anonymous" : String(body.authorHandle || "you").replace(/^@/, ""),
            authorName: isAnonymous ? "Anonymous" : String(body.authorName || "You"),
            authorAvatarBg: isAnonymous ? "#27272a" : String(body.authorAvatarBg || "#f57816"),
            authorAvatarInk: isAnonymous ? "#e4e4e7" : String(body.authorAvatarInk || "#ffffff"),
            authorAvatarUrl: isAnonymous
              ? undefined
              : typeof body.authorAvatarUrl === "string" && body.authorAvatarUrl
                ? body.authorAvatarUrl
                : undefined,
            authorVerified: isAnonymous ? false : Boolean(body.authorVerified),
            text,
            threadParts: rawParts.length ? rawParts : undefined,
            createdAt: now,
            isGhost,
            expiresAt: isGhost ? now + 24 * 3_600_000 : null,
            mediaUrl: typeof body.mediaUrl === "string" && body.mediaUrl ? body.mediaUrl : undefined,
            mediaAspect:
              body.mediaAspect === "portrait" || body.mediaAspect === "square" || body.mediaAspect === "wide"
                ? body.mediaAspect
                : "landscape",
            mediaCaption: typeof body.mediaCaption === "string" ? body.mediaCaption.slice(0, 140) : undefined,
            hashtags,
            communityId: typeof body.communityId === "string" && body.communityId ? body.communityId : null,
            quotePostId: typeof body.quotePostId === "string" && body.quotePostId ? body.quotePostId : null,
            poll,
            contextNote: null,
            likes: 0,
            reposts: 0,
            bookmarks: 0,
            views: 1,
            liked: false,
            reposted: false,
            bookmarked: false,
            reportsCount: 0,
            replies: [],
          };

          state.posts.unshift(newPost);
          if (newPost.communityId) {
            const comm = state.communities.find((c) => c.id === newPost.communityId);
            if (comm) comm.recentPostsCount += 1;
          }
          saveState(state);
          sendJson(res, 201, { post: newPost, state });
          return;
        }

        // DELETE /api/comm/posts/:id
        const deletePostMatch = pathname.match(/^\/api\/comm\/posts\/([^/]+)$/);
        if (method === "DELETE" && deletePostMatch) {
          const postId = decodeURIComponent(deletePostMatch[1]);
          const idx = state.posts.findIndex((p) => p.id === postId);
          if (idx < 0) {
            sendJson(res, 404, { error: "Post not found." });
            return;
          }
          state.posts.splice(idx, 1);
          saveState(state);
          sendJson(res, 200, { deleted: true, state });
          return;
        }

        // POST /api/comm/posts/:id/report — real UGC report + immediate hide + auto-quarantine threshold
        const reportMatch = pathname.match(/^\/api\/comm\/posts\/([^/]+)\/report$/);
        if (method === "POST" && reportMatch) {
          const postId = decodeURIComponent(reportMatch[1]);
          const post = state.posts.find((p) => p.id === postId);
          if (!post) {
            sendJson(res, 404, { error: "Post not found." });
            return;
          }
          const body = await readJsonBody(req);
          const reason = String(body.reason || "Community Guidelines violation").trim().slice(0, 120);
          const details = String(body.details || "").trim().slice(0, 400);
          const reporterId = String(body.reporterId || "me").slice(0, 80);

          const report: CommReport = {
            id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            postId,
            reason,
            details: details || undefined,
            reporterId,
            createdAt: Date.now(),
          };
          state.reports = [report, ...(state.reports || [])].slice(0, 500);
          post.reportsCount = (post.reportsCount || 0) + 1;

          if (!state.hiddenPostIds?.includes(postId)) {
            state.hiddenPostIds = [...(state.hiddenPostIds || []), postId];
          }
          if (body.blockAuthor === true && post.authorId && !state.blockedAuthorIds?.includes(post.authorId)) {
            state.blockedAuthorIds = [...(state.blockedAuthorIds || []), post.authorId];
          }

          // Auto-remove severe/repeatedly reported posts (3+ reports) for UGC safety compliance
          if (post.reportsCount >= 3) {
            state.posts = state.posts.filter((p) => p.id !== postId);
          }

          saveState(state);
          sendJson(res, 201, { report, state });
          return;
        }

        // POST /api/comm/moderation/hide — hide a post immediately
        if (method === "POST" && pathname === "/api/comm/moderation/hide") {
          const body = await readJsonBody(req);
          const postId = String(body.postId || "").trim();
          if (!postId) {
            sendJson(res, 400, { error: "postId is required." });
            return;
          }
          if (!state.hiddenPostIds?.includes(postId)) {
            state.hiddenPostIds = [...(state.hiddenPostIds || []), postId];
          }
          saveState(state);
          sendJson(res, 200, { state });
          return;
        }

        // POST /api/comm/moderation/block — block an author (named or anonymous token)
        if (method === "POST" && pathname === "/api/comm/moderation/block") {
          const body = await readJsonBody(req);
          const authorId = String(body.authorId || "").trim();
          if (!authorId) {
            sendJson(res, 400, { error: "authorId is required." });
            return;
          }
          if (!state.blockedAuthorIds?.includes(authorId)) {
            state.blockedAuthorIds = [...(state.blockedAuthorIds || []), authorId];
          }
          saveState(state);
          sendJson(res, 200, { state });
          return;
        }

        // POST /api/comm/posts/:id/engage
        const engageMatch = pathname.match(/^\/api\/comm\/posts\/([^/]+)\/engage$/);
        if (method === "POST" && engageMatch) {
          const postId = decodeURIComponent(engageMatch[1]);
          const post = state.posts.find((p) => p.id === postId);
          if (!post) {
            sendJson(res, 404, { error: "Post not found." });
            return;
          }
          const body = await readJsonBody(req);
          const action = String(body.action || "");

          if (action === "like") {
            post.liked = !post.liked;
            post.likes = Math.max(0, post.likes + (post.liked ? 1 : -1));
            for (const tag of post.hashtags) {
              state.topicWeights[tag] = (state.topicWeights[tag] || 0) + (post.liked ? 1 : -0.5);
            }
          } else if (action === "repost") {
            post.reposted = !post.reposted;
            post.reposts = Math.max(0, post.reposts + (post.reposted ? 1 : -1));
          } else if (action === "bookmark") {
            post.bookmarked = !post.bookmarked;
            post.bookmarks = Math.max(0, post.bookmarks + (post.bookmarked ? 1 : -1));
          } else if (action === "vote" && post.poll) {
            const optionId = String(body.optionId || "");
            if (post.poll.votedOptionId !== optionId) {
              if (post.poll.votedOptionId) {
                const prev = post.poll.options.find((o) => o.id === post.poll?.votedOptionId);
                if (prev) prev.votes = Math.max(0, prev.votes - 1);
              }
              const chosen = post.poll.options.find((o) => o.id === optionId);
              if (chosen) {
                chosen.votes += 1;
                post.poll.votedOptionId = optionId;
              }
            }
          } else if (action === "signal") {
            const val = body.value === "interested" || body.value === "not_interested" ? body.value : null;
            post.interestSignal = val;
            const delta = val === "interested" ? 3 : val === "not_interested" ? -4 : 0;
            for (const tag of post.hashtags) {
              state.topicWeights[tag] = (state.topicWeights[tag] || 0) + delta;
            }
          } else if (action === "reply") {
            const text = String(body.text || "").trim().slice(0, 600);
            if (!text) {
              sendJson(res, 400, { error: "Reply text is required." });
              return;
            }
            const safetyRejection = moderateCommunityText(text);
            if (safetyRejection) {
              sendJson(res, 400, { error: safetyRejection });
              return;
            }
            const isAnonymous = body.isAnonymous === true;
            const rawAuthorId = String(body.authorId || "me");
            const reply: CommReply = {
              id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              authorId: isAnonymous ? anonymizeAuthorToken(rawAuthorId) : rawAuthorId,
              ownerId: rawAuthorId,
              isAnonymous,
              authorHandle: isAnonymous ? "anonymous" : String(body.authorHandle || "you").replace(/^@/, ""),
              authorName: isAnonymous ? "Anonymous" : String(body.authorName || "You"),
              authorAvatarBg: isAnonymous ? "#27272a" : String(body.authorAvatarBg || "#f57816"),
              authorAvatarInk: isAnonymous ? "#e4e4e7" : String(body.authorAvatarInk || "#ffffff"),
              authorAvatarUrl: isAnonymous
                ? undefined
                : typeof body.authorAvatarUrl === "string" && body.authorAvatarUrl
                  ? body.authorAvatarUrl
                  : undefined,
              text,
              createdAt: Date.now(),
              likes: 0,
              liked: false,
            };
            post.replies.push(reply);
          } else if (action === "like_reply") {
            const replyId = String(body.replyId || "");
            const reply = post.replies.find((r) => r.id === replyId);
            if (reply) {
              reply.liked = !reply.liked;
              reply.likes = Math.max(0, reply.likes + (reply.liked ? 1 : -1));
            }
          }

          saveState(state);
          sendJson(res, 200, { post, state });
          return;
        }

        // POST /api/comm/feeds/auto-build
        if (method === "POST" && pathname === "/api/comm/feeds/auto-build") {
          const body = await readJsonBody(req);
          const query = String(body.query || "").trim();
          const built = autoBuildCustomFeed(state, query);
          sendJson(res, 200, built);
          return;
        }

        // POST /api/comm/feeds — create custom feed
        if (method === "POST" && pathname === "/api/comm/feeds") {
          const body = await readJsonBody(req);
          const name = String(body.name || "").trim().slice(0, 48);
          if (!name) {
            sendJson(res, 400, { error: "Feed name is required." });
            return;
          }
          const description = String(body.description || "").trim().slice(0, 180);
          const safetyRejection = moderateCommunityText(`${name}\n${description}`);
          if (safetyRejection) {
            sendJson(res, 400, { error: safetyRejection });
            return;
          }
          const feed: CustomFeed = {
            id: `feed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name,
            description,
            isPublic: body.isPublic !== false,
            isAutoGenerated: body.isAutoGenerated === true,
            autoReason: typeof body.autoReason === "string" ? body.autoReason : undefined,
            pinned: body.pinned !== false,
            profileIds: Array.isArray(body.profileIds) ? body.profileIds.map(String) : [],
            topics: Array.isArray(body.topics)
              ? body.topics.map((t) => String(t).replace(/^#/, "").toLowerCase()).filter(Boolean)
              : [],
            keywords: Array.isArray(body.keywords) ? body.keywords.map((k) => String(k).toLowerCase()).filter(Boolean) : [],
            accentColor: String(body.accentColor || "#f57816"),
            createdAt: Date.now(),
          };
          state.feeds.push(feed);
          saveState(state);
          sendJson(res, 201, { feed, state });
          return;
        }

        // PATCH / DELETE /api/comm/feeds/:id
        const feedMatch = pathname.match(/^\/api\/comm\/feeds\/([^/]+)$/);
        if (feedMatch) {
          const feedId = decodeURIComponent(feedMatch[1]);
          const idx = state.feeds.findIndex((f) => f.id === feedId);
          if (idx < 0) {
            sendJson(res, 404, { error: "Feed not found." });
            return;
          }
          if (method === "DELETE") {
            if (state.feeds[idx].isCore) {
              sendJson(res, 400, { error: "Core feeds cannot be deleted." });
              return;
            }
            state.feeds.splice(idx, 1);
            saveState(state);
            sendJson(res, 200, { state });
            return;
          }
          if (method === "PATCH") {
            const body = await readJsonBody(req);
            const target = state.feeds[idx];
            if (typeof body.pinned === "boolean") target.pinned = body.pinned;
            if (typeof body.name === "string" && body.name.trim() && !target.isCore) {
              target.name = body.name.trim().slice(0, 48);
            }
            if (typeof body.description === "string" && !target.isCore) {
              target.description = body.description.trim().slice(0, 180);
            }
            if (typeof body.isPublic === "boolean" && !target.isCore) {
              target.isPublic = body.isPublic;
            }
            if (Array.isArray(body.profileIds)) target.profileIds = body.profileIds.map(String);
            if (Array.isArray(body.topics)) {
              target.topics = body.topics.map((t) => String(t).replace(/^#/, "").toLowerCase()).filter(Boolean);
            }
            saveState(state);
            sendJson(res, 200, { feed: target, state });
            return;
          }
        }

        // POST /api/comm/communities/:id/join
        const commMatch = pathname.match(/^\/api\/comm\/communities\/([^/]+)\/join$/);
        if (method === "POST" && commMatch) {
          const commId = decodeURIComponent(commMatch[1]);
          const comm = state.communities.find((c) => c.id === commId);
          if (!comm) {
            sendJson(res, 404, { error: "Community not found." });
            return;
          }
          comm.joined = !comm.joined;
          comm.membersCount = Math.max(0, comm.membersCount + (comm.joined ? 1 : -1));
          saveState(state);
          sendJson(res, 200, { community: comm, state });
          return;
        }

        // POST /api/comm/profiles/:id/follow or dismiss
        const profMatch = pathname.match(/^\/api\/comm\/profiles\/([^/]+)\/(follow|dismiss)$/);
        if (method === "POST" && profMatch) {
          const profId = decodeURIComponent(profMatch[1]);
          const op = profMatch[2];
          if (op === "dismiss") {
            if (!state.dismissedProfileIds.includes(profId)) {
              state.dismissedProfileIds.push(profId);
            }
            saveState(state);
            sendJson(res, 200, { state });
            return;
          }
          const profile = state.profiles.find((p) => p.id === profId);
          if (!profile) {
            sendJson(res, 404, { error: "Profile not found." });
            return;
          }
          profile.isFollowed = !profile.isFollowed;
          profile.followersCount = Math.max(0, profile.followersCount + (profile.isFollowed ? 1 : -1));
          saveState(state);
          sendJson(res, 200, { profile, state });
          return;
        }

        // POST /api/comm/hashtags/:tag/follow
        const tagMatch = pathname.match(/^\/api\/comm\/hashtags\/([^/]+)\/follow$/);
        if (method === "POST" && tagMatch) {
          const tag = decodeURIComponent(tagMatch[1]).toLowerCase().replace(/^#/, "");
          const exists = state.followedHashtags.includes(tag);
          state.followedHashtags = exists
            ? state.followedHashtags.filter((t) => t !== tag)
            : [...state.followedHashtags, tag];
          saveState(state);
          sendJson(res, 200, { followed: !exists, state });
          return;
        }

        sendJson(res, 404, { error: "Unknown community endpoint." });
      } catch (err) {
        sendJson(res, 500, { error: err instanceof Error ? err.message : "Community API error" });
      }
    })();
  });
}
