const DEFAULT_THRESHOLD = 64;
const DEFAULT_MAX_PULL = 112;
const DEFAULT_HOLD_DISTANCE = 54;
const DEFAULT_MIN_REFRESH_MS = 420;
const DEADZONE_PX = 6;

const BLOCKED_TARGET_SELECTOR = [
  "input",
  "textarea",
  "select",
  "[contenteditable='true']",
  "[role='slider']",
  "[role='dialog']",
  ".sheet",
  "#storyview",
  ".creative-editor",
  ".app-drawer",
  ".places-map",
  ".maplibregl-map",
  ".mapboxgl-map",
  "[data-no-ptr]",
].join(",");

export function dampedPullDistance(rawDy, { maxPull = DEFAULT_MAX_PULL } = {}) {
  if (!Number.isFinite(rawDy) || rawDy <= 0) return 0;
  const ceiling = Math.max(24, Number(maxPull) || DEFAULT_MAX_PULL);
  const value = ceiling * (1 - Math.exp(-rawDy / (ceiling * 1.65)));
  return Math.round(value * 10) / 10;
}

export function pullProgress(distance, threshold = DEFAULT_THRESHOLD) {
  if (!Number.isFinite(distance) || distance <= 0) return 0;
  const target = Math.max(1, Number(threshold) || DEFAULT_THRESHOLD);
  return Math.max(0, Math.min(1, distance / target));
}

export function shouldBlockPullTarget(target, scroller) {
  if (!target) return false;
  if (typeof target.closest === "function" && target.closest(BLOCKED_TARGET_SELECTOR)) {
    return true;
  }
  let node = target;
  while (node && node !== scroller) {
    if (typeof node.scrollTop === "number" && node.scrollTop > 1) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function createIndicatorElement() {
  const el = document.createElement("div");
  el.className = "feed-ptr-indicator";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.dataset.ptrState = "idle";
  el.innerHTML = `
    <span class="feed-ptr-disc" aria-hidden="true">
      <svg class="feed-ptr-ring" viewBox="0 0 28 28" fill="none">
        <circle class="feed-ptr-ring-track" cx="14" cy="14" r="10.5" stroke-width="2.25"></circle>
        <circle class="feed-ptr-ring-arc" cx="14" cy="14" r="10.5" stroke-width="2.25" stroke-linecap="round"></circle>
      </svg>
      <svg class="feed-ptr-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10 4.5v10.5"></path>
        <path d="M6 11.2 10 15.2l4-4"></path>
      </svg>
      <svg class="feed-ptr-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5.2 10.4 8.6 13.8 15 6.8"></path>
      </svg>
    </span>
    <span class="feed-ptr-label">Pull to refresh</span>
  `;
  return el;
}

const RING_CIRCUMFERENCE = 2 * Math.PI * 10.5;

export function bindFeedPullToRefresh({
  screen,
  scroller,
  header = null,
  onRefresh,
  onSettled = null,
  isBusy = null,
  threshold = DEFAULT_THRESHOLD,
  maxPull = DEFAULT_MAX_PULL,
  holdDistance = DEFAULT_HOLD_DISTANCE,
  minRefreshMs = DEFAULT_MIN_REFRESH_MS,
} = {}) {
  if (!screen || !scroller || typeof onRefresh !== "function") {
    return () => {};
  }

  const reducedMotion = () =>
    globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;

  screen.querySelector(".feed-ptr-indicator")?.remove();
  const indicator = createIndicatorElement();
  screen.appendChild(indicator);

  const ringArc = indicator.querySelector(".feed-ptr-ring-arc");
  const labelEl = indicator.querySelector(".feed-ptr-label");

  if (ringArc) {
    ringArc.style.strokeDasharray = `${RING_CIRCUMFERENCE.toFixed(2)}`;
    ringArc.style.strokeDashoffset = `${RING_CIRCUMFERENCE.toFixed(2)}`;
  }

  let disposed = false;
  let state = "idle"; // idle | pulling | ready | refreshing | done | error
  let currentDistance = 0;
  let activeTouchId = null;
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let pullLocked = false;
  let thresholdCrossed = false;
  let rafId = 0;
  let settleTimer = 0;
  let collapseTimer = 0;
  let suppressClickUntil = 0;

  const syncHeaderOffset = () => {
    const headerHeight = header && header.isConnected ? header.offsetHeight : 0;
    const topPx = Math.max(10, headerHeight + 8);
    indicator.style.setProperty("--ptr-top", `${topPx}px`);
  };
  syncHeaderOffset();

  const applyFrame = (distance, nextState, { animate = false, labelText = null } = {}) => {
    if (disposed) return;
    currentDistance = distance;
    state = nextState;
    indicator.dataset.ptrState = nextState;

    const progress = nextState === "refreshing" || nextState === "done"
      ? 1
      : pullProgress(distance, threshold);

    const visualShift = reducedMotion() ? Math.min(distance, 18) : distance;
    const indicatorShift = reducedMotion()
      ? (distance > 0 ? 4 : -14)
      : Math.max(-18, Math.min(distance * 0.56 - 14, 42));
    const opacity = nextState === "idle" && distance <= 0
      ? 0
      : Math.min(1, Math.max(0.18, progress * 1.25));

    scroller.style.transition = animate
      ? "transform 220ms cubic-bezier(0.16, 1, 0.3, 1)"
      : "none";

    if (distance > 0 || nextState === "refreshing" || nextState === "done" || nextState === "error") {
      scroller.style.willChange = "transform";
      scroller.style.transform = `translate3d(0, ${visualShift}px, 0)`;
    } else if (animate) {
      scroller.style.transform = "translate3d(0, 0, 0)";
    } else {
      scroller.style.transform = "";
      scroller.style.willChange = "";
    }

    indicator.style.transition = animate
      ? "transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms ease"
      : "none";
    indicator.style.opacity = `${opacity}`;
    indicator.style.transform = `translate3d(-50%, ${indicatorShift}px, 0)`;
    indicator.style.setProperty("--ptr-progress", `${progress.toFixed(3)}`);

    if (ringArc && nextState !== "refreshing") {
      const dashOffset = RING_CIRCUMFERENCE * (1 - progress * 0.84);
      ringArc.style.strokeDashoffset = `${dashOffset.toFixed(2)}`;
    }

    if (labelEl) {
      if (labelText !== null) {
        labelEl.textContent = labelText;
      } else if (nextState === "ready") {
        labelEl.textContent = "Release to refresh";
      } else if (nextState === "refreshing") {
        labelEl.textContent = "Refreshing…";
      } else if (nextState === "pulling") {
        labelEl.textContent = "Pull to refresh";
      }
    }
  };

  const resetToIdle = ({ animate = true, afterReset = null } = {}) => {
    clearTimeout(collapseTimer);
    if (!animate) {
      applyFrame(0, "idle", { animate: false, labelText: "Pull to refresh" });
      scroller.style.transform = "";
      scroller.style.transition = "";
      scroller.style.willChange = "";
      afterReset?.();
      return;
    }
    applyFrame(0, "idle", { animate: true });
    collapseTimer = setTimeout(() => {
      if (disposed) return;
      scroller.style.transform = "";
      scroller.style.transition = "";
      scroller.style.willChange = "";
      if (labelEl) labelEl.textContent = "Pull to refresh";
      afterReset?.();
    }, 230);
  };

  const canStartGesture = (target) => {
    if (disposed) return false;
    if (state === "refreshing" || state === "done") return false;
    if (isBusy?.()) return false;
    if (scroller.scrollTop > 1) return false;
    if (shouldBlockPullTarget(target, scroller)) return false;
    return true;
  };

  const beginDrag = (clientX, clientY) => {
    syncHeaderOffset();
    startX = clientX;
    startY = clientY;
    pullLocked = false;
    thresholdCrossed = false;
  };

  const updateDrag = (clientX, clientY, event) => {
    const dx = clientX - startX;
    const dy = clientY - startY;

    if (!pullLocked) {
      if (Math.hypot(dx, dy) < DEADZONE_PX) return false;
      if (dy <= 0 || Math.abs(dx) > Math.abs(dy) * 1.1 || scroller.scrollTop > 1) {
        return null; // abort gesture; let normal scroll / horizontal swipe run
      }
      pullLocked = true;
    }

    if (dy <= 0) {
      if (currentDistance > 0) {
        applyFrame(0, "idle", { animate: false });
      }
      return true;
    }

    if (event?.cancelable) {
      event.preventDefault();
    }

    const damped = dampedPullDistance(dy, { maxPull });
    const isReady = damped >= threshold;
    if (isReady && !thresholdCrossed) {
      thresholdCrossed = true;
      try {
        globalThis.navigator?.vibrate?.(10);
      } catch {
        // Haptic feedback is optional.
      }
    } else if (!isReady && thresholdCrossed) {
      thresholdCrossed = false;
    }

    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      applyFrame(damped, isReady ? "ready" : "pulling", { animate: false });
    });
    return true;
  };

  const finishDrag = async () => {
    cancelAnimationFrame(rafId);
    const wasLocked = pullLocked;
    const shouldTrigger = wasLocked && currentDistance >= threshold;
    pullLocked = false;
    thresholdCrossed = false;

    if (wasLocked && currentDistance > 8) {
      suppressClickUntil = Date.now() + 260;
    }

    if (!shouldTrigger) {
      if (currentDistance > 0 || state !== "idle") {
        resetToIdle({ animate: true });
      }
      return;
    }

    applyFrame(holdDistance, "refreshing", { animate: true, labelText: "Refreshing…" });

    const startedAt = Date.now();
    let result = { ok: true, newCount: 0, label: "Up to date" };
    try {
      const response = await onRefresh();
      if (response && typeof response === "object") {
        result = { ...result, ...response };
      }
    } catch (error) {
      result = {
        ok: false,
        newCount: 0,
        error,
        label: "Couldn’t refresh",
      };
    }

    const remaining = Math.max(0, minRefreshMs - (Date.now() - startedAt));
    if (remaining > 0) {
      await new Promise(resolve => {
        settleTimer = setTimeout(resolve, remaining);
      });
    }
    if (disposed) return;

    const finalState = result.ok ? "done" : "error";
    const finalLabel = result.label || (result.ok ? "Up to date" : "Couldn’t refresh");
    applyFrame(holdDistance, finalState, { animate: true, labelText: finalLabel });

    settleTimer = setTimeout(() => {
      if (disposed) return;
      resetToIdle({
        animate: true,
        afterReset: () => {
          if (!disposed) onSettled?.(result);
        },
      });
    }, 340);
  };

  const onClickCapture = (event) => {
    if (Date.now() > suppressClickUntil) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  // Standard mobile touch gesture handlers
  const onTouchStart = (event) => {
    if (event.touches.length !== 1) {
      activeTouchId = null;
      return;
    }
    if (!canStartGesture(event.target)) {
      activeTouchId = null;
      return;
    }
    const touch = event.touches[0];
    activeTouchId = touch.identifier;
    beginDrag(touch.clientX, touch.clientY);
  };

  const onTouchMove = (event) => {
    if (activeTouchId === null) return;
    const touch = [...event.touches].find(item => item.identifier === activeTouchId);
    if (!touch) return;
    const outcome = updateDrag(touch.clientX, touch.clientY, event);
    if (outcome === null) {
      activeTouchId = null;
      if (currentDistance > 0) resetToIdle({ animate: true });
    }
  };

  const onTouchEnd = (event) => {
    if (activeTouchId === null) return;
    const ended = [...event.changedTouches].some(item => item.identifier === activeTouchId);
    if (!ended) return;
    activeTouchId = null;
    void finishDrag();
  };

  const onTouchCancel = () => {
    if (activeTouchId === null) return;
    activeTouchId = null;
    pullLocked = false;
    if (currentDistance > 0 || state !== "idle") resetToIdle({ animate: true });
  };

  // Mouse pointer drag fallback for desktop preview testing
  const onPointerDown = (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    if (event.target?.closest?.("button,a,summary,video,[role='button']")) return;
    if (!canStartGesture(event.target)) return;
    activePointerId = event.pointerId;
    beginDrag(event.clientX, event.clientY);
  };

  const onPointerMove = (event) => {
    if (activePointerId === null || event.pointerId !== activePointerId) return;
    if ((event.buttons & 1) === 0) {
      activePointerId = null;
      void finishDrag();
      return;
    }
    const outcome = updateDrag(event.clientX, event.clientY, event);
    if (outcome === null) {
      activePointerId = null;
      if (currentDistance > 0) resetToIdle({ animate: true });
    }
  };

  const onPointerUp = (event) => {
    if (activePointerId === null || event.pointerId !== activePointerId) return;
    activePointerId = null;
    void finishDrag();
  };

  const onPointerCancel = (event) => {
    if (activePointerId === null || event.pointerId !== activePointerId) return;
    activePointerId = null;
    pullLocked = false;
    if (currentDistance > 0 || state !== "idle") resetToIdle({ animate: true });
  };

  scroller.addEventListener("click", onClickCapture, true);
  scroller.addEventListener("touchstart", onTouchStart, { passive: true });
  scroller.addEventListener("touchmove", onTouchMove, { passive: false });
  scroller.addEventListener("touchend", onTouchEnd, { passive: true });
  scroller.addEventListener("touchcancel", onTouchCancel, { passive: true });
  scroller.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onPointerUp, { passive: true });
  window.addEventListener("pointercancel", onPointerCancel, { passive: true });

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    clearTimeout(settleTimer);
    clearTimeout(collapseTimer);
    scroller.removeEventListener("click", onClickCapture, true);
    scroller.removeEventListener("touchstart", onTouchStart);
    scroller.removeEventListener("touchmove", onTouchMove);
    scroller.removeEventListener("touchend", onTouchEnd);
    scroller.removeEventListener("touchcancel", onTouchCancel);
    scroller.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerCancel);
    scroller.style.transform = "";
    scroller.style.transition = "";
    scroller.style.willChange = "";
    indicator.remove();
  };
}
