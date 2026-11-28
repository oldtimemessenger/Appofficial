export const TOPICS = [
  { id: "relationship-humor", label: "Relationship Humor", terms: ["relationship humor", "marriage joke", "husband funny", "wife funny", "married joke"] },
  { id: "dating-humor", label: "Dating Humor", terms: ["dating humor", "first date joke", "date night joke", "funny first date", "dating meme"] },
  { id: "nba", label: "Basketball", terms: ["basketball", "nba", "lebron", "lakers", "celtics", "warriors", "hoops", "dunk", "courtside", "arena", "wnba"] },
  { id: "humor", label: "Humor", terms: ["humor", "funny", "joke", "laugh", "laughing", "comedy", "meme", "skit", "hilarious"] },
  { id: "relationships", label: "Relationships", terms: ["relationship", "relationships", "boyfriend", "girlfriend", "husband", "wife", "partner", "marriage", "couple"] },
  { id: "dating", label: "Dating", terms: ["dating", "date", "date night", "first date", "crush", "hinge", "tinder"] },
  { id: "food", label: "Food", terms: ["food", "dinner", "lunch", "breakfast", "recipe", "cooking", "baking", "restaurant", "pasta", "coffee", "brunch"] },
  { id: "travel", label: "Travel", terms: ["travel", "trip", "road trip", "vacation", "airport", "flight", "hotel", "beach", "explore"] },
  { id: "fashion", label: "Fashion", terms: ["fashion", "outfit", "style", "streetwear", "sneakers", "fit check", "wardrobe"] },
  { id: "beauty", label: "Beauty", terms: ["beauty", "makeup", "skincare", "hair", "glam", "routine"] },
  { id: "music", label: "Music", terms: ["music", "song", "concert", "album", "singer", "guitar", "playlist", "live music"] },
  { id: "running", label: "Running", terms: ["running", "runner", "marathon", "jogging", "5k", "10k", "track"] },
  { id: "fitness", label: "Fitness", terms: ["fitness", "gym", "workout", "exercise", "yoga", "pilates", "training"] },
  { id: "art", label: "Art", terms: ["art", "painting", "drawing", "illustration", "sketch", "gallery", "artwork"] },
  { id: "photography", label: "Photography", terms: ["photography", "photographer", "photoshoot", "camera", "portrait"] },
  { id: "gaming", label: "Gaming", terms: ["gaming", "gamer", "gameplay", "playstation", "xbox", "nintendo", "esports"] },
  { id: "tech", label: "Technology", terms: ["tech", "technology", "coding", "software", "programming", "developer", "ai"] },
];

export function normalizeDiscovery(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[#@_]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function postCorpus(post) {
  const placeLabel = post?.place?.label || post?.place?.name || "";
  return normalizeDiscovery([
    post?.caption,
    post?.text,
    post?.sound,
    post?.location,
    placeLabel,
    ...(Array.isArray(post?.tags) ? post.tags : []),
  ].join(" "));
}

function containsTerm(paddedText, term) {
  const norm = normalizeDiscovery(term);
  return Boolean(norm) && paddedText.includes(` ${norm} `);
}

export function classifyDiscovery(post, excluded = []) {
  const text = postCorpus(post);
  if (!text) return [];
  const padded = ` ${text} `;
  const excludedSet = new Set(excluded);
  const matchedIds = new Set();
  const matches = [];

  for (const topic of TOPICS) {
    if (excludedSet.has(topic.id)) continue;
    const hit = topic.terms.some(term => containsTerm(padded, term));
    if (hit) {
      matchedIds.add(topic.id);
      matches.push({ id: topic.id, label: topic.label, confidence: 0.85, terms: topic.terms, sensitive: topic.sensitive });
    }
  }

  if (!excludedSet.has("dating-humor") && !matchedIds.has("dating-humor") && matchedIds.has("dating") && matchedIds.has("humor")) {
    matchedIds.add("dating-humor");
    matches.unshift({ id: "dating-humor", label: "Dating Humor", confidence: 0.82 });
  }
  if (
    !excludedSet.has("relationship-humor") &&
    !matchedIds.has("relationship-humor") &&
    matchedIds.has("humor") &&
    ["marriage", "husband", "wife", "married", "relationship", "relationships"].some(t => containsTerm(padded, t))
  ) {
    matchedIds.add("relationship-humor");
    matches.unshift({ id: "relationship-humor", label: "Relationship Humor", confidence: 0.82 });
  }

  return matches;
}

export function discoveryQueryTokens(query) {
  return normalizeDiscovery(query)
    .split(" ")
    .filter(token => token.length >= 2)
    .slice(0, 8);
}

export function discoveryFtsQuery(query) {
  const tokens = discoveryQueryTokens(query);
  return tokens.map(t => `"${t.replace(/"/g, "")}"*`).join(" AND ");
}

export function makeDiscoveryDocument(input, excluded = []) {
  const rawText = String(input?.text ?? "");
  const tags = [...new Set((rawText.match(/#[\p{L}\p{N}_]+/gu) ?? []).map(t => t.toLowerCase()))];
  const topics = classifyDiscovery({ text: rawText, place: input?.place ?? null }, excluded);
  const placeLabel = typeof input?.place?.label === "string" ? input.place.label : typeof input?.place?.name === "string" ? input.place.name : "";
  const body = [rawText, placeLabel].filter(Boolean).join(" ").trim();
  const topicText = topics.map(t => t.label).join(" ");
  return { body, topicText, tags, topics };
}

export function emergingDiscoveryTopics(posts) {
  const buckets = new Map();
  for (const post of posts || []) {
    const hashtags = post.text?.match(/#([\p{L}\p{N}_]{2,40})/gu) ?? [];
    for (const raw of hashtags) {
      const label = raw.slice(1).replace(/_/g, " ");
      const key = normalizeDiscovery(label);
      if (!key) continue;
      let entry = buckets.get(key);
      if (!entry) {
        entry = { label, posts: new Set(), creators: new Set() };
        buckets.set(key, entry);
      }
      entry.posts.add(post.id);
      entry.creators.add(post.authorId);
    }
  }
  return [...buckets.values()]
    .filter(b => b.posts.size >= 3 && b.creators.size >= 2)
    .map(b => ({ label: b.label, postCount: b.posts.size, creatorCount: b.creators.size }))
    .sort((a, b) => b.postCount - a.postCount)
    .slice(0, 12);
}

function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      dp[i] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[i], dp[i - 1]);
      prev = temp;
    }
  }
  return dp[a.length];
}

export function correctDiscoveryQuery(query, corpus) {
  const tokens = discoveryQueryTokens(query);
  if (tokens.length !== 1) return null;
  const target = tokens[0];
  if (target.length < 4) return null;
  const vocab = new Set();
  for (const doc of corpus || []) {
    for (const word of normalizeDiscovery(doc.body || doc.text || "").split(" ")) {
      if (word.length >= 4) vocab.add(word);
    }
  }
  let best = null;
  let bestDist = 3;
  for (const word of vocab) {
    const d = editDistance(target, word);
    if (d > 0 && d < bestDist) {
      bestDist = d;
      best = word;
    }
  }
  return best;
}

export function rankDiscovery(items, options = {}) {
  const { query = "", interests = [], now = Date.now() } = options;
  const queryNorm = normalizeDiscovery(query);
  const interestSet = new Set(interests.map(i => normalizeDiscovery(i)));

  return [...items].sort((a, b) => {
    const scoreOf = item => {
      const engagement = Math.log1p(item.likes + 2 * item.reposts + 1.4 * item.comments);
      const ageHours = Math.max(0, (now - item.createdAt) / 3_600_000);
      const recency = 1 / Math.pow(ageHours + 2, 0.5);
      const topicBoost = item.topics.some(t => interestSet.has(normalizeDiscovery(t.id)) || interestSet.has(normalizeDiscovery(t.label))) ? 1.5 : 0;
      const queryBoost = queryNorm && normalizeDiscovery(item.text).includes(queryNorm) ? 2.0 : 0;
      return engagement * 0.4 + recency * 2 + topicBoost + queryBoost - item.searchRank * 0.5;
    };
    return scoreOf(b) - scoreOf(a) || b.createdAt - a.createdAt || a.id.localeCompare(b.id);
  });
}
