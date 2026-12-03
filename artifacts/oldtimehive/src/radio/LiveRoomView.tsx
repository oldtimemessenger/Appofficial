import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Camera,
  CameraOff,
  Check,
  ChevronDown,
  Crown,
  Eye,
  Hand,
  HelpCircle,
  Image as ImageIcon,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Pin,
  Radio,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Sparkles,
  UserMinus,
  UserPlus,
  Users,
  Video,
  X,
} from "lucide-react";
import {
  LIVE_COVERS,
  LIVE_REACTIONS,
  VIDEO_FILTERS,
  VIDEO_QUALITY_PRESETS,
  type LiveRole,
  type LiveRoomState,
  type LiveSpeaker,
  type LiveUserSummary,
  type VideoFilterId,
  type VideoQualityPresetId,
} from "./types";
import { liveEngine } from "./liveClient";

interface LiveRoomViewProps {
  state: LiveRoomState;
  currentUser: LiveUserSummary | null;
}

type DrawerTab = null | "people" | "qa" | "poll" | "studio";

const DEFAULT_AVATAR = "/app/avatar.svg";

function formatElapsed(startedAt: number, now: number): string {
  const sec = Math.max(0, Math.floor((now - startedAt) / 1000));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(rem)}` : `${pad(mins)}:${pad(rem)}`;
}

/** Stable video element that attaches a MediaStream cleanly without flicker or iOS autoplay stall. */
const StreamVideo: React.FC<{
  stream: MediaStream | null;
  muted?: boolean;
  mirrored?: boolean;
  filterId?: VideoFilterId;
  className?: string;
}> = ({ stream, muted = false, mirrored = false, filterId = "natural", className = "" }) => {
  const ref = useRef<HTMLVideoElement | null>(null);
  const filterCss = VIDEO_FILTERS.find((f) => f.id === filterId)?.cssFilter || "none";
  const videoTrackId = stream?.getVideoTracks()[0]?.id || "";

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = muted;
    el.playsInline = true;
    el.setAttribute("playsinline", "true");
    el.setAttribute("webkit-playsinline", "true");
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    if (stream) {
      void el.play().catch(() => {});
    }
  }, [stream, videoTrackId, muted]);

  return (
    <video
      ref={ref}
      className={`ot-live-video-el${mirrored ? " is-mirrored" : ""} ${className}`}
      style={{ filter: filterCss }}
      muted={muted}
      playsInline
      autoPlay
      onLoadedMetadata={(e) => {
        const el = e.currentTarget;
        el.muted = muted;
        void el.play().catch(() => {});
      }}
    />
  );
};

/** 4-bar live audio equalizer animation driven by real speaking intensity. */
const AudioWaveBars: React.FC<{ level: number; active: boolean; compact?: boolean }> = ({
  level,
  active,
  compact = false,
}) => {
  const heights = active
    ? [
        Math.max(26, Math.min(100, 32 + level * 75)),
        Math.max(36, Math.min(100, 48 + level * 95)),
        Math.max(28, Math.min(100, 38 + level * 85)),
        Math.max(22, Math.min(100, 28 + level * 65)),
      ]
    : [22, 22, 22, 22];

  return (
    <span className={`ot-live-eq${active ? " is-active" : ""}${compact ? " is-compact" : ""}`} aria-hidden="true">
      {heights.map((h, idx) => (
        <span
          key={idx}
          className="ot-live-eq-bar"
          style={{
            transform: `scaleY(${(h / 100).toFixed(2)})`,
            transitionDelay: `${idx * 25}ms`,
          }}
        />
      ))}
    </span>
  );
};

export const LiveRoomView: React.FC<LiveRoomViewProps> = ({ state, currentUser }) => {
  const [drawer, setDrawer] = useState<DrawerTab>(null);
  const [chatDraft, setChatDraft] = useState("");
  const [qaDraft, setQaDraft] = useState("");
  const [topicDraft, setTopicDraft] = useState("");
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [showReactionTray, setShowReactionTray] = useState(false);
  const [showFilterStrip, setShowFilterStrip] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const lastTapRef = useRef<number>(0);

  const myId = state.selfUserId || currentUser?.id || "";
  const myUsername = (currentUser?.username || "").toLowerCase();
  const isHost = state.selfRole === "host";
  const isSpeaker = state.selfRole === "host" || state.selfRole === "speaker";

  const matchesSelf = (sp: { userId: string; username?: string }) => {
    if (myId && sp.userId === myId) return true;
    if (currentUser?.id && sp.userId === currentUser.id) return true;
    if (myUsername && sp.username && sp.username.toLowerCase() === myUsername) return true;
    return false;
  };

  useEffect(() => {
    if (!state.station) return;
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [state.station?.id]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [state.messages.length, state.stageMode]);

  // Build list of active live video feeds (local + remote speakers who have cameras ON)
  const videoTiles = useMemo(() => {
    const tiles: Array<{
      userId: string;
      displayName: string;
      username: string;
      avatar: string;
      role: "host" | "speaker";
      isSelf: boolean;
      isMuted: boolean;
      stream: MediaStream | null;
      filterId: VideoFilterId;
      mirrored: boolean;
    }> = [];

    const hasLiveLocalVideo = Boolean(
      state.selfCameraOn &&
      state.localStream?.getVideoTracks().some((t) => t.readyState === "live"),
    );

    const speakersList: LiveSpeaker[] = state.speakers.length
      ? state.speakers
      : state.station && isSpeaker && currentUser
        ? [
            {
              userId: myId || currentUser.id,
              username: currentUser.username,
              displayName: currentUser.displayName,
              avatar: currentUser.avatar,
              role: isHost ? "host" : "speaker",
              isMuted: state.selfMuted,
              isVerified: Boolean(state.usage?.isVerified),
            },
          ]
        : [];

    let selfAdded = false;
    for (const sp of speakersList) {
      const isSelf = matchesSelf(sp);
      if (isSelf) {
        if (hasLiveLocalVideo && state.localStream) {
          selfAdded = true;
          tiles.push({
            userId: sp.userId,
            displayName: sp.displayName,
            username: sp.username,
            avatar: sp.avatar,
            role: sp.role,
            isSelf: true,
            isMuted: state.selfMuted,
            stream: state.localStream,
            filterId: state.selfFilter,
            mirrored: state.selfMirrored,
          });
        }
      } else {
        const remote = state.remoteStreams[sp.userId] || null;
        const meta = state.peerMedia[sp.userId];
        const hasVideoTrack = Boolean(remote?.getVideoTracks().some((t) => t.readyState === "live"));
        if (hasVideoTrack || meta?.cameraOn) {
          tiles.push({
            userId: sp.userId,
            displayName: sp.displayName,
            username: sp.username,
            avatar: sp.avatar,
            role: sp.role,
            isSelf: false,
            isMuted: sp.isMuted,
            stream: remote,
            filterId: meta?.filter || "natural",
            mirrored: meta?.mirrored ?? false,
          });
        }
      }
    }

    // Ironclad fallback: if local camera is ON, NEVER hide our own live feed due to roster sync lag
    if (hasLiveLocalVideo && !selfAdded && state.localStream) {
      tiles.unshift({
        userId: myId || "self",
        displayName: currentUser?.displayName || state.station?.host.displayName || "You",
        username: currentUser?.username || state.station?.host.username || "you",
        avatar: currentUser?.avatar || state.station?.host.avatar || DEFAULT_AVATAR,
        role: isHost ? "host" : "speaker",
        isSelf: true,
        isMuted: state.selfMuted,
        stream: state.localStream,
        filterId: state.selfFilter,
        mirrored: state.selfMirrored,
      });
    }

    return tiles;
  }, [
    state.speakers,
    state.station,
    state.selfCameraOn,
    state.localStream,
    state.selfFilter,
    state.selfMirrored,
    state.selfMuted,
    state.remoteStreams,
    state.peerMedia,
    state.usage?.isVerified,
    isSpeaker,
    isHost,
    currentUser,
    myId,
    myUsername,
  ]);

  const activeStageMode = state.stageMode === "video" && videoTiles.length > 0 ? "video" : "space";

  const spotlightQuestion = useMemo(
    () => state.questions.find((q) => q.id === state.spotlightQuestionId) || null,
    [state.questions, state.spotlightQuestionId],
  );

  if (state.connectionState === "idle" || !state.station) {
    return null;
  }

  const handleStageDoubleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      const rect = e.currentTarget.getBoundingClientRect();
      const xPct = rect.width > 0 ? ((e.clientX - rect.left) / rect.width) * 100 : 50;
      liveEngine.sendReaction("heart", xPct);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    liveEngine.sendChatMessage(chatDraft);
    setChatDraft("");
  };

  const handleSendQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaDraft.trim()) return;
    liveEngine.submitQuestion(qaDraft);
    setQaDraft("");
  };

  const handleCreatePoll = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!pollQuestion.trim() || cleaned.length < 2) return;
    liveEngine.createPoll(pollQuestion, cleaned);
    setPollQuestion("");
    setPollOptions(["", ""]);
    setDrawer(null);
  };

  const handlePinTopic = (e: React.FormEvent) => {
    e.preventDefault();
    liveEngine.pinTopic(topicDraft);
    setTopicDraft("");
    setDrawer(null);
  };

  const speakersToRender: LiveSpeaker[] = state.speakers.length
    ? state.speakers
    : state.station
      ? [
          {
            userId: state.station.host.id,
            username: state.station.host.username,
            displayName: state.station.host.displayName,
            avatar: state.station.host.avatar,
            role: "host",
            isMuted: isHost ? state.selfMuted : false,
            isVerified: Boolean(state.usage?.isVerified),
          },
        ]
      : [];

  // -------------------- MINIMIZED FLOATING MINI-PLAYER (X Spaces Style) --------------------
  if (state.minimized) {
    const anySpeaking = Object.values(state.speakingLevels).some(
      (entry) => entry.speaking && nowTick - entry.updatedAt < 1800,
    );
    return (
      <motion.aside
        className="ot-live-mini-bar"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 28 }}
        aria-label="Minimized live room"
      >
        <button
          type="button"
          className="ot-live-mini-main"
          onClick={() => liveEngine.setMinimized(false)}
        >
          <span className="ot-live-mini-avatar-wrap">
            <img
              src={state.station.host.avatar || DEFAULT_AVATAR}
              alt=""
              className="ot-live-mini-avatar"
              referrerPolicy="no-referrer"
            />
            <span className="ot-live-mini-dot" aria-hidden="true" />
          </span>
          <span className="ot-live-mini-info">
            <strong className="ot-live-mini-title">{state.station.title}</strong>
            <span className="ot-live-mini-sub">
              <AudioWaveBars level={anySpeaking ? 0.85 : 0.2} active={anySpeaking} compact />
              <span>{activeStageMode === "video" ? "Live Video" : "Live Space"}</span>
              <span aria-hidden="true">·</span>
              <span>{Math.max(1, state.totalCount)} tuned in</span>
            </span>
          </span>
        </button>

        <div className="ot-live-mini-actions">
          {isSpeaker && (
            <button
              type="button"
              className={`ot-live-mini-btn${state.selfMuted ? " is-muted" : ""}`}
              onClick={() => liveEngine.toggleMute()}
              aria-label={state.selfMuted ? "Unmute microphone" : "Mute microphone"}
            >
              {state.selfMuted ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
          )}
          <button
            type="button"
            className="ot-live-mini-btn"
            onClick={() => liveEngine.setMinimized(false)}
            aria-label="Expand live room"
          >
            <Maximize2 size={16} />
          </button>
          <button
            type="button"
            className="ot-live-mini-btn is-danger"
            onClick={() => {
              if (isHost) {
                liveEngine.setMinimized(false);
                setConfirmEnd(true);
              } else {
                void liveEngine.leaveRoom();
              }
            }}
            aria-label={isHost ? "End live broadcast" : "Leave live room"}
          >
            <X size={16} />
          </button>
        </div>
      </motion.aside>
    );
  }

  const totalPollVotes = state.activePoll
    ? state.activePoll.options.reduce((sum, opt) => sum + opt.votes, 0)
    : 0;
  const myPollVote = state.activePoll ? state.activePoll.voterChoices[myId] : undefined;

  return (
    <motion.section
      className={`ot-live-room is-mode-${activeStageMode}`}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ type: "spring", stiffness: 340, damping: 30 }}
      role="dialog"
      aria-modal="true"
      aria-label={`Live room: ${state.station.title}`}
    >
      {/* Background Layer: Space Atmospheric Backdrop OR Full-Bleed Multi-Guest Video Stage */}
      {activeStageMode === "video" ? (
        <div
          className={`ot-live-video-stage count-${Math.min(4, videoTiles.length)}`}
          onClick={handleStageDoubleTap}
        >
          {videoTiles.map((tile) => {
            const voice = state.speakingLevels[tile.userId];
            const speaking = Boolean(voice?.speaking && nowTick - voice.updatedAt < 1800 && !tile.isMuted);
            return (
              <motion.div
                key={tile.userId}
                layout
                transition={{ type: "spring", stiffness: 320, damping: 28 }}
                className={`ot-live-video-tile${speaking ? " is-speaking" : ""}`}
              >
                {tile.stream ? (
                  <StreamVideo
                    stream={tile.stream}
                    muted={tile.isSelf}
                    mirrored={tile.mirrored}
                    filterId={tile.filterId}
                  />
                ) : (
                  <div className="ot-live-video-connecting">
                    <img
                      src={tile.avatar || DEFAULT_AVATAR}
                      alt={tile.displayName}
                      referrerPolicy="no-referrer"
                    />
                    <span>Connecting camera...</span>
                  </div>
                )}
                {videoTiles.length > 1 && (
                  <div className="ot-live-tile-tag">
                    <span>{tile.displayName}</span>
                    {tile.role === "host" && <Crown size={11} />}
                    {tile.isMuted && <MicOff size={11} />}
                  </div>
                )}
              </motion.div>
            );
          })}
          <div className="ot-live-video-scrim-top" aria-hidden="true" />
          <div className="ot-live-video-scrim-bottom" aria-hidden="true" />
        </div>
      ) : (
        <div className="ot-live-space-backdrop" aria-hidden="true">
          <img
            src={state.station.coverUrl || LIVE_COVERS[0].url}
            alt=""
            className="ot-live-space-cover-img"
            referrerPolicy="no-referrer"
          />
          <div className="ot-live-space-vignette" />
        </div>
      )}

      {/* Floating GPU Reaction Particle Fountain */}
      <div className="ot-live-reaction-layer" aria-hidden="true">
        <AnimatePresence>
          {state.reactions.map((particle) => (
            <motion.span
              key={particle.id}
              className="ot-live-reaction-particle"
              style={{ left: `${particle.x}%` }}
              initial={{ y: 0, x: 0, opacity: 0, scale: 0.4 }}
              animate={{
                y: -270,
                x: [0, particle.drift * 0.5, particle.drift],
                opacity: [0, 1, 1, 0],
                scale: [0.4, particle.scale * 1.15, particle.scale, particle.scale * 0.85],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.05, ease: [0.22, 1, 0.36, 1] }}
            >
              {particle.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* Foreground Broadcast HUD */}
      <div className="ot-live-hud">
        {/* Top Broadcast Bar */}
        <header className="ot-live-topbar">
          <div className="ot-live-host-cluster">
            <img
              src={state.station.host.avatar || DEFAULT_AVATAR}
              alt={state.station.host.displayName}
              className="ot-live-host-avatar"
              referrerPolicy="no-referrer"
            />
            <div className="ot-live-host-meta">
              <div className="ot-live-host-title-row">
                <strong className="ot-live-room-title">{state.station.title}</strong>
              </div>
              <div className="ot-live-host-sub-row">
                <span className="ot-live-badge-live">LIVE</span>
                <span className="ot-live-elapsed">
                  {formatElapsed(state.station.startedAt || nowTick, nowTick)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="ot-live-host-handle">@{state.station.host.username}</span>
              </div>
            </div>
          </div>

          <div className="ot-live-topbar-actions">
            <button
              type="button"
              className="ot-live-viewer-btn"
              onClick={() => setDrawer(drawer === "people" ? null : "people")}
              aria-label={`${Math.max(1, state.totalCount)} people in room`}
            >
              <Eye size={14} />
              <span>{Math.max(1, state.totalCount)}</span>
              {isHost && state.handRaiseQueue.length > 0 && (
                <span className="ot-live-req-dot" aria-label={`${state.handRaiseQueue.length} stage requests`}>
                  {state.handRaiseQueue.length}
                </span>
              )}
            </button>

            <button
              type="button"
              className="ot-live-top-icon-btn"
              onClick={() => liveEngine.setMinimized(true)}
              aria-label="Minimize live room"
              title="Minimize"
            >
              <ChevronDown size={20} />
            </button>

            <button
              type="button"
              className={`ot-live-leave-btn${isHost ? " is-end" : ""}`}
              onClick={() => {
                if (isHost) setConfirmEnd(true);
                else void liveEngine.leaveRoom();
              }}
            >
              {isHost ? "End" : "Leave"}
            </button>
          </div>
        </header>

        {/* Connection / Reconnecting / Ended / Audio Unlock Notice */}
        {(state.connectionState === "connecting" ||
          state.connectionState === "reconnecting" ||
          state.connectionState === "error" ||
          state.connectionState === "ended") && (
          <div className={`ot-live-status-banner is-${state.connectionState}`}>
            <span>
              {state.connectionState === "connecting"
                ? "Connecting to live stage..."
                : state.connectionState === "reconnecting"
                  ? "Reconnecting your stream..."
                  : state.connectionError || "This live broadcast has ended."}
            </span>
            {(state.connectionState === "error" || state.connectionState === "ended") && (
              <button
                type="button"
                className="ot-live-status-action"
                onClick={() => void liveEngine.leaveRoom()}
              >
                Close
              </button>
            )}
          </div>
        )}

        {state.playbackBlocked && state.connectionState === "live" && (
          <div className="ot-live-status-banner is-connecting">
            <span>Live audio is muted by your browser.</span>
            <button
              type="button"
              className="ot-live-status-action"
              onClick={() => void liveEngine.resumePlayback()}
            >
              Enable Audio
            </button>
          </div>
        )}

        {/* Pinned Topic / Q&A Spotlight / Interactive Poll Strip */}
        <div className="ot-live-spotlights">
          {state.pinnedTopic && (
            <div className="ot-live-pinned-banner">
              <Pin size={13} />
              <span className="ot-live-pinned-text">{state.pinnedTopic.text}</span>
              {isHost && (
                <button
                  type="button"
                  className="ot-live-pinned-clear"
                  onClick={() => liveEngine.pinTopic("")}
                  aria-label="Unpin topic"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          )}

          {spotlightQuestion && (
            <motion.div
              className="ot-live-qa-spotlight"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <div className="ot-live-qa-spotlight-head">
                <HelpCircle size={13} />
                <span>Q&amp;A from @{spotlightQuestion.username}</span>
                {isHost && (
                  <button
                    type="button"
                    className="ot-live-pinned-clear"
                    onClick={() => liveEngine.spotlightQuestion(null)}
                    aria-label="Clear Q&A spotlight"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <p className="ot-live-qa-spotlight-text">{spotlightQuestion.text}</p>
            </motion.div>
          )}

          {state.activePoll && (
            <motion.div
              className="ot-live-poll-card"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="ot-live-poll-head">
                <span className="ot-live-poll-label">
                  <BarChart3 size={13} />
                  <span>{state.activePoll.closed ? "Poll Closed" : "Live Poll"}</span>
                </span>
                <span className="ot-live-poll-votes">
                  {totalPollVotes} {totalPollVotes === 1 ? "vote" : "votes"}
                </span>
                {isHost && (
                  <button
                    type="button"
                    className="ot-live-pinned-clear"
                    onClick={() =>
                      state.activePoll?.closed ? liveEngine.clearPoll() : liveEngine.closePoll()
                    }
                    aria-label={state.activePoll.closed ? "Dismiss poll" : "Close poll"}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <p className="ot-live-poll-question">{state.activePoll.question}</p>
              <div className="ot-live-poll-options">
                {state.activePoll.options.map((opt) => {
                  const pct = totalPollVotes > 0 ? Math.round((opt.votes / totalPollVotes) * 100) : 0;
                  const selected = myPollVote === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(state.activePoll?.closed)}
                      className={`ot-live-poll-opt${selected ? " is-selected" : ""}`}
                      onClick={() => liveEngine.votePoll(opt.id)}
                    >
                      <span
                        className="ot-live-poll-fill"
                        style={{ transform: `scaleX(${(pct / 100).toFixed(3)})` }}
                        aria-hidden="true"
                      />
                      <span className="ot-live-poll-opt-text">{opt.label}</span>
                      <span className="ot-live-poll-opt-pct">{pct}%</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </div>

        {/* Main Center Content: Space Stage Grid OR Video Side Rail */}
        {activeStageMode === "space" ? (
          <div className="ot-live-space-stage">
            <div className="ot-live-space-stage-head">
              <span className="ot-live-section-label">
                On Stage · {speakersToRender.length}/{state.maxSpeakers}
              </span>
              {videoTiles.length > 0 && (
                <button
                  type="button"
                  className="ot-live-stage-switch-btn"
                  onClick={() => liveEngine.setStageMode("video")}
                >
                  <Video size={14} />
                  <span>Full Video</span>
                </button>
              )}
            </div>

            <div className="ot-live-speakers-grid">
              {speakersToRender.map((sp) => {
                const isSelf = matchesSelf(sp);
                const voice = state.speakingLevels[sp.userId];
                const level = isSelf ? state.localAudioLevel : (voice?.level || 0);
                const muted = isSelf ? state.selfMuted : sp.isMuted;
                const speaking = !muted && (isSelf ? level > 0.08 : Boolean(voice?.speaking && nowTick - voice.updatedAt < 1800));
                const videoTile = videoTiles.find((t) => t.userId === sp.userId);
                const ringScale = speaking ? 1 + Math.min(0.24, level * 0.28) : 1;

                return (
                  <motion.div
                    key={sp.userId}
                    layout
                    className={`ot-live-speaker-card${speaking ? " is-speaking" : ""}`}
                  >
                    <div className="ot-live-speaker-avatar-box">
                      <span
                        className="ot-live-voice-ring"
                        style={{
                          transform: `scale(${ringScale.toFixed(3)})`,
                          opacity: speaking ? 0.92 : 0,
                        }}
                        aria-hidden="true"
                      />
                      <span
                        className="ot-live-voice-ring is-outer"
                        style={{
                          transform: `scale(${(ringScale * 1.14).toFixed(3)})`,
                          opacity: speaking ? 0.42 : 0,
                        }}
                        aria-hidden="true"
                      />
                      {videoTile?.stream ? (
                        <button
                          type="button"
                          className="ot-live-speaker-video-circle"
                          onClick={() => liveEngine.setStageMode("video")}
                          aria-label={`Expand ${sp.displayName}'s live video`}
                        >
                          <StreamVideo
                            stream={videoTile.stream}
                            muted={videoTile.isSelf}
                            mirrored={videoTile.mirrored}
                            filterId={videoTile.filterId}
                          />
                        </button>
                      ) : (
                        <img
                          src={sp.avatar || DEFAULT_AVATAR}
                          alt={sp.displayName}
                          className="ot-live-speaker-avatar"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      {muted && (
                        <span className="ot-live-speaker-mute-badge" aria-label="Muted">
                          <MicOff size={12} />
                        </span>
                      )}
                    </div>

                    <div className="ot-live-speaker-name-row">
                      <strong className="ot-live-speaker-name">
                        {isSelf ? "You" : sp.displayName}
                      </strong>
                    </div>

                    <div className="ot-live-speaker-role-row">
                      {speaking ? (
                        <AudioWaveBars level={level} active compact />
                      ) : sp.role === "host" ? (
                        <Crown size={11} />
                      ) : null}
                      <span>{sp.role === "host" ? "Host" : "Speaker"}</span>
                    </div>

                    {isHost && !isSelf && (
                      <div className="ot-live-speaker-host-actions">
                        <button
                          type="button"
                          className="ot-live-micro-btn"
                          onClick={() => liveEngine.muteSpeaker(sp.userId, !sp.isMuted)}
                          title={sp.isMuted ? "Unmute speaker" : "Mute speaker"}
                          aria-label={sp.isMuted ? `Unmute ${sp.displayName}` : `Mute ${sp.displayName}`}
                        >
                          {sp.isMuted ? <Mic size={13} /> : <MicOff size={13} />}
                        </button>
                        <button
                          type="button"
                          className="ot-live-micro-btn"
                          onClick={() => liveEngine.demoteSpeaker(sp.userId)}
                          title="Move to audience"
                          aria-label={`Move ${sp.displayName} to audience`}
                        >
                          <UserMinus size={13} />
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* Audience Preview Row (X Spaces signature) */}
            {state.listeners.length > 0 && (
              <div className="ot-live-audience-preview">
                <div className="ot-live-space-stage-head">
                  <span className="ot-live-section-label">
                    Listening · {state.listenerCount}
                  </span>
                  <button
                    type="button"
                    className="ot-live-text-link"
                    onClick={() => setDrawer("people")}
                  >
                    See all
                  </button>
                </div>
                <div className="ot-live-listener-rail">
                  {state.listeners.slice(0, 12).map((listener) => (
                    <button
                      key={listener.userId}
                      type="button"
                      className="ot-live-listener-chip"
                      onClick={() => setDrawer("people")}
                    >
                      <span className="ot-live-listener-av-wrap">
                        <img
                          src={listener.avatar || DEFAULT_AVATAR}
                          alt={listener.displayName}
                          referrerPolicy="no-referrer"
                        />
                        {listener.handRaised && (
                          <span className="ot-live-hand-badge" aria-label="Hand raised">
                            <Hand size={10} />
                          </span>
                        )}
                      </span>
                      <span className="ot-live-listener-name">
                        {listener.displayName.split(/\s+/)[0]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Video Mode Floating Right Ergonomic Rail (TikTok / Instagram Live) */
          <div className="ot-live-video-spacer">
            <div className="ot-live-video-rail">
              {state.selfCameraOn && (
                <>
                  <button
                    type="button"
                    className="ot-live-rail-btn"
                    onClick={() => void liveEngine.flipCamera()}
                    aria-label="Flip camera"
                  >
                    <RefreshCw size={20} />
                    <span>Flip</span>
                  </button>
                  <button
                    type="button"
                    className={`ot-live-rail-btn${showFilterStrip ? " is-active" : ""}`}
                    onClick={() => setShowFilterStrip((prev) => !prev)}
                    aria-label="Camera filters"
                  >
                    <Sparkles size={20} />
                    <span>Look</span>
                  </button>
                </>
              )}

              <button
                type="button"
                className="ot-live-rail-btn"
                onClick={() => liveEngine.setStageMode("space")}
                aria-label="Switch to Space stage view"
              >
                <Radio size={20} />
                <span>Space</span>
              </button>

              <button
                type="button"
                className={`ot-live-rail-btn${drawer === "qa" ? " is-active" : ""}`}
                onClick={() => setDrawer(drawer === "qa" ? null : "qa")}
                aria-label="Q and A"
              >
                <HelpCircle size={20} />
                <span>Q&amp;A</span>
                {state.questions.length > 0 && (
                  <span className="ot-live-rail-count">{state.questions.length}</span>
                )}
              </button>

              <button
                type="button"
                className={`ot-live-rail-btn${drawer === "poll" ? " is-active" : ""}`}
                onClick={() => setDrawer(drawer === "poll" ? null : "poll")}
                aria-label="Live Poll"
              >
                <BarChart3 size={20} />
                <span>Poll</span>
              </button>

              <button
                type="button"
                className={`ot-live-rail-btn${drawer === "studio" ? " is-active" : ""}`}
                onClick={() => setDrawer(drawer === "studio" ? null : "studio")}
                aria-label="Stream studio settings"
              >
                <SlidersHorizontal size={20} />
                <span>Studio</span>
              </button>
            </div>
          </div>
        )}

        {/* Inline Filter Strip when toggled in Video Mode */}
        <AnimatePresence>
          {activeStageMode === "video" && showFilterStrip && state.selfCameraOn && (
            <motion.div
              className="ot-live-inline-filters"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
            >
              {VIDEO_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`ot-live-choice-btn${state.selfFilter === f.id ? " is-active" : ""}`}
                  onClick={() => liveEngine.setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Chat Stream (Floating masked overlay in Video mode, clean stream in Space mode) */}
        <div
          ref={chatScrollRef}
          className={`ot-live-chat-stream is-${activeStageMode}`}
          aria-live="polite"
          aria-label="Live chat"
        >
          {state.messages.length === 0 ? (
            <p className="ot-live-chat-empty">
              Live chat is open — say hello or double-tap to send love.
            </p>
          ) : (
            state.messages.map((msg) => (
              <motion.div
                key={msg.id}
                className="ot-live-chat-row"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
              >
                <img
                  src={msg.avatar || DEFAULT_AVATAR}
                  alt=""
                  className="ot-live-chat-av"
                  referrerPolicy="no-referrer"
                />
                <div className="ot-live-chat-body">
                  <span className="ot-live-chat-author">
                    {msg.displayName}
                    {msg.role === "host" && <em className="ot-live-role-tag is-host">Host</em>}
                    {msg.role === "speaker" && <em className="ot-live-role-tag">Speaker</em>}
                  </span>
                  <span className="ot-live-chat-text">{msg.text}</span>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Floating Quick Reaction Tray */}
        <AnimatePresence>
          {showReactionTray && (
            <motion.div
              className="ot-live-reaction-tray"
              initial={{ opacity: 0, y: 14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.16 }}
            >
              {LIVE_REACTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="ot-live-reaction-btn"
                  onClick={() => liveEngine.sendReaction(item.id)}
                  aria-label={item.label}
                >
                  {item.emoji}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Dock: Chat Input + Mic + Camera + Hand Raise + Reactions + Tools */}
        <footer className="ot-live-dock">
          <form className="ot-live-chat-form" onSubmit={handleSendChat}>
            <input
              type="text"
              className="ot-live-chat-input"
              maxLength={280}
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder="Say something live..."
              aria-label="Send a live chat message"
            />
            {chatDraft.trim() && (
              <button type="submit" className="ot-live-chat-send" aria-label="Send message">
                <Send size={16} />
              </button>
            )}
          </form>

          <div className="ot-live-dock-controls">
            {isSpeaker ? (
              <>
                <button
                  type="button"
                  className={`ot-live-ctrl-btn${state.selfMuted ? " is-muted" : " is-live-on"}`}
                  onClick={() => liveEngine.toggleMute()}
                  aria-label={state.selfMuted ? "Unmute mic" : "Mute mic"}
                  title={state.selfMuted ? "Unmute mic" : "Mute mic"}
                >
                  {state.selfMuted ? <MicOff size={19} /> : <Mic size={19} />}
                </button>

                <button
                  type="button"
                  className={`ot-live-ctrl-btn${state.selfCameraOn ? " is-cam-on" : ""}`}
                  disabled={state.selfCameraBusy}
                  onClick={() => void liveEngine.toggleCamera()}
                  aria-label={state.selfCameraOn ? "Turn off camera" : "Turn on live camera"}
                  title={state.selfCameraOn ? "Turn camera off" : "Turn camera on"}
                >
                  {state.selfCameraOn ? <Camera size={19} /> : <CameraOff size={19} />}
                </button>
              </>
            ) : (
              <button
                type="button"
                className={`ot-live-ctrl-btn${state.selfHandRaised ? " is-raised" : ""}`}
                onClick={() => liveEngine.toggleHandRaise()}
                aria-label={state.selfHandRaised ? "Lower hand" : "Request to speak or join camera"}
                title={state.selfHandRaised ? "Lower hand" : "Request stage"}
              >
                <Hand size={19} />
              </button>
            )}

            {activeStageMode === "space" && (
              <>
                <button
                  type="button"
                  className={`ot-live-ctrl-btn${drawer === "qa" ? " is-selected" : ""}`}
                  onClick={() => setDrawer(drawer === "qa" ? null : "qa")}
                  aria-label="Open Q and A"
                  title="Q&A"
                >
                  <HelpCircle size={19} />
                </button>
                <button
                  type="button"
                  className={`ot-live-ctrl-btn${drawer === "studio" ? " is-selected" : ""}`}
                  onClick={() => setDrawer(drawer === "studio" ? null : "studio")}
                  aria-label="Open studio settings"
                  title="Studio"
                >
                  <SlidersHorizontal size={19} />
                </button>
              </>
            )}

            <button
              type="button"
              className={`ot-live-ctrl-btn is-react${showReactionTray ? " is-selected" : ""}`}
              onClick={() => {
                liveEngine.sendReaction("heart");
                setShowReactionTray((prev) => !prev);
              }}
              aria-label="Send live reaction"
              title="Reactions"
            >
              <span aria-hidden="true">❤️</span>
            </button>
          </div>
        </footer>
      </div>

      {/* Interactive Slide-Up Drawer (People & Requests, Q&A, Polls, Studio Controls) */}
      <AnimatePresence>
        {drawer && (
          <motion.div
            className="ot-live-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawer(null)}
          >
            <motion.div
              className="ot-live-drawer"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ot-live-drawer-handle" aria-hidden="true" />
              <div className="ot-live-drawer-header">
                <h3>
                  {drawer === "people"
                    ? `People in Room (${Math.max(1, state.totalCount)})`
                    : drawer === "qa"
                      ? "Live Q&A"
                      : drawer === "poll"
                        ? "Live Poll"
                        : "Broadcast Studio"}
                </h3>
                <button
                  type="button"
                  className="ot-live-drawer-close"
                  onClick={() => setDrawer(null)}
                  aria-label="Close drawer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="ot-live-drawer-body">
                {drawer === "people" && (
                  <>
                    {isHost && state.handRaiseQueue.length > 0 && (
                      <div className="ot-live-drawer-section">
                        <p className="ot-live-drawer-sub">Stage Requests ({state.handRaiseQueue.length})</p>
                        {state.handRaiseQueue.map((req) => (
                          <div key={req.userId} className="ot-live-person-row">
                            <img src={req.avatar || DEFAULT_AVATAR} alt="" referrerPolicy="no-referrer" />
                            <div className="ot-live-person-meta">
                              <strong>{req.displayName}</strong>
                              <span>@{req.username} · Raised hand</span>
                            </div>
                            <div className="ot-live-person-actions">
                              <button
                                type="button"
                                className="ot-live-pill-btn is-primary"
                                onClick={() => liveEngine.promoteSpeaker(req.userId)}
                              >
                                <UserPlus size={14} />
                                <span>Invite</span>
                              </button>
                              <button
                                type="button"
                                className="ot-live-pill-btn"
                                onClick={() => liveEngine.declineRequest(req.userId)}
                              >
                                Decline
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="ot-live-drawer-section">
                      <p className="ot-live-drawer-sub">On Stage ({speakersToRender.length})</p>
                      {speakersToRender.map((sp) => {
                        const isSelf = matchesSelf(sp);
                        return (
                          <div key={sp.userId} className="ot-live-person-row">
                            <img src={sp.avatar || DEFAULT_AVATAR} alt="" referrerPolicy="no-referrer" />
                            <div className="ot-live-person-meta">
                              <strong>{sp.displayName}{isSelf ? " (You)" : ""}</strong>
                              <span>@{sp.username} · {sp.role === "host" ? "Host" : "Speaker"}</span>
                            </div>
                            <div className="ot-live-person-actions">
                              {isSelf && sp.role === "speaker" && (
                                <button
                                  type="button"
                                  className="ot-live-pill-btn"
                                  onClick={() => liveEngine.demoteSpeaker(sp.userId)}
                                >
                                  Step down
                                </button>
                              )}
                              {isHost && !isSelf && (
                                <>
                                  <button
                                    type="button"
                                    className="ot-live-pill-btn"
                                    onClick={() => liveEngine.muteSpeaker(sp.userId, !sp.isMuted)}
                                  >
                                    {sp.isMuted ? "Unmute" : "Mute"}
                                  </button>
                                  <button
                                    type="button"
                                    className="ot-live-pill-btn is-danger"
                                    onClick={() => liveEngine.demoteSpeaker(sp.userId)}
                                  >
                                    Remove
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="ot-live-drawer-section">
                      <p className="ot-live-drawer-sub">Audience ({state.listenerCount})</p>
                      {state.listeners.length === 0 ? (
                        <p className="ot-live-drawer-empty">No listeners in the audience yet.</p>
                      ) : (
                        state.listeners.map((l) => (
                          <div key={l.userId} className="ot-live-person-row">
                            <img src={l.avatar || DEFAULT_AVATAR} alt="" referrerPolicy="no-referrer" />
                            <div className="ot-live-person-meta">
                              <strong>{l.displayName}</strong>
                              <span>@{l.username}</span>
                            </div>
                            {isHost && (
                              <button
                                type="button"
                                className="ot-live-pill-btn"
                                onClick={() => liveEngine.promoteSpeaker(l.userId)}
                              >
                                Invite to stage
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </>
                )}

                {drawer === "qa" && (
                  <>
                    <form className="ot-live-drawer-form" onSubmit={handleSendQuestion}>
                      <input
                        type="text"
                        maxLength={180}
                        value={qaDraft}
                        onChange={(e) => setQaDraft(e.target.value)}
                        placeholder="Ask the host a question..."
                      />
                      <button type="submit" className="ot-live-pill-btn is-primary">
                        Ask
                      </button>
                    </form>
                    {state.questions.length === 0 ? (
                      <p className="ot-live-drawer-empty">
                        No questions yet. Ask something and the host can spotlight it on stage.
                      </p>
                    ) : (
                      <div className="ot-live-qa-list">
                        {state.questions.map((q) => {
                          const isSpotlight = state.spotlightQuestionId === q.id;
                          return (
                            <div key={q.id} className={`ot-live-qa-item${isSpotlight ? " is-spotlight" : ""}`}>
                              <div className="ot-live-qa-item-head">
                                <strong>{q.displayName}</strong>
                                <span>@{q.username}</span>
                              </div>
                              <p>{q.text}</p>
                              {isHost && (
                                <button
                                  type="button"
                                  className={`ot-live-pill-btn${isSpotlight ? " is-primary" : ""}`}
                                  onClick={() => liveEngine.spotlightQuestion(isSpotlight ? null : q.id)}
                                >
                                  {isSpotlight ? "Spotlighted" : "Spotlight on stage"}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {drawer === "poll" && (
                  <>
                    {isHost ? (
                      <form className="ot-live-poll-builder" onSubmit={handleCreatePoll}>
                        <input
                          type="text"
                          maxLength={120}
                          value={pollQuestion}
                          onChange={(e) => setPollQuestion(e.target.value)}
                          placeholder="Poll question..."
                        />
                        {pollOptions.map((opt, idx) => (
                          <input
                            key={idx}
                            type="text"
                            maxLength={48}
                            value={opt}
                            onChange={(e) => {
                              const next = [...pollOptions];
                              next[idx] = e.target.value;
                              setPollOptions(next);
                            }}
                            placeholder={`Option ${idx + 1}`}
                          />
                        ))}
                        <div className="ot-live-poll-builder-actions">
                          {pollOptions.length < 4 && (
                            <button
                              type="button"
                              className="ot-live-pill-btn"
                              onClick={() => setPollOptions([...pollOptions, ""])}
                            >
                              + Add option
                            </button>
                          )}
                          <button type="submit" className="ot-live-pill-btn is-primary">
                            Launch Poll
                          </button>
                        </div>
                      </form>
                    ) : (
                      <p className="ot-live-drawer-empty">
                        {state.activePoll
                          ? "Vote directly on the live poll card on stage."
                          : "Only the host can launch a live poll right now."}
                      </p>
                    )}
                  </>
                )}

                {drawer === "studio" && (
                  <div className="ot-live-studio-settings">
                    <div className="ot-live-drawer-section">
                      <p className="ot-live-drawer-sub">
                        Cloudflare Stream · ~{state.estimatedKbps} kbps (
                        {state.transportMode === "sfu-audio"
                          ? state.selfCameraOn
                            ? "SFU Audio + P2P Video"
                            : "Cloudflare Calls SFU"
                          : "Direct P2P"}
                        )
                      </p>
                      <div className="ot-live-quality-grid">
                        {(["audio", "saver", "eco", "crisp"] as VideoQualityPresetId[]).map((pid) => {
                          const p = VIDEO_QUALITY_PRESETS[pid];
                          return (
                            <button
                              key={pid}
                              type="button"
                              className={`ot-live-quality-btn${state.selfQuality === pid ? " is-active" : ""}`}
                              onClick={() => void liveEngine.setQualityPreset(pid)}
                            >
                              <strong>{p.label}</strong>
                              <span>{p.badge}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {isHost && (
                      <>
                        <div className="ot-live-drawer-section">
                          <p className="ot-live-drawer-sub">Pin a Topic Banner</p>
                          <form className="ot-live-drawer-form" onSubmit={handlePinTopic}>
                            <input
                              type="text"
                              maxLength={180}
                              value={topicDraft}
                              onChange={(e) => setTopicDraft(e.target.value)}
                              placeholder="Pin announcement or topic..."
                            />
                            <button type="submit" className="ot-live-pill-btn is-primary">
                              Pin
                            </button>
                          </form>
                        </div>

                        <div className="ot-live-drawer-section">
                          <p className="ot-live-drawer-sub">
                            <ImageIcon size={13} /> Space Cover Backdrop
                          </p>
                          <div className="ot-live-covers-row">
                            {LIVE_COVERS.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                className={`ot-live-cover-tile${state.station?.coverUrl === c.url ? " is-active" : ""}`}
                                onClick={() => void liveEngine.updateLiveCover(c.url)}
                              >
                                <img src={c.url} alt={c.label} referrerPolicy="no-referrer" />
                                <span>{c.label}</span>
                                {state.station?.coverUrl === c.url && (
                                  <span className="ot-live-cover-check">
                                    <Check size={12} />
                                  </span>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    <div className="ot-live-drawer-section">
                      <p className="ot-live-drawer-sub">Quick Tools</p>
                      <div className="ot-live-studio-quick-row">
                        <button
                          type="button"
                          className="ot-live-pill-btn"
                          onClick={() => setDrawer("poll")}
                        >
                          <BarChart3 size={14} />
                          <span>Live Poll</span>
                        </button>
                        <button
                          type="button"
                          className="ot-live-pill-btn"
                          onClick={() => setDrawer("people")}
                        >
                          <Users size={14} />
                          <span>Manage Stage</span>
                        </button>
                        <button
                          type="button"
                          className="ot-live-pill-btn"
                          onClick={() =>
                            liveEngine.setStageMode(activeStageMode === "video" ? "space" : "video")
                          }
                        >
                          {activeStageMode === "video" ? <Radio size={14} /> : <Video size={14} />}
                          <span>{activeStageMode === "video" ? "Space View" : "Video View"}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Host End Broadcast Confirmation */}
      <AnimatePresence>
        {confirmEnd && (
          <motion.div
            className="ot-live-confirm-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmEnd(false)}
          >
            <motion.div
              className="ot-live-confirm-card"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h4>End live broadcast?</h4>
              <p>
                Everyone tuned into <strong>{state.station.title}</strong> will be disconnected and your camera &amp; mic will turn off immediately.
              </p>
              <div className="ot-live-confirm-actions">
                <button
                  type="button"
                  className="ot-live-pill-btn"
                  onClick={() => setConfirmEnd(false)}
                >
                  Keep Live
                </button>
                <button
                  type="button"
                  className="ot-live-pill-btn is-end-solid"
                  onClick={() => {
                    setConfirmEnd(false);
                    void liveEngine.endBroadcast();
                  }}
                >
                  End Now
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};
