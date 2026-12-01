import { api, requestCloudApi } from "../store.js";

function applicationServerKey(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

function unsupportedMessage() {
  if (typeof Notification === "undefined") return "This browser does not support call alerts.";
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return "This browser does not support background call alerts.";
  }
  return "";
}

export function bindCallPushSettings({ button, status, toast = () => {} } = {}) {
  if (!button || !status) return;
  let busy = false;

  const setState = (message, label, disabled = false) => {
    status.textContent = message;
    const title = button.querySelector(".settings-entry-copy b");
    if (title) title.textContent = label;
    button.disabled = disabled || busy;
  };

  async function currentSubscription() {
    if (api.authMode() !== "cloud") return null;
    if (!("serviceWorker" in navigator)) return null;
    const registration = await navigator.serviceWorker.getRegistration();
    return registration?.pushManager?.getSubscription?.() || null;
  }

  async function refresh() {
    if (api.authMode() !== "cloud") {
      setState("Background call alerts require an online account.", "Call alerts unavailable", true);
      return;
    }
    const unsupported = unsupportedMessage();
    if (unsupported) {
      setState(unsupported, "Call alerts unavailable", true);
      return;
    }
    if (Notification.permission === "denied") {
      setState("Notifications are blocked in browser settings.", "Review browser settings", true);
      return;
    }
    try {
      const config = await requestCloudApi("/api/push/public-key");
      if (!config?.enabled || !config.publicKey) {
        setState("Background call alerts are not configured on the server yet.", "Call alerts unavailable", true);
        return;
      }
      const subscription = await currentSubscription();
      if (subscription) {
        await requestCloudApi("/api/push/subscription", {
          method: "POST",
          body: subscription.toJSON(),
        });
        setState("Enabled on this device.", "Turn off call alerts");
      } else {
        setState("Allow this device to alert you when Oldtime is in the background.", "Enable call alerts");
      }
    } catch (error) {
      setState(error?.message || "Sign in to set up call alerts.", "Enable call alerts");
    }
  }

  button.onclick = async () => {
    if (busy) return;
    busy = true;
    button.disabled = true;
    try {
      const existing = await currentSubscription();
      if (existing) {
        await requestCloudApi("/api/push/subscription", {
          method: "DELETE",
          body: { endpoint: existing.endpoint },
        });
        await existing.unsubscribe();
        setState("Turned off on this device.", "Enable call alerts");
        return;
      }

      const config = await requestCloudApi("/api/push/public-key");
      if (!config?.enabled || !config.publicKey) {
        throw new Error("Background call alerts are not configured on the server yet.");
      }
      const permission = Notification.permission === "default"
        ? await Notification.requestPermission()
        : Notification.permission;
      if (permission !== "granted") {
        throw new Error("Allow notifications in your browser settings to receive calls in the background.");
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey(config.publicKey),
      });
      await requestCloudApi("/api/push/subscription", {
        method: "POST",
        body: subscription.toJSON(),
      });
      setState("Enabled on this device.", "Turn off call alerts");
      toast("Background call alerts are on for this device.");
    } catch (error) {
      setState(error?.message || "Could not enable call alerts.", "Enable call alerts");
      toast(error?.message || "Could not enable call alerts.");
    } finally {
      busy = false;
      button.disabled = false;
    }
  };

  void refresh();
}
