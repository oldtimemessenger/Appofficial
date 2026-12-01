// A MediaStream can be attached while empty, then receive a track or replace
// its camera later. Autoplay alone does not reliably restart those transitions.
const bindings = new WeakMap();

export function bindCallVideoPlayback(element, stream, onVisibility = () => {}) {
  if (!element) return;
  element.muted = true; // Call audio has its own single, audible media element.
  element.autoplay = true;
  element.playsInline = true;
  let binding = bindings.get(element);
  if (binding?.stream === stream) {
    binding.onVisibility = onVisibility;
    binding.update();
    return;
  }
  binding?.cleanup();
  if (element.srcObject !== stream) element.srcObject = stream || null;
  const removers = [];
  const tracks = new Set();
  const listen = (target, event, handler) => {
    target.addEventListener(event, handler);
    removers.push(() => target.removeEventListener(event, handler));
  };
  binding = {
    stream, onVisibility,
    cleanup() { removers.forEach(remove => remove()); },
    update() {
      if (element.srcObject !== stream) return;
      for (const track of stream?.getVideoTracks() || []) {
        if (tracks.has(track)) continue;
        tracks.add(track);
        for (const event of ["unmute", "mute", "ended"]) listen(track, event, binding.update);
      }
      const hasVideo = stream?.getVideoTracks().some(track => track.readyState === "live" && !track.muted);
      if (hasVideo && element.paused) {
        void element.play().then(() => {
          if (bindings.get(element) === binding) binding.onVisibility(
            element.videoWidth > 0 && element.readyState >= 2, true
          );
        }).catch(() => {
          if (bindings.get(element) === binding) binding.onVisibility(false, true);
        });
      }
      binding.onVisibility(Boolean(hasVideo && element.videoWidth > 0 && element.readyState >= 2), Boolean(hasVideo));
    },
  };
  bindings.set(element, binding);
  for (const event of ["loadedmetadata", "loadeddata", "canplay", "playing", "resize", "emptied"]) {
    listen(element, event, binding.update);
  }
  if (stream) for (const event of ["addtrack", "removetrack"]) listen(stream, event, binding.update);
  binding.update();
}
