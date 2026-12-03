import {
  LIVE_REACTIONS,
  VIDEO_QUALITY_PRESETS,
  type LiveChatMessage,
  type LiveListener,
  type LivePinnedTopic,
  type LivePoll,
  type LiveQuestion,
  type LiveRadioCallbacks,
  type LiveReactionParticle,
  type LiveRole,
  type LiveRoomState,
  type LiveSpeaker,
  type LiveStageMode,
  type LiveStation,
  type LiveUsage,
  type PeerMediaMeta,
  type StartLivePayload,
  type VideoFilterId,
  type VideoQualityPresetId,
} from "./types";

const CLOUDFLARE_STUN_SERVERS: RTCIceServer[] = [
  {
    urls: [
      "stun:stun.cloudflare.com:3478",
      "stun:stun.l.google.com:19302",
      "stun:stun1.l.google.com:19302",
    ],
  },
];

const REACTION_EMOJI_MAP = new Map<string, string>(
  LIVE_REACTIONS.map((item) => [item.id, item.emoji]),
);

const SFU_OPUS_MAX_BITRATE = 24_000;

interface TurnWindowConfig {
  allowAutomaticRelay?: boolean;
  urls?: string | string[];
  username?: string;
  credential?: string;
  expiresAt?: number;
}

function buildCloudflareIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [...CLOUDFLARE_STUN_SERVERS];
  try {
    const turn = (window as unknown as { OLD_TIME_TURN?: TurnWindowConfig }).OLD_TIME_TURN;
    if (turn && turn.allowAutomaticRelay === true) {
      const urls = Array.isArray(turn.urls) ? turn.urls : turn.urls ? [turn.urls] : [];
      const validUrls = urls.length > 0 && urls.every((u) => typeof u === "string" && (u.startsWith("turn:") || u.startsWith("turns:")));
      if (
        validUrls &&
        typeof turn.username === "string" &&
        turn.username &&
        typeof turn.credential === "string" &&
        turn.credential &&
        typeof turn.expiresAt === "number" &&
        Number.isFinite(turn.expiresAt) &&
        turn.expiresAt > Date.now()
      ) {
        servers.push({
          urls,
          username: turn.username,
          credential: turn.credential,
        });
      }
    }
  } catch {
    // Ignore optional TURN config parse issues
  }
  return servers;
}

function createInitialRoomState(): LiveRoomState {
  return {
    connectionState: "idle",
    connectionError: null,
    station: null,
    stageMode: "space",
    minimized: false,
    selfUserId: null,
    selfRole: "listener",
    selfMuted: true,
    selfHandRaised: false,
    selfCameraOn: false,
    selfCameraBusy: false,
    selfFacingMode: "user",
    selfFilter: "natural",
    selfQuality: "eco",
    selfMirrored: true,
    localStream: null,
    localAudioLevel: 0,
    playbackBlocked: false,
    speakers: [],
    listeners: [],
    handRaiseQueue: [],
    speakerCount: 0,
    listenerCount: 0,
    totalCount: 0,
    maxSpeakers: 4,
    messages: [],
    pinnedTopic: null,
    reactions: [],
    speakingLevels: {},
    peerMedia: {},
    remoteStreams: {},
    activePoll: null,
    questions: [],
    spotlightQuestionId: null,
    usage: null,
    airtimeWarningSeconds: null,
    transportMode: "p2p-mesh",
    estimatedKbps: 24,
  };
}

function toWebSocketUrl(wsPath: string): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  if (wsPath.startsWith("ws://") || wsPath.startsWith("wss://")) return wsPath;
  const normalized = wsPath.startsWith("/") ? wsPath : `/${wsPath}`;
  return `${proto}//${window.location.host}${normalized}`;
}

function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorName(err: unknown): string {
  if (err && typeof err === "object" && "name" in err) {
    return String((err as { name?: unknown }).name || "");
  }
  return "";
}

export function formatCameraError(err: unknown): string {
  const name = getErrorName(err);
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
    return "Camera permission blocked — allow camera access in browser settings and tap Retry.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera detected on this device.";
  }
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") {
    return "Camera is busy in another app or tab. Close it and tap Retry.";
  }
  if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") {
    return "Camera settings were not supported on this device. Tap Retry.";
  }
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return "Live camera requires HTTPS.";
  }
  return "Could not access camera. Check permissions or switch to Audio Space.";
}

/**
 * Resilient cross-browser camera capture with cascading constraint fallbacks.
 * Never uses hard `max` width/height/fps limits that trigger OverconstrainedError
 * on 720p/1080p desktop webcams or 60fps mobile sensors — outgoing bandwidth is
 * capped cleanly at the RTCRtpSender level instead.
 */
export async function acquireCameraStream(
  facingMode: "user" | "environment" = "user",
  quality: VideoQualityPresetId = "eco",
): Promise<MediaStream> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new Error("Camera is not supported in this browser.");
  }

  const preset = VIDEO_QUALITY_PRESETS[quality === "audio" ? "eco" : quality] || VIDEO_QUALITY_PRESETS.eco;
  const attempts: MediaTrackConstraints[] | Array<MediaTrackConstraints | boolean> = [
    {
      facingMode: { ideal: facingMode },
      width: { ideal: preset.width || 360 },
      height: { ideal: preset.height || 640 },
      frameRate: { ideal: preset.frameRate || 24 },
    },
    {
      facingMode: { ideal: facingMode },
    },
    true,
  ];

  let lastError: unknown = null;

  for (let i = 0; i < attempts.length; i += 1) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: attempts[i],
        audio: false,
      });
      const track = stream.getVideoTracks()[0];
      if (track && track.readyState === "live") {
        track.enabled = true;
        return stream;
      }
      stream.getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
      lastError = new Error("Camera opened without an active video track.");
    } catch (err) {
      lastError = err;
      const name = getErrorName(err);
      // Permission denial or missing hardware won't succeed on simpler constraints
      if (
        name === "NotAllowedError" ||
        name === "PermissionDeniedError" ||
        name === "SecurityError" ||
        name === "NotFoundError" ||
        name === "DevicesNotFoundError"
      ) {
        throw err;
      }
      // Hardware-still-releasing race (common on iOS/Android camera flip or preview handoff)
      if (name === "NotReadableError" || name === "TrackStartError") {
        await delayMs(260);
      }
    }
  }

  // Final one-shot retry after brief settle if camera hardware was briefly busy
  if (getErrorName(lastError) === "NotReadableError" || getErrorName(lastError) === "TrackStartError") {
    await delayMs(350);
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    const track = stream.getVideoTracks()[0];
    if (track && track.readyState === "live") {
      track.enabled = true;
      return stream;
    }
    stream.getTracks().forEach((t) => {
      try { t.stop(); } catch {}
    });
  }

  throw lastError || new Error("Unable to start camera.");
}

/**
 * Resilient microphone capture with clean fallback to bare `{ audio: true }`.
 */
export async function acquireAudioStream(): Promise<MediaStream> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new Error("Microphone is not supported in this browser.");
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
  } catch (err) {
    const name = getErrorName(err);
    if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
      throw err;
    }
    return navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  }
}

/** Optimize Opus SDP parameters for Cloudflare Calls 24 kbps DTX low-budget voice. */
function optimizeOpusAudioSdp(sdp: string): string {
  const lines = sdp.split(/\r?\n/);
  let opusPayload: string | null = null;
  for (const line of lines) {
    const m = /^a=rtpmap:(\d+)\s+opus\/48000/i.exec(line);
    if (m) {
      opusPayload = m[1];
      break;
    }
  }
  if (!opusPayload) return sdp;

  const fmtpPrefix = `a=fmtp:${opusPayload} `;
  let updated = false;
  const out = lines.map((line) => {
    if (!line.startsWith(fmtpPrefix)) return line;
    updated = true;
    const params = line.slice(fmtpPrefix.length);
    const parts = params.split(";").map((p) => p.trim()).filter(Boolean);
    const map = new Map<string, string>();
    for (const part of parts) {
      const eq = part.indexOf("=");
      if (eq > 0) map.set(part.slice(0, eq).toLowerCase(), part.slice(eq + 1));
    }
    map.set("useinbandfec", "1");
    map.set("usedtx", "1");
    map.set("stereo", "0");
    map.set("maxaveragebitrate", String(SFU_OPUS_MAX_BITRATE));
    return `${fmtpPrefix}${[...map.entries()].map(([k, v]) => `${k}=${v}`).join(";")}`;
  });

  if (!updated) {
    const rtpIdx = out.findIndex((l) => l.startsWith(`a=rtpmap:${opusPayload} `));
    if (rtpIdx >= 0) {
      out.splice(
        rtpIdx + 1,
        0,
        `${fmtpPrefix}minptime=10;useinbandfec=1;usedtx=1;stereo=0;maxaveragebitrate=${SFU_OPUS_MAX_BITRATE}`,
      );
    }
  }
  return out.join("\r\n");
}

interface SfuApiResponse {
  mode?: string;
  sessionId?: string;
  sessionDescription?: RTCSessionDescriptionInit;
  requiresImmediateRenegotiation?: boolean;
  tracks?: Array<{
    mid?: string;
    trackName?: string;
    sessionId?: string;
    errorCode?: string;
    errorDescription?: string;
  }>;
  errorCode?: string;
  errorDescription?: string;
}

export class OldtimeLiveEngine {
  private callbacks: LiveRadioCallbacks = {};
  private listeners = new Set<() => void>();
  private stationsListeners = new Set<() => void>();

  private state: LiveRoomState = createInitialRoomState();
  private stations: LiveStation[] = [];
  private stationsLoading = false;
  private usageSnapshot: LiveUsage | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  // Cloudflare Durable Object WebSocket
  private ws: WebSocket | null = null;
  private wsPingTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private intentionalLeave = false;
  private onlineHandlerBound = false;

  // Cloudflare Calls Realtime SFU (Audio-Only, 1TB/mo Free Tier)
  private sfuPc: RTCPeerConnection | null = null;
  private sfuSessionId: string | null = null;
  private sfuAvailable = true;
  private sfuLocalTransceiver: RTCRtpTransceiver | null = null;
  private sfuPublishedTrackName: string | null = null;
  private sfuPulledTracks = new Set<string>();
  private sfuOpQueue: Promise<void> = Promise.resolve();
  private sfuAudioEls = new Map<string, HTMLAudioElement>();

  // Web Audio API voice activity meter
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private meterRaf: number | null = null;
  private lastLevelSentAt = 0;
  private lastLevelSentSpeaking = false;

  // P2P WebRTC connections (Zero-SFU-cost live camera video + fallback audio mesh)
  private peers = new Map<string, RTCPeerConnection>();
  private makingOffer = new Set<string>();
  private pendingIce = new Map<string, RTCIceCandidateInit[]>();
  private peerIceRestarted = new Set<string>();

  // Remote audio playback elements (for P2P fallback mode)
  private hiddenAudioEls = new Map<string, HTMLAudioElement>();

  // Reaction particle cleanup timers
  private reactionTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor() {
    if (typeof window !== "undefined" && !this.onlineHandlerBound) {
      this.onlineHandlerBound = true;
      window.addEventListener("online", () => {
        if (this.intentionalLeave || !this.state.station) return;
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
          void this.reconnectLiveRoom();
        } else {
          for (const [peerId, pc] of this.peers.entries()) {
            if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
              void this.initiatePeerConnection(peerId, true);
            }
          }
        }
      });
    }
  }

  setCallbacks(callbacks?: LiveRadioCallbacks) {
    if (callbacks) {
      this.callbacks = { ...this.callbacks, ...callbacks };
    }
  }

  getCallbacks(): LiveRadioCallbacks {
    return this.callbacks;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  subscribeStations(listener: () => void): () => void {
    this.stationsListeners.add(listener);
    return () => this.stationsListeners.delete(listener);
  }

  getState(): LiveRoomState {
    return this.state;
  }

  getStations(): { stations: LiveStation[]; loading: boolean; usage: LiveUsage | null } {
    return {
      stations: this.stations,
      loading: this.stationsLoading,
      usage: this.usageSnapshot ?? this.state.usage,
    };
  }

  /** Authoritative Cloudflare account UUID (falls back to currentUser.id). */
  getEffectiveUserId(): string {
    return this.state.selfUserId || this.callbacks.getCurrentUser?.()?.id || "";
  }

  private isSelfSpeaker(sp: { userId: string; username?: string }): boolean {
    const myId = this.getEffectiveUserId();
    if (myId && sp.userId === myId) return true;
    const me = this.callbacks.getCurrentUser?.();
    if (me?.id && sp.userId === me.id) return true;
    if (me?.username && sp.username && sp.username.toLowerCase() === me.username.toLowerCase()) {
      return true;
    }
    return false;
  }

  private emit() {
    this.listeners.forEach((fn) => {
      try { fn(); } catch {}
    });
  }

  private emitStations() {
    this.stationsListeners.forEach((fn) => {
      try { fn(); } catch {}
    });
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("oldtime-radio-live-stations", { detail: this.stations }),
      );
    }
  }

  private patch(partial: Partial<LiveRoomState>) {
    this.state = { ...this.state, ...partial };
    this.emit();
  }

  private authHeaders(): HeadersInit {
    const token = this.callbacks.getAuthToken?.();
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    return headers;
  }

  private async apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(path, {
      credentials: "same-origin",
      ...init,
      headers: {
        ...this.authHeaders(),
        ...(init?.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({})) as Record<string, unknown>;
    if (!res.ok) {
      const err = new Error(
        typeof data.error === "string" && data.error
          ? data.error
          : `Request failed (${res.status})`,
      ) as Error & { status?: number; code?: string; usage?: LiveUsage };
      err.status = res.status;
      if (typeof data.code === "string") err.code = data.code;
      if (data.usage && typeof data.usage === "object") err.usage = data.usage as LiveUsage;
      throw err;
    }
    return data as T;
  }

  startStationPolling() {
    if (this.pollTimer) return;
    void this.refreshStations();
    this.pollTimer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void this.refreshStations();
    }, 30_000);
  }

  stopStationPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  async refreshStations(visibility: "all" | "friends" | "close-friends" | "public" = "all") {
    const token = this.callbacks.getAuthToken?.();
    if (!token) {
      this.stations = [];
      this.emitStations();
      return;
    }
    this.stationsLoading = true;
    this.emitStations();
    try {
      const data = await this.apiRequest<{ liveStations?: LiveStation[]; usage?: LiveUsage }>(
        `/api/radio/stations?visibility=${encodeURIComponent(visibility)}`,
        { method: "GET" },
      );
      this.stations = Array.isArray(data.liveStations) ? data.liveStations : [];
      if (data.usage) {
        this.usageSnapshot = data.usage;
        if (this.state.station) {
          this.patch({ usage: data.usage });
        }
      }
    } catch {
      // Keep previous list on transient network blips
    } finally {
      this.stationsLoading = false;
      this.emitStations();
    }
  }

  async uploadCoverImage(imageDataUrl: string): Promise<string> {
    const res = await this.apiRequest<{ coverUrl: string }>("/api/radio/covers", {
      method: "POST",
      body: JSON.stringify({ imageDataUrl }),
    });
    return res.coverUrl;
  }

  async updateLiveCover(coverUrl: string) {
    const station = this.state.station;
    if (!station || this.state.selfRole !== "host") return;
    const res = await this.apiRequest<{ coverUrl: string }>(
      `/api/radio/stations/${encodeURIComponent(station.id)}/cover`,
      {
        method: "PATCH",
        body: JSON.stringify({ coverUrl }),
      },
    );
    this.patch({
      station: { ...station, coverUrl: res.coverUrl },
    });
    this.callbacks.onToast?.("Room backdrop updated.");
  }

  async startLive(payload: StartLivePayload): Promise<void> {
    const me = this.callbacks.getCurrentUser?.();
    if (!me) {
      this.callbacks.onToast?.("Sign in to start a Live Space or Video.");
      if (payload.existingVideoStream) {
        payload.existingVideoStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      }
      if (payload.existingAudioStream) {
        payload.existingAudioStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      }
      return;
    }

    await this.leaveRoom({ silent: true });
    this.intentionalLeave = false;
    this.sfuAvailable = true;

    const quality = payload.mode === "video"
      ? (payload.quality === "audio" ? "eco" : payload.quality)
      : "audio";

    this.patch({
      connectionState: "connecting",
      connectionError: null,
      stageMode: payload.mode,
      minimized: false,
      selfUserId: me.id,
      selfRole: "host",
      selfMuted: Boolean(payload.startMuted),
      selfCameraOn: payload.mode === "video",
      selfCameraBusy: false,
      selfFacingMode: payload.facingMode,
      selfFilter: payload.filter,
      selfQuality: quality,
      selfMirrored: payload.facingMode === "user",
      estimatedKbps: this.computeEstimatedKbps(payload.mode === "video", quality),
    });

    try {
      // Acquire local camera & mic BEFORE network setup (preserves iOS/Safari user gesture
      // and reuses any live preview stream handed off from Go Live composer!)
      await this.acquireLocalMedia({
        video: payload.mode === "video",
        facingMode: payload.facingMode,
        quality,
        muted: Boolean(payload.startMuted),
        existingVideoStream: payload.existingVideoStream,
        existingAudioStream: payload.existingAudioStream,
      });

      const fullTitle = payload.topic && payload.topic !== "Hangout" && !payload.title.includes(payload.topic)
        ? payload.title.trim() || `${payload.topic} Live`
        : payload.title.trim() || "Live now";

      const created = await this.apiRequest<{ station: LiveStation; usage?: LiveUsage }>(
        "/api/radio/stations",
        {
          method: "POST",
          body: JSON.stringify({
            title: fullTitle.slice(0, 80),
            visibility: payload.visibility,
            coverUrl: payload.coverUrl,
          }),
        },
      );

      const station: LiveStation = {
        ...created.station,
        host: created.station.host || me,
        speakerCount: 1,
        listenerCount: 0,
        tunedInCount: 1,
      };
      if (created.usage) this.usageSnapshot = created.usage;

      this.patch({
        station,
        selfUserId: station.hostId || me.id,
        usage: created.usage || this.usageSnapshot,
      });

      await this.connectWebSocket(station);
      if (payload.topic) {
        this.sendWs("topic:pin", {
          text: `${this.state.selfCameraOn ? "Live Video" : "Live Space"} · ${payload.topic}`,
        });
      }
      // Establish Cloudflare Calls Realtime SFU audio session (non-blocking fallback to P2P if 503)
      void this.ensureCloudflareSfuConnected(station);
      void this.refreshStations();
    } catch (error) {
      const err = error as Error & { code?: string; usage?: LiveUsage };
      if (err.usage) this.usageSnapshot = err.usage;
      this.cleanupMediaAndPeers();
      this.patch({
        connectionState: "error",
        connectionError: err.message || "Could not start your live room.",
        usage: err.usage || this.state.usage,
      });
      this.callbacks.onToast?.(err.message || "Could not start your live room.");
      throw err;
    }
  }

  async joinStation(stationOrId: LiveStation | string): Promise<void> {
    const me = this.callbacks.getCurrentUser?.();
    if (!me) {
      this.callbacks.onToast?.("Sign in to tune into a live room.");
      return;
    }

    const stationId = typeof stationOrId === "string" ? stationOrId : stationOrId.id;
    if (this.state.station?.id === stationId && this.state.connectionState === "live") {
      this.patch({ minimized: false });
      return;
    }

    let stationObj: LiveStation | null = typeof stationOrId === "string"
      ? this.stations.find((s) => s.id === stationId) || null
      : stationOrId;

    if (!stationObj) {
      await this.refreshStations();
      stationObj = this.stations.find((s) => s.id === stationId) || null;
    }

    if (!stationObj) {
      this.callbacks.onToast?.("This live room has already ended.");
      return;
    }

    await this.leaveRoom({ silent: true });
    this.intentionalLeave = false;
    this.sfuAvailable = true;
    const isHost =
      stationObj.hostId === me.id ||
      (Boolean(me.username) && stationObj.host?.username?.toLowerCase() === me.username.toLowerCase());

    this.patch({
      connectionState: "connecting",
      connectionError: null,
      station: stationObj,
      stageMode: "space",
      minimized: false,
      selfUserId: isHost ? stationObj.hostId : me.id,
      selfRole: isHost ? "host" : "listener",
      selfMuted: !isHost,
      selfHandRaised: false,
      selfCameraOn: false,
      selfCameraBusy: false,
      estimatedKbps: 24,
    });

    try {
      if (isHost) {
        await this.acquireLocalMedia({
          video: false,
          facingMode: this.state.selfFacingMode,
          quality: "audio",
          muted: false,
        });
      }
      await this.connectWebSocket(stationObj);
      void this.ensureCloudflareSfuConnected(stationObj);
    } catch (error) {
      const err = error as Error & { usage?: LiveUsage };
      if (err.usage) this.usageSnapshot = err.usage;
      this.cleanupMediaAndPeers();
      this.patch({
        connectionState: "error",
        connectionError: err.message || "Could not connect to live room.",
        usage: err.usage || this.state.usage,
      });
      this.callbacks.onToast?.(err.message || "Could not connect to live room.");
    }
  }

  private async reconnectLiveRoom() {
    const station = this.state.station;
    if (!station || this.intentionalLeave) return;
    this.patch({ connectionState: "reconnecting" });
    try {
      await this.connectWebSocket(station);
      // Fresh Cloudflare Calls SFU session on reconnect so edge tracks stay clean
      this.closeSfuSession();
      this.sfuAvailable = true;
      void this.ensureCloudflareSfuConnected(station);
    } catch {
      this.patch({
        connectionState: "error",
        connectionError: "Connection lost. Tap retry to rejoin.",
      });
    }
  }

  private async connectWebSocket(station: LiveStation) {
    const ticketRes = await this.apiRequest<{
      ticket: string;
      wsPath: string;
      usage?: LiveUsage;
    }>(`/api/radio/stations/${encodeURIComponent(station.id)}/ticket`, {
      method: "POST",
      body: JSON.stringify({}),
    });

    if (ticketRes.usage) {
      this.usageSnapshot = ticketRes.usage;
      this.patch({ usage: ticketRes.usage });
    }

    const wsUrl = toWebSocketUrl(ticketRes.wsPath);
    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;
      let opened = false;

      const openTimeout = setTimeout(() => {
        if (!opened) {
          try { ws.close(); } catch {}
          reject(new Error("Live connection timed out. Check your connection and try again."));
        }
      }, 15_000);

      ws.onopen = () => {
        opened = true;
        clearTimeout(openTimeout);
        this.reconnectAttempt = 0;
        this.patch({ connectionState: "live", connectionError: null });
        this.startWsHeartbeat();
        resolve();
      };

      ws.onmessage = (event) => {
        if (event.data === "pong") return;
        let parsed: { event?: string; data?: Record<string, unknown> } | null = null;
        try {
          parsed = JSON.parse(String(event.data));
        } catch {
          return;
        }
        if (!parsed?.event || parsed.event === "pong") return;
        void this.handleServerEvent(parsed.event, parsed.data || {});
      };

      ws.onerror = () => {
        if (!opened) {
          clearTimeout(openTimeout);
          reject(new Error("Could not connect to the live room server."));
        }
      };

      ws.onclose = (ev) => {
        clearTimeout(openTimeout);
        this.stopWsHeartbeat();
        if (this.ws === ws) this.ws = null;
        if (this.intentionalLeave) return;

        if (ev.code === 4029) {
          this.cleanupMediaAndPeers();
          this.patch({
            connectionState: "ended",
            connectionError: "You reached your 18-minute daily live air-time limit.",
          });
          return;
        }

        if (ev.code === 1000 || this.state.connectionState === "ended") {
          return;
        }

        // Auto-reconnect with exponential backoff (fetches fresh single-use ticket + fresh SFU session)
        if (this.state.station && this.reconnectAttempt < 4) {
          this.reconnectAttempt += 1;
          this.patch({ connectionState: "reconnecting" });
          const delay = Math.min(8000, 1200 * this.reconnectAttempt);
          this.reconnectTimer = setTimeout(() => {
            if (!this.intentionalLeave && this.state.station) {
              void this.reconnectLiveRoom();
            }
          }, delay);
        } else {
          this.patch({
            connectionState: "error",
            connectionError: ev.reason || "Disconnected from live room.",
          });
        }
      };
    });
  }

  /**
   * Sends raw "ping" frames matching RadioRoomDO's hibernatable
   * setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"))
   * which costs ZERO Durable Object CPU time.
   */
  private startWsHeartbeat() {
    this.stopWsHeartbeat();
    this.wsPingTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        try { this.ws.send("ping"); } catch {}
      }
    }, 20_000);
  }

  private stopWsHeartbeat() {
    if (this.wsPingTimer) {
      clearInterval(this.wsPingTimer);
      this.wsPingTimer = null;
    }
  }

  private sendWs(event: string, data: Record<string, unknown> = {}) {
    if (this.ws?.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify({ event, data }));
      return true;
    } catch {
      return false;
    }
  }

  private computeEstimatedKbps(cameraOn: boolean, quality: VideoQualityPresetId): number {
    const preset = VIDEO_QUALITY_PRESETS[quality] || VIDEO_QUALITY_PRESETS.eco;
    const audioKbps = this.state.transportMode === "sfu-audio"
      ? 24
      : Math.round(preset.maxAudioBitrate / 1000);
    if (!cameraOn || quality === "audio") return audioKbps;
    return audioKbps + Math.round(preset.maxVideoBitrate / 1000);
  }

  // -------------------- CLOUDFLARE CALLS REALTIME SFU (AUDIO-ONLY) --------------------

  private enqueueSfu<T>(task: () => Promise<T>): Promise<T> {
    const run = this.sfuOpQueue.then(task, task);
    this.sfuOpQueue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async postSfu(
    stationId: string,
    payload: Record<string, unknown>,
  ): Promise<SfuApiResponse> {
    return this.apiRequest<SfuApiResponse>(
      `/api/radio/stations/${encodeURIComponent(stationId)}/sfu-session`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  }

  private ensureCloudflareSfuConnected(station: LiveStation): Promise<void> {
    if (!this.sfuAvailable) return Promise.resolve();
    return this.enqueueSfu(async () => {
      if (this.intentionalLeave || this.state.station?.id !== station.id) return;
      if (this.sfuSessionId && this.sfuPc && this.sfuPc.connectionState !== "closed") {
        // Session already exists — ensure speaker audio is published if promoted
        if (this.state.selfRole !== "listener" && !this.sfuPublishedTrackName) {
          await this.publishLocalAudioToSfuUnlocked(station);
        }
        return;
      }

      const pc = new RTCPeerConnection({
        iceServers: buildCloudflareIceServers(),
        bundlePolicy: "max-bundle",
        rtcpMuxPolicy: "require",
      });

      pc.ontrack = (ev) => {
        if (ev.track.kind !== "audio") return;
        const stream = ev.streams[0] || new MediaStream([ev.track]);
        const key = ev.transceiver?.mid || ev.track.id || `sfu-${Date.now()}`;
        this.attachSfuAudio(key, stream);
      };

      pc.onconnectionstatechange = () => {
        if (this.sfuPc !== pc || this.intentionalLeave) return;
        if (pc.connectionState === "failed") {
          const activeStation = this.state.station;
          this.closeSfuSession();
          if (activeStation) {
            setTimeout(() => {
              if (!this.intentionalLeave && this.state.station?.id === activeStation.id) {
                void this.ensureCloudflareSfuConnected(activeStation);
              }
            }, 1500);
          }
        }
      };

      try {
        // Initial audio-only recvonly transceiver establishes the Cloudflare Calls DTLS/ICE session
        pc.addTransceiver("audio", { direction: "recvonly" });
        const offer = await pc.createOffer();
        const constrainedSdp = optimizeOpusAudioSdp(offer.sdp || "");
        await pc.setLocalDescription({ type: "offer", sdp: constrainedSdp });

        const created = await this.postSfu(station.id, {
          action: "create",
          sessionDescription: { type: "offer", sdp: constrainedSdp },
        });

        if (this.intentionalLeave || this.state.station?.id !== station.id) {
          try { pc.close(); } catch {}
          return;
        }

        if (!created.sessionId || !created.sessionDescription) {
          throw new Error("Invalid SFU session response.");
        }

        await pc.setRemoteDescription(new RTCSessionDescription(created.sessionDescription));
        this.sfuPc = pc;
        this.sfuSessionId = created.sessionId;
        this.sfuPulledTracks.clear();
        this.patch({
          transportMode: "sfu-audio",
          estimatedKbps: this.computeEstimatedKbps(this.state.selfCameraOn, this.state.selfQuality),
        });

        // If we're a host/speaker with a mic track, publish our 24kbps Opus audio to Cloudflare Calls
        if (this.state.selfRole !== "listener") {
          await this.publishLocalAudioToSfuUnlocked(station);
        }

        // Pull any speakers already published in room:state
        for (const sp of this.state.speakers) {
          if (!this.isSelfSpeaker(sp) && sp.sfuSessionId && sp.sfuTrackName) {
            void this.pullRemoteSfuTrack(station.id, sp.sfuSessionId, sp.sfuTrackName);
          }
        }
      } catch (err) {
        try { pc.close(); } catch {}
        const status = (err as { status?: number })?.status;
        if (status === 503) {
          // Cloudflare Calls credentials not configured in this environment — clean P2P fallback
          this.sfuAvailable = false;
        }
        this.patch({ transportMode: "p2p-mesh" });
        // Ensure P2P audio fallback runs cleanly
        this.syncP2PMesh(this.state.speakers, this.state.listeners);
      }
    });
  }

  private async publishLocalAudioToSfuUnlocked(station: LiveStation): Promise<void> {
    if (!this.sfuPc || !this.sfuSessionId) return;
    const audioTrack = this.state.localStream?.getAudioTracks().find((t) => t.readyState === "live");
    if (!audioTrack) return;

    // If we already published a local audio transceiver, hot-swap the track cleanly
    if (this.sfuLocalTransceiver?.sender && this.sfuPublishedTrackName) {
      try {
        await this.sfuLocalTransceiver.sender.replaceTrack(audioTrack);
        this.sendWs("sfu:track_published", {
          sessionId: this.sfuSessionId,
          trackName: this.sfuPublishedTrackName,
          kind: "audio",
        });
        return;
      } catch {
        // Fall through to fresh track publication
      }
    }

    const transceiver = this.sfuPc.addTransceiver(audioTrack, { direction: "sendonly" });
    this.sfuLocalTransceiver = transceiver;

    // Cap Opus sender bitrate at 24 kbps (budget-friendly Cloudflare Calls usage)
    try {
      const params = transceiver.sender.getParameters();
      if (!params.encodings || !params.encodings.length) params.encodings = [{}];
      params.encodings[0].maxBitrate = SFU_OPUS_MAX_BITRATE;
      await transceiver.sender.setParameters(params);
    } catch {}

    const offer = await this.sfuPc.createOffer();
    const constrainedSdp = optimizeOpusAudioSdp(offer.sdp || "");
    await this.sfuPc.setLocalDescription({ type: "offer", sdp: constrainedSdp });

    const mid = transceiver.mid;
    if (!mid) return;
    const myId = this.getEffectiveUserId() || "speaker";
    const trackName = `ot-audio-${myId.slice(0, 8)}-${Date.now().toString(36)}`;

    const res = await this.postSfu(station.id, {
      action: "tracks",
      sessionId: this.sfuSessionId,
      sessionDescription: { type: "offer", sdp: constrainedSdp },
      tracks: [
        {
          location: "local",
          mid,
          trackName,
          kind: "audio",
        },
      ],
    });

    if (res.sessionDescription) {
      await this.sfuPc.setRemoteDescription(new RTCSessionDescription(res.sessionDescription));
    }

    this.sfuPublishedTrackName = trackName;
    this.sendWs("sfu:track_published", {
      sessionId: this.sfuSessionId,
      trackName,
      kind: "audio",
    });
  }

  private pullRemoteSfuTrack(
    stationId: string,
    remoteSessionId: string,
    remoteTrackName: string,
    attempt = 0,
  ): Promise<void> {
    if (!this.sfuAvailable || !remoteSessionId || !remoteTrackName) return Promise.resolve();
    const trackKey = `${remoteSessionId}:${remoteTrackName}`;
    if (remoteSessionId === this.sfuSessionId || this.sfuPulledTracks.has(trackKey)) {
      return Promise.resolve();
    }

    return this.enqueueSfu(async () => {
      if (this.intentionalLeave || this.state.station?.id !== stationId) return;
      if (!this.sfuPc || !this.sfuSessionId) return;
      if (this.sfuPulledTracks.has(trackKey)) return;

      try {
        const res = await this.postSfu(stationId, {
          action: "tracks",
          sessionId: this.sfuSessionId,
          tracks: [
            {
              location: "remote",
              sessionId: remoteSessionId,
              trackName: remoteTrackName,
              kind: "audio",
            },
          ],
        });

        if (res.requiresImmediateRenegotiation && res.sessionDescription) {
          await this.sfuPc.setRemoteDescription(new RTCSessionDescription(res.sessionDescription));
          const answer = await this.sfuPc.createAnswer();
          const constrainedSdp = optimizeOpusAudioSdp(answer.sdp || "");
          await this.sfuPc.setLocalDescription({ type: "answer", sdp: constrainedSdp });
          await this.postSfu(stationId, {
            action: "renegotiate",
            sessionId: this.sfuSessionId,
            sessionDescription: { type: "answer", sdp: constrainedSdp },
          });
        }
        this.sfuPulledTracks.add(trackKey);
      } catch {
        // Retry briefly if Cloudflare edge track is still settling after speaker publish
        if (attempt < 2 && !this.intentionalLeave && this.state.station?.id === stationId) {
          setTimeout(() => {
            void this.pullRemoteSfuTrack(stationId, remoteSessionId, remoteTrackName, attempt + 1);
          }, 900 * (attempt + 1));
        }
      }
    });
  }

  private attachSfuAudio(key: string, stream: MediaStream) {
    if (typeof document === "undefined") return;
    let el = this.sfuAudioEls.get(key);
    if (!el) {
      el = document.createElement("audio");
      el.autoplay = true;
      el.setAttribute("playsinline", "true");
      this.sfuAudioEls.set(key, el);
    }
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    void el.play().then(
      () => {
        if (this.state.playbackBlocked) {
          this.patch({ playbackBlocked: false });
        }
      },
      () => {
        this.patch({ playbackBlocked: true });
      },
    );
  }

  async resumePlayback(): Promise<void> {
    let anyFailed = false;
    const allAudio = [...this.sfuAudioEls.values(), ...this.hiddenAudioEls.values()];
    for (const el of allAudio) {
      if (!el.srcObject) continue;
      el.muted = false;
      try {
        await el.play();
      } catch {
        anyFailed = true;
      }
    }
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      try { await this.audioCtx.resume(); } catch {}
    }
    this.patch({ playbackBlocked: anyFailed });
  }

  private closeSfuSession() {
    if (this.sfuPc) {
      try { this.sfuPc.close(); } catch {}
      this.sfuPc = null;
    }
    this.sfuSessionId = null;
    this.sfuLocalTransceiver = null;
    this.sfuPublishedTrackName = null;
    this.sfuPulledTracks.clear();
    for (const el of this.sfuAudioEls.values()) {
      el.srcObject = null;
    }
    this.sfuAudioEls.clear();
  }

  // -------------------- LOCAL MEDIA ACQUISITION (INDEPENDENT VIDEO & AUDIO) --------------------

  private async acquireLocalMedia(opts: {
    video: boolean;
    facingMode: "user" | "environment";
    quality: VideoQualityPresetId;
    muted: boolean;
    existingVideoStream?: MediaStream | null;
    existingAudioStream?: MediaStream | null;
  }): Promise<MediaStream | null> {
    const tracks: MediaStreamTrack[] = [];
    let cameraAcquired = false;
    let cameraErrorMsg: string | null = null;
    let audioAcquired = false;

    // 1. Video track (reuse live preview handoff first, else resilient cascading acquire)
    if (opts.video) {
      const handoffTrack = opts.existingVideoStream?.getVideoTracks().find((t) => t.readyState === "live");
      if (handoffTrack) {
        handoffTrack.enabled = true;
        tracks.push(handoffTrack);
        cameraAcquired = true;
      } else {
        try {
          const camStream = await acquireCameraStream(opts.facingMode, opts.quality);
          const camTrack = camStream.getVideoTracks()[0];
          if (camTrack && camTrack.readyState === "live") {
            camTrack.enabled = true;
            tracks.push(camTrack);
            cameraAcquired = true;
          }
        } catch (err) {
          cameraErrorMsg = formatCameraError(err);
        }
      }
    }

    // 2. Audio track (independent — mic failure NEVER prevents live camera!)
    const handoffAudio = opts.existingAudioStream?.getAudioTracks().find((t) => t.readyState === "live");
    if (handoffAudio) {
      handoffAudio.enabled = !opts.muted;
      tracks.push(handoffAudio);
      audioAcquired = true;
    } else {
      try {
        const micStream = await acquireAudioStream();
        const micTrack = micStream.getAudioTracks()[0];
        if (micTrack && micTrack.readyState === "live") {
          micTrack.enabled = !opts.muted;
          tracks.push(micTrack);
          audioAcquired = true;
        }
      } catch {
        // Allow camera-only live broadcast even if microphone is unavailable/denied
      }
    }

    this.stopLocalStream();

    if (!tracks.length) {
      if (opts.video && cameraErrorMsg) {
        this.callbacks.onToast?.(cameraErrorMsg);
      } else {
        this.callbacks.onToast?.("Allow camera or mic access to broadcast live.");
      }
      this.patch({
        localStream: null,
        selfCameraOn: false,
        stageMode: "space",
        selfQuality: "audio",
        estimatedKbps: this.computeEstimatedKbps(false, "audio"),
      });
      return null;
    }

    const combined = new MediaStream(tracks);
    if (opts.video && !cameraAcquired) {
      this.callbacks.onToast?.(cameraErrorMsg || "Camera unavailable — live in Audio Space mode.");
    } else if (!audioAcquired) {
      this.callbacks.onToast?.("Microphone unavailable — your live camera is on (muted).");
    }

    const effectiveQuality: VideoQualityPresetId = cameraAcquired
      ? (opts.quality === "audio" ? "eco" : opts.quality)
      : "audio";

    this.patch({
      localStream: combined,
      selfCameraOn: cameraAcquired,
      stageMode: cameraAcquired ? "video" : "space",
      selfMuted: audioAcquired ? opts.muted : true,
      selfQuality: effectiveQuality,
      estimatedKbps: this.computeEstimatedKbps(cameraAcquired, effectiveQuality),
    });

    if (audioAcquired) {
      this.startAudioLevelMeter(combined);
    }
    return combined;
  }

  private stopLocalStream() {
    this.stopAudioLevelMeter();
    if (this.state.localStream) {
      this.state.localStream.getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
    }
  }

  private startAudioLevelMeter(stream: MediaStream) {
    this.stopAudioLevelMeter();
    if (!stream.getAudioTracks().length) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      this.audioCtx = ctx;
      this.analyser = analyser;

      const bins = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(bins);
        let sum = 0;
        for (let i = 0; i < bins.length; i++) sum += bins[i];
        const rawLevel = this.state.selfMuted ? 0 : Math.min(1, (sum / bins.length) / 96);
        const speaking = rawLevel > 0.08 && !this.state.selfMuted;
        const now = Date.now();
        const meId = this.getEffectiveUserId();

        if (Math.abs(rawLevel - this.state.localAudioLevel) > 0.03) {
          this.state = {
            ...this.state,
            localAudioLevel: rawLevel,
            speakingLevels: meId
              ? {
                  ...this.state.speakingLevels,
                  [meId]: { level: rawLevel, speaking, updatedAt: now },
                }
              : this.state.speakingLevels,
          };
          this.emit();
        }

        if (
          this.state.selfRole !== "listener" &&
          (now - this.lastLevelSentAt > 550 || speaking !== this.lastLevelSentSpeaking)
        ) {
          this.lastLevelSentAt = now;
          this.lastLevelSentSpeaking = speaking;
          this.sendWs("audio:level", { level: Number(rawLevel.toFixed(2)) });
        }

        this.meterRaf = requestAnimationFrame(tick);
      };

      this.meterRaf = requestAnimationFrame(tick);
    } catch {
      // Audio meter is optional enhancement
    }
  }

  private stopAudioLevelMeter() {
    if (this.meterRaf !== null) {
      cancelAnimationFrame(this.meterRaf);
      this.meterRaf = null;
    }
    this.analyser = null;
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }

  // -------------------- DURABLE OBJECT SERVER EVENTS --------------------

  private async handleServerEvent(event: string, data: Record<string, unknown>) {
    if (event === "room:welcome") {
      const st = data.station as Partial<LiveStation> | undefined;
      const self = data.self as {
        userId?: string;
        role?: LiveRole;
        isMuted?: boolean;
        handRaised?: boolean;
      } | undefined;
      const recentMessages = Array.isArray(data.recentMessages)
        ? (data.recentMessages as LiveChatMessage[])
        : [];
      const pinnedTopic = (data.pinnedTopic as LivePinnedTopic | null) || null;
      const usage = (data.usage as LiveUsage | null) || this.state.usage;

      const mergedStation = this.state.station
        ? {
            ...this.state.station,
            ...(st || {}),
          }
        : null;

      this.patch({
        station: mergedStation,
        selfUserId: self?.userId || this.state.selfUserId || this.callbacks.getCurrentUser?.()?.id || null,
        selfRole: self?.role || this.state.selfRole,
        selfMuted: typeof self?.isMuted === "boolean" && !this.state.localStream?.getAudioTracks().length
          ? self.isMuted
          : this.state.selfMuted,
        selfHandRaised: Boolean(self?.handRaised),
        messages: recentMessages,
        pinnedTopic,
        usage,
      });

      this.broadcastPeerMeta();
      return;
    }

    if (event === "room:state") {
      const speakers = Array.isArray(data.speakers) ? (data.speakers as LiveSpeaker[]) : [];
      const listeners = Array.isArray(data.listeners) ? (data.listeners as LiveListener[]) : [];
      const handRaiseQueue = Array.isArray(data.handRaiseQueue)
        ? (data.handRaiseQueue as LiveListener[])
        : [];
      const meAsSpeaker = speakers.find((s) => this.isSelfSpeaker(s));
      const meAsListener = listeners.find((l) => this.isSelfSpeaker(l));

      const activePeerIds = new Set([
        ...speakers.map((s) => s.userId),
        ...listeners.map((l) => l.userId),
      ]);

      for (const peerId of [...this.peers.keys()]) {
        if (!activePeerIds.has(peerId)) {
          this.closePeer(peerId);
        }
      }

      const nextPeerMedia = { ...this.state.peerMedia };
      for (const uid of Object.keys(nextPeerMedia)) {
        if (!activePeerIds.has(uid)) delete nextPeerMedia[uid];
      }

      const myId = this.getEffectiveUserId();
      const isKnownHost =
        this.state.selfRole === "host" &&
        (this.state.station?.hostId === myId || !meAsListener);

      const resolvedRole: LiveRole = meAsSpeaker
        ? meAsSpeaker.role
        : meAsListener
          ? "listener"
          : isKnownHost
            ? "host"
            : this.state.selfRole;

      this.patch({
        speakers,
        listeners,
        handRaiseQueue,
        speakerCount: Number(data.speakerCount ?? speakers.length),
        listenerCount: Number(data.listenerCount ?? listeners.length),
        totalCount: Number(data.totalCount ?? speakers.length + listeners.length),
        maxSpeakers: Number(data.maxSpeakers ?? 4),
        selfRole: resolvedRole,
        selfUserId: meAsSpeaker?.userId || meAsListener?.userId || this.state.selfUserId,
        selfHandRaised: meAsListener ? meAsListener.handRaised : false,
        peerMedia: nextPeerMedia,
      });

      // Pull any newly listed speaker audio tracks via Cloudflare Calls SFU
      const stationId = this.state.station?.id;
      if (stationId && this.sfuSessionId) {
        for (const sp of speakers) {
          if (!this.isSelfSpeaker(sp) && sp.sfuSessionId && sp.sfuTrackName) {
            void this.pullRemoteSfuTrack(stationId, sp.sfuSessionId, sp.sfuTrackName);
          }
        }
      }

      // Sync P2P mesh for direct live camera video (and P2P audio fallback if SFU is 503)
      this.syncP2PMesh(speakers, listeners);
      return;
    }

    if (event === "sfu:track_published") {
      const stationId = this.state.station?.id;
      const publisherId = String(data.userId || "");
      const sessionId = String(data.sessionId || "");
      const trackName = String(data.trackName || "");
      if (stationId && sessionId && trackName && publisherId !== this.getEffectiveUserId()) {
        if (!this.sfuSessionId && this.sfuAvailable && this.state.station) {
          await this.ensureCloudflareSfuConnected(this.state.station);
        }
        void this.pullRemoteSfuTrack(stationId, sessionId, trackName);
      }
      return;
    }

    if (event === "chat:message") {
      const msg = data as unknown as LiveChatMessage;
      if (!msg?.id || !msg?.text) return;
      if (this.state.messages.some((m) => m.id === msg.id)) return;
      this.patch({
        messages: [...this.state.messages, msg].slice(-120),
      });
      return;
    }

    if (event === "topic:updated") {
      this.patch({
        pinnedTopic: (data.pinnedTopic as LivePinnedTopic | null) || null,
      });
      return;
    }

    if (event === "station:cover") {
      const coverUrl = typeof data.coverUrl === "string" ? data.coverUrl : "";
      if (coverUrl && this.state.station) {
        this.patch({
          station: { ...this.state.station, coverUrl },
        });
      }
      return;
    }

    if (event === "reaction:burst") {
      const id = String(data.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
      const stickerId = String(data.stickerId || "heart");
      const emoji = REACTION_EMOJI_MAP.get(stickerId) || "🔥";
      this.spawnReactionParticle({
        id,
        stickerId,
        emoji,
        userId: String(data.userId || ""),
        displayName: String(data.displayName || ""),
        x: Math.max(12, Math.min(88, Number(data.x) || 50)),
        sentAt: Number(data.sentAt || Date.now()),
        drift: (Math.random() - 0.5) * 44,
        scale: 0.92 + Math.random() * 0.36,
      });
      return;
    }

    if (event === "audio:level") {
      const userId = String(data.userId || "");
      if (!userId) return;
      this.patch({
        speakingLevels: {
          ...this.state.speakingLevels,
          [userId]: {
            level: Number(data.level || 0),
            speaking: Boolean(data.speaking),
            updatedAt: Date.now(),
          },
        },
      });
      return;
    }

    if (event === "role:changed") {
      const nextRole = (data.role as LiveRole) || "listener";
      const nextMuted = typeof data.isMuted === "boolean" ? data.isMuted : nextRole === "listener";
      this.patch({
        selfRole: nextRole,
        selfMuted: nextMuted,
        selfHandRaised: false,
      });
      if (nextRole === "speaker") {
        this.callbacks.onToast?.("You're on stage! Mic is live — tap the camera icon anytime for live video.");
        await this.acquireLocalMedia({
          video: false,
          facingMode: this.state.selfFacingMode,
          quality: "audio",
          muted: nextMuted,
        });
        if (this.state.station) {
          void this.ensureCloudflareSfuConnected(this.state.station);
        }
        this.renegotiateAllPeers();
        this.broadcastPeerMeta();
      } else if (nextRole === "listener") {
        this.callbacks.onToast?.("You moved back to the audience.");
        this.stopLocalStream();
        this.sfuPublishedTrackName = null;
        this.patch({ localStream: null, selfCameraOn: false, selfMuted: true });
        this.renegotiateAllPeers();
        this.broadcastPeerMeta();
      }
      return;
    }

    if (event === "speaker:request_declined") {
      this.patch({ selfHandRaised: false });
      this.callbacks.onToast?.("The host declined your stage request for now.");
      return;
    }

    if (event === "host:muted") {
      const muted = Boolean(data.muted);
      this.state.localStream?.getAudioTracks().forEach((t) => {
        t.enabled = !muted;
      });
      this.patch({ selfMuted: muted });
      this.callbacks.onToast?.(muted ? "Host muted your mic." : "Host unmuted your mic.");
      return;
    }

    if (event === "usage:tick" || event === "usage:warning") {
      const nextUsage: LiveUsage = {
        secondsUsed: Number(data.secondsUsed ?? 0),
        limitSeconds: Number(data.limitSeconds ?? 1080),
        remainingSeconds: data.remainingSeconds == null ? null : Number(data.remainingSeconds),
        isVerified: Boolean(data.isVerified),
      };
      this.usageSnapshot = nextUsage;
      this.patch({
        usage: nextUsage,
        airtimeWarningSeconds: event === "usage:warning"
          ? Number(data.remainingSeconds ?? 30)
          : this.state.airtimeWarningSeconds,
      });
      if (event === "usage:warning") {
        this.callbacks.onToast?.(`About ${Math.max(1, Number(data.remainingSeconds ?? 30))}s of free daily live time left.`);
      }
      return;
    }

    if (event === "usage:limit_reached") {
      this.cleanupMediaAndPeers();
      this.patch({
        connectionState: "ended",
        connectionError: "Daily 18-minute free live limit reached. Verify for unlimited live time.",
      });
      return;
    }

    if (event === "station:ended") {
      const reason = typeof data.reason === "string" ? data.reason : "Broadcast ended by host.";
      this.cleanupMediaAndPeers();
      this.patch({
        connectionState: "ended",
        connectionError: reason,
      });
      this.callbacks.onToast?.(reason);
      void this.refreshStations();
      return;
    }

    if (event === "room:error") {
      const msg = typeof data.error === "string" ? data.error : "Action couldn't be completed.";
      this.callbacks.onToast?.(msg);
      return;
    }

    if (event === "webrtc:signal") {
      const from = String(data.from || "");
      const signal = data.signal as Record<string, unknown> | undefined;
      if (!from || !signal || typeof signal !== "object") return;
      await this.handlePeerSignal(from, signal);
    }
  }

  // -------------------- ZERO-SFU-COST P2P LIVE VIDEO MESH --------------------

  /**
   * Returns tracks to send over direct P2P WebRTC:
   * - When Cloudflare Calls SFU handles audio, P2P sends VIDEO ONLY (no double audio, $0 SFU video cost!).
   * - When SFU is unavailable (503 fallback), P2P sends both audio and video.
   */
  private getTracksForP2P(): MediaStreamTrack[] {
    if (!this.state.localStream || this.state.selfRole === "listener") return [];
    const liveTracks = this.state.localStream.getTracks().filter((t) => t.readyState === "live");
    if (this.state.transportMode === "sfu-audio" && this.sfuSessionId) {
      return liveTracks.filter((t) => t.kind === "video");
    }
    return liveTracks;
  }

  private syncP2PMesh(speakers: LiveSpeaker[], listeners: LiveListener[]) {
    const myId = this.getEffectiveUserId();
    if (!myId) return;

    const isSpeaker = this.state.selfRole === "host" || this.state.selfRole === "speaker";
    if (isSpeaker) {
      const p2pTracks = this.getTracksForP2P();
      const targets = [
        ...speakers.filter((s) => !this.isSelfSpeaker(s)).map((s) => s.userId),
        ...listeners.slice(0, 14).map((l) => l.userId),
      ];
      for (const peerId of targets) {
        if (!peerId || peerId === myId) continue;
        if (!this.peers.has(peerId)) {
          const targetIsSpeaker = speakers.some((s) => s.userId === peerId);
          const shouldInitiate = !targetIsSpeaker || myId < peerId;
          this.sendPeerMetaTo(peerId);
          if (this.state.selfRole === "host") {
            if (this.state.activePoll) {
              this.sendWs("webrtc:signal", {
                to: peerId,
                signal: { kind: "poll:sync", poll: this.state.activePoll },
              });
            }
            if (this.state.questions.length) {
              this.sendWs("webrtc:signal", {
                to: peerId,
                signal: {
                  kind: "qa:sync",
                  questions: this.state.questions,
                  spotlightQuestionId: this.state.spotlightQuestionId,
                },
              });
            }
          }
          if (shouldInitiate && p2pTracks.length > 0) {
            void this.initiatePeerConnection(peerId);
          }
        }
      }
    } else {
      for (const sp of speakers) {
        if (!this.isSelfSpeaker(sp) && !this.state.peerMedia[sp.userId]) {
          this.sendWs("webrtc:signal", {
            to: sp.userId,
            signal: { kind: "media:request" },
          });
        }
      }
    }
  }

  private getOrCreatePeer(peerId: string): RTCPeerConnection {
    const existing = this.peers.get(peerId);
    if (existing && existing.connectionState !== "closed") return existing;

    const pc = new RTCPeerConnection({
      iceServers: buildCloudflareIceServers(),
      bundlePolicy: "max-bundle",
      rtcpMuxPolicy: "require",
    });

    this.peers.set(peerId, pc);
    this.peerIceRestarted.delete(peerId);

    const tracks = this.getTracksForP2P();
    if (tracks.length && this.state.localStream) {
      for (const track of tracks) {
        pc.addTrack(track, this.state.localStream);
      }
      void this.applyBitrateCaps(pc);
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.sendWs("webrtc:signal", {
          to: peerId,
          signal: { kind: "ice", candidate: ev.candidate.toJSON() },
        });
      }
    };

    pc.ontrack = (ev) => {
      const [stream] = ev.streams;
      const targetStream = stream || new MediaStream([ev.track]);
      this.patch({
        remoteStreams: {
          ...this.state.remoteStreams,
          [peerId]: targetStream,
        },
      });
      // Only attach P2P audio playback when SFU audio isn't already carrying audio
      if (ev.track.kind === "audio" && this.state.transportMode !== "sfu-audio") {
        this.attachHiddenAudio(peerId, targetStream);
      }
      if (ev.track.kind === "video" && this.state.stageMode === "space") {
        this.patch({ stageMode: "video" });
      }
    };

    pc.onconnectionstatechange = () => {
      if (this.peers.get(peerId) !== pc) return;
      if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
        if (!this.peerIceRestarted.has(peerId) && this.state.selfRole !== "listener") {
          this.peerIceRestarted.add(peerId);
          void this.initiatePeerConnection(peerId, true);
        } else if (pc.connectionState === "failed") {
          this.closePeer(peerId);
        }
      } else if (pc.connectionState === "connected") {
        this.peerIceRestarted.delete(peerId);
      } else if (pc.connectionState === "closed") {
        this.closePeer(peerId);
      }
    };

    return pc;
  }

  private async applyBitrateCaps(pc: RTCPeerConnection) {
    const preset = VIDEO_QUALITY_PRESETS[this.state.selfQuality] || VIDEO_QUALITY_PRESETS.eco;
    for (const sender of pc.getSenders()) {
      if (!sender.track) continue;
      try {
        const params = sender.getParameters();
        if (!params.encodings || !params.encodings.length) {
          params.encodings = [{}];
        }
        if (sender.track.kind === "video" && preset.maxVideoBitrate > 0) {
          params.encodings[0].maxBitrate = preset.maxVideoBitrate;
          params.encodings[0].maxFramerate = preset.frameRate || 24;
          params.degradationPreference = "maintain-framerate";
        } else if (sender.track.kind === "audio") {
          params.encodings[0].maxBitrate = preset.maxAudioBitrate;
        }
        await sender.setParameters(params);
      } catch {
        // Some mobile browsers ignore optional encoding params
      }
    }
  }

  private async initiatePeerConnection(peerId: string, iceRestart = false) {
    if (this.makingOffer.has(peerId)) return;
    this.makingOffer.add(peerId);
    try {
      const pc = this.getOrCreatePeer(peerId);
      const offer = await pc.createOffer({
        offerToReceiveAudio: this.state.transportMode !== "sfu-audio",
        offerToReceiveVideo: true,
        iceRestart,
      });
      await pc.setLocalDescription(offer);
      this.sendWs("webrtc:signal", {
        to: peerId,
        signal: { kind: "offer", sdp: pc.localDescription },
      });
    } catch {
      // Ignore transient WebRTC negotiation race
    } finally {
      this.makingOffer.delete(peerId);
    }
  }

  private async handlePeerSignal(from: string, signal: Record<string, unknown>) {
    const kind = String(signal.kind || "");

    if (kind === "media:state") {
      const meta: PeerMediaMeta = {
        cameraOn: Boolean(signal.cameraOn),
        filter: (signal.filter as VideoFilterId) || "natural",
        mirrored: signal.mirrored !== false,
        quality: (signal.quality as VideoQualityPresetId) || "eco",
        stageMode: signal.stageMode === "video" ? "video" : "space",
      };
      const isFromHost = this.state.station?.hostId === from;
      this.patch({
        peerMedia: {
          ...this.state.peerMedia,
          [from]: meta,
        },
        ...(isFromHost && !this.state.selfCameraOn
          ? { stageMode: meta.cameraOn ? "video" : meta.stageMode }
          : {}),
      });
      return;
    }

    if (kind === "media:request") {
      if (this.state.selfRole !== "listener") {
        this.sendPeerMetaTo(from);
        if (this.getTracksForP2P().length > 0) {
          void this.initiatePeerConnection(from);
        }
      }
      return;
    }

    if (kind === "poll:sync") {
      this.patch({
        activePoll: signal.poll && typeof signal.poll === "object" ? (signal.poll as LivePoll) : null,
      });
      return;
    }

    if (kind === "poll:vote" && typeof signal.pollId === "string" && typeof signal.optionId === "string") {
      this.applyPollVote(signal.pollId, signal.optionId, from);
      return;
    }

    if (kind === "qa:ask" && signal.question && typeof signal.question === "object") {
      const q = signal.question as LiveQuestion;
      if (!q.id || !q.text) return;
      if (this.state.questions.some((item) => item.id === q.id)) return;
      this.patch({ questions: [q, ...this.state.questions].slice(0, 40) });
      return;
    }

    if (kind === "qa:sync" && Array.isArray(signal.questions)) {
      this.patch({
        questions: (signal.questions as LiveQuestion[]).slice(0, 40),
        spotlightQuestionId: typeof signal.spotlightQuestionId === "string" ? signal.spotlightQuestionId : null,
      });
      return;
    }

    if (kind === "qa:spotlight") {
      this.patch({
        spotlightQuestionId: typeof signal.questionId === "string" ? signal.questionId : null,
      });
      return;
    }

    if (kind === "offer" && signal.sdp) {
      const pc = this.getOrCreatePeer(from);
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp as RTCSessionDescriptionInit));
        await this.flushPendingIce(from, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.sendWs("webrtc:signal", {
          to: from,
          signal: { kind: "answer", sdp: pc.localDescription },
        });
      } catch {
        // Ignore stale offer
      }
      return;
    }

    if (kind === "answer" && signal.sdp) {
      const pc = this.peers.get(from);
      if (!pc) return;
      try {
        if (pc.signalingState === "have-local-offer") {
          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp as RTCSessionDescriptionInit));
          await this.flushPendingIce(from, pc);
        }
      } catch {
        // Ignore stale answer
      }
      return;
    }

    if (kind === "ice" && signal.candidate) {
      const pc = this.peers.get(from);
      if (pc && pc.remoteDescription) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signal.candidate as RTCIceCandidateInit));
        } catch {}
      } else {
        const queue = this.pendingIce.get(from) || [];
        queue.push(signal.candidate as RTCIceCandidateInit);
        this.pendingIce.set(from, queue.slice(-40));
      }
    }
  }

  private async flushPendingIce(peerId: string, pc: RTCPeerConnection) {
    const queued = this.pendingIce.get(peerId);
    if (!queued?.length) return;
    this.pendingIce.delete(peerId);
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {}
    }
  }

  private attachHiddenAudio(peerId: string, stream: MediaStream) {
    if (typeof document === "undefined") return;
    let el = this.hiddenAudioEls.get(peerId);
    if (!el) {
      el = document.createElement("audio");
      el.autoplay = true;
      el.setAttribute("playsinline", "true");
      this.hiddenAudioEls.set(peerId, el);
    }
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    void el.play().then(
      () => {
        if (this.state.playbackBlocked) this.patch({ playbackBlocked: false });
      },
      () => {
        this.patch({ playbackBlocked: true });
      },
    );
  }

  private closePeer(peerId: string) {
    const pc = this.peers.get(peerId);
    if (pc) {
      try { pc.close(); } catch {}
      this.peers.delete(peerId);
    }
    this.pendingIce.delete(peerId);
    this.peerIceRestarted.delete(peerId);
    const audioEl = this.hiddenAudioEls.get(peerId);
    if (audioEl) {
      audioEl.srcObject = null;
      this.hiddenAudioEls.delete(peerId);
    }
    if (this.state.remoteStreams[peerId]) {
      const next = { ...this.state.remoteStreams };
      delete next[peerId];
      this.patch({ remoteStreams: next });
    }
  }

  private renegotiateAllPeers() {
    const tracks = this.getTracksForP2P();

    // Also initiate connections to active participants who didn't have a P2P video link yet
    if (tracks.length > 0 && this.state.selfRole !== "listener") {
      const myId = this.getEffectiveUserId();
      const targets = [
        ...this.state.speakers.filter((s) => !this.isSelfSpeaker(s)).map((s) => s.userId),
        ...this.state.listeners.slice(0, 14).map((l) => l.userId),
      ];
      for (const peerId of targets) {
        if (peerId && peerId !== myId && !this.peers.has(peerId)) {
          void this.initiatePeerConnection(peerId);
        }
      }
    }

    for (const [peerId, pc] of this.peers.entries()) {
      const senders = pc.getSenders();
      for (const sender of senders) {
        const matching = tracks.find((t) => t.kind === sender.track?.kind);
        if (matching) {
          void sender.replaceTrack(matching).catch(() => {});
        } else if (sender.track) {
          try { pc.removeTrack(sender); } catch {}
        }
      }

      if (this.state.localStream) {
        for (const track of tracks) {
          if (!pc.getSenders().some((s) => s.track === track || s.track?.kind === track.kind)) {
            pc.addTrack(track, this.state.localStream);
          }
        }
      }

      void this.applyBitrateCaps(pc);
      void this.initiatePeerConnection(peerId);
    }
  }

  private broadcastToAllPeers(signal: Record<string, unknown>) {
    const myId = this.getEffectiveUserId();
    const ids = new Set<string>([
      ...this.state.speakers.map((s) => s.userId),
      ...this.state.listeners.map((l) => l.userId),
    ]);
    if (myId) ids.delete(myId);
    for (const targetId of ids) {
      this.sendWs("webrtc:signal", { to: targetId, signal });
    }
  }

  private sendPeerMetaTo(peerId: string) {
    this.sendWs("webrtc:signal", {
      to: peerId,
      signal: {
        kind: "media:state",
        cameraOn: this.state.selfCameraOn,
        filter: this.state.selfFilter,
        mirrored: this.state.selfMirrored,
        quality: this.state.selfQuality,
        stageMode: this.state.stageMode,
      },
    });
  }

  private broadcastPeerMeta() {
    this.broadcastToAllPeers({
      kind: "media:state",
      cameraOn: this.state.selfCameraOn,
      filter: this.state.selfFilter,
      mirrored: this.state.selfMirrored,
      quality: this.state.selfQuality,
      stageMode: this.state.stageMode,
    });
  }

  // -------------------- USER ACTIONS --------------------

  toggleMute() {
    if (this.state.selfRole === "listener") return;
    const nextMuted = !this.state.selfMuted;
    const audioTracks = this.state.localStream?.getAudioTracks() || [];
    if (!nextMuted && audioTracks.length === 0) {
      // User started camera-only without mic and is now unmuting — acquire mic cleanly
      void acquireAudioStream()
        .then((micStream) => {
          const micTrack = micStream.getAudioTracks()[0];
          if (!micTrack) return;
          micTrack.enabled = true;
          const existingTracks = this.state.localStream ? this.state.localStream.getTracks() : [];
          const nextStream = new MediaStream([...existingTracks, micTrack]);
          this.patch({ localStream: nextStream, selfMuted: false });
          this.startAudioLevelMeter(nextStream);
          this.sendWs("self:mute", { muted: false });
          if (this.state.station && this.sfuAvailable) {
            void this.ensureCloudflareSfuConnected(this.state.station);
          } else {
            this.renegotiateAllPeers();
          }
        })
        .catch(() => {
          this.callbacks.onToast?.("Allow microphone access to unmute.");
        });
      return;
    }

    audioTracks.forEach((t) => {
      t.enabled = !nextMuted;
    });
    this.patch({ selfMuted: nextMuted });
    this.sendWs("self:mute", { muted: nextMuted });
  }

  async toggleCamera() {
    if (this.state.selfRole === "listener") {
      this.callbacks.onToast?.("Raise your hand to join the stage and turn on your camera.");
      return;
    }
    if (this.state.selfCameraBusy) return;

    if (this.state.selfCameraOn) {
      // Turn camera off cleanly -> drops video tracks & saves bandwidth immediately
      const remainingTracks: MediaStreamTrack[] = [];
      if (this.state.localStream) {
        for (const track of this.state.localStream.getTracks()) {
          if (track.kind === "video") {
            try { track.stop(); } catch {}
          } else if (track.readyState === "live") {
            remainingTracks.push(track);
          }
        }
      }
      const anyOtherVideo = Object.values(this.state.peerMedia).some((m) => m.cameraOn);
      this.patch({
        localStream: remainingTracks.length ? new MediaStream(remainingTracks) : null,
        selfCameraOn: false,
        stageMode: anyOtherVideo ? "video" : "space",
        estimatedKbps: this.computeEstimatedKbps(false, this.state.selfQuality),
      });
      this.renegotiateAllPeers();
      this.broadcastPeerMeta();
      return;
    }

    // Turn camera ON -> seamlessly upgrades Audio Space into TikTok/IG Live Video!
    const nextQuality = this.state.selfQuality === "audio" ? "eco" : this.state.selfQuality;
    this.patch({ selfCameraBusy: true });
    try {
      const videoStream = await acquireCameraStream(this.state.selfFacingMode, nextQuality);
      const videoTrack = videoStream.getVideoTracks()[0];
      if (!videoTrack) throw new Error("No camera track found.");
      videoTrack.enabled = true;

      const keptAudioTracks: MediaStreamTrack[] = [];
      if (this.state.localStream) {
        for (const track of this.state.localStream.getTracks()) {
          if (track.kind === "video") {
            try { track.stop(); } catch {}
          } else if (track.readyState === "live") {
            keptAudioTracks.push(track);
          }
        }
      }

      const nextStream = new MediaStream([...keptAudioTracks, videoTrack]);

      // Handle user revoking camera from OS/browser status bar
      videoTrack.onended = () => {
        if (this.state.selfCameraOn && this.state.localStream?.getVideoTracks().every((t) => t.readyState !== "live")) {
          const anyOther = Object.values(this.state.peerMedia).some((m) => m.cameraOn);
          this.patch({
            selfCameraOn: false,
            stageMode: anyOther ? "video" : "space",
            estimatedKbps: this.computeEstimatedKbps(false, this.state.selfQuality),
          });
          this.broadcastPeerMeta();
        }
      };

      this.patch({
        localStream: nextStream,
        selfCameraOn: true,
        selfCameraBusy: false,
        selfQuality: nextQuality,
        stageMode: "video",
        estimatedKbps: this.computeEstimatedKbps(true, nextQuality),
      });
      this.renegotiateAllPeers();
      this.broadcastPeerMeta();
    } catch (err) {
      this.patch({ selfCameraBusy: false });
      this.callbacks.onToast?.(formatCameraError(err));
    }
  }

  async flipCamera() {
    if (!this.state.selfCameraOn || this.state.selfCameraBusy) return;
    const nextFacing: "user" | "environment" =
      this.state.selfFacingMode === "user" ? "environment" : "user";
    this.patch({ selfCameraBusy: true });
    try {
      // Stop previous video track BEFORE opening the opposite sensor on iOS/Android
      // (single-camera-pipeline mobile hardware rejects opening back camera while front is held open)
      const audioTracks: MediaStreamTrack[] = [];
      if (this.state.localStream) {
        for (const track of this.state.localStream.getTracks()) {
          if (track.kind === "video") {
            try { track.stop(); } catch {}
          } else if (track.readyState === "live") {
            audioTracks.push(track);
          }
        }
      }

      const nextStream = await acquireCameraStream(nextFacing, this.state.selfQuality);
      const newTrack = nextStream.getVideoTracks()[0];
      if (!newTrack) throw new Error("No alternate camera found.");
      newTrack.enabled = true;

      const combined = new MediaStream([...audioTracks, newTrack]);
      this.patch({
        localStream: combined,
        selfFacingMode: nextFacing,
        selfMirrored: nextFacing === "user",
        selfCameraBusy: false,
      });

      for (const pc of this.peers.values()) {
        const videoSender = pc.getSenders().find((s) => s.track?.kind === "video");
        if (videoSender) {
          void videoSender.replaceTrack(newTrack).catch(() => {});
        }
      }
      this.broadcastPeerMeta();
    } catch {
      this.patch({ selfCameraBusy: false });
      // Restore previous camera if alternate lens isn't available (e.g. desktop with 1 webcam)
      try {
        const restored = await acquireCameraStream(this.state.selfFacingMode, this.state.selfQuality);
        const restoredTrack = restored.getVideoTracks()[0];
        if (restoredTrack) {
          const keptAudio = this.state.localStream?.getAudioTracks().filter((t) => t.readyState === "live") || [];
          this.patch({ localStream: new MediaStream([...keptAudio, restoredTrack]) });
          for (const pc of this.peers.values()) {
            const videoSender = pc.getSenders().find((s) => s.track?.kind === "video");
            if (videoSender) void videoSender.replaceTrack(restoredTrack).catch(() => {});
          }
        }
      } catch {}
      this.callbacks.onToast?.("No other camera available on this device.");
    }
  }

  setFilter(filter: VideoFilterId) {
    this.patch({ selfFilter: filter });
    this.broadcastPeerMeta();
  }

  async setQualityPreset(quality: VideoQualityPresetId) {
    if (quality === "audio" && this.state.selfCameraOn) {
      await this.toggleCamera();
      this.patch({ selfQuality: "audio", estimatedKbps: this.computeEstimatedKbps(false, "audio") });
      return;
    }
    this.patch({
      selfQuality: quality,
      estimatedKbps: this.computeEstimatedKbps(this.state.selfCameraOn, quality),
    });
    for (const pc of this.peers.values()) {
      await this.applyBitrateCaps(pc);
    }
    this.broadcastPeerMeta();
  }

  setStageMode(mode: LiveStageMode) {
    this.patch({ stageMode: mode });
    if (this.state.selfRole === "host") {
      this.broadcastPeerMeta();
    }
  }

  setMinimized(minimized: boolean) {
    this.patch({ minimized });
  }

  toggleHandRaise() {
    if (this.state.selfRole !== "listener") return;
    const next = !this.state.selfHandRaised;
    this.patch({ selfHandRaised: next });
    this.sendWs(next ? "hand:raise" : "hand:lower", {});
  }

  promoteSpeaker(userId: string) {
    if (this.state.selfRole !== "host") return;
    this.sendWs("speaker:promote", { userId });
  }

  declineRequest(userId: string) {
    if (this.state.selfRole !== "host") return;
    this.sendWs("speaker:decline_request", { userId });
  }

  demoteSpeaker(userId: string) {
    this.sendWs("speaker:demote", { userId });
  }

  muteSpeaker(userId: string, muted = true) {
    if (this.state.selfRole !== "host") return;
    this.sendWs("speaker:mute", { userId, muted });
  }

  sendChatMessage(rawText: string) {
    const text = rawText.replace(/\s+/g, " ").trim().slice(0, 280);
    if (!text) return;
    const clientId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    this.sendWs("chat:send", { text, clientId });
  }

  pinTopic(rawText: string) {
    if (this.state.selfRole !== "host") return;
    this.sendWs("topic:pin", { text: rawText.trim().slice(0, 180) });
  }

  sendReaction(stickerId: string, x?: number) {
    const posX = typeof x === "number" ? Math.max(12, Math.min(88, x)) : 20 + Math.random() * 62;
    this.sendWs("reaction:send", { stickerId, x: posX });
  }

  createPoll(question: string, optionLabels: string[]) {
    if (this.state.selfRole !== "host") return;
    const cleanQ = question.trim().slice(0, 120);
    const opts = optionLabels
      .map((label) => label.trim().slice(0, 48))
      .filter(Boolean)
      .slice(0, 4);
    if (!cleanQ || opts.length < 2) return;

    const me = this.callbacks.getCurrentUser?.();
    const poll: LivePoll = {
      id: `poll-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      question: cleanQ,
      options: opts.map((label, idx) => ({ id: `opt-${idx}`, label, votes: 0 })),
      createdBy: me?.displayName || "Host",
      createdAt: Date.now(),
      voterChoices: {},
    };
    this.patch({ activePoll: poll });
    this.broadcastToAllPeers({ kind: "poll:sync", poll });
  }

  votePoll(optionId: string) {
    const poll = this.state.activePoll;
    const myId = this.getEffectiveUserId();
    if (!poll || poll.closed || !myId) return;
    this.applyPollVote(poll.id, optionId, myId);
    this.broadcastToAllPeers({ kind: "poll:vote", pollId: poll.id, optionId });
  }

  closePoll() {
    if (this.state.selfRole !== "host" || !this.state.activePoll) return;
    const closedPoll: LivePoll = { ...this.state.activePoll, closed: true };
    this.patch({ activePoll: closedPoll });
    this.broadcastToAllPeers({ kind: "poll:sync", poll: closedPoll });
  }

  clearPoll() {
    if (this.state.selfRole !== "host") return;
    this.patch({ activePoll: null });
    this.broadcastToAllPeers({ kind: "poll:sync", poll: null });
  }

  private applyPollVote(pollId: string, optionId: string, voterId: string) {
    const poll = this.state.activePoll;
    if (!poll || poll.id !== pollId || poll.closed) return;
    const prevChoice = poll.voterChoices[voterId];
    if (prevChoice === optionId) return;
    const nextChoices = { ...poll.voterChoices, [voterId]: optionId };
    const counts = new Map<string, number>();
    for (const chosen of Object.values(nextChoices)) {
      counts.set(chosen, (counts.get(chosen) || 0) + 1);
    }
    const nextPoll: LivePoll = {
      ...poll,
      voterChoices: nextChoices,
      options: poll.options.map((opt) => ({
        ...opt,
        votes: counts.get(opt.id) || 0,
      })),
    };
    this.patch({ activePoll: nextPoll });
  }

  submitQuestion(rawText: string) {
    const text = rawText.replace(/\s+/g, " ").trim().slice(0, 180);
    const me = this.callbacks.getCurrentUser?.();
    if (!text || !me) return;
    const q: LiveQuestion = {
      id: `qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: this.getEffectiveUserId() || me.id,
      username: me.username,
      displayName: me.displayName,
      avatar: me.avatar,
      text,
      askedAt: Date.now(),
      upvotes: 1,
    };
    this.patch({ questions: [q, ...this.state.questions].slice(0, 40) });
    this.broadcastToAllPeers({ kind: "qa:ask", question: q });
    this.callbacks.onToast?.("Question sent to the host.");
  }

  spotlightQuestion(questionId: string | null) {
    if (this.state.selfRole !== "host") return;
    this.patch({ spotlightQuestionId: questionId });
    this.broadcastToAllPeers({ kind: "qa:spotlight", questionId });
    const q = questionId ? this.state.questions.find((item) => item.id === questionId) : null;
    if (q) {
      this.pinTopic(`Q&A · @${q.username}: ${q.text}`);
    }
  }

  private spawnReactionParticle(particle: LiveReactionParticle) {
    const next = [...this.state.reactions.slice(-26), particle];
    this.patch({ reactions: next });
    const timer = setTimeout(() => {
      this.reactionTimers.delete(particle.id);
      this.patch({
        reactions: this.state.reactions.filter((r) => r.id !== particle.id),
      });
    }, 2200);
    this.reactionTimers.set(particle.id, timer);
  }

  async endBroadcast(): Promise<void> {
    const station = this.state.station;
    if (!station) return;
    this.intentionalLeave = true;
    try {
      await this.apiRequest(`/api/radio/stations/${encodeURIComponent(station.id)}/end`, {
        method: "POST",
        body: JSON.stringify({}),
      });
    } catch {
      // Still clean up local session cleanly
    }
    await this.leaveRoom({ silent: true });
    this.callbacks.onToast?.("Live broadcast ended.");
    void this.refreshStations();
  }

  async leaveRoom({ silent = false }: { silent?: boolean } = {}): Promise<void> {
    this.intentionalLeave = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopWsHeartbeat();
    if (this.ws) {
      try { this.ws.close(1000, "Left live room."); } catch {}
      this.ws = null;
    }
    this.cleanupMediaAndPeers();
    for (const timer of this.reactionTimers.values()) clearTimeout(timer);
    this.reactionTimers.clear();
    this.state = {
      ...createInitialRoomState(),
      usage: this.usageSnapshot,
    };
    this.emit();
    if (!silent) {
      void this.refreshStations();
    }
  }

  private cleanupMediaAndPeers() {
    this.stopLocalStream();
    this.closeSfuSession();
    for (const peerId of [...this.peers.keys()]) {
      this.closePeer(peerId);
    }
    this.peers.clear();
    this.pendingIce.clear();
    this.peerIceRestarted.clear();
    for (const el of this.hiddenAudioEls.values()) {
      el.srcObject = null;
    }
    this.hiddenAudioEls.clear();
  }
}

export const liveEngine = new OldtimeLiveEngine();
