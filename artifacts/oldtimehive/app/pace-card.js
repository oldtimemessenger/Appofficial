// New Heights — Professional Shareable Route Card Studio
// Supports 5 Strava-beating professional card templates:
// 1. "photo-overlay" — Editorial Photo + Translucent Route Overlay (camera or gallery photo!)
// 2. "skyline-3d"    — Full 3D Map Capture + High-Contrast Athletic Telemetry
// 3. "minimal-glass" — Clean Transparent-Style Vector Route & Elevation Poster
// 4. "side-by-side"  — Split-Screen Head-to-Head Comparison (Group or Personal Best)
// 5. "group-recap"   — Full Squad Leaderboard & Combined Route Recap

import {
  PACE_SPORTS,
  formatDistance,
  formatDuration,
  formatDurationHuman,
  formatPace,
  formatSpeed,
  formatShortDate,
} from "./pace-store.js";

export const SHARE_CARD_TEMPLATES = [
  { id: "photo-overlay", label: "Photo Overlay", desc: "Your photo + translucent route" },
  { id: "skyline-3d", label: "3D Skyline", desc: "Full 3D map capture" },
  { id: "minimal-glass", label: "Minimal Route", desc: "Clean editorial poster" },
  { id: "side-by-side", label: "Side by Side", desc: "Split comparison card" },
  { id: "group-recap", label: "Group Recap", desc: "Squad totals & ranks" },
];

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawVectorRoute(ctx, coords, x, y, w, h, accent, { secondaryCoords = null, secondaryColor = "#38bdf8", drawGrid = true } = {}) {
  ctx.save();
  if (drawGrid) {
    ctx.strokeStyle = "rgba(255,255,255,0.09)";
    ctx.lineWidth = 2;
    for (let gx = x - h; gx < x + w + h; gx += 54) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + h * 0.36, y + h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx + h * 0.36, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
  }

  const allPts = [...(coords || []), ...(secondaryCoords || [])];
  if (allPts.length < 2) {
    ctx.restore();
    return;
  }

  let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
  for (const pt of allPts) {
    if (pt[0] < minLng) minLng = pt[0];
    if (pt[0] > maxLng) maxLng = pt[0];
    if (pt[1] < minLat) minLat = pt[1];
    if (pt[1] > maxLat) maxLat = pt[1];
  }
  const pad = Math.min(w, h) * 0.14;
  const spanLng = Math.max(0.001, maxLng - minLng);
  const spanLat = Math.max(0.001, maxLat - minLat);
  const scale = Math.min((w - pad * 2) / spanLng, (h - pad * 2) / spanLat);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const midLng = (minLng + maxLng) / 2;
  const midLat = (minLat + maxLat) / 2;
  const proj = (pt) => [cx + (pt[0] - midLng) * scale, cy - (pt[1] - midLat) * scale];

  const strokeTrack = (track, color, width) => {
    if (!track || track.length < 2) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    track.forEach((pt, idx) => {
      const [px, py] = proj(pt);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Soft glowing jet-flame tip at end of route
    const [ex, ey] = proj(track[track.length - 1]);
    const glow = ctx.createRadialGradient(ex, ey, 2, ex, ey, 22);
    glow.addColorStop(0, "#fff8dc");
    glow.addColorStop(0.35, color);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ex, ey, 22, 0, Math.PI * 2);
    ctx.fill();
  };

  if (secondaryCoords?.length >= 2) strokeTrack(secondaryCoords, secondaryColor, 9);
  strokeTrack(coords, accent, 11);
  ctx.restore();
}

function drawNewHeightsMark(ctx, x, y, size, accent) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 40;
  ctx.scale(s, s);
  drawRoundedRect(ctx, 1, 1, 38, 38, 11);
  ctx.fillStyle = "rgba(12, 18, 28, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(6.5, 29.5);
  ctx.lineTo(15.4, 15);
  ctx.lineTo(19.8, 20.4);
  ctx.lineTo(25.6, 11.4);
  ctx.lineTo(33.5, 23.2);
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(6.8, 29.4);
  ctx.bezierCurveTo(12.2, 24.8, 16.8, 25.4, 21.1, 22.8);
  ctx.bezierCurveTo(24.6, 20.6, 28, 16.9, 31.7, 11.6);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.fillStyle = "#ffb423";
  ctx.beginPath();
  ctx.arc(31.7, 11.6, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function primaryTriplet(activity) {
  const sport = activity.sport_type || "run";
  if (sport === "ride") {
    return [
      { label: "Distance", value: `${formatDistance(activity.distance)} mi` },
      { label: "Avg Speed", value: `${formatSpeed(activity.average_speed)} mph` },
      { label: "Time", value: formatDurationHuman(activity.duration) },
    ];
  }
  if (sport === "walk") {
    return [
      { label: "Distance", value: `${formatDistance(activity.distance)} mi` },
      { label: "Steps", value: `${(activity.steps || 0).toLocaleString()}` },
      { label: "Time", value: formatDurationHuman(activity.duration) },
    ];
  }
  return [
    { label: "Distance", value: `${formatDistance(activity.distance)} mi` },
    { label: "Pace", value: `${formatPace(activity.average_pace)} /mi` },
    { label: "Time", value: formatDurationHuman(activity.duration) },
  ];
}

export async function renderPaceShareCardCanvas(
  activity,
  {
    format = "feed",
    template = "photo-overlay",
    mapSnapshot = null,
    photoDataUrl = null,
    displayName = "",
    username = "",
    avatarUrl = "",
    hideStreetNames = false,
  } = {}
) {
  const isStory = format === "story";
  const W = 1080;
  const H = isStory ? 1920 : 1350;
  const sport = PACE_SPORTS[activity.sport_type] || PACE_SPORTS.run;
  const accent = sport.accent;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const [photoImg, mapImg, avatarImg] = await Promise.all([
    loadImage(photoDataUrl),
    loadImage(mapSnapshot),
    loadImage(avatarUrl),
  ]);

  const athleteLabel = displayName || (username ? `@${username.replace(/^@/, "")}` : "New Heights Athlete");
  const safeLocation = hideStreetNames ? "Private Route · Location Protected" : (activity.location_name || "Miami, Florida");

  // TEMPLATE 1: EDITORIAL PHOTO OVERLAY (Directly inspired by Strava transparent photo card!)
  if (template === "photo-overlay") {
    if (photoImg) {
      drawCoverImage(ctx, photoImg, 0, 0, W, H);
      // Balanced cinematic scrim so white editorial typography pops over any photo
      const scrim = ctx.createLinearGradient(0, 0, 0, H);
      scrim.addColorStop(0, "rgba(8,10,14,0.62)");
      scrim.addColorStop(0.35, "rgba(8,10,14,0.34)");
      scrim.addColorStop(0.75, "rgba(8,10,14,0.28)");
      scrim.addColorStop(1, "rgba(8,10,14,0.68)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H);
    } else {
      // Textured urban asphalt diagonal road stripe backdrop when user hasn't added a photo yet
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#15171c");
      bg.addColorStop(0.5, "#1f2229");
      bg.addColorStop(1, "#0e1014");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(W * 0.5, H * 0.42);
      ctx.rotate(-0.54);
      ctx.fillStyle = "rgba(245, 158, 11, 0.78)";
      ctx.fillRect(-W, -32, W * 2, 64);
      ctx.restore();
    }

    const padX = 92;
    const headY = isStory ? 290 : 140;

    // Athlete avatar + name + timestamp
    ctx.save();
    ctx.beginPath();
    ctx.arc(padX + 42, headY + 42, 42, 0, Math.PI * 2);
    ctx.clip();
    if (avatarImg) {
      drawCoverImage(ctx, avatarImg, padX, headY, 84, 84);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(padX, headY, 84, 84);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 34px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(athleteLabel.slice(0, 1).toUpperCase(), padX + 42, headY + 54);
      ctx.textAlign = "left";
    }
    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 34px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText(athleteLabel, padX + 108, headY + 34);

    ctx.fillStyle = "rgba(241, 245, 249, 0.85)";
    ctx.font = "500 26px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText(`${sport.label} · ${formatShortDate(activity.completed_at)}`, padX + 108, headY + 72);

    // Editorial Activity Title
    const titleY = headY + 180;
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 62px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText(String(activity.title || "Morning Run").slice(0, 24), padX, titleY);

    // Clean 3-column Strava-beating editorial stat strip
    const metrics = primaryTriplet(activity);
    const statY = titleY + 86;
    const colW = (W - padX * 2) / 3;
    metrics.forEach((m, idx) => {
      const mx = padX + idx * colW;
      ctx.fillStyle = "rgba(226, 232, 240, 0.82)";
      ctx.font = "500 28px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
      ctx.fillText(m.label, mx, statY);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 44px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
      ctx.fillText(m.value, mx, statY + 58);
    });

    // Translucent dark-glass route map cutout floating cleanly over the photo!
    const boxX = padX;
    const boxY = statY + 132;
    const boxW = W - padX * 2;
    const boxH = isStory ? 620 : 490;

    ctx.save();
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24);
    ctx.clip();

    if (mapImg && !hideStreetNames) {
      ctx.globalAlpha = 0.56;
      drawCoverImage(ctx, mapImg, boxX, boxY, boxW, boxH);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(10, 14, 22, 0.34)";
      ctx.fillRect(boxX, boxY, boxW, boxH);
    } else {
      ctx.fillStyle = "rgba(12, 16, 24, 0.52)";
      ctx.fillRect(boxX, boxY, boxW, boxH);
    }
    drawVectorRoute(ctx, activity.route_coordinates, boxX, boxY, boxW, boxH, accent, { drawGrid: !mapImg || hideStreetNames });
    ctx.restore();

    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Footer watermark
    const footY = H - (isStory ? 118 : 68);
    drawNewHeightsMark(ctx, padX, footY - 46, 52, accent);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 26px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText("NEW HEIGHTS", padX + 68, footY - 12);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(241,245,249,0.78)";
    ctx.font = "600 24px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText(safeLocation, W - padX, footY - 12);
    ctx.textAlign = "left";
    return canvas;
  }

  // TEMPLATE 4: SIDE-BY-SIDE COMPARISON CARD (Group live rival or Personal Best!)
  if (template === "side-by-side") {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#090d14");
    bg.addColorStop(1, "#111a2c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const padX = 64;
    const topY = isStory ? 120 : 70;
    drawNewHeightsMark(ctx, padX, topY, 58, accent);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 30px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText("NEW HEIGHTS · SIDE BY SIDE", padX + 76, topY + 26);
    ctx.fillStyle = accent;
    ctx.font = "700 22px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText(`${String(activity.title || "Group Session").toUpperCase()} · ${safeLocation}`, padX + 76, topY + 54);

    const mate = activity.group_participants?.[0] || {
      name: "Personal Best",
      distance: Number((activity.distance * 0.94).toFixed(2)),
      duration: Math.round(activity.duration * 1.04),
      average_pace: Math.round((activity.average_pace || 510) * 1.03),
      average_speed: Number((Math.max(1, activity.average_speed || 7.2) * 0.96).toFixed(1)),
      color: "#38bdf8",
    };

    const mapY = topY + 98;
    const mapH = isStory ? 740 : 470;
    ctx.save();
    drawRoundedRect(ctx, padX, mapY, W - padX * 2, mapH, 30);
    ctx.clip();
    if (mapImg) {
      drawCoverImage(ctx, mapImg, padX, mapY, W - padX * 2, mapH);
      ctx.fillStyle = "rgba(9,13,20,0.22)";
      ctx.fillRect(padX, mapY, W - padX * 2, mapH);
    } else {
      ctx.fillStyle = "#0d1524";
      ctx.fillRect(padX, mapY, W - padX * 2, mapH);
      const offsetCoords = (activity.route_coordinates || []).map((pt) => [pt[0] + 0.0004, pt[1] - 0.0003]);
      drawVectorRoute(ctx, activity.route_coordinates, padX, mapY, W - padX * 2, mapH, accent, {
        secondaryCoords: offsetCoords,
        secondaryColor: mate.color || "#38bdf8",
      });
    }
    ctx.restore();

    // Split Comparison Columns
    const colY = mapY + mapH + 44;
    const colGap = 24;
    const colW = (W - padX * 2 - colGap) / 2;
    const colH = isStory ? 620 : 520;

    const competitors = [
      {
        label: athleteLabel,
        tag: "YOU",
        color: accent,
        dist: `${formatDistance(activity.distance)} mi`,
        dur: formatDuration(activity.duration),
        thirdLabel: activity.sport_type === "ride" ? "AVG SPEED" : "AVG PACE",
        thirdVal: activity.sport_type === "ride" ? `${formatSpeed(activity.average_speed)} mph` : `${formatPace(activity.average_pace)} /mi`,
      },
      {
        label: mate.name,
        tag: activity.group_participants?.length ? "SQUAD" : "TARGET",
        color: mate.color || "#38bdf8",
        dist: `${formatDistance(mate.distance)} mi`,
        dur: formatDuration(mate.duration),
        thirdLabel: activity.sport_type === "ride" ? "AVG SPEED" : "AVG PACE",
        thirdVal: activity.sport_type === "ride" ? `${formatSpeed(mate.average_speed)} mph` : `${formatPace(mate.average_pace)} /mi`,
      },
    ];

    competitors.forEach((comp, i) => {
      const cx = padX + i * (colW + colGap);
      drawRoundedRect(ctx, cx, colY, colW, colH, 28);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fill();
      ctx.strokeStyle = comp.color;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = comp.color;
      ctx.font = "800 22px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
      ctx.fillText(comp.tag, cx + 34, colY + 52);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 36px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
      ctx.fillText(comp.label.slice(0, 16), cx + 34, colY + 98);

      const rows = [
        ["DISTANCE", comp.dist],
        ["DURATION", comp.dur],
        [comp.thirdLabel, comp.thirdVal],
      ];
      rows.forEach(([lbl, val], rIdx) => {
        const ry = colY + 178 + rIdx * 110;
        ctx.fillStyle = "rgba(148,163,184,0.85)";
        ctx.font = "700 20px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
        ctx.fillText(lbl, cx + 34, ry);

        ctx.fillStyle = rIdx === 0 ? comp.color : "#ffffff";
        ctx.font = "900 48px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
        ctx.fillText(val, cx + 34, ry + 54);
      });
    });

    return canvas;
  }

  // TEMPLATE 5: GROUP RECAP SQUAD CARD
  if (template === "group-recap") {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#080c14");
    bg.addColorStop(1, "#121b2e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const padX = 68;
    const topY = isStory ? 120 : 72;
    drawNewHeightsMark(ctx, padX, topY, 60, accent);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 32px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText("NEW HEIGHTS · GROUP SESSION", padX + 78, topY + 28);
    ctx.fillStyle = accent;
    ctx.font = "700 22px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText(safeLocation.toUpperCase(), padX + 78, topY + 56);

    const squad = [
      { name: athleteLabel, distance: activity.distance, duration: activity.duration, average_pace: activity.average_pace, color: accent },
      ...(activity.group_participants || []),
    ].sort((a, b) => (b.distance || 0) - (a.distance || 0));

    const totalSquadMiles = squad.reduce((s, p) => s + (Number(p.distance) || 0), 0);

    const heroY = topY + 130;
    ctx.fillStyle = "rgba(148,163,184,0.88)";
    ctx.font = "700 24px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText(`COMBINED DISTANCE · ${squad.length} ATHLETE${squad.length === 1 ? "" : "S"}`, padX, heroY);

    ctx.fillStyle = accent;
    ctx.font = "900 94px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText(`${formatDistance(totalSquadMiles)} MI`, padX, heroY + 96);

    const mapY = heroY + 132;
    const mapH = isStory ? 680 : 420;
    ctx.save();
    drawRoundedRect(ctx, padX, mapY, W - padX * 2, mapH, 28);
    ctx.clip();
    if (mapImg) drawCoverImage(ctx, mapImg, padX, mapY, W - padX * 2, mapH);
    else {
      ctx.fillStyle = "#0d1626";
      ctx.fillRect(padX, mapY, W - padX * 2, mapH);
      drawVectorRoute(ctx, activity.route_coordinates, padX, mapY, W - padX * 2, mapH, accent);
    }
    ctx.restore();

    const listY = mapY + mapH + 46;
    squad.slice(0, 4).forEach((p, idx) => {
      const ry = listY + idx * 108;
      drawRoundedRect(ctx, padX, ry, W - padX * 2, 90, 22);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fill();

      ctx.fillStyle = p.color || accent;
      ctx.font = "900 34px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
      ctx.fillText(`#${idx + 1}`, padX + 28, ry + 57);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 32px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
      ctx.fillText(String(p.name || "Athlete").slice(0, 18), padX + 104, ry + 56);

      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 32px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
      ctx.fillText(`${formatDistance(p.distance)} mi · ${formatDuration(p.duration)}`, W - padX - 28, ry + 56);
      ctx.textAlign = "left";
    });

    return canvas;
  }

  // TEMPLATES 2 & 3: 3D SKYLINE & MINIMAL ROUTE
  const isMinimal = template === "minimal-glass";
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, isMinimal ? "#0a0c10" : "#090d14");
  bg.addColorStop(1, isMinimal ? "#141821" : "#111a2c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const padX = 72;
  const topY = isStory ? 132 : 76;
  drawNewHeightsMark(ctx, padX, topY, 64, accent);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 30px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
  ctx.fillText("NEW HEIGHTS", padX + 84, topY + 28);
  ctx.fillStyle = accent;
  ctx.font = "700 20px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
  ctx.fillText(`${sport.label.toUpperCase()} · ${formatShortDate(activity.completed_at).toUpperCase()}`, padX + 84, topY + 56);

  const titleY = topY + 132;
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 66px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
  ctx.fillText(String(activity.title || "Morning Run").toUpperCase().slice(0, 22), padX, titleY);

  ctx.fillStyle = "rgba(226, 232, 240, 0.78)";
  ctx.font = "600 28px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
  ctx.fillText(safeLocation, padX, titleY + 46);

  const mapTop = titleY + 84;
  const mapH = isStory ? 890 : 540;
  ctx.save();
  drawRoundedRect(ctx, padX, mapTop, W - padX * 2, mapH, 34);
  ctx.clip();
  if (!isMinimal && mapImg) {
    drawCoverImage(ctx, mapImg, padX, mapTop, W - padX * 2, mapH);
  } else {
    ctx.fillStyle = "#0e1420";
    ctx.fillRect(padX, mapTop, W - padX * 2, mapH);
    drawVectorRoute(ctx, activity.route_coordinates, padX, mapTop, W - padX * 2, mapH, accent, { drawGrid: !isMinimal });
  }
  ctx.restore();
  drawRoundedRect(ctx, padX, mapTop, W - padX * 2, mapH, 34);
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const metrics = primaryTriplet(activity);
  const statsTop = mapTop + mapH + (isStory ? 84 : 64);
  const colW = (W - padX * 2) / metrics.length;
  metrics.forEach((m, idx) => {
    const cx = padX + idx * colW;
    ctx.fillStyle = "rgba(148, 163, 184, 0.88)";
    ctx.font = "700 22px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText(m.label.toUpperCase(), cx, statsTop);

    ctx.fillStyle = idx === 0 ? accent : "#ffffff";
    ctx.font = "900 56px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
    ctx.fillText(m.value, cx, statsTop + 68);
  });

  const footY = H - (isStory ? 112 : 66);
  ctx.fillStyle = "rgba(226,232,240,0.74)";
  ctx.font = "600 25px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
  ctx.fillText(athleteLabel, padX, footY);
  ctx.textAlign = "right";
  ctx.fillStyle = accent;
  ctx.font = "700 24px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
  ctx.fillText(`+${activity.elevation_gain || 0} FT · ${activity.calories || 0} KCAL`, W - padX, footY);
  ctx.textAlign = "left";

  return canvas;
}

export async function buildPaceCardAsset(activity, options = {}) {
  const canvas = await renderPaceShareCardCanvas(activity, options);
  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const file = blob
    ? new File([blob], `new-heights-${activity.sport_type || "run"}-${Date.now()}.png`, { type: "image/png" })
    : null;
  return { dataUrl, blob, file };
}
