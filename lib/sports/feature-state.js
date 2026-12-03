export const SPORTS_MODE_ENABLED = false;

export function sportsMutationDisabled(method) {
  return !["GET", "HEAD", "OPTIONS"].includes(String(method || "").toUpperCase());
}
