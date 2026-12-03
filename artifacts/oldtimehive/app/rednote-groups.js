// RedNote-style Profile Group Chat Registry (List on Profile + Instant Join / Approval Required)

const PROFILE_GROUPS_KEY = "oldtime_rednote_profile_groups_v2";
const LEGACY_PLAZA_KEY = "oldtime_rednote_plaza_groups_v1";
const JOIN_REQUESTS_KEY = "oldtime_rednote_join_requests_v2";

export const REDNOTE_GROUP_CATEGORIES = [
  { id: "local", label: "Local" },
  { id: "food", label: "Food & Coffee" },
  { id: "creators", label: "Creators" },
  { id: "music", label: "Music" },
  { id: "fitness", label: "Fitness" },
  { id: "study", label: "Study" },
  { id: "nightlife", label: "Nightlife" },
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

export function getAllProfileGroups() {
  const list = readJson(PROFILE_GROUPS_KEY, null);
  if (Array.isArray(list)) return list;
  // One-time migration from legacy storage if present
  const legacy = readJson(LEGACY_PLAZA_KEY, []);
  if (Array.isArray(legacy) && legacy.length) {
    const migrated = legacy.map((item) => ({
      ...item,
      listOnProfile: true,
      pendingRequests: Array.isArray(item.pendingRequests) ? item.pendingRequests : [],
    }));
    writeJson(PROFILE_GROUPS_KEY, migrated);
    return migrated;
  }
  return [];
}

export function getProfileListedGroups(ownerId, ownerUsername = "") {
  const all = getAllProfileGroups();
  const cleanId = String(ownerId || "").trim();
  const cleanUser = String(ownerUsername || "").replace(/^@/, "").trim().toLowerCase();
  return all.filter((g) => {
    if (!g || g.listOnProfile === false) return false;
    if (cleanId && String(g.ownerId || "") === cleanId) return true;
    if (cleanUser && String(g.ownerUsername || "").replace(/^@/, "").toLowerCase() === cleanUser) {
      return true;
    }
    return false;
  });
}

export function upsertProfileGroup(entry) {
  if (!entry?.id || !entry?.name) return null;
  const existingList = getAllProfileGroups();
  const prev = existingList.find((x) => x.id === String(entry.id) || x.convoId === String(entry.convoId || ""));
  const record = {
    id: String(entry.id),
    convoId: String(entry.convoId || entry.id),
    ownerId: String(entry.ownerId || prev?.ownerId || ""),
    ownerUsername: String(entry.ownerUsername || prev?.ownerUsername || "").replace(/^@/, ""),
    name: String(entry.name).trim(),
    category: String(entry.category || prev?.category || "local"),
    tags: Array.isArray(entry.tags) && entry.tags.length
      ? entry.tags.slice(0, 3)
      : [categoryLabelFor(entry.category || prev?.category || "local")],
    notice: String(entry.notice ?? prev?.notice ?? "Welcome! Say hello when you join.").trim(),
    description: String(entry.description ?? prev?.description ?? "").trim(),
    listOnProfile: entry.listOnProfile !== false,
    joinMode: entry.joinMode === "approval" ? "approval" : "open",
    memberCount: Math.max(1, Number(entry.memberCount) || Number(prev?.memberCount) || 1),
    maxMembers: Number(entry.maxMembers) || Number(prev?.maxMembers) || 200,
    hostName: String(entry.hostName || prev?.hostName || "Host"),
    accent: String(entry.accent || prev?.accent || "linear-gradient(135deg, #111318, #334155)"),
    initials: Array.isArray(entry.initials) && entry.initials.length
      ? entry.initials
      : [String(entry.name).trim().charAt(0).toUpperCase() || "G"],
    pendingRequests: Array.isArray(entry.pendingRequests)
      ? entry.pendingRequests
      : Array.isArray(prev?.pendingRequests)
        ? prev.pendingRequests
        : [],
    updatedAt: Date.now(),
  };
  const next = [record, ...existingList.filter((x) => x.id !== record.id)].slice(0, 80);
  writeJson(PROFILE_GROUPS_KEY, next);
  return record;
}

export function removeProfileGroup(groupIdOrConvoId) {
  const key = String(groupIdOrConvoId || "");
  if (!key) return;
  const list = getAllProfileGroups();
  const next = list.filter((x) => x.id !== key && x.convoId !== key);
  writeJson(PROFILE_GROUPS_KEY, next);
}

export function getJoinRequestMap() {
  return readJson(JOIN_REQUESTS_KEY, {});
}

export function setJoinRequestState(groupId, status) {
  const map = getJoinRequestMap();
  if (!status) delete map[groupId];
  else map[groupId] = { status, updatedAt: Date.now() };
  writeJson(JOIN_REQUESTS_KEY, map);
}

export function requestJoinProfileGroup(groupId, user) {
  if (!groupId || !user?.id) return false;
  const list = getAllProfileGroups();
  const idx = list.findIndex((g) => g.id === groupId || g.convoId === groupId);
  if (idx < 0) return false;
  const target = list[idx];
  const reqs = Array.isArray(target.pendingRequests) ? [...target.pendingRequests] : [];
  if (!reqs.some((r) => r.userId === user.id)) {
    reqs.unshift({
      userId: String(user.id),
      name: String(user.name || user.username || "Member"),
      username: String(user.username || "member").replace(/^@/, ""),
      avatar: String(user.avatar || user.avatarUrl || ""),
      requestedAt: Date.now(),
    });
  }
  list[idx] = { ...target, pendingRequests: reqs };
  writeJson(PROFILE_GROUPS_KEY, list);
  setJoinRequestState(target.id, "pending");
  return true;
}

export function cancelJoinRequest(groupId, userId) {
  const list = getAllProfileGroups();
  const idx = list.findIndex((g) => g.id === groupId || g.convoId === groupId);
  if (idx >= 0) {
    const target = list[idx];
    const reqs = (target.pendingRequests || []).filter((r) => r.userId !== userId);
    list[idx] = { ...target, pendingRequests: reqs };
    writeJson(PROFILE_GROUPS_KEY, list);
    setJoinRequestState(target.id, null);
  }
}

export function resolveJoinRequest(groupIdOrConvoId, userId, approved) {
  const list = getAllProfileGroups();
  const idx = list.findIndex((g) => g.id === groupIdOrConvoId || g.convoId === groupIdOrConvoId);
  if (idx < 0) return null;
  const target = list[idx];
  const req = (target.pendingRequests || []).find((r) => r.userId === userId) || null;
  const remaining = (target.pendingRequests || []).filter((r) => r.userId !== userId);
  list[idx] = {
    ...target,
    pendingRequests: remaining,
    memberCount: approved ? (Number(target.memberCount) || 1) + 1 : target.memberCount,
  };
  writeJson(PROFILE_GROUPS_KEY, list);
  setJoinRequestState(target.id, approved ? "approved" : null);
  return req;
}

export function categoryLabelFor(id) {
  return REDNOTE_GROUP_CATEGORIES.find((c) => c.id === id)?.label || "Community";
}

// Backward-compatible exports
export const getDiscoverableGroups = getAllProfileGroups;
export const publishDiscoverableGroup = upsertProfileGroup;
