import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import type { Database, Statement } from "../src/cloudflare/runtime";
import { RadioRoomCore, type RadioSocketLike } from "../src/cloudflare/RadioRoomDO";
import { radioRequest } from "../src/cloudflare/radio";

async function fixture(t: TestContext) {
  const sqlite = new DatabaseSync(":memory:");
  const directory = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(directory).filter(name => name.endsWith(".sql")).sort()) {
    sqlite.exec(readFileSync(new URL(file, directory), "utf8"));
  }
  t.after(() => sqlite.close());
  const db: Database = {
    prepare(sql: string): Statement {
      let values: unknown[] = [];
      return {
        bind(...args: unknown[]) { values = args; return this; },
        async first<T>() { return (sqlite.prepare(sql).get(...values) ?? null) as T | null; },
        async all<T>() { return { success: true, results: sqlite.prepare(sql).all(...values) as T[] }; },
        async run() {
          const result = sqlite.prepare(sql).run(...values);
          return { success: true, meta: { changes: Number(result.changes) } };
        },
      };
    },
    async batch(statements) { return Promise.all(statements.map(statement => statement.run())); },
  };
  const users = [randomUUID(), randomUUID(), randomUUID()];
  for (const [index, id] of users.entries()) {
    sqlite.prepare(`INSERT INTO users
      (id,email,username,display_name,password_salt,password_hash,created_at) VALUES (?,?,?,?,?,?,?)`)
      .run(id, `camera${index}@example.test`, `camera${index}`, `Camera ${index}`, "test", "test", Date.now());
  }
  const [hostId, speakerId, listenerId] = users;
  const stationId = randomUUID();
  sqlite.prepare(`INSERT INTO stations
    (id,host_id,title,cover_url,visibility,status,record_enabled,started_at) VALUES (?,?,?,?,'public','live',0,?)`)
    .run(stationId, hostId, "Camera room", "/radio-covers/midnight-fm.jpg", Date.now());

  const core = new RadioRoomCore(db);
  function socket() {
    const messages: Array<{ event: string; data: Record<string, any> }> = [];
    const ws: RadioSocketLike = {
      readyState: 1,
      send(raw) { messages.push(JSON.parse(raw)); },
      close() { this.readyState = 3; },
    };
    return { ws, messages };
  }
  const host = socket(), speaker = socket(), listener = socket();
  for (const [participant, userId] of [[host, hostId], [speaker, speakerId], [listener, listenerId]] as const) {
    assert.deepEqual(await core.attachSocket(participant.ws, { stationId, userId, sessionHash: "test" }), { ok: true });
  }
  const send = (participant: ReturnType<typeof socket>, event: string, data: object) =>
    core.handleMessage(participant.ws, JSON.stringify({ event, data }));
  const snapshot = () => listener.messages.filter(message => message.event === "room:state").at(-1)!.data;
  return { sqlite, db, core, host, speaker, listener, hostId, speakerId, listenerId, stationId, send, snapshot };
}

test("host audio and camera tracks coexist and late joiners receive camera state", async t => {
  const f = await fixture(t);
  await f.send(f.host, "sfu:track_published", { sessionId: "host_session", trackName: "microphone" });
  await f.send(f.host, "sfu:track_published", { sessionId: "host_session", trackName: "camera", kind: "video" });
  const host = f.snapshot().speakers.find((speaker: any) => speaker.userId === f.hostId);
  assert.equal(host.sfuTrackName, "microphone");
  assert.equal(host.sfuVideoTrackName, "camera");
  assert.equal(host.cameraOn, true);
  const events = f.listener.messages.filter(message => message.event === "sfu:track_published");
  assert.deepEqual(events.map(message => message.data.kind), ["audio", "video"]);
  const lateMessages: Array<any> = [];
  const late: RadioSocketLike = { readyState: 1, send(raw) { lateMessages.push(JSON.parse(raw)); }, close() {} };
  const lateId = randomUUID();
  f.sqlite.prepare(`INSERT INTO users
    (id,email,username,display_name,password_salt,password_hash,created_at) VALUES (?,?,?,?,?,?,?)`)
    .run(lateId, "late@example.test", "late", "Late listener", "test", "test", Date.now());
  await f.core.attachSocket(late, { stationId: f.stationId, userId: lateId, sessionHash: "test" });
  assert.equal(lateMessages.find(message => message.event === "room:state").data.speakers[0].sfuVideoTrackName, "camera");
  await f.send(f.host, "camera:state", { enabled: false });
  assert.equal(f.snapshot().speakers[0].cameraOn, false);
  assert.equal(f.snapshot().speakers[0].sfuTrackName, "microphone");
  await f.send(f.host, "camera:state", { enabled: true });
  assert.equal(f.snapshot().speakers[0].cameraOn, true);
});

test("listeners cannot advertise camera tracks and demotion removes speaker video", async t => {
  const f = await fixture(t);
  await f.send(f.listener, "sfu:track_published", { sessionId: "bad_session", trackName: "camera", kind: "video" });
  await f.send(f.listener, "camera:state", { enabled: true });
  assert.equal(f.host.messages.some(message => message.event === "sfu:track_published"), false);
  await f.send(f.host, "speaker:promote", { userId: f.speakerId });
  await f.send(f.speaker, "sfu:track_published", { sessionId: "guest_session", trackName: "guest-camera", kind: "video" });
  assert.equal(f.snapshot().speakers.find((speaker: any) => speaker.userId === f.speakerId)?.cameraOn, true);
  await f.send(f.host, "speaker:demote", { userId: f.speakerId });
  assert.equal(f.snapshot().speakers.some((speaker: any) => speaker.userId === f.speakerId), false);
  await f.send(f.host, "speaker:promote", { userId: f.speakerId });
  const promoted = f.snapshot().speakers.find((speaker: any) => speaker.userId === f.speakerId);
  assert.equal(promoted.cameraOn, false);
  assert.equal(promoted.sfuVideoTrackName, null);
});

test("SFU API rejects listener video publishing and surfaces per-track edge failures", async t => {
  const f = await fixture(t);
  const env = { DB: f.db, MEDIA: {} as any, SFU_APP_ID: "test-app", SFU_API_TOKEN: "test-token" };
  const originalFetch = globalThis.fetch;
  let edgeRequests = 0;
  globalThis.fetch = async () => {
    edgeRequests++;
    return Response.json({ tracks: [{ errorCode: "track_error", errorDescription: "Video track could not be published." }] });
  };
  t.after(() => { globalThis.fetch = originalFetch; });
  const request = () => new Request("https://example.test/api/radio/stations/" + f.stationId + "/sfu-session", {
    method: "POST", body: JSON.stringify({
      action: "tracks", sessionId: "host_session",
      tracks: [{ location: "local", mid: "1", trackName: "camera" }],
    }),
  });
  const path = `/radio/stations/${f.stationId}/sfu-session`;
  await assert.rejects(() => radioRequest(request(), env, f.listenerId, path), /Only active stage speakers/);
  assert.equal(edgeRequests, 0);
  await assert.rejects(() => radioRequest(request(), env, f.hostId, path), /Video track could not be published/);
  assert.equal(edgeRequests, 1);
});
