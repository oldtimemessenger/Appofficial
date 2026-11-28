const fallbackEsc = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}[character]));

export function renderPostActionsMenu({
  postId,
  archived = false,
  className = "",
  allowDelete = true,
  owner = true,
  includeReport = false,
  includeNotInterested = false,
  includeDownloadVideo = false,
  includeWhy = false,
  includeInsights = false,
  includeProfileCover = false,
  insightsLabel = "Likes, views and reposts",
  previewMarkup = "",
  subtitle = "",
  summaryAttrs = "",
  esc = fallbackEsc,
  icons = {},
} = {}) {
  const e = esc || fallbackEsc;
  const id = e(String(postId ?? ""));
  const rows = [];

  const pushRow = ({ attrs, iconHtml, label, destructive = false, extraClass = "" }) => {
    const cls = ["co-sheet-row", destructive ? "is-destructive" : "", extraClass].filter(Boolean).join(" ");
    rows.push(
      `<button type="button" role="menuitem" class="${cls}" ${attrs}>
        <span class="co-row-icon" aria-hidden="true">${iconHtml || ""}</span>
        <span class="co-row-label">${label}</span>
      </button>`,
    );
  };

  if (includeDownloadVideo) {
    pushRow({
      attrs: `data-post-viewer-download="${id}" aria-label="Download video with Oldtime watermark"`,
      iconHtml: icons.download || "",
      label: "Download video",
      extraClass: "post-viewer-download-item",
    });
  }

  if (owner) {
    pushRow({
      attrs: `data-post-engagement-open="${id}"`,
      iconHtml: icons.engagementChart || icons.activity || "",
      label: e(insightsLabel),
    });
    pushRow({
      attrs: `data-post-edit="${id}" data-testid="button-edit-post-${id}"`,
      iconHtml: icons.edit || "",
      label: "Edit post",
    });
    pushRow({
      attrs: `data-post-archive="${id}"`,
      iconHtml: icons.archive || "",
      label: archived ? "Restore from archive" : "Archive post",
    });
    if (includeProfileCover) {
      pushRow({
        attrs: `data-post-cover-edit="${id}" data-testid="button-set-profile-cover-${id}"`,
        iconHtml: icons.coverPhoto || icons.image || "",
        label: "Profile cover",
      });
    }
    if (allowDelete) {
      pushRow({
        attrs: `data-delete-post="${id}"`,
        iconHtml: icons.trash || "",
        label: "Delete post",
        destructive: true,
      });
    }
  } else {
    if (includeWhy) {
      pushRow({
        attrs: `data-post-viewer-why="${id}"`,
        iconHtml: icons.info || "",
        label: "Why this post",
      });
    }
    if (includeInsights) {
      pushRow({
        attrs: `data-post-engagement-open="${id}"`,
        iconHtml: icons.engagementChart || icons.activity || "",
        label: e(insightsLabel),
      });
    }
    if (includeNotInterested) {
      pushRow({
        attrs: `data-post-not-interested="${id}"`,
        iconHtml: icons.notInterested || icons.close || "",
        label: "Not interested",
      });
    }
    if (includeReport) {
      pushRow({
        attrs: `data-post-report="${id}"`,
        iconHtml: icons.reportAlert || icons.flag || "",
        label: "Report",
        destructive: true,
      });
    }
  }

  const hasPreview = Boolean(previewMarkup);
  const summaryAttrText = summaryAttrs ? ` ${summaryAttrs.trim()}` : "";

  return `<details class="post-actions-menu${className ? ` ${e(className)}` : ""}" data-post-actions-menu>
    <summary aria-label="Post actions" title="Post actions"${summaryAttrText}>${icons.more || icons.menu || icons.tune || ""}</summary>
    <div class="post-actions-menu-items content-options-sheet${hasPreview ? " has-preview" : ""}" role="menu" aria-label="Post actions">
      <button type="button" class="co-sheet-close" data-post-menu-close aria-label="Close menu">${icons.close || ""}</button>
      ${hasPreview ? `<div class="co-sheet-thumb" aria-hidden="true">${previewMarkup}</div>` : ""}
      ${subtitle ? `<p class="co-sheet-subtitle">${e(subtitle)}</p>` : ""}
      <div class="co-sheet-body">
        <div class="co-sheet-card" role="group" aria-label="Post options">
          ${rows.join("")}
        </div>
      </div>
    </div>
  </details>`;
}
