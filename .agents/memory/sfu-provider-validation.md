---
name: Cloudflare SFU provider validation
description: Why live-audio checks must use the real SFU rather than successful mock session responses.
---
Do not assume that an empty `sessions/new` request is accepted just because general documentation describes initial SDP as optional. The configured SFU endpoint rejected it with `decoding_error` and `Body JSON validation error: sessionDescription`.

**Why:** Mock session creation succeeded while real hosts, guests, and listeners could not establish media. The room WebSocket still connected, masking the failure as a silent live room.

**How to apply:** Validate session bootstrap against the actual SFU API and check received RTP audio energy between separate peers, including after reconnect. A connected WebSocket, a session identifier, or an HTTP 200 is not evidence that audio is flowing.

Packet reception is also insufficient evidence of audible playback. Test an unmuted, playing native media element with ordinary browser autoplay policy, recovery from rejected `play()`, and behavior when the visualization/recording AudioContext is suspended.

**Why:** A transport-only test disabled autoplay restrictions and reported success while listener audio still depended on a separate Web Audio output path. That missed muted native elements, suspended contexts, and swallowed playback failures.

**How to apply:** Do not disable autoplay restrictions in acceptance tests. Keep native remote playback independent from optional visualization/recording, and prevent double playback when connecting the recording graph.

Cloudflare Realtime may briefly return a track-not-found or disconnected-session error after a track announcement, especially while a publisher reconnects.

**Why:** A real-SFU reconnect check surfaced early subscription attempts before the remote audio track was ready; bounded retries restored playback without changing the audio-only transport.

**How to apply:** Retry only these transient subscription errors with a short bounded backoff, then verify inbound audio energy from the expected peers. Do not treat the transient HTTP error itself as proof of permanent media failure.
