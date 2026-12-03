import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  Flame,
  Gauge,
  Globe,
  ImagePlus,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  X,
} from "lucide-react";
import {
  LIVE_COVERS,
  VIDEO_FILTERS,
  VIDEO_QUALITY_PRESETS,
  type LiveStageMode,
  type LiveUsage,
  type LiveVisibility,
  type StartLivePayload,
  type VideoFilterId,
  type VideoQualityPresetId,
} from "./types";
import {
  acquireAudioStream,
  acquireCameraStream,
  formatCameraError,
  liveEngine,
} from "./liveClient";

interface LiveStudioComposerProps {
  open: boolean;
  usage: LiveUsage | null;
  onClose: () => void;
  onStarted: () => void;
  onOpenVerification?: () => void;
}

const VISIBILITY_CYCLE: LiveVisibility[] = ["public", "friends", "close-friends"];
const VISIBILITY_LABELS: Record<LiveVisibility, string> = {
  public: "Public",
  friends: "Friends",
  "close-friends": "Close Friends",
};

const QUALITY_CYCLE: VideoQualityPresetId[] = ["eco", "saver", "crisp"];

export const LiveStudioComposer: React.FC<LiveStudioComposerProps> = ({
  open,
  usage,
  onClose,
  onStarted,
  onOpenVerification,
}) => {
  const [mode, setMode] = useState<LiveStageMode>("video");
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<LiveVisibility>("public");
  const [coverUrl, setCoverUrl] = useState<string>(LIVE_COVERS[0].url);
  const [quality, setQuality] = useState<VideoQualityPresetId>("eco");
  const [filter, setFilter] = useState<VideoFilterId>("natural");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [startMuted, setStartMuted] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showCovers, setShowCovers] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewReady, setPreviewReady] = useState(false);
  const [cameraRetryTick, setCameraRetryTick] = useState(0);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [launching, setLaunching] = useState(false);

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewStreamRef = useRef<MediaStream | null>(null);
  const preAcquiredAudioRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentUser = liveEngine.getCallbacks().getCurrentUser?.() || null;

  const stopPreview = () => {
    if (previewStreamRef.current) {
      previewStreamRef.current.getTracks().forEach((track) => {
        try { track.stop(); } catch {}
      });
      previewStreamRef.current = null;
    }
    if (previewVideoRef.current) {
      previewVideoRef.current.srcObject = null;
    }
    setPreviewReady(false);
  };

  const stopPreAcquiredAudio = () => {
    if (preAcquiredAudioRef.current) {
      preAcquiredAudioRef.current.getTracks().forEach((track) => {
        try { track.stop(); } catch {}
      });
      preAcquiredAudioRef.current = null;
    }
  };

  const attachPreviewStream = (stream: MediaStream) => {
    previewStreamRef.current = stream;
    setPreviewReady(true);
    setPreviewError(null);
    const el = previewVideoRef.current;
    if (el) {
      el.muted = true;
      el.playsInline = true;
      el.setAttribute("playsinline", "true");
      el.setAttribute("webkit-playsinline", "true");
      if (el.srcObject !== stream) {
        el.srcObject = stream;
      }
      void el.play().catch(() => {});
    }
  };

  useEffect(() => {
    if (!open || mode !== "video") {
      stopPreview();
      setPreviewError(null);
      return;
    }
    let cancelled = false;
    const startPreview = async () => {
      try {
        setPreviewError(null);
        // Release previous lens before opening new facingMode (required by iOS/Android hardware)
        stopPreview();
        const stream = await acquireCameraStream(facingMode, quality);
        if (cancelled) {
          stream.getTracks().forEach((t) => {
            try { t.stop(); } catch {}
          });
          return;
        }
        attachPreviewStream(stream);
      } catch (err) {
        if (!cancelled) {
          setPreviewReady(false);
          setPreviewError(formatCameraError(err));
        }
      }
    };
    void startPreview();
    return () => {
      cancelled = true;
      stopPreview();
    };
  }, [open, mode, facingMode, cameraRetryTick]);

  useEffect(() => {
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
      stopPreview();
      stopPreAcquiredAudio();
    };
  }, []);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      liveEngine.getCallbacks().onToast?.("Pick a JPEG, PNG, or WebP image.");
      return;
    }
    setUploadingCover(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Could not read image."));
        reader.readAsDataURL(file);
      });
      const uploaded = await liveEngine.uploadCoverImage(dataUrl);
      setCoverUrl(uploaded);
    } catch (err) {
      liveEngine.getCallbacks().onToast?.((err as Error).message || "Cover upload failed.");
    } finally {
      setUploadingCover(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const launchNow = async () => {
    setLaunching(true);
    // Transfer ownership of live preview video + pre-acquired mic directly into liveEngine
    // so the camera hardware is NEVER torn down and re-opened mid-transition!
    const handedOffVideo = mode === "video" ? previewStreamRef.current : null;
    if (handedOffVideo) {
      previewStreamRef.current = null;
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = null;
      }
    } else {
      stopPreview();
    }

    const handedOffAudio = preAcquiredAudioRef.current;
    preAcquiredAudioRef.current = null;

    const payload: StartLivePayload = {
      title: title.trim() || (mode === "video" ? "Live now" : "Live Space"),
      visibility,
      coverUrl,
      mode,
      quality: mode === "video" ? (quality === "audio" ? "eco" : quality) : "audio",
      filter,
      facingMode,
      startMuted,
      existingVideoStream: handedOffVideo,
      existingAudioStream: handedOffAudio,
    };
    try {
      await liveEngine.startLive(payload);
      setLaunching(false);
      setCountdown(null);
      onStarted();
    } catch {
      setLaunching(false);
      setCountdown(null);
    }
  };

  const handleGoLiveClick = () => {
    if (launching || countdown !== null) return;

    // Preserve user-gesture media activation on iOS Safari & mobile browsers
    // by warming mic (and camera if preview wasn't already active) immediately on tap.
    if (!preAcquiredAudioRef.current) {
      void acquireAudioStream()
        .then((audioStream) => {
          audioStream.getAudioTracks().forEach((t) => {
            t.enabled = !startMuted;
          });
          preAcquiredAudioRef.current = audioStream;
        })
        .catch(() => {});
    }
    if (
      mode === "video" &&
      !previewStreamRef.current?.getVideoTracks().some((t) => t.readyState === "live")
    ) {
      void acquireCameraStream(facingMode, quality)
        .then((camStream) => {
          attachPreviewStream(camStream);
        })
        .catch(() => {});
    }

    setCountdown(3);
    let step = 3;
    countdownRef.current = setInterval(() => {
      step -= 1;
      if (step <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        countdownRef.current = null;
        setCountdown(0);
        void launchNow();
      } else {
        setCountdown(step);
      }
    }, 580);
  };

  const cancelCountdown = () => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    stopPreAcquiredAudio();
    setCountdown(null);
    setLaunching(false);
  };

  const cycleVisibility = () => {
    const idx = VISIBILITY_CYCLE.indexOf(visibility);
    setVisibility(VISIBILITY_CYCLE[(idx + 1) % VISIBILITY_CYCLE.length]);
  };

  const cycleQuality = () => {
    const idx = QUALITY_CYCLE.indexOf(quality === "audio" ? "eco" : quality);
    setQuality(QUALITY_CYCLE[(idx + 1) % QUALITY_CYCLE.length]);
  };

  const activeFilterCss = VIDEO_FILTERS.find((f) => f.id === filter)?.cssFilter || "none";
  const qualityPreset = VIDEO_QUALITY_PRESETS[quality === "audio" ? "eco" : quality];
  const limitReached = usage != null && !usage.isVerified && (usage.remainingSeconds ?? 1) <= 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="ot-live-composer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-label="Go Live"
        >
          <motion.div
            className="ot-live-composer-shell is-tiktok"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          >
            {/* Unobstructed Full-Bleed Camera / Space Backdrop */}
            <div className="ot-live-composer-backdrop-media" aria-hidden="true">
              {mode === "video" ? (
                <video
                  ref={previewVideoRef}
                  className={`ot-live-composer-preview-video${facingMode === "user" ? " is-mirrored" : ""}`}
                  style={{ filter: activeFilterCss }}
                  muted
                  playsInline
                  autoPlay
                  onLoadedMetadata={(e) => {
                    const el = e.currentTarget;
                    el.muted = true;
                    void el.play().catch(() => {});
                  }}
                />
              ) : (
                <img
                  src={coverUrl}
                  alt=""
                  className="ot-live-composer-cover-bg"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="ot-live-tiktok-scrim-top" />
              <div className="ot-live-tiktok-scrim-bottom" />
            </div>

            {/* Clean Top Bar: [X] + Compact Inline Title & Audience Box */}
            <header className="ot-live-tiktok-top">
              <button
                type="button"
                className="ot-live-icon-btn"
                onClick={() => {
                  cancelCountdown();
                  onClose();
                }}
                aria-label="Close"
              >
                <X size={20} />
              </button>

              <div className="ot-live-tiktok-title-box">
                <img
                  src={currentUser?.avatar || "/app/avatar.svg"}
                  alt=""
                  className="ot-live-tiktok-av"
                  referrerPolicy="no-referrer"
                />
                <div className="ot-live-tiktok-title-fields">
                  <input
                    id="ot-live-title-input"
                    className="ot-live-tiktok-input"
                    type="text"
                    maxLength={80}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={mode === "video" ? "Add a title to chat..." : "Name your Space..."}
                    aria-label="Broadcast title"
                  />
                  <button
                    type="button"
                    className="ot-live-tiktok-audience-btn"
                    onClick={cycleVisibility}
                    title="Tap to change audience"
                  >
                    {visibility === "public" ? (
                      <Globe size={12} />
                    ) : visibility === "friends" ? (
                      <Users size={12} />
                    ) : (
                      <Flame size={12} />
                    )}
                    <span>{VISIBILITY_LABELS[visibility]}</span>
                  </button>
                </div>
              </div>
            </header>

            {/* Center Stage Area: Clear View + Minimal Right Vertical Tools Rail */}
            <div className="ot-live-tiktok-middle">
              {mode === "video" && previewError && (
                <div className="ot-live-composer-notice">
                  <Camera size={15} />
                  <span>{previewError}</span>
                  <button
                    type="button"
                    className="ot-live-composer-retry-btn"
                    onClick={() => setCameraRetryTick((n) => n + 1)}
                  >
                    Retry
                  </button>
                </div>
              )}

              {mode === "video" && !previewReady && !previewError && (
                <div className="ot-live-composer-notice">
                  <Camera size={15} />
                  <span>Starting camera...</span>
                </div>
              )}

              {mode === "space" && (
                <div className="ot-live-space-preview-center">
                  <div className="ot-live-space-preview-ring">
                    <img
                      src={currentUser?.avatar || "/app/avatar.svg"}
                      alt=""
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <strong>Audio Space</strong>
                  <span>Up to 4 speakers on stage · Unlimited listeners</span>
                </div>
              )}

              <div className="ot-live-tiktok-rail">
                {mode === "video" ? (
                  <>
                    <button
                      type="button"
                      className="ot-live-rail-btn"
                      onClick={() => setFacingMode((prev) => (prev === "user" ? "environment" : "user"))}
                      aria-label="Flip camera"
                    >
                      <RefreshCw size={20} />
                      <span>Flip</span>
                    </button>

                    <button
                      type="button"
                      className={`ot-live-rail-btn${showFilters ? " is-active" : ""}`}
                      onClick={() => setShowFilters((prev) => !prev)}
                      aria-label="Camera look"
                    >
                      <Sparkles size={20} />
                      <span>Look</span>
                    </button>

                    <button
                      type="button"
                      className="ot-live-rail-btn"
                      onClick={cycleQuality}
                      aria-label={`Stream quality ${qualityPreset.label}`}
                    >
                      <Gauge size={20} />
                      <span>{qualityPreset.label.split(" ")[0]}</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={`ot-live-rail-btn${showCovers ? " is-active" : ""}`}
                    onClick={() => setShowCovers((prev) => !prev)}
                    aria-label="Change Space cover"
                  >
                    <ImagePlus size={20} />
                    <span>Cover</span>
                  </button>
                )}

                <button
                  type="button"
                  className={`ot-live-rail-btn${startMuted ? " is-active" : ""}`}
                  onClick={() => setStartMuted((prev) => !prev)}
                  aria-label={startMuted ? "Start unmuted" : "Start muted"}
                >
                  {startMuted ? <MicOff size={20} /> : <Mic size={20} />}
                  <span>{startMuted ? "Muted" : "Mic"}</span>
                </button>
              </div>
            </div>

            {/* Optional Expandable Slim Filter / Cover Bar right above CTA */}
            <AnimatePresence>
              {mode === "video" && showFilters && (
                <motion.div
                  className="ot-live-tiktok-tray"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                >
                  {VIDEO_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`ot-live-choice-btn${filter === f.id ? " is-active" : ""}`}
                      onClick={() => setFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </motion.div>
              )}

              {mode === "space" && showCovers && (
                <motion.div
                  className="ot-live-tiktok-tray"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                >
                  {LIVE_COVERS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`ot-live-choice-btn${coverUrl === c.url ? " is-active" : ""}`}
                      onClick={() => setCoverUrl(c.url)}
                    >
                      {c.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="ot-live-choice-btn"
                    disabled={uploadingCover}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploadingCover ? "Uploading..." : "+ Photo"}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={handleCoverUpload}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bottom TikTok Live Anchor: Big Go LIVE CTA + Clean Mode Tabs */}
            <footer className="ot-live-tiktok-footer">
              {limitReached ? (
                <div className="ot-live-limit-banner">
                  <div>
                    <strong>Daily free air time used</strong>
                    <span>Verify your account for unlimited live time.</span>
                  </div>
                  {onOpenVerification && (
                    <button
                      type="button"
                      className="ot-live-verify-btn"
                      onClick={() => {
                        onClose();
                        onOpenVerification();
                      }}
                    >
                      <ShieldCheck size={16} />
                      <span>Verify</span>
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="ot-live-tiktok-go-cta"
                  disabled={launching}
                  onClick={handleGoLiveClick}
                  data-testid="button-start-live-broadcast"
                >
                  {launching ? "Going Live..." : "Go LIVE"}
                </button>
              )}

              <div className="ot-live-tiktok-mode-row" role="tablist" aria-label="Broadcast format">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "video"}
                  className={`ot-live-tiktok-mode-btn${mode === "video" ? " is-active" : ""}`}
                  onClick={() => {
                    setMode("video");
                    setShowCovers(false);
                    if (quality === "audio") setQuality("eco");
                  }}
                >
                  <Video size={14} />
                  <span>Live Video</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "space"}
                  className={`ot-live-tiktok-mode-btn${mode === "space" ? " is-active" : ""}`}
                  onClick={() => {
                    setMode("space");
                    setShowFilters(false);
                  }}
                >
                  <Radio size={14} />
                  <span>Audio Space</span>
                </button>
              </div>
            </footer>

            {/* 3-2-1 Broadcast Countdown Overlay */}
            <AnimatePresence>
              {countdown !== null && (
                <motion.div
                  className="ot-live-countdown-overlay"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <motion.div
                    key={countdown}
                    className="ot-live-countdown-num"
                    initial={{ scale: 0.45, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 1.5, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  >
                    {countdown > 0 ? countdown : "LIVE"}
                  </motion.div>
                  {countdown > 0 && (
                    <button
                      type="button"
                      className="ot-live-countdown-cancel"
                      onClick={cancelCountdown}
                    >
                      Cancel
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
