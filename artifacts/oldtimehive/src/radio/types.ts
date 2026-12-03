export type LiveStageMode = "space" | "video";

export type LiveVisibility = "public" | "friends" | "close-friends";

export type LiveRole = "host" | "speaker" | "listener";

export type VideoQualityPresetId = "audio" | "saver" | "eco" | "crisp";

export type VideoFilterId = "natural" | "cinema" | "warm" | "mono" | "vivid";

export interface VideoQualityPreset {
  id: VideoQualityPresetId;
  label: string;
  badge: string;
  description: string;
  width: number;
  height: number;
  frameRate: number;
  maxVideoBitrate: number;
  maxAudioBitrate: number;
}

export const VIDEO_QUALITY_PRESETS: Record<VideoQualityPresetId, VideoQualityPreset> = {
  audio: {
    id: "audio",
    label: "Audio Space",
    badge: "24 kbps",
    description: "Opus DTX voice only — ultra-low data",
    width: 0,
    height: 0,
    frameRate: 0,
    maxVideoBitrate: 0,
    maxAudioBitrate: 28_000,
  },
  saver: {
    id: "saver",
    label: "Data Saver",
    badge: "240p · 180k",
    description: "Lowest bandwidth P2P video",
    width: 240,
    height: 426,
    frameRate: 15,
    maxVideoBitrate: 180_000,
    maxAudioBitrate: 24_000,
  },
  eco: {
    id: "eco",
    label: "Eco Live",
    badge: "360p · 350k",
    description: "Budget-optimized smooth P2P video",
    width: 360,
    height: 640,
    frameRate: 24,
    maxVideoBitrate: 350_000,
    maxAudioBitrate: 28_000,
  },
  crisp: {
    id: "crisp",
    label: "Crisp Live",
    badge: "540p · 650k",
    description: "Sharp portrait video, still P2P zero-SFU",
    width: 540,
    height: 960,
    frameRate: 24,
    maxVideoBitrate: 650_000,
    maxAudioBitrate: 32_000,
  },
};

export interface VideoFilterOption {
  id: VideoFilterId;
  label: string;
  cssFilter: string;
}

export const VIDEO_FILTERS: VideoFilterOption[] = [
  { id: "natural", label: "Natural", cssFilter: "none" },
  { id: "cinema", label: "Cinema", cssFilter: "contrast(1.1) saturate(1.12) brightness(0.97)" },
  { id: "warm", label: "Golden", cssFilter: "sepia(0.18) saturate(1.22) contrast(1.04) brightness(1.03)" },
  { id: "vivid", label: "Vivid", cssFilter: "saturate(1.36) contrast(1.08)" },
  { id: "mono", label: "Noir", cssFilter: "grayscale(1) contrast(1.18) brightness(1.02)" },
];

export const LIVE_COVERS = [
  { id: "midnight-fm", label: "Midnight FM", url: "/radio-covers/midnight-fm.jpg" },
  { id: "rooftop-wave", label: "Rooftop Wave", url: "/radio-covers/rooftop-wave.jpg" },
  { id: "vinyl-session", label: "Vinyl Session", url: "/radio-covers/vinyl-session.jpg" },
] as const;

export const LIVE_TOPICS = [
  "Hangout",
  "Music",
  "Late Night",
  "Sports",
  "Creator Talk",
  "Q&A",
  "Gaming",
] as const;

export const LIVE_REACTIONS = [
  { id: "heart", emoji: "❤️", label: "Love" },
  { id: "fire", emoji: "🔥", label: "Fire" },
  { id: "clap", emoji: "👏", label: "Clap" },
  { id: "100", emoji: "💯", label: "100" },
  { id: "crown", emoji: "👑", label: "Crown" },
  { id: "mindblown", emoji: "🤯", label: "Mindblown" },
  { id: "mic-drop", emoji: "🎤", label: "Mic drop" },
  { id: "skull", emoji: "💀", label: "Dead" },
] as const;

export interface LiveUserSummary {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
}

export interface LiveStation {
  id: string;
  hostId: string;
  host: LiveUserSummary;
  title: string;
  coverUrl: string;
  visibility: LiveVisibility;
  status: "live" | "ended";
  speakerCount: number;
  listenerCount: number;
  tunedInCount: number;
  startedAt: number;
  endedAt?: number | null;
}

export interface LiveUsage {
  dateKey?: string;
  secondsUsed: number;
  limitSeconds: number;
  remainingSeconds: number | null;
  isVerified: boolean;
}

export interface LiveSpeaker {
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  role: "host" | "speaker";
  isMuted: boolean;
  isVerified: boolean;
  sfuSessionId?: string | null;
  sfuTrackName?: string | null;
}

export interface LiveListener {
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  role: "listener";
  handRaised: boolean;
  isVerified: boolean;
}

export interface LiveChatMessage {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  role: LiveRole;
  isVerified: boolean;
  text: string;
  sentAt: number;
}

export interface LivePinnedTopic {
  text: string;
  pinnedBy: string;
  updatedAt: number;
}

export interface LiveReactionParticle {
  id: string;
  stickerId: string;
  emoji: string;
  userId: string;
  displayName: string;
  x: number;
  sentAt: number;
  drift: number;
  scale: number;
}

export interface LivePollOption {
  id: string;
  label: string;
  votes: number;
}

export interface LivePoll {
  id: string;
  question: string;
  options: LivePollOption[];
  createdBy: string;
  createdAt: number;
  closed?: boolean;
  voterChoices: Record<string, string>;
}

export interface LiveQuestion {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  text: string;
  askedAt: number;
  upvotes: number;
  spotlighted?: boolean;
}

export interface PeerMediaMeta {
  cameraOn: boolean;
  filter: VideoFilterId;
  mirrored: boolean;
  quality: VideoQualityPresetId;
  stageMode: LiveStageMode;
}

export interface LiveRadioCallbacks {
  getAuthToken?: () => string | null;
  getCurrentUser?: () => LiveUserSummary | null;
  openFacepop?: (options: {
    stationId: string;
    save: (entry: { emoji?: string; photoDataUrl?: string }) => Promise<unknown>;
    onSaved?: () => void;
  }) => void;
  onOpenVerification?: () => void;
  onToast?: (message: string) => void;
}

export interface StartLivePayload {
  title: string;
  topic?: string;
  visibility: LiveVisibility;
  coverUrl: string;
  mode: LiveStageMode;
  quality: VideoQualityPresetId;
  filter: VideoFilterId;
  facingMode: "user" | "environment";
  startMuted?: boolean;
  /** Already-active camera stream handed off directly from Go Live preview to avoid stop/re-acquire races. */
  existingVideoStream?: MediaStream | null;
  /** Optional already-acquired audio stream from user gesture. */
  existingAudioStream?: MediaStream | null;
}

export interface LiveRoomState {
  connectionState: "idle" | "connecting" | "live" | "reconnecting" | "ended" | "error";
  connectionError: string | null;
  station: LiveStation | null;
  stageMode: LiveStageMode;
  minimized: boolean;
  selfUserId: string | null;
  selfRole: LiveRole;
  selfMuted: boolean;
  selfHandRaised: boolean;
  selfCameraOn: boolean;
  selfCameraBusy: boolean;
  selfFacingMode: "user" | "environment";
  selfFilter: VideoFilterId;
  selfQuality: VideoQualityPresetId;
  selfMirrored: boolean;
  localStream: MediaStream | null;
  localAudioLevel: number;
  playbackBlocked: boolean;
  speakers: LiveSpeaker[];
  listeners: LiveListener[];
  handRaiseQueue: LiveListener[];
  speakerCount: number;
  listenerCount: number;
  totalCount: number;
  maxSpeakers: number;
  messages: LiveChatMessage[];
  pinnedTopic: LivePinnedTopic | null;
  reactions: LiveReactionParticle[];
  speakingLevels: Record<string, { level: number; speaking: boolean; updatedAt: number }>;
  peerMedia: Record<string, PeerMediaMeta>;
  remoteStreams: Record<string, MediaStream>;
  activePoll: LivePoll | null;
  questions: LiveQuestion[];
  spotlightQuestionId: string | null;
  usage: LiveUsage | null;
  airtimeWarningSeconds: number | null;
  transportMode: "p2p-mesh" | "sfu-audio";
  estimatedKbps: number;
}
