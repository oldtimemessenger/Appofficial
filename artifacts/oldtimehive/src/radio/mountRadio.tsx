import React, { useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RadioApp } from "./RadioApp";
import type { RadioHostCallbacks } from "./types";

interface RadioMountState {
  callbacks: RadioHostCallbacks | null;
  composerTrigger: number;
  inStoriesPage: boolean;
  screenKey: string;
}

let persistentRoot: Root | null = null;
let persistentHostEl: HTMLDivElement | null = null;
/**
 * Dedicated DOM container whose children ONLY React ever mutates.
 * Moving this container into `#oldtime-radio-bar-mount` or detaching it
 * prevents `keyed-ui.js` DOM reconciliation from ever removing React's
 * portal children and throwing `NotFoundError: removeChild`.
 */
let barBridgeEl: HTMLDivElement | null = null;

let currentState: RadioMountState = {
  callbacks: null,
  composerTrigger: 0,
  inStoriesPage: false,
  screenKey: "",
};
const stateListeners = new Set<(next: RadioMountState) => void>();

function notifyListeners() {
  const snapshot = { ...currentState };
  for (const fn of stateListeners) {
    fn(snapshot);
  }
}

function ensureBarBridge(): HTMLDivElement | null {
  if (typeof document === "undefined") return null;
  if (!barBridgeEl) {
    barBridgeEl = document.createElement("div");
    barBridgeEl.className = "ot-radio-bar-bridge";
  }
  return barBridgeEl;
}

function attachBarBridge(barContainer: HTMLElement | null) {
  const bridge = ensureBarBridge();
  if (!bridge) return;
  if (barContainer && barContainer.isConnected) {
    if (bridge.parentElement !== barContainer) {
      barContainer.replaceChildren(bridge);
    }
  } else if (bridge.parentElement) {
    bridge.remove();
  }
}

class RadioErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: unknown) {
    console.error("[LiveRadio] UI boundary caught error:", error);
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function ensurePersistentHost() {
  if (persistentHostEl || typeof document === "undefined") return;
  ensureBarBridge();
  persistentHostEl = document.createElement("div");
  persistentHostEl.id = "oldtime-radio-persistent-host";
  document.body.appendChild(persistentHostEl);
  persistentRoot = createRoot(persistentHostEl);
  persistentRoot.render(
    <RadioErrorBoundary>
      <PersistentRadioController />
    </RadioErrorBoundary>,
  );
}

function PersistentRadioController() {
  const [state, setState] = useState<RadioMountState>(currentState);
  const bridge = ensureBarBridge();

  useEffect(() => {
    const listener = (next: RadioMountState) => setState(next);
    stateListeners.add(listener);
    return () => {
      stateListeners.delete(listener);
    };
  }, []);

  if (!state.callbacks) return null;

  return (
    <RadioApp
      callbacks={state.callbacks}
      barPortalTarget={bridge}
      openComposerTrigger={state.composerTrigger}
      inStoriesPage={state.inStoriesPage}
      screenKey={state.screenKey}
    />
  );
}

/**
 * Keeps one persistent Live Radio React root mounted on document.body so active
 * WebSocket + WebRTC audio streams survive app.js route switches seamlessly,
 * while safely moving the React-owned Frequency Bar bridge into `#oldtime-radio-bar-mount`
 * whenever the user is on the Stories page.
 */
export function syncLiveRadioMount(
  barContainer: HTMLElement | null,
  callbacks: RadioHostCallbacks,
  screenKey?: string,
) {
  currentState = {
    ...currentState,
    callbacks,
    inStoriesPage: Boolean(barContainer),
    screenKey: screenKey ?? currentState.screenKey,
  };
  ensurePersistentHost();
  attachBarBridge(barContainer);
  notifyListeners();
}

/**
 * Opens the "Go On Air" Live Radio broadcast composer (or restores an active
 * broadcast deck) from anywhere in the app (e.g. the Stories page header).
 */
export function openLiveRadioComposer(callbacks: RadioHostCallbacks) {
  currentState = {
    ...currentState,
    callbacks,
    composerTrigger: currentState.composerTrigger + 1,
  };
  ensurePersistentHost();
  notifyListeners();
}

export function unmountLiveRadio() {
  attachBarBridge(null);
  currentState = {
    callbacks: null,
    composerTrigger: 0,
    inStoriesPage: false,
    screenKey: "",
  };
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("oldtime-radio-live-stations", { detail: [] }));
  }
  notifyListeners();
}
