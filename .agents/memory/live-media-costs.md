---
name: App cost expectations
description: The user's app budget and live-media cost expectations.
---

The user wants the app built around "the cheapest option with 100k users under $100." They clarified that this means 100,000 daily active users. They subsequently requested: "keep the room audio only keep it under $40 or free."

**Why:** The user asked to build around this budget. It supersedes treating the earlier approval of live-media overages as an open-ended spending allowance.

**How to apply:** Estimate costs from active usage, traffic, storage, and live-media consumption rather than account count alone. Do not promise this budget at arbitrary usage or remove working features without explaining the consequence.

Live broadcasts should be audio-only, like TikTok Live without video, with comments and reactions visible to both hosts and listeners. Use Cloudflare Workers + Realtime SFU, mono Opus with DTX, receive-only listeners, and host-device recording uploaded directly to R2.

**Why:** The user chose this experience and these optimizations to reduce costs instead of keeping live-room cameras.

**How to apply:** Keep live broadcasting separate from direct video calls. Do not reintroduce broadcast cameras or server-side recording/transcoding. Listener microphone capture is reserved for promotion to active speaker.

Live broadcast listings and recorded episodes must appear only inside the Stories page, never in Following, Interests, or other feeds. Avatars may show a live indicator anywhere, and tapping it should open that person's live broadcast; do not render broadcast cards outside Stories.

**Why:** The user explicitly set this as a strict product rule and wants live discovery through the Stories page or a live avatar.

**How to apply:** Keep the On Air and Recorded Episodes sections inside Stories. Outside Stories, only show a compact live state on a person's avatar with a direct join action.

The user corrected the audience requirement: "it can be as many people just like a tiktok live." Do not replace the old audience limit with another fixed listener limit.

**Why:** They explicitly rejected a proposed 1,000-person cap. This is an app admission rule, not a promise of infinite provider capacity or a capped bill.

**How to apply:** Keep roster previews and room-state updates bounded independently of total admission. Preserve accurate total listener counts even when only part of the roster is transmitted.

The user said "dont redesign it just use the stack to keep bills low." Their attached reference is cost/technical guidance, not permission to replace Oldtime with EchoScroll, migrate its database, add seed content, or adopt the reference's visual design.

**Why:** They explicitly limited the requested change to infrastructure and cost optimization.

**How to apply:** Preserve Oldtime's interface and existing Cloudflare database/storage. Prefer 24 kbps mono voice and locally compressed replays based on their newer 16–24 kbps cost guidance; the earlier 32–48 kbps preference was superseded by that guidance.

The user previously approved activating Cloudflare live audio/video with usage-based overages after being told about its monthly free allowance and egress charges.

**Why:** The user had previously asked to keep calling free and was concerned about storage. Do not describe the service as unlimited or unconditionally free.

**How to apply:** When discussing live media costs, check the provider's current pricing and distinguish streamed traffic from saved recordings. This approval concerns the requested live-media activation, not unrelated paid services.
