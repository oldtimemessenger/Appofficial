const DEFAULT_FALLBACK = "Something went wrong. Please try again.";

export const bannedPublicTerms = /\b(?:D1_ERROR|SQLITE|R2_BUCKET|Cloudflare Worker|Wrangler|IndexedDB|TypeError|ReferenceError|SyntaxError|RangeError|URIError|EvalError|PostgreSQL|Postgres|Durable Object|miniflare|localhost:\d+)\b/i;

const TECHNICAL_PATTERNS = [
  /^\s*(?:D1_ERROR|SQLITE_|TypeError|ReferenceError|SyntaxError|RangeError|URIError|Error:|AbortError|NetworkError|DOMException|FetchError)/i,
  /\b(?:Cannot read properties|is not a function|is not defined|Unexpected token|internal query|ECONNREFUSED|ETIMEDOUT|SQLITE_CONSTRAINT|no such table)\b/i,
  bannedPublicTerms,
];

function extractMessage(value) {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object" && typeof value.message === "string") {
    return value.message.trim();
  }
  return "";
}

export function publicErrorMessage(error, fallback = DEFAULT_FALLBACK) {
  const message = extractMessage(error);
  if (!message) return fallback;
  if (TECHNICAL_PATTERNS.some((pattern) => pattern.test(message))) {
    return fallback;
  }
  return message;
}

export function publicNotice(message, fallback = DEFAULT_FALLBACK) {
  const text = extractMessage(message);
  if (!text) return fallback;
  if (TECHNICAL_PATTERNS.some((pattern) => pattern.test(text))) {
    return fallback;
  }
  return text;
}
