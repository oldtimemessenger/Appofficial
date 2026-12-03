export const OFFICIAL_OLDTIME_ACCOUNT_ID = "00000000-0000-4000-8000-000000000001";
export const OFFICIAL_OLDTIME_USERNAME = "oldtime";

const PERMANENT_BLUE_BADGE_IDS = new Set([OFFICIAL_OLDTIME_ACCOUNT_ID.toLowerCase()]);

function normalizeId(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export function isOfficialOldtimeAccount(accountId: unknown): boolean {
  const normalized = normalizeId(accountId);
  return normalized.length > 0 && normalized === OFFICIAL_OLDTIME_ACCOUNT_ID.toLowerCase();
}

export function hasPermanentBlueBadge(accountId: unknown): boolean {
  const normalized = normalizeId(accountId);
  return normalized.length > 0 && PERMANENT_BLUE_BADGE_IDS.has(normalized);
}

export function isReservedAccountUsername(username: unknown, accountId?: unknown): boolean {
  const normalized = String(username ?? "").trim().toLowerCase();
  if (normalized !== OFFICIAL_OLDTIME_USERNAME) return false;
  return !isOfficialOldtimeAccount(accountId);
}
