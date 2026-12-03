import type { LiveRadioCallbacks } from "./types";

type RadioModule = typeof import("./mountRadio");

let loadedModule: RadioModule | null = null;
let loadingPromise: Promise<RadioModule> | null = null;
let latestContainer: HTMLElement | null = null;
let latestCallbacks: LiveRadioCallbacks | undefined;
let latestScreenKey: string | undefined;
let hasPendingSync = false;
let idleTimer: number | null = null;
let eventBridgeBound = false;

function loadRadioModule(): Promise<RadioModule> {
  if (loadedModule) return Promise.resolve(loadedModule);
  if (!loadingPromise) {
    loadingPromise = import("./mountRadio").then((mod) => {
      loadedModule = mod;
      return mod;
    });
  }
  return loadingPromise;
}

function bindEventBridge() {
  if (eventBridgeBound || typeof window === "undefined") return;
  eventBridgeBound = true;
  window.addEventListener("oldtime-radio-open-station", (event: Event) => {
    if (loadedModule) return;
    const detail = (event as CustomEvent<{ stationId?: string }>).detail;
    if (!detail?.stationId) return;
    void loadRadioModule().then((mod) => {
      if (hasPendingSync) {
        mod.syncLiveRadioMount(latestContainer, latestCallbacks, latestScreenKey);
      }
      window.dispatchEvent(new CustomEvent("oldtime-radio-open-station", { detail }));
    });
  });
}

function flushSync(mod: RadioModule) {
  if (!hasPendingSync) return;
  mod.syncLiveRadioMount(latestContainer, latestCallbacks, latestScreenKey);
}

export function syncLiveRadioMount(
  container: HTMLElement | null,
  callbacks?: LiveRadioCallbacks,
  screenKey?: string,
): void {
  latestContainer = container;
  latestCallbacks = callbacks;
  latestScreenKey = screenKey;
  hasPendingSync = true;
  bindEventBridge();

  if (loadedModule) {
    loadedModule.syncLiveRadioMount(container, callbacks, screenKey);
    return;
  }

  // Mount immediately when the Live bar container is visible on screen (Story Hub).
  if (container) {
    if (idleTimer !== null) {
      window.clearTimeout(idleTimer);
      idleTimer = null;
    }
    void loadRadioModule().then(flushSync);
    return;
  }

  // Otherwise defer React + Framer Motion chunk load until after initial feed paint.
  if (idleTimer === null && typeof window !== "undefined") {
    idleTimer = window.setTimeout(() => {
      idleTimer = null;
      if (!hasPendingSync) return;
      void loadRadioModule().then(flushSync);
    }, 900);
  }
}

export function openLiveRadioComposer(): void {
  void loadRadioModule().then((mod) => {
    if (hasPendingSync) {
      mod.syncLiveRadioMount(latestContainer, latestCallbacks, latestScreenKey);
    }
    mod.openLiveRadioComposer();
  });
}

export function unmountLiveRadio(): void {
  hasPendingSync = false;
  latestContainer = null;
  if (idleTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(idleTimer);
    idleTimer = null;
  }
  if (loadedModule) {
    loadedModule.unmountLiveRadio();
  }
}
