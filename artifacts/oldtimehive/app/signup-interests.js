import { normalizeInterestWord } from "./interest-entry.js";
// Keep known topic ids stable; custom interests are safe, bounded plain text.
export const SIGNUP_INTERESTS_MIN = 0;
export const SIGNUP_INTERESTS_MAX = 10;

export function normalizeSignupInterests(selected, allowed) {
  const unique = new Map();
  for (const item of selected || []) {
    const value = normalizeInterestWord(item, allowed);
    if (value && !unique.has(value.toLowerCase())) unique.set(value.toLowerCase(), value);
  }
  return [...unique.values()].slice(0, SIGNUP_INTERESTS_MAX);
}

export function signupInterestsError(selected, allowed) {
  const count = normalizeSignupInterests(selected, allowed).length;
  if (count > SIGNUP_INTERESTS_MAX) return `Choose no more than ${SIGNUP_INTERESTS_MAX} interests.`;
  return "";
}

export function signupInterestsCountLabel(count) {
  return count > 0 ? `${count} selected` : "Optional";
}
