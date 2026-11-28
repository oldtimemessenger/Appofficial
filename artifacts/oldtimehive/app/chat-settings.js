import { api } from "./store.js";
import { icons } from "./icons.js";
import "./chat-settings.css";

const audiences = [["everyone", "Everyone"], ["following", "People I follow"], ["none", "No one"]];

export function openChatSettings(ctx, { onBack, onSaved, onNewMessage, onNewGroup }) {
  const scrollTop = ctx.$(".chat-settings-content")?.scrollTop || 0;
  ctx.shell(`<section class="screen on light chat-settings-screen" data-chat-view="settings">
    <header class="chat-settings-titlebar"><button type="button" class="chat-settings-back" id="chat-settings-back" aria-label="Back to messages">${icons.back}</button><h1 class="chat-settings-title">Chat Settings</h1><span></span></header>
    <div class="chat-settings-content"><p class="chat-settings-status" role="status">Loading chat settings…</p></div>
  </section>`, "light");
  const root = ctx.$(".chat-settings-screen"), content = root.querySelector(".chat-settings-content");
  root.querySelector("#chat-settings-back").onclick = onBack;
  let preferences = null, saving = false;
  const choices = (name, options, value) => `<div class="chat-settings-options" role="radiogroup" aria-label="${name === "directMessages" ? "Allow direct messages from" : "Allow group chat invites from"}">${options.map(([id, label]) =>
    `<button type="button" class="chat-settings-choice" role="radio" aria-checked="${id === value}" data-chat-choice="${name}" data-value="${id}" ${saving ? "disabled" : ""}><span class="chat-settings-radio" aria-hidden="true"></span><span>${label}</span></button>`).join("")}</div>`;
  const description = `<p class="chat-settings-description">You can continue ongoing conversations regardless of which setting you choose.</p>`;
  function paint(message = "") {
    if (!root.isConnected) return;
    const position = content.scrollTop || scrollTop;
    content.innerHTML = `
      <section class="chat-settings-section"><h2>Allow direct messages from</h2>${description}${choices("directMessages", audiences, preferences.directMessages)}</section>
      <section class="chat-settings-section"><h2>Allow group chat invites from</h2>${description}${choices("groupInvites", audiences, preferences.groupInvites)}</section>
      <section class="chat-settings-section"><h2>Messages &amp; privacy</h2>
        <button type="button" class="chat-settings-row" data-chat-saved><span class="chat-settings-row-lead"><span class="chat-settings-icon">${icons.bookmark}</span><span>Saved messages</span></span><span class="chat-settings-chevron" aria-hidden="true">${icons.chevronRight}</span></button>
        <div class="chat-settings-divider" aria-hidden="true"></div>
        <div class="chat-settings-row chat-settings-row-switch"><span class="chat-settings-row-lead"><span class="chat-settings-icon">${icons.chatPrivacy}</span><span class="chat-settings-row-copy"><b>Read receipts</b><small>Show when you have read messages</small></span></span>
        <button type="button" class="chat-settings-toggle" role="switch" aria-label="Read receipts" aria-checked="${preferences.readReceipts}" ${saving ? "disabled" : ""}><i></i></button></div>
      </section>
      <p class="chat-settings-status" role="status">${message}</p>`;
    content.scrollTop = position;
    content.querySelectorAll("[data-chat-choice]").forEach(button => button.onclick = () => {
      const key = button.dataset.chatChoice, value = button.dataset.value;
      void save({ ...preferences, [key]: value });
    });
    content.querySelector(".chat-settings-toggle").onclick = () => void save({ ...preferences, readReceipts: !preferences.readReceipts });
    content.querySelector("[data-chat-saved]").onclick = onSaved;
  }
  async function save(next) {
    if (saving) return;
    saving = true; paint("Saving…");
    try {
      preferences = await api.saveCloudChatPreferences(next);
      saving = false; paint("Saved");
    } catch (error) {
      saving = false; paint("Your previous settings are unchanged.");
      if (root.isConnected) content.querySelector('[role="status"]').textContent = error.message || "Chat settings could not be saved. Try again.";
    }
  }
  void api.loadCloudChatPreferences().then(result => {
    preferences = result; paint();
  }).catch(error => {
    if (!root.isConnected) return;
    const status = content.querySelector('[role="status"]');
    status.textContent = error.message || "Chat settings could not be loaded.";
    const retry = document.createElement("button");
    retry.type = "button"; retry.className = "chat-settings-row"; retry.textContent = "Retry";
    retry.onclick = () => openChatSettings(ctx, { onBack, onSaved, onNewMessage, onNewGroup });
    content.append(retry);
  });
}
