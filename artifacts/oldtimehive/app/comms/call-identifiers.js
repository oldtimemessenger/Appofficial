const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function callAccountIdFor(userId, getUser) {
  if (typeof userId !== "string" || !userId) return null;
  const linkedId = getUser?.(userId)?.cloudAccountId;
  const accountId = typeof linkedId === "string" && linkedId ? linkedId : userId;
  return uuidPattern.test(accountId) ? accountId : null;
}

export function localCallUserIdFor(accountId, users) {
  if (typeof accountId !== "string" || !accountId) return "";
  const profile = (Array.isArray(users) ? users : []).find(user =>
    user?.id === accountId || user?.cloudAccountId === accountId
  );
  return typeof profile?.id === "string" && profile.id ? profile.id : accountId;
}
