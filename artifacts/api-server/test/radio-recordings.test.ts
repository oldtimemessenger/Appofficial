import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import type { Database, MediaBucket, Statement } from "../src/cloudflare/runtime";
import {
  radioRecordingPlayback,
  radioRecordingSocialRequest,
} from "../src/cloudflare/radio-recordings";
import { radioRequest } from "../src/cloudflare/radio";

function fixture(t: TestContext) {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys=ON");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).filter(name => name.endsWith(".sql")).sort()) {
    sqlite.exec(readFileSync(new URL(file, dir), "utf8"));
  }
  t.after(() => sqlite.close());

  function prepare(sql: string): Statement {
    let values: unknown[] = [];
    return {
      bind(...input: unknown[]) { values = input; return this; },
      async first<T>() { return (sqlite.prepare(sql).get(...values) ?? null) as T | null; },
      async all<T>() { return { success: true, results: sqlite.prepare(sql).all(...values) as T[] }; },
      async run<T>() {
        const result = sqlite.prepare(sql).run(...values);
        return { success: true, meta: { changes: Number(result.changes) } };
      },
    };
  }
  const db: Database = {
    prepare,
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = await Promise.all(statements.map(statement => statement.run()));
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };

  const files = new Map<string, { bytes: Uint8Array; contentType: string }>();
  const media = {
    async head(key: string) {
      const item = files.get(key);
      return item ? {
        key, size: item.bytes.byteLength, etag: "fixture", httpEtag: "fixture",
        httpMetadata: { contentType: item.contentType },
      } : null;
    },
    async get(key: string, options?: { range?: { offset: number; length: number } }) {
      const item = files.get(key);
      if (!item) return null;
      const bytes = options?.range
        ? item.bytes.slice(options.range.offset, options.range.offset + options.range.length)
        : item.bytes;
      return {
        key, size: bytes.byteLength, etag: "fixture", httpEtag: "fixture",
        httpMetadata: { contentType: item.contentType },
        body: new Response(bytes).body!,
      };
    },
    async put(key: string, value: Uint8Array | ReadableStream, options?: { httpMetadata?: { contentType?: string } }) {
      const bytes = value instanceof Uint8Array
        ? new Uint8Array(value)
        : new Uint8Array(await new Response(value).arrayBuffer());
      files.set(key, { bytes, contentType: options?.httpMetadata?.contentType || "application/octet-stream" });
      return null;
    },
    async delete(key: string | string[]) {
      for (const item of Array.isArray(key) ? key : [key]) files.delete(item);
    },
    async list() { return { objects: [], truncated: false }; },
    async createMultipartUpload() { throw new Error("Not used in this test."); },
    resumeMultipartUpload() { throw new Error("Not used in this test."); },
  } satisfies MediaBucket;
  const env = { DB: db, MEDIA: media };

  const addUser = (username: string) => {
    const id = randomUUID();
    sqlite.prepare(`
      INSERT INTO users (id,email,username,display_name,password_salt,password_hash,created_at)
      VALUES (?,?,?,?,?,?,?)
    `).run(id, `${username}@example.test`, username, username, "fixture", "fixture", Date.now());
    return id;
  };
  const ownerId = addUser("radio_owner");
  const viewerId = addUser("radio_viewer");
  const stationId = randomUUID();
  sqlite.prepare(`
    INSERT INTO stations
      (id,host_id,title,cover_url,visibility,recording_visibility,status,record_enabled,
       recording_url,recording_mime,recording_duration_sec,started_at,ended_at)
    VALUES (?,?,?,?,?,?,'ended',1,?,?,30,?,?)
  `).run(
    stationId, ownerId, "Late Night", "/radio-covers/midnight-fm.jpg",
    "public", "private", `/api/radio/recordings/${stationId}/audio`,
    "audio/webm", Date.now() - 60_000, Date.now(),
  );
  files.set(`radio-recordings/${stationId}.audio`, {
    bytes: new Uint8Array([1, 2, 3, 4]),
    contentType: "audio/webm",
  });

  const social = (userId: string, path: string, method = "GET", payload?: unknown) =>
    radioRecordingSocialRequest(
      new Request(`https://heyoldtime.com/api${path}`, {
        method,
        headers: payload === undefined ? undefined : { "content-type": "application/json" },
        body: payload === undefined ? undefined : JSON.stringify(payload),
      }),
      env,
      userId,
      path,
    );

  return { sqlite, db, env, files, ownerId, viewerId, stationId, social, addUser };
}

test("recordings stay owner-only until explicitly shared and audio requires authorized access", async t => {
  const f = fixture(t);
  const path = `/radio/stations/${f.stationId}/interactions`;
  await assert.rejects(() => f.social(f.viewerId, path), error => error?.status === 404);
  await assert.rejects(
    () => radioRecordingPlayback(
      new Request(`https://heyoldtime.com/api/radio/recordings/${f.stationId}/audio`),
      f.env,
      `/radio/recordings/${f.stationId}/audio`,
      f.viewerId,
    ),
    error => error?.status === 404,
  );

  const ownerView = await f.social(f.ownerId, path);
  assert.equal(ownerView?.status, 200);
  const shared = await f.social(
    f.ownerId,
    `/radio/stations/${f.stationId}/recording-visibility`,
    "PUT",
    { visibility: "public" },
  );
  assert.equal(shared?.status, 200);
  assert.equal((await f.social(f.viewerId, path))?.status, 200);

  const playback = await radioRecordingPlayback(
    new Request(`https://heyoldtime.com/api/radio/recordings/${f.stationId}/audio`, {
      headers: { range: "bytes=1-2" },
    }),
    f.env,
    `/radio/recordings/${f.stationId}/audio`,
    f.viewerId,
  );
  assert.equal(playback.status, 206);
  assert.equal(playback.headers.get("cache-control"), "private, no-store");
  assert.equal(playback.headers.get("content-range"), "bytes 1-2/4");

  await f.social(f.ownerId, `/radio/stations/${f.stationId}/recording-visibility`, "PUT", { visibility: "private" });
  await assert.rejects(() => f.social(f.viewerId, path), error => error?.status === 404);
});

test("new broadcasts default to private recordings even when the live room is public", async t => {
  const f = fixture(t);
  const env = {
    ...f.env,
    RADIO_ROOM_DO: {
      idFromName: (name: string) => name,
      get: () => ({ fetch: async () => new Response(null, { status: 200 }) }),
    },
  } as Parameters<typeof radioRequest>[1];
  const response = await radioRequest(
    new Request("https://heyoldtime.com/api/radio/stations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Public live room", visibility: "public", recordEnabled: true }),
    }),
    env,
    f.ownerId,
    "/radio/stations",
  );
  assert.equal(response.status, 201);
  const payload = await response.json() as { station: { id: string; visibility: string; recordingVisibility: string } };
  assert.equal(payload.station.visibility, "public");
  assert.equal(payload.station.recordingVisibility, "private");
  assert.equal(
    f.sqlite.prepare("SELECT recording_visibility FROM stations WHERE id=?").get(payload.station.id)!.recording_visibility,
    "private",
  );
});

test("close-friends broadcasts require membership and stay hidden from ordinary friends", async t => {
  const f = fixture(t);
  const ordinaryFriendId = f.addUser("radio_ordinary_friend");
  const create = (userId: string) => radioRequest(
    new Request("https://heyoldtime.com/api/radio/stations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: "Close Friends live",
        visibility: "close-friends",
        recordEnabled: false,
      }),
    }),
    f.env,
    userId,
    "/radio/stations",
  );

  await assert.rejects(
    () => create(f.ownerId),
    error => error?.status === 409,
    "hosts must add at least one Close Friend before choosing this audience",
  );

  f.sqlite.prepare(`
    INSERT INTO close_friend_members (owner_id, member_id) VALUES (?, ?)
  `).run(f.ownerId, f.viewerId);
  f.sqlite.prepare(`
    INSERT INTO friendships (member_low_id, member_high_id) VALUES (?, ?)
  `).run(f.ownerId, ordinaryFriendId);

  const created = await create(f.ownerId);
  assert.equal(created.status, 201);
  const payload = await created.json() as {
    station: { id: string; visibility: string };
  };
  assert.equal(payload.station.visibility, "close-friends");
  const storedStation = f.sqlite.prepare(
    "SELECT visibility, close_friends_only FROM stations WHERE id=?",
  ).get(payload.station.id) as { visibility: string; close_friends_only: number };
  assert.equal(storedStation.visibility, "friends");
  assert.equal(storedStation.close_friends_only, 1);

  const listFor = (userId: string, filter: string) => radioRequest(
    new Request(`https://heyoldtime.com/api/radio/stations?visibility=${filter}`),
    f.env,
    userId,
    "/radio/stations",
  );
  const closeFriendList = await listFor(f.viewerId, "close-friends");
  const closeFriendData = await closeFriendList.json() as {
    liveStations: Array<{ id: string; visibility: string }>;
  };
  assert.deepEqual(closeFriendData.liveStations.map(station => station.id), [payload.station.id]);
  assert.equal(closeFriendData.liveStations[0].visibility, "close-friends");

  const friendsList = await listFor(f.viewerId, "friends");
  const friendsData = await friendsList.json() as {
    liveStations: Array<{ id: string }>;
  };
  assert.deepEqual(friendsData.liveStations.map(station => station.id), [payload.station.id]);

  const ordinaryFriendList = await listFor(ordinaryFriendId, "all");
  const ordinaryFriendData = await ordinaryFriendList.json() as {
    liveStations: Array<{ id: string }>;
  };
  assert.equal(ordinaryFriendData.liveStations.some(station => station.id === payload.station.id), false);

  await assert.rejects(
    () => radioRequest(
      new Request(`https://heyoldtime.com/api/radio/stations/${payload.station.id}/ticket`, { method: "POST" }),
      f.env,
      ordinaryFriendId,
      `/radio/stations/${payload.station.id}/ticket`,
    ),
    error => error?.status === 403,
    "ordinary friendships do not grant access to a Close Friends broadcast",
  );
  const ticket = await radioRequest(
    new Request(`https://heyoldtime.com/api/radio/stations/${payload.station.id}/ticket`, { method: "POST" }),
    f.env,
    f.viewerId,
    `/radio/stations/${payload.station.id}/ticket`,
  );
  assert.equal(ticket.status, 200);
});

test("recording comments, reactions and Facepops persist and are removed with the recording", async t => {
  const f = fixture(t);
  await f.social(f.ownerId, `/radio/stations/${f.stationId}/recording-visibility`, "PUT", { visibility: "public" });

  const commentResponse = await f.social(
    f.viewerId,
    `/radio/stations/${f.stationId}/comments`,
    "POST",
    { body: "This was a great session." },
  );
  assert.equal(commentResponse?.status, 201);
  const comment = await commentResponse!.json() as { id: string; body: string };
  assert.equal(comment.body, "This was a great session.");

  await f.social(f.viewerId, `/radio/stations/${f.stationId}/reactions`, "PUT", { reaction: "fire" });
  const reactionResult = await f.social(f.viewerId, `/radio/stations/${f.stationId}/interactions`);
  const reactionData = await reactionResult!.json() as { reactions: Array<{ reaction: string; count: number; mine: boolean }> };
  assert.deepEqual(reactionData.reactions, [{ reaction: "fire", count: 1, mine: true }]);

  const image = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64")}`;
  const facepopResponse = await f.social(f.viewerId, `/radio/stations/${f.stationId}/facepops`, "POST", {
    emoji: "😂",
    photoDataUrl: image,
  });
  assert.equal(facepopResponse?.status, 201);
  const facepop = await facepopResponse!.json() as { id: string; imageUrl: string };
  const facepopImage = await f.social(f.viewerId, `/radio/stations/${f.stationId}/facepops/${facepop.id}/image`);
  assert.equal(facepopImage?.status, 200);
  assert.equal(facepopImage?.headers.get("content-type"), "image/jpeg");
  assert.equal(facepopImage?.headers.get("cache-control"), "private, no-store");

  await assert.rejects(
    () => f.social(f.ownerId, `/radio/stations/${f.stationId}/comments/${comment.id}`, "DELETE"),
    error => error?.status === 404,
    "users can only delete their own comments",
  );
  await f.social(f.ownerId, `/radio/stations/${f.stationId}/recording`, "DELETE");
  assert.equal(f.files.has(`radio-recordings/${f.stationId}.audio`), false);
  assert.equal(f.files.has(`radio-facepops/${facepop.id}.img`), false);
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM radio_recording_comments WHERE station_id=?").get(f.stationId)!.n, 0);
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM radio_recording_reactions WHERE station_id=?").get(f.stationId)!.n, 0);
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM radio_recording_facepops WHERE station_id=?").get(f.stationId)!.n, 0);
  assert.equal(f.sqlite.prepare("SELECT recording_url FROM stations WHERE id=?").get(f.stationId)!.recording_url, null);
});
