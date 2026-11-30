import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BatteryCharging,
  BatteryLow,
  BellOff,
  Bomb,
  Camera,
  Check,
  Flame,
  Hammer,
  Heart,
  Lock,
  Mic,
  Music,
  PenTool,
  Radio,
  RefreshCw,
  Share2,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import {
  QUICK_REACTIONS,
  SCRIBBLE_COLORS,
  SOUNDBOARD_PADS,
  type ActivityState,
  type BombMode,
  type PulseHostCallbacks,
  type PulseTab,
  type ScribbleStroke,
  type StrikeType,
  type WidgetSnap,
} from "./types";
import { usePulseRealtime } from "./usePulseRealtime";
import "./pulse.css";

interface PulseHubProps {
  isOpen: boolean;
  initialTab?: PulseTab;
  callbacks: PulseHostCallbacks;
  onClose: () => void;
}

function relativeTime(ts: number): string {
  const sec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return "Just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

function strokesToSvgPath(points: Array<[number, number]>): string {
  if (points.length < 2) return "";
  return points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"} ${(x * 100).toFixed(2)} ${(y * 100).toFixed(2)}`)
    .join(" ");
}

function initialsOf(name: string): string {
  return (String(name || "?").trim()[0] || "?").toUpperCase();
}

export function PulseHub({ isOpen, initialTab = "widget", callbacks, onClose }: PulseHubProps) {
  const pulse = usePulseRealtime(callbacks, isOpen);
  const [activeTab, setActiveTab] = useState<PulseTab>(initialTab);
  const [selectedSnapId, setSelectedSnapId] = useState<string | null>(null);
  const [selectedFriendId, setSelectedFriendId] = useState<string>("");

  // Camera-only snap composer state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraForRoulette, setCameraForRoulette] = useState(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [snapCaption, setSnapCaption] = useState("");
  const [bombMode, setBombMode] = useState<BombMode>("none");
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [beaming, setBeaming] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);

  // Live Widget Scribble drawing state
  const [scribbleMode, setScribbleMode] = useState(false);
  const [scribbleColor, setScribbleColor] = useState<string>(SCRIBBLE_COLORS[1]);
  const [draftStrokes, setDraftStrokes] = useState<ScribbleStroke[]>([]);
  const drawingStrokeRef = useRef<ScribbleStroke | null>(null);

  // Bomb snap countdown + particle disintegration state
  const [armedViewSnapId, setArmedViewSnapId] = useState<string | null>(null);
  const [bombCountdown, setBombCountdown] = useState<number | null>(null);
  const bombCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Daily 2-minute Roulette countdown
  const [rouletteRemaining, setRouletteRemaining] = useState(120);

  // Ambient Now Playing draft
  const [nowPlayingDraft, setNowPlayingDraft] = useState("");

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (pulse.friends.length > 0 && !selectedFriendId) {
      setSelectedFriendId(pulse.friends[0].id);
    }
  }, [pulse.friends, selectedFriendId]);

  useEffect(() => {
    setNowPlayingDraft(pulse.settings.nowPlaying || "");
  }, [pulse.settings.nowPlaying]);

  // Daily 2-Minute Roulette countdown timer
  useEffect(() => {
    if (!isOpen || !pulse.roulette || pulse.roulette.hasReplied) return;
    const id = window.setInterval(() => {
      setRouletteRemaining(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, pulse.roulette]);

  const activeSnap: WidgetSnap | null = useMemo(() => {
    if (!pulse.snaps.length) return null;
    if (selectedSnapId) {
      const found = pulse.snaps.find(s => s.id === selectedSnapId);
      if (found) return found;
    }
    return pulse.snaps[0];
  }, [pulse.snaps, selectedSnapId]);

  const currentUser = callbacks.getCurrentUser();
  const coPresentFriends = useMemo(
    () => pulse.onlinePeers.filter(p => p.userId !== currentUser?.id),
    [pulse.onlinePeers, currentUser?.id],
  );

  // Screenshot detection for Bomb Snaps (PrintScreen / macOS Cmd+Shift+3/4)
  useEffect(() => {
    if (!armedViewSnapId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const macShot = (e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === "3" || e.key === "4");
      if (e.key === "PrintScreen" || macShot) {
        void pulse.reportBombScreenshot(armedViewSnapId);
        callbacks.onToast?.("Screenshot detected — the sender has been notified.");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [armedViewSnapId, callbacks, pulse]);

  // Camera lifecycle (candid camera-only capture — no gallery upload!)
  useEffect(() => {
    if (!isOpen || !cameraOpen || capturedDataUrl) {
      for (const t of camStreamRef.current?.getTracks() || []) t.stop();
      camStreamRef.current = null;
      return;
    }
    let cancelled = false;
    navigator.mediaDevices.getUserMedia({
      video: { facingMode, width: { ideal: 1080 }, height: { ideal: 1080 } },
      audio: false,
    }).then(stream => {
      if (cancelled) {
        for (const t of stream.getTracks()) t.stop();
        return;
      }
      camStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play().catch(() => {});
      }
    }).catch(() => {
      callbacks.onToast?.("Allow camera access to take a live candid Widget Snap.");
    });
    return () => {
      cancelled = true;
      for (const t of camStreamRef.current?.getTracks() || []) t.stop();
      camStreamRef.current = null;
    };
  }, [isOpen, cameraOpen, capturedDataUrl, facingMode, callbacks]);

  if (!isOpen) return null;

  const captureLiveFrame = () => {
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    const size = 900;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (video && video.videoWidth > 0 && video.videoHeight > 0) {
      const side = Math.min(video.videoWidth, video.videoHeight);
      const sx = (video.videoWidth - side) / 2;
      const sy = (video.videoHeight - side) / 2;
      if (facingMode === "user") {
        ctx.translate(size, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, sx, sy, side, side, 0, 0, size, size);
    } else {
      // Fallback candid frame when running in headless/no-camera devices
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, "#1c2233");
      grad.addColorStop(1, "#ff5a1f");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 42px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("Live Candid Moment", size / 2, size / 2);
    }
    setCapturedDataUrl(canvas.toDataURL("image/jpeg", 0.86));
  };

  const handleBeamSnap = async () => {
    if (!capturedDataUrl || beaming) return;
    setBeaming(true);
    const created = await pulse.beamWidgetSnap({
      imageDataUrl: capturedDataUrl,
      caption: snapCaption,
      recipientIds: selectedRecipients,
      bombMode,
      isRoulette: cameraForRoulette,
    });
    setBeaming(false);
    if (created) {
      setSelectedSnapId(created.id);
      setCapturedDataUrl(null);
      setSnapCaption("");
      setBombMode("none");
      setCameraOpen(false);
      setCameraForRoulette(false);
    }
  };

  const runParticleDisintegration = () => {
    const canvas = bombCanvasRef.current;
    if (!canvas) return;
    canvas.width = 360;
    canvas.height = 360;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const particles = Array.from({ length: 85 }, () => ({
      x: Math.random() * 360,
      y: Math.random() * 360,
      vx: (Math.random() - 0.5) * 9,
      vy: (Math.random() - 0.5) * 9 - 2,
      size: 4 + Math.random() * 8,
      alpha: 1,
      color: Math.random() > 0.5 ? "#ff5a1f" : "#f4f6fb",
    }));
    let frame = 0;
    const animate = () => {
      ctx.clearRect(0, 0, 360, 360);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha = Math.max(0, p.alpha - 0.032);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      frame++;
      if (frame < 34) requestAnimationFrame(animate);
      else ctx.clearRect(0, 0, 360, 360);
    };
    requestAnimationFrame(animate);
  };

  const openBombSnap = (snap: WidgetSnap) => {
    setArmedViewSnapId(snap.id);
    const secs = snap.bombMode === "3s" ? 3 : 5;
    setBombCountdown(secs);
    let left = secs;
    const timer = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(timer);
        setBombCountdown(null);
        setArmedViewSnapId(null);
        runParticleDisintegration();
        void pulse.detonateBombSnap(snap.id);
      } else {
        setBombCountdown(left);
      }
    }, 1000);
  };

  const exportMysteryTeaserCard = async (snap: WidgetSnap) => {
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 1280;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 720, 1280);
    grad.addColorStop(0, "#0b0d14");
    grad.addColorStop(0.55, "#1d1424");
    grad.addColorStop(1, "#ff5a1f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 1280);

    if (snap.imageUrl) {
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.crossOrigin = "anonymous";
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = snap.imageUrl!;
        });
        ctx.save();
        ctx.filter = "blur(26px) brightness(0.75)";
        ctx.drawImage(img, 80, 260, 560, 560);
        ctx.restore();
      } catch {}
    }

    ctx.fillStyle = "rgba(10,12,17,0.72)";
    ctx.fillRect(80, 260, 560, 560);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("Mystery Pulse Drop", 360, 520);
    ctx.font = "600 26px system-ui";
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.fillText(`From ${snap.senderName} · Unlock in Oldtime`, 360, 575);
    ctx.font = "700 22px system-ui";
    ctx.fillStyle = "#ff8f66";
    const deepLink = `${window.location.origin}/?pulse-teaser=${encodeURIComponent(snap.id)}`;
    ctx.fillText(deepLink, 360, 940);

    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, "image/png"));
    if (blob && navigator.share && navigator.canShare?.({ files: [new File([blob], "oldtime-teaser.png", { type: "image/png" })] })) {
      await navigator.share({
        title: "Unlock this Mystery Pulse on Oldtime",
        text: `${snap.senderName} dropped a live widget snap`,
        url: deepLink,
        files: [new File([blob], "oldtime-teaser.png", { type: "image/png" })],
      }).catch(() => {});
    } else if (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "oldtime-mystery-teaser.png";
      a.click();
      URL.revokeObjectURL(url);
      try { await navigator.clipboard.writeText(deepLink); } catch {}
      callbacks.onToast?.("Mystery Teaser saved and invite link copied.");
    }
  };

  // Scribble pointer handlers
  const handleScribblePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!scribbleMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const stroke: ScribbleStroke = { color: scribbleColor, width: 4.5, points: [[x, y]] };
    drawingStrokeRef.current = stroke;
    setDraftStrokes(prev => [...prev, stroke]);
  };

  const handleScribblePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!scribbleMode || !drawingStrokeRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    drawingStrokeRef.current.points.push([x, y]);
    setDraftStrokes(prev => [...prev.slice(0, -1), { ...drawingStrokeRef.current! }]);
  };

  const handleScribblePointerUp = () => {
    drawingStrokeRef.current = null;
  };

  const selectedFriend = pulse.friends.find(f => f.id === selectedFriendId) || null;
  const targetRecipientId = selectedFriend?.id || currentUser?.id || "";

  return (
    <div
      className={`ot-pulse-shell${pulse.activeStrike?.strikeType === "slam" ? " is-shaking" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Oldtime Pulse Close-Friends Hub"
    >
      {/* Top Bar */}
      <header className="ot-pulse-header">
        <button type="button" className="ot-pulse-icon-btn" onClick={onClose} aria-label="Close Oldtime Pulse">
          <X size={20} />
        </button>
        <div className="ot-pulse-header-center">
          <h1>Oldtime Pulse</h1>
          <div className="ot-pulse-header-sub">
            {pulse.connected ? "Live circle connected" : "Connecting..."}
            {" · "}
            {pulse.maxStreak}d streak
          </div>
        </div>
        <button
          type="button"
          className="ot-pulse-icon-btn"
          onClick={() => {
            setActiveTab("widget");
            setCameraForRoulette(false);
            setCapturedDataUrl(null);
            setCameraOpen(v => !v);
          }}
          aria-label="Snap live widget photo"
        >
          <Camera size={19} />
        </button>
      </header>

      {/* Ghost Co-Presence Strip */}
      {coPresentFriends.length > 0 && (
        <div className="ot-pulse-ghost-bar">
          <div className="ot-pulse-ghost-avatars">
            <span className="ot-pulse-ghost-avatar">{initialsOf(currentUser?.displayName || "Y")}</span>
            {coPresentFriends.slice(0, 3).map(peer => (
              <span key={peer.userId} className="ot-pulse-ghost-avatar">
                {peer.avatar ? <img src={peer.avatar} alt={peer.displayName} referrerPolicy="no-referrer" /> : initialsOf(peer.displayName)}
              </span>
            ))}
          </div>
          <div className="ot-pulse-ghost-copy">
            <strong>{coPresentFriends[0].displayName}</strong> is here right now — talk or doodle live
          </div>
          <button
            type="button"
            className="ot-pulse-btn-primary"
            style={{ minHeight: 36, padding: "0 12px", fontSize: 12 }}
            onClick={() => {
              setSelectedFriendId(coPresentFriends[0].userId);
              setActiveTab("walkie");
            }}
          >
            Walkie
          </button>
        </div>
      )}

      {/* Main Scrollable Viewport */}
      <main className="ot-pulse-body">
        {/* ================= TAB 1: LIVE HOME-SCREEN PHOTO WIDGET ================= */}
        {activeTab === "widget" && (
          <>
            {/* Daily 2-Minute Roulette Drop */}
            {pulse.roulette && (
              <section className="ot-pulse-roulette" aria-label="Daily 2-minute Roulette">
                <div className="ot-pulse-roulette-copy">
                  <div className="ot-pulse-roulette-meta">
                    Daily Roulette · {pulse.roulette.hasReplied
                      ? `${pulse.roulette.collage.length} in today's collage`
                      : `${String(Math.floor(rouletteRemaining / 60)).padStart(2, "0")}:${String(rouletteRemaining % 60).padStart(2, "0")} left`}
                  </div>
                  <div className="ot-pulse-roulette-prompt">{pulse.roulette.prompt}</div>
                </div>
                <button
                  type="button"
                  className="ot-pulse-btn-primary"
                  onClick={() => {
                    setCameraForRoulette(true);
                    setCapturedDataUrl(null);
                    setCameraOpen(true);
                  }}
                >
                  <Camera size={16} />
                  {pulse.roulette.hasReplied ? "Add" : "Reply"}
                </button>
              </section>
            )}

            {cameraOpen ? (
              <section className="ot-pulse-camera-panel" aria-label="Candid live camera snap">
                <div className="ot-pulse-viewfinder">
                  {capturedDataUrl ? (
                    <img src={capturedDataUrl} alt="Captured candid snap" />
                  ) : (
                    <video
                      ref={videoRef}
                      playsInline
                      autoPlay
                      muted
                      style={{ transform: facingMode === "user" ? "scaleX(-1)" : undefined }}
                    />
                  )}
                </div>

                {!capturedDataUrl ? (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <button type="button" className="ot-pulse-btn-secondary" onClick={() => setCameraOpen(false)}>
                      Cancel
                    </button>
                    <button type="button" className="ot-pulse-btn-primary" onClick={captureLiveFrame} style={{ flex: 1 }}>
                      <Camera size={18} />
                      Snap Live Photo
                    </button>
                    <button
                      type="button"
                      className="ot-pulse-icon-btn"
                      onClick={() => setFacingMode(f => (f === "user" ? "environment" : "user"))}
                      aria-label="Flip camera"
                    >
                      <RefreshCw size={18} />
                    </button>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      className="ot-pulse-input"
                      maxLength={120}
                      placeholder={cameraForRoulette ? "Add a quick Roulette caption..." : "Add a quick caption..."}
                      value={snapCaption}
                      onChange={e => setSnapCaption(e.target.value)}
                    />

                    {/* Bomb Mode Selector */}
                    <div style={{ display: "flex", gap: 8 }}>
                      {([
                        ["none", "Widget Snap"],
                        ["3s", "3s Bomb"],
                        ["1view", "1-View Bomb"],
                      ] as const).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          className={bombMode === mode ? "ot-pulse-btn-primary" : "ot-pulse-btn-secondary"}
                          style={{ flex: 1, minHeight: 40, fontSize: 12.5 }}
                          onClick={() => setBombMode(mode)}
                        >
                          {mode !== "none" && <Bomb size={14} />}
                          {label}
                        </button>
                      ))}
                    </div>

                    {/* Friend Target Selector */}
                    {pulse.friends.length > 0 && (
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className={selectedRecipients.length === 0 ? "ot-pulse-btn-primary" : "ot-pulse-btn-secondary"}
                          style={{ minHeight: 36, fontSize: 12 }}
                          onClick={() => setSelectedRecipients([])}
                        >
                          All Close Friends
                        </button>
                        {pulse.friends.map(f => {
                          const on = selectedRecipients.includes(f.id);
                          return (
                            <button
                              key={f.id}
                              type="button"
                              className={on ? "ot-pulse-btn-primary" : "ot-pulse-btn-secondary"}
                              style={{ minHeight: 36, fontSize: 12 }}
                              onClick={() => setSelectedRecipients(prev => (on ? prev.filter(id => id !== f.id) : [...prev, f.id]))}
                            >
                              {f.displayName}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div style={{ display: "flex", gap: 8 }}>
                      <button type="button" className="ot-pulse-btn-secondary" onClick={() => setCapturedDataUrl(null)}>
                        Retake
                      </button>
                      <button type="button" className="ot-pulse-btn-primary" style={{ flex: 1 }} onClick={handleBeamSnap} disabled={beaming}>
                        <Zap size={16} />
                        {beaming ? "Beaming..." : "Beam to Home Widgets"}
                      </button>
                    </div>
                  </>
                )}
              </section>
            ) : (
              <>
                {activeSnap ? (
                  <>
                    <div className="ot-pulse-widget-frame">
                      {activeSnap.imageUrl ? (
                        <img
                          src={activeSnap.imageUrl}
                          alt={`Widget snap from ${activeSnap.senderName}`}
                          referrerPolicy="no-referrer"
                          className={`ot-pulse-widget-img${
                            activeSnap.bombMode !== "none" && armedViewSnapId !== activeSnap.id ? " is-blurred" : ""
                          }`}
                        />
                      ) : (
                        <div className="ot-pulse-bomb-cover">
                          <Bomb size={34} color="#ff5a1f" />
                          <strong style={{ fontSize: 16 }}>Bomb Snap Disintegrated</strong>
                          <span style={{ fontSize: 13, color: "rgba(244,246,251,0.68)" }}>
                            This timed snap vanished after viewing.
                          </span>
                        </div>
                      )}

                      {/* Shared Vector SVG Scribble Layers + Active Draft Strokes */}
                      {(!activeSnap.detonated && (activeSnap.bombMode === "none" || armedViewSnapId === activeSnap.id)) && (
                        <svg
                          className={`ot-pulse-scribble-svg${scribbleMode ? " is-drawing" : ""}`}
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          onPointerDown={handleScribblePointerDown}
                          onPointerMove={handleScribblePointerMove}
                          onPointerUp={handleScribblePointerUp}
                          onPointerLeave={handleScribblePointerUp}
                        >
                          {activeSnap.scribbles.flatMap(layer =>
                            layer.strokes.map((st, idx) => (
                              <path
                                key={`${layer.id}-${idx}`}
                                d={strokesToSvgPath(st.points)}
                                stroke={st.color}
                                strokeWidth={st.width * 0.28}
                                fill="none"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            )),
                          )}
                          {draftStrokes.map((st, idx) => (
                            <path
                              key={`draft-${idx}`}
                              d={strokesToSvgPath(st.points)}
                              stroke={st.color}
                              strokeWidth={st.width * 0.28}
                              fill="none"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          ))}
                        </svg>
                      )}

                      <div className="ot-pulse-widget-scrim" />

                      <div className="ot-pulse-widget-top">
                        <div className="ot-pulse-widget-sender">
                          <span className="ot-pulse-widget-avatar">
                            {activeSnap.senderAvatar ? (
                              <img src={activeSnap.senderAvatar} alt={activeSnap.senderName} referrerPolicy="no-referrer" />
                            ) : (
                              initialsOf(activeSnap.senderName)
                            )}
                          </span>
                          <span className="ot-pulse-widget-meta">
                            {activeSnap.senderName} · {relativeTime(activeSnap.createdAt)}
                          </span>
                        </div>
                        {bombCountdown !== null && armedViewSnapId === activeSnap.id && (
                          <span className="ot-pulse-bomb-timer">{bombCountdown}s</span>
                        )}
                      </div>

                      {activeSnap.bombMode !== "none" && !activeSnap.detonated && armedViewSnapId !== activeSnap.id && (
                        <div className="ot-pulse-bomb-cover">
                          <Bomb size={32} color="#ff5a1f" />
                          <strong style={{ fontSize: 16 }}>
                            {activeSnap.bombMode === "3s" ? "3-Second Bomb Snap" : "1-View Bomb Snap"}
                          </strong>
                          <span style={{ fontSize: 12.5, color: "rgba(244,246,251,0.72)" }}>
                            Self-destructs after opening · Screenshot alerts enabled
                          </span>
                          <button type="button" className="ot-pulse-btn-primary" onClick={() => openBombSnap(activeSnap)}>
                            Tap to Reveal
                          </button>
                        </div>
                      )}

                      <canvas ref={bombCanvasRef} className="ot-pulse-bomb-canvas" />

                      <div className="ot-pulse-widget-bottom">
                        {activeSnap.caption && <p className="ot-pulse-widget-caption">{activeSnap.caption}</p>}
                        {!scribbleMode && (
                          <div className="ot-pulse-reaction-row">
                            {QUICK_REACTIONS.map(emoji => {
                              const count = activeSnap.reactions.filter(r => r.emoji === emoji).length;
                              return (
                                <button
                                  key={emoji}
                                  type="button"
                                  className="ot-pulse-react-btn"
                                  onClick={() => void pulse.reactToSnap(activeSnap.id, emoji)}
                                >
                                  <span>{emoji}</span>
                                  {count > 0 && <span style={{ fontSize: 11.5, fontWeight: 700 }}>{count}</span>}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Shared Scribble Toolbar */}
                    {scribbleMode && (
                      <div className="ot-pulse-scribble-bar">
                        <div className="ot-pulse-swatches">
                          {SCRIBBLE_COLORS.map(color => (
                            <button
                              key={color}
                              type="button"
                              className={`ot-pulse-swatch${scribbleColor === color ? " is-active" : ""}`}
                              style={{ background: color }}
                              onClick={() => setScribbleColor(color)}
                              aria-label={`Select color ${color}`}
                            />
                          ))}
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            className="ot-pulse-btn-secondary"
                            style={{ minHeight: 36, padding: "0 10px", fontSize: 12 }}
                            onClick={() => setDraftStrokes(prev => prev.slice(0, -1))}
                          >
                            Undo
                          </button>
                          <button
                            type="button"
                            className="ot-pulse-btn-primary"
                            style={{ minHeight: 36, padding: "0 12px", fontSize: 12 }}
                            disabled={draftStrokes.length === 0}
                            onClick={async () => {
                              const ok = await pulse.pushScribbleLayer(activeSnap.id, draftStrokes);
                              if (ok) {
                                setDraftStrokes([]);
                                setScribbleMode(false);
                              }
                            }}
                          >
                            Beam Doodle
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Widget Actions */}
                    <div className="ot-pulse-widget-actions">
                      <button
                        type="button"
                        className="ot-pulse-btn-primary"
                        onClick={() => {
                          setCameraForRoulette(false);
                          setCapturedDataUrl(null);
                          setCameraOpen(true);
                        }}
                      >
                        <Camera size={16} />
                        Snap Live
                      </button>
                      <button
                        type="button"
                        className={scribbleMode ? "ot-pulse-btn-primary" : "ot-pulse-btn-secondary"}
                        onClick={() => {
                          setScribbleMode(v => !v);
                          setDraftStrokes([]);
                        }}
                        disabled={activeSnap.detonated}
                      >
                        <PenTool size={15} />
                        {scribbleMode ? "Done" : "Doodle"}
                      </button>
                      <button
                        type="button"
                        className="ot-pulse-btn-secondary"
                        onClick={() => void exportMysteryTeaserCard(activeSnap)}
                      >
                        <Share2 size={15} />
                        Mystery Teaser
                      </button>
                    </div>

                    {/* Swipeable Widget History Strip */}
                    {pulse.snaps.length > 1 && (
                      <div className="ot-pulse-history-strip" role="list" aria-label="Widget photo history">
                        {pulse.snaps.map(s => (
                          <button
                            key={s.id}
                            type="button"
                            className={`ot-pulse-history-thumb${activeSnap.id === s.id ? " is-active" : ""}`}
                            onClick={() => {
                              setSelectedSnapId(s.id);
                              setScribbleMode(false);
                              setDraftStrokes([]);
                            }}
                          >
                            {s.imageUrl ? (
                              <img src={s.imageUrl} alt={s.senderName} referrerPolicy="no-referrer" />
                            ) : (
                              <span style={{ display: "grid", placeItems: "center", width: "100%", height: "100%" }}>
                                <Bomb size={18} color="#ff5a1f" />
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="ot-pulse-card" style={{ textAlign: "center", padding: "32px 20px" }}>
                    <Camera size={32} color="#ff5a1f" style={{ marginBottom: 10 }} />
                    <h2>Your Home-Screen Widget is Ready</h2>
                    <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "rgba(244,246,251,0.68)", lineHeight: 1.5 }}>
                      Snap a live candid photo (camera-only, zero gallery uploads) to beam straight onto your close friends' widgets.
                    </p>
                    <button
                      type="button"
                      className="ot-pulse-btn-primary"
                      onClick={() => {
                        setCameraForRoulette(false);
                        setCapturedDataUrl(null);
                        setCameraOpen(true);
                      }}
                    >
                      <Camera size={17} />
                      Take First Candid Snap
                    </button>
                  </div>
                )}

                {/* Unlocked Daily Roulette Collage */}
                {pulse.roulette && pulse.roulette.hasReplied && pulse.roulette.collage.length > 0 && (
                  <div className="ot-pulse-card" style={{ marginTop: 14 }}>
                    <h2>Today's Roulette Collage</h2>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                      {pulse.roulette.collage.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedSnapId(item.id)}
                          style={{ aspectRatio: "1", borderRadius: 14, overflow: "hidden", border: 0, padding: 0, background: "#1b2030", cursor: "pointer" }}
                        >
                          {item.imageUrl && (
                            <img src={item.imageUrl} alt={item.senderName} referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* ================= TAB 2: INSTANT WALKIE-TALKIE + 6-PAD SOUNDBOARD ================= */}
        {activeTab === "walkie" && (
          <>
            {/* Explicit OS Safety & Consent Controls */}
            <div className="ot-pulse-safety-grid">
              <button
                type="button"
                className={`ot-pulse-safety-btn${pulse.settings.walkieLive ? " is-live" : " is-muted"}`}
                onClick={() => void pulse.updateSettings({ walkieLive: !pulse.settings.walkieLive })}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 750 }}>
                    {pulse.settings.walkieLive ? "Walkie Live" : "Walkie Muted"}
                  </div>
                  <div style={{ fontSize: 11.5, color: "rgba(244,246,251,0.68)" }}>
                    {pulse.settings.walkieLive ? "Auto-plays incoming PTT" : "Incoming audio silenced"}
                  </div>
                </div>
                {pulse.settings.walkieLive ? <Volume2 size={18} color="#22c55e" /> : <VolumeX size={18} color="#f87171" />}
              </button>

              <button
                type="button"
                className={`ot-pulse-safety-btn${pulse.settings.dndActive ? " is-muted" : ""}`}
                onClick={() => void pulse.updateSettings({ dndActive: !pulse.settings.dndActive })}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 750 }}>
                    {pulse.settings.dndActive ? "Focus / DND On" : "Focus Respect"}
                  </div>
                  <div style={{ fontSize: 11.5, color: "rgba(244,246,251,0.68)" }}>
                    {pulse.settings.dndActive ? "Blocks auto-play safely" : "Tap to pause lock-screen"}
                  </div>
                </div>
                <BellOff size={18} color={pulse.settings.dndActive ? "#f87171" : "#94a3b8"} />
              </button>
            </div>

            {/* Friend Selector with Ambient Status Badges */}
            <div className="ot-pulse-friend-rail" role="listbox" aria-label="Select friend for Walkie-Talkie">
              {pulse.friends.length === 0 ? (
                <div className="ot-pulse-friend-chip is-selected" style={{ width: "100%" }}>
                  <strong style={{ fontSize: 13.5 }}>Solo Test Channel</strong>
                  <span className="ot-pulse-friend-meta">Add Close Friends in Stories to stream live to their speaker</span>
                </div>
              ) : (
                pulse.friends.map(friend => {
                  const isOnline = pulse.onlinePeers.some(p => p.userId === friend.id);
                  return (
                    <button
                      key={friend.id}
                      type="button"
                      className={`ot-pulse-friend-chip${selectedFriendId === friend.id ? " is-selected" : ""}`}
                      onClick={() => setSelectedFriendId(friend.id)}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                        <strong style={{ fontSize: 13.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {friend.displayName}
                        </strong>
                        {friend.streakCount > 0 && (
                          <span style={{ fontSize: 11, fontWeight: 700, color: "#ff7a4d", fontVariantNumeric: "tabular-nums" }}>
                            {friend.streakCount}d
                          </span>
                        )}
                      </div>
                      <div className="ot-pulse-friend-meta">
                        {isOnline ? "Online now" : friend.walkieLive && !friend.dndActive ? "Speaker Ready" : "Muted / DND"}
                        {friend.batteryPct !== null && (
                          <span style={{ color: friend.batteryPct <= 10 ? "#f87171" : undefined }}>
                            {" · "}{friend.batteryPct}%{friend.isCharging ? "⚡" : ""}
                          </span>
                        )}
                      </div>
                      {friend.nowPlaying && (
                        <div className="ot-pulse-friend-meta">♪ {friend.nowPlaying}</div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Hold-to-Talk Hero Pad */}
            <section className="ot-pulse-ptt-stage" aria-label="Push to talk controls">
              <div style={{ fontSize: 13, fontWeight: 650, color: "rgba(244,246,251,0.78)" }}>
                {pulse.incomingTalker
                  ? `${pulse.incomingTalker.displayName} is speaking live...`
                  : pulse.isTransmitting
                    ? `Streaming live to ${selectedFriend?.displayName || "your channel"}`
                    : `Hold to speak directly to ${selectedFriend?.displayName || "your circle"}`}
              </div>

              <div className="ot-pulse-ptt-wave" aria-hidden="true">
                {pulse.pttWaveform.map((amp, i) => (
                  <span
                    key={i}
                    className="ot-pulse-ptt-bar"
                    style={{
                      transform: `scaleY(${Math.max(0.12, Math.min(1, pulse.isTransmitting ? amp : pulse.incomingTalker ? 0.45 : 0.14))})`,
                      opacity: pulse.isTransmitting || pulse.incomingTalker ? 0.95 : 0.32,
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                className={`ot-pulse-ptt-btn${pulse.isTransmitting ? " is-active" : ""}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  void pulse.startWalkieTalk(targetRecipientId);
                }}
                onPointerUp={pulse.stopWalkieTalk}
                onPointerCancel={pulse.stopWalkieTalk}
                onPointerLeave={pulse.stopWalkieTalk}
              >
                <Mic size={34} strokeWidth={2.2} />
                <span>{pulse.isTransmitting ? "LIVE ON AIR" : "HOLD TO TALK"}</span>
              </button>
            </section>

            {/* 6-Button Custom Soundboard Drops */}
            <section className="ot-pulse-card" aria-label="6-button soundboard">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <h2 style={{ margin: 0 }}>Soundboard Drops</h2>
                <button
                  type="button"
                  className="ot-pulse-btn-secondary"
                  style={{ minHeight: 34, padding: "0 10px", fontSize: 11.5 }}
                  onClick={() => void pulse.recordCustomSoundboardClip()}
                  disabled={pulse.recordingCustomClip}
                >
                  {pulse.recordingCustomClip ? "Recording 3s..." : pulse.customClipBase64 ? "Re-record 3s Clip" : "Record 3s Clip"}
                </button>
              </div>
              <div className="ot-pulse-soundboard">
                {SOUNDBOARD_PADS.map(pad => (
                  <button
                    key={pad.id}
                    type="button"
                    className="ot-pulse-pad"
                    onClick={() => {
                      if (pad.id === "custom-clip" && !pulse.customClipBase64) {
                        void pulse.recordCustomSoundboardClip();
                      } else {
                        pulse.fireSoundboardDrop(targetRecipientId, pad.id);
                      }
                    }}
                  >
                    <strong>{pad.short}</strong>
                    <span>{pad.label}</span>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {/* ================= TAB 3: TACTILE HAPTIC STRIKES ================= */}
        {activeTab === "strikes" && (
          <>
            <div className="ot-pulse-friend-rail">
              {pulse.friends.length === 0 ? (
                <div className="ot-pulse-friend-chip is-selected" style={{ width: "100%" }}>
                  <strong style={{ fontSize: 13.5 }}>Preview Mode (Self)</strong>
                  <span className="ot-pulse-friend-meta">Tap any strike below to feel the full-screen physics & haptic audio</span>
                </div>
              ) : (
                pulse.friends.map(friend => (
                  <button
                    key={friend.id}
                    type="button"
                    className={`ot-pulse-friend-chip${selectedFriendId === friend.id ? " is-selected" : ""}`}
                    onClick={() => setSelectedFriendId(friend.id)}
                  >
                    <strong style={{ fontSize: 13.5 }}>{friend.displayName}</strong>
                    <span className="ot-pulse-friend-meta">@{friend.username}</span>
                  </button>
                ))
              )}
            </div>

            <div className="ot-pulse-strikes-grid">
              {([
                {
                  type: "slam" as StrikeType,
                  title: "Hammer Drop / Slam",
                  desc: "Violent screen shake, heavy sub-bass thud, triple-thump haptic impact.",
                  bg: "rgba(255, 90, 31, 0.16)",
                  color: "#ff5a1f",
                  icon: <Hammer size={24} />,
                },
                {
                  type: "kiss" as StrikeType,
                  title: "Kiss Stamp",
                  desc: "Soft rising flutter haptic pattern, lip-print animation, and crisp pop.",
                  bg: "rgba(244, 63, 94, 0.16)",
                  color: "#f43f5e",
                  icon: <Sparkles size={24} />,
                },
                {
                  type: "heart" as StrikeType,
                  title: "Heart-Thump",
                  desc: "Realistic lub-dub double-beat haptic pulse and warm radial glow.",
                  bg: "rgba(239, 68, 68, 0.16)",
                  color: "#ef4444",
                  icon: <Heart size={24} />,
                },
              ]).map(item => (
                <button
                  key={item.type}
                  type="button"
                  className="ot-pulse-strike-card"
                  onClick={() => void pulse.sendHapticStrike(targetRecipientId, item.type)}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
                    <span className="ot-pulse-strike-icon" style={{ background: item.bg, color: item.color }}>
                      {item.icon}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 15.5, fontWeight: 750, marginBottom: 3 }}>{item.title}</div>
                      <div style={{ fontSize: 12.5, color: "rgba(244,246,251,0.66)", lineHeight: 1.4 }}>{item.desc}</div>
                    </div>
                  </div>
                  <Zap size={18} color={item.color} />
                </button>
              ))}
            </div>

            {pulse.strikes.length > 0 && (
              <div className="ot-pulse-card">
                <h2>Recent Strikes</h2>
                {pulse.strikes.slice(0, 6).map(st => (
                  <div key={st.id} className="ot-pulse-perm-row">
                    <span style={{ fontSize: 13.5, fontWeight: 650 }}>
                      {st.senderName} sent {st.strikeType === "slam" ? "Hammer Slam" : st.strikeType === "kiss" ? "Kiss" : "Heart-Thump"}
                    </span>
                    <span style={{ fontSize: 12, color: "rgba(244,246,251,0.58)", fontVariantNumeric: "tabular-nums" }}>
                      {relativeTime(st.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ================= TAB 4: CIRCLE PERMISSIONS, AMBIENT STATUS & APP ICONS ================= */}
        {activeTab === "circle" && (
          <>
            {/* Ambient Status Controls */}
            <section className="ot-pulse-card">
              <h2>Your Ambient Status</h2>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5 }}>
                  {pulse.settings.isCharging ? <BatteryCharging size={18} color="#22c55e" /> : <BatteryLow size={18} color={(pulse.settings.batteryPct ?? 100) <= 10 ? "#f87171" : "#94a3b8"} />}
                  <span>
                    Battery sharing: {pulse.settings.shareBattery
                      ? (pulse.settings.batteryPct !== null ? `${pulse.settings.batteryPct}%` : "Auto")
                      : "Hidden"}
                  </span>
                </div>
                <button
                  type="button"
                  className="ot-pulse-btn-secondary"
                  style={{ minHeight: 36, fontSize: 12 }}
                  onClick={() => void pulse.updateSettings({ shareBattery: !pulse.settings.shareBattery })}
                >
                  {pulse.settings.shareBattery ? "Hide Battery" : "Share Battery"}
                </button>
              </div>

              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <input
                  type="text"
                  className="ot-pulse-input"
                  placeholder="Now playing track (Spotify / Apple Music)..."
                  value={nowPlayingDraft}
                  maxLength={90}
                  onChange={e => setNowPlayingDraft(e.target.value)}
                />
                <button
                  type="button"
                  className="ot-pulse-btn-primary"
                  onClick={() => {
                    void pulse.updateSettings({ nowPlaying: nowPlayingDraft });
                    callbacks.onToast?.("Ambient Now Playing synced to your circle.");
                  }}
                >
                  <Music size={15} />
                  Sync
                </button>
              </div>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {(["chilling", "walking", "driving", "working"] as ActivityState[]).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    className={pulse.settings.activityState === mode ? "ot-pulse-btn-primary" : "ot-pulse-btn-secondary"}
                    style={{ minHeight: 36, fontSize: 12, textTransform: "capitalize" }}
                    onClick={() => void pulse.updateSettings({ activityState: mode })}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </section>

            {/* Per-Friend Granular Permissions */}
            <section className="ot-pulse-card">
              <h2>Friend Permissions</h2>
              {pulse.friends.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: "rgba(244,246,251,0.64)" }}>
                  People in your Close Friends or following list appear here with independent Walkie-Talkie and Widget toggles.
                </p>
              ) : (
                pulse.friends.map(friend => (
                  <div key={friend.id} className="ot-pulse-perm-row">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{friend.displayName}</div>
                      <div style={{ fontSize: 12, color: "rgba(244,246,251,0.6)", fontVariantNumeric: "tabular-nums" }}>
                        @{friend.username} · {friend.streakCount}d streak
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className={friend.canWalkieTalkie ? "ot-pulse-btn-primary" : "ot-pulse-btn-secondary"}
                        style={{ minHeight: 36, padding: "0 10px", fontSize: 11.5 }}
                        onClick={() => void pulse.updateFriendPermission(friend.id, { canWalkieTalkie: !friend.canWalkieTalkie })}
                      >
                        <Mic size={13} />
                        {friend.canWalkieTalkie ? "Walkie On" : "Walkie Off"}
                      </button>
                      <button
                        type="button"
                        className={friend.showOnWidget ? "ot-pulse-btn-primary" : "ot-pulse-btn-secondary"}
                        style={{ minHeight: 36, padding: "0 10px", fontSize: 11.5 }}
                        onClick={() => void pulse.updateFriendPermission(friend.id, { showOnWidget: !friend.showOnWidget })}
                      >
                        <Camera size={13} />
                        {friend.showOnWidget ? "Widget On" : "Hidden"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* Custom App Icon Unlocks */}
            <section className="ot-pulse-card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <h2 style={{ margin: 0 }}>App Icon Unlocks</h2>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#ff7a4d", fontVariantNumeric: "tabular-nums" }}>
                  <Flame size={13} style={{ display: "inline", verticalAlign: "-2px" }} /> {pulse.maxStreak}d best streak
                </span>
              </div>
              <div className="ot-pulse-icon-grid">
                {pulse.appIcons.map(icon => {
                  const active = pulse.settings.activeAppIcon === icon.id;
                  return (
                    <button
                      key={icon.id}
                      type="button"
                      className={`ot-pulse-app-icon-tile${active ? " is-active" : ""}`}
                      disabled={!icon.unlocked}
                      onClick={() => {
                        void pulse.updateSettings({ activeAppIcon: icon.id });
                        callbacks.onToast?.(`App icon switched to ${icon.label}.`);
                      }}
                    >
                      <span className="ot-pulse-app-icon-swatch" style={{ background: icon.accent }}>
                        {icon.unlocked ? (active ? <Check size={20} /> : <Radio size={20} />) : <Lock size={18} />}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 700 }}>{icon.label}</span>
                      <span style={{ fontSize: 10.5, color: "rgba(244,246,251,0.58)", fontVariantNumeric: "tabular-nums" }}>
                        {icon.requiredStreak === 0 ? "Unlocked" : `${icon.requiredStreak}d streak`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Full-Screen Incoming / Preview Strike Overlay */}
      {pulse.activeStrike && (
        <div
          className={`ot-pulse-strike-overlay${
            pulse.activeStrike.strikeType === "kiss"
              ? " is-kiss"
              : pulse.activeStrike.strikeType === "heart"
                ? " is-heart"
                : ""
          }`}
          aria-live="assertive"
        >
          <div className="ot-pulse-strike-emblem">
            {pulse.activeStrike.strikeType === "slam"
              ? "🔨"
              : pulse.activeStrike.strikeType === "kiss"
                ? "💋"
                : "❤️"}
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#ffffff" }}>
            {pulse.activeStrike.strikeType === "slam"
              ? "HAMMER SLAM!"
              : pulse.activeStrike.strikeType === "kiss"
                ? "KISS STAMP"
                : "HEART-THUMP"}
          </div>
          <div style={{ fontSize: 14, color: "rgba(255,255,255,0.85)" }}>
            from {pulse.activeStrike.senderName}
          </div>
        </div>
      )}

      {/* Bottom Thumb-Zone Navigation */}
      <nav className="ot-pulse-nav" aria-label="Oldtime Pulse sections">
        {([
          ["widget", "Widget", <Camera size={20} key="w" />],
          ["walkie", "Walkie", <Mic size={20} key="k" />],
          ["strikes", "Strikes", <Zap size={20} key="s" />],
          ["circle", "Circle", <Shield size={20} key="c" />],
        ] as const).map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            className={`ot-pulse-nav-btn${activeTab === id ? " is-active" : ""}`}
            onClick={() => setActiveTab(id)}
          >
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default PulseHub;
