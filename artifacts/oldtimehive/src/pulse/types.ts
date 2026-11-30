export type BombMode = "none" | "3s" | "1view";
export type StrikeType = "slam" | "kiss" | "heart";
export type ActivityState = "chilling" | "walking" | "driving" | "working" | "offline";
export type PulseTab = "widget" | "walkie" | "strikes" | "circle";

export interface ScribbleStroke {
  color: string;
  width: number;
  points: Array<[number, number]>;
}

export interface ScribbleLayer {
  id: string;
  authorId: string;
  authorName: string;
  strokes: ScribbleStroke[];
  at: number;
}

export interface SnapReaction {
  userId: string;
  emoji: string;
  at: number;
}

export interface WidgetSnap {
  id: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderAvatar: string;
  imageUrl: string | null;
  caption: string;
  bombMode: BombMode;
  detonated: boolean;
  screenshotDetected: boolean;
  rouletteDate: string | null;
  scribbles: ScribbleLayer[];
  reactions: SnapReaction[];
  createdAt: number;
}

export interface PulseFriend {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  canWalkieTalkie: boolean;
  showOnWidget: boolean;
  streakCount: number;
  walkieLive: boolean;
  dndActive: boolean;
  batteryPct: number | null;
  isCharging: boolean;
  nowPlaying: string;
  activityState: ActivityState;
}

export interface PulseSettings {
  walkieLive: boolean;
  respectDnd: boolean;
  dndActive: boolean;
  shareBattery: boolean;
  batteryPct: number | null;
  isCharging: boolean;
  nowPlaying: string;
  activityState: ActivityState;
  activeAppIcon: string;
}

export interface PulseStrikeItem {
  id: string;
  senderId: string;
  recipientId: string;
  senderName: string;
  strikeType: StrikeType;
  createdAt: number;
}

export interface RouletteInfo {
  dateKey: string;
  prompt: string;
  windowSeconds: number;
  resetsAt: number;
  hasReplied: boolean;
  collage: WidgetSnap[];
}

export interface AppIconTier {
  id: string;
  label: string;
  requiredStreak: number;
  accent: string;
  unlocked: boolean;
}

export interface OnlinePeer {
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  connectedAt: number;
}

export interface PulseHostCallbacks {
  getAuthToken: () => string | null;
  getCurrentUser: () => {
    id: string;
    username: string;
    displayName: string;
    avatar: string;
  } | null;
  onToast?: (message: string) => void;
}

export const SOUNDBOARD_PADS = [
  { id: "airhorn", label: "Airhorn", short: "HORN" },
  { id: "vine-boom", label: "Vine Boom", short: "BOOM" },
  { id: "rimshot", label: "Rimshot", short: "TSS" },
  { id: "laser", label: "Laser Zap", short: "ZAP" },
  { id: "hype", label: "Crowd Hype", short: "HYPE" },
  { id: "custom-clip", label: "3s Inside Joke", short: "REC" },
] as const;

export const QUICK_REACTIONS = ["❤️", "🔥", "😂", "🤯", "😭"] as const;
export const SCRIBBLE_COLORS = ["#ffffff", "#ff5a1f", "#facc15", "#22c55e", "#38bdf8", "#f43f5e"] as const;
