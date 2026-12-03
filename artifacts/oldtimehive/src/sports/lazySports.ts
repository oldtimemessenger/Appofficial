import type { LiveSportsOpenOptions } from "./mountSports";

let sportsModulePromise: Promise<typeof import("./mountSports")> | null = null;

function loadSportsModule() {
  if (!sportsModulePromise) {
    sportsModulePromise = import("./mountSports");
  }
  return sportsModulePromise;
}

export function openLiveSportsFeed(options?: LiveSportsOpenOptions): void {
  void loadSportsModule().then((mod) => mod.openLiveSportsFeed(options));
}

export function closeLiveSportsFeed(): void {
  if (!sportsModulePromise) return;
  void sportsModulePromise.then((mod) => mod.closeLiveSportsFeed());
}

export function mountInlineLiveSportsFeed(
  container: HTMLElement | null,
  options?: LiveSportsOpenOptions
): void {
  if (!container) return;
  void loadSportsModule().then((mod) => {
    if (container.isConnected) {
      mod.mountInlineLiveSportsFeed(container, options);
    }
  });
}

export function unmountInlineLiveSportsFeed(): void {
  if (!sportsModulePromise) return;
  void sportsModulePromise.then((mod) => mod.unmountInlineLiveSportsFeed());
}
