---
name: App cost expectations
description: The user's app budget and live-media cost expectations.
---

The user wants the app built around "the cheapest option with 100k users under $100." They clarified that this means 100,000 daily active users. They subsequently requested: "keep the room audio only keep it under $40 or free."

**Why:** The user asked to build around this budget. It supersedes treating the earlier approval of live-media overages as an open-ended spending allowance.

**How to apply:** Estimate costs from active usage, traffic, storage, and live-media consumption rather than account count alone. Do not promise this budget at arbitrary usage or remove working features without explaining the consequence.

Live broadcasts should be audio-only, like TikTok Live without video, with comments and reactions visible to both hosts and listeners. The user specified Cloudflare Workers + Realtime SFU, 32–48 kbps mono Opus with DTX, receive-only listeners, and host-device recording uploaded directly to R2.

**Why:** The user chose this experience and these optimizations to reduce costs instead of keeping live-room cameras.

**How to apply:** Keep live broadcasting separate from direct video calls. Do not reintroduce broadcast cameras or server-side recording/transcoding. Listener microphone capture is reserved for promotion to active speaker.

The user previously approved activating Cloudflare live audio/video with usage-based overages after being told about its monthly free allowance and egress charges.

**Why:** The user had previously asked to keep calling free and was concerned about storage. Do not describe the service as unlimited or unconditionally free.

**How to apply:** When discussing live media costs, check the provider's current pricing and distinguish streamed traffic from saved recordings. This approval concerns the requested live-media activation, not unrelated paid services.
