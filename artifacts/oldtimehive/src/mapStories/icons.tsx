import React from "react";
import {
  ArrowLeft as LucideArrowLeft,
  Battery as LucideBattery,
  Bookmark as LucideBookmark,
  Building2 as LucideBuilding2,
  Camera as LucideCamera,
  Car as LucideCar,
  Check as LucideCheck,
  ChevronRight as LucideChevronRight,
  Clock as LucideClock,
  Coffee as LucideCoffee,
  Compass as LucideCompass,
  Dumbbell as LucideDumbbell,
  EyeOff as LucideEyeOff,
  Flame as LucideFlame,
  Footprints as LucideFootprints,
  Ghost as LucideGhost,
  Globe as LucideGlobe,
  Hand as LucideHand,
  Headphones as LucideHeadphones,
  Image as LucideImage,
  Layers as LucideLayers,
  LocateFixed as LucideLocate,
  Lock as LucideLock,
  MapPin as LucideMapPin,
  MessageCircle as LucideMessageCircle,
  Moon as LucideMoon,
  Music as LucideMusic,
  Navigation as LucideNavigation,
  Palette as LucidePalette,
  Pause as LucidePause,
  Play as LucidePlay,
  Plus as LucidePlus,
  Radio as LucideRadio,
  RefreshCw as LucideRefreshCw,
  Search as LucideSearch,
  Send as LucideSend,
  Settings as LucideSettings,
  Share2 as LucideShare2,
  Shield as LucideShield,
  Smile as LucideSmile,
  Sparkles as LucideSparkles,
  Star as LucideStar,
  ThumbsUp as LucideThumbsUp,
  Type as LucideType,
  Upload as LucideUpload,
  Users as LucideUsers,
  Utensils as LucideUtensils,
  Waves as LucideWaves,
  X as LucideX,
  Zap as LucideZap,
  type LucideProps,
} from "lucide-react";

export type IconProps = LucideProps;

function wrapMonochrome(
  Comp: React.ComponentType<LucideProps>,
  displayName: string,
  defaultStroke = 1.75
): React.FC<IconProps> {
  const Wrapped: React.FC<IconProps> = ({
    size = 20,
    strokeWidth = defaultStroke,
    color = "currentColor",
    style,
    ...rest
  }) => (
    <Comp
      size={size}
      strokeWidth={strokeWidth}
      color={color}
      style={{ flexShrink: 0, ...style }}
      aria-hidden="true"
      {...rest}
    />
  );
  Wrapped.displayName = displayName;
  return Wrapped;
}

export const ArrowLeft = wrapMonochrome(LucideArrowLeft, "ArrowLeft");
export const Battery = wrapMonochrome(LucideBattery, "Battery");
export const Bookmark = wrapMonochrome(LucideBookmark, "Bookmark");
export const Building2 = wrapMonochrome(LucideBuilding2, "Building2");
export const Camera = wrapMonochrome(LucideCamera, "Camera");
export const Car = wrapMonochrome(LucideCar, "Car");
export const Check = wrapMonochrome(LucideCheck, "Check");
export const ChevronRight = wrapMonochrome(LucideChevronRight, "ChevronRight");
export const Clock = wrapMonochrome(LucideClock, "Clock");
export const Coffee = wrapMonochrome(LucideCoffee, "Coffee");
export const Compass = wrapMonochrome(LucideCompass, "Compass");
export const Dumbbell = wrapMonochrome(LucideDumbbell, "Dumbbell");
export const EyeOff = wrapMonochrome(LucideEyeOff, "EyeOff");
export const Flame = wrapMonochrome(LucideFlame, "Flame");
export const Footprints = wrapMonochrome(LucideFootprints, "Footprints");
export const Ghost = wrapMonochrome(LucideGhost, "Ghost");
export const Globe = wrapMonochrome(LucideGlobe, "Globe");
export const Hand = wrapMonochrome(LucideHand, "Hand");
export const Headphones = wrapMonochrome(LucideHeadphones, "Headphones");
export const ImageIcon = wrapMonochrome(LucideImage, "ImageIcon");
export const Layers = wrapMonochrome(LucideLayers, "Layers");
export const Locate = wrapMonochrome(LucideLocate, "Locate");
export const Lock = wrapMonochrome(LucideLock, "Lock");
export const MapPin = wrapMonochrome(LucideMapPin, "MapPin");
export const MessageCircle = wrapMonochrome(LucideMessageCircle, "MessageCircle");
export const Moon = wrapMonochrome(LucideMoon, "Moon");
export const Music = wrapMonochrome(LucideMusic, "Music");
export const Navigation = wrapMonochrome(LucideNavigation, "Navigation");
export const Palette = wrapMonochrome(LucidePalette, "Palette");
export const Pause = wrapMonochrome(LucidePause, "Pause");
export const Play = wrapMonochrome(LucidePlay, "Play");
export const Plus = wrapMonochrome(LucidePlus, "Plus");
export const Radio = wrapMonochrome(LucideRadio, "Radio");
export const RefreshCw = wrapMonochrome(LucideRefreshCw, "RefreshCw");
export const Search = wrapMonochrome(LucideSearch, "Search");
export const Send = wrapMonochrome(LucideSend, "Send");
export const Settings = wrapMonochrome(LucideSettings, "Settings");
export const Share2 = wrapMonochrome(LucideShare2, "Share2");
export const Shield = wrapMonochrome(LucideShield, "Shield");
export const Smile = wrapMonochrome(LucideSmile, "Smile");
export const Sparkles = wrapMonochrome(LucideSparkles, "Sparkles");
export const Star = wrapMonochrome(LucideStar, "Star");
export const ThumbsUp = wrapMonochrome(LucideThumbsUp, "ThumbsUp");
export const TypeIcon = wrapMonochrome(LucideType, "TypeIcon");
export const Upload = wrapMonochrome(LucideUpload, "Upload");
export const Users = wrapMonochrome(LucideUsers, "Users");
export const Utensils = wrapMonochrome(LucideUtensils, "Utensils");
export const Waves = wrapMonochrome(LucideWaves, "Waves");
export const X = wrapMonochrome(LucideX, "X");
export const Zap = wrapMonochrome(LucideZap, "Zap");

export function VenueCategoryIcon({
  category,
  size = 16,
}: {
  category?: string;
  size?: number;
}) {
  const key = (category || "").toLowerCase();
  if (/gym|fitness|workout|club|sport/.test(key)) return <Dumbbell size={size} />;
  if (/coffee|cafe|espresso|bakery|tea/.test(key)) return <Coffee size={size} />;
  if (/rooftop|lounge|music|vinyl|bar|nightlife/.test(key)) return <Music size={size} />;
  if (/food|market|taco|restaurant|kitchen|dining|eat/.test(key)) return <Utensils size={size} />;
  if (/bay|water|park|beach|promenade|outdoor|sunset/.test(key)) return <Waves size={size} />;
  if (/art|gallery|courtyard|museum|design|mural/.test(key)) return <Palette size={size} />;
  if (/building|tower|hotel|plaza|venue|office|mall|center/.test(key)) return <Building2 size={size} />;
  return <Building2 size={size} />;
}

export function StatusGlyph({
  id,
  size = 15,
}: {
  id?: string;
  size?: number;
}) {
  const key = (id || "").toLowerCase();
  if (key === "listening") return <Headphones size={size} />;
  if (key === "coffee") return <Coffee size={size} />;
  if (key === "moving") return <Car size={size} />;
  if (key === "sleeping") return <Moon size={size} />;
  if (key === "music") return <Music size={size} />;
  if (key === "food") return <Utensils size={size} />;
  if (key === "ghost") return <Ghost size={size} />;
  return <Compass size={size} />;
}
