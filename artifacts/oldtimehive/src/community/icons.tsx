import React from "react";
import {
  Activity as LucideActivity,
  ArrowLeft as LucideArrowLeft,
  BadgeCheck as LucideBadgeCheck,
  Ban as LucideBan,
  BarChart2 as LucideBarChart2,
  Bell as LucideBell,
  Bookmark as LucideBookmark,
  Building2 as LucideBuilding2,
  Camera as LucideCamera,
  Check as LucideCheck,
  ChevronDown as LucideChevronDown,
  ChevronLeft as LucideChevronLeft,
  ChevronRight as LucideChevronRight,
  CirclePlus as LucideCirclePlus,
  Coffee as LucideCoffee,
  Compass as LucideCompass,
  Copy as LucideCopy,
  Cpu as LucideCpu,
  Dumbbell as LucideDumbbell,
  Edit3 as LucideEdit3,
  Eye as LucideEye,
  EyeOff as LucideEyeOff,
  FileText as LucideFileText,
  Film as LucideFilm,
  Flag as LucideFlag,
  Flame as LucideFlame,
  Gamepad2 as LucideGamepad2,
  Ghost as LucideGhost,
  Hash as LucideHash,
  Heart as LucideHeart,
  HeartOff as LucideHeartOff,
  Image as LucideImage,
  Info as LucideInfo,
  Languages as LucideLanguages,
  LayoutGrid as LucideLayoutGrid,
  Link2 as LucideLink2,
  List as LucideList,
  Medal as LucideMedal,
  MessageCircle as LucideMessageCircle,
  MessagesSquare as LucideMessagesSquare,
  Monitor as LucideMonitor,
  Moon as LucideMoon,
  MoreHorizontal as LucideMoreHorizontal,
  Music as LucideMusic,
  Palette as LucidePalette,
  PenSquare as LucidePenSquare,
  Pin as LucidePin,
  Plus as LucidePlus,
  Quote as LucideQuote,
  Radio as LucideRadio,
  Repeat2 as LucideRepeat2,
  Search as LucideSearch,
  Send as LucideSend,
  Share as LucideShare,
  Share2 as LucideShare2,
  Shield as LucideShield,
  ShieldAlert as LucideShieldAlert,
  SlidersHorizontal as LucideSlidersHorizontal,
  Sparkles as LucideSparkles,
  Sun as LucideSun,
  Swords as LucideSwords,
  Target as LucideTarget,
  ThumbsDown as LucideThumbsDown,
  ThumbsUp as LucideThumbsUp,
  Timer as LucideTimer,
  Trash2 as LucideTrash2,
  Trophy as LucideTrophy,
  Users as LucideUsers,
  UserX as LucideUserX,
  Utensils as LucideUtensils,
  Waves as LucideWaves,
  X as LucideX,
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

/* ============================================================================
   UNIFIED MONOCHROME X/TWITTER-GRADE POST ACTION & UI ICONS (lucide-react)
   ============================================================================ */

export const OtComment = wrapMonochrome(LucideMessageCircle, "OtComment", 1.75);
export const OtRepost = wrapMonochrome(LucideRepeat2, "OtRepost", 1.75);
export const OtHeart = wrapMonochrome(LucideHeart, "OtHeart", 1.75);
export const OtBookmark = wrapMonochrome(LucideBookmark, "OtBookmark", 1.75);
export const OtShare = wrapMonochrome(LucideShare, "OtShare", 1.75);

export const Activity = wrapMonochrome(LucideActivity, "Activity");
export const ArrowLeft = wrapMonochrome(LucideArrowLeft, "ArrowLeft");
export const BadgeCheck = wrapMonochrome(LucideBadgeCheck, "BadgeCheck");
export const Ban = wrapMonochrome(LucideBan, "Ban");
export const BarChart2 = wrapMonochrome(LucideBarChart2, "BarChart2");
export const Bell = wrapMonochrome(LucideBell, "Bell");
export const Bookmark = wrapMonochrome(LucideBookmark, "Bookmark");
export const Building2 = wrapMonochrome(LucideBuilding2, "Building2");
export const Camera = wrapMonochrome(LucideCamera, "Camera");
export const Check = wrapMonochrome(LucideCheck, "Check");
export const ChevronDown = wrapMonochrome(LucideChevronDown, "ChevronDown");
export const ChevronLeft = wrapMonochrome(LucideChevronLeft, "ChevronLeft");
export const ChevronRight = wrapMonochrome(LucideChevronRight, "ChevronRight");
export const CirclePlus = wrapMonochrome(LucideCirclePlus, "CirclePlus");
export const Coffee = wrapMonochrome(LucideCoffee, "Coffee");
export const Compass = wrapMonochrome(LucideCompass, "Compass");
export const Copy = wrapMonochrome(LucideCopy, "Copy");
export const Cpu = wrapMonochrome(LucideCpu, "Cpu");
export const Dumbbell = wrapMonochrome(LucideDumbbell, "Dumbbell");
export const Edit3 = wrapMonochrome(LucideEdit3, "Edit3");
export const Eye = wrapMonochrome(LucideEye, "Eye");
export const EyeOff = wrapMonochrome(LucideEyeOff, "EyeOff");
export const FileText = wrapMonochrome(LucideFileText, "FileText");
export const Film = wrapMonochrome(LucideFilm, "Film");
export const Flag = wrapMonochrome(LucideFlag, "Flag");
export const Flame = wrapMonochrome(LucideFlame, "Flame");
export const Gamepad2 = wrapMonochrome(LucideGamepad2, "Gamepad2");
export const Ghost = wrapMonochrome(LucideGhost, "Ghost");
export const Hash = wrapMonochrome(LucideHash, "Hash");
export const Heart = wrapMonochrome(LucideHeart, "Heart");
export const HeartOff = wrapMonochrome(LucideHeartOff, "HeartOff");
export const Image = wrapMonochrome(LucideImage, "Image");
export const Info = wrapMonochrome(LucideInfo, "Info");
export const Languages = wrapMonochrome(LucideLanguages, "Languages");
export const LayoutGrid = wrapMonochrome(LucideLayoutGrid, "LayoutGrid");
export const Link2 = wrapMonochrome(LucideLink2, "Link2");
export const List = wrapMonochrome(LucideList, "List");
export const Medal = wrapMonochrome(LucideMedal, "Medal");
export const MessageCircle = wrapMonochrome(LucideMessageCircle, "MessageCircle");
export const MessagesSquare = wrapMonochrome(LucideMessagesSquare, "MessagesSquare");
export const Monitor = wrapMonochrome(LucideMonitor, "Monitor");
export const Moon = wrapMonochrome(LucideMoon, "Moon");
export const MoreHorizontal = wrapMonochrome(LucideMoreHorizontal, "MoreHorizontal");
export const Music = wrapMonochrome(LucideMusic, "Music");
export const Palette = wrapMonochrome(LucidePalette, "Palette");
export const PenSquare = wrapMonochrome(LucidePenSquare, "PenSquare");
export const Pin = wrapMonochrome(LucidePin, "Pin");
export const Plus = wrapMonochrome(LucidePlus, "Plus");
export const Quote = wrapMonochrome(LucideQuote, "Quote");
export const Radio = wrapMonochrome(LucideRadio, "Radio");
export const Repeat2 = wrapMonochrome(LucideRepeat2, "Repeat2");
export const Search = wrapMonochrome(LucideSearch, "Search");
export const Send = wrapMonochrome(LucideSend, "Send");
export const Share2 = wrapMonochrome(LucideShare2, "Share2");
export const ShareUp = wrapMonochrome(LucideShare, "ShareUp");
export const Shield = wrapMonochrome(LucideShield, "Shield");
export const ShieldAlert = wrapMonochrome(LucideShieldAlert, "ShieldAlert");
export const SlidersHorizontal = wrapMonochrome(LucideSlidersHorizontal, "SlidersHorizontal");
export const Sparkles = wrapMonochrome(LucideSparkles, "Sparkles");
export const Sun = wrapMonochrome(LucideSun, "Sun");
export const Swords = wrapMonochrome(LucideSwords, "Swords");
export const Target = wrapMonochrome(LucideTarget, "Target");
export const ThumbsDown = wrapMonochrome(LucideThumbsDown, "ThumbsDown");
export const ThumbsUp = wrapMonochrome(LucideThumbsUp, "ThumbsUp");
export const Timer = wrapMonochrome(LucideTimer, "Timer");
export const Trash2 = wrapMonochrome(LucideTrash2, "Trash2");
export const Trophy = wrapMonochrome(LucideTrophy, "Trophy");
export const Users = wrapMonochrome(LucideUsers, "Users");
export const UserX = wrapMonochrome(LucideUserX, "UserX");
export const Utensils = wrapMonochrome(LucideUtensils, "Utensils");
export const Waves = wrapMonochrome(LucideWaves, "Waves");
export const X = wrapMonochrome(LucideX, "X");

export function CategoryIcon({
  name,
  size = 16,
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  const key = (name || "").toLowerCase();
  if (/ghost/.test(key)) {
    return <Ghost size={size} />;
  }
  if (/iron|tempo|gym|strength|fitness|lift|workout|hypertrophy|run|train/.test(key)) {
    return <Dumbbell size={size} />;
  }
  if (/counter|crumb|bakery|pastry|coffee|espresso|matcha|cafe|latte|tea/.test(key)) {
    return <Coffee size={size} />;
  }
  if (/eat|food|dinner|kitchen|chef|restaurant|brunch|sushi|taco|ramen/.test(key)) {
    return <Utensils size={size} />;
  }
  if (/tech|silicon|hardware|code|dev|ai|startup|cyber|build|craft/.test(key)) {
    return <Cpu size={size} />;
  }
  if (/music|vinyl|dj|concert|live|sound|audio|hiphop|jazz/.test(key)) {
    return <Music size={size} />;
  }
  if (/beach|south fl|ocean|surf|coast|island|bay|water/.test(key)) {
    return <Waves size={size} />;
  }
  if (/night|late|after hours|midnight|moon/.test(key)) {
    return <Moon size={size} />;
  }
  if (/sport|soccer|nba|nfl|mlb|ufc|f1|tennis|hoops|football|match|game day/.test(key)) {
    return <Trophy size={size} />;
  }
  if (/building|venue|city|downtown|urban|architecture|hotel|office|campus|tower|houston|nyc|la|miami|texas|florida|austin|dallas|chicago|boston|vegas/.test(key)) {
    return <Building2 size={size} />;
  }
  if (/design|art|fashion|style|creative|ui|ux|studio|gallery/.test(key)) {
    return <Palette size={size} />;
  }
  if (/photo|camera|street|visual|lens/.test(key)) {
    return <Camera size={size} />;
  }
  if (/film|movie|cinema|tv|show|media/.test(key)) {
    return <Film size={size} />;
  }
  if (/game|gaming|esport|console/.test(key)) {
    return <Gamepad2 size={size} />;
  }
  if (/for you|hot|trending|viral/.test(key)) {
    return <Flame size={size} />;
  }
  if (/follow|friend|people|social/.test(key)) {
    return <Users size={size} />;
  }
  if (/explore|search|discover/.test(key)) {
    return <Search size={size} />;
  }
  return <Compass size={size} />;
}
