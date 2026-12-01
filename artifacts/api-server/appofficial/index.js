const WINDOW_MS = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 1000;
const TOPIC_LIMIT = 8;
const MAX_PHRASES_PER_TOPIC = 512;
const SUMMARY_FRESH_MS = 4 * 60 * 60 * 1000;

const STOP_WORDS = new Set([
  "about", "after", "again", "also", "and", "are", "because", "been", "before",
  "being", "but", "can", "could", "did", "does", "doing", "down", "each", "for",
  "from", "get", "got", "had", "has", "have", "here", "how", "into", "its",
  "just", "like", "make", "more", "most", "new", "not", "now", "off", "old",
  "onto", "our", "out", "over", "same", "she", "should", "some", "such", "than",
  "that", "the", "their", "them", "then", "there", "these", "they", "this",
  "those", "through", "too", "under", "use", "very", "was", "were", "what",
  "when", "where", "which", "who", "will", "with", "would", "you", "your",
]);

function cleanTokens(text, topicLabel) {
  const excluded = new Set(
    String(topicLabel || "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [],
  );
  const safeText = String(text || "")
    .replace(/https?:\/\/\S+/giu, " ")
    .replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/giu, " ")
    .replace(/@[a-z0-9_]+/giu, " ");
  return (safeText.toLowerCase().normalize("NFKC").match(/[\p{L}][\p{L}\p{N}']*/gu) || [])
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word) && !excluded.has(word));
}

function collectPhrases(text, topicLabel, phraseCounts, authorId) {
  const tokens = cleanTokens(text, topicLabel);
  const phrases = new Set(tokens);
  for (let index = 0; index < tokens.length - 1; index += 1) {
    phrases.add(`${tokens[index]} ${tokens[index + 1]}`);
  }
  for (const phrase of phrases) {
    let entry = phraseCounts.get(phrase);
    if (!entry) {
      if (phraseCounts.size >= MAX_PHRASES_PER_TOPIC) continue;
      entry = { posts: 0, authors: new Set() };
      phraseCounts.set(phrase, entry);
    }
    entry.posts += 1;
    if (entry.authors.size < 3) entry.authors.add(authorId);
  }
}

export function buildTrendSummary(topicLabel, postCount, creatorCount, phrases = []) {
  const label = String(topicLabel || "this topic").replace(/^#/, "").trim().slice(0, 70) || "this topic";
  const highlights = phrases.slice(0, 3);
  const lead = highlights.length
    ? `Public discussion about ${label} often mentions ${highlights.join(", ")}.`
    : `Public discussion is centered on ${label}.`;
  const detail = `${Number(postCount) || 0} posts from ${Number(creatorCount) || 0} creators in the last 24 hours.`;
  return `${lead} ${detail}`.slice(0, 300);
}

function parseTopicIds(value) {
  try {
    const parsed = JSON.parse(String(value || "[]"));
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

async function allResults(statement) {
  const response = await statement.all();
  return Array.isArray(response?.results) ? response.results : [];
}

export async function runAutomation(db, scheduledTime = Date.now()) {
  const windowEnd = Math.trunc(scheduledTime);
  const windowStart = windowEnd - WINDOW_MS;
  const topics = await allResults(db.prepare(`
    SELECT t.id AS topic_id,t.label,
      COUNT(DISTINCT p.id) AS post_count,
      COUNT(DISTINCT p.author_id) AS creator_count
    FROM posts p
    JOIN users u ON u.id=p.author_id
    JOIN discovery_post_topics dpt ON dpt.post_id=p.id
    JOIN discovery_topics t ON t.id=dpt.topic_id
    WHERE p.visibility='public' AND p.archived_at IS NULL
      AND u.is_private=0 AND u.is_virtual=0
      AND p.created_at>=? AND p.created_at<=?
      AND t.status='qualified' AND t.sensitive=0
    GROUP BY t.id,t.label
    ORDER BY post_count DESC,creator_count DESC,t.label COLLATE NOCASE
    LIMIT ?
  `).bind(windowStart, windowEnd, TOPIC_LIMIT));

  if (!topics.length) {
    return { postsConsidered: 0, summariesUpdated: 0, windowStart, windowEnd };
  }

  const topicIds = topics.map((topic) => topic.topic_id);
  const topicIdJson = JSON.stringify(topicIds);
  const accumulators = new Map(topicIds.map((id) => [id, new Map()]));
  let cursorTime = windowStart - 1;
  let cursorId = "";
  let postsConsidered = 0;

  while (true) {
    const page = await allResults(db.prepare(`
      SELECT p.id,p.author_id,p.text,p.created_at,json_group_array(t.id) AS topic_ids
      FROM posts p
      JOIN users u ON u.id=p.author_id
      JOIN discovery_post_topics dpt ON dpt.post_id=p.id
      JOIN discovery_topics t ON t.id=dpt.topic_id
      WHERE p.visibility='public' AND p.archived_at IS NULL
        AND u.is_private=0 AND u.is_virtual=0
        AND p.created_at>=? AND p.created_at<=?
        AND t.status='qualified' AND t.sensitive=0
        AND t.id IN (SELECT value FROM json_each(?))
        AND (p.created_at>? OR (p.created_at=? AND p.id>?))
      GROUP BY p.id,p.author_id,p.text,p.created_at
      ORDER BY p.created_at ASC,p.id ASC
      LIMIT ?
    `).bind(windowStart, windowEnd, topicIdJson, cursorTime, cursorTime, cursorId, PAGE_SIZE));

    if (!page.length) break;
    for (const post of page) {
      postsConsidered += 1;
      for (const topicId of parseTopicIds(post.topic_ids)) {
        const phrases = accumulators.get(topicId);
        const topic = topics.find((candidate) => candidate.topic_id === topicId);
        if (phrases && topic) collectPhrases(post.text, topic.label, phrases, post.author_id);
      }
    }
    const last = page[page.length - 1];
    cursorTime = Number(last.created_at);
    cursorId = String(last.id);
    if (page.length < PAGE_SIZE) break;
  }

  const updates = topics.map((topic) => {
    const phrases = [...(accumulators.get(topic.topic_id) || new Map()).entries()]
      .filter(([, count]) => count.posts >= 2 && count.authors.size >= 2)
      .sort((left, right) => right[1].authors.size - left[1].authors.size ||
        right[1].posts - left[1].posts || left[0].localeCompare(right[0]))
      .slice(0, 3)
      .map(([phrase]) => phrase);
    return db.prepare(`
      UPDATE discovery_topics SET summary=?,summary_updated_at=?
      WHERE id=? AND status='qualified' AND sensitive=0
    `).bind(
      buildTrendSummary(topic.label, topic.post_count, topic.creator_count, phrases),
      windowEnd,
      topic.topic_id,
    );
  });

  await db.batch(updates);
  return { postsConsidered, summariesUpdated: updates.length, windowStart, windowEnd };
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      runAutomation(env.DB, event.scheduledTime).catch((error) => {
        console.error("appofficial trend summary run failed", error);
      }),
    );
  },

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({ ok: true });
    }
    return new Response("Not found", { status: 404 });
  },
};
