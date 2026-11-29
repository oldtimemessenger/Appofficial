// Worldwide free place search powered by OpenStreetMap Photon + Nominatim (zero cost, no API key)
const cache = new Map();

function normalizePhotonFeature(feature) {
  const props = feature?.properties || {};
  const coords = feature?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lon = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const name = String(props.name || props.street || props.city || props.county || props.state || "").trim();
  if (!name) return null;
  const city = String(props.city || props.town || props.village || props.county || props.state || "").trim();
  const country = String(props.country || "").trim();
  const addressBits = [
    props.housenumber && props.street ? `${props.housenumber} ${props.street}` : props.street,
    city,
    props.state && props.state !== city ? props.state : "",
    country,
  ].filter(Boolean);
  const rawCategory = String(props.osm_value || props.osm_key || props.type || "Place").replace(/_/g, " ");
  const category = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1);
  const osmId = props.osm_id ? `osm:${props.osm_type || "n"}${props.osm_id}` : `osm:${lat.toFixed(4)},${lon.toFixed(4)}`;
  return {
    id: osmId,
    label: name,
    source: "osm",
    category,
    city: [city, props.state && props.state !== city ? props.state : country].filter(Boolean).slice(0, 2).join(", "),
    address: addressBits.join(", ") || name,
    lat,
    lon,
  };
}

function normalizeNominatimItem(item) {
  const lat = Number(item?.lat);
  const lon = Number(item?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const addr = item?.address || {};
  const name = String(item.name || String(item.display_name || "").split(",")[0] || "").trim();
  if (!name) return null;
  const city = String(addr.city || addr.town || addr.village || addr.county || addr.state || "").trim();
  const country = String(addr.country || "").trim();
  const rawCategory = String(item.type || item.class || "Place").replace(/_/g, " ");
  const category = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1);
  return {
    id: item.osm_id ? `osm:${item.osm_type?.[0] || "n"}${item.osm_id}` : `osm:${lat.toFixed(4)},${lon.toFixed(4)}`,
    label: name,
    source: "osm",
    category,
    city: [city, addr.state && addr.state !== city ? addr.state : country].filter(Boolean).slice(0, 2).join(", "),
    address: String(item.display_name || name).trim(),
    lat,
    lon,
  };
}

export async function searchWorldwidePlacesFree(query, coords = null) {
  const q = String(query || "").trim();
  if (q.length < 2 || q.startsWith("#")) return [];
  const bias = coords && Number.isFinite(Number(coords.latitude ?? coords.lat)) && Number.isFinite(Number(coords.longitude ?? coords.lon))
    ? `&lat=${Number(coords.latitude ?? coords.lat).toFixed(2)}&lon=${Number(coords.longitude ?? coords.lon).toFixed(2)}`
    : "";
  const cacheKey = `free:${q.toLowerCase()}${bias}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return hit.places;

  let places = [];
  // 1) Primary free worldwide geocoder: Komoot Photon (OpenStreetMap, fast, CORS-friendly, no key)
  try {
    const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8${bias}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.features)) {
        places = data.features.map(normalizePhotonFeature).filter(Boolean);
      }
    }
  } catch {}

  // 2) Secondary free worldwide geocoder: OpenStreetMap Nominatim
  if (!places.length) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          places = data.map(normalizeNominatimItem).filter(Boolean);
        }
      }
    } catch {}
  }

  const deduped = [];
  const seen = new Set();
  for (const p of places) {
    if (!p?.id || seen.has(p.id)) continue;
    seen.add(p.id);
    deduped.push(p);
  }
  if (cache.size >= 120) cache.delete(cache.keys().next().value);
  cache.set(cacheKey, { places: deduped, expires: Date.now() + 3600_000 });
  return deduped;
}

export async function mappedPlaceSuggestions(query, request, coords = null) {
  const q = String(query || "").trim();
  if (q.length < 3 || q.startsWith("#")) return [];
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.places;

  let places = [];
  if (typeof request === "function") {
    try {
      const result = await request(`/api/places/search?q=${encodeURIComponent(q)}`);
      if (Array.isArray(result?.places) && result.places.length) {
        places = result.places;
      }
    } catch {}
  }
  if (!places.length) {
    places = await searchWorldwidePlacesFree(q, coords);
  }
  if (cache.size >= 100) cache.delete(cache.keys().next().value);
  cache.set(key, { places, expires: Date.now() + 86400000 });
  return places;
}

export function mergePlaceResults(tagged = [], mapped = []) {
  const seen = new Set();
  return [...tagged, ...mapped.map(place => ({ place, postCount: 0, creatorCount: 0, previewReference: null, previewType: null }))]
    .filter(item => item?.place?.id && !seen.has(item.place.id) && seen.add(item.place.id));
}

export function haversineDistanceMiles(lat1, lon1, lat2, lon2) {
  const a1 = Number(lat1), o1 = Number(lon1), a2 = Number(lat2), o2 = Number(lon2);
  if (![a1, o1, a2, o2].every(Number.isFinite)) return null;
  const toRad = deg => (deg * Math.PI) / 180;
  const dLat = toRad(a2 - a1);
  const dLon = toRad(o2 - o1);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a1)) * Math.cos(toRad(a2)) * sinLon * sinLon;
  return 3958.7613 * (2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

export function formatDistanceMiles(miles) {
  if (!Number.isFinite(miles) || miles < 0) return "";
  if (miles < 0.1) return `${Math.max(50, Math.round(miles * 5280 / 50) * 50)} ft`;
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}

export async function reverseGeocodeRealTime(lat, lon) {
  const lt = Number(lat), ln = Number(lon);
  if (!Number.isFinite(lt) || !Number.isFinite(ln)) return null;
  const key = `rev:${lt.toFixed(3)},${ln.toFixed(3)}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;

  let data = null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&addressdetails=1&lat=${lt.toFixed(5)}&lon=${ln.toFixed(5)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      const addr = json?.address || {};
      const city = String(addr.city || addr.town || addr.village || addr.suburb || addr.neighbourhood || addr.county || "").trim();
      const state = String(addr.state || addr.country || "").trim();
      const label = [city, state && state !== city ? state : ""].filter(Boolean).slice(0, 2).join(", ");
      data = {
        label: label || String(json?.display_name || "").split(",").slice(0, 2).join(",").trim() || "Nearby",
        city: city || "Nearby",
        neighborhood: String(addr.neighbourhood || addr.suburb || city || "").trim(),
        address: String(json?.display_name || label || "").trim(),
      };
    }
  } catch {}

  if (!data) {
    try {
      const res = await fetch(`https://photon.komoot.io/reverse?lat=${lt.toFixed(5)}&lon=${ln.toFixed(5)}`);
      if (res.ok) {
        const json = await res.json();
        const props = json?.features?.[0]?.properties || {};
        const city = String(props.city || props.town || props.district || props.county || props.name || "").trim();
        const state = String(props.state || props.country || "").trim();
        const label = [city, state && state !== city ? state : ""].filter(Boolean).slice(0, 2).join(", ");
        data = { label: label || "Nearby", city: city || "Nearby", neighborhood: String(props.district || city || ""), address: label };
      }
    } catch {}
  }

  if (data) cache.set(key, { data, expires: Date.now() + 900_000 });
  return data;
}

const OVERPASS_CATEGORY_FILTERS = {
  all: 'nwr["name"]["amenity"~"cafe|restaurant|bar|pub|fast_food|bakery|cinema|theatre|nightclub|ice_cream"];nwr["name"]["leisure"~"park|garden|stadium|fitness_centre"];nwr["name"]["tourism"~"museum|gallery|viewpoint|attraction"];',
  food: 'nwr["name"]["amenity"~"cafe|restaurant|bakery|fast_food|ice_cream|food_court"];',
  nightlife: 'nwr["name"]["amenity"~"bar|pub|nightclub|cinema|theatre|music_venue"];',
  parks: 'nwr["name"]["leisure"~"park|garden|nature_reserve|beach_resort|playground"];nwr["name"]["tourism"~"viewpoint|attraction"];',
  culture: 'nwr["name"]["tourism"~"museum|gallery|attraction|artwork"];nwr["name"]["amenity"~"library|arts_centre|theatre"];',
};

function classifyOsmCategory(tags = {}) {
  const raw = String(tags.amenity || tags.leisure || tags.tourism || tags.shop || "Place").toLowerCase();
  if (["cafe", "bakery", "ice_cream"].includes(raw)) return { label: "Café", bucket: "food" };
  if (["restaurant", "fast_food", "food_court"].includes(raw)) return { label: "Dining", bucket: "food" };
  if (["bar", "pub", "nightclub", "music_venue"].includes(raw)) return { label: "Nightlife", bucket: "nightlife" };
  if (["park", "garden", "nature_reserve", "viewpoint", "beach_resort"].includes(raw)) return { label: "Parks & Views", bucket: "parks" };
  if (["museum", "gallery", "arts_centre", "theatre", "cinema", "library", "attraction"].includes(raw)) return { label: "Culture", bucket: "culture" };
  const pretty = raw.replace(/_/g, " ");
  return { label: pretty.charAt(0).toUpperCase() + pretty.slice(1), bucket: "all" };
}

export async function discoverNearbyPlacesRealTime({ lat, lon, radiusMeters = 2800, category = "all", limit = 24 } = {}) {
  const lt = Number(lat), ln = Number(lon);
  if (!Number.isFinite(lt) || !Number.isFinite(ln)) return [];
  const cat = OVERPASS_CATEGORY_FILTERS[category] ? category : "all";
  const key = `near:${lt.toFixed(3)},${ln.toFixed(3)}:${cat}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.places;

  let places = [];
  // 1) Live OpenStreetMap Overpass API nearby POI discovery around exact GPS
  try {
    const around = `(around:${Math.min(6000, Math.max(500, radiusMeters))},${lt.toFixed(5)},${ln.toFixed(5)})`;
    const clauses = OVERPASS_CATEGORY_FILTERS[cat]
      .split(";")
      .filter(Boolean)
      .map(stmt => `${stmt}${around};`)
      .join("");
    const query = `[out:json][timeout:6];(${clauses});out center 40;`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const elements = Array.isArray(data?.elements) ? data.elements : [];
      for (const el of elements) {
        const tags = el?.tags || {};
        const name = String(tags.name || "").trim();
        const pLat = Number(el?.lat ?? el?.center?.lat);
        const pLon = Number(el?.lon ?? el?.center?.lon);
        if (!name || !Number.isFinite(pLat) || !Number.isFinite(pLon)) continue;
        const dist = haversineDistanceMiles(lt, ln, pLat, pLon);
        const cls = classifyOsmCategory(tags);
        const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
        const city = String(tags["addr:city"] || tags["addr:suburb"] || "").trim();
        const address = [street, city, tags["addr:state"]].filter(Boolean).join(", ") || `${cls.label} nearby`;
        places.push({
          id: `osm:${(el.type || "n")[0]}${el.id}`,
          label: name,
          source: "osm",
          category: cls.label,
          bucket: cls.bucket,
          city,
          address,
          hours: String(tags.opening_hours || "").trim(),
          website: String(tags.website || tags["contact:website"] || "").trim(),
          phone: String(tags.phone || tags["contact:phone"] || "").trim(),
          lat: pLat,
          lon: pLon,
          distanceMiles: dist,
          distanceLabel: formatDistanceMiles(dist),
          isLiveNearby: true,
        });
      }
    }
  } catch {}

  // 2) Resilient fallback using Photon biased to the user's real-time GPS
  if (!places.length) {
    const terms = cat === "food" ? ["cafe", "restaurant"] : cat === "nightlife" ? ["bar", "club"] : cat === "parks" ? ["park", "garden"] : ["cafe", "park", "restaurant"];
    for (const term of terms) {
      const found = await searchWorldwidePlacesFree(term, { lat: lt, lon: ln });
      for (const p of found) {
        const dist = haversineDistanceMiles(lt, ln, p.lat, p.lon);
        if (dist !== null && dist <= 35) {
          places.push({
            ...p,
            bucket: cat === "all" ? "food" : cat,
            distanceMiles: dist,
            distanceLabel: formatDistanceMiles(dist),
            isLiveNearby: true,
          });
        }
      }
      if (places.length >= limit) break;
    }
  }

  const deduped = [];
  const seenNames = new Set();
  places.sort((a, b) => (a.distanceMiles ?? 999) - (b.distanceMiles ?? 999));
  for (const p of places) {
    const norm = p.label.toLowerCase();
    if (seenNames.has(norm)) continue;
    seenNames.add(norm);
    deduped.push(p);
    if (deduped.length >= limit) break;
  }

  if (deduped.length) {
    if (cache.size >= 140) cache.delete(cache.keys().next().value);
    cache.set(key, { places: deduped, expires: Date.now() + 600_000 });
  }
  return deduped;
}

