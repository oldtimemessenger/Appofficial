import { useCallback, useEffect, useRef, useState } from "react";
import { constrainRadioAudioSdp as mungeOpusDtx, RADIO_AUDIO_BITRATE_BPS, RADIO_RECORDING_BITRATE_BPS } from "@workspace/api-zod/radio-audio-policy";
import type {
  FloatingReaction,
  RadioChatMessage,
  RadioHostCallbacks,
  RadioListener,
  RadioPinnedTopic,
  RadioRole,
  RadioSpeaker,
  RadioStationSummary,
  RecordingVisibility,
  RadioUsage,
  StationVisibility,
} from "./types";

const DEFAULT_USAGE: RadioUsage = {
  dateKey: new Date().toISOString().slice(0, 10),
  secondsUsed: 0,
  limitSeconds: 1080,
  remainingSeconds: 1080,
  isVerified: false,
};

function chooseRecorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "audio/webm";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/ogg;codecs=opus",
    "audio/mp4;codecs=mp4a.40.2",
    "audio/mp4",
    "audio/webm",
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {}
  }
  return "audio/webm";
}

function playSoundboardEffect(ctx: AudioContext | null, kind?: string) {
  if (!ctx || !kind || kind === "pop") return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    if (kind === "airhorn") {
      [440, 554.37, 659.25].forEach(freq => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.28);
      });
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    } else if (kind === "drop") {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.32);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (kind === "clap") {
      const bufferSize = Math.floor(ctx.sampleRate * 0.14);
      const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      gain.gain.setValueAtTime(0.1, now);
      src.connect(gain);
      src.start(now);
    }
  } catch {}
}

export interface CreateStationInput {
  title: string;
  visibility: StationVisibility;
  recordingVisibility: RecordingVisibility;
  coverUrl: string;
  recordEnabled: boolean;
}

export function useLiveRadio(callbacks: RadioHostCallbacks) {
  const [liveStations, setLiveStations] = useState<RadioStationSummary[]>([]);
  const [episodes, setEpisodes] = useState<RadioStationSummary[]>([]);
  const [usage, setUsage] = useState<RadioUsage>(DEFAULT_USAGE);
  const [loadingFeed, setLoadingFeed] = useState(false);

  // Active room state
  const [activeStation, setActiveStation] = useState<RadioStationSummary | null>(null);
  const [connectionState, setConnectionState] = useState<"idle" | "connecting" | "live" | "reconnecting" | "ended">("idle");
  const [selfRole, setSelfRole] = useState<RadioRole>("listener");
  const [isMuted, setIsMuted] = useState(true);
  const [handRaised, setHandRaised] = useState(false);
  const [speakers, setSpeakers] = useState<RadioSpeaker[]>([]);
  const [listeners, setListeners] = useState<RadioListener[]>([]);
  const [handRaiseQueue, setHandRaiseQueue] = useState<RadioListener[]>([]);
  const [audioLevels, setAudioLevels] = useState<Record<string, number>>({});
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [chatMessages, setChatMessages] = useState<RadioChatMessage[]>([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [pinnedTopic, setPinnedTopic] = useState<RadioPinnedTopic | null>(null);
  const [soundEffectsMuted, setSoundEffectsMuted] = useState(false);
  const [fadeWarningSeconds, setFadeWarningSeconds] = useState<number | null>(null);
  const [limitReachedOpen, setLimitReachedOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isUploadingRecording, setIsUploadingRecording] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [playbackBlocked, setPlaybackBlocked] = useState(false);
  const [spectrumBins, setSpectrumBins] = useState<number[]>(() => new Array(36).fill(0.08));

  // Refs for real-time audio, SFU PeerConnection, WebSocket, and 3-track mixer
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const mediaReconnectTimerRef = useRef<number | null>(null);
  const intentionalCloseRef = useRef(false);
  const activeStationRef = useRef<RadioStationSummary | null>(null);
  const selfRoleRef = useRef<RadioRole>("listener");
  const isMutedRef = useRef(true);
  const chatOpenRef = useRef(false);
  const soundEffectsMutedRef = useRef(false);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const sfuSessionIdRef = useRef<string | null>(null);
  const sfuModeRef = useRef<"cloudflare-sfu" | "p2p-fallback">("p2p-fallback");
  const subscribedTracksRef = useRef<Set<string>>(new Set());
  const queuedSubscriptionsRef = useRef<Set<string>>(new Set());
  const negotiationQueueRef = useRef<Promise<unknown>>(Promise.resolve());

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mixDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const localSourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const remoteSourceNodesRef = useRef<Map<string, MediaStreamAudioSourceNode>>(new Map());
  const remoteAudioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const audioSenderRef = useRef<RTCRtpSender | null>(null);
  const audioTrackNameRef = useRef<string | null>(null);
  const mediaGenerationRef = useRef(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordedWaveformRef = useRef<number[]>([]);
  const recordingStartMsRef = useRef<number>(0);

  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  const runSfuNegotiation = useCallback(<T,>(negotiate: () => Promise<T>): Promise<T> => {
    const operation = negotiationQueueRef.current.then(async () => {
      const pc = pcRef.current;
      try {
        return await negotiate();
      } catch (failure) {
        if (pc?.signalingState === "have-local-offer") {
          await pc.setLocalDescription({ type: "rollback" }).catch(() => {});
        }
        throw failure;
      }
    });
    negotiationQueueRef.current = operation.then(() => undefined, () => undefined);
    return operation;
  }, []);

  useEffect(() => {
    activeStationRef.current = activeStation;
  }, [activeStation]);

  useEffect(() => {
    selfRoleRef.current = selfRole;
  }, [selfRole]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    soundEffectsMutedRef.current = soundEffectsMuted;
  }, [soundEffectsMuted]);

  const setChatDrawerVisible = useCallback((visible: boolean) => {
    chatOpenRef.current = visible;
    if (visible) setUnreadChatCount(0);
  }, []);

  const apiFetch = useCallback(async <T = unknown>(path: string, init: RequestInit = {}): Promise<T> => {
    const token = callbacksRef.current.getAuthToken();
    const headers = new Headers(init.headers || {});
    if (token) headers.set("authorization", `Bearer ${token}`);
    if (init.body && typeof init.body === "string" && !headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
    const res = await fetch(path, { ...init, headers, credentials: "same-origin" });
    const data = await res.json().catch(() => ({})) as Record<string, unknown>;
    if (!res.ok) {
      const err = new Error(typeof data.error === "string" ? data.error : "Request failed.") as Error & {
        status?: number;
        code?: string;
        usage?: RadioUsage;
      };
      err.status = res.status;
      if (typeof data.code === "string") err.code = data.code;
      if (data.usage) err.usage = data.usage as RadioUsage;
      throw err;
    }
    return data as T;
  }, []);

  const refreshStations = useCallback(async (visibility: "all" | StationVisibility = "all") => {
    if (!callbacksRef.current.getAuthToken()) return;
    setLoadingFeed(true);
    try {
      const data = await apiFetch<{
        liveStations: RadioStationSummary[];
        episodes: RadioStationSummary[];
        usage: RadioUsage;
      }>(`/api/radio/stations?visibility=${encodeURIComponent(visibility)}`);
      setLiveStations(data.liveStations || []);
      setEpisodes(data.episodes || []);
      if (data.usage) setUsage(data.usage);
    } catch {
      // Quietly preserve previous list on transient fetch errors
    } finally {
      setLoadingFeed(false);
    }
  }, [apiFetch]);

  // Ensure Web Audio Graph (Master Gain for 30s fade-out + Analyser + 3-Track Mixer)
  const ensureAudioGraph = useCallback(() => {
    if (!audioCtxRef.current && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = 1;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      const mixDest = ctx.createMediaStreamDestination();

      masterGain.connect(analyser);
      masterGain.connect(mixDest);

      audioCtxRef.current = ctx;
      masterGainRef.current = masterGain;
      analyserRef.current = analyser;
      mixDestRef.current = mixDest;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "running" && audioCtxRef.current.state !== "closed") {
      // Playback uses native media elements independently of this optional
      // visualization/recording graph, which iOS can suspend in the background.
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const resumePlayback = useCallback(async () => {
    // Start every play() within the tap handler, before awaiting anything:
    // waiting for AudioContext.resume() can lose Safari's user activation.
    const elements = [...remoteAudioElsRef.current.values()];
    const playing = elements.map(element => {
      element.muted = false;
      return element.play();
    });
    const ctx = ensureAudioGraph();
    if (ctx) void ctx.resume().catch(() => {});
    await Promise.allSettled(playing);
    setPlaybackBlocked([...remoteAudioElsRef.current.values()].some(element => element.paused || element.muted || Boolean(element.error)));
  }, [ensureAudioGraph]);

  // Capture the host microphone directly from the Go On Air tap. Waiting for
  // the room socket and SFU negotiation can lose mobile Safari's activation
  // window and leave a room live with no usable host track.
  const acquireLocalMicrophone = useCallback(async (generation: number, beforeRoomJoin = false) => {
    if (!localStreamRef.current) {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        video: false,
      });
      if (generation !== mediaGenerationRef.current || (!beforeRoomJoin && selfRoleRef.current === "listener")) {
        stream.getTracks().forEach(track => track.stop());
        throw new Error("Microphone setup was interrupted. Please try again.");
      }
      localStreamRef.current = stream;
      const ctx = ensureAudioGraph();
      if (ctx && analyserRef.current && mixDestRef.current) {
        const micNode = ctx.createMediaStreamSource(stream);
        micNode.connect(analyserRef.current);
        micNode.connect(mixDestRef.current);
        localSourceNodeRef.current = micNode;
      }
    }
    const track = localStreamRef.current.getAudioTracks()[0];
    if (!track || track.readyState !== "live") {
      throw new Error("No active microphone audio track was found. Check microphone permission and try again.");
    }
    return track;
  }, [ensureAudioGraph]);

  // Attach a remote speaker stream into playback + visualizer + host's local 3-track recorder mix
  const attachRemoteStream = useCallback((streamId: string, stream: MediaStream) => {
    if (remoteAudioElsRef.current.has(streamId)) return;

    // Native audible WebRTC playback works independently of a suspended Web
    // Audio context. Never mute the only native playback path on mobile Safari.
    const el = document.createElement("audio");
    el.srcObject = stream;
    el.muted = false;
    el.autoplay = true;
    el.hidden = true;
    el.setAttribute("playsinline", "true");
    document.body.appendChild(el);
    remoteAudioElsRef.current.set(streamId, el);
    const updatePlaybackState = () => {
      if (remoteAudioElsRef.current.get(streamId) !== el) return;
      setPlaybackBlocked([...remoteAudioElsRef.current.values()].some(element => element.paused || element.muted || Boolean(element.error)));
    };
    el.onplaying = updatePlaybackState;
    el.onpause = updatePlaybackState;
    el.onerror = updatePlaybackState;
    void el.play().then(updatePlaybackState, updatePlaybackState);

    // Keep remote audio in the host recording and visualizer, but do not also
    // send it through ctx.destination: that would play each speaker twice.
    const ctx = ensureAudioGraph();
    if (ctx && masterGainRef.current && analyserRef.current && mixDestRef.current) {
      const src = ctx.createMediaStreamSource(stream);
      src.connect(masterGainRef.current);
      remoteSourceNodesRef.current.set(streamId, src);
    }
  }, [ensureAudioGraph]);

  useEffect(() => {
    const volume = fadeWarningSeconds === null ? 1 : Math.max(0.05, Math.min(1, fadeWarningSeconds / 30));
    for (const element of remoteAudioElsRef.current.values()) element.volume = volume;
  }, [fadeWarningSeconds]);

  // Mix and record compressed audio on the host's device, never on a recording server.
  const startLocalRecording = useCallback(() => {
    const ctx = ensureAudioGraph();
    if (!ctx || !mixDestRef.current || typeof MediaRecorder === "undefined") return;
    if (recorderRef.current && recorderRef.current.state !== "inactive") return;

    const mimeType = chooseRecorderMime();
    recordedChunksRef.current = [];
    recordedWaveformRef.current = [];
    recordingStartMsRef.current = Date.now();

    try {
      const recorder = new MediaRecorder(mixDestRef.current.stream, {
        mimeType,
        audioBitsPerSecond: RADIO_RECORDING_BITRATE_BPS,
      });
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };
      recorder.start(1000);
      recorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      setIsRecording(false);
    }
  }, [ensureAudioGraph]);

  // Stop local recorder and return compressed Blob + normalized 48-bar waveform peaks
  const stopLocalRecording = useCallback(async (): Promise<{
    blob: Blob | null;
    durationSec: number;
    waveform: number[];
  }> => {
    const recorder = recorderRef.current;
    recorderRef.current = null;
    setIsRecording(false);
    const durationSec = Math.max(1, Math.round((Date.now() - recordingStartMsRef.current) / 1000));

    if (!recorder || recorder.state === "inactive") {
      return { blob: null, durationSec, waveform: [] };
    }

    await new Promise<void>((resolve) => {
      const done = () => resolve();
      recorder.addEventListener("stop", done, { once: true });
      try { recorder.stop(); } catch { resolve(); }
    });

    const chunks = recordedChunksRef.current;
    recordedChunksRef.current = [];
    if (!chunks.length) return { blob: null, durationSec, waveform: [] };

    const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
    // Downsample captured peaks to 48 crisp waveform bars
    const raw = recordedWaveformRef.current;
    const bars = 48;
    const waveform: number[] = [];
    if (raw.length >= bars) {
      const step = raw.length / bars;
      for (let i = 0; i < bars; i++) {
        const idx = Math.min(raw.length - 1, Math.floor(i * step));
        waveform.push(Math.max(0.12, Math.min(1, Number(raw[idx].toFixed(2)))));
      }
    } else if (raw.length > 0) {
      for (let i = 0; i < bars; i++) {
        const val = raw[i % raw.length];
        waveform.push(Math.max(0.12, Math.min(1, Number(val.toFixed(2)))));
      }
    } else {
      for (let i = 0; i < bars; i++) {
        waveform.push(Number((0.2 + 0.55 * Math.abs(Math.sin(i * 0.42))).toFixed(2)));
      }
    }
    return { blob, durationSec, waveform };
  }, []);

  // Acquire mic stream, wire into Analyser + 3-track mixer, and publish to Cloudflare Realtime SFU
  const enableMicrophoneAndPublish = useCallback(async (stationId: string) => {
    const generation = mediaGenerationRef.current;
    try {
      const audioTrack = await acquireLocalMicrophone(generation);
      audioTrack.enabled = !isMutedRef.current;

      // Publish via Cloudflare Realtime SFU if active, without tearing down room socket
      if (pcRef.current && sfuModeRef.current === "cloudflare-sfu" && sfuSessionIdRef.current) {
        await runSfuNegotiation(async () => {
          const pc = pcRef.current;
          const sessionId = sfuSessionIdRef.current;
          if (!pc || !sessionId || sfuModeRef.current !== "cloudflare-sfu") return;
          if (generation !== mediaGenerationRef.current || selfRoleRef.current === "listener") return;
          const existingSender = audioSenderRef.current;
          if (existingSender) {
            await existingSender.replaceTrack(audioTrack);
            if (audioTrackNameRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(JSON.stringify({
                event: "sfu:track_published",
                data: { sessionId, trackName: audioTrackNameRef.current, kind: "audio" },
              }));
            }
          } else {
            const transceiver = pc.addTransceiver(audioTrack, {
              direction: "sendonly",
              sendEncodings: [{ maxBitrate: RADIO_AUDIO_BITRATE_BPS }],
            });
            audioSenderRef.current = transceiver.sender;
            const offer = await pc.createOffer();
            const mungedSdp = mungeOpusDtx(offer.sdp || "");
            await pc.setLocalDescription({ type: "offer", sdp: mungedSdp });

            const trackName = `mic-${callbacksRef.current.getCurrentUser()?.id || "spk"}-${Date.now()}`;
            const res = await apiFetch<{
              sessionDescription?: RTCSessionDescriptionInit;
            }>(`/api/radio/stations/${stationId}/sfu-session`, {
              method: "POST",
              body: JSON.stringify({
                action: "tracks",
                sessionId,
                sessionDescription: { type: "offer", sdp: mungedSdp },
                tracks: [{
                  location: "local",
                  mid: transceiver.mid,
                  trackName,
                }],
              }),
            });
            if (!res.sessionDescription || res.sessionDescription.type !== "answer") {
              throw new Error("The live audio service did not confirm your microphone. Please retry.");
            }
            await pc.setRemoteDescription(res.sessionDescription);
            audioTrackNameRef.current = trackName;
            wsRef.current?.send(JSON.stringify({
              event: "sfu:track_published",
              data: { sessionId, trackName, kind: "audio" },
            }));
          }
        });
      }
    } catch (failure) {
      if (generation !== mediaGenerationRef.current) return;
      if (!audioTrackNameRef.current) audioSenderRef.current = null;
      setErrorMessage(failure instanceof Error ? failure.message : "Could not start your microphone.");
    }
  }, [acquireLocalMicrophone, apiFetch, runSfuNegotiation]);

  // Release mic when demoted back to listener (seamless role switch, zero reconnect!)
  const disableMicrophone = useCallback(() => {
    mediaGenerationRef.current += 1;
    if (localSourceNodeRef.current) {
      try { localSourceNodeRef.current.disconnect(); } catch {}
      localSourceNodeRef.current = null;
    }
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        try { track.stop(); } catch {}
      }
      localStreamRef.current = null;
    }
    const pc = pcRef.current;
    if (pc) {
      for (const sender of pc.getSenders()) {
        if (sender.track?.kind === "audio") {
          void sender.replaceTrack(null).catch(() => {});
        }
      }
    }
  }, []);

  // Subscribe to a remote speaker's Cloudflare Realtime SFU track
  const subscribeToSfuTrack = useCallback((
    stationId: string,
    remoteSessionId: string,
    trackName: string,
  ) => {
    const key = `${remoteSessionId}:${trackName}`;
    if (subscribedTracksRef.current.has(key) || queuedSubscriptionsRef.current.has(key)) return Promise.resolve();
    queuedSubscriptionsRef.current.add(key);

    const generation = mediaGenerationRef.current;
    const operation = runSfuNegotiation(async () => {
      const pc = pcRef.current;
      const localSessionId = sfuSessionIdRef.current;
      if (!pc || sfuModeRef.current !== "cloudflare-sfu" || !localSessionId || generation !== mediaGenerationRef.current) {
        queuedSubscriptionsRef.current.delete(key);
        return;
      }
      subscribedTracksRef.current.add(key);
      try {
        let finalFailure: unknown = null;
        for (let attempt = 0; attempt < 4; attempt++) {
          try {
          const res = await apiFetch<{
            requiresImmediateRenegotiation?: boolean;
            sessionDescription?: RTCSessionDescriptionInit;
            tracks?: Array<{ mid?: string; trackName?: string; errorCode?: string; errorDescription?: string }>;
          }>(`/api/radio/stations/${stationId}/sfu-session`, {
            method: "POST",
            body: JSON.stringify({
              action: "tracks",
              sessionId: localSessionId,
              tracks: [{
                location: "remote",
                sessionId: remoteSessionId,
                trackName,
                kind: "audio",
              }],
            }),
          });
          const received = res.tracks?.find(track => track.trackName === trackName) || res.tracks?.[0];
          if (received?.errorCode) throw new Error(received.errorDescription || received.errorCode);
          if (res.sessionDescription) {
            await pc.setRemoteDescription(res.sessionDescription);
            const answer = await pc.createAnswer();
            const munged = mungeOpusDtx(answer.sdp || "");
            await pc.setLocalDescription({ type: "answer", sdp: munged });
            await apiFetch(`/api/radio/stations/${stationId}/sfu-session`, {
              method: "POST",
              body: JSON.stringify({
                action: "renegotiate",
                sessionId: localSessionId,
                sessionDescription: { type: "answer", sdp: munged },
              }),
            });
          }
          finalFailure = null;
          break;
          } catch (failure) {
            finalFailure = failure;
            const message = failure instanceof Error ? failure.message : String(failure);
            const trackNotReady = /(?:not[_\s-]?found.*track|track.*not[_\s-]?found|session.*disconnected)/i.test(message);
            if (!trackNotReady || attempt === 3 || generation !== mediaGenerationRef.current) break;
            // Cloudflare can announce a published track just before its first
            // packets are available. Retry that short race instead of leaving
            // listeners permanently silent after a one-time not-found response.
            await new Promise(resolve => window.setTimeout(resolve, 500 * (2 ** attempt)));
            if (generation !== mediaGenerationRef.current || pcRef.current !== pc) break;
          }
        }
        if (finalFailure) {
          subscribedTracksRef.current.delete(key);
          if (generation === mediaGenerationRef.current) {
            setErrorMessage(finalFailure instanceof Error
              ? finalFailure.message
              : "Could not receive this speaker's audio. Rejoin the broadcast to retry.");
          }
        }
      } finally {
        queuedSubscriptionsRef.current.delete(key);
      }
    });
    return operation;
  }, [apiFetch, runSfuNegotiation]);

  // Initialize Cloudflare Realtime SFU PeerConnection
  const initSfuSession = useCallback(async (stationId: string) => {
    const generation = ++mediaGenerationRef.current;
    pcRef.current?.close();
    sfuSessionIdRef.current = null;
    audioSenderRef.current = null;
    audioTrackNameRef.current = null;
    subscribedTracksRef.current.clear();
    queuedSubscriptionsRef.current.clear();
    negotiationQueueRef.current = Promise.resolve();
    for (const node of remoteSourceNodesRef.current.values()) {
      try { node.disconnect(); } catch {}
    }
    remoteSourceNodesRef.current.clear();
    for (const el of remoteAudioElsRef.current.values()) {
      el.pause();
      el.srcObject = null;
      el.remove();
    }
    remoteAudioElsRef.current.clear();
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: ["stun:stun.cloudflare.com:3478"] }],
      bundlePolicy: "max-bundle",
    });
    pcRef.current = pc;
    if (mediaReconnectTimerRef.current) window.clearTimeout(mediaReconnectTimerRef.current);
    mediaReconnectTimerRef.current = null;
    pc.onconnectionstatechange = () => {
      if (pcRef.current !== pc || intentionalCloseRef.current) return;
      if (pc.connectionState === "connected") {
        if (mediaReconnectTimerRef.current) window.clearTimeout(mediaReconnectTimerRef.current);
        mediaReconnectTimerRef.current = null;
        setConnectionState("live");
      } else if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
        setConnectionState("reconnecting");
        if (!mediaReconnectTimerRef.current) {
          mediaReconnectTimerRef.current = window.setTimeout(() => {
            mediaReconnectTimerRef.current = null;
            if (pcRef.current !== pc || intentionalCloseRef.current || pc.connectionState === "connected") return;
            setErrorMessage("The audio connection dropped. Reconnecting…");
            wsRef.current?.close(1011, "Reconnecting live audio");
          }, pc.connectionState === "failed" ? 0 : 6000);
        }
      }
    };
    pc.ontrack = (ev) => {
      if (ev.track.kind !== "audio") {
        ev.track.stop();
        return;
      }
      ev.transceiver.direction = "recvonly";
      const stream = new MediaStream([ev.track]);
      attachRemoteStream(ev.track.id || stream.id, stream);
    };
    try {
      // Even a listen-only session needs initial transport SDP. Creating an
      // empty SFU session is rejected before any microphone can be published.
      pc.addTransceiver("audio", { direction: "recvonly" });
      const offer = await pc.createOffer();
      const sdp = mungeOpusDtx(offer.sdp || "");
      await pc.setLocalDescription({ type: "offer", sdp });
      const res = await apiFetch<{
        mode: "cloudflare-sfu" | "p2p-fallback";
        sessionId?: string;
        sessionDescription?: RTCSessionDescriptionInit;
      }>(`/api/radio/stations/${stationId}/sfu-session`, {
        method: "POST",
        body: JSON.stringify({ action: "create", sessionDescription: { type: "offer", sdp } }),
      });
      if (generation !== mediaGenerationRef.current) return;
      if (res.mode !== "cloudflare-sfu" || !res.sessionId || !res.sessionDescription) {
        throw new Error("Live media is unavailable. Please try joining again.");
      }
      await pc.setRemoteDescription(res.sessionDescription);
      sfuModeRef.current = res.mode;
      sfuSessionIdRef.current = res.sessionId;
    } catch (failure) {
      if (generation !== mediaGenerationRef.current) return;
      pc.close();
      sfuModeRef.current = "p2p-fallback";
      sfuSessionIdRef.current = null;
      setErrorMessage(failure instanceof Error ? failure.message : "Could not connect live media.");
      setConnectionState("reconnecting");
    }
  }, [apiFetch, attachRemoteStream]);

  // Tear down all media, WebSocket, and SFU connections cleanly
  const cleanupRoom = useCallback(() => {
    intentionalCloseRef.current = true;
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (mediaReconnectTimerRef.current) window.clearTimeout(mediaReconnectTimerRef.current);
    mediaReconnectTimerRef.current = null;
    if (wsRef.current) {
      try { wsRef.current.close(1000, "Left station"); } catch {}
      wsRef.current = null;
    }
    disableMicrophone();
    if (pcRef.current) {
      try { pcRef.current.close(); } catch {}
      pcRef.current = null;
    }
    sfuSessionIdRef.current = null;
    sfuModeRef.current = "p2p-fallback";
    subscribedTracksRef.current.clear();
    queuedSubscriptionsRef.current.clear();
    negotiationQueueRef.current = Promise.resolve();
    audioSenderRef.current = null;
    audioTrackNameRef.current = null;

    for (const node of remoteSourceNodesRef.current.values()) {
      try { node.disconnect(); } catch {}
    }
    remoteSourceNodesRef.current.clear();
    for (const el of remoteAudioElsRef.current.values()) {
      try { el.pause(); el.srcObject = null; el.remove(); } catch {}
    }
    remoteAudioElsRef.current.clear();
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.cancelScheduledValues(audioCtxRef.current.currentTime);
      masterGainRef.current.gain.setValueAtTime(1, audioCtxRef.current.currentTime);
    }

    setFadeWarningSeconds(null);
    setPlaybackBlocked(false);
    setAudioLevels({});
    setHandRaised(false);
    setSpeakers([]);
    setListeners([]);
    setHandRaiseQueue([]);
    setChatMessages([]);
    setUnreadChatCount(0);
    setPinnedTopic(null);
  }, [disableMicrophone]);

  // Connect WebSocket to Durable Object RadioRoomDO
  const connectRoomSocket = useCallback(async (station: RadioStationSummary) => {
    setErrorMessage(null);
    setConnectionState(prev => (prev === "live" ? "reconnecting" : "connecting"));
    intentionalCloseRef.current = false;

    try {
      const ticketRes = await apiFetch<{
        ticket: string;
        wsPath: string;
        usage: RadioUsage;
      }>(`/api/radio/stations/${station.id}/ticket`, { method: "POST" });

      if (ticketRes.usage) setUsage(ticketRes.usage);

      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${proto}//${window.location.host}${ticketRes.wsPath}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      let mediaReady: Promise<void> = Promise.resolve();

      ws.onopen = () => {
        setConnectionState("live");
        mediaReady = initSfuSession(station.id);
      };

      ws.onmessage = async (ev) => {
        let msg: { event?: string; data?: Record<string, unknown> };
        try {
          msg = JSON.parse(String(ev.data || "{}"));
        } catch {
          return;
        }
        const { event, data = {} } = msg;
        if (event === "room:welcome" || event === "room:state" || event === "sfu:track_published" || event === "role:changed") {
          await mediaReady;
          if (wsRef.current !== ws) return;
          if (!sfuSessionIdRef.current) return;
        }

        if (event === "room:welcome") {
          const self = (data.self || {}) as { role?: RadioRole; isMuted?: boolean; handRaised?: boolean };
          const role = self.role || "listener";
          setSelfRole(role);
          selfRoleRef.current = role;
          const muted = Boolean(self.isMuted ?? role === "listener");
          setIsMuted(muted);
          isMutedRef.current = muted;
          setHandRaised(Boolean(self.handRaised));
          if (data.usage) setUsage(data.usage as RadioUsage);
          if (Array.isArray(data.recentMessages)) {
            const incoming = data.recentMessages as RadioChatMessage[];
            setChatMessages(prev => {
              const seen = new Set(incoming.map(m => m.id));
              const merged = [...incoming, ...prev.filter(m => !seen.has(m.id))];
              merged.sort((a, b) => a.sentAt - b.sentAt);
              return merged.slice(-80);
            });
          }
          if ("pinnedTopic" in data) {
            setPinnedTopic((data.pinnedTopic as RadioPinnedTopic | null) ?? null);
          }

          if (role === "host" || role === "speaker") {
            void enableMicrophoneAndPublish(station.id);
          }
          if (role === "host" && station.recordEnabled) {
            startLocalRecording();
          }
          return;
        }

        if (event === "room:state") {
          const nextSpeakers = Array.isArray(data.speakers) ? (data.speakers as RadioSpeaker[]) : [];
          const nextListeners = Array.isArray(data.listeners) ? (data.listeners as RadioListener[]) : [];
          const nextQueue = Array.isArray(data.handRaiseQueue) ? (data.handRaiseQueue as RadioListener[]) : [];
          setSpeakers(nextSpeakers);
          setListeners(nextListeners);
          setHandRaiseQueue(nextQueue);
          setActiveStation(prev => prev ? {
            ...prev,
            speakerCount: nextSpeakers.length,
            listenerCount: Number.isSafeInteger(data.listenerCount) ? Number(data.listenerCount) : nextListeners.length,
            tunedInCount: Number.isSafeInteger(data.totalCount) ? Number(data.totalCount) : nextSpeakers.length + nextListeners.length,
          } : prev);

          // Subscribe to any remote speaker SFU tracks
          const meId = callbacksRef.current.getCurrentUser()?.id;
          for (const spk of nextSpeakers) {
            if (spk.userId === meId || !spk.sfuSessionId) continue;
            if (spk.sfuTrackName) {
              void subscribeToSfuTrack(station.id, spk.sfuSessionId, spk.sfuTrackName);
            }
          }
          return;
        }

        if (event === "sfu:track_published") {
          const sid = String(data.sessionId || "");
          const tn = String(data.trackName || "");
          const userId = String(data.userId || "");
          if (data.kind && data.kind !== "audio") return;
          if (sid && tn && userId !== callbacksRef.current.getCurrentUser()?.id) {
            void subscribeToSfuTrack(station.id, sid, tn);
          }
          return;
        }

        if (event === "role:changed") {
          const nextRole = (data.role as RadioRole) || "listener";
          setSelfRole(nextRole);
          selfRoleRef.current = nextRole;
          const nextMuted = Boolean(data.isMuted ?? nextRole === "listener");
          setIsMuted(nextMuted);
          isMutedRef.current = nextMuted;
          setHandRaised(false);
          if (nextRole === "speaker") {
            callbacksRef.current.onToast?.("You're on stage — mic is live!");
            void enableMicrophoneAndPublish(station.id);
          } else {
            callbacksRef.current.onToast?.("Moved back to the crowd.");
            disableMicrophone();
          }
          return;
        }

        if (event === "host:muted") {
          const nextMuted = Boolean(data.muted);
          setIsMuted(nextMuted);
          isMutedRef.current = nextMuted;
          if (localStreamRef.current) {
            for (const track of localStreamRef.current.getAudioTracks()) {
              track.enabled = !nextMuted;
            }
          }
          if (nextMuted) callbacksRef.current.onToast?.("Host muted your microphone.");
          return;
        }

        if (event === "speaker:request_declined") {
          setHandRaised(false);
          callbacksRef.current.onToast?.("The host declined your request to speak.");
          return;
        }

        if (event === "reaction:burst") {
          const burst: FloatingReaction = {
            id: String(data.id || `${Date.now()}-${Math.random()}`),
            stickerId: String(data.stickerId || "fire"),
            userId: String(data.userId || ""),
            displayName: String(data.displayName || ""),
            x: Number(data.x) || 50,
            sentAt: Number(data.sentAt) || Date.now(),
          };
          setReactions(prev => [...prev.slice(-24), burst]);
          window.setTimeout(() => {
            setReactions(prev => prev.filter(r => r.id !== burst.id));
          }, 2600);
          return;
        }

        if (event === "chat:message") {
          const incoming: RadioChatMessage = {
            id: String(data.id || `${Date.now()}-${Math.random()}`),
            userId: String(data.userId || ""),
            username: String(data.username || "member"),
            displayName: String(data.displayName || "Member"),
            avatar: String(data.avatar || ""),
            role: (data.role as RadioRole) || "listener",
            isVerified: Boolean(data.isVerified),
            text: String(data.text || ""),
            sentAt: Number(data.sentAt) || Date.now(),
          };
          if (!incoming.text) return;
          const meId = callbacksRef.current.getCurrentUser()?.id;
          let added = false;
          setChatMessages(prev => {
            if (prev.some(m => m.id === incoming.id)) return prev;
            added = true;
            return [...prev.slice(-79), incoming];
          });
          if (!chatOpenRef.current && incoming.userId !== meId) {
            setUnreadChatCount(c => (added || incoming.userId !== meId ? Math.min(99, c + 1) : c));
          }
          return;
        }

        if (event === "topic:updated") {
          setPinnedTopic((data.pinnedTopic as RadioPinnedTopic | null) ?? null);
          return;
        }

        if (event === "station:cover") {
          const stationId = String(data.stationId || "");
          const coverUrl = String(data.coverUrl || "");
          if (stationId !== station.id || !coverUrl) return;
          setActiveStation(prev => prev?.id === stationId ? { ...prev, coverUrl } : prev);
          setLiveStations(prev => prev.map(item => item.id === stationId ? { ...item, coverUrl } : item));
          return;
        }

        if (event === "audio:level") {
          const uid = String(data.userId || "");
          const lvl = Number(data.level) || 0;
          if (uid) {
            setAudioLevels(prev => ({ ...prev, [uid]: lvl }));
          }
          return;
        }

        if (event === "usage:tick") {
          const rem = data.remainingSeconds === null ? null : Number(data.remainingSeconds ?? 0);
          setUsage(prev => ({
            ...prev,
            secondsUsed: Number(data.secondsUsed ?? prev.secondsUsed),
            remainingSeconds: rem,
            isVerified: Boolean(data.isVerified),
          }));
          if (!data.isVerified && rem !== null && rem <= 30) {
            setFadeWarningSeconds(rem);
          }
          return;
        }

        if (event === "usage:warning") {
          const rem = Math.max(1, Number(data.remainingSeconds ?? 30));
          setFadeWarningSeconds(rem);
          // Smooth 30-second audio fade-out ramp on master gain
          if (masterGainRef.current && audioCtxRef.current) {
            const now = audioCtxRef.current.currentTime;
            masterGainRef.current.gain.cancelScheduledValues(now);
            masterGainRef.current.gain.setValueAtTime(masterGainRef.current.gain.value, now);
            masterGainRef.current.gain.linearRampToValueAtTime(0.05, now + rem);
          }
          return;
        }

        if (event === "usage:limit_reached") {
          setUsage(prev => ({ ...prev, secondsUsed: prev.limitSeconds, remainingSeconds: 0 }));
          setLimitReachedOpen(true);
          cleanupRoom();
          setActiveStation(null);
          setConnectionState("idle");
          return;
        }

        if (event === "station:ended") {
          callbacksRef.current.onToast?.("This live broadcast has ended.");
          cleanupRoom();
          setActiveStation(null);
          setConnectionState("ended");
          void refreshStations();
          return;
        }

        if (event === "room:error") {
          setErrorMessage(String(data.error || "Unable to complete action."));
        }
      };

      ws.onclose = (ev) => {
        wsRef.current = null;
        if (ev.code === 4029) {
          setLimitReachedOpen(true);
          cleanupRoom();
          setActiveStation(null);
          setConnectionState("idle");
          return;
        }
        if (!intentionalCloseRef.current && activeStationRef.current) {
          cleanupRoom();
          intentionalCloseRef.current = false;
          setConnectionState("reconnecting");
          reconnectTimerRef.current = window.setTimeout(() => {
            if (activeStationRef.current && !intentionalCloseRef.current) {
              void connectRoomSocket(activeStationRef.current);
            }
          }, 2500);
        }
      };
    } catch (err) {
      const e = err as Error & { code?: string; usage?: RadioUsage };
      cleanupRoom();
      setActiveStation(null);
      if (e.usage) setUsage(e.usage);
      if (e.code === "DAILY_AIRTIME_LIMIT") {
        setLimitReachedOpen(true);
        setActiveStation(null);
        setConnectionState("idle");
      } else {
        setErrorMessage(e.message || "Couldn't tune in to this frequency.");
        setConnectionState("idle");
      }
    }
  }, [
    apiFetch,
    cleanupRoom,
    disableMicrophone,
    enableMicrophoneAndPublish,
    initSfuSession,
    refreshStations,
    startLocalRecording,
    subscribeToSfuTrack,
  ]);

  // Smooth 1-second local countdown synced to server 30s heartbeats
  useEffect(() => {
    if (connectionState !== "live" || usage.isVerified) return;
    const id = window.setInterval(() => {
      setUsage(prev => {
        if (prev.isVerified || prev.remainingSeconds === null) return prev;
        const nextRem = Math.max(0, prev.remainingSeconds - 1);
        if (nextRem <= 30 && nextRem > 0) {
          setFadeWarningSeconds(nextRem);
        }
        return {
          ...prev,
          secondsUsed: Math.min(prev.limitSeconds, prev.secondsUsed + 1),
          remainingSeconds: nextRem,
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [connectionState, usage.isVerified]);

  // 60fps Audio Analyser loop -> drives live spectrum visualizer + speaker RMS glow + recording waveform peaks
  useEffect(() => {
    if (connectionState !== "live") return;
    let raf = 0;
    let lastEmit = 0;
    let lastSpeaking: boolean | null = null;
    let lastSample = 0;
    const freqData = new Uint8Array(64);

    const tick = (ts: number) => {
      const analyser = analyserRef.current;
      if (analyser) {
        analyser.getByteFrequencyData(freqData);
        const bars = 36;
        const bins: number[] = new Array(bars);
        let energySum = 0;
        for (let i = 0; i < bars; i++) {
          const v = (freqData[i] || 0) / 255;
          bins[i] = Math.max(0.06, v);
          energySum += v;
        }
        const rms = Math.min(1, energySum / bars * 2.1);

        if (ts - lastSample > 55) {
          lastSample = ts;
          setSpectrumBins(bins);
          const meId = callbacksRef.current.getCurrentUser()?.id;
          if (meId && (selfRoleRef.current === "host" || selfRoleRef.current === "speaker")) {
            const level = isMutedRef.current ? 0 : rms;
            setAudioLevels(prev => ({ ...prev, [meId]: level }));
            const speaking = level > 0.06;
            if (speaking !== lastSpeaking && ts - lastEmit > 1000 && wsRef.current?.readyState === WebSocket.OPEN) {
              lastEmit = ts;
              lastSpeaking = speaking;
              wsRef.current.send(JSON.stringify({ event: "audio:level", data: { level } }));
            }
          }
          if (recorderRef.current?.state === "recording") {
            recordedWaveformRef.current.push(Math.max(0.08, rms));
          }
        }
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [connectionState]);

  // Periodic feed refresh so live ON AIR bar updates smoothly
  useEffect(() => {
    void refreshStations();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshStations();
    }, 60_000);
    return () => window.clearInterval(id);
  }, [refreshStations]);

  useEffect(() => () => cleanupRoom(), [cleanupRoom]);

  const joinStation = useCallback(async (station: RadioStationSummary, force = false) => {
    if (!force && activeStationRef.current?.id === station.id && connectionState === "live") return;
    cleanupRoom();
    ensureAudioGraph();
    setActiveStation(station);
    await connectRoomSocket(station);
  }, [cleanupRoom, connectRoomSocket, connectionState, ensureAudioGraph]);

  const startStation = useCallback(async (input: CreateStationInput) => {
    setErrorMessage(null);
    cleanupRoom();
    setActiveStation(null);
    ensureAudioGraph();
    try {
      const captureGeneration = mediaGenerationRef.current;
      await acquireLocalMicrophone(captureGeneration, true);
      const me = callbacksRef.current.getCurrentUser();
      const res = await apiFetch<{
        station: Omit<RadioStationSummary, "host" | "recordingUrl" | "recordingDurationSec" | "waveform" | "speakerCount" | "listenerCount" | "endedAt">;
        usage: RadioUsage;
      }>("/api/radio/stations", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (res.usage) setUsage(res.usage);

      const fullStation: RadioStationSummary = {
        ...res.station,
        host: {
          id: me?.id || res.station.hostId,
          username: me?.username || "host",
          displayName: me?.displayName || "Host",
          avatar: me?.avatar || "",
        },
        recordingUrl: null,
        recordingDurationSec: 0,
        waveform: [],
        speakerCount: 1,
        listenerCount: 0,
        endedAt: null,
      };
      setActiveStation(fullStation);
      await connectRoomSocket(fullStation);
      void refreshStations();
      return fullStation;
    } catch (err) {
      const e = err as Error & { code?: string; usage?: RadioUsage };
      if (e.usage) setUsage(e.usage);
      if (e.code === "DAILY_AIRTIME_LIMIT") {
        setLimitReachedOpen(true);
      } else {
        setErrorMessage(e.message || "Couldn't start broadcast.");
      }
      return null;
    }
  }, [apiFetch, cleanupRoom, connectRoomSocket, ensureAudioGraph, refreshStations]);

  const leaveStation = useCallback(() => {
    cleanupRoom();
    setActiveStation(null);
    setConnectionState("idle");
    void refreshStations();
  }, [cleanupRoom, refreshStations]);

  const endBroadcast = useCallback(async () => {
    const station = activeStationRef.current;
    if (!station) return;
    let uploadedRecordingUrl: string | null = null;
    let durationSec = Math.max(1, Math.round((Date.now() - station.startedAt) / 1000));
    let waveform: number[] = [];

    if (station.recordEnabled && recorderRef.current) {
      setIsUploadingRecording(true);
      try {
        const rec = await stopLocalRecording();
        durationSec = rec.durationSec;
        waveform = rec.waveform;
        if (rec.blob && rec.blob.size > 0) {
          const contentType = rec.blob.type.split(";")[0] || "audio/webm";
          const presign = await apiFetch<{
            uploadUrl: string;
            recordingUrl: string;
            contentType: string;
          }>(`/api/radio/stations/${station.id}/recording-url`, {
            method: "POST",
            body: JSON.stringify({ contentType, size: rec.blob.size }),
          });
          const putRes = await fetch(presign.uploadUrl, {
            method: "PUT",
            headers: { "content-type": presign.contentType || contentType },
            body: rec.blob,
          });
          if (!putRes.ok) throw new Error("Recording upload failed.");
          uploadedRecordingUrl = presign.recordingUrl;
          callbacksRef.current.onToast?.("Your replay was uploaded. Its sharing setting has not changed.");
        }
      } catch {
        callbacksRef.current.onToast?.("Broadcast ended. Recording could not be uploaded.");
      } finally {
        setIsUploadingRecording(false);
      }
    }

    try {
      await apiFetch(`/api/radio/stations/${station.id}/end`, {
        method: "POST",
        body: JSON.stringify({
          durationSec,
          waveform,
          ...(uploadedRecordingUrl ? { recordingUrl: uploadedRecordingUrl } : {}),
        }),
      });
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : "Could not end this broadcast. Please try again.";
      setErrorMessage(message);
      callbacksRef.current.onToast?.(message);
      return;
    }

    cleanupRoom();
    setActiveStation(null);
    setConnectionState("idle");
    void refreshStations();
  }, [acquireLocalMicrophone, apiFetch, cleanupRoom, ensureAudioGraph, refreshStations, stopLocalRecording]);

  const toggleMute = useCallback(() => {
    if (selfRoleRef.current === "listener") return;
    const next = !isMutedRef.current;
    setIsMuted(next);
    isMutedRef.current = next;
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getAudioTracks()) {
        track.enabled = !next;
      }
    }
    wsRef.current?.send(JSON.stringify({ event: "self:mute", data: { muted: next } }));
  }, []);

  const toggleHandRaise = useCallback(() => {
    if (selfRoleRef.current !== "listener") return;
    const next = !handRaised;
    setHandRaised(next);
    wsRef.current?.send(JSON.stringify({ event: next ? "hand:raise" : "hand:lower" }));
    callbacksRef.current.onToast?.(next ? "Speaker request sent to the host." : "Speaker request canceled.");
  }, [handRaised]);

  const promoteSpeaker = useCallback((userId: string) => {
    wsRef.current?.send(JSON.stringify({ event: "speaker:promote", data: { userId } }));
  }, []);

  const declineSpeakerRequest = useCallback((userId: string) => {
    wsRef.current?.send(JSON.stringify({ event: "speaker:decline_request", data: { userId } }));
  }, []);

  const demoteSpeaker = useCallback((userId: string) => {
    wsRef.current?.send(JSON.stringify({ event: "speaker:demote", data: { userId } }));
  }, []);

  const muteSpeaker = useCallback((userId: string, muted = true) => {
    wsRef.current?.send(JSON.stringify({ event: "speaker:mute", data: { userId, muted } }));
  }, []);

  const sendReaction = useCallback((stickerId: string, sound?: string) => {
    if (!soundEffectsMutedRef.current) {
      playSoundboardEffect(audioCtxRef.current, sound);
    }
    wsRef.current?.send(JSON.stringify({
      event: "reaction:send",
      data: { stickerId, x: 14 + Math.random() * 72 },
    }));
  }, []);

  const sendChatMessage = useCallback((rawText: string) => {
    const text = rawText.replace(/\s+/g, " ").trim().slice(0, 280);
    if (!text) return false;
    if (wsRef.current?.readyState !== WebSocket.OPEN) {
      callbacksRef.current.onToast?.("Live comments are reconnecting. Please try again.");
      return false;
    }
    const clientId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const me = callbacksRef.current.getCurrentUser();
    if (me) {
      const optimistic: RadioChatMessage = {
        id: clientId,
        userId: me.id,
        username: me.username,
        displayName: me.displayName,
        avatar: me.avatar,
        role: selfRoleRef.current,
        isVerified: usage.isVerified,
        text,
        sentAt: Date.now(),
      };
      setChatMessages(prev => [...prev.slice(-79), optimistic]);
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        event: "chat:send",
        data: { text, clientId },
      }));
    }
    return true;
  }, [usage.isVerified]);

  const pinTopic = useCallback((rawText: string) => {
    if (selfRoleRef.current !== "host") return;
    const text = rawText.replace(/\s+/g, " ").trim().slice(0, 180);
    wsRef.current?.send(JSON.stringify({
      event: "topic:pin",
      data: { text },
    }));
  }, []);

  const updateStationCover = useCallback(async (rawCoverUrl: string) => {
    const station = activeStationRef.current;
    if (!station || selfRoleRef.current !== "host") return false;
    const coverUrl = rawCoverUrl.trim().slice(0, 500);
    if (!coverUrl) return false;
    try {
      await apiFetch(`/api/radio/stations/${station.id}/cover`, {
        method: "PATCH",
        body: JSON.stringify({ coverUrl }),
      });
      setActiveStation(prev => prev?.id === station.id ? { ...prev, coverUrl } : prev);
      setLiveStations(prev => prev.map(item => item.id === station.id ? { ...item, coverUrl } : item));
      return true;
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : "Could not update the live cover.";
      callbacksRef.current.onToast?.(message);
      return false;
    }
  }, [apiFetch]);

  return {
    liveStations,
    episodes,
    usage,
    loadingFeed,
    activeStation,
    connectionState,
    selfRole,
    isMuted,
    handRaised,
    speakers,
    listeners,
    listenerCount: activeStation?.listenerCount ?? listeners.length,
    handRaiseQueue,
    audioLevels,
    reactions,
    chatMessages,
    unreadChatCount,
    pinnedTopic,
    soundEffectsMuted,
    setSoundEffectsMuted,
    setChatDrawerVisible,
    fadeWarningSeconds,
    limitReachedOpen,
    setLimitReachedOpen,
    isRecording,
    isUploadingRecording,
    errorMessage,
    playbackBlocked,
    resumePlayback,
    setErrorMessage,
    spectrumBins,
    refreshStations,
    startStation,
    joinStation,
    leaveStation,
    endBroadcast,
    toggleMute,
    toggleHandRaise,
    promoteSpeaker,
    declineSpeakerRequest,
    demoteSpeaker,
    muteSpeaker,
    sendReaction,
    sendChatMessage,
    pinTopic,
    updateStationCover,
  };
}
