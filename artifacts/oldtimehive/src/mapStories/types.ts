export type MapThemeId = "daylight" | "sunset" | "night" | "terrain";

export type GhostDurationId = "3h" | "24h" | "always";
export type LocationAudienceId = "all" | "except" | "only";
export type LocationPrecisionId = "exact" | "approx_500m";

export interface MapPrivacyConfig {
  ghostMode: boolean;
  ghostDuration: GhostDurationId;
  ghostUntil: number; // 0 = until turned off
  audience: LocationAudienceId;
  excludedFriendIds: string[];
  whitelistFriendIds: string[];
  precision: LocationPrecisionId;
}

export interface ActionmojiStatus {
  id: string;
  emoji: string;
  label: string;
  glow: "cyan" | "rose" | "gold" | "emerald";
}

export interface MapFriend {
  id: string;
  name: string;
  firstName: string;
  username: string;
  avatarUrl: string;
  avatarBg: string;
  neighborhood: string;
  city: string;
  lat: number;
  lon: number;
  distanceLabel: string;
  isLive: boolean;
  lastSeenLabel: string; // e.g., "Live", "4m ago", "12m ago"
  batteryPct: number;
  charging?: boolean;
  actionmoji: ActionmojiStatus;
  isCloseFriend: boolean;
  sharingLiveWithMe: boolean;
  iShareLiveWithThem: boolean;
  locationRequested?: boolean;
  storyId?: string;
}

export type StoryPublishTier = "friends_only" | "public_map_24h";

export interface MapStoryItem {
  id: string;
  venueId: string;
  venueName: string;
  venueCity: string;
  authorId: string;
  authorHandle: string;
  authorName: string;
  authorAvatarUrl: string;
  authorAvatarBg: string;
  mediaUrl: string;
  mediaKind: "photo" | "video";
  caption: string;
  overlayText?: string;
  stickers?: string[];
  createdAt: number;
  expiresAt: number;
  visibility: StoryPublishTier;
  viewsCount: number;
  reactionsCount: number;
  lat: number;
  lon: number;
}

export interface PlaceReviewItem {
  id: string;
  venueId: string;
  authorId: string;
  authorHandle: string;
  authorName: string;
  authorAvatarUrl: string;
  authorAvatarBg: string;
  mediaUrl: string;
  mediaKind: "photo" | "video";
  durationLabel?: string; // e.g. "0:18"
  rating: number; // 1..5
  caption: string;
  vibeTags: string[];
  helpfulCount: number;
  isHelpful?: boolean;
  createdAt: number;
}

export interface MapVenue {
  id: string;
  name: string;
  category: string;
  neighborhood: string;
  city: string;
  address: string;
  lat: number;
  lon: number;
  distanceLabel: string;
  isOpen: boolean;
  hoursLabel: string;
  rating: number;
  reviewCount: number;
  priceLevel: string;
  vibePills: string[];
  coverUrl: string;
  emoji: string;
  gradient: string;
  stories: MapStoryItem[];
  reviews: PlaceReviewItem[];
}

export interface FootstepStop {
  id: string;
  label: string;
  visitedAtLabel: string;
  lat: number;
  lon: number;
}

export interface MapControllerBridge {
  setStoryMarkers: (items: Record<string, unknown>[]) => void;
  setHeatmapPoints: (points: { lat: number; lon: number; weight: number }[]) => void;
  setFootsteps: (stops: FootstepStop[], visible: boolean) => void;
  setUserLocation: (
    lon: number,
    lat: number,
    avatarUrl?: string,
    meta?: {
      vibeEmoji?: string;
      vibeLabel?: string;
      sharing?: boolean;
      stealth?: boolean;
      approximateBlur?: boolean;
    }
  ) => void;
  pulseWaveAt: (lon: number, lat: number, emoji?: string) => void;
  setTheme: (theme: MapThemeId, opts?: { showBuildings?: boolean }) => Promise<void> | void;
  set3D: (enabled: boolean) => Promise<void> | void;
  flyTo: (lon: number, lat: number, zoom?: number) => void;
  update: (places: unknown[], selectedId?: string, opts?: { fit?: boolean }) => void;
}

export interface MapStoriesHostProps {
  rawStories: any[];
  rawPosts: any[];
  rawFriends: any[];
  userById: (id: string) => any;
  me: any;
  initialPlace: any;
  initialQuery: string;
  initialTheme: MapThemeId;
  initialAnchor: { lat: number; lon: number; city: string };
  getMapController: () => MapControllerBridge | null;
  onSyncMapThemeClass: (theme: MapThemeId) => void;
  onCloseOverlay: () => void;
  onOpenNativeStory?: (uid: string, sid: string) => void;
  onOpenProfile?: (uid: string) => void;
  onFindFriends?: () => void;
  onNotify: (msg: string) => void;
  registerExternalEvents: (handlers: {
    onMapMarkerSelect: (marker: any) => void;
    onMapTap: () => void;
    onZoomChange: (zoom: number) => void;
    onGpsUpdate: (lat: number, lon: number, cityLabel?: string) => void;
    onMapReady: () => void;
  }) => void;
  requestGps: (opts?: { fly?: boolean; silent?: boolean }) => void;
}
