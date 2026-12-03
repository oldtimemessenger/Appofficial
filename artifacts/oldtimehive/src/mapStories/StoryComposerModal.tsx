import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Globe,
  ImageIcon,
  Lock,
  MapPin,
  RefreshCw,
  Send,
  Smile,
  Star,
  TypeIcon,
  VenueCategoryIcon,
  X,
} from "./icons";
import type {
  MapFriend,
  MapStoryItem,
  MapVenue,
  PlaceReviewItem,
  StoryPublishTier,
} from "./types";
import { COMPOSER_STICKERS, QUICK_VIBE_TAGS } from "./seedMapData";

interface StoryComposerModalProps {
  venues: MapVenue[];
  me: any;
  anchor?: { lat: number; lon: number; city: string };
  initialVenueId?: string;
  initialReviewMode?: boolean;
  targetFriend?: MapFriend | null;
  onPublish: (payload: {
    story: MapStoryItem;
    review?: PlaceReviewItem;
    targetFriend?: MapFriend | null;
  }) => void;
  onClose: () => void;
}

const MAX_VIDEO_MS = 15_000;
const HOLD_THRESHOLD_MS = 260;

export function StoryComposerModal({
  venues,
  me,
  anchor,
  initialVenueId,
  initialReviewMode = false,
  targetFriend = null,
  onPublish,
  onClose,
}: StoryComposerModalProps) {
  // Stage: "camera" (instant live camera capture) | "preview" (ready to 1-tap post)
  const [stage, setStage] = useState<"camera" | "preview">("camera");
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");

  // Captured / uploaded media
  const [mediaUrl, setMediaUrl] = useState<string>("");
  const [mediaKind, setMediaKind] = useState<"photo" | "video">("photo");

  // Long-press video recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordMs, setRecordMs] = useState(0);

  // Lightweight optional story tools (zero mandatory fields or titles!)
  const [overlayText, setOverlayText] = useState("");
  const [showTextBar, setShowTextBar] = useState(false);
  const [showStickerBar, setShowStickerBar] = useState(false);
  const [stickers, setStickers] = useState<string[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string>(
    initialVenueId || venues[0]?.id || ""
  );
  const [venuePickerOpen, setVenuePickerOpen] = useState(false);

  // Fast 1-tap privacy pills + optional Place Review
  const [publishTier, setPublishTier] = useState<StoryPublishTier>(
    initialReviewMode ? "public_map_24h" : "friends_only"
  );
  const [alsoReview, setAlsoReview] = useState<boolean>(initialReviewMode);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewVibes, setReviewVibes] = useState<string[]>(["#Aesthetic"]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const holdTimerRef = useRef<number | null>(null);
  const recordIntervalRef = useRef<number | null>(null);
  const recordStartRef = useRef<number>(0);
  const pointerActiveRef = useRef<boolean>(false);
  const recordedThisPressRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedVenue = venues.find((v) => v.id === selectedVenueId) || venues[0] || null;

  const stopCamera = useCallback(() => {
    if (recordIntervalRef.current) {
      window.clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
    setIsRecording(false);
    setRecordMs(0);
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopCamera();
      setCameraError("");
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera unavailable here — tap Upload to share a photo or video.");
        return;
      }
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: mode, width: { ideal: 1080 }, height: { ideal: 1920 } },
            audio: true,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: mode },
            audio: false,
          });
        }
        streamRef.current = stream;
        setCameraReady(true);
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            void videoRef.current.play().catch(() => {});
          }
        });
      } catch {
        setCameraError("Allow camera access or tap Upload to pick a photo or video.");
      }
    },
    [stopCamera]
  );

  // Auto-open live camera immediately
  useEffect(() => {
    if (stage === "camera") {
      void startCamera(facingMode);
    }
    return () => {
      stopCamera();
    };
  }, [stage, facingMode, startCamera, stopCamera]);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    if (video && video.videoWidth > 0) {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        if (facingMode === "user") {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        setMediaUrl(canvas.toDataURL("image/jpeg", 0.9));
        setMediaKind("photo");
        stopCamera();
        setStage("preview");
        return;
      }
    }
    fileInputRef.current?.click();
  }, [facingMode, stopCamera]);

  const finishVideoRecording = useCallback(() => {
    if (recordIntervalRef.current) {
      window.clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    setIsRecording(false);
  }, []);

  const startVideoRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") {
      capturePhoto();
      return;
    }
    chunksRef.current = [];
    const mimeCandidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
      "video/mp4",
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || "";

    try {
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
        if (blob.size > 0) {
          const objectUrl = URL.createObjectURL(blob);
          setMediaUrl(objectUrl);
          setMediaKind("video");
          stopCamera();
          setStage("preview");
        }
      };

      recorder.start(150);
      setIsRecording(true);
      recordStartRef.current = Date.now();
      setRecordMs(0);
      recordIntervalRef.current = window.setInterval(() => {
        const elapsed = Date.now() - recordStartRef.current;
        setRecordMs(elapsed);
        if (elapsed >= MAX_VIDEO_MS) {
          finishVideoRecording();
        }
      }, 60);
    } catch {
      capturePhoto();
    }
  }, [capturePhoto, finishVideoRecording, stopCamera]);

  // Center Shutter: Click = Photo, Long-press = Video
  const handleShutterDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    pointerActiveRef.current = true;
    recordedThisPressRef.current = false;
    holdTimerRef.current = window.setTimeout(() => {
      if (!pointerActiveRef.current) return;
      recordedThisPressRef.current = true;
      startVideoRecording();
    }, HOLD_THRESHOLD_MS);
  };

  const handleShutterUp = () => {
    if (!pointerActiveRef.current) return;
    pointerActiveRef.current = false;
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (recordedThisPressRef.current) {
      finishVideoRecording();
    } else {
      capturePhoto();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    const isVid = file.type.startsWith("video/");
    if (isVid) {
      setMediaUrl(URL.createObjectURL(file));
      setMediaKind("video");
      setStage("preview");
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setMediaUrl(reader.result);
          setMediaKind("photo");
          setStage("preview");
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const toggleSticker = (em: string) => {
    setStickers((prev) =>
      prev.includes(em) ? prev.filter((x) => x !== em) : [...prev.slice(-4), em]
    );
  };

  const toggleVibeTag = (tag: string) => {
    setReviewVibes((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev.slice(0, 3), tag]
    );
  };

  const handlePublish = () => {
    if (!mediaUrl) return;
    const now = Date.now();
    const myId = String(me?.id || "me");
    const myName = String(me?.name || me?.displayName || me?.username || "You");
    const myHandle = String(
      me?.username || myName.toLowerCase().replace(/[^a-z0-9]/g, "") || "you"
    );
    const myAvatar = String(me?.avatar || "");
    const targetVenue = selectedVenue || {
      id: `loc:${(anchor?.lat ?? 0).toFixed(3)},${(anchor?.lon ?? 0).toFixed(3)}`,
      name: anchor?.city || "Current Location",
      city: anchor?.city || "Nearby",
      lat: anchor?.lat ?? 0,
      lon: anchor?.lon ?? 0,
    };

    const story: MapStoryItem = {
      id: `user-story-${now}`,
      venueId: targetVenue.id,
      venueName: targetVenue.name,
      venueCity: targetVenue.city,
      authorId: myId,
      authorHandle: myHandle,
      authorName: myName,
      authorAvatarUrl: /avatar\.svg$/i.test(myAvatar) ? "" : myAvatar,
      authorAvatarBg: "#0ea5e9",
      mediaUrl,
      mediaKind,
      caption: overlayText.trim() || `Live from ${targetVenue.name}`,
      overlayText: overlayText.trim() || undefined,
      stickers: stickers.length ? stickers : undefined,
      createdAt: now,
      expiresAt: now + 24 * 60 * 60 * 1000,
      visibility: publishTier,
      viewsCount: 1,
      reactionsCount: 0,
      lat: targetVenue.lat,
      lon: targetVenue.lon,
    };

    const review: PlaceReviewItem | undefined =
      alsoReview
        ? {
            id: `user-rev-${now}`,
            venueId: targetVenue.id,
            authorId: myId,
            authorHandle: myHandle,
            authorName: myName,
            authorAvatarUrl: /avatar\.svg$/i.test(myAvatar) ? "" : myAvatar,
            authorAvatarBg: "#0ea5e9",
            mediaUrl,
            mediaKind,
            rating: reviewRating,
            caption: overlayText.trim() || `Checked out ${targetVenue.name}`,
            vibeTags: reviewVibes.length ? reviewVibes : ["#Aesthetic"],
            helpfulCount: 1,
            isHelpful: true,
            createdAt: now,
          }
        : undefined;

    stopCamera();
    onPublish({ story, review, targetFriend });
  };

  const recordPct = Math.min(1, recordMs / MAX_VIDEO_MS);
  const ringCircumference = 2 * Math.PI * 38;
  const ringOffset = ringCircumference * (1 - recordPct);
  const recordSec = Math.floor(recordMs / 1000);

  return (
    <div
      className="ms-cam-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Story Camera"
    >
      <div className="ms-cam-stage">
        {/* Full-bleed Live Camera or Captured Media Preview */}
        {stage === "camera" ? (
          cameraReady ? (
            <video
              ref={videoRef}
              className={`ms-cam-media${facingMode === "user" ? " is-mirrored" : ""}`}
              autoPlay
              playsInline
              muted
            />
          ) : (
            <div
              className="ms-cam-media is-fallback"
              style={{
                background: "radial-gradient(circle at 50% 35%, #18181b 0%, #09090b 100%)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                color: "rgba(255,255,255,0.72)",
                padding: 24,
                textAlign: "center",
              }}
            >
              <Camera size={34} />
              <span style={{ fontSize: 14, fontWeight: 600 }}>Ready to capture</span>
            </div>
          )
        ) : mediaKind === "video" ? (
          <video
            src={mediaUrl}
            className="ms-cam-media"
            autoPlay
            loop
            playsInline
            muted
          />
        ) : (
          <img
            src={mediaUrl}
            alt="Story preview"
            className="ms-cam-media"
            referrerPolicy="no-referrer"
          />
        )}

        <div className="ms-cam-scrim-top" aria-hidden="true" />
        <div className="ms-cam-scrim-bottom" aria-hidden="true" />

        {/* Top Bar */}
        <header className="ms-cam-top">
          <button
            type="button"
            className="ms-cam-icon-btn"
            onClick={() => {
              if (stage === "preview") {
                setStage("camera");
              } else {
                stopCamera();
                onClose();
              }
            }}
            aria-label={stage === "preview" ? "Retake" : "Close camera"}
          >
            <X size={20} />
          </button>

          {isRecording ? (
            <div className="ms-cam-rec-pill" role="status">
              <span className="ms-cam-rec-dot" />
              <span>0:{String(recordSec).padStart(2, "0")}</span>
            </div>
          ) : (
            <button
              type="button"
              className="ms-cam-loc-chip"
              onClick={() => setVenuePickerOpen((v) => !v)}
            >
              <MapPin size={13} />
              <span>
                {targetFriend
                  ? `To ${targetFriend.firstName}`
                  : selectedVenue?.name || "Tag place"}
              </span>
            </button>
          )}

          {stage === "preview" ? (
            <div className="ms-cam-top-tools">
              <button
                type="button"
                className={`ms-cam-icon-btn${showTextBar ? " is-active" : ""}`}
                onClick={() => {
                  setShowTextBar((v) => !v);
                  setShowStickerBar(false);
                }}
                aria-label="Add text"
              >
                <TypeIcon size={18} />
              </button>
              <button
                type="button"
                className={`ms-cam-icon-btn${showStickerBar ? " is-active" : ""}`}
                onClick={() => {
                  setShowStickerBar((v) => !v);
                  setShowTextBar(false);
                }}
                aria-label="Add stickers"
              >
                <Smile size={18} />
              </button>
            </div>
          ) : (
            <span style={{ width: 40 }} />
          )}
        </header>

        {/* Venue Quick Picker Popover */}
        {venuePickerOpen && (
          <div className="ms-cam-venue-popover">
            {venues.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`ms-cam-venue-pill${selectedVenueId === v.id ? " is-active" : ""}`}
                onClick={() => {
                  setSelectedVenueId(v.id);
                  setVenuePickerOpen(false);
                }}
              >
                <VenueCategoryIcon category={v.category} size={14} />
                <span>{v.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Live Overlay Text & Stickers */}
        {(overlayText || stickers.length > 0) && stage === "preview" && (
          <div className="ms-comp-live-overlay">
            {overlayText && <div className="ms-viewer-overlay-text">{overlayText}</div>}
            {stickers.length > 0 && (
              <div className="ms-viewer-stickers">
                {stickers.map((st, idx) => (
                  <span key={`${st}-${idx}`}>{st}</span>
                ))}
              </div>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          hidden
          onChange={handleFileUpload}
        />

        {/* BOTTOM CONTROLS: CAMERA CAPTURE vs 1-TAP POST */}
        {stage === "camera" ? (
          <footer className="ms-cam-footer">
            {cameraError && <p className="ms-cam-hint">{cameraError}</p>}

            <p className="ms-cam-shutter-hint">Tap for photo · Hold for video</p>

            <div className="ms-cam-controls-row">
              {/* Upload Photo or Video */}
              <button
                type="button"
                className="ms-cam-side-btn"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload photo or video"
              >
                <ImageIcon size={21} />
                <span>Upload</span>
              </button>

              {/* Center Shutter: Click = Photo, Long Press = Video */}
              <button
                type="button"
                className={`ms-cam-shutter${isRecording ? " is-recording" : ""}`}
                onPointerDown={handleShutterDown}
                onPointerUp={handleShutterUp}
                onPointerCancel={handleShutterUp}
                onPointerLeave={() => {
                  if (isRecording) handleShutterUp();
                }}
                aria-label="Tap to take photo, hold to record video"
              >
                <svg className="ms-cam-shutter-ring" viewBox="0 0 84 84">
                  <circle
                    cx="42"
                    cy="42"
                    r="38"
                    fill="none"
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="4"
                  />
                  {isRecording && (
                    <circle
                      cx="42"
                      cy="42"
                      r="38"
                      fill="none"
                      stroke="#facc15"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      transform="rotate(-90 42 42)"
                    />
                  )}
                </svg>
                <span className="ms-cam-shutter-core" />
              </button>

              {/* Flip Camera */}
              <button
                type="button"
                className="ms-cam-side-btn"
                onClick={() =>
                  setFacingMode((m) => (m === "environment" ? "user" : "environment"))
                }
                aria-label="Flip camera"
              >
                <RefreshCw size={20} />
                <span>Flip</span>
              </button>
            </div>
          </footer>
        ) : (
          <footer className="ms-cam-preview-foot">
            {showTextBar && (
              <input
                type="text"
                className="ms-cam-text-input"
                maxLength={80}
                value={overlayText}
                onChange={(e) => setOverlayText(e.target.value)}
                placeholder="Type caption overlay…"
                autoFocus
              />
            )}

            {showStickerBar && (
              <div className="ms-sticker-strip">
                {COMPOSER_STICKERS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className={`ms-sticker-btn${stickers.includes(em) ? " is-active" : ""}`}
                    onClick={() => toggleSticker(em)}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            {alsoReview && (
              <div className="ms-cam-review-strip">
                <div className="ms-star-picker">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`ms-star-btn${n <= reviewRating ? " is-on" : ""}`}
                      onClick={() => setReviewRating(n)}
                      aria-label={`${n} stars`}
                    >
                      <Star
                        size={19}
                        fill={n <= reviewRating ? "#facc15" : "none"}
                        stroke={n <= reviewRating ? "#facc15" : "currentColor"}
                      />
                    </button>
                  ))}
                  <span className="ms-star-score ms-tabular">{reviewRating}.0 ★</span>
                </div>
                <div className="ms-vibe-tag-row">
                  {QUICK_VIBE_TAGS.slice(0, 5).map((tag) => {
                    const active = reviewVibes.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        className={`ms-vibe-tag-btn${active ? " is-active" : ""}`}
                        onClick={() => toggleVibeTag(tag)}
                      >
                        {active && <Check size={11} />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Fast Audience Pills (Zero Forms) */}
            {!targetFriend && (
              <div className="ms-cam-tier-pills">
                <button
                  type="button"
                  className={`ms-cam-tier-pill${publishTier === "friends_only" ? " is-on" : ""}`}
                  onClick={() => setPublishTier("friends_only")}
                >
                  <Lock size={13} />
                  <span>Friends Only</span>
                </button>
                <button
                  type="button"
                  className={`ms-cam-tier-pill${publishTier === "public_map_24h" ? " is-on" : ""}`}
                  onClick={() => setPublishTier("public_map_24h")}
                >
                  <Globe size={13} />
                  <span>Story Map 24h</span>
                </button>
                <button
                  type="button"
                  className={`ms-cam-tier-pill${alsoReview ? " is-on" : ""}`}
                  onClick={() => setAlsoReview((v) => !v)}
                >
                  <Star size={13} />
                  <span>Place Review</span>
                </button>
              </div>
            )}

            {/* 1-Tap Post Bar */}
            <div className="ms-cam-send-row">
              <button
                type="button"
                className="ms-cam-retake-btn"
                onClick={() => setStage("camera")}
              >
                <Camera size={16} />
                <span>Retake</span>
              </button>

              <button
                type="button"
                className="ms-cam-post-btn"
                onClick={handlePublish}
              >
                <span>
                  {targetFriend ? `Send to ${targetFriend.firstName}` : "Post Story"}
                </span>
                <Send size={16} />
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
