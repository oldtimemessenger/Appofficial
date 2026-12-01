export type StationVisibility = "friends" | "public";
export type RecordingVisibility = "private" | "public";
export type RadioRole = "host" | "speaker" | "listener";

export interface RadioHostSummary {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
}

export interface RadioStationSummary {
  id: string;
  hostId: string;
  host: RadioHostSummary;
  title: string;
  coverUrl: string;
  visibility: StationVisibility;
  recordingVisibility: RecordingVisibility;
  status: "live" | "ended";
  recordEnabled: boolean;
  recordingUrl: string | null;
  recordingDurationSec: number;
  waveform: number[];
  speakerCount: number;
  listenerCount: number;
  tunedInCount: number;
  startedAt: number;
  endedAt: number | null;
}

export interface RadioSpeaker {
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  role: "host" | "speaker";
  isMuted: boolean;
  isVerified: boolean;
  sfuSessionId?: string | null;
  sfuTrackName?: string | null;
  sfuVideoTrackName?: string | null;
  cameraOn?: boolean;
}

export interface RadioListener {
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  role: "listener";
  handRaised: boolean;
  isVerified: boolean;
}

export interface RadioUsage {
  dateKey: string;
  secondsUsed: number;
  limitSeconds: number;
  remainingSeconds: number | null;
  isVerified: boolean;
}

export interface FloatingReaction {
  id: string;
  stickerId: string;
  userId: string;
  displayName: string;
  x: number;
  sentAt: number;
}

export interface RadioChatMessage {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  role: RadioRole;
  isVerified: boolean;
  text: string;
  sentAt: number;
}

export interface RadioPinnedTopic {
  text: string;
  pinnedBy: string;
  updatedAt: number;
}

export const RADIO_CHAT_QUICK_CHIPS = [
  "🔥 Fire take",
  "👏 Facts",
  "👀 Tell us more",
  "💯 Real talk",
  "🙌 Bring me up",
] as const;

export interface StickerReactionDef {
  id: string;
  glyph: string;
  label: string;
  sound?: "airhorn" | "clap" | "drop" | "pop";
}

export const RADIO_STICKERS: StickerReactionDef[] = [
  { id: "fire", glyph: "🔥", label: "Heat", sound: "pop" },
  { id: "skull", glyph: "💀", label: "Cooked", sound: "pop" },
  { id: "cap", glyph: "🧢", label: "Cap", sound: "pop" },
  { id: "100", glyph: "💯", label: "Real", sound: "pop" },
  { id: "mic-drop", glyph: "🎤", label: "Mic Drop", sound: "drop" },
  { id: "clap", glyph: "👏", label: "Applause", sound: "clap" },
  { id: "airhorn", glyph: "📢", label: "Airhorn", sound: "airhorn" },
  { id: "crown", glyph: "👑", label: "Main", sound: "pop" },
];

export const RADIO_COVER_PRESETS = [
  { id: "midnight-fm", label: "Midnight Console", url: "/radio-covers/midnight-fm.jpg" },
  { id: "vinyl-session", label: "Vinyl Session", url: "/radio-covers/vinyl-session.jpg" },
  { id: "rooftop-wave", label: "Rooftop Dusk", url: "/radio-covers/rooftop-wave.jpg" },
] as const;

export interface RadioHostCallbacks {
  getAuthToken: () => string | null;
  getCurrentUser: () => { id: string; username: string; displayName: string; avatar: string } | null;
  onOpenVerification?: () => void;
  onToast?: (message: string) => void;
  openFacepop?: (options: {
    stationId: string;
    save: (entry: { emoji: string; photoDataUrl: string }) => Promise<void>;
    onSaved: () => void;
  }) => void;
}
