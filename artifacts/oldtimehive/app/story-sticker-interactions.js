import { api, requestCloudApi } from "./store.js";
import "./story-sticker-interactions.css";
import { ART_HOLES } from "./status-sticker-art.js";
import { ART_SIZE, questionAnswerSeed, displayStickerLabel, displayStickerPrompt } from "./status-sticker-editor.js";
import { icons as lucideIcons } from "./icons.js";

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const label = s => displayStickerLabel(s.kind, s.title);
const safePosition = (n, fallback, min = 0, max = 1) => Math.max(min, Math.min(max, Number.isFinite(Number(n)) ? Number(n) : fallback));

function timeAgo(value) {
  const ts = typeof value === "number" ? value : Date.parse(String(value || ""));
  if (!Number.isFinite(ts) || ts <= 0) return "";
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  return `${Math.floor(hr / 24)}d`;
}

export function mountStoryStickerInteractions(view, story, { onCreate, onOpenStory, toast = () => {} } = {}) {
  const stage = view.querySelector(".story-stage");
  if (!stage || !Array.isArray(story.stickers) || !story.stickers.length) return () => {};
  let disposed = false, dialog = null, pausedMedia = null;
  const authorId = String(story.author?.id || story.author || "");
  const cloudId = String(api.cloudAccountId?.() || "");
  const meId = String(api.me?.()?.id || "");
  const owned = Boolean(authorId && (authorId === cloudId || authorId === meId));
  const authorProfile = (typeof story.author === "object" && story.author) ? story.author : (api.user?.(authorId) || null);
  const authorName = authorProfile?.displayName || authorProfile?.name || authorProfile?.username || "Creator";
  const authorHandle = authorProfile?.username ? `@${authorProfile.username}` : "";

  const layer = document.createElement("div");
  layer.className = "ss-hitboxes";
  stage.append(layer);

  const closeDialog = () => {
    dialog?.remove(); dialog = null; delete view.dataset.stickerOpen;
    document.removeEventListener("keydown", onKey, true);
    if (pausedMedia) {
      const { element, resume, hold } = pausedMedia;
      element.removeEventListener("play", hold);
      pausedMedia = null;
      if (resume && !disposed && view.isConnected) element.play().catch(() => {});
    }
  };
  const onKey = e => { if (e.key === "Escape" && dialog) { e.preventDefault(); e.stopImmediatePropagation(); closeDialog(); } };

  function openDialog({ title, kicker = "", headerAction = "" }) {
    closeDialog();
    const host = dialog = document.createElement("div");
    host.className = "ss-dialog";
    host.innerHTML = `<section class="ss-panel" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="ss-handle" aria-hidden="true"></div>
      <header class="ss-head">
        <div class="ss-head-copy">
          ${kicker ? `<span class="ss-kicker">${esc(kicker)}</span>` : ""}
          <h2>${esc(title)}</h2>
        </div>
        <div class="ss-head-actions">
          ${headerAction}
          <button type="button" class="ss-icon-btn" data-ss-close aria-label="Close">${lucideIcons.close}</button>
        </div>
      </header>
      <div class="ss-content"></div>
    </section>`;
    host.onclick = e => { if (e.target === host || e.target.closest("[data-ss-close]")) closeDialog(); };
    document.body.append(host); view.dataset.stickerOpen = "true";
    const video = stage.querySelector("video");
    if (video) {
      const hold = () => video.pause();
      pausedMedia = { element: video, resume: !video.paused, hold };
      video.addEventListener("play", hold);
      video.pause();
    }
    document.addEventListener("keydown", onKey, true);
    host.querySelector("[data-ss-close]").focus();
    return { host, content: host.querySelector(".ss-content") };
  }

  // ---------------- Viewer: Ask me anything ----------------
  async function ask(sticker) {
    const promptText = displayStickerPrompt(sticker.prompt, "questions");
    const { content } = openDialog({ title: label(sticker), kicker: "PRIVATE Q&A" });
    const renderComposer = () => {
      content.innerHTML = `
        <div class="ss-prompt-card ss-prompt-card-qa">
          <div class="ss-creator-row">
            <span class="ss-creator-avatar">${authorProfile?.avatar ? `<img src="${esc(authorProfile.avatar)}" alt="">` : `<span>${esc(authorName.slice(0, 1).toUpperCase())}</span>`}</span>
            <div class="ss-creator-meta"><b>${esc(authorName)}</b>${authorHandle ? `<small>${esc(authorHandle)}</small>` : ""}</div>
          </div>
          <p class="ss-prompt">${esc(promptText)}</p>
        </div>
        <form class="ss-form">
          <div class="ss-field-head">
            <label for="ss-q-input">Your question</label>
            <span class="ss-char-count" data-ss-count>0 / 300</span>
          </div>
          <textarea id="ss-q-input" maxlength="300" required rows="3" placeholder="Ask something fun, curious, or real…" aria-label="Your question"></textarea>
          <p class="ss-note">Sent privately to ${esc(authorName)}. If they answer on their Story, your name stays hidden.</p>
          <p class="ss-message" role="status"></p>
          <button class="ss-primary ss-primary-qa" type="submit">Send question</button>
        </form>`;
      const form = content.querySelector("form"), text = content.querySelector("textarea"), message = content.querySelector("[role=status]"), count = content.querySelector("[data-ss-count]");
      let requestId = "", lastBody = "";
      text.addEventListener("input", () => { count.textContent = `${text.value.length} / 300`; });
      requestAnimationFrame(() => text.focus());
      form.onsubmit = async e => {
        e.preventDefault();
        const body = text.value.trim();
        if (!body) return text.focus();
        const send = form.querySelector("button");
        if (send.disabled) return;
        if (lastBody !== body) { requestId = crypto.randomUUID(); lastBody = body; }
        send.disabled = true; send.textContent = "Sending…"; message.textContent = "";
        try {
          await requestCloudApi(`/api/stories/${story.id}/stickers/${sticker.id}/questions`, { method: "POST", body: { clientId: requestId, body } });
          if (disposed || !content.isConnected) return;
          content.innerHTML = `
            <div class="ss-sent-state">
              <div class="ss-sent-check" aria-hidden="true">✓</div>
              <h3>Question sent</h3>
              <p>Only ${esc(authorName)} can see it in their private inbox.</p>
              <div class="ss-sent-actions">
                <button type="button" class="ss-secondary" data-ss-again>Ask another</button>
                <button type="button" class="ss-primary" data-ss-done>Done</button>
              </div>
            </div>`;
          content.querySelector("[data-ss-again]").onclick = () => renderComposer();
          content.querySelector("[data-ss-done]").onclick = () => closeDialog();
        } catch (error) {
          if (!content.isConnected) return;
          message.textContent = error.message || "Couldn't send. Your question is still here.";
          send.disabled = false; send.textContent = "Send question";
        }
      };
    };
    renderComposer();
  }

  // ---------------- Owner: Private Q&A Inbox ----------------
  async function inbox(sticker) {
    const promptText = displayStickerPrompt(sticker.prompt, "questions");
    const { host, content } = openDialog({
      title: "Private Q&A Inbox",
      kicker: "ONLY VISIBLE TO YOU",
      headerAction: `<button type="button" class="ss-text-btn" data-ss-refresh aria-label="Refresh questions">Refresh</button>`,
    });
    content.innerHTML = `
      <div class="ss-prompt-card ss-prompt-card-owner">
        <span class="ss-prompt-meta">YOUR PROMPT</span>
        <p class="ss-prompt">${esc(promptText)}</p>
        <p class="ss-note">Answering shares the question anonymously on a new Story — the sender's name is never shown.</p>
      </div>
      <div class="ss-inbox-meta"><span data-ss-total>Loading…</span></div>
      <div class="ss-inbox"></div>
      <button type="button" class="ss-more" hidden>Load more</button>
      <p class="ss-message" role="status"></p>`;
    const list = content.querySelector(".ss-inbox"), more = content.querySelector(".ss-more"), message = content.querySelector("[role=status]"), totalEl = content.querySelector("[data-ss-total]");
    let offset = 0, loading = false;
    const seen = new Set();

    const load = async ({ reset = false } = {}) => {
      if (loading) return;
      loading = true; more.disabled = true;
      if (reset) { offset = 0; seen.clear(); list.replaceChildren(); }
      message.textContent = list.children.length ? "Loading more…" : "";
      if (!list.children.length) totalEl.textContent = "Loading…";
      try {
        const response = await requestCloudApi(`/api/stories/${story.id}/questions?offset=${offset}`);
        if (disposed || !content.isConnected) return;
        for (const q of response.questions || []) {
          if (seen.has(q.id)) continue;
          seen.add(q.id);
          const askerName = q.asker?.displayName || q.asker?.username || "Member";
          const when = timeAgo(q.createdAt);
          const row = document.createElement("article");
          row.className = "ss-q-card";
          row.innerHTML = `
            <div class="ss-q-top">
              <span class="ss-q-avatar">${q.asker?.avatar ? `<img src="${esc(q.asker.avatar)}" alt="" loading="lazy">` : `<span>${esc(askerName.slice(0, 1).toUpperCase())}</span>`}</span>
              <div class="ss-q-who"><b>${esc(askerName)}</b>${when ? `<small>${esc(when)}</small>` : ""}</div>
            </div>
            <p class="ss-q-body">${esc(q.body)}</p>
            <button type="button" class="ss-q-reply">${q.answerStoryId ? "Answer again on Story" : "Answer on Story"}</button>`;
          row.querySelector(".ss-q-reply").onclick = () => {
            closeDialog();
            onCreate?.(questionAnswerSeed(q, displayStickerLabel(sticker.kind, sticker.title)));
          };
          list.append(row);
        }
        offset = response.nextOffset;
        more.hidden = !response.hasMore;
        const count = list.children.length;
        totalEl.textContent = count === 0 ? "No questions yet" : `${count} question${count === 1 ? "" : "s"}`;
        if (!count) {
          message.innerHTML = `<span class="ss-empty-copy">Questions from viewers will show up here as soon as they reply.</span>`;
        } else {
          message.textContent = "";
        }
      } catch (error) {
        if (content.isConnected) {
          message.textContent = error.message || "Couldn't load questions.";
          more.hidden = false; more.textContent = "Retry";
        }
      } finally {
        loading = false; more.disabled = false;
      }
    };
    host.querySelector("[data-ss-refresh]").onclick = () => void load({ reset: true });
    more.onclick = () => void load();
    await load();
  }

  // ---------------- Join "Add your own" chain ----------------
  function startJoin(sticker) {
    closeDialog();
    onCreate?.({
      source: "landing",
      initialStickers: [{
        id: crypto.randomUUID(),
        kind: sticker.kind,
        title: displayStickerLabel(sticker.kind, sticker.title),
        prompt: displayStickerPrompt(sticker.prompt, sticker.kind),
        sourceStickerId: sticker.id,
        x: .5, y: .58, width: sticker.width || .76, height: sticker.height || .28, rotation: 0,
      }],
    });
  }

  function addResponseTarget(sticker) {
    const region = ART_HOLES[sticker.kind]?.join, size = ART_SIZE[sticker.kind];
    if (!region || !size) return;
    const boxAspect = (sticker.width || .76) * (9 / 16) / (sticker.height || .28);
    const artAspect = size[0] / size[1];
    const fitWidth = Math.min(1, artAspect / boxAspect);
    const fitHeight = Math.min(1, boxAspect / artAspect);
    const [left, top, right, bottom] = region;
    const frameLeft = (1 - fitWidth) / 2 + left * fitWidth;
    const frameTop = (1 - fitHeight) / 2 + top * fitHeight;
    const frameWidth = (right - left) * fitWidth;
    const frameHeight = (bottom - top) * fitHeight;
    const target = document.createElement("button");
    target.type = "button";
    target.className = "ss-hit ss-respond-hit";
    target.setAttribute("aria-label", `Add your own Story to ${displayStickerPrompt(sticker.prompt, sticker.kind)}`);
    target.style.cssText = `left:${(sticker.x + (frameLeft + frameWidth / 2 - .5) * sticker.width) * 100}%;top:${(sticker.y + (frameTop + frameHeight / 2 - .5) * sticker.height) * 100}%;width:${frameWidth * sticker.width * 100}%;height:${frameHeight * sticker.height * 100}%;transform:translate(-50%,-50%) rotate(${Number(sticker.rotation) || 0}deg)`;
    target.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      startJoin(sticker);
    };
    layer.append(target);
  }

  // ---------------- Owner & Viewer: "Add your own" Chain Responses ----------------
  async function trend(sticker) {
    const promptText = displayStickerPrompt(sticker.prompt, sticker.kind);
    const { content } = openDialog({
      title: label(sticker),
      kicker: owned ? "YOUR STORY CHAIN" : "STORY CHAIN",
    });
    content.innerHTML = `
      <div class="ss-prompt-card ss-prompt-card-chain">
        <p class="ss-prompt">${esc(promptText)}</p>
        <div class="ss-chain-meta">
          <span>Started by ${esc(owned ? "you" : authorName)}</span>
          <span data-ss-chain-count>Loading…</span>
        </div>
      </div>
      <div class="ss-participants" aria-label="Chain responses"></div>
      <button type="button" class="ss-more" hidden>Load more</button>
      <p class="ss-message" role="status"></p>
      <div class="ss-sticky-cta">
        <button type="button" class="ss-primary ss-primary-chain" data-ss-join>
          <span class="ss-btn-ico" aria-hidden="true">${lucideIcons.camera}</span>
          <span>${owned ? "Add another to chain" : "Add your own"}</span>
        </button>
      </div>`;
    content.querySelector("[data-ss-join]").onclick = () => startJoin(sticker);
    const list = content.querySelector(".ss-participants"), more = content.querySelector(".ss-more"), message = content.querySelector("[role=status]"), countEl = content.querySelector("[data-ss-chain-count]");
    let offset = 0, loading = false; const seen = new Set();

    const load = async () => {
      if (loading) return;
      loading = true; more.disabled = true;
      if (list.children.length) message.textContent = "Loading more…";
      try {
        const response = await requestCloudApi(`/api/stories/${story.id}/stickers/${sticker.id}/participants?offset=${offset}`);
        if (disposed || !content.isConnected) return;
        for (const p of response.participants || []) {
          if (seen.has(p.storyId)) continue; seen.add(p.storyId);
          const name = p.author?.displayName || p.author?.username || "Member";
          const handle = p.author?.username ? `@${p.author.username}` : "";
          const when = timeAgo(p.createdAt);
          const card = document.createElement("button");
          card.type = "button";
          card.className = "ss-person";
          card.innerHTML = `
            <span class="ss-person-ring">
              <span class="ss-person-photo">${p.author?.avatar ? `<img src="${esc(p.author.avatar)}" alt="" loading="lazy">` : `<span aria-hidden="true">${esc(name.slice(0, 1).toUpperCase())}</span>`}</span>
            </span>
            <b>${esc(name)}</b>
            <small>${esc(when || handle || "Watch Story")}</small>`;
          card.onclick = async () => {
            card.disabled = true;
            try { await api.fetchCloudStoryById(p.storyId); closeDialog(); onOpenStory?.(p.author.id, p.storyId); }
            catch (e) { toast(e.message || "Status is no longer available."); card.disabled = false; }
          };
          list.append(card);
        }
        offset = response.nextOffset;
        more.hidden = !response.hasMore;
        const count = list.children.length;
        countEl.textContent = count === 0 ? "Be the first" : `${count} ${count === 1 ? "person" : "people"} joined`;
        message.textContent = count ? "" : (owned ? "No one has joined your chain yet — share your Story to kick it off." : "No responses yet. Tap Add your own to be first!");
      } catch (error) {
        if (content.isConnected) {
          message.textContent = error.message || "Couldn't load responses.";
          more.hidden = false; more.textContent = "Retry";
        }
      } finally {
        loading = false; more.disabled = false;
      }
    };
    more.onclick = () => void load();
    await load();
  }

  for (const sticker of story.stickers) {
    if (!["questions", "trendsetters", "hey-world"].includes(sticker.kind)) continue;
    const button = document.createElement("button");
    button.type = "button"; button.className = "ss-hit";
    button.setAttribute(
      "aria-label",
      sticker.kind === "questions"
        ? (owned ? "Open your private Q&A inbox" : `${label(sticker)} — tap to ask`)
        : (owned ? `${label(sticker)} — see who joined` : `${label(sticker)} — view chain responses`)
    );
    button.style.cssText = `left:${safePosition(sticker.x, .5) * 100}%;top:${safePosition(sticker.y, .55) * 100}%;width:${safePosition(sticker.width, .74, .15) * 100}%;height:${safePosition(sticker.height, .26, .08, .8) * 100}%;transform:translate(-50%,-50%) rotate(${safePosition(sticker.rotation, 0, -180, 180)}deg)`;
    if (!story.hasMedia) { button.classList.add("ss-hit-visible"); button.textContent = `${label(sticker)} · ${displayStickerPrompt(sticker.prompt, sticker.kind)}`; }
    button.onclick = e => {
      e.preventDefault(); e.stopPropagation();
      if (sticker.kind === "questions") void (owned ? inbox(sticker) : ask(sticker));
      else void trend(sticker);
    };
    layer.append(button);
    // Direct 1-tap "Add your own" CTA target is for viewers; owner tapping their own sticker inspects who joined first.
    if (sticker.kind !== "questions" && !owned) addResponseTarget(sticker);
  }

  const media = stage.querySelector("img.story-stage-media,video.story-stage-media");
  const resize = () => {
    const width = stage.clientWidth, height = stage.clientHeight;
    const nativeW = media?.naturalWidth || media?.videoWidth || 1080, nativeH = media?.naturalHeight || media?.videoHeight || 1920;
    const fit = media ? getComputedStyle(media).objectFit : "contain";
    const scale = fit === "cover" ? Math.max(width / nativeW, height / nativeH) : Math.min(width / nativeW, height / nativeH);
    const w = nativeW * scale, h = nativeH * scale;
    layer.style.cssText = `width:${w}px;height:${h}px;left:${(width - w) / 2}px;top:${(height - h) / 2}px`;
  };
  const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
  observer?.observe(stage); media?.addEventListener("load", resize); media?.addEventListener("loadedmetadata", resize); resize();
  return () => { disposed = true; closeDialog(); observer?.disconnect(); media?.removeEventListener("load", resize); media?.removeEventListener("loadedmetadata", resize); layer.remove(); };
}
