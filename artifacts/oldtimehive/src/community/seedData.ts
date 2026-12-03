import type {
  CommPost,
  CommProfile,
  CommState,
  CommunityGroup,
  CustomFeed,
  TrendingStory,
} from "./types";

const NOW = Date.now();

export interface SmartFeedTemplate {
  id: string;
  label: string;
  name: string;
  description: string;
  topics: string[];
  keywords: string[];
  accentColor: string;
}

export const SMART_FEED_TEMPLATES: SmartFeedTemplate[] = [
  {
    id: "tpl-tech",
    label: "Tech & Silicon",
    name: "Silicon & Craft",
    description: "Hardware teardowns, local-first software, design systems, and independent builders.",
    topics: ["hardware", "designsystems", "silicon", "indiedev"],
    keywords: ["chip", "gpu", "kernel", "shader", "design", "browser", "local-first"],
    accentColor: "#1d4ed8",
  },
  {
    id: "tpl-fitness",
    label: "Strength & Gym",
    name: "Iron & Tempo",
    description: "Training logs, mobility protocols, hypertrophy breakdowns, and 6am sessions.",
    topics: ["hypertrophy", "morninglift", "running", "strength"],
    keywords: ["squat", "tempo", "protein", "zone 2", "miles", "pullups", "gym"],
    accentColor: "#15803d",
  },
  {
    id: "tpl-miami",
    label: "Miami & South FL",
    name: "Miami Pulse",
    description: "Wynwood studios, Brickell rooftops, late-night cafecito runs, and weekend pop-ups.",
    topics: ["miami", "wynwood", "florida", "nightlife"],
    keywords: ["miami", "brickell", "wynwood", "cafecito", "biscayne", "florida"],
    accentColor: "#0e7490",
  },
  {
    id: "tpl-music",
    label: "Live Music",
    name: "Soundcheck & Vinyl",
    description: "Tiny room gigs, analog synths, tour diaries, and underrated setlists.",
    topics: ["livemusic", "vinyl", "soundcheck", "indierock"],
    keywords: ["setlist", "synth", "concert", "vinyl", "album", "stage", "tour"],
    accentColor: "#b45309",
  },
  {
    id: "tpl-food",
    label: "Coffee & Eats",
    name: "Counter & Crumb",
    description: "Neighborhood bakeries, espresso pull notes, night markets, and zero-hype gems.",
    topics: ["coffee", "foodspots", "bakery", "houston"],
    keywords: ["espresso", "croissant", "tacos", "ramen", "roast", "bakery", "latte"],
    accentColor: "#c2410c",
  },
  {
    id: "tpl-latenight",
    label: "Late Night Takes",
    name: "After Midnight",
    description: "Unfiltered hot takes, weird internet finds, and disappearing midnight thoughts.",
    topics: ["hottake", "latenight", "culture", "ghost"],
    keywords: ["unpopular", "midnight", "honestly", "hot take", "opinion"],
    accentColor: "#334155",
  },
];

export function createInitialCommState(): CommState {
  const profiles: CommProfile[] = [];

  const communities: CommunityGroup[] = [
    {
      id: "comm-houston",
      name: "Houston",
      slug: "houston",
      category: "city",
      description: "Bayou City food trails, Montrose coffee spots, live shows, and neighborhood dispatches.",
      bannerColor: "#9a3412",
      bannerImage: "/community-media/comm_trend_city_1796238796623.jpg",
      hostHandle: "",
      membersCount: 0,
      recentPostsCount: 0,
      joined: false,
      hashtags: ["houston", "foodspots", "texas"],
      memberPreviewIds: [],
    },
    {
      id: "comm-miami",
      name: "Miami",
      slug: "miami",
      category: "city",
      description: "Wynwood studios, Brickell architecture, soundchecks, and golden-hour rides across the bay.",
      bannerColor: "#0e7490",
      bannerImage: "/community-media/comm_miami_night.jpg",
      hostHandle: "",
      membersCount: 0,
      recentPostsCount: 0,
      joined: false,
      hashtags: ["miami", "urbanism", "livemusic"],
      memberPreviewIds: [],
    },
    {
      id: "comm-tech",
      name: "Silicon & Craft",
      slug: "silicon-craft",
      category: "interest",
      description: "Hardware engineering, local-first software, tactile interfaces, and real shipping logs.",
      bannerColor: "#1e3a5f",
      bannerImage: "/community-media/comm_trend_tech_1796238795433.jpg",
      hostHandle: "",
      membersCount: 0,
      recentPostsCount: 0,
      joined: false,
      hashtags: ["hardware", "silicon", "indiedev", "designsystems"],
      memberPreviewIds: [],
    },
    {
      id: "comm-strength",
      name: "Iron & Tempo",
      slug: "iron-tempo",
      category: "interest",
      description: "Evidence-based hypertrophy, morning training clubs, and marathon pacing.",
      bannerColor: "#14532d",
      bannerImage: "/community-media/comm_trend_fitness_1796238796338.jpg",
      hostHandle: "",
      membersCount: 0,
      recentPostsCount: 0,
      joined: false,
      hashtags: ["hypertrophy", "morninglift", "running", "strength"],
      memberPreviewIds: [],
    },
    {
      id: "comm-music",
      name: "Soundcheck & Live",
      slug: "soundcheck-live",
      category: "interest",
      description: "Small-room shows, touring gear setups, vinyl pressings, and crowd-sourced setlists.",
      bannerColor: "#7c2d12",
      bannerImage: "/community-media/comm_trend_music_1796238797032.jpg",
      hostHandle: "",
      membersCount: 0,
      recentPostsCount: 0,
      joined: false,
      hashtags: ["livemusic", "vinyl", "soundcheck"],
      memberPreviewIds: [],
    },
    {
      id: "comm-food",
      name: "Counter & Crumb",
      slug: "counter-crumb",
      category: "interest",
      description: "Independent bakeries, single-origin espresso bars, and neighborhood kitchens.",
      bannerColor: "#92400e",
      bannerImage: "/community-media/comm_trend_food_1796238797720.jpg",
      hostHandle: "",
      membersCount: 0,
      recentPostsCount: 0,
      joined: false,
      hashtags: ["coffee", "foodspots", "bakery"],
      memberPreviewIds: [],
    },
    {
      id: "comm-texas",
      name: "Texas",
      slug: "texas",
      category: "city",
      description: "Austin, Houston, Dallas, and San Antonio — road trips, live rooms, and local builders.",
      bannerColor: "#7f1d1d",
      bannerImage: "/community-media/comm_texas_road.jpg",
      hostHandle: "",
      membersCount: 0,
      recentPostsCount: 0,
      joined: false,
      hashtags: ["texas", "houston", "indiedev"],
      memberPreviewIds: [],
    },
    {
      id: "comm-florida",
      name: "Florida",
      slug: "florida",
      category: "city",
      description: "Coastal runs, Tampa to Miami creative spaces, weather watch, and weekend culture.",
      bannerColor: "#0f766e",
      bannerImage: "/community-media/comm_coastal_run.jpg",
      hostHandle: "",
      membersCount: 0,
      recentPostsCount: 0,
      joined: false,
      hashtags: ["florida", "miami", "running"],
      memberPreviewIds: [],
    },
  ];

  const posts: CommPost[] = [];

  const feeds: CustomFeed[] = [
    {
      id: "feed-for-you",
      name: "For you",
      description: "Live mix tuned by your Signal Dial, follows, and Interested votes.",
      isPublic: false,
      isCore: true,
      pinned: true,
      profileIds: [],
      topics: [],
      keywords: [],
      accentColor: "#f57816",
      createdAt: NOW,
    },
    {
      id: "feed-following",
      name: "Following",
      description: "Chronological posts and updates strictly from accounts you follow.",
      isPublic: false,
      isCore: true,
      pinned: true,
      profileIds: [],
      topics: [],
      keywords: [],
      accentColor: "#17191c",
      createdAt: NOW,
    },
    {
      id: "feed-ghost",
      name: "Ghost posts",
      description: "Unfiltered 24-hour posts that vanish cleanly when the timer hits zero.",
      isPublic: false,
      isCore: true,
      pinned: true,
      profileIds: [],
      topics: ["ghost"],
      keywords: [],
      accentColor: "#475569",
      createdAt: NOW,
    },
  ];

  return {
    version: 2,
    profiles,
    posts,
    feeds,
    communities,
    followedHashtags: [],
    dismissedProfileIds: [],
    hiddenPostIds: [],
    blockedAuthorIds: [],
    reports: [],
    topicWeights: {},
    updatedAt: NOW,
  };
}

const HASHTAG_META: Record<
  string,
  { headline: string; category: string; thumbnailUrl?: string; bannerColor: string }
> = {
  hardware: {
    headline: "Hardware & Builds",
    category: "Tech",
    bannerColor: "#1e3a5f",
  },
  hypertrophy: {
    headline: "Strength & Training",
    category: "Fitness",
    bannerColor: "#14532d",
  },
  livemusic: {
    headline: "Live Music & Setlists",
    category: "Music",
    bannerColor: "#7c2d12",
  },
  coffee: {
    headline: "Coffee & Bakeries",
    category: "Food",
    bannerColor: "#92400e",
  },
  urbanism: {
    headline: "Cities & Architecture",
    category: "Cities",
    bannerColor: "#0e7490",
  },
  designsystems: {
    headline: "Design & Craft",
    category: "Design",
    bannerColor: "#b45309",
  },
  miami: {
    headline: "Miami",
    category: "Local",
    bannerColor: "#0f766e",
  },
  houston: {
    headline: "Houston",
    category: "Local",
    bannerColor: "#9a3412",
  },
};

/**
 * Computes live "Trending now" clusters directly from real user posts.
 */
export function computeTrendingStories(state: CommState): TrendingStory[] {
  const buckets = new Map<string, CommPost[]>();
  for (const post of state.posts) {
    if (post.isGhost && post.expiresAt && post.expiresAt <= Date.now()) continue;
    for (const rawTag of post.hashtags) {
      const tag = rawTag.toLowerCase().replace(/^#/, "");
      if (!tag || tag === "ghost") continue;
      const list = buckets.get(tag) || [];
      list.push(post);
      buckets.set(tag, list);
    }
  }

  const stories: TrendingStory[] = [];
  for (const [tag, tagPosts] of buckets.entries()) {
    const sorted = [...tagPosts].sort((a, b) => (b.likes + b.reposts * 2) - (a.likes + a.reposts * 2));
    const lead = sorted[0];
    const meta = HASHTAG_META[tag];
    const uniqueAuthors = new Set(tagPosts.map((p) => p.authorHandle));
    const totalViews = tagPosts.reduce((acc, p) => acc + (p.views || 0), 0);
    const totalInteractions = tagPosts.reduce((acc, p) => acc + p.likes + p.reposts + p.replies.length, 0);

    const leadSnippet = lead.text.replace(/#[a-z0-9_]+/gi, "").trim();
    const trimmedSummary =
      leadSnippet.length > 118 ? `${leadSnippet.slice(0, 115).trim()}…` : leadSnippet;

    stories.push({
      id: `trend-${tag}`,
      tag,
      headline: meta?.headline || `#${tag}`,
      summary: trimmedSummary
        ? `${trimmedSummary} (${uniqueAuthors.size} ${uniqueAuthors.size === 1 ? "person" : "people"}${totalInteractions > 0 ? ` · ${totalInteractions.toLocaleString()} engagements` : ""})`
        : `${tagPosts.length} ${tagPosts.length === 1 ? "post" : "posts"} in #${tag}`,
      postCount: tagPosts.length,
      viewsCount: totalViews,
      category: meta?.category || "Trending",
      thumbnailUrl: lead.mediaUrl || meta?.thumbnailUrl,
      bannerColor: meta?.bannerColor || "#1f2937",
      hostHandle: lead.authorHandle,
      followed: state.followedHashtags.includes(tag),
    });
  }

  return stories.sort((a, b) => (b.postCount - a.postCount) || (b.viewsCount - a.viewsCount));
}

/**
 * Deterministic Smart Auto-Build feed engine: analyzes a prompt/topic keyword or
 * preset template and automatically selects matching profiles, hashtags, keywords,
 * and accent color.
 */
export function autoBuildCustomFeed(
  state: CommState,
  query: string
): {
  name: string;
  description: string;
  profileIds: string[];
  topics: string[];
  keywords: string[];
  accentColor: string;
  autoReason: string;
} {
  const clean = query.trim();
  const lower = clean.toLowerCase();

  const tplMatch = SMART_FEED_TEMPLATES.find(
    (t) =>
      t.id === lower ||
      t.label.toLowerCase() === lower ||
      t.name.toLowerCase() === lower ||
      t.topics.some((topic) => lower.includes(topic)) ||
      t.keywords.some((kw) => lower.includes(kw))
  );

  if (tplMatch) {
    const matchedProfiles = state.profiles
      .filter((p) => p.topics.some((t) => tplMatch.topics.includes(t)))
      .map((p) => p.id);
    return {
      name: tplMatch.name,
      description: tplMatch.description,
      profileIds: matchedProfiles.slice(0, 5),
      topics: tplMatch.topics,
      keywords: tplMatch.keywords,
      accentColor: tplMatch.accentColor,
      autoReason: `Auto-built from "${tplMatch.label}"`,
    };
  }

  const tokens = lower
    .split(/[^a-z0-9]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);

  const matchedProfileIds = new Set<string>();
  const matchedTopics = new Set<string>();

  for (const profile of state.profiles) {
    const hay = `${profile.displayName} ${profile.handle} ${profile.bio} ${profile.city || ""} ${profile.topics.join(" ")}`.toLowerCase();
    if (tokens.some((tok) => hay.includes(tok))) {
      matchedProfileIds.add(profile.id);
      profile.topics.slice(0, 2).forEach((t) => matchedTopics.add(t));
    }
  }

  for (const post of state.posts) {
    const hay = `${post.text} ${post.hashtags.join(" ")}`.toLowerCase();
    if (tokens.some((tok) => hay.includes(tok))) {
      matchedProfileIds.add(post.authorId);
      post.hashtags.forEach((h) => matchedTopics.add(h.toLowerCase()));
    }
  }

  tokens.forEach((t) => matchedTopics.add(t));

  const titleCased = clean
    ? clean
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : "Custom Mix";

  const palette = ["#f57816", "#1d4ed8", "#0e7490", "#15803d", "#9a3412", "#334155"];
  const accentColor = palette[titleCased.length % palette.length];

  return {
    name: titleCased.slice(0, 36),
    description: `Posts and voices around ${clean || "your interests"}.`,
    profileIds: [...matchedProfileIds].slice(0, 5),
    topics: [...matchedTopics].slice(0, 6),
    keywords: tokens.slice(0, 8),
    accentColor,
    autoReason: `Topic · ${titleCased}`,
  };
}
