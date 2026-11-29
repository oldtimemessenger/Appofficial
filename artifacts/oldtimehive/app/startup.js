export async function finishStartup() {
  const opening = document.getElementById("oldtime-startup");
  if (!opening || opening.dataset.ready === "true") return;
  opening.dataset.ready = "true";

  const reduced = typeof window !== "undefined"
    && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const started = Number(opening.dataset.started);
  // Let two complete 1.08s fluid morph cycles play cleanly before revealing the app.
  const minShowcaseMs = reduced ? 0 : 2280;
  const elapsed = Number.isFinite(started) ? Math.max(0, performance.now() - started) : minShowcaseMs;
  const remaining = Math.max(0, minShowcaseMs - elapsed);

  if (remaining > 0) {
    await new Promise(resolve => setTimeout(resolve, remaining));
  }

  const app = document.getElementById("app");
  app?.removeAttribute("inert");
  app?.removeAttribute("aria-hidden");
  app?.classList.add("is-ready");
  requestAnimationFrame(() => {
    opening.classList.add("is-dismissed");
    setTimeout(() => opening.remove(), 420);
  });
}
