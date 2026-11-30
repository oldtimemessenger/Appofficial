import { useCallback, useEffect, useRef, useState } from "react";
import {
  playGhostMagneticSnap,
  playSoundboardPad,
  playStrikeEffect,
  playWalkieChirp,
} from "./pulseAudio";
import type {
  ActivityState,
  AppIconTier,
  BombMode,
  OnlinePeer,
  PulseFriend,
  PulseHostCallbacks,
  PulseSettings,
  PulseStrikeItem,
  RouletteInfo,
  ScribbleLayer,
  ScribbleStroke,
  SnapReaction,
  StrikeType,
  WidgetSnap,
} from "./types";

const DEFAULT_SETTINGS: PulseSettings = {
  walkieLive: true,
  respectDnd: true,
  dndActive: false,
  shareBattery: true,
  batteryPct: null,
  isCharging: false,
  nowPlaying: "",
  activityState: "chilling",
  activeAppIcon: "classic",
};

interface ActiveStrikeOverlay {
  id: string;
  strikeType: StrikeType;
  senderName: string;
}

export function usePulseRealtime(callbacks: PulseHostCallbacks, isOpen: boolean) {
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [settings, setSettings] = useState<PulseSettings>(DEFAULT_SETTINGS);
  const [friends, setFriends] = useState<PulseFriend[]>([]);
  const [snaps, setSnaps] = useState<WidgetSnap[]>([]);
  const [strikes, setStrikes] = useState<PulseStrikeItem[]>([]);
  const [roulette, setRoulette] = useState<RouletteInfo | null>(null);
  const [maxStreak, setMaxStreak] = useState(0);
  const [appIcons, setAppIcons] = useState<AppIconTier[]>([]);
  const [onlinePeers, setOnlinePeers] = useState<OnlinePeer[]>([]);
  const [activeStrike, setActiveStrike] = useState<ActiveStrikeOverlay | null>(null);

  // Walkie-Talkie PTT state
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [incomingTalker, setIncomingTalker] = useState<{ userId: string; displayName: string; level: number } | null>(null);
  const [pttWaveform, setPttWaveform] = useState<number[]>(() => Array.from({ length: 18 }, () => 0.14));
  const [customClipBase64, setCustomClipBase64] = useState<string | null>(null);
  const [recordingCustomClip, setRecordingCustomClip] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const prevCoPresentRef = useRef(0);
  const pttSessionIdRef = useRef<string | null>(null);
  const pttRecorderRef = useRef<MediaRecorder | null>(null);
  const pttStreamRef = useRef<MediaStream | null>(null);
  const pttLevelRafRef = useRef<number | null>(null);
  const pttTargetRef = useRef<string>("");
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const authHeaders = useCallback((): Record<string, string> => {
    const token = callbacks.getAuthToken();
    return token ? { authorization: `Bearer ${token}` } : {};
  }, [callbacks]);

  const fetchBootstrap = useCallback(async () => {
    const token = callbacks.getAuthToken();
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch("/api/pulse/bootstrap", { headers: authHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.friends)) setFriends(data.friends);
      if (Array.isArray(data.snaps)) setSnaps(data.snaps);
      if (Array.isArray(data.strikes)) setStrikes(data.strikes);
      if (data.roulette) setRoulette(data.roulette);
      if (typeof data.maxStreak === "number") setMaxStreak(data.maxStreak);
      if (Array.isArray(data.appIcons)) setAppIcons(data.appIcons);
    } catch {}
    finally {
      setLoading(false);
    }
  }, [authHeaders, callbacks]);

  const triggerLocalStrikeOverlay = useCallback((strikeType: StrikeType, senderName: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    playStrikeEffect(strikeType);
    setActiveStrike({ id, strikeType, senderName });
    window.setTimeout(() => {
      setActiveStrike(prev => (prev?.id === id ? null : prev));
    }, 1500);
  }, []);

  // Connect WebSocket to PulsePresenceDO / local PulsePresenceCore
  useEffect(() => {
    if (!isOpen) return;
    const token = callbacks.getAuthToken();
    if (!token) return;
    let cancelled = false;

    const connect = async () => {
      try {
        const res = await fetch("/api/pulse/ws-ticket", {
          method: "POST",
          headers: authHeaders(),
        });
        if (!res.ok || cancelled) return;
        const { wsPath } = (await res.json()) as { wsPath?: string };
        if (!wsPath || cancelled) return;

        const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
        const ws = new WebSocket(`${proto}//${window.location.host}${wsPath}`);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!cancelled) setConnected(true);
        };

        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(String(evt.data)) as { event?: string; data?: Record<string, unknown> };
            if (!msg.event || !msg.data) return;

            if (msg.event === "pulse:presence") {
              const online = Array.isArray(msg.data.online) ? (msg.data.online as OnlinePeer[]) : [];
              setOnlinePeers(online);
              const meId = callbacks.getCurrentUser()?.id;
              const others = online.filter(p => p.userId !== meId).length;
              if (others > 0 && prevCoPresentRef.current === 0) {
                playGhostMagneticSnap();
              }
              prevCoPresentRef.current = others;
              return;
            }

            if (msg.event === "widget:snap-beamed") {
              const snap = msg.data as unknown as WidgetSnap;
              setSnaps(prev => (prev.some(s => s.id === snap.id) ? prev : [snap, ...prev]));
              if (snap.rouletteDate) {
                setRoulette(prev => prev ? {
                  ...prev,
                  hasReplied: prev.hasReplied || snap.senderId === callbacks.getCurrentUser()?.id,
                  collage: prev.collage.some(s => s.id === snap.id) ? prev.collage : [snap, ...prev.collage],
                } : prev);
              }
              return;
            }

            if (msg.event === "widget:snap-reacted") {
              const snapId = String(msg.data.snapId || "");
              const reactions = Array.isArray(msg.data.reactions) ? (msg.data.reactions as SnapReaction[]) : [];
              setSnaps(prev => prev.map(s => (s.id === snapId ? { ...s, reactions } : s)));
              return;
            }

            if (msg.event === "widget:snap-scribbled") {
              const snapId = String(msg.data.snapId || "");
              const scribbles = Array.isArray(msg.data.scribbles) ? (msg.data.scribbles as ScribbleLayer[]) : [];
              setSnaps(prev => prev.map(s => (s.id === snapId ? { ...s, scribbles } : s)));
              return;
            }

            if (msg.event === "snap:screenshot") {
              const viewerName = String(msg.data.viewerName || "A friend");
              callbacks.onToast?.(`Screenshot alert: ${viewerName} captured your Bomb Snap.`);
              return;
            }

            if (msg.event === "strike:received") {
              const data = msg.data;
              const strikeType = data.strikeType as StrikeType;
              const sender = data.sender as { userId: string; displayName: string };
              triggerLocalStrikeOverlay(strikeType, sender?.displayName || "Friend");
              setStrikes(prev => [
                {
                  id: String(data.id || Date.now()),
                  senderId: sender?.userId || "",
                  recipientId: String(data.recipientId || ""),
                  senderName: sender?.displayName || "Friend",
                  strikeType,
                  createdAt: Number(data.createdAt || Date.now()),
                },
                ...prev.slice(0, 19),
              ]);
              return;
            }

            if (msg.event === "ptt:started") {
              pttSessionIdRef.current = String(msg.data.sessionId || "");
              return;
            }

            if (msg.event === "ptt:blocked") {
              const reason = String(msg.data.reason || "muted");
              const reasonLabel = reason === "dnd"
                ? "Friend has Focus / DND active."
                : reason === "permission"
                  ? "Walkie-Talkie is turned off for you by this friend."
                  : "Friend's Walkie-Talkie is currently muted.";
              callbacks.onToast?.(reasonLabel);
              return;
            }

            if (msg.event === "ptt:incoming-start") {
              const sender = msg.data.sender as { userId: string; displayName: string };
              if (settingsRef.current.walkieLive && !(settingsRef.current.respectDnd && settingsRef.current.dndActive)) {
                playWalkieChirp("start");
                setIncomingTalker({ userId: sender.userId, displayName: sender.displayName, level: 0.4 });
              }
              return;
            }

            if (msg.event === "ptt:chunk") {
              if (!settingsRef.current.walkieLive || (settingsRef.current.respectDnd && settingsRef.current.dndActive)) {
                return;
              }
              const senderId = String(msg.data.senderId || "");
              const senderName = String(msg.data.senderName || "Friend");
              const audioBase64 = String(msg.data.audioBase64 || "");
              const mimeType = String(msg.data.mimeType || "audio/webm");
              const level = Number(msg.data.level || 0.5);
              setIncomingTalker({ userId: senderId, displayName: senderName, level });
              if (audioBase64) {
                const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
                void audio.play().catch(() => {});
              }
              return;
            }

            if (msg.event === "ptt:incoming-stop") {
              playWalkieChirp("stop");
              setIncomingTalker(null);
              return;
            }

            if (msg.event === "soundboard:drop") {
              if (!settingsRef.current.walkieLive || (settingsRef.current.respectDnd && settingsRef.current.dndActive)) {
                return;
              }
              const soundId = String(msg.data.soundId || "airhorn");
              const custom = typeof msg.data.customAudioBase64 === "string" ? msg.data.customAudioBase64 : null;
              const sender = msg.data.sender as { displayName?: string };
              playSoundboardPad(soundId, custom);
              callbacks.onToast?.(`${sender?.displayName || "Friend"} dropped ${soundId.replace("-", " ")}!`);
              return;
            }

            if (msg.event === "ambient:updated") {
              const data = msg.data;
              const uid = String(data.userId || "");
              setFriends(prev => prev.map(f => (f.id === uid ? {
                ...f,
                batteryPct: data.batteryPct as number | null,
                isCharging: Boolean(data.isCharging),
                nowPlaying: String(data.nowPlaying || ""),
                activityState: (data.activityState as ActivityState) || f.activityState,
              } : f)));
            }
          } catch {}
        };

        ws.onclose = () => {
          setConnected(false);
          if (!cancelled) {
            reconnectTimerRef.current = window.setTimeout(connect, 2500);
          }
        };
      } catch {}
    };

    void fetchBootstrap();
    void connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        try { wsRef.current.close(); } catch {}
        wsRef.current = null;
      }
      setConnected(false);
    };
  }, [isOpen, authHeaders, callbacks, fetchBootstrap, triggerLocalStrikeOverlay]);

  // Real device battery reader (Battery Status API where supported)
  useEffect(() => {
    if (!isOpen || !settings.shareBattery) return;
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (name: string, fn: () => void) => void;
        removeEventListener: (name: string, fn: () => void) => void;
      }>;
    };
    if (typeof nav.getBattery !== "function") return;
    let active = true;
    let cleanup: (() => void) | null = null;

    nav.getBattery().then(battery => {
      if (!active) return;
      const syncBattery = () => {
        const pct = Math.round(battery.level * 100);
        setSettings(prev => ({ ...prev, batteryPct: pct, isCharging: battery.charging }));
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({
            type: "ambient:update",
            batteryPct: pct,
            isCharging: battery.charging,
            nowPlaying: settingsRef.current.nowPlaying,
            activityState: settingsRef.current.activityState,
          }));
        }
      };
      syncBattery();
      battery.addEventListener("levelchange", syncBattery);
      battery.addEventListener("chargingchange", syncBattery);
      cleanup = () => {
        battery.removeEventListener("levelchange", syncBattery);
        battery.removeEventListener("chargingchange", syncBattery);
      };
    }).catch(() => {});

    return () => {
      active = false;
      cleanup?.();
    };
  }, [isOpen, settings.shareBattery]);

  const updateSettings = useCallback(async (patch: Partial<PulseSettings>) => {
    setSettings(prev => ({ ...prev, ...patch }));
    try {
      const res = await fetch("/api/pulse/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", ...authHeaders() },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.settings) setSettings(data.settings);
      }
      if (
        wsRef.current?.readyState === WebSocket.OPEN &&
        (patch.nowPlaying !== undefined || patch.activityState !== undefined || patch.batteryPct !== undefined)
      ) {
        wsRef.current.send(JSON.stringify({
          type: "ambient:update",
          batteryPct: patch.batteryPct ?? settingsRef.current.batteryPct,
          isCharging: patch.isCharging ?? settingsRef.current.isCharging,
          nowPlaying: patch.nowPlaying ?? settingsRef.current.nowPlaying,
          activityState: patch.activityState ?? settingsRef.current.activityState,
        }));
      }
    } catch {}
  }, [authHeaders]);

  const updateFriendPermission = useCallback(async (
    friendId: string,
    patch: { canWalkieTalkie?: boolean; showOnWidget?: boolean },
  ) => {
    setFriends(prev => prev.map(f => (f.id === friendId ? { ...f, ...patch } : f)));
    try {
      await fetch(`/api/pulse/permissions/${friendId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json", ...authHeaders() },
        body: JSON.stringify(patch),
      });
    } catch {}
  }, [authHeaders]);

  const beamWidgetSnap = useCallback(async (input: {
    imageDataUrl: string;
    caption: string;
    recipientIds: string[];
    bombMode: BombMode;
    isRoulette?: boolean;
  }) => {
    const res = await fetch("/api/pulse/snaps", {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeaders() },
      body: JSON.stringify(input),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      callbacks.onToast?.(data.error || "Could not beam snap.");
      return null;
    }
    if (data.snap) {
      setSnaps(prev => (prev.some(s => s.id === data.snap.id) ? prev : [data.snap, ...prev]));
      if (input.isRoulette) {
        setRoulette(prev => prev ? {
          ...prev,
          hasReplied: true,
          collage: prev.collage.some(s => s.id === data.snap.id) ? prev.collage : [data.snap, ...prev.collage],
        } : prev);
      }
      callbacks.onToast?.(input.isRoulette ? "Roulette snap added to today's collage." : "Beamed live to friend widgets.");
    }
    return data.snap as WidgetSnap;
  }, [authHeaders, callbacks]);

  const reactToSnap = useCallback(async (snapId: string, emoji: string) => {
    const res = await fetch(`/api/pulse/snaps/${snapId}/react`, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeaders() },
      body: JSON.stringify({ emoji }),
    });
    if (res.ok) {
      const data = await res.json();
      setSnaps(prev => prev.map(s => (s.id === snapId ? { ...s, reactions: data.reactions } : s)));
    }
  }, [authHeaders]);

  const pushScribbleLayer = useCallback(async (snapId: string, strokes: ScribbleStroke[]) => {
    const res = await fetch(`/api/pulse/snaps/${snapId}/scribble`, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeaders() },
      body: JSON.stringify({ strokes }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data.scribbles)) {
      setSnaps(prev => prev.map(s => (s.id === snapId ? { ...s, scribbles: data.scribbles } : s)));
      callbacks.onToast?.("Doodle beamed back onto the widget.");
      return true;
    }
    callbacks.onToast?.(data.error || "Could not save doodle.");
    return false;
  }, [authHeaders, callbacks]);

  const detonateBombSnap = useCallback(async (snapId: string) => {
    setSnaps(prev => prev.map(s => (s.id === snapId ? { ...s, detonated: true, imageUrl: null } : s)));
    await fetch(`/api/pulse/snaps/${snapId}/detonate`, {
      method: "POST",
      headers: authHeaders(),
    }).catch(() => {});
  }, [authHeaders]);

  const reportBombScreenshot = useCallback(async (snapId: string) => {
    await fetch(`/api/pulse/snaps/${snapId}/screenshot`, {
      method: "POST",
      headers: authHeaders(),
    }).catch(() => {});
  }, [authHeaders]);

  const sendHapticStrike = useCallback(async (recipientId: string, strikeType: StrikeType) => {
    const me = callbacks.getCurrentUser();
    // Always let the sender feel the tactile strike preview too
    triggerLocalStrikeOverlay(strikeType, me?.displayName || "You");

    const targetId = recipientId || me?.id || "";
    if (!targetId) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "strike:send", recipientId: targetId, strikeType }));
    } else {
      await fetch("/api/pulse/strikes", {
        method: "POST",
        headers: { "content-type": "application/json", ...authHeaders() },
        body: JSON.stringify({ recipientId: targetId, strikeType }),
      }).catch(() => {});
    }
  }, [authHeaders, callbacks, triggerLocalStrikeOverlay]);

  const startWalkieTalk = useCallback(async (recipientId: string) => {
    if (isTransmitting) return;
    const me = callbacks.getCurrentUser();
    const target = recipientId || me?.id || "";
    pttTargetRef.current = target;
    setIsTransmitting(true);
    playWalkieChirp("start");

    if (wsRef.current?.readyState === WebSocket.OPEN && target) {
      wsRef.current.send(JSON.stringify({ type: "ptt:start", recipientId: target }));
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      pttStreamRef.current = stream;

      // Live mic waveform analyzer
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor) {
        const ctx = new Ctor();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        const src = ctx.createMediaStreamSource(stream);
        src.connect(analyser);
        const bins = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(bins);
          setPttWaveform(Array.from({ length: 18 }, (_, i) => Math.max(0.12, (bins[i] || 0) / 255)));
          pttLevelRafRef.current = requestAnimationFrame(tick);
        };
        tick();
      }

      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32_000 }) : new MediaRecorder(stream);
      pttRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (!ev.data || ev.data.size === 0) return;
        const reader = new FileReader();
        reader.onloadend = () => {
          const raw = String(reader.result || "");
          const comma = raw.indexOf(",");
          const base64 = comma >= 0 ? raw.slice(comma + 1) : "";
          if (base64 && wsRef.current?.readyState === WebSocket.OPEN && pttTargetRef.current) {
            wsRef.current.send(JSON.stringify({
              type: "ptt:chunk",
              recipientId: pttTargetRef.current,
              audioBase64: base64,
              mimeType: ev.data.type || mime || "audio/webm",
              level: 0.72,
            }));
          }
        };
        reader.readAsDataURL(ev.data);
      };
      recorder.start(320); // sub-500ms streaming chunk cadence
    } catch {
      callbacks.onToast?.("Allow microphone access to stream Walkie-Talkie voice.");
      setIsTransmitting(false);
    }
  }, [callbacks, isTransmitting]);

  const stopWalkieTalk = useCallback(() => {
    if (!isTransmitting) return;
    setIsTransmitting(false);
    playWalkieChirp("stop");
    if (pttLevelRafRef.current) {
      cancelAnimationFrame(pttLevelRafRef.current);
      pttLevelRafRef.current = null;
    }
    setPttWaveform(Array.from({ length: 18 }, () => 0.14));
    try {
      if (pttRecorderRef.current && pttRecorderRef.current.state !== "inactive") {
        pttRecorderRef.current.stop();
      }
    } catch {}
    pttRecorderRef.current = null;
    for (const track of pttStreamRef.current?.getTracks() || []) track.stop();
    pttStreamRef.current = null;

    if (wsRef.current?.readyState === WebSocket.OPEN && pttTargetRef.current) {
      wsRef.current.send(JSON.stringify({
        type: "ptt:stop",
        recipientId: pttTargetRef.current,
        sessionId: pttSessionIdRef.current || "",
      }));
    }
    pttSessionIdRef.current = null;
  }, [isTransmitting]);

  const fireSoundboardDrop = useCallback((recipientId: string, soundId: string) => {
    playSoundboardPad(soundId, customClipBase64);
    if (wsRef.current?.readyState === WebSocket.OPEN && recipientId) {
      wsRef.current.send(JSON.stringify({
        type: "soundboard:drop",
        recipientId,
        soundId,
        customAudioBase64: soundId === "custom-clip" ? customClipBase64 : null,
      }));
    }
  }, [customClipBase64]);

  const recordCustomSoundboardClip = useCallback(async () => {
    if (recordingCustomClip) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      setRecordingCustomClip(true);
      rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      rec.onstop = () => {
        for (const t of stream.getTracks()) t.stop();
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = String(reader.result || "");
          const comma = dataUrl.indexOf(",");
          setCustomClipBase64(comma >= 0 ? dataUrl.slice(comma + 1) : null);
          setRecordingCustomClip(false);
          callbacks.onToast?.("3-second inside-joke pad saved.");
        };
        reader.readAsDataURL(blob);
      };
      rec.start();
      window.setTimeout(() => {
        if (rec.state !== "inactive") rec.stop();
      }, 3000);
    } catch {
      setRecordingCustomClip(false);
      callbacks.onToast?.("Allow microphone access to record a 3s soundboard clip.");
    }
  }, [callbacks, recordingCustomClip]);

  return {
    loading,
    connected,
    settings,
    friends,
    snaps,
    strikes,
    roulette,
    maxStreak,
    appIcons,
    onlinePeers,
    activeStrike,
    isTransmitting,
    incomingTalker,
    pttWaveform,
    customClipBase64,
    recordingCustomClip,
    fetchBootstrap,
    updateSettings,
    updateFriendPermission,
    beamWidgetSnap,
    reactToSnap,
    pushScribbleLayer,
    detonateBombSnap,
    reportBombScreenshot,
    sendHapticStrike,
    startWalkieTalk,
    stopWalkieTalk,
    fireSoundboardDrop,
    recordCustomSoundboardClip,
  };
}
