export function showIncomingCallNotification({
  name = "Someone",
  onOpen = () => {},
  NotificationImpl = globalThis.Notification,
} = {}) {
  if (typeof NotificationImpl !== "function" || NotificationImpl.permission !== "granted") return null;

  let notification;
  try {
    notification = new NotificationImpl("Oldtime", {
      body: `${name} is calling`,
      tag: "oldtime-incoming-call",
      renotify: true,
    });
  } catch {
    return null;
  }

  notification.onclick = event => {
    event?.preventDefault?.();
    try { onOpen(); } finally { notification.close?.(); }
  };
  return notification;
}
