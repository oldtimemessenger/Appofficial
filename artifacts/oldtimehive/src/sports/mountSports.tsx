import React from "react";
import { createRoot, type Root } from "react-dom/client";
import { LiveSportsFeed, type LiveSportsUser } from "./LiveSportsFeed";

export interface LiveSportsOpenOptions {
  currentUser?: LiveSportsUser | null;
  onOpenProfile?: () => void;
  onClose?: () => void;
}

let portalEl: HTMLElement | null = null;
let portalRoot: Root | null = null;
let inlineRoot: Root | null = null;
let inlineHost: HTMLElement | null = null;

export function closeLiveSportsFeed(): void {
  if (portalRoot) {
    try {
      portalRoot.unmount();
    } catch {}
    portalRoot = null;
  }
  if (portalEl) {
    portalEl.remove();
    portalEl = null;
  }
}

export function unmountInlineLiveSportsFeed(): void {
  if (inlineRoot) {
    try {
      inlineRoot.unmount();
    } catch {}
    inlineRoot = null;
  }
  inlineHost = null;
}

export function mountInlineLiveSportsFeed(
  container: HTMLElement | null,
  options: LiveSportsOpenOptions = {}
): void {
  if (!container || typeof document === "undefined") return;
  if (inlineHost !== container) {
    unmountInlineLiveSportsFeed();
    inlineHost = container;
    inlineRoot = createRoot(container);
  }
  inlineRoot?.render(
    <LiveSportsFeed
      embedded
      currentUser={options.currentUser || null}
      onOpenProfile={options.onOpenProfile}
    />
  );
}

export function openLiveSportsFeed(options: LiveSportsOpenOptions = {}): void {
  if (typeof document === "undefined") return;
  closeLiveSportsFeed();

  portalEl = document.createElement("div");
  portalEl.id = "oldtime-live-sports-portal";
  portalEl.className = "ls-portal-host";
  document.body.appendChild(portalEl);

  const handleClose = () => {
    closeLiveSportsFeed();
    options.onClose?.();
  };

  portalRoot = createRoot(portalEl);
  portalRoot.render(
    <LiveSportsFeed
      currentUser={options.currentUser || null}
      onClose={handleClose}
      onOpenProfile={() => {
        closeLiveSportsFeed();
        options.onOpenProfile?.();
      }}
    />
  );
}
