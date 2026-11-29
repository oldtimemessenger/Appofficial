// RedNote (Xiaohongshu)-inspired Discoverable Group Plaza & Community Group Chat registry

const PLAZA_GROUPS_KEY = "oldtime_rednote_plaza_groups_v1";
const PLAZA_REQUESTS_KEY = "oldtime_rednote_join_requests_v1";

export const REDNOTE_GROUP_CATEGORIES = [
  { id: "all", label: "All Plaza" },
  { id: "local", label: "Local" },
  { id: "food", label: "Food & Coffee" },
  { id: "creators", label: "Creators" },
  { id: "music", label: "Music" },
  { id: "fitness", label: "Fitness" },
  { id: "study", label: "Study" },
  { id: "nightlife", label: "Nightlife" },
];

const SEED_DISCOVERABLE_GROUPS = [
  {
    id: "plaza-miami-coffee",
    name: "Weekend Espresso & Matcha Crawl",
    category: "food",
    tags: ["Coffee", "Local", "Weekend"],
    notice: "Drop your favorite spot of the week + meetups every Saturday at 10 AM.",
    description: "Neighborhood café lovers sharing hidden gems, matcha ratings, and weekend hangs.",
    joinMode: "open", // "open" | "approval"
    memberCount: 48,
    maxMembers: 200,
    hostName: "Maya Lin",
    accent: "linear-gradient(135deg, #059669, #10b981)",
    initials: ["M", "J", "K"],
    sampleMessages: [
      { sender: "Maya Lin", role: "Host", body: "Welcome in! Anyone trying the new cortado spot on 2nd Ave today?" },
      { sender: "Devon", role: "", body: "Just stopped by — iced pistachio latte is a 10/10." },
    ],
  },
  {
    id: "plaza-creators-club",
    name: "Visual Creators & Reels Lab",
    category: "creators",
    tags: ["Filmmaking", "Editing", "Collabs"],
    notice: "Share cuts for feedback, drop location tips, and pitch weekend shoots.",
    description: "Short-form directors, photographers, and editors collaborating on real shoots.",
    joinMode: "open",
    memberCount: 112,
    maxMembers: 500,
    hostName: "Jules Vega",
    accent: "linear-gradient(135deg, #1d4ed8, #3b82f6)",
    initials: ["J", "A", "R"],
    sampleMessages: [
      { sender: "Jules Vega", role: "Host", body: "Golden hour rooftop shoot this Friday — drop your IG/handle if you want in." },
    ],
  },
  {
    id: "plaza-sunset-runners",
    name: "Sunset 5K Run Club",
    category: "fitness",
    tags: ["Running", "Wellness", "Social"],
    notice: "All paces welcome! Tuesdays & Thursdays at 6:30 PM by the waterfront.",
    description: "Casual social runs followed by smoothies and cold brew.",
    joinMode: "open",
    memberCount: 74,
    maxMembers: 200,
    hostName: "Chris Park",
    accent: "linear-gradient(135deg, #ea580c, #f59e0b)",
    initials: ["C", "T", "N"],
    sampleMessages: [
      { sender: "Chris Park", role: "Host", body: "Route map is pinned — meeting by the south pier fountain at 6:30!" },
    ],
  },
  {
    id: "plaza-vinyl-afrobeats",
    name: "Late Night Vinyl & Afrobeats",
    category: "music",
    tags: ["Music", "DJ Sets", "Vinyl"],
    notice: "Post tracks, live sets, and secret rooftop shows happening this week.",
    description: "Crate diggers, selectors, and late-night listeners sharing fresh playlists.",
    joinMode: "approval",
    memberCount: 63,
    maxMembers: 150,
    hostName: "Tobi O.",
    accent: "linear-gradient(135deg, #6d28d9, #ec4899)",
    initials: ["T", "S", "L"],
    sampleMessages: [
      { sender: "Tobi O.", role: "Host", body: "Approved members get the RSVP code for Saturday's rooftop listening session." },
    ],
  },
  {
    id: "plaza-focus-study",
    name: "Deep Focus & Study Sprints",
    category: "study",
    tags: ["Study", "Accountability", "Tech"],
    notice: "Check in with your 50-minute sprint goal. No distractions during focus blocks.",
    description: "Students, builders, and designers keeping each other locked in.",
    joinMode: "open",
    memberCount: 91,
    maxMembers: 300,
    hostName: "Elena R.",
    accent: "linear-gradient(135deg, #0f172a, #475569)",
    initials: ["E", "D", "H"],
    sampleMessages: [
      { sender: "Elena R.", role: "Host", body: "Starting a 50/10 Pomodoro block right now — drop your goal below!" },
    ],
  },
  {
    id: "plaza-city-afterhours",
    name: "City After-Hours & Pop-Ups",
    category: "nightlife",
    tags: ["Pop-Ups", "Events", "Local"],
    notice: "Verified local pop-ups, art nights, and live shows only. Keep it respectful.",
    description: "Real-time word on gallery openings, night markets, and live venues.",
    joinMode: "approval",
    memberCount: 134,
    maxMembers: 500,
    hostName: "Nadia K.",
    accent: "linear-gradient(135deg, #be123c, #f43f5e)",
    initials: ["N", "M", "V"],
    sampleMessages: [
      { sender: "Nadia K.", role: "Host", body: "Night market opens at 8 PM tonight with 14 street food stalls." },
    ],
  },
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function getDiscoverableGroups() {
  const custom = readJson(PLAZA_GROUPS_KEY, []);
  const byId = new Map();
  for (const item of Array.isArray(custom) ? custom : []) {
    if (item?.id) byId.set(item.id, item);
  }
  for (const seed of SEED_DISCOVERABLE_GROUPS) {
    if (!byId.has(seed.id)) byId.set(seed.id, seed);
  }
  return [...byId.values()];
}

export function publishDiscoverableGroup(entry) {
  if (!entry?.id || !entry?.name) return null;
  const custom = readJson(PLAZA_GROUPS_KEY, []);
  const record = {
    id: String(entry.id),
    convoId: String(entry.convoId || entry.id),
    name: String(entry.name).trim(),
    category: String(entry.category || "local"),
    tags: Array.isArray(entry.tags) && entry.tags.length ? entry.tags.slice(0, 3) : ["Community"],
    notice: String(entry.notice || entry.description || "Welcome! Say hello when you join.").trim(),
    description: String(entry.description || "").trim(),
    joinMode: entry.joinMode === "approval" ? "approval" : "open",
    memberCount: Math.max(1, Number(entry.memberCount) || 1),
    maxMembers: Number(entry.maxMembers) || 200,
    hostName: String(entry.hostName || "Host"),
    accent: String(entry.accent || "linear-gradient(135deg, #111318, #334155)"),
    initials: Array.isArray(entry.initials) && entry.initials.length ? entry.initials : [String(entry.name).charAt(0).toUpperCase()],
    sampleMessages: [],
  };
  const next = [record, ...(Array.isArray(custom) ? custom.filter(x => x.id !== record.id) : [])].slice(0, 60);
  writeJson(PLAZA_GROUPS_KEY, next);
  return record;
}

export function getJoinRequestMap() {
  return readJson(PLAZA_REQUESTS_KEY, {});
}

export function setJoinRequestState(groupId, status) {
  const map = getJoinRequestMap();
  if (!status) delete map[groupId];
  else map[groupId] = { status, updatedAt: Date.now() };
  writeJson(PLAZA_REQUESTS_KEY, map);
}

export function categoryLabelFor(id) {
  return REDNOTE_GROUP_CATEGORIES.find(c => c.id === id)?.label || "Community";
}
