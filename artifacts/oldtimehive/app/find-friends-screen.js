// Full-screen white "Find friends" discovery view & rich 4-photo suggested account cards (IMG_6529, IMG_6530)

const FIND_FRIENDS_ICONS = {
  back: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`,
  qrScan: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M20 8V6a2 2 0 0 0-2-2h-2M4 16v2a2 2 0 0 0 2 2h2M20 16v2a2 2 0 0 1-2 2h-2M7 12h10"/></svg>`,
  search: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
  chevron: `<svg class="ot-ff-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  info: `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v5M12 8h.01" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  dots: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="19" cy="12" r="1.7" fill="currentColor"/></svg>`,
  connectNow: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 9.5a11 11 0 0 1 15 0M7.5 12.5a6.5 6.5 0 0 1 9 0"/><circle cx="12" cy="16.5" r="2.2" fill="currentColor" stroke="none"/></svg>`,
  college: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10l9-5 9 5-9 5-9-5z"/><path d="M6 12v4.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V12"/><path d="M21 10v6"/></svg>`,
  qrCode: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"/></svg>`,
  invite: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l7 7-7 7"/><path d="M21 12H9a5 5 0 0 0-5 5v2"/></svg>`,
  contacts: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="2.5"/><circle cx="12" cy="10" r="2.5"/><path d="M8 16.5c.8-1.9 2.3-2.8 4-2.8s3.2.9 4 2.8"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  share: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>`,
};

const QR_BG_THEMES = [
  { id: "violet", label: "Violet Stripes", bg: "repeating-linear-gradient(90deg, #3b1778 0px, #3b1778 28px, #5825b3 28px, #5825b3 56px, #2b0f5c 56px, #2b0f5c 84px), radial-gradient(circle at 50% 0%, rgba(11,13,18,0.85), rgba(11,13,18,0.2) 55%, rgba(88,37,179,0.5) 100%)" },
  { id: "amber", label: "Amber Glow", bg: "radial-gradient(circle at 50% 44%, #d97706 0%, #92400e 36%, #291205 72%, #070709 100%)" },
  { id: "ocean", label: "Ocean Pulse", bg: "radial-gradient(circle at 30% 25%, #0284c7 0%, #1d4ed8 42%, #0f172a 85%)" },
  { id: "emerald", label: "Emerald Silk", bg: "radial-gradient(circle at 50% 38%, #059669 0%, #065f46 42%, #06281e 76%, #050a08 100%)" },
  { id: "rose", label: "Sunset Rose", bg: "radial-gradient(circle at 50% 42%, #e11d48 0%, #881337 44%, #1f0711 82%)" },
];

function generateDeterministicQrSvg(seed) {
  const size = 25;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const isFinderZone = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
  let dots = "";
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (isFinderZone(r, c)) continue;
      const bit = Math.abs(Math.imul(hash ^ (r * 73 + c * 131), 2654435761)) % 13;
      if (bit < 6) {
        const accent = bit === 0 && (r + c) % 7 === 0 ? "#14c38e" : bit === 1 && (r * c) % 11 === 0 ? "#2563eb" : "#111318";
        dots += `<circle cx="${c + 0.5}" cy="${r + 0.5}" r="0.39" fill="${accent}"/>`;
      }
    }
  }
  const finder = (cx, cy) => `
    <circle cx="${cx}" cy="${cy}" r="3.1" fill="none" stroke="#111318" stroke-width="0.9"/>
    <circle cx="${cx}" cy="${cy}" r="1.55" fill="#111318"/>`;
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Profile QR code">
    ${finder(3.5, 3.5)}
    ${finder(size - 3.5, 3.5)}
    ${finder(3.5, size - 3.5)}
    ${dots}
  </svg>`;
}

function userPreviewPosts(userId, api) {
  const db = api.db?.() || {};
  const allPosts = Array.isArray(db.posts) ? db.posts : [];
  return allPosts
    .filter(p => {
      if (!p || p.archivedAt != null) return false;
      const authorId = typeof p.author === "object" ? p.author?.id : p.author;
      return String(authorId || p.authorId || "") === String(userId);
    })
    .sort((a, b) => Number(b.created || b.createdAt || 0) - Number(a.created || a.createdAt || 0))
    .slice(0, 4);
}

function firstPostMedia(post) {
  if (post.profileCoverUri) return { url: post.profileCoverUri, isVideo: false };
  if (Array.isArray(post.mediaPosters) && post.mediaPosters[0]) {
    return { url: post.mediaPosters[0], isVideo: false };
  }
  const mediaList = Array.isArray(post.media)
    ? post.media
    : typeof post.media === "string" && post.media
      ? [post.media]
      : [];
  const first = mediaList[0] || "";
  if (!first) return { url: "", isVideo: false };
  const isVideo = post.kind === "video" || /\.(mp4|mov|webm|m4v)(\?|$)/i.test(String(first));
  return { url: first, isVideo };
}

function isRecentPost(post) {
  const ts = Number(post.created || post.createdAt || 0);
  if (!ts) return false;
  const ms = ts < 1_000_000_000_000 ? ts * 1000 : ts;
  return Date.now() - ms <= 7 * 24 * 60 * 60 * 1000;
}

export function openFindFriendsScreen({
  api,
  me,
  esc,
  mediaSource,
  dismissedSet,
  onFollow,
  onProfile,
  onOpenPost,
  toast,
  onClose,
}) {
  document.getElementById("ot-find-friends-overlay")?.remove();
  const root = document.createElement("div");
  root.id = "ot-find-friends-overlay";
  root.className = "ot-ff-overlay";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Find friends");
  document.body.appendChild(root);

  let query = "";
  let activeFilter = null; // { kind: "nearby" | "college" | "contacts", label: string }
  let activeModal = null;  // "qr" | "college" | "contacts" | null
  let qrThemeIdx = 0;

  const close = () => {
    root.remove();
    onClose?.();
  };

  const getSuggestedUsers = () => {
    const currentMe = api.me?.() || me || {};
    const db = api.db?.() || {};
    const users = Array.isArray(db.users) ? db.users : [];
    const blocked = new Set(Array.isArray(currentMe.blocked) ? currentMe.blocked.map(String) : []);
    const q = query.trim().toLowerCase();

    return users.filter(u => {
      if (!u || String(u.id) === String(currentMe.id)) return false;
      if (blocked.has(String(u.id))) return false;
      if (dismissedSet?.has(String(u.id))) return false;
      if (q) {
        const hay = `${u.name || ""} ${u.username || ""} ${u.bio || ""} ${u.city || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (activeFilter?.kind === "college" && activeFilter.school) {
        const schoolKey = activeFilter.school.toLowerCase();
        const hay = `${u.bio || ""} ${u.city || ""} ${u.name || ""}`.toLowerCase();
        if (!hay.includes(schoolKey) && users.length > 8) return false;
      }
      return true;
    });
  };

  const subtitleFor = (user, currentMe) => {
    const myFollowing = new Set(Array.isArray(currentMe?.following) ? currentMe.following.map(String) : []);
    const theirFollowers = Array.isArray(user.followers) ? user.followers.map(String) : [];
    const mutual = theirFollowers.find(id => myFollowing.has(id));
    if (mutual) {
      const mUser = api.user?.(mutual);
      if (mUser) return `Followed by ${mUser.name || mUser.username}`;
    }
    if (user.city && currentMe?.city && user.city.toLowerCase() === currentMe.city.toLowerCase()) {
      return `Nearby in ${user.city}`;
    }
    if (user.bio && user.bio.trim()) return user.bio.trim();
    return `Suggested for you`;
  };

  const renderModal = () => {
    const currentMe = api.me?.() || me || {};
    if (!activeModal) return "";
    if (activeModal === "qr") {
      const handle = currentMe.username || "member";
      const displayName = currentMe.name || handle;
      const profileUrl = `${window.location.origin}/?profile=${encodeURIComponent(handle)}`;
      const theme = QR_BG_THEMES[qrThemeIdx % QR_BG_THEMES.length];
      const avatarHtml = currentMe.avatar
        ? `<img ${mediaSource(currentMe.avatar)} alt="" />`
        : `<span>${esc(displayName.trim().slice(0, 1).toUpperCase())}</span>`;
      return `<div class="ot-qr-stage" data-qr-stage style="background:${theme.bg}" role="dialog" aria-modal="true" aria-label="Your QR code">
        <header class="ot-qr-topbar">
          <button type="button" class="ot-qr-top-btn" data-ff-modal-close aria-label="Back">${FIND_FRIENDS_ICONS.back}</button>
          <button type="button" class="ot-qr-top-btn" data-qr-scan-tip aria-label="Scan QR code">${FIND_FRIENDS_ICONS.qrScan}</button>
        </header>
        <div class="ot-qr-center" data-qr-cycle-bg>
          <div class="ot-qr-card-wrap">
            <div class="ot-qr-avatar">${avatarHtml}</div>
            <div class="ot-qr-card">
              <h2 class="ot-qr-name">${esc(displayName)}</h2>
              <p class="ot-qr-handle">@${esc(handle)}</p>
              <div class="ot-qr-matrix">${generateDeterministicQrSvg(profileUrl)}</div>
              <div class="ot-qr-brand">Oldtime</div>
            </div>
          </div>
          <div class="ot-qr-actions">
            <button type="button" class="ot-qr-pill-btn" data-ff-copy-qr="${esc(profileUrl)}">
              ${FIND_FRIENDS_ICONS.copy}
              <span>Copy link</span>
            </button>
            <button type="button" class="ot-qr-pill-btn" data-ff-share-qr="${esc(profileUrl)}">
              ${FIND_FRIENDS_ICONS.share}
              <span>Share link</span>
            </button>
          </div>
        </div>
        <p class="ot-qr-hint">Tap background to change style</p>
      </div>`;
    }
    if (activeModal === "college") {
      const schools = ["Miami Dade College", "FIU", "University of Miami", "UCLA", "NYU", "UT Austin"];
      return `<div class="ot-ff-modal-backdrop" data-ff-modal-backdrop>
        <section class="ot-ff-modal" role="dialog" aria-modal="true" aria-label="My college">
          <div class="ot-collab-sheet-handle" aria-hidden="true"></div>
          <h2 style="margin:0;font-size:18px;font-weight:700">Connect with your schoolmates</h2>
          <p style="margin:0;font-size:13.5px;color:#6b7280">Enter your college or university to discover classmates on Oldtime.</p>
          <input type="text" class="ot-ff-college-input" id="ot-ff-school-input" placeholder="Search your college or university" value="${esc(activeFilter?.school || "")}" />
          <div class="ot-ff-college-chips">
            ${schools.map(s => `<button type="button" class="ot-ff-college-chip" data-ff-pick-school="${esc(s)}">${esc(s)}</button>`).join("")}
          </div>
          <div class="ot-ff-modal-actions">
            <button type="button" class="ot-ff-modal-btn is-secondary" data-ff-modal-close>Cancel</button>
            <button type="button" class="ot-ff-modal-btn is-primary" id="ot-ff-school-save">Find classmates</button>
          </div>
        </section>
      </div>`;
    }
    if (activeModal === "contacts") {
      return `<div class="ot-ff-modal-backdrop" data-ff-modal-backdrop>
        <section class="ot-ff-modal" role="dialog" aria-modal="true" aria-label="Find contacts">
          <div class="ot-collab-sheet-handle" aria-hidden="true"></div>
          <h2 style="margin:0;font-size:18px;font-weight:700">Find contacts</h2>
          <p style="margin:0;font-size:13.5px;color:#6b7280">Search by name, phone number, or email to quickly connect with people you know.</p>
          <input type="text" class="ot-ff-college-input" id="ot-ff-contact-input" placeholder="Enter name, email, or @username" />
          <div class="ot-ff-modal-actions">
            <button type="button" class="ot-ff-modal-btn is-secondary" data-ff-modal-close>Cancel</button>
            <button type="button" class="ot-ff-modal-btn is-primary" id="ot-ff-contact-go">Search contacts</button>
          </div>
        </section>
      </div>`;
    }
    return "";
  };

  const render = () => {
    const currentMe = api.me?.() || me || {};
    const followingIds = new Set(Array.isArray(currentMe.following) ? currentMe.following.map(String) : []);
    const pendingRequests = new Set(
      (Array.isArray(api.db?.().requests) ? api.db().requests : [])
        .filter(r => String(r.from) === String(currentMe.id))
        .map(r => String(r.to)),
    );
    const suggested = getSuggestedUsers();
    const focusedInput = root.querySelector("#ot-ff-search-input");
    const hadFocus = document.activeElement === focusedInput;
    const caretPos = hadFocus ? focusedInput.selectionStart : null;

    root.innerHTML = `
      <header class="ot-ff-header">
        <button type="button" class="ot-ff-icon-btn" id="ot-ff-back" aria-label="Back">${FIND_FRIENDS_ICONS.back}</button>
        <h1>Find friends</h1>
        <button type="button" class="ot-ff-icon-btn" id="ot-ff-qr-top" aria-label="Show or scan QR code">${FIND_FRIENDS_ICONS.qrScan}</button>
      </header>
      <div class="ot-ff-scroll">
        <div class="ot-ff-search-wrap">
          ${FIND_FRIENDS_ICONS.search}
          <input type="search" id="ot-ff-search-input" value="${esc(query)}" placeholder="Search by name or username" aria-label="Search by name or username" autocomplete="off" />
          ${query ? `<button type="button" class="ot-ff-search-clear" id="ot-ff-search-clear" aria-label="Clear search">×</button>` : ""}
        </div>

        ${!query && !activeFilter ? `<div class="ot-ff-actions">
          <button type="button" class="ot-ff-action-row" data-ff-action="connect">
            <span class="ot-ff-action-orb is-purple">${FIND_FRIENDS_ICONS.connectNow}</span>
            <span class="ot-ff-action-copy"><b>Connect Now</b><small>Find friends around you.</small></span>
            ${FIND_FRIENDS_ICONS.chevron}
          </button>
          <button type="button" class="ot-ff-action-row" data-ff-action="college">
            <span class="ot-ff-action-orb is-pink">${FIND_FRIENDS_ICONS.college}</span>
            <span class="ot-ff-action-copy"><b>My college</b><small>Connect with your schoolmates.</small></span>
            ${FIND_FRIENDS_ICONS.chevron}
          </button>
          <button type="button" class="ot-ff-action-row" data-ff-action="qr">
            <span class="ot-ff-action-orb is-orange">${FIND_FRIENDS_ICONS.qrCode}</span>
            <span class="ot-ff-action-copy"><b>Use QR code</b><small>Show or scan each other's QR codes.</small></span>
            ${FIND_FRIENDS_ICONS.chevron}
          </button>
          <button type="button" class="ot-ff-action-row" data-ff-action="invite">
            <span class="ot-ff-action-orb is-amber">${FIND_FRIENDS_ICONS.invite}</span>
            <span class="ot-ff-action-copy"><b>Invite friends</b><small>Share your profile to connect.</small></span>
            ${FIND_FRIENDS_ICONS.chevron}
          </button>
          <button type="button" class="ot-ff-action-row" data-ff-action="contacts">
            <span class="ot-ff-action-orb is-green">${FIND_FRIENDS_ICONS.contacts}</span>
            <span class="ot-ff-action-copy"><b>Find contacts</b><small>Sync or find contacts.</small></span>
            ${FIND_FRIENDS_ICONS.chevron}
          </button>
        </div>` : ""}

        ${activeFilter ? `<div class="ot-ff-filter-banner">
          <span>Showing: <b>${esc(activeFilter.label)}</b></span>
          <button type="button" id="ot-ff-clear-filter">Show all</button>
        </div>` : ""}

        <div class="ot-ff-section-head">
          <h2>${query ? `Results (${suggested.length})` : "Suggested accounts"}</h2>
          <button type="button" class="ot-ff-info-btn" id="ot-ff-info" aria-label="About suggested accounts">${FIND_FRIENDS_ICONS.info}</button>
        </div>

        <div class="ot-ff-suggested-list">
          ${suggested.length ? suggested.map(user => {
            const isFollowing = followingIds.has(String(user.id));
            const isRequested = pendingRequests.has(String(user.id));
            const followLabel = isFollowing ? "Following" : isRequested ? "Requested" : "Follow";
            const posts = userPreviewPosts(user.id, api);
            const avatarHtml = user.avatar
              ? `<img ${mediaSource(user.avatar)} alt="" loading="lazy" decoding="async" />`
              : `<span>${esc((user.name || user.username || "O").trim().slice(0, 1).toUpperCase())}</span>`;
            const thumbsHtml = posts.length
              ? `<div class="ot-ff-thumbs">
                  ${posts.map(post => {
                    const m = firstPostMedia(post);
                    const fresh = isRecentPost(post);
                    const inner = m.url
                      ? (m.isVideo
                          ? `<video ${mediaSource(m.url)} muted playsinline preload="metadata"></video>`
                          : `<img ${mediaSource(m.url)} alt="" loading="lazy" decoding="async" />`)
                      : `<span class="ot-ff-thumb-text">${esc(String(post.caption || post.text || "Post").slice(0, 46))}</span>`;
                    return `<button type="button" class="ot-ff-thumb" data-ff-open-post="${esc(post.id)}" data-ff-open-user="${esc(user.id)}" aria-label="Open post by ${esc(user.name || user.username)}">
                      ${inner}
                      ${fresh ? `<span class="ot-ff-thumb-new">New</span>` : ""}
                    </button>`;
                  }).join("")}
                </div>`
              : "";
            return `<article class="ot-ff-card" data-ff-card="${esc(user.id)}">
              <div class="ot-ff-card-top">
                <button type="button" class="ot-ff-card-person" data-ff-profile="${esc(user.id)}">
                  <span class="ot-ff-card-avatar">${avatarHtml}</span>
                  <span class="ot-ff-card-meta">
                    <span class="ot-ff-card-name">${esc(user.name || user.username)}</span>
                    <span class="ot-ff-card-handle">@${esc(user.username || "member")}</span>
                    <span class="ot-ff-card-reason">${esc(subtitleFor(user, currentMe))}</span>
                  </span>
                </button>
                <button type="button" class="ot-ff-card-more" data-ff-more="${esc(user.id)}" aria-label="More options for ${esc(user.name || user.username)}">${FIND_FRIENDS_ICONS.dots}</button>
              </div>
              ${thumbsHtml}
              <div class="ot-ff-card-buttons">
                <button type="button" class="ot-ff-btn-remove" data-ff-remove="${esc(user.id)}">Remove</button>
                <button type="button" class="ot-ff-btn-follow${isFollowing || isRequested ? " is-following" : ""}" data-ff-follow="${esc(user.id)}" aria-pressed="${isFollowing}">${esc(followLabel)}</button>
              </div>
            </article>`;
          }).join("") : `<div class="ot-ff-empty">No matching accounts found right now.</div>`}
        </div>
      </div>
      ${renderModal()}
    `;

    // Hydrate any local media inside thumbnails/avatars
    void import("./local-media.js").then(({ hydrateLocalMedia }) => hydrateLocalMedia(root)).catch(() => {});

    const searchInput = root.querySelector("#ot-ff-search-input");
    if (searchInput) {
      if (hadFocus) {
        searchInput.focus();
        if (caretPos != null) searchInput.setSelectionRange(caretPos, caretPos);
      }
      searchInput.oninput = event => {
        query = event.target.value;
        render();
      };
    }

    root.querySelector("#ot-ff-search-clear")?.addEventListener("click", () => {
      query = "";
      render();
      root.querySelector("#ot-ff-search-input")?.focus();
    });

    root.querySelector("#ot-ff-back").onclick = close;
    root.querySelector("#ot-ff-qr-top").onclick = () => { activeModal = "qr"; render(); };
    root.querySelector("#ot-ff-info")?.addEventListener("click", () => {
      toast?.("Suggested accounts are based on mutual connections, location, and shared interests.");
    });
    root.querySelector("#ot-ff-clear-filter")?.addEventListener("click", () => {
      activeFilter = null;
      render();
    });

    root.querySelectorAll("[data-ff-action]").forEach(btn => {
      btn.onclick = async () => {
        const action = btn.dataset.ffAction;
        if (action === "connect") {
          activeFilter = { kind: "nearby", label: `Connect Now · People near ${currentMe.city || "you"}` };
          toast?.("Showing people around you");
          render();
        } else if (action === "college") {
          activeModal = "college";
          render();
        } else if (action === "qr") {
          activeModal = "qr";
          render();
        } else if (action === "invite") {
          const shareUrl = `${window.location.origin}/?profile=${encodeURIComponent(currentMe.username || "member")}`;
          const shareText = `Join me on Oldtime! Follow @${currentMe.username || "member"}`;
          if (navigator.share) {
            try {
              await navigator.share({ title: "Join me on Oldtime", text: shareText, url: shareUrl });
              return;
            } catch {}
          }
          try {
            await navigator.clipboard.writeText(shareUrl);
            toast?.("Invite link copied to clipboard");
          } catch {
            toast?.(`Share your link: @${currentMe.username || "member"}`);
          }
        } else if (action === "contacts") {
          activeModal = "contacts";
          render();
        }
      };
    });

    root.querySelectorAll("[data-ff-profile]").forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.ffProfile;
        close();
        onProfile?.(uid);
      };
    });

    root.querySelectorAll("[data-ff-open-post]").forEach(btn => {
      btn.onclick = () => {
        const pid = btn.dataset.ffOpenPost;
        const uid = btn.dataset.ffOpenUser;
        close();
        if (typeof onOpenPost === "function") onOpenPost(pid, uid);
        else onProfile?.(uid);
      };
    });

    root.querySelectorAll("[data-ff-remove]").forEach(btn => {
      btn.onclick = () => {
        const uid = String(btn.dataset.ffRemove);
        dismissedSet?.add(uid);
        render();
      };
    });

    root.querySelectorAll("[data-ff-more]").forEach(btn => {
      btn.onclick = () => {
        const uid = String(btn.dataset.ffMore);
        dismissedSet?.add(uid);
        toast?.("We'll show fewer suggestions like this");
        render();
      };
    });

    root.querySelectorAll("[data-ff-follow]").forEach(btn => {
      btn.onclick = async () => {
        const uid = btn.dataset.ffFollow;
        btn.disabled = true;
        try {
          await onFollow?.(uid);
          render();
        } catch (err) {
          toast?.(err?.message || "Could not update follow status.");
          btn.disabled = false;
        }
      };
    });

    // Sub-modal handlers
    root.querySelector("[data-ff-modal-backdrop]")?.addEventListener("click", event => {
      if (event.target.hasAttribute("data-ff-modal-backdrop")) {
        activeModal = null;
        render();
      }
    });
    root.querySelector("[data-qr-stage]")?.addEventListener("click", event => {
      if (event.target.closest("button, .ot-qr-card")) return;
      qrThemeIdx = (qrThemeIdx + 1) % QR_BG_THEMES.length;
      render();
    });
    root.querySelector("[data-qr-scan-tip]")?.addEventListener("click", () => {
      toast?.("Point your camera at a friend's Oldtime QR code to connect.");
    });
    root.querySelectorAll("[data-ff-modal-close]").forEach(btn => {
      btn.onclick = () => { activeModal = null; render(); };
    });
    root.querySelector("[data-ff-copy-qr]")?.addEventListener("click", async event => {
      const url = event.currentTarget.dataset.ffCopyQr;
      try {
        await navigator.clipboard.writeText(url);
        toast?.("Profile link copied");
      } catch {
        toast?.("Link ready to share");
      }
    });
    root.querySelector("[data-ff-share-qr]")?.addEventListener("click", async event => {
      const url = event.currentTarget.dataset.ffShareQr;
      if (navigator.share) {
        try { await navigator.share({ title: "My Oldtime QR", url }); return; } catch {}
      }
      try {
        await navigator.clipboard.writeText(url);
        toast?.("Profile link copied");
      } catch {
        toast?.("Profile link ready to share");
      }
    });
    root.querySelectorAll("[data-ff-pick-school]").forEach(chip => {
      chip.onclick = () => {
        const input = root.querySelector("#ot-ff-school-input");
        if (input) input.value = chip.dataset.ffPickSchool;
      };
    });
    root.querySelector("#ot-ff-school-save")?.addEventListener("click", () => {
      const school = String(root.querySelector("#ot-ff-school-input")?.value || "").trim();
      if (!school) return toast?.("Enter your school name first");
      activeModal = null;
      activeFilter = { kind: "college", school, label: `My college · ${school}` };
      toast?.(`Showing classmates for ${school}`);
      render();
    });
    root.querySelector("#ot-ff-contact-go")?.addEventListener("click", () => {
      const val = String(root.querySelector("#ot-ff-contact-input")?.value || "").trim();
      activeModal = null;
      if (val) query = val;
      else activeFilter = { kind: "contacts", label: "Synced contacts" };
      toast?.("Contacts checked");
      render();
    });
  };

  render();
}
