import { openFreeMapProvider } from "./sports-vector-style.js";

const MAP_SOURCE = "oldtime-places";
const FALLBACK_CENTER = [-98.5795, 39.8283];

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
    : { center: FALLBACK_CENTER, zoom: 3.2 };
}

function fitPlaces(map, maplibre, places, selectedId) {
  const collection = placesFeatureCollection(places, selectedId);
  const selected = collection.features.find(feature => feature.properties.selected);
  if (selected) {
    map.easeTo({ center: selected.geometry.coordinates, zoom: Math.max(14, map.getZoom()), duration: 250 });
    return;
  }
  if (collection.features.length === 1) {
    map.easeTo({ center: collection.features[0].geometry.coordinates, zoom: 13, duration: 250 });
    return;
  }
  if (collection.features.length > 1) {
    const bounds = new maplibre.LngLatBounds();
    collection.features.forEach(feature => bounds.extend(feature.geometry.coordinates));
    map.fitBounds(bounds, { padding: 42, maxZoom: 12, duration: 250 });
  }
}

export async function mountPlacesMap(host, {
  places = [],
  selectedId = "",
  storyMarkers = [],
  onSelect = () => {},
  onStorySelect = () => {},
  onBasemapError = () => {},
  draggable = false,
  onMove = () => {},
  theme = "snap",
  initialCenter = null,
  initialZoom = null,
  cooperativeGestures = true,
  signal,
} = {}) {
  if (!host) throw new Error("There is no place map container.");
  const [maplibre, style] = await Promise.all([
    withAbort(loadMapLibre(), signal),
    openFreeMapProvider.load(theme || "snap", { signal }),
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
    minZoom: 1.5,
    maxZoom: 19,
    attributionControl: false,
    cooperativeGestures,
    dragRotate: false,
    pitchWithRotate: false,
    fadeDuration: 120,
  });
  let destroyed = false;
  let loaded = false;
  let dragMarker = null;
  let activePlaces = places;
  let activeId = selectedId;
  let activeStoryMarkers = [];
  let userLocationMarker = null;
  let basemapErrorReported = false;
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

      if (item.cardStyle === "photo-card") {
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

      const marker = new maplibre.Marker({ element: el, anchor: "bottom" })
        .setLngLat(point)
        .addTo(map);
      activeStoryMarkers.push(marker);
    }
  };

  const syncUserLocation = (lon, lat, avatarUrl = "") => {
    if (destroyed) return;
    const lng = coordinateNumber(lon);
    const lt = coordinateNumber(lat);
    if (!Number.isFinite(lng) || !Number.isFinite(lt)) {
      userLocationMarker?.remove();
      userLocationMarker = null;
      return;
    }
    if (!userLocationMarker) {
      const el = document.createElement("div");
      el.className = "ot-map-user-gps";
      el.setAttribute("aria-label", "Your live location");
      el.innerHTML = `<span class="ot-map-user-gps-pulse" aria-hidden="true"></span><span class="ot-map-user-gps-dot">${avatarUrl ? `<img src="${String(avatarUrl).replace(/"/g, "&quot;")}" alt="" />` : ""}</span>`;
      userLocationMarker = new maplibre.Marker({ element: el, anchor: "center" })
        .setLngLat([lng, lt])
        .addTo(map);
    } else {
      userLocationMarker.setLngLat([lng, lt]);
    }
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
      map.addSource(MAP_SOURCE, {
        type: "geojson",
        data: placesFeatureCollection(places, selectedId),
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 42,
        clusterProperties: { postCount: ["+", ["get", "postCount"]] },
      });
      /* Snap Map multi-ring heat aura: cyan outer -> Snap yellow mid -> coral core */
      map.addLayer({
        id: `${MAP_SOURCE}-cluster-glow-outer`,
        type: "circle",
        source: MAP_SOURCE,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#00d4ff",
          "circle-radius": ["step", ["get", "point_count"], 38, 8, 46, 20, 56],
          "circle-opacity": 0.28,
          "circle-blur": 0.85,
        },
      });
      map.addLayer({
        id: `${MAP_SOURCE}-cluster-glow`,
        type: "circle",
        source: MAP_SOURCE,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#fffc00",
          "circle-radius": ["step", ["get", "point_count"], 26, 8, 32, 20, 38],
          "circle-opacity": 0.42,
          "circle-blur": 0.55,
        },
      });
      map.addLayer({
        id: `${MAP_SOURCE}-clusters`,
        type: "circle",
        source: MAP_SOURCE,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#fe2c55",
          "circle-radius": ["step", ["get", "point_count"], 17, 8, 21, 20, 26],
          "circle-stroke-width": 3,
          "circle-stroke-color": "#ffffff",
        },
      });
      map.addLayer({
        id: `${MAP_SOURCE}-cluster-count`,
        type: "symbol",
        source: MAP_SOURCE,
        filter: ["has", "point_count"],
        layout: { "text-field": ["to-string", ["get", "postCount"]], "text-size": 12 },
        paint: { "text-color": "#ffffff" },
      });
      map.addLayer({
        id: `${MAP_SOURCE}-point-heat`,
        type: "circle",
        source: MAP_SOURCE,
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": ["case", ["get", "selected"], "#00d4ff", "#fffc00"],
          "circle-radius": ["case", ["get", "selected"], 34, 26],
          "circle-opacity": ["case", ["get", "selected"], 0.34, 0.26],
          "circle-blur": 0.78,
        },
      });
      map.addLayer({
        id: `${MAP_SOURCE}-point-glow`,
        type: "circle",
        source: MAP_SOURCE,
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": ["case", ["get", "selected"], "#fe2c55", "#14c38e"],
          "circle-radius": ["case", ["get", "selected"], 20, 15],
          "circle-opacity": ["case", ["get", "selected"], 0.34, 0.26],
          "circle-blur": 0.55,
        },
      });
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
      map.addImage("oldtime-place-pin", context.getImageData(0, 0, 64, 80), { pixelRatio: 2 });
      map.addLayer({
        id: `${MAP_SOURCE}-points`,
        type: "symbol",
        source: MAP_SOURCE,
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": "oldtime-place-pin",
          "icon-anchor": "bottom",
          "icon-size": ["case", ["get", "selected"], 1.18, 0.88],
          "icon-allow-overlap": true,
          "text-field": ["get", "label"],
          "text-size": 11.5,
          "text-offset": [0, 0.45],
          "text-anchor": "top",
          "text-max-width": 10,
          "text-optional": true,
        },
        paint: {
          "icon-opacity": draggable ? ["case", ["get", "selected"], 0, 1] : 1,
          "text-color": "#111318",
          "text-halo-color": "#ffffff",
          "text-halo-width": 2,
        },
      });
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
          if (!destroyed) map.easeTo({ center: cluster.geometry.coordinates, zoom, duration: 250 });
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
      for (const layer of [`${MAP_SOURCE}-clusters`, `${MAP_SOURCE}-points`]) {
        map.on("mouseenter", layer, () => { map.getCanvas().style.cursor = "pointer"; });
        map.on("mouseleave", layer, () => { map.getCanvas().style.cursor = ""; });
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
    update(nextPlaces = [], nextSelectedId = "") {
      if (destroyed || !map.isStyleLoaded()) return;
      const source = map.getSource(MAP_SOURCE);
      source?.setData(placesFeatureCollection(nextPlaces, nextSelectedId));
      activePlaces = nextPlaces;
      activeId = nextSelectedId;
      syncDragMarker();
      fitPlaces(map, maplibre, nextPlaces, nextSelectedId);
    },
    setStoryMarkers(items = []) {
      if (destroyed) return;
      mountStoryMarkers(items);
    },
    setUserLocation(lon, lat, avatarUrl = "") {
      if (destroyed) return;
      syncUserLocation(lon, lat, avatarUrl);
    },
    flyTo(lon, lat, zoom = 13) {
      if (destroyed) return;
      const lng = coordinateNumber(lon);
      const lt = coordinateNumber(lat);
      if (!Number.isFinite(lng) || !Number.isFinite(lt)) return;
      map.flyTo({ center: [lng, lt], zoom, duration: 650, essential: true });
    },
    fitPoints(points = [], { padding = 54, maxZoom = 12 } = {}) {
      if (destroyed || !Array.isArray(points) || !points.length) return;
      const valid = points.map(coordinates).filter(Boolean);
      if (!valid.length) return;
      if (valid.length === 1) {
        map.flyTo({ center: valid[0], zoom: Math.max(12, maxZoom), duration: 500 });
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
