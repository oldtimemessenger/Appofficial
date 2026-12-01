import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Captions,
  ChevronDown,
  Crown,
  Disc,
  Flag,
  Globe,
  Hand,
  ImagePlus,
  Info,
  Lock,
  MessageCircle,
  Mic,
  MicOff,
  MoreHorizontal,
  Pin,
  Radio,
  SendHorizontal,
  Share2,
  Smile,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  RADIO_CHAT_QUICK_CHIPS,
  RADIO_COVER_PRESETS,
  RADIO_STICKERS,
  type RecordingVisibility,
  type RadioHostCallbacks,
  type RadioStationSummary,
  type StationVisibility,
} from "./types";
import { RadioEpisodeCard } from "./RadioEpisodeCard";
import { useLiveRadio } from "./useLiveRadio";
import "./radio.css";

function formatChatTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return "now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function formatClock(totalSeconds: number | null): string {
  if (totalSeconds === null) return "Unlimited";
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function initialsOf(name: string): string {
  const parts = String(name || "?").trim().split(/\s+/);
  return (parts[0]?.[0] || "?").toUpperCase();
}

function resolveRadioCoverSrc(url?: string | null): string {
  const raw = url || RADIO_COVER_PRESETS[0].url;
  return raw === "/radio-covers/midnight-fm.jpg" ? "/radio-covers/midnight-fm.jpg?v=2" : raw;
}

interface RadioAppProps {
  callbacks: RadioHostCallbacks;
  showBar?: boolean;
  barPortalTarget?: HTMLElement | null;
  openComposerTrigger?: number;
  inStoriesPage?: boolean;
  screenKey?: string;
}

/**
 * Full Live Radio & Audio Story Experience:
 * - Stories-only ON AIR Frequency Bar (with Friends/Public dial)
 * - Go On Air Modal (Privacy toggle, Cover art, Record Broadcast toggle)
 * - Full-Screen Dark-Mode Live Radio Deck (4-speaker stage, uncapped crowd,
 *   live frequency visualizer, floating sticker reactions, 18-min countdown)
 * - Compact playback stays inside Stories while active audio survives route changes
 * - Recorded episode cards stay inside Stories
 */
export function RadioApp({
  callbacks,
  showBar = true,
  barPortalTarget,
  openComposerTrigger = 0,
  inStoriesPage = false,
  screenKey = "",
}: RadioAppProps) {
  const radio = useLiveRadio(callbacks);
  const [dialFilter, setDialFilter] = useState<"all" | StationVisibility>("all");
  const [composerOpen, setComposerOpen] = useState(false);
  const [deckMinimized, setDeckMinimized] = useState(false);
  const [stickerTrayOpen, setStickerTrayOpen] = useState(false);
  const [crowdDrawerOpen, setCrowdDrawerOpen] = useState(false);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [infoSheet, setInfoSheet] = useState<null | "recording" | "about">(null);
  const [topicEditorOpen, setTopicEditorOpen] = useState(false);
  const [topicDraft, setTopicDraft] = useState("");
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [liveCaptionText, setLiveCaptionText] = useState("");
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const speechRecRef = useRef<{ stop?: () => void } | null>(null);
  const pendingAvatarStationIdRef = useRef("");
  const previousScreenKeyRef = useRef(screenKey);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("oldtime-radio-live-stations", {
      detail: { stations: radio.liveStations },
    }));
  }, [radio.liveStations]);

  useEffect(() => {
    const joinPendingAvatarStation = () => {
      const stationId = pendingAvatarStationIdRef.current;
      if (!stationId) return;
      const station = radio.liveStations.find(item => item.id === stationId);
      if (!station) return;
      pendingAvatarStationIdRef.current = "";
      setComposerOpen(false);
      setDeckMinimized(false);
      void radio.joinStation(station);
    };
    joinPendingAvatarStation();
  }, [radio.liveStations, radio.joinStation]);

  useEffect(() => {
    const onOpenStation = (event: Event) => {
      const stationId = String((event as CustomEvent<{ stationId?: string }>).detail?.stationId || "");
      if (!stationId) return;
      const station = radio.liveStations.find(item => item.id === stationId);
      if (!station) {
        pendingAvatarStationIdRef.current = stationId;
        void radio.refreshStations();
        return;
      }
      pendingAvatarStationIdRef.current = "";
      setComposerOpen(false);
      setDeckMinimized(false);
      void radio.joinStation(station);
    };
    window.addEventListener("oldtime-radio-open-station", onOpenStation);
    return () => window.removeEventListener("oldtime-radio-open-station", onOpenStation);
  }, [radio.liveStations, radio.joinStation, radio.refreshStations]);

  useEffect(() => {
    if (previousScreenKeyRef.current !== screenKey && !inStoriesPage && radio.activeStation) {
      setDeckMinimized(true);
    }
    previousScreenKeyRef.current = screenKey;
  }, [screenKey, inStoriesPage, radio.activeStation]);

  useEffect(() => {
    radio.setChatDrawerVisible(chatDrawerOpen && !deckMinimized && Boolean(radio.activeStation));
  }, [chatDrawerOpen, deckMinimized, radio]);

  useEffect(() => {
    if (!chatDrawerOpen) return;
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chatDrawerOpen, radio.chatMessages.length]);

  useEffect(() => {
    if (!radio.activeStation) {
      setChatDrawerOpen(false);
      setCrowdDrawerOpen(false);
      setStickerTrayOpen(false);
      setMoreMenuOpen(false);
      setInfoSheet(null);
      setTopicEditorOpen(false);
      setCaptionsEnabled(false);
      setLiveCaptionText("");
    }
  }, [radio.activeStation]);

  // Optional browser-native Live Captions (Web Speech API)
  useEffect(() => {
    if (!captionsEnabled || !radio.activeStation) {
      try { speechRecRef.current?.stop?.(); } catch {}
      speechRecRef.current = null;
      if (!captionsEnabled) setLiveCaptionText("");
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((e: { results: ArrayLike<{ 0?: { transcript?: string } }> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((e: { results: ArrayLike<{ 0?: { transcript?: string } }> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      callbacks.onToast?.("Live captions aren't supported in this browser.");
      setCaptionsEnabled(false);
      return;
    }
    let active = true;
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || "en-US";
    rec.onresult = (ev) => {
      const len = ev.results.length;
      if (!len) return;
      const latest = ev.results[len - 1]?.[0]?.transcript || "";
      if (latest.trim()) setLiveCaptionText(latest.trim().slice(-140));
    };
    rec.onerror = () => {
      if (active) setLiveCaptionText("Listening for speech…");
    };
    rec.onend = () => {
      if (active) {
        try { rec.start(); } catch {}
      }
    };
    speechRecRef.current = rec;
    setLiveCaptionText("Captions active — listening…");
    try { rec.start(); } catch {}
    return () => {
      active = false;
      try { rec.stop(); } catch {}
      speechRecRef.current = null;
    };
  }, [captionsEnabled, radio.activeStation, callbacks]);

  useEffect(() => {
    if (openComposerTrigger > 0) {
      if (radio.activeStation) {
        setDeckMinimized(false);
      } else {
        setComposerOpen(true);
      }
    }
  }, [openComposerTrigger]);

  // Go On Air composer fields
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<StationVisibility>("public");
  const [recordingVisibility, setRecordingVisibility] = useState<RecordingVisibility>("private");
  const [coverUrl, setCoverUrl] = useState<string>(RADIO_COVER_PRESETS[0].url);
  const [customCoverUrl, setCustomCoverUrl] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const [recordEnabled, setRecordEnabled] = useState(true);
  const [starting, setStarting] = useState(false);

  const handlePickCustomCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    setUploadingCover(true);
    try {
      const bitmapUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not read selected cover image."));
        el.src = bitmapUrl;
      });
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((img.naturalWidth || 640) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || 640) * scale));
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(bitmapUrl);
      const imageDataUrl = canvas.toDataURL("image/jpeg", 0.86);

      const token = callbacks.getAuthToken();
      const res = await fetch("/api/radio/covers", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ imageDataUrl }),
      });
      const data = (await res.json().catch(() => ({}))) as { coverUrl?: string; error?: string };
      if (!res.ok || !data.coverUrl) {
        throw new Error(data.error || "Could not upload custom cover.");
      }
      setCustomCoverUrl(data.coverUrl);
      setCoverUrl(data.coverUrl);
    } catch (err) {
      callbacks.onToast?.(err instanceof Error ? err.message : "Could not upload cover art.");
    } finally {
      setUploadingCover(false);
    }
  };

  const currentUser = callbacks.getCurrentUser();
  const isHost = radio.selfRole === "host";
  const isSpeaker = radio.selfRole === "host" || radio.selfRole === "speaker";

  const filteredLive = useMemo(() => {
    if (dialFilter === "all") return radio.liveStations;
    if (dialFilter === "friends") {
      return radio.liveStations.filter(s => s.visibility === "friends" || s.visibility === "close-friends");
    }
    return radio.liveStations.filter(s => s.visibility === dialFilter);
  }, [dialFilter, radio.liveStations]);

  const filteredEpisodes = useMemo(() => {
    const list = dialFilter === "all"
      ? radio.episodes
      : dialFilter === "public"
        ? radio.episodes.filter(e => e.recordingVisibility === "public")
        : [];
    return list.slice(0, 3);
  }, [dialFilter, radio.episodes]);

  const handleStartBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || starting) return;
    setStarting(true);
    const created = await radio.startStation({
      title: title.trim(),
      visibility,
      recordingVisibility,
      coverUrl,
      recordEnabled,
    });
    setStarting(false);
    if (created) {
      setComposerOpen(false);
      setDeckMinimized(false);
      setTitle("");
      setRecordingVisibility("private");
    }
  };

  const handleOpenStation = (station: RadioStationSummary) => {
    setDeckMinimized(false);
    void radio.joinStation(station);
  };

  const handleShareStation = useCallback(async () => {
    const station = radio.activeStation;
    if (!station) return;
    const shareUrl = `${window.location.origin}/?radio=${encodeURIComponent(station.id)}`;
    const shareText = `Tune in live to "${station.title}" on Oldtime On Air`;
    setMoreMenuOpen(false);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: station.title, text: shareText, url: shareUrl });
        return;
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(`${shareText} — ${shareUrl}`);
      callbacks.onToast?.("Station invite link copied");
    } catch {
      callbacks.onToast?.("Share this frequency with friends on Oldtime");
    }
  }, [radio.activeStation, callbacks]);

  const handleSendChat = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!chatInput.trim()) return;
    if (radio.sendChatMessage(chatInput)) {
      setChatInput("");
    }
  };

  const handleSubmitTopic = (e: React.FormEvent) => {
    e.preventDefault();
    radio.pinTopic(topicDraft);
    setTopicEditorOpen(false);
    callbacks.onToast?.(topicDraft.trim() ? "Live topic pinned" : "Pinned topic cleared");
  };

  const visibleCrowdGrid = radio.listeners.slice(0, 8);
  const extraListenersCount = Math.max(0, radio.listenerCount - visibleCrowdGrid.length);

  const stageSlots = radio.speakers.slice(0, 4);

  const frequencyBarNode = (
    <section className="ot-radio-section" aria-label="Audio stories and live radio">
      <div className="ot-radio-bar-head">
            <div className="ot-radio-bar-title-group">
              <span className="ot-radio-bar-title">On Air</span>
              <span className="ot-radio-bar-meta">
                {radio.usage.isVerified
                  ? "Unlimited air time"
                  : `${formatClock(radio.usage.remainingSeconds)} left today`}
              </span>
            </div>

            <div className="ot-radio-dial-filter" role="tablist" aria-label="Filter frequencies">
              {(["all", "friends", "public"] as const).map(mode => (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={dialFilter === mode}
                  className={`ot-radio-dial-btn${dialFilter === mode ? " is-active" : ""}`}
                  onClick={() => setDialFilter(mode)}
                >
                  {mode === "all" ? "All" : mode === "friends" ? "Friends" : "Public"}
                </button>
              ))}
            </div>
          </div>

          <div className="ot-radio-rail" role="list">
            <button
              type="button"
              className="ot-radio-bubble"
              onClick={() => setComposerOpen(true)}
                aria-label="Go live with an audio broadcast"
            >
              <span className="ot-radio-ring-wrap">
                <span className="ot-radio-go-live-circle">
                  <Radio size={24} strokeWidth={2.1} />
                </span>
              </span>
              <span className="ot-radio-bubble-title">Go live</span>
              <span className="ot-radio-bubble-sub">Audio broadcast</span>
            </button>

            {filteredLive.map(station => (
              <button
                key={station.id}
                type="button"
                className="ot-radio-bubble"
                onClick={() => handleOpenStation(station)}
                aria-label={`Tune in to ${station.title} hosted by ${station.host.displayName}, ${station.tunedInCount} tuned in`}
              >
                <span className="ot-radio-ring-wrap">
                  <span className="ot-radio-ring-live" aria-hidden="true" />
                  <span className="ot-radio-ring-inner">
                    {station.host.avatar ? (
                      <img src={station.host.avatar} alt={station.host.displayName} referrerPolicy="no-referrer" />
                    ) : (
                      <img src={resolveRadioCoverSrc(station.coverUrl)} alt={station.title} referrerPolicy="no-referrer" />
                    )}
                  </span>
                  <span className="ot-radio-corner-mic" aria-hidden="true">
                    <Mic size={10} strokeWidth={2.5} />
                  </span>
                  <span className="ot-radio-onair-tag">
                    <span className="ot-radio-mini-eq" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    ON AIR
                  </span>
                </span>
                <span className="ot-radio-bubble-title" title={station.title}>{station.host.displayName}</span>
                <span className="ot-radio-bubble-sub">
                  <span className="ot-radio-live-dot" aria-hidden="true" />
                  {station.tunedInCount} listening
                </span>
              </button>
            ))}
          </div>

      {filteredEpisodes.length > 0 && (
        <div className="ot-radio-episodes-strip" aria-label="Recorded episodes">
          <div className="ot-radio-episodes-head">
            <strong>Recorded episodes</strong>
            <span>Swipe to listen</span>
          </div>
          <div className="ot-radio-episodes-track" role="list" aria-label="Swipe through recorded episodes">
            {filteredEpisodes.map(ep => (
              <RadioEpisodeCard
                key={ep.id}
                episode={ep}
                callbacks={callbacks}
                onChanged={() => { void radio.refreshStations(); }}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );

  const renderedBar =
    barPortalTarget !== undefined
      ? barPortalTarget
        ? createPortal(frequencyBarNode, barPortalTarget)
        : null
      : showBar
        ? frequencyBarNode
        : null;

  return (
    <>
      {renderedBar}

      {/* Go On Air Studio Composer Modal */}
      {composerOpen && (
        <div
          className="ot-radio-overlay is-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Start Live Radio broadcast"
          onClick={(e) => {
            if (e.target === e.currentTarget) setComposerOpen(false);
          }}
        >
          <form className="ot-radio-composer" onSubmit={handleStartBroadcast}>
            <div className="ot-radio-composer-head">
              <h2>Start an audio live</h2>
              <button
                type="button"
                className="ot-radio-icon-btn"
                onClick={() => setComposerOpen(false)}
                aria-label="Close broadcast setup"
              >
                <X size={18} />
              </button>
            </div>

            <div className="ot-radio-field">
              <label htmlFor="ot-radio-title">Broadcast title</label>
              <input
                id="ot-radio-title"
                className="ot-radio-input"
                type="text"
                maxLength={80}
                placeholder="Late night hot takes, vinyl spin, check-in..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="ot-radio-field">
              <label>Frequency privacy</label>
              <div className="ot-radio-privacy-grid">
                <button
                  type="button"
                  className={`ot-radio-privacy-opt${visibility === "friends" ? " is-selected" : ""}`}
                  onClick={() => setVisibility("friends")}
                  aria-pressed={visibility === "friends"}
                >
                  <strong><Lock size={14} /> Friends & mutuals</strong>
                  <span>Includes your Close Friends</span>
                </button>
                <button
                  type="button"
                  className={`ot-radio-privacy-opt${visibility === "close-friends" ? " is-selected" : ""}`}
                  onClick={() => setVisibility("close-friends")}
                  aria-pressed={visibility === "close-friends"}
                >
                  <strong><Lock size={14} /> Close Friends Only</strong>
                  <span>Only people on your Close Friends list</span>
                </button>
                <button
                  type="button"
                  className={`ot-radio-privacy-opt${visibility === "public" ? " is-selected" : ""}`}
                  onClick={() => setVisibility("public")}
                  aria-pressed={visibility === "public"}
                >
                  <strong><Globe size={14} /> Public Frequency</strong>
                  <span>Open on the discovery dial</span>
                </button>
              </div>
            </div>

            <div className="ot-radio-field">
              <label>Deck cover art</label>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: "none" }}
                onChange={handlePickCustomCover}
              />
              <div className="ot-radio-cover-grid">
                {RADIO_COVER_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`ot-radio-cover-choice${coverUrl === preset.url ? " is-selected" : ""}`}
                    onClick={() => setCoverUrl(preset.url)}
                    aria-label={preset.label}
                  >
                    <img src={resolveRadioCoverSrc(preset.url)} alt={preset.label} referrerPolicy="no-referrer" />
                  </button>
                ))}
                <button
                  type="button"
                  className={`ot-radio-cover-choice ot-radio-cover-custom${customCoverUrl && coverUrl === customCoverUrl ? " is-selected" : ""}`}
                  onClick={() => coverInputRef.current?.click()}
                  disabled={uploadingCover}
                  aria-label="Upload custom station cover art"
                >
                  {customCoverUrl ? (
                    <>
                      <img src={customCoverUrl} alt="Custom cover art" referrerPolicy="no-referrer" />
                      <span className="ot-radio-cover-custom-badge">{uploadingCover ? "..." : "Edit"}</span>
                    </>
                  ) : (
                    <span className="ot-radio-cover-upload-inner">
                      <ImagePlus size={20} strokeWidth={2} />
                      <span>{uploadingCover ? "Uploading..." : "Custom"}</span>
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="ot-radio-toggle-row">
              <div>
                <strong>Record Broadcast</strong>
                <span>Mix all 3 speaker mics locally and post an Episode Card to your feed.</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={recordEnabled}
                className={`ot-radio-switch${recordEnabled ? " is-on" : ""}`}
                onClick={() => setRecordEnabled(v => !v)}
                aria-label="Toggle Record Broadcast"
              />
            </div>

            {recordEnabled && (
              <div className="ot-radio-field">
                <label>Recording audience</label>
                <div className="ot-radio-privacy-grid">
                  <button
                    type="button"
                    className={`ot-radio-privacy-opt${recordingVisibility === "private" ? " is-selected" : ""}`}
                    onClick={() => setRecordingVisibility("private")}
                    aria-pressed={recordingVisibility === "private"}
                  >
                    <strong><Lock size={14} /> Only you</strong>
                    <span>Private unless you choose to share</span>
                  </button>
                  <button
                    type="button"
                    className={`ot-radio-privacy-opt${recordingVisibility === "public" ? " is-selected" : ""}`}
                    onClick={() => setRecordingVisibility("public")}
                    aria-pressed={recordingVisibility === "public"}
                  >
                    <strong><Globe size={14} /> Public episode</strong>
                    <span>Anyone on Oldtime can listen and respond</span>
                  </button>
                </div>
              </div>
            )}

            {radio.errorMessage && (
              <p style={{ color: "#ff8080", fontSize: 12.5, margin: "0 0 12px" }} role="alert">
                {radio.errorMessage}
              </p>
            )}

            <button
              type="submit"
              className="ot-radio-primary-btn"
              disabled={starting || title.trim().length < 2}
            >
              <Radio size={18} />
              {starting ? "Tuning frequency..." : "Start Live Broadcast"}
            </button>
          </form>
        </div>
      )}

      {/* Full-Screen Dark-Mode Live Radio Deck */}
      {radio.activeStation && !deckMinimized && (
        <div className="ot-radio-deck" role="dialog" aria-modal="true" aria-label={radio.activeStation.title}>
          <img
            className="ot-radio-deck-backdrop"
            src={resolveRadioCoverSrc(radio.activeStation.coverUrl)}
            alt=""
            referrerPolicy="no-referrer"
            aria-hidden="true"
          />
          <div className="ot-radio-deck-scrim" aria-hidden="true" />

          {/* Real-Time WebSocket Floating Sticker Reactions */}
          <div className="ot-radio-reactions-layer" aria-hidden="true">
            {radio.reactions.map(r => {
              const def = RADIO_STICKERS.find(s => s.id === r.stickerId);
              return (
                <div
                  key={r.id}
                  className="ot-radio-floating-reaction"
                  style={{ left: `${r.x}%` }}
                >
                  <span className="ot-radio-floating-glyph">{def?.glyph || "🔥"}</span>
                  <span className="ot-radio-floating-label">{def?.label || ""}</span>
                </div>
              );
            })}
          </div>

          <div className="ot-radio-deck-inner">
            {/* Top Bar */}
            <header className="ot-radio-deck-header">
              <button
                type="button"
                className="ot-radio-icon-btn"
                onClick={() => setDeckMinimized(true)}
                aria-label="Minimize radio player"
              >
                <ChevronDown size={20} />
              </button>

              <div className="ot-radio-deck-meta-center">
                <h1 className="ot-radio-deck-station-title">{radio.activeStation.title}</h1>
                <div className="ot-radio-deck-subline">
                  <span className="ot-radio-live-dot" aria-hidden="true" />
                  <span>{radio.connectionState === "reconnecting" ? "Reconnecting…" : "Audio live"}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {radio.activeStation.visibility === "close-friends"
                      ? "Close Friends"
                      : radio.activeStation.visibility === "friends" ? "Friends" : "Public"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{Math.max(1, radio.speakers.length + radio.listenerCount)} listening</span>
                  {(radio.isRecording || radio.activeStation.recordEnabled) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        className="ot-radio-rec-pill"
                        onClick={() => setInfoSheet("recording")}
                        aria-label="Recording information"
                      >
                        <Disc size={11} />
                        REC
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="ot-radio-header-actions">
                <button
                  type="button"
                  className="ot-radio-icon-btn is-compact"
                  onClick={() => void handleShareStation()}
                  aria-label="Share broadcast"
                  title="Share broadcast"
                >
                  <Share2 size={17} />
                </button>

                <div className="ot-radio-more-wrap">
                  <button
                    type="button"
                    className="ot-radio-icon-btn is-compact"
                    onClick={() => setMoreMenuOpen(v => !v)}
                    aria-expanded={moreMenuOpen}
                  aria-label="More broadcast options"
                    title="More options"
                  >
                    <MoreHorizontal size={18} />
                  </button>

                  {moreMenuOpen && (
                    <>
                      <div
                        className="ot-radio-menu-backdrop"
                        onClick={() => setMoreMenuOpen(false)}
                        aria-hidden="true"
                      />
                      <div className="ot-radio-more-menu" role="menu" aria-label="Broadcast options">
                        {isHost && (
                          <button
                            type="button"
                            role="menuitem"
                            className="ot-radio-more-item"
                            onClick={() => {
                              setMoreMenuOpen(false);
                              setTopicDraft(radio.pinnedTopic?.text || "");
                              setTopicEditorOpen(true);
                            }}
                          >
                            <Pin size={16} />
                            <span>{radio.pinnedTopic ? "Edit pinned topic" : "Pin live topic"}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          role="menuitem"
                          className="ot-radio-more-item"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setCaptionsEnabled(v => !v);
                          }}
                        >
                          <Captions size={16} />
                          <span>Live captions</span>
                          <span className={`ot-radio-menu-state${captionsEnabled ? " is-on" : ""}`}>
                            {captionsEnabled ? "On" : "Off"}
                          </span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="ot-radio-more-item"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            radio.setSoundEffectsMuted(v => !v);
                          }}
                        >
                          {radio.soundEffectsMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                          <span>Soundboard FX</span>
                          <span className={`ot-radio-menu-state${!radio.soundEffectsMuted ? " is-on" : ""}`}>
                            {radio.soundEffectsMuted ? "Muted" : "On"}
                          </span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="ot-radio-more-item"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setInfoSheet("recording");
                          }}
                        >
                          <Disc size={16} />
                          <span>Recording &amp; replay</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="ot-radio-more-item"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setInfoSheet("about");
                          }}
                        >
                          <Info size={16} />
                          <span>About On Air</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="ot-radio-more-item"
                          onClick={() => void handleShareStation()}
                        >
                          <Share2 size={16} />
                          <span>Share broadcast</span>
                        </button>
                        {!isHost && (
                          <button
                            type="button"
                            role="menuitem"
                            className="ot-radio-more-item is-danger"
                            onClick={() => {
                              setMoreMenuOpen(false);
                              callbacks.onToast?.("Thanks — our safety team has received your report.");
                            }}
                          >
                            <Flag size={16} />
                            <span>Report broadcast</span>
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {!isHost && (
                  <button
                    type="button"
                    className="ot-radio-header-leave"
                    onClick={radio.leaveStation}
                  >
                    Leave
                  </button>
                )}
              </div>
            </header>

            {/* 18-Minute Daily Air-Time Countdown & 30-Second Smooth Fade-Out Warning */}
            <div className={`ot-radio-airtime-bar${radio.fadeWarningSeconds !== null ? " is-warning" : ""}`}>
              <span>
                {radio.usage.isVerified ? (
                  <>Verified · Unlimited air time</>
                ) : radio.fadeWarningSeconds !== null ? (
                  <>Audio fading out in {radio.fadeWarningSeconds}s — daily limit almost reached</>
                ) : (
                  <>{formatClock(radio.usage.remainingSeconds)} left today</>
                )}
              </span>
              {!radio.usage.isVerified && (
                <button
                  type="button"
                  className="ot-radio-airtime-cta"
                  onClick={() => {
                    setDeckMinimized(true);
                    callbacks.onOpenVerification?.();
                  }}
                >
                  Get Verified
                </button>
              )}
            </div>

            {/* Pinned Topic / Discussion Prompt Strip */}
            {topicEditorOpen && isHost ? (
              <form className="ot-radio-topic-editor" onSubmit={handleSubmitTopic}>
                <input
                  type="text"
                  className="ot-radio-topic-input"
                  maxLength={180}
                  placeholder="Pin a live topic or question for listeners..."
                  value={topicDraft}
                  onChange={(e) => setTopicDraft(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="ot-radio-mini-action is-accent">Pin</button>
                <button
                  type="button"
                  className="ot-radio-mini-action"
                  onClick={() => setTopicEditorOpen(false)}
                >
                  Cancel
                </button>
              </form>
            ) : radio.pinnedTopic ? (
              <div className="ot-radio-topic-card">
                <span className="ot-radio-topic-icon" aria-hidden="true"><Pin size={14} /></span>
                <div className="ot-radio-topic-copy">
                  <span className="ot-radio-topic-label">Pinned topic · {radio.pinnedTopic.pinnedBy}</span>
                  <p className="ot-radio-topic-text">{radio.pinnedTopic.text}</p>
                </div>
                {isHost && (
                  <div className="ot-radio-topic-controls">
                    <button
                      type="button"
                      className="ot-radio-mini-action"
                      onClick={() => {
                        setTopicDraft(radio.pinnedTopic?.text || "");
                        setTopicEditorOpen(true);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="ot-radio-mini-action"
                      onClick={() => radio.pinTopic("")}
                      aria-label="Clear pinned topic"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
              </div>
            ) : isHost ? (
              <button
                type="button"
                className="ot-radio-topic-add"
                onClick={() => {
                  setTopicDraft("");
                  setTopicEditorOpen(true);
                }}
              >
                <Pin size={13} />
                <span>Pin a topic or prompt for listeners</span>
              </button>
            ) : null}

            {radio.errorMessage && (
              <p style={{ color: "#ff8585", fontSize: 12.5, textAlign: "center", margin: "4px 0" }} role="alert">
                {radio.errorMessage}
                <button type="button" className="ot-radio-mini-action"
                  onClick={() => radio.activeStation && void radio.joinStation(radio.activeStation, true)}>
                  Retry audio
                </button>
              </p>
            )}
            {radio.playbackBlocked && (
              <button type="button" className="ot-radio-mini-action" onClick={() => void radio.resumePlayback()}>
                Tap to hear live audio
              </button>
            )}

            {/* Live WebRTC Frequency Visualizer */}
            <div className="ot-radio-visualizer-wrap" aria-hidden="true">
              {radio.spectrumBins.map((amp, i) => (
                <span
                  key={i}
                  className="ot-radio-vis-bar"
                  style={{
                    height: "100%",
                    transform: `scaleY(${Math.max(0.1, Math.min(1, amp))})`,
                    opacity: 0.35 + amp * 0.65,
                  }}
                />
              ))}
            </div>

            {/* Comments remain visible while everyone listens; use the same live send behavior as the chat sheet. */}
            <section className="ot-radio-live-chat" aria-label="Live broadcast comments">
              <div className="ot-radio-live-chat-heading">
                <span><MessageCircle size={14} /> Live comments</span>
                <span className="ot-radio-live-chat-count">{radio.chatMessages.length}</span>
              </div>
              <div className="ot-radio-live-comments" aria-live="polite" aria-relevant="additions text">
                {radio.chatMessages.length ? (
                  radio.chatMessages.slice(-3).map(msg => (
                    <div className="ot-radio-live-comment" key={msg.id}>
                      <strong>{msg.displayName}</strong>
                      <span>{msg.text}</span>
                    </div>
                  ))
                ) : (
                  <p className="ot-radio-live-chat-empty">Say hello — comments appear here for everyone listening.</p>
                )}
              </div>
              <form className="ot-radio-live-chat-composer" onSubmit={handleSendChat}>
                <input
                  type="text"
                  maxLength={280}
                  placeholder="Add a comment…"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  aria-label="Write a live broadcast comment"
                />
                <button type="submit" disabled={!chatInput.trim()} aria-label="Send comment">
                  <SendHorizontal size={17} />
                </button>
              </form>
              <div className="ot-radio-live-reactions" role="group" aria-label="Send a live reaction">
                {RADIO_STICKERS.filter(st => ["fire", "clap", "100", "mic-drop"].includes(st.id)).map(st => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => radio.sendReaction(st.id, st.sound)}
                    aria-label={`Send ${st.label} reaction`}
                    title={st.label}
                  >
                    <span aria-hidden="true">{st.glyph}</span>
                    <span>{st.label}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Stage + Crowd Grid */}
            <div className="ot-radio-stage">
              <div className="ot-radio-stage-heading">
                <span>On the mic</span>
                <span>{radio.speakers.length}/4 stage spots</span>
              </div>
              <div className="ot-radio-stage-grid">
                {stageSlots.map(spk => {
                  const level = radio.audioLevels[spk.userId] || 0;
                  const speaking = !spk.isMuted && level > 0.07;
                  return (
                    <div
                      key={spk.userId}
                      className={`ot-radio-speaker-card${spk.role === "host" ? " is-host" : ""}${speaking ? " is-speaking" : ""}`}
                    >
                      <div
                        className="ot-radio-speaker-media"
                        style={{ transform: speaking ? `scale(${1 + Math.min(0.08, level * 0.14)})` : "scale(1)" }}
                      >
                          <div className="ot-radio-speaker-avatar-ring">
                            {spk.avatar ? (
                              <img src={spk.avatar} alt={spk.displayName} referrerPolicy="no-referrer" />
                            ) : (
                              <span className="ot-radio-avatar-fallback">{initialsOf(spk.displayName)}</span>
                            )}
                          </div>
                        <span className={`ot-radio-mic-badge${spk.isMuted ? " is-muted" : " is-live"}`}>
                          {spk.isMuted ? <MicOff size={12} /> : <Mic size={12} />}
                        </span>
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div className="ot-radio-speaker-name">{spk.displayName}</div>
                        <div className="ot-radio-speaker-role">
                          {speaking && (
                            <span className="ot-radio-speaking-eq" aria-hidden="true">
                              <span /><span /><span />
                            </span>
                          )}
                          {spk.role === "host" ? "Host" : "Speaker"}
                          {speaking ? " · Speaking" : spk.isMuted ? " · Muted" : ""}
                        </div>

                        {isHost && spk.role !== "host" && (
                          <div className="ot-radio-speaker-actions">
                            <button
                              type="button"
                              className="ot-radio-mini-action"
                              onClick={() => radio.muteSpeaker(spk.userId, !spk.isMuted)}
                            >
                              {spk.isMuted ? "Unmute" : "Mute"}
                            </button>
                            <button
                              type="button"
                              className="ot-radio-mini-action"
                              onClick={() => radio.demoteSpeaker(spk.userId)}
                            >
                              Move off
                            </button>
                          </div>
                        )}
                        {!isHost && spk.userId === currentUser?.id && spk.role === "speaker" && (
                          <div className="ot-radio-speaker-actions">
                            <button
                              type="button"
                              className="ot-radio-mini-action"
                              onClick={() => radio.demoteSpeaker(spk.userId)}
                            >
                              Step down
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {isHost && radio.handRaiseQueue.length > 0 && (
                <section className="ot-radio-speaker-requests" aria-label="Requests to speak">
                  <div className="ot-radio-speaker-requests-head">
                    <strong>Speaker requests</strong>
                    <span>{radio.handRaiseQueue.length} waiting · Your call</span>
                  </div>
                  {radio.handRaiseQueue.map(request => (
                    <div className="ot-radio-speaker-request" key={request.userId}>
                      <span className="ot-radio-speaker-request-name">
                        {request.avatar ? (
                          <img src={request.avatar} alt="" referrerPolicy="no-referrer" />
                        ) : (
                          <span className="ot-radio-speaker-request-initial">{initialsOf(request.displayName)}</span>
                        )}
                        <span>{request.displayName}</span>
                      </span>
                      <span className="ot-radio-speaker-request-actions">
                        <button
                          type="button"
                          className="ot-radio-mini-action is-accent"
                          disabled={radio.speakers.length >= 4}
                          onClick={() => radio.promoteSpeaker(request.userId)}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="ot-radio-mini-action"
                          onClick={() => radio.declineSpeakerRequest(request.userId)}
                        >
                          Decline
                        </button>
                      </span>
                    </div>
                  ))}
                </section>
              )}

              {/* Unified Live Listeners Section (4-column avatar grid + overflow sheet) */}
              <div className="ot-radio-listeners-section">
                <div className="ot-radio-listeners-head">
                  <span className="ot-radio-listeners-heading">
                    Listeners ({radio.listenerCount})
                    {radio.handRaiseQueue.length > 0 && (
                      <strong className="ot-radio-hand-pill">
                        {radio.handRaiseQueue.length} hand{radio.handRaiseQueue.length === 1 ? "" : "s"} raised
                      </strong>
                    )}
                  </span>
                  <button
                    type="button"
                    className="ot-radio-listeners-all-btn"
                    onClick={() => setCrowdDrawerOpen(true)}
                  >
                    {extraListenersCount > 0 ? `+${extraListenersCount} more` : "See all"}
                  </button>
                </div>

                {visibleCrowdGrid.length === 0 ? (
                  <button
                    type="button"
                    className="ot-radio-crowd-empty-bar"
                    onClick={() => void handleShareStation()}
                  >
                    <span>Crowd is open · Invite friends to tune in</span>
                    <Share2 size={15} />
                  </button>
                ) : (
                  <div className="ot-radio-listeners-grid">
                    {visibleCrowdGrid.map(person => (
                      <button
                        key={person.userId}
                        type="button"
                        className={`ot-radio-listener-tile${person.handRaised ? " is-raised" : ""}`}
                        onClick={() => {
                          if (isHost && radio.speakers.length < 4 && !person.handRaised) {
                            radio.promoteSpeaker(person.userId);
                            callbacks.onToast?.(`Invited ${person.displayName} to stage`);
                          } else {
                            setCrowdDrawerOpen(true);
                          }
                        }}
                        title={isHost
                          ? person.handRaised
                            ? "Respond to this request in the speaker queue"
                            : `Tap to invite ${person.displayName} to the stage`
                          : person.displayName}
                      >
                        <span className="ot-radio-listener-avatar">
                          {person.avatar ? (
                            <img src={person.avatar} alt={person.displayName} referrerPolicy="no-referrer" />
                          ) : (
                            <span>{initialsOf(person.displayName)}</span>
                          )}
                          {person.handRaised && (
                            <span className="ot-radio-listener-hand" aria-label="Hand raised">✋</span>
                          )}
                        </span>
                        <span className="ot-radio-listener-name">{person.displayName}</span>
                        <span className="ot-radio-listener-sub">
                          {person.handRaised ? "Wants mic" : "Listener"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Optional Live Captions Bar */}
            {captionsEnabled && (
              <div className="ot-radio-captions-bar" role="status" aria-live="polite">
                <Captions size={14} />
                <span>{liveCaptionText || "Listening for speech…"}</span>
              </div>
            )}

            {/* Sticker Reaction Launcher */}
            {stickerTrayOpen && (
              <div className="ot-radio-sticker-tray" role="group" aria-label="Send sticker reaction">
                {RADIO_STICKERS.map(st => (
                  <button
                    key={st.id}
                    type="button"
                    className="ot-radio-sticker-btn"
                    onClick={() => radio.sendReaction(st.id, st.sound)}
                  >
                    <span>{st.glyph}</span>
                    <span>{st.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Bottom Thumb-Zone Controls */}
            <div className="ot-radio-dock">
              {isSpeaker ? (
                <button
                  type="button"
                  className={`ot-radio-dock-primary${radio.isMuted ? " is-muted" : ""}`}
                  onClick={radio.toggleMute}
                >
                  {radio.isMuted ? <MicOff size={18} /> : <Mic size={18} />}
                  {radio.isMuted ? "Unmute mic" : "Mute mic"}
                </button>
              ) : (
                <button
                  type="button"
                  className={`ot-radio-dock-primary${radio.handRaised ? " is-raised" : ""}`}
                  onClick={radio.toggleHandRaise}
                >
                  <Hand size={18} />
                  {radio.handRaised ? "Request sent · Cancel" : "Request to speak"}
                </button>
              )}

              <button
                type="button"
                className={`ot-radio-dock-btn ot-radio-chat-btn${chatDrawerOpen ? " is-active" : ""}`}
                onClick={() => {
                  setStickerTrayOpen(false);
                  setCrowdDrawerOpen(false);
                  setChatDrawerOpen(v => !v);
                }}
                aria-expanded={chatDrawerOpen}
                aria-label={`Open live chat${radio.unreadChatCount > 0 ? `, ${radio.unreadChatCount} unread` : ""}`}
              >
                <MessageCircle size={18} />
                <span>Chat</span>
                {radio.unreadChatCount > 0 && (
                  <span className="ot-radio-unread-badge">{radio.unreadChatCount > 99 ? "99+" : radio.unreadChatCount}</span>
                )}
              </button>

              <button
                type="button"
                className={`ot-radio-dock-btn${stickerTrayOpen ? " is-active" : ""}`}
                onClick={() => {
                  setChatDrawerOpen(false);
                  setCrowdDrawerOpen(false);
                  setStickerTrayOpen(v => !v);
                }}
                aria-expanded={stickerTrayOpen}
                aria-label="Toggle sticker reactions"
              >
                <Smile size={18} />
                <span className="ot-radio-dock-label-sm">React</span>
              </button>

              <button
                type="button"
                className={`ot-radio-dock-btn${crowdDrawerOpen ? " is-active" : ""}`}
                onClick={() => {
                  setChatDrawerOpen(false);
                  setStickerTrayOpen(false);
                  setCrowdDrawerOpen(v => !v);
                }}
                aria-label="Open crowd and hand-raise requests"
              >
                <Users size={18} />
                <span>{radio.handRaiseQueue.length > 0 ? radio.handRaiseQueue.length : radio.listenerCount}</span>
              </button>

              {isHost && (
                <button
                  type="button"
                  className="ot-radio-dock-end"
                  onClick={() => void radio.endBroadcast()}
                  disabled={radio.isUploadingRecording}
                >
                  <X size={16} />
                  {radio.isUploadingRecording ? "Saving…" : "End"}
                </button>
              )}
            </div>

            {/* Real-Time Live Chat Slide-Up Sheet */}
            {chatDrawerOpen && (
              <div className="ot-radio-chat-drawer" role="region" aria-label="Live station chat">
                <div className="ot-radio-drawer-handle" aria-hidden="true" />
                <div className="ot-radio-composer-head" style={{ marginBottom: 8 }}>
                  <div>
                    <h2 style={{ fontSize: 16 }}>Live Chat</h2>
                    <span className="ot-radio-drawer-sub">
                      {Math.max(1, radio.speakers.length + radio.listenerCount)} listening · Real-time broadcast comments
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ot-radio-icon-btn is-compact"
                    onClick={() => setChatDrawerOpen(false)}
                    aria-label="Close live chat"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div ref={chatScrollRef} className="ot-radio-chat-list">
                  {radio.chatMessages.length === 0 ? (
                    <div className="ot-radio-chat-empty">
                      <MessageCircle size={24} strokeWidth={1.6} />
                      <p>Start the broadcast conversation — messages appear live for everyone listening.</p>
                    </div>
                  ) : (
                    radio.chatMessages.map(msg => {
                      const isMe = msg.userId === currentUser?.id;
                      return (
                        <div key={msg.id} className={`ot-radio-chat-msg${isMe ? " is-self" : ""}`}>
                          <span className="ot-radio-chat-avatar">
                            {msg.avatar ? (
                              <img src={msg.avatar} alt={msg.displayName} referrerPolicy="no-referrer" />
                            ) : (
                              initialsOf(msg.displayName)
                            )}
                          </span>
                          <div className="ot-radio-chat-body">
                            <div className="ot-radio-chat-meta">
                              <strong className="ot-radio-chat-author">{msg.displayName}</strong>
                              {msg.role === "host" && <span className="ot-radio-role-tag is-host">Host</span>}
                              {msg.role === "speaker" && <span className="ot-radio-role-tag is-speaker">Speaker</span>}
                              <span className="ot-radio-chat-time">{formatChatTime(msg.sentAt)}</span>
                            </div>
                            <p className="ot-radio-chat-text">{msg.text}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="ot-radio-quick-chips" role="group" aria-label="Quick replies">
                  {RADIO_CHAT_QUICK_CHIPS.map(chip => (
                    <button
                      key={chip}
                      type="button"
                      className="ot-radio-quick-chip"
                      onClick={() => radio.sendChatMessage(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <form className="ot-radio-chat-composer" onSubmit={handleSendChat}>
                  <input
                    type="text"
                    className="ot-radio-chat-input"
                    maxLength={280}
                    placeholder="Say something live..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    aria-label="Send a live chat message"
                  />
                  <button
                    type="submit"
                    className="ot-radio-chat-send"
                    disabled={!chatInput.trim()}
                    aria-label="Send message"
                  >
                    <SendHorizontal size={17} />
                  </button>
                </form>
              </div>
            )}

            {/* Expandable Crowd, Hand-Raise & Share Drawer */}
            {crowdDrawerOpen && (
              <div className="ot-radio-crowd-drawer" role="region" aria-label="Crowd and speaker requests">
                <div className="ot-radio-drawer-handle" aria-hidden="true" />
                <div className="ot-radio-composer-head" style={{ marginBottom: 10 }}>
                  <div>
                    <h2 style={{ fontSize: 16 }}>
                      {radio.listenerCount} Listener{radio.listenerCount === 1 ? "" : "s"}
                    </h2>
                    <span className="ot-radio-drawer-sub">
                      Open audience · {Math.max(0, 4 - radio.speakers.length)} open mic spot{Math.max(0, 4 - radio.speakers.length) === 1 ? "" : "s"}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ot-radio-icon-btn is-compact"
                    onClick={() => setCrowdDrawerOpen(false)}
                    aria-label="Close crowd drawer"
                  >
                    <X size={16} />
                  </button>
                </div>

                {radio.listeners.length === 0 ? (
                  <p style={{ fontSize: 13, color: "rgba(246,247,251,0.68)", margin: "8px 0 16px" }}>
                    No listeners in the crowd yet. Share your broadcast to invite friends to listen.
                  </p>
                ) : (
                  <div className="ot-radio-crowd-scroll">
                    {radio.listeners.map(person => (
                      <div key={person.userId} className="ot-radio-crowd-row">
                        <div className="ot-radio-crowd-user">
                          {person.avatar ? (
                            <img src={person.avatar} alt={person.displayName} referrerPolicy="no-referrer" />
                          ) : (
                            <span className="ot-radio-crowd-fallback">{initialsOf(person.displayName)}</span>
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 13.5, fontWeight: 600 }}>{person.displayName}</div>
                            <div style={{ fontSize: 11.5, color: "rgba(246,247,251,0.6)" }}>
                              @{person.username}{person.handRaised ? " · Raised hand ✋" : ""}
                            </div>
                          </div>
                        </div>
                        {isHost && (
                          <button
                            type="button"
                            className="ot-radio-mini-action"
                            disabled={radio.speakers.length >= 4}
                            onClick={() => radio.promoteSpeaker(person.userId)}
                          >
                            {radio.speakers.length >= 4 ? "Stage full" : person.handRaised ? "Accept request" : "Bring to Stage"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="ot-radio-share-cta"
                  onClick={() => void handleShareStation()}
                >
                  <Share2 size={16} />
                  <span>Share this frequency</span>
                </button>
              </div>
            )}

            {/* Recording & Replay Notice / About On Air Sheet */}
            {infoSheet && (
              <div
                className="ot-radio-subsheet-backdrop"
                role="dialog"
                aria-modal="true"
                aria-label={infoSheet === "recording" ? "Recording information" : "About On Air"}
                onClick={(e) => {
                  if (e.target === e.currentTarget) setInfoSheet(null);
                }}
              >
                <div className="ot-radio-subsheet">
                  <div className="ot-radio-drawer-handle" aria-hidden="true" />
                  <div className="ot-radio-subsheet-icon">
                    {infoSheet === "recording" ? <Disc size={24} /> : <Radio size={24} />}
                  </div>
                  <h3>
                    {infoSheet === "recording"
                      ? radio.activeStation.recordEnabled
                        ? "This live broadcast is being recorded"
                        : "Recording is off for this session"
                      : "About Oldtime On Air"}
                  </h3>
                  <p>
                    {infoSheet === "recording"
                      ? radio.activeStation.recordEnabled
                        ? "Only hosts and invited stage speakers are captured in the audio mix. Once the host ends the show, an interactive Episode Card is posted to their feed for replay."
                        : "This broadcast is live-only and will not be saved as an Episode Card after it ends."
                      : "Live audio broadcasts with invited speakers, listeners, real-time comments, reactions, and optional feed replay."}
                  </p>
                  <button
                    type="button"
                    className="ot-radio-primary-btn"
                    onClick={() => setInfoSheet(null)}
                  >
                    Got it
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Minimized Floating Live Radio Mini-Player */}
      {radio.activeStation && deckMinimized && inStoriesPage && (
        <div className="ot-radio-mini-bar" role="region" aria-label="Minimized live radio player">
          <button
            type="button"
            className="ot-radio-mini-bar-main"
            onClick={() => setDeckMinimized(false)}
          >
            <img
              src={resolveRadioCoverSrc(radio.activeStation.coverUrl)}
              alt={radio.activeStation.title}
              referrerPolicy="no-referrer"
              className="ot-radio-mini-bar-cover"
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {radio.activeStation.title}
              </div>
              <div style={{ fontSize: 11.5, color: "rgba(246,247,251,0.68)", fontVariantNumeric: "tabular-nums" }}>
                On Air · {radio.usage.isVerified ? "Unlimited" : `${formatClock(radio.usage.remainingSeconds)} left`}
                {radio.unreadChatCount > 0 ? ` · ${radio.unreadChatCount} new chat` : ""}
              </div>
            </div>
          </button>

          {isSpeaker && (
            <button
              type="button"
              className="ot-radio-icon-btn"
              onClick={radio.toggleMute}
              aria-label={radio.isMuted ? "Unmute microphone" : "Mute microphone"}
            >
              {radio.isMuted ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
          )}
          <button
            type="button"
            className="ot-radio-icon-btn"
            onClick={isHost ? () => void radio.endBroadcast() : radio.leaveStation}
            aria-label={isHost ? "End broadcast" : "Leave station"}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* 18-Minute Daily Air-Time Limit Reached Modal */}
      {radio.limitReachedOpen && (
        <div
          className="ot-radio-overlay is-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Daily air time limit reached"
          onClick={(e) => {
            if (e.target === e.currentTarget) radio.setLimitReachedOpen(false);
          }}
        >
          <div className="ot-radio-composer" style={{ textAlign: "center" }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                background: "rgba(255, 90, 31, 0.16)",
                color: "#ff784f",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 14px",
              }}
            >
              <Crown size={26} />
            </div>
            <h2 style={{ margin: "0 0 8px", fontSize: 20 }}>Daily Air Time Used</h2>
            <p style={{ margin: "0 0 20px", fontSize: 14, lineHeight: 1.5, color: "rgba(246,247,251,0.72)" }}>
              You’ve used your 18 minutes of free live radio time today. Get verified to unlock unlimited live listening and hosting.
            </p>
            <button
              type="button"
              className="ot-radio-primary-btn"
              onClick={() => {
                radio.setLimitReachedOpen(false);
                callbacks.onOpenVerification?.();
              }}
            >
              <Crown size={17} />
              Get Verified for Unlimited Air Time
            </button>
            <button
              type="button"
              className="ot-radio-dock-btn"
              style={{ width: "100%", marginTop: 10 }}
              onClick={() => radio.setLimitReachedOpen(false)}
            >
              Maybe later
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default RadioApp;
