export const bannedPublicTerms = /\b(?:D1_ERROR|SQLITE_ERROR|TypeError|ReferenceError|SyntaxError|RangeError|URIError|EvalError|AggregateError|ERR_[A-Z0-9_]+|Cannot read propert(?:y|ies)|is not a function|is not defined)\b/i;

const TECHNICAL_PATTERNS = [
  bannedPublicTerms,
  /\b(?:SQLITE_[A-Z_]+|D1_[A-Z_]+|ECONNREFUSED|ETIMEDOUT|ENOTFOUND)\b/,
  /\b(?:Cloudflare|Supabase|MapLibre|OpenFreeMap|OpenMapTiles|WebRTC)\b/i,
  /\bat\s+\S+\s+\([^)]+:\d+:\d+\)/,
];

export function publicNotice(value, fallback = "Something went wrong. Please try again.") {
  const raw = value instanceof Error ? value.message : value;
  const text = typeof raw === "string" ? raw.trim() : "";
  if (!text) return fallback;
  if (TECHNICAL_PATTERNS.some(pattern => pattern.test(text))) return fallback;
  return text;
}

export function publicErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  return publicNotice(error, fallback);
}
