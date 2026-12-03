import React from "react";
import { createRoot, type Root } from "react-dom/client";
import { MapStoriesHud } from "./MapStoriesHud";
import type { MapStoriesHostProps } from "./types";
import "./map-stories.css";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class MapStoriesErrorBoundary extends React.Component<
  { children: React.ReactNode; onClose: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || "Unexpected error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="ms-error-fallback">
          <div className="ms-error-card">
            <h3>Map Stories HUD paused</h3>
            <p>{this.state.message}</p>
            <button type="button" className="ms-primary-cta" onClick={this.props.onClose}>
              Return to Stories
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const roots = new WeakMap<HTMLElement, Root>();

export function mountMapStoriesOverlay(container: HTMLElement, props: MapStoriesHostProps) {
  let root = roots.get(container);
  if (!root) {
    root = createRoot(container);
    roots.set(container, root);
  }
  root.render(
    <MapStoriesErrorBoundary onClose={props.onCloseOverlay}>
      <MapStoriesHud {...props} />
    </MapStoriesErrorBoundary>
  );
}

export function unmountMapStoriesOverlay(container: HTMLElement | null) {
  if (!container) return;
  const root = roots.get(container);
  if (root) {
    try {
      root.unmount();
    } catch {
      // Ignore unmount race
    }
    roots.delete(container);
  }
}
