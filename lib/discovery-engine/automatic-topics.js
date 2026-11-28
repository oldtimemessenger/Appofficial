import { classifyDiscovery, normalizeDiscovery } from "./index.js";

export const AUTOMATIC_TOPIC_VERSION = "topic-registry-1";

export const TOPIC_POLICY = {
  minPosts: 3,
  minCreators: 2,
  minUniqueContent: 2,
  minConfidence: 0.5,
  snapshotMs: 60_000,
};

export const TOPIC_SYNONYMS = [
  ["Basketball", "nba"],
  ["NBA", "nba-league"],
  ["Lakers", "lakers"],
  ["Food", "food"],
  ["Travel", "travel"],
  ["Music", "music"],
  ["Comedy", "humor"],
  ["Humor", "humor"],
  ["Fitness", "fitness"],
  ["Gaming", "gaming"],
  ["Fashion", "fashion"],
  ["Beauty", "beauty"],
  ["Art", "art"],
  ["Photography", "photography"],
  ["Technology", "tech"],
  ["Dating", "dating"],
  ["Relationships", "relationships"],
  ["Running", "running"],
];

export function normalizeTopicName(value) {
  return normalizeDiscovery(value);
}

export function topicLookupKeys(text) {
  const words = normalizeDiscovery(text).split(" ").filter(Boolean);
  const keys = new Set(words);
  for (let i = 0; i < words.length - 1; i++) {
    keys.add(`${words[i]} ${words[i + 1]}`);
  }
  return [...keys].slice(0, 24);
}

export function topicFingerprint(text) {
  return normalizeDiscovery(text);
}

export function topicQualifies(stats, policy = TOPIC_POLICY) {
  return (
    stats.posts >= policy.minPosts &&
    stats.creators >= policy.minCreators &&
    stats.uniqueContent >= policy.minUniqueContent &&
    stats.confidence >= policy.minConfidence
  );
}

export function topicTrendScore(input) {
  const velocity = input.posts - input.previous * 0.5;
  const raw = Math.max(0, velocity) * 2 + input.creators * 3 + input.engagement * 1.2 + input.searches * 1.5;
  return raw / Math.pow(Math.max(1, input.ageHours) + 2, 0.5);
}

const STOP_WORDS = new Set([
  "with", "from", "that", "this", "have", "been", "were", "they", "their", "about",
  "into", "after", "before", "over", "under", "some", "more", "very", "just", "like",
  "your", "our", "and", "the", "for", "are", "was", "you", "all", "can", "had",
]);

function slugify(label) {
  return normalizeDiscovery(label).replace(/\s+/g, "-").slice(0, 64);
}

export function automaticTopicCandidates(input, excluded = []) {
  const text = String(input?.text ?? "");
  const excludedSet = new Set(excluded);
  const candidates = new Map();

  const add = item => {
    if (!item.id || !item.normalized || excludedSet.has(item.id)) return;
    if (!candidates.has(item.id)) candidates.set(item.id, item);
  };

  for (const topic of classifyDiscovery({ text, place: input?.place ?? null }, excluded)) {
    add({
      id: topic.id,
      label: topic.label,
      normalized: normalizeTopicName(topic.label),
      curated: 1,
      sensitive: topic.sensitive ? 1 : 0,
      confidence: topic.confidence,
    });
  }

  const norm = ` ${normalizeDiscovery(text)} `;
  if (norm.includes(" nba ")) {
    add({ id: "nba-league", label: "NBA", normalized: "nba", curated: 1, sensitive: 0, confidence: 0.9 });
  }
  if (norm.includes(" lakers ")) {
    add({ id: "lakers", label: "Lakers", normalized: "lakers", curated: 1, sensitive: 0, confidence: 0.9 });
  }

  for (const match of text.matchAll(/#([\p{L}\p{N}_]{2,48})/gu)) {
    const label = match[1].replace(/_/g, " ").trim();
    const normalized = normalizeTopicName(label);
    const id = slugify(label);
    if (normalized && id) {
      add({ id, label, normalized, curated: 0, sensitive: 0, confidence: 0.9 });
    }
  }

  for (const match of text.matchAll(/\b([A-Z][a-z]{2,}\s+[a-zA-Z]{3,})\b/g)) {
    const words = match[1].split(/\s+/);
    if (words.some(w => STOP_WORDS.has(w.toLowerCase()))) continue;
    const label = match[1].trim();
    const normalized = normalizeTopicName(label);
    const id = slugify(label);
    if (normalized && id && normalized.includes(" ")) {
      add({ id, label, normalized, curated: 0, sensitive: 0, confidence: 0.78 });
    }
  }

  return [...candidates.values()];
}
