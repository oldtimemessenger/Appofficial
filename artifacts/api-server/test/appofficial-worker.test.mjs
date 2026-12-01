import assert from "node:assert/strict";
import test from "node:test";
import { buildTrendSummary, runAutomation } from "../appofficial/index.js";

test("trend summaries use public activity counts and never claim AI authorship", () => {
  const summary = buildTrendSummary("Local Sports", 42, 9, ["playoff series", "home crowd"]);
  assert.equal(
    summary,
    "Public discussion about Local Sports often mentions playoff series, home crowd. 42 posts from 9 creators in the last 24 hours.",
  );
  assert.doesNotMatch(summary, /\bAI\b/i);
});

test("trend summaries have a safe fallback when no phrases repeat", () => {
  const summary = buildTrendSummary("#Culture", 3, 2);
  assert.equal(summary, "Public discussion is centered on Culture. 3 posts from 2 creators in the last 24 hours.");
  assert.ok(summary.length <= 300);
});

test("scheduled summaries page through every eligible post without a sample-size cutoff", async () => {
  const scheduledTime = 24 * 60 * 60 * 1000;
  const windowStart = 0;
  const allPosts = Array.from({ length: 1001 }, (_, index) => ({
    id: `post-${String(index + 1).padStart(4, "0")}`,
    author_id: `author-${index % 3}`,
    text: "Local playoff conversation",
    created_at: index + 1,
    topic_ids: '["nba"]',
  }));
  const readQueries = [];
  const writes = [];
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            all: async () => {
              readQueries.push({ sql, values });
              if (sql.includes("COUNT(DISTINCT p.id)")) {
                return { results: [{ topic_id: "nba", label: "Basketball", post_count: 1001, creator_count: 3 }] };
              }
              const cursorTime = Number(values[3]);
              const cursorId = String(values[5]);
              const page = allPosts.filter((post) =>
                post.created_at > cursorTime ||
                (post.created_at === cursorTime && post.id > cursorId),
              ).slice(0, Number(values[6]));
              return { results: page };
            },
            run: async () => ({ success: true }),
            sql,
            values,
          };
        },
      };
    },
    async batch(statements) {
      writes.push(...statements);
      return [];
    },
  };

  const result = await runAutomation(db, scheduledTime);

  assert.deepEqual(result, {
    postsConsidered: 1001,
    summariesUpdated: 1,
    windowStart,
    windowEnd: scheduledTime,
  });
  assert.equal(readQueries.filter((query) => query.sql.includes("json_group_array")).length, 2);
  assert.ok(readQueries.every(({ sql }) =>
    sql.includes("p.visibility='public'") &&
    sql.includes("p.archived_at IS NULL") &&
    sql.includes("u.is_private=0") &&
    sql.includes("u.is_virtual=0") &&
    !sql.includes("p.destination"),
  ));
  assert.equal(writes.length, 1);
  assert.match(writes[0].values[0], /Public discussion about Basketball/);
  assert.match(writes[0].values[0], /1001 posts from 3 creators/);
});
