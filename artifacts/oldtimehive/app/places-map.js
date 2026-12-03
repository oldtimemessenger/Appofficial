import { openFreeMapProvider } from "./sports-vector-style.js";

const MAP_SOURCE = "oldtime-places";
const FALLBACK_CENTER = [-80.1918, 25.7617];

const coordinateNumber = value =>
  value !== null && value !== undefined &&
  !(typeof value === "string" && value.trim() === "")
    ? Number(value)
    : Number.NaN;

const coordinates = place => {
  const point = place?.place || place;
  const lat = coordinateNumber(point?.lat), lon = coordinateNumber(point?.lon);
  return Number.isFinite(lat) && Math.abs(lat) <= 90 &&
    Number.isFinite(lon) && Math.abs(lon) <= 180 ? [lon, lat] : null;
};

const isDarkTheme = theme => theme === "night" || theme === "dark" || theme === "sunset";

export function hasPlaceMapCoordinates(place) {
  return coordinates(place) !== null;
}

export function normalizePlaceSearchResults(places) {
  return (Array.isArray(places) ? places : [])
    .filter(place => place?.id && String(place.label || "").trim() && hasPlaceMapCoordinates(place))
    .map(place => ({
      id: String(place.id),
      label: String(place.label).trim(),
      source: "osm",
      lat: coordinateNumber(place.lat),
      lon: coordinateNumber(place.lon),
    }));
}

export function placesFeatureCollection(places = [], selectedId = "") {
  const seen = new Set();
  const features = [];
  for (const item of Array.isArray(places) ? places : []) {
    const place = item?.place || item;
    const point = coordinates(place);
    const id = String(place?.id || "");
    const label = String(place?.label || "").trim();
    if (!point || !id || !label || seen.has(id)) continue;
    seen.add(id);
    const postCount = Number(item?.postCount ?? place?.postCount);
    features.push({
      type: "Feature",
      id,
      properties: {
        placeId: id,
        category: place.category || "",
        address: place.address || "",
        label: label.slice(0, 140),
        source: place?.source === "osm" ? "osm" : "custom",
        selected: id === selectedId,
        postCount: Number.isSafeInteger(postCount) && postCount > 0 ? postCount : 0,
      },
      geometry: { type: "Point", coordinates: point },
    });
  }
  return { type: "FeatureCollection", features };
}

async function loadMapLibre() {
  const [module, , worker] = await Promise.all([
    import("maplibre-gl"),
    import("maplibre-gl/dist/maplibre-gl.css"),
    import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
  ]);
  const maplibre = module.default || module;
  if (worker?.default && maplibre.setWorkerUrl) maplibre.setWorkerUrl(worker.default);
  return maplibre;
}

function withAbort(promise, signal) {
  if (!signal) return Promise.resolve(promise);
  if (signal.aborted) {
    return Promise.reject(signal.reason instanceof Error ? signal.reason : new Error("The map load was cancelled."));
  }
  return new Promise((resolve, reject) => {
    const cleanup = () => signal.removeEventListener("abort", onAbort);
    const onAbort = () => {
      cleanup();
      reject(signal.reason instanceof Error ? signal.reason : new Error("The map load was cancelled."));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    Promise.resolve(promise).then(value => {
      cleanup();
      resolve(value);
    }, error => {
      cleanup();
      reject(error);
    });
  });
}

export function initialPlaceMapView(places, selectedId = "") {
  const collection = placesFeatureCollection(places, selectedId);
  const selected = collection.features.find(feature => feature.properties.selected);
  const first = selected || collection.features[0];
  return first
    ? { center: first.geometry.coordinates, zoom: selected ? 15 : 12, selected: Boolean(selected) }
    : { center: FALLBACK_CENTER, zoom: 12.2 };
}

function fitPlaces(map, maplibre, places, selectedId) {
  const collection = placesFeatureCollection(places, selectedId);
  const selected = collection.features.find(feature => feature.properties.selected);
  if (selected) {
    map.easeTo({ center: selected.geometry.coordinates, zoom: Math.max(14, map.getZoom()), duration: 280 });
    return;
  }
  if (collection.features.length === 1) {
    map.easeTo({ center: collection.features[0].geometry.coordinates, zoom: 13, duration: 280 });
    return;
  }
  if (collection.features.length > 1) {
    const bounds = new maplibre.LngLatBounds();
    collection.features.forEach(feature => bounds.extend(feature.geometry.coordinates));
    map.fitBounds(bounds, { padding: 48, maxZoom: 13, duration: 280 });
  }
}

function createPinImageData() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 80;
  const context = canvas.getContext("2d");
  context.scale(2, 2);
  context.fillStyle = "#14c38e";
  context.strokeStyle = "#fff";
  context.lineWidth = 2.4;
  const pin = new Path2D("M16 1C7.8 1 2 7 2 15c0 10 14 23 14 23s14-13 14-23C30 7 24.2 1 16 1Z");
  context.fill(pin);
  context.stroke(pin);
  context.beginPath();
  context.arc(16, 15, 5, 0, Math.PI * 2);
  context.fillStyle = "#fff";
  context.fill();
  return context.getImageData(0, 0, 64, 80);
}

export async function mountPlacesMap(host, {
  places = [],
  selectedId = "",
  storyMarkers = [],
  onSelect = () => {},
  onStorySelect = () => {},
  onMapTap = null,
  onZoomChange = null,
  onBasemapError = () => {},
  draggable = false,
  onMove = () => {},
  theme = "night",
  showBuildings = false,
  enableRotate = false,
  initialCenter = null,
  initialZoom = null,
  cooperativeGestures = true,
  signal,
} = {}) {
  if (!host) throw new Error("There is no place map container.");
  let currentTheme = theme || "night";
  let buildingsEnabled = Boolean(showBuildings);
  const [maplibre, style] = await Promise.all([
    withAbort(loadMapLibre(), signal),
    openFreeMapProvider.load(currentTheme, { signal, showBuildings: buildingsEnabled }),
  ]);
  if (signal?.aborted || !host.isConnected) throw new Error("The place map was closed before it could load.");

  const view = initialPlaceMapView(places, selectedId);
  const startCenter = Array.isArray(initialCenter) && initialCenter.length === 2 ? initialCenter : view.center;
  const startZoom = Number.isFinite(Number(initialZoom)) ? Number(initialZoom) : view.zoom;
  const map = new maplibre.Map({
    container: host,
    style,
    center: startCenter,
    zoom: startZoom,
    pitch: buildingsEnabled ? 48 : 0,
    bearing: buildingsEnabled ? -12 : 0,
    minZoom: 1.5,
    maxZoom: 19,
    attributionControl: false,
    cooperativeGestures,
    dragRotate: Boolean(enableRotate || buildingsEnabled),
    pitchWithRotate: Boolean(enableRotate || buildingsEnabled),
    fadeDuration: 120,
  });

  let destroyed = false;
  let loaded = false;
  let dragMarker = null;
  let activePlaces = places;
  let activeId = selectedId;
  let activeStoryMarkers = [];
  let activeHeatmapData = { type: "FeatureCollection", features: [] };
  let activeFootstepsData = { line: { type: "FeatureCollection", features: [] }, points: { type: "FeatureCollection", features: [] }, visible: false };
  let userLocationMarker = null;
  let userLocationKey = "";
  let basemapErrorReported = false;
  let styleSeq = 0;

  const pinSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40"><path fill="#14c38e" stroke="#fff" stroke-width="2.2" d="M16 1C7.8 1 2 7 2 15c0 10 14 23 14 23s14-13 14-23C30 7 24.2 1 16 1Z"/><circle cx="16" cy="15" r="5" fill="#fff"/></svg>';

  const syncDragMarker = () => {
    if (!draggable) return;
    const place = activePlaces.map(p => p.place || p).find(p => p.id === activeId);
    const point = place && coordinates(place);
    if (!point) { dragMarker?.remove(); dragMarker = null; return; }
    if (!dragMarker) {
      const element = document.createElement("button");
      element.type = "button";
      element.setAttribute("aria-label", "Drag to adjust this place’s pin");
      element.style.cssText = "width:36px;height:45px;padding:0;border:0;background:transparent;cursor:grab";
      element.innerHTML = pinSvg;
      dragMarker = new maplibre.Marker({ element, anchor: "bottom", draggable: true }).setLngLat(point).addTo(map);
      const moved = () => {
        const p = dragMarker.getLngLat();
        onMove({ lat: p.lat, lon: ((p.lng + 180) % 360 + 360) % 360 - 180 });
      };
      dragMarker.on("dragend", moved);
      element.addEventListener("keydown", event => {
        const step = { ArrowLeft: [-0.0001, 0], ArrowRight: [0.0001, 0], ArrowUp: [0, 0.0001], ArrowDown: [0, -0.0001] }[event.key];
        if (!step) return;
        event.preventDefault();
        event.stopPropagation();
        const p = dragMarker.getLngLat();
        dragMarker.setLngLat([p.lng + step[0], Math.max(-90, Math.min(90, p.lat + step[1]))]);
        moved();
      });
    } else {
      dragMarker.setLngLat(point);
    }
  };

  const attachPlacesLayers = () => {
    if (destroyed) return;
    const dark = isDarkTheme(currentTheme);
    if (!map.hasImage("oldtime-place-pin")) {
      try {
        map.addImage("oldtime-place-pin", createPinImageData(), { pixelRatio: 2 });
      } catch {}
    }
    if (!map.getSource(MAP_SOURCE)) {
      map.addSource(MAP_SOURCE, {
        type: "geojson",
        data: placesFeatureCollection(activePlaces, activeId),
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 44,
        clusterProperties: { postCount: ["+", ["get", "postCount"]] },
      });
    } else {
      map.getSource(MAP_SOURCE).setData(placesFeatureCollection(activePlaces, activeId));
    }

    const addSafeLayer = def => {
      if (!map.getLayer(def.id)) {
        try { map.addLayer(def); } catch {}
      }
    };

    /* Luminous heat-cluster aura: cyan outer -> warm amber mid -> rose core */
    addSafeLayer({
      id: `${MAP_SOURCE}-cluster-glow-outer`,
      type: "circle",
      source: MAP_SOURCE,
      filter: ["has", "point_count"],
      paint: {
        "circle-color": "#22d3ee",
        "circle-radius": ["step", ["get", "point_count"], 36, 8, 44, 20, 54],
        "circle-opacity": dark ? 0.34 : 0.24,
        "circle-blur": 0.9,
      },
    });
    addSafeLayer({
      id: `${MAP_SOURCE}-cluster-glow`,
      type: "circle",
      source: MAP_SOURCE,
      filter: ["has", "point_count"],
      paint: {
        "circle-color": "#fbbf24",
        "circle-radius": ["step", ["get", "point_count"], 24, 8, 30, 20, 36],
        "circle-opacity": dark ? 0.44 : 0.36,
        "circle-blur": 0.55,
      },
    });
    addSafeLayer({
      id: `${MAP_SOURCE}-clusters`,
      type: "circle",
      source: MAP_SOURCE,
      filter: ["has", "point_count"],
      paint: {
        "circle-color": "#f43f5e",
        "circle-radius": ["step", ["get", "point_count"], 16, 8, 20, 20, 24],
        "circle-stroke-width": 2.5,
        "circle-stroke-color": "#ffffff",
      },
    });
    addSafeLayer({
      id: `${MAP_SOURCE}-cluster-count`,
      type: "symbol",
      source: MAP_SOURCE,
      filter: ["has", "point_count"],
      layout: { "text-field": ["to-string", ["get", "postCount"]], "text-size": 12 },
      paint: { "text-color": "#ffffff" },
    });
    addSafeLayer({
      id: `${MAP_SOURCE}-point-heat`,
      type: "circle",
      source: MAP_SOURCE,
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-color": ["case", ["get", "selected"], "#22d3ee", "#fbbf24"],
        "circle-radius": ["case", ["get", "selected"], 32, 22],
        "circle-opacity": ["case", ["get", "selected"], dark ? 0.36 : 0.28, dark ? 0.22 : 0.18],
        "circle-blur": 0.8,
      },
    });
    addSafeLayer({
      id: `${MAP_SOURCE}-point-glow`,
      type: "circle",
      source: MAP_SOURCE,
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-color": ["case", ["get", "selected"], "#f43f5e", "#14c38e"],
        "circle-radius": ["case", ["get", "selected"], 18, 12],
        "circle-opacity": ["case", ["get", "selected"], 0.36, 0.24],
        "circle-blur": 0.55,
      },
    });
    addSafeLayer({
      id: `${MAP_SOURCE}-points`,
      type: "symbol",
      source: MAP_SOURCE,
      filter: ["!", ["has", "point_count"]],
      layout: {
        "icon-image": "oldtime-place-pin",
        "icon-anchor": "bottom",
        "icon-size": ["case", ["get", "selected"], 1.12, 0.82],
        "icon-allow-overlap": true,
        "text-field": ["get", "label"],
        "text-size": 11,
        "text-offset": [0, 0.42],
        "text-anchor": "top",
        "text-max-width": 10,
        "text-optional": true,
      },
      paint: {
        "icon-opacity": draggable ? ["case", ["get", "selected"], 0, 1] : 1,
        "text-color": dark ? "#f1f5f9" : "#111318",
        "text-halo-color": dark ? "rgba(11, 18, 32, 0.92)" : "#ffffff",
        "text-halo-width": 2,
      },
    });

    /* Additive Dynamic Thermal Heatmap Layer (blue -> green -> yellow -> red when zoomed out) */
    const HEAT_SOURCE = "oldtime-story-heat";
    if (!map.getSource(HEAT_SOURCE)) {
      map.addSource(HEAT_SOURCE, { type: "geojson", data: activeHeatmapData });
    } else {
      map.getSource(HEAT_SOURCE).setData(activeHeatmapData);
    }
    addSafeLayer({
      id: `${HEAT_SOURCE}-layer`,
      type: "heatmap",
      source: HEAT_SOURCE,
      maxzoom: 16,
      paint: {
        "heatmap-weight": ["coalesce", ["get", "weight"], 0.7],
        "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 9, 0.85, 13, 1.35, 15, 0.45],
        "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 9, 24, 12.5, 42, 15, 22],
        "heatmap-opacity": ["interpolate", ["linear"], ["zoom"], 10, 0.86, 13.1, 0.72, 14.3, 0.14, 15.2, 0],
        "heatmap-color": [
          "interpolate",
          ["linear"],
          ["heatmap-density"],
          0, "rgba(37, 99, 235, 0)",
          0.18, "rgba(37, 99, 235, 0.62)",
          0.42, "rgba(34, 197, 94, 0.74)",
          0.68, "rgba(250, 204, 21, 0.84)",
          0.92, "rgba(239, 68, 68, 0.92)",
        ],
      },
    });

    /* Additive Private Personal Footsteps Trail Layer (strictly visible only when toggled on) */
    const FOOT_LINE_SRC = "oldtime-footsteps-line";
    const FOOT_PTS_SRC = "oldtime-footsteps-pts";
    const footVis = activeFootstepsData.visible ? "visible" : "none";
    if (!map.getSource(FOOT_LINE_SRC)) {
      map.addSource(FOOT_LINE_SRC, { type: "geojson", data: activeFootstepsData.line });
    } else {
      map.getSource(FOOT_LINE_SRC).setData(activeFootstepsData.line);
    }
    if (!map.getSource(FOOT_PTS_SRC)) {
      map.addSource(FOOT_PTS_SRC, { type: "geojson", data: activeFootstepsData.points });
    } else {
      map.getSource(FOOT_PTS_SRC).setData(activeFootstepsData.points);
    }
    addSafeLayer({
      id: `${FOOT_LINE_SRC}-glow`,
      type: "line",
      source: FOOT_LINE_SRC,
      layout: { "line-cap": "round", "line-join": "round", visibility: footVis },
      paint: { "line-color": "#38bdf8", "line-width": 12, "line-opacity": 0.28, "line-blur": 6 },
    });
    addSafeLayer({
      id: `${FOOT_LINE_SRC}-core`,
      type: "line",
      source: FOOT_LINE_SRC,
      layout: { "line-cap": "round", "line-join": "round", visibility: footVis },
      paint: { "line-color": "#22d3ee", "line-width": 3.5, "line-opacity": 0.9, "line-dasharray": [1.5, 1.2] },
    });
    addSafeLayer({
      id: `${FOOT_PTS_SRC}-halo`,
      type: "circle",
      source: FOOT_PTS_SRC,
      layout: { visibility: footVis },
      paint: { "circle-radius": 13, "circle-color": "#38bdf8", "circle-opacity": 0.28, "circle-blur": 0.6 },
    });
    addSafeLayer({
      id: `${FOOT_PTS_SRC}-dot`,
      type: "circle",
      source: FOOT_PTS_SRC,
      layout: { visibility: footVis },
      paint: {
        "circle-radius": 5.5,
        "circle-color": "#e0f2fe",
        "circle-stroke-width": 2.2,
        "circle-stroke-color": "#0284c7",
      },
    });
  };

  const clearStoryMarkers = () => {
    for (const marker of activeStoryMarkers) {
      try { marker.remove(); } catch {}
    }
    activeStoryMarkers = [];
  };

  const mountStoryMarkers = (items = []) => {
    clearStoryMarkers();
    if (destroyed || !Array.isArray(items) || !items.length) return;
    for (const item of items) {
      const point = coordinates(item);
      if (!point) continue;
      const el = document.createElement("button");
      el.type = "button";

      if (item.cardStyle === "story-glow") {
        const glowTone = item.glowColor || "cyan";
        const bubblePos = item.bubblePos === "side" ? " is-bubble-side" : "";
        el.className = `ot-glow-pin is-glow-${glowTone}${bubblePos}${item.isCloseFriend ? " is-close-friend" : ""}${item.isSelected ? " is-selected" : ""}${item.isLive ? " is-live" : ""}`;
        el.setAttribute("aria-label", `Open ${item.label || item.authorName || item.placeLabel || "Pin"}`);

        // Optional floating mood/venue pill above or to the side
        if (item.bubbleText || item.bubbleEmoji) {
          const bubble = document.createElement("span");
          bubble.className = "ot-glow-pin-bubble";
          if (item.bubbleAvatarUrl) {
            const bav = document.createElement("span");
            bav.className = "ot-glow-pin-bubble-av";
            const img = document.createElement("img");
            img.src = item.bubbleAvatarUrl;
            img.alt = "";
            bav.appendChild(img);
            bubble.appendChild(bav);
          } else if (item.bubbleEmoji) {
            const em = document.createElement("span");
            em.className = "ot-glow-pin-bubble-em";
            em.textContent = item.bubbleEmoji;
            bubble.appendChild(em);
          }
          if (item.bubbleText) {
            const txt = document.createElement("span");
            txt.className = "ot-glow-pin-bubble-txt";
            txt.textContent = String(item.bubbleText).slice(0, 18);
            bubble.appendChild(txt);
          }
          el.appendChild(bubble);
        }

        const badge = document.createElement("span");
        badge.className = "ot-glow-pin-badge";

        const aura = document.createElement("span");
        aura.className = "ot-glow-pin-aura";
        aura.setAttribute("aria-hidden", "true");

        const ring = document.createElement("span");
        ring.className = "ot-glow-pin-ring";

        const core = document.createElement("span");
        core.className = "ot-glow-pin-core";
        if (item.avatarUrl || item.previewUrl) {
          const img = document.createElement("img");
          img.src = item.avatarUrl || item.previewUrl;
          img.alt = "";
          img.loading = "lazy";
          img.decoding = "async";
          core.appendChild(img);
        } else if (item.iconEmoji) {
          const em = document.createElement("span");
          em.className = "ot-glow-pin-emoji";
          em.textContent = item.iconEmoji;
          core.style.background = item.gradient || "linear-gradient(145deg,#1e293b,#334155)";
          core.appendChild(em);
        } else {
          const init = document.createElement("span");
          init.className = "ot-glow-pin-init";
          core.style.background = item.gradient || "linear-gradient(145deg,#1e293b,#334155)";
          init.textContent = String(item.label || item.authorName || item.placeLabel || "O").trim().charAt(0).toUpperCase();
          core.appendChild(init);
        }
        ring.appendChild(core);
        badge.append(aura, ring);
        el.appendChild(badge);

        const nameText = String(item.label || item.authorName || item.placeLabel || "").trim();
        if (nameText && item.showLabel !== false) {
          const labelEl = document.createElement("span");
          labelEl.className = "ot-glow-pin-name";
          labelEl.textContent = nameText.slice(0, 18);
          el.appendChild(labelEl);
        }
        if (item.statusPill) {
          const stEl = document.createElement("span");
          stEl.className = `ot-glow-pin-status${item.statusPill === "Live" ? " is-live-now" : ""}`;
          stEl.textContent = String(item.statusPill).slice(0, 14);
          el.appendChild(stEl);
        }
      } else if (item.cardStyle === "story-stack") {
        const stackCount = Math.max(1, Number(item.stackCount) || 1);
        el.className = `ot-stack-pin${item.isSelected ? " is-selected" : ""}${item.isCompact ? " is-compact" : ""}`;
        el.setAttribute("aria-label", `Watch ${stackCount} ${stackCount === 1 ? "story" : "stories"} at ${item.label || item.placeLabel || "Place"}`);

        const wrap = document.createElement("span");
        wrap.className = "ot-stack-pin-wrap";

        if (stackCount > 1) {
          const back2 = document.createElement("span");
          back2.className = "ot-stack-edge is-back-2";
          back2.setAttribute("aria-hidden", "true");
          const back1 = document.createElement("span");
          back1.className = "ot-stack-edge is-back-1";
          back1.setAttribute("aria-hidden", "true");
          wrap.append(back2, back1);
        }

        const ring = document.createElement("span");
        ring.className = "ot-stack-pin-ring";

        const thumb = document.createElement("span");
        thumb.className = "ot-stack-pin-thumb";
        if (item.previewUrl) {
          const img = document.createElement("img");
          img.src = item.previewUrl;
          img.alt = "";
          img.loading = "lazy";
          img.decoding = "async";
          thumb.appendChild(img);
        } else {
          const em = document.createElement("span");
          em.className = "ot-glow-pin-emoji";
          em.textContent = item.iconEmoji || "📍";
          thumb.style.background = item.gradient || "linear-gradient(145deg,#1e293b,#334155)";
          thumb.appendChild(em);
        }
        ring.appendChild(thumb);
        wrap.appendChild(ring);

        const countBadge = document.createElement("span");
        countBadge.className = "ot-stack-pin-count";
        countBadge.textContent = String(stackCount);
        wrap.appendChild(countBadge);

        el.appendChild(wrap);

        const nameText = String(item.label || item.placeLabel || "").trim();
        if (nameText && item.showLabel !== false) {
          const labelEl = document.createElement("span");
          labelEl.className = "ot-glow-pin-name";
          labelEl.textContent = nameText.slice(0, 20);
          el.appendChild(labelEl);
        }
      } else if (item.cardStyle === "photo-card") {
        el.className = `ot-map-photo-pin${item.isCloseFriend ? " is-close-friend" : ""}${item.isTaggedPlace ? " is-tagged" : ""}${item.isMine ? " is-mine" : ""}`;
        el.setAttribute("aria-label", `Open ${item.placeLabel || item.authorName || "Place"}`);

        const frame = document.createElement("span");
        frame.className = "ot-map-photo-frame";
        if (item.previewUrl || item.avatarUrl) {
          const img = document.createElement("img");
          img.src = item.previewUrl || item.avatarUrl;
          img.alt = "";
          img.loading = "lazy";
          img.decoding = "async";
          frame.appendChild(img);
        } else {
          const swatch = document.createElement("span");
          swatch.className = "ot-map-photo-swatch";
          swatch.style.background = item.gradient || "linear-gradient(155deg,#1d4ed8,#0ea5e9)";
          swatch.textContent = String(item.placeLabel || item.authorName || "P").trim().slice(0, 1).toUpperCase();
          frame.appendChild(swatch);
        }

        if (item.miniAvatarUrl) {
          const mini = document.createElement("span");
          mini.className = "ot-map-photo-mini-av";
          const miniImg = document.createElement("img");
          miniImg.src = item.miniAvatarUrl;
          miniImg.alt = "";
          mini.appendChild(miniImg);
          frame.appendChild(mini);
        }

        const caption = document.createElement("span");
        caption.className = "ot-map-photo-caption";
        caption.textContent = String(item.placeLabel || item.authorName || "Place").slice(0, 22);
        frame.appendChild(caption);

        const tip = document.createElement("span");
        tip.className = "ot-map-photo-tip";
        tip.setAttribute("aria-hidden", "true");

        el.append(frame, tip);
      } else {
        el.className = `snap-story-pin${item.isLive ? " is-live" : ""}${item.isMine ? " is-mine" : ""}${item.isCloseFriend ? " is-close-friend" : ""}`;
        el.setAttribute("aria-label", `Watch ${item.authorName || item.placeLabel || "Story"}`);

        const halo = document.createElement("span");
        halo.className = "snap-story-pin-heat";
        halo.setAttribute("aria-hidden", "true");

        const ring = document.createElement("span");
        ring.className = "snap-story-pin-ring";

        const inner = document.createElement("span");
        inner.className = "snap-story-pin-avatar";
        if (item.avatarUrl || item.previewUrl) {
          const img = document.createElement("img");
          img.src = item.avatarUrl || item.previewUrl;
          img.alt = "";
          img.loading = "lazy";
          img.decoding = "async";
          inner.appendChild(img);
        } else {
          const span = document.createElement("span");
          span.textContent = String(item.authorName || item.placeLabel || "S").trim().charAt(0).toUpperCase() || "S";
          inner.appendChild(span);
        }
        ring.appendChild(inner);

        const tag = document.createElement("span");
        tag.className = "snap-story-pin-label";
        tag.textContent = String(item.placeLabel || item.authorName || "Story").slice(0, 26);

        el.append(halo, ring, tag);
      }

      el.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        onStorySelect(item);
      });

      const marker = new maplibre.Marker({
        element: el,
        anchor: item.cardStyle === "story-glow" || item.cardStyle === "story-stack" ? "center" : "bottom",
      })
        .setLngLat(point)
        .addTo(map);
      activeStoryMarkers.push(marker);
    }
  };

  const syncUserLocation = (lon, lat, avatarUrl = "", meta = {}) => {
    if (destroyed) return;
    const lng = coordinateNumber(lon);
    const lt = coordinateNumber(lat);
    if (!Number.isFinite(lng) || !Number.isFinite(lt)) {
      userLocationMarker?.remove();
      userLocationMarker = null;
      userLocationKey = "";
      return;
    }
    const vibeEmoji = String(meta?.vibeEmoji || "").trim();
    const vibeLabel = String(meta?.vibeLabel || "").trim();
    const sharing = Boolean(meta?.sharing);
    const stealth = Boolean(meta?.stealth);
    const approxBlur = Boolean(meta?.approximateBlur);
    const nextKey = `${avatarUrl}|${vibeEmoji}|${vibeLabel}|${sharing}|${stealth}|${approxBlur}`;

    if (!userLocationMarker || userLocationKey !== nextKey) {
      userLocationMarker?.remove();
      const el = document.createElement("div");
      el.className = `ot-map-user-gps${sharing ? " is-sharing" : ""}${stealth ? " is-stealth" : ""}${approxBlur ? " is-approx-blur" : ""}`;
      el.setAttribute("aria-label", "Your live location");
      const safeAv = avatarUrl ? String(avatarUrl).replace(/"/g, "&quot;") : "";
      const safeVibe = vibeLabel.replace(/[<>&"]/g, "");
      const vibeHtml = (vibeEmoji || safeVibe)
        ? `<span class="ot-user-vibe-bubble"><span>${vibeEmoji}</span>${safeVibe ? `<span>${safeVibe}</span>` : ""}</span>`
        : "";
      const blurRingHtml = approxBlur ? `<span class="ot-map-user-approx-ring" aria-hidden="true"></span>` : "";
      el.innerHTML = `${blurRingHtml}${vibeHtml}<span class="ot-map-user-gps-pulse" aria-hidden="true"></span><span class="ot-map-user-gps-dot">${safeAv ? `<img src="${safeAv}" alt="" />` : `<span class="ot-user-gps-me">You</span>`}</span>`;
      userLocationMarker = new maplibre.Marker({ element: el, anchor: "center" })
        .setLngLat([lng, lt])
        .addTo(map);
      userLocationKey = nextKey;
    } else {
      userLocationMarker.setLngLat([lng, lt]);
    }
  };

  const pulseWaveAt = (lon, lat, emoji = "👋") => {
    if (destroyed) return;
    const lng = coordinateNumber(lon);
    const lt = coordinateNumber(lat);
    if (!Number.isFinite(lng) || !Number.isFinite(lt)) return;
    const el = document.createElement("div");
    el.className = "ot-map-wave-burst";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<span class="ot-map-wave-ring"></span><span class="ot-map-wave-em">${emoji}</span>`;
    const m = new maplibre.Marker({ element: el, anchor: "center" }).setLngLat([lng, lt]).addTo(map);
    setTimeout(() => {
      try { m.remove(); } catch {}
    }, 1550);
  };

  let settled = false;

  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => fail(new Error("The map is taking too long to load.")), 10000);
    const fail = error => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      map.remove();
      reject(error);
    };
    const onAbort = () => fail(signal.reason instanceof Error ? signal.reason : new Error("The map load was cancelled."));
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });
    map.once("load", () => {
      if (settled || destroyed) return;
      loaded = true;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      attachPlacesLayers();
      syncDragMarker();
      if (Array.isArray(storyMarkers) && storyMarkers.length) {
        mountStoryMarkers(storyMarkers);
      }
      map.addControl(new maplibre.AttributionControl({ compact: true }), "bottom-right");
      map.on("click", `${MAP_SOURCE}-clusters`, event => {
        const cluster = map.queryRenderedFeatures(event.point, { layers: [`${MAP_SOURCE}-clusters`] })[0];
        if (!cluster) return;
        const source = map.getSource(MAP_SOURCE);
        source.getClusterExpansionZoom(cluster.properties.cluster_id).then(zoom => {
          if (!destroyed) map.easeTo({ center: cluster.geometry.coordinates, zoom, duration: 260 });
        }).catch(() => {});
      });
      map.on("click", `${MAP_SOURCE}-points`, event => {
        const feature = map.queryRenderedFeatures(event.point, { layers: [`${MAP_SOURCE}-points`] })[0];
        if (!feature) return;
        const point = feature.geometry.coordinates;
        onSelect({
          id: String(feature.properties.placeId),
          label: String(feature.properties.label),
          source: feature.properties.source === "osm" ? "osm" : "custom",
          category: String(feature.properties.category || ""),
          address: String(feature.properties.address || ""),
          postCount: Number(feature.properties.postCount) || 0,
          lon: point[0],
          lat: point[1],
        });
      });
      if (typeof onMapTap === "function") {
        map.on("click", event => {
          const hits = map.queryRenderedFeatures(event.point, {
            layers: [`${MAP_SOURCE}-clusters`, `${MAP_SOURCE}-points`].filter(id => map.getLayer(id)),
          });
          if (hits.length) return;
          onMapTap({ lon: event.lngLat.lng, lat: event.lngLat.lat });
        });
      }
      if (typeof onZoomChange === "function") {
        map.on("zoomend", () => {
          if (!destroyed) onZoomChange(map.getZoom());
        });
      }
      for (const layerId of [`${MAP_SOURCE}-clusters`, `${MAP_SOURCE}-points`]) {
        map.on("mouseenter", layerId, () => { map.getCanvas().style.cursor = "pointer"; });
        map.on("mouseleave", layerId, () => { map.getCanvas().style.cursor = ""; });
      }
      if (!initialCenter && placesFeatureCollection(places, selectedId).features.length > 1) {
        fitPlaces(map, maplibre, places, selectedId);
      }
      requestAnimationFrame(() => { if (!destroyed) map.resize(); });
      resolve();
    });
    map.on("error", event => {
      if (!loaded && event?.error) fail(new Error("The map could not load. Search and list selection are still available."));
      else if (loaded && event?.error && !basemapErrorReported) {
        basemapErrorReported = true;
        onBasemapError(event.error);
      }
    });
  });

  try {
    await ready;
  } catch (error) {
    if (!destroyed) host.dataset.mapError = "true";
    throw error;
  }

  return {
    update(nextPlaces = [], nextSelectedId = "", { fit = true } = {}) {
      if (destroyed || !map.isStyleLoaded()) return;
      const source = map.getSource(MAP_SOURCE);
      source?.setData(placesFeatureCollection(nextPlaces, nextSelectedId));
      activePlaces = nextPlaces;
      activeId = nextSelectedId;
      syncDragMarker();
      if (fit) fitPlaces(map, maplibre, nextPlaces, nextSelectedId);
    },
    setStoryMarkers(items = []) {
      if (destroyed) return;
      mountStoryMarkers(items);
    },
    setHeatmapPoints(points = []) {
      if (destroyed) return;
      const features = (Array.isArray(points) ? points : [])
        .map(pt => {
          const lng = coordinateNumber(pt?.lon);
          const lt = coordinateNumber(pt?.lat);
          if (!Number.isFinite(lng) || !Number.isFinite(lt)) return null;
          return {
            type: "Feature",
            properties: { weight: Number.isFinite(Number(pt?.weight)) ? Number(pt.weight) : 0.75 },
            geometry: { type: "Point", coordinates: [lng, lt] },
          };
        })
        .filter(Boolean);
      activeHeatmapData = { type: "FeatureCollection", features };
      if (map.isStyleLoaded() && map.getSource("oldtime-story-heat")) {
        map.getSource("oldtime-story-heat").setData(activeHeatmapData);
      }
    },
    setFootsteps(stops = [], visible = false) {
      if (destroyed) return;
      const valid = (Array.isArray(stops) ? stops : [])
        .map(s => {
          const lng = coordinateNumber(s?.lon);
          const lt = coordinateNumber(s?.lat);
          return Number.isFinite(lng) && Number.isFinite(lt) ? [lng, lt] : null;
        })
        .filter(Boolean);
      const lineFc = valid.length >= 2
        ? { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: valid } }] }
        : { type: "FeatureCollection", features: [] };
      const ptsFc = {
        type: "FeatureCollection",
        features: valid.map(coord => ({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: coord } })),
      };
      activeFootstepsData = { line: lineFc, points: ptsFc, visible: Boolean(visible) };
      if (map.isStyleLoaded()) {
        map.getSource("oldtime-footsteps-line")?.setData(lineFc);
        map.getSource("oldtime-footsteps-pts")?.setData(ptsFc);
        const vis = activeFootstepsData.visible ? "visible" : "none";
        for (const id of ["oldtime-footsteps-line-glow", "oldtime-footsteps-line-core", "oldtime-footsteps-pts-halo", "oldtime-footsteps-pts-dot"]) {
          if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", vis);
        }
      }
    },
    setUserLocation(lon, lat, avatarUrl = "", meta = {}) {
      if (destroyed) return;
      syncUserLocation(lon, lat, avatarUrl, meta);
    },
    pulseWaveAt(lon, lat, emoji = "👋") {
      pulseWaveAt(lon, lat, emoji);
    },
    async setTheme(nextTheme = "night", { showBuildings: nextBuildings } = {}) {
      if (destroyed) return;
      currentTheme = nextTheme || "night";
      if (typeof nextBuildings === "boolean") buildingsEnabled = nextBuildings;
      const seq = ++styleSeq;
      try {
        const nextStyle = await openFreeMapProvider.load(currentTheme, { showBuildings: buildingsEnabled });
        if (destroyed || seq !== styleSeq) return;
        map.once("style.load", () => {
          if (destroyed) return;
          attachPlacesLayers();
          syncDragMarker();
        });
        map.setStyle(nextStyle);
      } catch {}
    },
    async set3D(enabled) {
      if (destroyed) return;
      buildingsEnabled = Boolean(enabled);
      try {
        if (buildingsEnabled) {
          map.dragRotate?.enable();
          map.touchZoomRotate?.enableRotation();
        }
        map.easeTo({
          pitch: buildingsEnabled ? 50 : 0,
          bearing: buildingsEnabled ? -14 : 0,
          duration: 420,
        });
      } catch {}
      await this.setTheme(currentTheme, { showBuildings: buildingsEnabled });
    },
    getCenter() {
      if (destroyed) return null;
      const c = map.getCenter();
      return { lon: c.lng, lat: c.lat, zoom: map.getZoom() };
    },
    flyTo(lon, lat, zoom = 13.5) {
      if (destroyed) return;
      const lng = coordinateNumber(lon);
      const lt = coordinateNumber(lat);
      if (!Number.isFinite(lng) || !Number.isFinite(lt)) return;
      map.flyTo({ center: [lng, lt], zoom, duration: 640, essential: true });
    },
    fitPoints(points = [], { padding = 54, maxZoom = 13 } = {}) {
      if (destroyed || !Array.isArray(points) || !points.length) return;
      const valid = points.map(coordinates).filter(Boolean);
      if (!valid.length) return;
      if (valid.length === 1) {
        map.flyTo({ center: valid[0], zoom: Math.max(12.5, maxZoom), duration: 500 });
        return;
      }
      const bounds = new maplibre.LngLatBounds();
      valid.forEach(pt => bounds.extend(pt));
      map.fitBounds(bounds, { padding, maxZoom, duration: 550 });
    },
    resize() { if (!destroyed) map.resize(); },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clearStoryMarkers();
      userLocationMarker?.remove();
      userLocationMarker = null;
      dragMarker?.remove();
      map.remove();
    },
  };
}
