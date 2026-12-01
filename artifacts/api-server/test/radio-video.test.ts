import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import type { Database, Statement } from "../src/cloudflare/runtime";
import { RadioRoomCore, type RadioSocketLike } from "../src/cloudflare/RadioRoomDO";
import { radioRequest } from "../src/cloudflare/radio";
import { constrainRadioAudioSdp, hasNonAudioMedia, RADIO_AUDIO_BITRATE_BPS } from "@workspace/api-zod/radio-audio-policy";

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
  return { sqlite, db, core, host, speaker, listener, hostId, speakerId, listenerId, stationId, send, snapshot, makeSocket: socket };
}

test("live broadcasts advertise only audio, including to late joiners", async t => {
  const f = await fixture(t);
  await f.send(f.host, "sfu:track_published", { sessionId: "host_session", trackName: "microphone" });
  await f.send(f.host, "sfu:track_published", { sessionId: "host_session", trackName: "camera", kind: "video" });
  const host = f.snapshot().speakers.find((speaker: any) => speaker.userId === f.hostId);
  assert.equal(host.sfuTrackName, "microphone");
  assert.equal(host.sfuVideoTrackName, undefined);
  assert.equal(host.cameraOn, undefined);
  const events = f.listener.messages.filter(message => message.event === "sfu:track_published");
  assert.deepEqual(events.map(message => message.data.kind), ["audio"]);
  assert.ok(f.host.messages.some(message => message.event === "room:error" && /audio-only/.test(message.data.error)));
  const lateMessages: Array<any> = [];
  const late: RadioSocketLike = { readyState: 1, send(raw) { lateMessages.push(JSON.parse(raw)); }, close() {} };
  const lateId = randomUUID();
  f.sqlite.prepare(`INSERT INTO users
    (id,email,username,display_name,password_salt,password_hash,created_at) VALUES (?,?,?,?,?,?,?)`)
    .run(lateId, "late@example.test", "late", "Late listener", "test", "test", Date.now());
  await f.core.attachSocket(late, { stationId: f.stationId, userId: lateId, sessionHash: "test" });
  assert.equal(lateMessages.find(message => message.event === "room:state").data.speakers[0].sfuTrackName, "microphone");
  assert.equal(lateMessages.find(message => message.event === "room:state").data.speakers[0].sfuVideoTrackName, undefined);
});

test("only active speakers publish microphones and demotion removes their advertised audio", async t => {
  const f = await fixture(t);
  await f.send(f.listener, "sfu:track_published", { sessionId: "bad_session", trackName: "camera", kind: "video" });
  await f.send(f.listener, "camera:state", { enabled: true });
  assert.equal(f.host.messages.some(message => message.event === "sfu:track_published"), false);
  await f.send(f.host, "speaker:promote", { userId: f.speakerId });
  await f.send(f.speaker, "sfu:track_published", { sessionId: "guest_session", trackName: "guest-mic", kind: "audio" });
  assert.equal(f.snapshot().speakers.find((speaker: any) => speaker.userId === f.speakerId)?.sfuTrackName, "guest-mic");
  await f.send(f.host, "speaker:demote", { userId: f.speakerId });
  assert.equal(f.snapshot().speakers.some((speaker: any) => speaker.userId === f.speakerId), false);
  await f.send(f.host, "speaker:promote", { userId: f.speakerId });
  const promoted = f.snapshot().speakers.find((speaker: any) => speaker.userId === f.speakerId);
  assert.equal(promoted.sfuTrackName, null);
  assert.equal(promoted.sfuVideoTrackName, undefined);
});

test("speaker requests can be withdrawn, declined by the host, and accepted", async t => {
  const f = await fixture(t);
  await f.send(f.listener, "hand:raise", {});
  assert.equal(f.snapshot().handRaiseQueue.some((person: any) => person.userId === f.listenerId), true);

  await f.send(f.listener, "hand:lower", {});
  assert.equal(f.snapshot().handRaiseQueue.some((person: any) => person.userId === f.listenerId), false);

  await f.send(f.listener, "hand:raise", {});
  await f.send(f.speaker, "speaker:decline_request", { userId: f.listenerId });
  assert.ok(f.speaker.messages.some(message =>
    message.event === "room:error" && /Only the host/.test(message.data.error)
  ));
  assert.equal(f.snapshot().handRaiseQueue.some((person: any) => person.userId === f.listenerId), true);

  await f.send(f.host, "speaker:decline_request", { userId: f.listenerId });
  assert.ok(f.listener.messages.some(message => message.event === "speaker:request_declined"));
  assert.equal(f.snapshot().handRaiseQueue.some((person: any) => person.userId === f.listenerId), false);
  assert.equal(f.sqlite.prepare("SELECT hand_raised FROM station_participants WHERE station_id=? AND user_id=?")
    .get(f.stationId, f.listenerId)?.hand_raised, 0);

  await f.send(f.listener, "hand:raise", {});
  await f.send(f.host, "speaker:promote", { userId: f.listenerId });
  assert.ok(f.listener.messages.some(message =>
    message.event === "role:changed" && message.data.role === "speaker"
  ));
  assert.equal(f.snapshot().handRaiseQueue.some((person: any) => person.userId === f.listenerId), false);
});

test("the host and three guests can speak; a fifth speaker is rejected", async t => {
  const f = await fixture(t);
  const addListener = async (username: string) => {
    const userId = randomUUID();
    f.sqlite.prepare(`INSERT INTO users
      (id,email,username,display_name,password_salt,password_hash,created_at) VALUES (?,?,?,?,?,?,?)`)
      .run(userId, `${username}@example.test`, username, username, "test", "test", Date.now());
    const participant = f.makeSocket();
    assert.deepEqual(
      await f.core.attachSocket(participant.ws, { stationId: f.stationId, userId, sessionHash: "test" }),
      { ok: true },
    );
    return { userId, participant };
  };

  const guestA = await addListener("guest-a");
  const guestB = await addListener("guest-b");
  await f.send(f.host, "speaker:promote", { userId: f.listenerId });
  await f.send(f.host, "speaker:promote", { userId: guestA.userId });
  await f.send(f.host, "speaker:promote", { userId: guestB.userId });
  assert.equal(f.snapshot().speakers.length, 4);

  const guestC = await addListener("guest-c");
  await f.send(f.host, "speaker:promote", { userId: guestC.userId });
  assert.ok(f.host.messages.some(message =>
    message.event === "room:error" && /4 speakers max/.test(message.data.error)
  ));
  assert.equal(f.snapshot().speakers.length, 4);
  assert.equal(f.snapshot().listenerCount, 2);
});

test("an authorized speaker retains their role across a brief network disconnect", async t => {
  const f = await fixture(t);
  await f.send(f.host, "speaker:promote", { userId: f.speakerId });
  f.speaker.ws.readyState = 3;
  await f.core.handleClose(f.speaker.ws);
  const messages: any[] = [];
  const reconnected: RadioSocketLike = {
    readyState: 1, send(raw) { messages.push(JSON.parse(raw)); },
    close() { this.readyState = 3; },
  };
  assert.equal((await f.core.attachSocket(reconnected, { stationId: f.stationId, userId: f.speakerId, sessionHash: "test" })).ok, true);
  assert.equal(messages.find(message => message.event === "room:welcome").data.self.role, "speaker");
  await f.send(f.host, "speaker:demote", { userId: f.speakerId });
  reconnected.readyState = 3;
  await f.core.handleClose(reconnected);
  const listenerMessages: any[] = [];
  const listener: RadioSocketLike = {
    readyState: 1, send(raw) { listenerMessages.push(JSON.parse(raw)); },
    close() { this.readyState = 3; },
  };
  await f.core.attachSocket(listener, { stationId: f.stationId, userId: f.speakerId, sessionHash: "test" });
  assert.equal(listenerMessages.find(message => message.event === "room:welcome").data.self.role, "listener");
});

test("SFU API rejects listener publishing and rejects video before contacting the media edge", async t => {
  const f = await fixture(t);
  const env = { DB: f.db, MEDIA: {} as any, SFU_APP_ID: "test-app", SFU_API_TOKEN: "test-token" };
  const originalFetch = globalThis.fetch;
  let edgeRequests = 0;
  globalThis.fetch = async () => {
    edgeRequests++;
    return Response.json({ tracks: [{ errorCode: "track_error", errorDescription: "Audio track could not be published." }] });
  };
  t.after(() => { globalThis.fetch = originalFetch; });
  const request = (extra = {}) => new Request("https://example.test/api/radio/stations/" + f.stationId + "/sfu-session", {
    method: "POST", body: JSON.stringify({
      action: "tracks", sessionId: "host_session",
      sessionDescription: { type: "offer", sdp: "v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=mid:1\r\n" },
      tracks: [{ location: "local", mid: "1", trackName: "microphone" }],
      ...extra,
    }),
  });
  const path = `/radio/stations/${f.stationId}/sfu-session`;
  await assert.rejects(() => radioRequest(request(), env, f.listenerId, path), /Only active stage speakers/);
  assert.equal(edgeRequests, 0);
  await assert.rejects(() => radioRequest(request({
    tracks: [{ location: "local", mid: "1", trackName: "camera", kind: "video" }],
  }), env, f.hostId, path), /audio-only/);
  await assert.rejects(() => radioRequest(request({
    sessionDescription: { type: "offer", sdp: "v=0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\n" },
  }), env, f.hostId, path), /audio-only/);
  assert.equal(edgeRequests, 0);
  await assert.rejects(() => radioRequest(request(), env, f.hostId, path), /Audio track could not be published/);
  assert.equal(edgeRequests, 1);
});

test("hosts and listeners both receive each other's comments and reaction events", async t => {
  const f = await fixture(t);
  await f.send(f.host, "chat:send", { text: "Welcome to my broadcast" });
  await f.send(f.listener, "chat:send", { text: "I can hear you" });
  for (const participant of [f.host, f.listener]) {
    assert.deepEqual(participant.messages.filter(message => message.event === "chat:message").map(message => message.data.text),
      ["Welcome to my broadcast", "I can hear you"]);
  }
  await f.send(f.listener, "reaction:send", { stickerId: "heart" });
  await f.send(f.host, "reaction:send", { stickerId: "clap" });
  for (const participant of [f.host, f.listener]) {
    assert.deepEqual(participant.messages.filter(message => message.event === "reaction:burst").map(message => message.data.stickerId),
      ["heart", "clap"]);
  }
});

test("voice policy enforces 24 kbps mono Opus and silence suppression idempotently", () => {
  const source = "v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 stereo=1;usedtx=0;maxaveragebitrate=64000\r\n";
  const constrained = constrainRadioAudioSdp(source);
  assert.equal(RADIO_AUDIO_BITRATE_BPS, 24000);
  assert.match(constrained, /maxaveragebitrate=24000/);
  assert.match(constrained, /usedtx=1/);
  assert.match(constrained, /(?: |;)stereo=0/);
  assert.equal(constrainRadioAudioSdp(constrained), constrained);
  assert.match(constrainRadioAudioSdp("a=rtpmap:109 opus/48000/2\r\n"), /a=fmtp:109 .*usedtx=1/);
  assert.equal(hasNonAudioMedia(source), false);
  assert.equal(hasNonAudioMedia(source + "m=video 9 UDP/TLS/RTP/SAVPF 96\r\n"), true);
  assert.equal(hasNonAudioMedia(source + "m=video 0 UDP/TLS/RTP/SAVPF 96\r\n"), false);
});

test("audience admission has no fixed cap and roster payloads remain bounded beyond 1,000 listeners", async t => {
  const f = await fixture(t);
  let newestSnapshot: any = null;
  try {
    for (let index = 0; index < 1001; index++) {
      const id = randomUUID();
      f.sqlite.prepare(`INSERT INTO users
        (id,email,username,display_name,password_salt,password_hash,created_at) VALUES (?,?,?,?,?,?,?)`)
        .run(id, `listener-${index}@example.test`, `listener-${index}`, "Listener", "test", "test", Date.now());
      const socket: RadioSocketLike = {
        readyState: 1,
        send(raw) { const message = JSON.parse(raw); if (message.event === "room:state") newestSnapshot = message.data; },
        close() { this.readyState = 3; },
      };
      const result = await f.core.attachSocket(socket, { stationId: f.stationId, userId: id, sessionHash: "test" });
      assert.equal(result.ok, true, `Listener ${index + 1} was admitted`);
    }
    assert.equal(newestSnapshot.maxListeners, null);
    assert.ok(newestSnapshot.listenerCount > 1000);
    assert.ok(newestSnapshot.listeners.length <= 40);
    assert.ok(JSON.stringify(newestSnapshot).length < 24_000);
  } finally {
    await f.core.closeStation("Verification finished");
  }
});

test("host replay uploads use scoped direct R2 URLs and finalize only valid private audio", async t => {
  const f = await fixture(t);
  f.sqlite.prepare("UPDATE stations SET record_enabled = 1 WHERE id = ?").run(f.stationId);
  let audio: { size: number; httpMetadata: { contentType: string } } | null = null;
  const env = {
    DB: f.db, MEDIA: { async head() { return audio; } } as any,
    RADIO_ROOM_DO: {
      idFromName: (id: string) => id,
      get: () => ({ async fetch() { return Response.json({ ok: true }); } }),
    },
    R2_ACCOUNT_ID: "test-account", R2_BUCKET_NAME: "test-audio",
    R2_ACCESS_KEY_ID: "test-access", R2_SECRET_ACCESS_KEY: "test-secret",
  };
  const uploadPath = `/radio/stations/${f.stationId}/recording-url`;
  const request = (path: string, body: object) => new Request("https://example.test/api" + path, {
    method: "POST", body: JSON.stringify(body),
  });
  await assert.rejects(() => radioRequest(request(uploadPath, { contentType: "audio/webm", size: 1000 }), env, f.listenerId, uploadPath), /Only the station host/);
  await assert.rejects(() => radioRequest(request(uploadPath, { contentType: "audio/webm", size: 40_000_000 }), env, f.hostId, uploadPath), /30 MB/);
  const ticket = await radioRequest(request(uploadPath, { contentType: "audio/webm", size: 1000 }), env, f.hostId, uploadPath);
  const result = await ticket.json() as Record<string, any>;
  assert.equal(result.strategy, "r2-s3-presigned");
  const signed = new URL(result.uploadUrl);
  assert.ok(signed.hostname.endsWith(".r2.cloudflarestorage.com"));
  assert.ok(signed.searchParams.get("X-Amz-SignedHeaders")?.includes("content-length"));
  assert.equal(signed.searchParams.has("x-amz-checksum-crc32"), false);
  assert.equal(result.expiresInSeconds, 600);
  assert.equal(result.recordingUrl, `/api/radio/recordings/${f.stationId}/audio`);
  const endPath = `/radio/stations/${f.stationId}/end`;
  await assert.rejects(() => radioRequest(request(endPath, { recordingUrl: result.recordingUrl }), env, f.hostId, endPath), /missing/);
  audio = { size: 1000, httpMetadata: { contentType: "audio/webm" } };
  const ended = await radioRequest(request(endPath, { recordingUrl: result.recordingUrl, durationSec: 10 }), env, f.hostId, endPath);
  assert.equal(ended.status, 200);
  const saved = f.sqlite.prepare("SELECT status,recording_visibility,recording_mime FROM stations WHERE id = ?").get(f.stationId);
  assert.equal(saved?.status, "ended");
  assert.equal(saved?.recording_visibility, "private");
  assert.equal(saved?.recording_mime, "audio/webm");
  await assert.rejects(() => radioRequest(request(uploadPath, { contentType: "audio/webm", size: 1000 }), env, f.hostId, uploadPath), /only for live broadcasts/);
});
