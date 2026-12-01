---
name: Cloudflare SFU provider validation
description: Why live-audio checks must use the real SFU rather than successful mock session responses.
---
Do not assume that an empty `sessions/new` request is accepted just because general documentation describes initial SDP as optional. The configured SFU endpoint rejected it with `decoding_error` and `Body JSON validation error: sessionDescription`.

**Why:** Mock session creation succeeded while real hosts, guests, and listeners could not establish media. The room WebSocket still connected, masking the failure as a silent live room.

**How to apply:** Validate session bootstrap against the actual SFU API and check received RTP audio energy between separate peers, including after reconnect. A connected WebSocket, a session identifier, or an HTTP 200 is not evidence that audio is flowing.
