import React from "react";
import { createRoot, type Root } from "react-dom/client";
import { CommunityHub } from "./CommunityHub";
import type { CommunityHubProps } from "./types";

interface BoundaryState {
  hasError: boolean;
}

class CommunityErrorBoundary extends React.Component<
  { children: React.ReactNode; onRetry: () => void },
  BoundaryState
> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown): void {
    console.error("Community render error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            padding: "48px 20px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <p style={{ margin: 0, fontWeight: 700, fontSize: "16px" }}>
            Community paused unexpectedly
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onRetry();
            }}
            style={{
              height: "36px",
              padding: "0 18px",
              borderRadius: "999px",
              border: "none",
              background: "#17191c",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            Reload Community
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

let communityRoot: Root | null = null;
let communityHost: HTMLElement | null = null;

export function unmountCommunityHub(): void {
  if (communityRoot) {
    try {
      communityRoot.unmount();
    } catch {
      // Ignore already unmounted roots
    }
    communityRoot = null;
  }
  communityHost = null;
}

export function mountCommunityHub(
  container: HTMLElement | null,
  options: CommunityHubProps = {}
): void {
  if (!container || typeof document === "undefined") return;
  if (communityHost !== container) {
    unmountCommunityHub();
    communityHost = container;
    communityRoot = createRoot(container);
  }
  communityRoot?.render(
    <CommunityErrorBoundary onRetry={() => mountCommunityHub(container, options)}>
      <CommunityHub {...options} />
    </CommunityErrorBoundary>
  );
}
