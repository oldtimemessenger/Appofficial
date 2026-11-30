import React, { useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { PulseHub } from "./PulseHub";
import type { PulseHostCallbacks, PulseTab } from "./types";

interface PulseMountState {
  isOpen: boolean;
  initialTab: PulseTab;
  callbacks: PulseHostCallbacks | null;
}

let pulseRoot: Root | null = null;
let pulseHostEl: HTMLDivElement | null = null;
let state: PulseMountState = {
  isOpen: false,
  initialTab: "widget",
  callbacks: null,
};
const listeners = new Set<(next: PulseMountState) => void>();

function notify() {
  const snap = { ...state };
  for (const fn of listeners) fn(snap);
}

function ensureHost() {
  if (pulseHostEl || typeof document === "undefined") return;
  pulseHostEl = document.createElement("div");
  pulseHostEl.id = "oldtime-pulse-host";
  document.body.appendChild(pulseHostEl);
  pulseRoot = createRoot(pulseHostEl);
  pulseRoot.render(<PulseController />);
}

function PulseController() {
  const [view, setView] = useState<PulseMountState>(state);

  useEffect(() => {
    const fn = (next: PulseMountState) => setView(next);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);

  if (!view.callbacks || !view.isOpen) return null;

  return (
    <PulseHub
      isOpen={view.isOpen}
      initialTab={view.initialTab}
      callbacks={view.callbacks}
      onClose={closePulseHub}
    />
  );
}

export function openPulseHub(callbacks: PulseHostCallbacks, initialTab: PulseTab = "widget") {
  state = { isOpen: true, initialTab, callbacks };
  ensureHost();
  notify();
}

export function closePulseHub() {
  state = { ...state, isOpen: false };
  notify();
}
