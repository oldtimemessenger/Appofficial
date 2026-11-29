// Collaborators overlapping avatar byline & crisp white bottom sheet (IMG_6585, IMG_6584)

export function acceptedPostCollaborators(post) {
  return (Array.isArray(post?.collaborators) ? post.collaborators : []).filter(
    item => item && item.status === "accepted" && (item.user?.username || item.user?.name || item.userId),
  );
}

export function renderCollaboratorsByline({ post, author, api, esc, mediaSource }) {
  const accepted = acceptedPostCollaborators(post);
  if (!accepted.length) return "";
  const firstItem = accepted[0];
  const firstUser = (firstItem.user?.id && api?.user?.(firstItem.user.id)) || firstItem.user || {};
  const backAvatar = firstUser.avatar || firstUser.avatarReference || "";
  const frontAvatar = author?.avatar || author?.avatarReference || "";
  const primaryHandle = author?.username || author?.name || "member";
  const countLabel = `${accepted.length} ${accepted.length === 1 ? "other" : "others"}`;
  const frontMarkup = frontAvatar
    ? `<img ${mediaSource(frontAvatar)} alt="" loading="lazy" decoding="async" />`
    : `<span aria-hidden="true">${esc(String(primaryHandle).slice(0, 1).toUpperCase())}</span>`;
  const backMarkup = backAvatar
    ? `<img class="ot-collab-av-back" ${mediaSource(backAvatar)} alt="" loading="lazy" decoding="async" />`
    : "";
  return `<button type="button" class="ot-collab-byline" data-open-collaborators="${esc(post.id)}" aria-label="${esc(primaryHandle)} and ${esc(countLabel)}. View collaborators">
    <span class="ot-collab-avatars" aria-hidden="true">
      ${backMarkup}
      <span class="ot-collab-av-front">${frontMarkup}</span>
    </span>
    <span class="ot-collab-copy">
      <strong>${esc(primaryHandle)}</strong>
      <span class="ot-collab-and">and</span>
      <strong>${esc(countLabel)}</strong>
    </span>
  </button>`;
}

export function openCollaboratorsSheet({
  post,
  author,
  sheet,
  api,
  esc,
  mediaSource,
  blueBadgeMarkup,
  onFollow,
  onProfile,
  toast,
}) {
  if (!sheet || !post) return;
  const me = api.me?.() || {};
  const accepted = acceptedPostCollaborators(post);

  const buildPeople = () => {
    const seen = new Set();
    const list = [];
    const addPerson = raw => {
      if (!raw) return;
      const resolved = (raw.id && api.user?.(raw.id)) || raw;
      const id = String(resolved.id || resolved.userId || resolved.username || "");
      if (!id || seen.has(id)) return;
      seen.add(id);
      list.push({
        id,
        cloudAccountId: resolved.cloudAccountId || "",
        username: resolved.username || resolved.name || "member",
        name: resolved.name || resolved.displayName || resolved.username || "Member",
        avatar: resolved.avatar || resolved.avatarReference || "",
      });
    };
    addPerson(author);
    for (const item of accepted) {
      addPerson(item.user || { id: item.userId });
    }
    return list;
  };

  const close = () => {
    sheet.classList.remove("on");
    sheet.innerHTML = "";
  };

  const render = () => {
    const currentMe = api.me?.() || me;
    const followingIds = new Set(Array.isArray(currentMe.following) ? currentMe.following.map(String) : []);
    const pendingRequests = new Set(
      (Array.isArray(api.db?.().requests) ? api.db().requests : [])
        .filter(r => String(r.from) === String(currentMe.id))
        .map(r => String(r.to)),
    );
    const people = buildPeople();

    sheet.classList.add("on");
    sheet.innerHTML = `<section class="panel ot-collab-sheet" role="dialog" aria-modal="true" aria-labelledby="ot-collab-title">
      <div class="ot-collab-sheet-handle grab" data-sheet-handle aria-hidden="true"></div>
      <header class="ot-collab-sheet-head">
        <h2 id="ot-collab-title">Collaborators</h2>
      </header>
      <div class="ot-collab-sheet-list">
        ${people.map(person => {
          const isMe = String(person.id) === String(currentMe.id);
          const isFollowing = followingIds.has(String(person.id));
          const isRequested = pendingRequests.has(String(person.id));
          const btnLabel = isFollowing ? "Following" : isRequested ? "Requested" : "Follow";
          const avatarHtml = person.avatar
            ? `<img ${mediaSource(person.avatar)} alt="" />`
            : `<span>${esc(person.name.trim().slice(0, 1).toUpperCase() || "O")}</span>`;
          const badge = typeof blueBadgeMarkup === "function"
            ? blueBadgeMarkup(person.cloudAccountId || person.id, esc)
            : "";
          return `<div class="ot-collab-row">
            <button type="button" class="ot-collab-person" data-collab-profile="${esc(person.id)}">
              <span class="ot-collab-person-avatar">${avatarHtml}</span>
              <span class="ot-collab-person-copy">
                <span class="ot-collab-person-handle">${esc(person.username)}${badge}</span>
                <span class="ot-collab-person-name">${esc(person.name)}</span>
              </span>
            </button>
            ${isMe ? "" : `<button type="button" class="ot-collab-follow-btn${isFollowing || isRequested ? " is-following" : ""}" data-collab-follow="${esc(person.id)}" aria-pressed="${isFollowing}">${esc(btnLabel)}</button>`}
          </div>`;
        }).join("")}
      </div>
    </section>`;

    sheet.onclick = event => {
      if (event.target === sheet) close();
    };

    sheet.querySelectorAll("[data-collab-profile]").forEach(btn => {
      btn.onclick = () => {
        const targetId = btn.dataset.collabProfile;
        close();
        onProfile?.(targetId);
      };
    });

    sheet.querySelectorAll("[data-collab-follow]").forEach(btn => {
      btn.onclick = async () => {
        const targetId = btn.dataset.collabFollow;
        btn.disabled = true;
        try {
          await onFollow?.(targetId);
          render();
        } catch (err) {
          toast?.(err?.message || "Could not update follow status.");
          btn.disabled = false;
        }
      };
    });
  };

  render();
}
