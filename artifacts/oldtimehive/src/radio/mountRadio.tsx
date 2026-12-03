import React, { useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { AnimatePresence } from "framer-motion";
import { liveEngine } from "./liveClient";
import { LiveBar } from "./LiveBar";
import { LiveStudioComposer } from "./LiveStudioComposer";
import { LiveRoomView } from "./LiveRoomView";
import type { LiveRadioCallbacks, LiveRoomState, LiveStation, LiveUsage } from "./types";
import "./live-studio.css";

export type { LiveRadioCallbacks } from "./types";

let barRoot: Root | null = null;
let barHostEl: HTMLElement | null = null;
let overlayRoot: Root | null = null;
let overlayHostEl: HTMLElement | null = null;
let composerOpenFlag = false;
let avatarEventBound = false;

const composerListeners = new Set<() => void>();

function setComposerOpen(next: boolean) {
  composerOpenFlag = next;
  composerListeners.forEach((fn) => {
    try { fn(); } catch {}
  });
}

function useLiveRoomState(): LiveRoomState {
  const [state, setState] = useState<LiveRoomState>(() => liveEngine.getState());
  useEffect(() => liveEngine.subscribe(() => setState(liveEngine.getState())), []);
  return state;
}

function useLiveStations(): { stations: LiveStation[]; loading: boolean; usage: LiveUsage | null } {
  const [snap, setSnap] = useState(() => liveEngine.getStations());
  useEffect(() => liveEngine.subscribeStations(() => setSnap(liveEngine.getStations())), []);
  return snap;
}

function useComposerOpen(): boolean {
  const [open, setOpen] = useState(composerOpenFlag);
  useEffect(() => {
    const sync = () => setOpen(composerOpenFlag);
    composerListeners.add(sync);
    return () => {
      composerListeners.delete(sync);
    };
  }, []);
  return open;
}

const LiveBarBridge: React.FC = () => {
  const { stations } = useLiveStations();
  const roomState = useLiveRoomState();

  return (
    <LiveBar
      stations={stations}
      activeStationId={roomState.station?.id || null}
      onJoinStation={(station) => {
        void liveEngine.joinStation(station);
      }}
      onOpenComposer={() => setComposerOpen(true)}
    />
  );
};

const LiveOverlayPortal: React.FC = () => {
  const roomState = useLiveRoomState();
  const { usage } = useLiveStations();
  const composerOpen = useComposerOpen();
  const callbacks = liveEngine.getCallbacks();
  const currentUser = callbacks.getCurrentUser?.() || null;

  return (
    <>
      <LiveStudioComposer
        open={composerOpen}
        usage={roomState.usage ?? usage}
        onClose={() => setComposerOpen(false)}
        onStarted={() => setComposerOpen(false)}
        onOpenVerification={callbacks.onOpenVerification}
      />
      <AnimatePresence>
        {roomState.connectionState !== "idle" && roomState.station && (
          <LiveRoomView
            key={roomState.station.id}
            state={roomState}
            currentUser={currentUser}
          />
        )}
      </AnimatePresence>
    </>
  );
};

function ensureOverlayMounted() {
  if (typeof document === "undefined") return;
  if (!overlayHostEl || !overlayHostEl.isConnected) {
    overlayHostEl = document.getElementById("oldtime-live-studio-portal");
    if (!overlayHostEl) {
      overlayHostEl = document.createElement("div");
      overlayHostEl.id = "oldtime-live-studio-portal";
      document.body.appendChild(overlayHostEl);
    }
    overlayRoot = createRoot(overlayHostEl);
    overlayRoot.render(<LiveOverlayPortal />);
  }
  if (!avatarEventBound && typeof window !== "undefined") {
    avatarEventBound = true;
    window.addEventListener("oldtime-radio-open-station", (event: Event) => {
      const detail = (event as CustomEvent<{ stationId?: string }>).detail;
      if (detail?.stationId) {
        void liveEngine.joinStation(detail.stationId);
      }
    });
  }
}

export function syncLiveRadioMount(
  container: HTMLElement | null,
  callbacks?: LiveRadioCallbacks,
  _screenKey?: string,
): void {
  liveEngine.setCallbacks(callbacks);
  ensureOverlayMounted();
  liveEngine.startStationPolling();

  if (barHostEl && barHostEl !== container) {
    try { barRoot?.unmount(); } catch {}
    barRoot = null;
    barHostEl = null;
  }

  if (container && container !== barHostEl) {
    barHostEl = container;
    barRoot = createRoot(container);
    barRoot.render(<LiveBarBridge />);
  }
}

export function openLiveRadioComposer(): void {
  ensureOverlayMounted();
  void liveEngine.refreshStations();
  setComposerOpen(true);
}

export function unmountLiveRadio(): void {
  liveEngine.stopStationPolling();
  void liveEngine.leaveRoom({ silent: true });
  setComposerOpen(false);
  if (barRoot) {
    try { barRoot.unmount(); } catch {}
    barRoot = null;
  }
  barHostEl = null;
}
