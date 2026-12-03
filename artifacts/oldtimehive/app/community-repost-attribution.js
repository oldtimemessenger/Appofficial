export function compactRepostSummary(friends = [], count = friends.length) {
  if (!Array.isArray(friends) || !friends[0]) return null;
  const first = friends[0];
  const username = String(first.username || first.displayName || "friend").replace(/^@/, "");
  const total = Number.isSafeInteger(count) && count >= 0 ? count : friends.length;
  const more = Math.max(0, total - 1);
  const extraLabel = more ? `and ${more} ${more === 1 ? "other" : "others"}` : "";
  return {
    firstName: `@${username}`,
    extraLabel,
    label: `Reposted by @${username}${extraLabel ? ` ${extraLabel}` : ""}`,
  };
}

export function resolveRepostAttribution(post, { account = null } = {}) {
  if (!post?.id) return null;
  const me = typeof account?.me === "function" ? account.me() : null;
  const canSee = id => (typeof account?.canSee === "function" ? account.canSee(id) : true);
  const lookupUser = id => (typeof account?.user === "function" ? account.user(id) : null);

  const repostIds = Array.isArray(post.reposts) ? [...new Set(post.reposts)] : [];
  const mine = Boolean(me && (post.repostedByMe || repostIds.includes(me.id)));
  const preview = (Array.isArray(post.repostedByPreview) ? post.repostedByPreview : [])
    .filter(person => person && (person.id || person.username || person.name || person.displayName) && (!person.id || canSee(person.id)));
  const friends = (Array.isArray(post.repostedByFriends) ? post.repostedByFriends : [])
    .filter(person => person && (person.id || person.username || person.name || person.displayName) && (!person.id || canSee(person.id)));

  const count = Math.max(
    0,
    Number(post.repostCount) || 0,
    Number(post.friendRepostCount) || 0,
    mine ? 1 : 0,
    preview.length,
    friends.length,
    repostIds.length,
  );
  if (!count) return null;

  let primary = preview[0] || friends[0] || null;
  if (!primary && repostIds.length) {
    for (const id of repostIds) {
      if (id === me?.id) continue;
      const u = lookupUser(id);
      if (u && canSee(id)) {
        primary = u;
        break;
      }
    }
  }
  if (!primary && mine && me) primary = me;

  const resolvedUser = primary?.id ? { ...(lookupUser(primary.id) || {}), ...primary } : primary;
  const rawName = String(
    resolvedUser?.name ||
    resolvedUser?.displayName ||
    resolvedUser?.username ||
    "",
  ).trim().replace(/^@/, "");

  const more = Math.max(0, count - 1);
  const extraLabel = rawName && more > 0 ? `and ${more} ${more === 1 ? "other" : "others"}` : "";
  const label = rawName
    ? `Reposted by ${rawName}${extraLabel ? ` ${extraLabel}` : ""}`
    : count === 1
      ? "Reposted"
      : `Reposted by ${new Intl.NumberFormat().format(count)} people`;

  return {
    name: rawName,
    userId: resolvedUser?.id || "",
    count,
    more,
    extraLabel,
    label,
  };
}

export function renderTwitterRepostAttribution(
  post,
  { esc, account = null, repostIcon = "", surface = "overlay" } = {},
) {
  const summary = resolveRepostAttribution(post, { account });
  if (!summary) return "";
  const modeClass = surface === "light" ? "is-light" : "is-overlay";
  const textMarkup = summary.name
    ? `Reposted by <b>${esc(summary.name)}</b>${summary.extraLabel ? ` ${esc(summary.extraLabel)}` : ""}`
    : esc(summary.label);
  return `<button type="button" class="ot-x-repost-attribution ${modeClass}" data-reposters-open="${esc(post.id)}" aria-label="${esc(summary.label)}" aria-haspopup="dialog"><span class="ot-x-repost-ic" aria-hidden="true">${repostIcon}</span><span class="ot-x-repost-text">${textMarkup}</span></button>`;
}

export function renderTwitterFromAttribution({
  sourceOwner = null,
  authorId = "",
  esc,
  surface = "overlay",
  profileAttr = "data-profile",
} = {}) {
  if (!sourceOwner) return "";
  const ownerId = String(sourceOwner.id || "").trim();
  const currentAuthorId = String(authorId || "").trim();
  if (ownerId && currentAuthorId && ownerId === currentAuthorId) return "";
  const handle = String(
    sourceOwner.username || sourceOwner.name || sourceOwner.displayName || "",
  ).trim().replace(/^@/, "");
  if (!handle) return "";
  const modeClass = surface === "light" ? "is-light" : "is-overlay";
  if (ownerId) {
    return `<button type="button" class="ot-x-from-attribution ${modeClass}" ${profileAttr}="${esc(ownerId)}" aria-label="From ${esc(handle)}"><span class="ot-x-from-prefix">From</span> <b class="ot-x-from-user">${esc(handle)}</b></button>`;
  }
  return `<span class="ot-x-from-attribution ${modeClass}" aria-label="From ${esc(handle)}"><span class="ot-x-from-prefix">From</span> <b class="ot-x-from-user">${esc(handle)}</b></span>`;
}
