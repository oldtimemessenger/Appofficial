// ============================================================================
// Oldtime Avatar Studio — Real-Time 3D PBR Avatar & Shazam-Inspired Studio Stage
// Built with Three.js: RoomEnvironment, ACESFilmicToneMapping, PBR skin/fabric,
// all 31 sculpted 3D men & women hairstyles, 120 outfits, 360° turntable orbit,
// software-WebGL pacing guard, and high-res 3D portrait snapshot capture.
// ============================================================================

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  DEFAULT_AVATAR_CONFIG,
  STUDIO_BACKDROPS,
  AVATAR_STICKER_MOODS,
  findSkinTone,
} from "./avatar-catalog.js";

// Detect software WebGL once (only adjusts rendering cost, never scene content)
const IS_SOFTWARE_GL = (() => {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

// Reusable scratch math objects (zero GC inside animation loop)
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();

function clamp(v, lo, hi) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : (lo + hi) / 2;
}

function normalizeConfig(raw = {}) {
  return { ...DEFAULT_AVATAR_CONFIG, ...(raw && typeof raw === "object" ? raw : {}) };
}

function getBackdropSpec(id) {
  return STUDIO_BACKDROPS.find(b => b.id === id) || STUDIO_BACKDROPS[0];
}

// ============================================================================
// Procedural PBR Textures (Zero External 404s, SRGBColorSpace + Anisotropy)
// ============================================================================
function makeSkinTextures(skin, cfg, maxAniso) {
  // 1. Albedo facial & skin texture with subtle melanin depth, blush, freckles
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createRadialGradient(256, 224, 30, 256, 256, 300);
  grad.addColorStop(0, skin.hi);
  grad.addColorStop(0.55, skin.base);
  grad.addColorStop(1, skin.shadow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic skin pore grain
  ctx.fillStyle = "rgba(0,0,0,0.028)";
  for (let i = 0; i < 1600; i++) {
    const x = ((i * 73) % 512);
    const y = ((i * 197 + Math.floor(i / 7) * 19) % 512);
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  // Soft cheek blush mapped near front face UV region (u ~ 0.5, v ~ 0.54)
  const blushAlpha = (clamp(cfg.blush, 0, 100) / 100) * 0.32;
  if (blushAlpha > 0.02) {
    for (const cx of [214, 298]) {
      const bg = ctx.createRadialGradient(cx, 286, 4, cx, 286, 34);
      bg.addColorStop(0, `rgba(232, 96, 118, ${blushAlpha.toFixed(3)})`);
      bg.addColorStop(1, "rgba(232, 96, 118, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx, 286, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Optional sun freckles across nose bridge & cheeks
  if (cfg.freckles) {
    ctx.fillStyle = skin.shadow;
    ctx.globalAlpha = 0.55;
    const pts = [
      [226, 276], [234, 282], [242, 278], [248, 273], [256, 275],
      [264, 273], [270, 278], [278, 282], [286, 276], [230, 288], [282, 288],
    ];
    for (const [fx, fy] of pts) {
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const colorMap = new THREE.CanvasTexture(c);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAniso;

  // 2. Micro-pore bump map (linear data space)
  const bc = document.createElement("canvas");
  bc.width = 256;
  bc.height = 256;
  const bctx = bc.getContext("2d");
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 53) % 256;
    const y = (i * 131 + (i >> 4) * 11) % 256;
    bctx.fillStyle = i % 2 === 0 ? "#8e8e8e" : "#727272";
    bctx.fillRect(x, y, 2, 2);
  }
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);

  return { colorMap, bumpMap };
}

function makeIrisTexture(eyeHex, maxAniso) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  // Sclera base with warm realistic corner tint
  ctx.fillStyle = "#f7f5f2";
  ctx.fillRect(0, 0, 256, 256);
  const edgeTint = ctx.createRadialGradient(128, 128, 52, 128, 128, 130);
  edgeTint.addColorStop(0, "rgba(255,255,255,0)");
  edgeTint.addColorStop(1, "rgba(218,176,170,0.45)");
  ctx.fillStyle = edgeTint;
  ctx.fillRect(0, 0, 256, 256);

  // Dark limbal ring
  ctx.fillStyle = "#141016";
  ctx.beginPath();
  ctx.arc(128, 128, 54, 0, Math.PI * 2);
  ctx.fill();

  // Rich iris gradient
  const ig = ctx.createRadialGradient(128, 128, 18, 128, 128, 50);
  ig.addColorStop(0, "#120e12");
  ig.addColorStop(0.42, eyeHex || "#4b2e19");
  ig.addColorStop(0.86, eyeHex || "#4b2e19");
  ig.addColorStop(1, "#120e12");
  ctx.fillStyle = ig;
  ctx.beginPath();
  ctx.arc(128, 128, 50, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris fibers for lifelike depth
  ctx.save();
  ctx.translate(128, 128);
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.24)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
    ctx.lineTo(Math.cos(a) * 47, Math.sin(a) * 47);
    ctx.stroke();
  }
  ctx.restore();

  // Deep pupil
  ctx.fillStyle = "#08070a";
  ctx.beginPath();
  ctx.arc(128, 128, 22, 0, Math.PI * 2);
  ctx.fill();

  // Crisp studio softbox catchlights
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.beginPath();
  ctx.ellipse(113, 112, 9, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.arc(142, 140, 4, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeHairTextureMap(hairColor, hairTexture, maxAniso) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const base = new THREE.Color(hairColor || "#1a181e");
  const dark = base.clone().multiplyScalar(0.62);
  const hi = base.clone().lerp(new THREE.Color("#ffffff"), 0.24);

  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, 256, 256);

  if (hairTexture === "coily") {
    for (let y = 0; y < 256; y += 7) {
      for (let x = 0; x < 256; x += 7) {
        ctx.strokeStyle = (x + y) % 14 === 0 ? `#${hi.getHexString()}` : `#${dark.getHexString()}`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x + ((y % 14) ? 3 : 0), y, 3.2, 0, Math.PI * 1.5);
        ctx.stroke();
      }
    }
  } else if (hairTexture === "curly") {
    for (let y = 0; y < 256; y += 12) {
      for (let x = 0; x < 256; x += 12) {
        ctx.strokeStyle = (x + y) % 24 === 0 ? `#${hi.getHexString()}` : `#${dark.getHexString()}`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0.2, Math.PI * 1.6);
        ctx.stroke();
      }
    }
  } else if (hairTexture === "wavy") {
    for (let x = 0; x < 256; x += 6) {
      ctx.strokeStyle = x % 12 === 0 ? `#${hi.getHexString()}` : `#${dark.getHexString()}`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let y = 0; y <= 256; y += 8) {
        const wx = x + Math.sin(y * 0.11) * 4;
        if (y === 0) ctx.moveTo(wx, y);
        else ctx.lineTo(wx, y);
      }
      ctx.stroke();
    }
  } else if (hairTexture === "braided") {
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = `#${dark.getHexString()}`;
      ctx.fillRect(x, 0, 2, 256);
      for (let y = 0; y < 256; y += 12) {
        ctx.strokeStyle = `#${hi.getHexString()}`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x + 2, y);
        ctx.lineTo(x + 14, y + 6);
        ctx.moveTo(x + 14, y + 6);
        ctx.lineTo(x + 2, y + 12);
        ctx.stroke();
      }
    }
  } else {
    // Straight silky strands
    for (let x = 0; x < 256; x += 3) {
      ctx.strokeStyle = x % 9 === 0 ? `#${hi.getHexString()}` : `#${dark.getHexString()}`;
      ctx.globalAlpha = x % 9 === 0 ? 0.42 : 0.35;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = maxAniso;
  return map;
}

function makeWaves360Texture(hairColor, maxAniso) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  const base = new THREE.Color(hairColor || "#16161b");
  const hi = base.clone().lerp(new THREE.Color("#ffffff"), 0.28);
  const dark = base.clone().multiplyScalar(0.5);

  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, 512, 512);

  // Concentric brushed 360 wave ripples
  for (let y = 0; y < 512; y += 14) {
    ctx.strokeStyle = `#${hi.getHexString()}`;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const wy = y + Math.sin(x * 0.065) * 4.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();

    ctx.strokeStyle = `#${dark.getHexString()}`;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const wy = y + 6 + Math.sin(x * 0.065) * 4.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeFabricTexture(baseHex, accentHex, pattern, styleType, maxAniso) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex || "#6d28d9";
  ctx.fillRect(0, 0, 256, 256);

  // Subtle fabric weave
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 256, 1);
  }
  if (styleType === "denim") {
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1.2;
    for (let i = -256; i < 512; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
    }
  } else if (styleType === "flannel" || pattern === "plaid") {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    for (let i = 0; i < 256; i += 44) {
      ctx.fillRect(i, 0, 14, 256);
      ctx.fillRect(0, i, 256, 14);
    }
    ctx.fillStyle = accentHex || "#f8fafc";
    ctx.globalAlpha = 0.28;
    for (let i = 20; i < 256; i += 44) {
      ctx.fillRect(i, 0, 4, 256);
      ctx.fillRect(0, i, 256, 4);
    }
    ctx.globalAlpha = 1;
  } else if (pattern === "stripe") {
    ctx.fillStyle = accentHex || "#ffffff";
    ctx.fillRect(0, 112, 256, 14);
    ctx.fillRect(0, 138, 256, 10);
  } else if (pattern === "checker") {
    ctx.fillStyle = accentHex || "#ffffff";
    ctx.globalAlpha = 0.22;
    for (let y = 0; y < 256; y += 24) {
      for (let x = 0; x < 256; x += 24) {
        if (((x / 24) + (y / 24)) % 2 === 0) ctx.fillRect(x, y, 24, 24);
      }
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeFloorSonarTexture(ringHex, floorHex) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  const bg = ctx.createRadialGradient(256, 256, 10, 256, 256, 256);
  bg.addColorStop(0, "rgba(0,0,0,0.48)");
  bg.addColorStop(0.28, "rgba(0,0,0,0.22)");
  bg.addColorStop(0.6, "rgba(0,0,0,0.06)");
  bg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = floorHex || "#071842";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Shazam-inspired concentric luminous studio rings on the floor
  const radii = [92, 138, 186, 232];
  radii.forEach((r, idx) => {
    ctx.strokeStyle = ringHex || "#38bdf8";
    ctx.globalAlpha = 0.28 - idx * 0.055;
    ctx.lineWidth = idx === 0 ? 3 : 1.8;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// Sculpted 3D Head Geometry (Live Morphs: Face Width, Cheeks, Jaw, Chin)
// ============================================================================
function buildSculptedHeadGeometry(cfg) {
  const geo = new THREE.SphereGeometry(0.132, 40, 32);
  const pos = geo.attributes.position;

  const fw = (clamp(cfg.faceWidth, 0, 100) - 50) / 50; // -1..1
  const cheek = (clamp(cfg.cheekFullness, 0, 100) - 50) / 50;
  const jaw = (clamp(cfg.jawSize, 0, 100) - 50) / 50;
  const chin = (clamp(cfg.chinSize, 0, 100) - 50) / 50;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Elongate head slightly vertically for natural human proportions
    y *= 1.18;
    z *= 1.04;

    // Overall face width
    x *= 0.94 + fw * 0.1;

    // Upper cranium fullness
    if (y > 0.03) {
      const t = Math.min(1, (y - 0.03) / 0.12);
      z *= 1 + t * 0.04;
    }

    // Brow ridge & gentle orbital eye sockets
    if (z > 0.04 && y > -0.01 && y < 0.045) {
      const eyeDist = Math.min(Math.abs(x - 0.042), Math.abs(x + 0.042));
      if (eyeDist < 0.032) {
        const dent = (1 - eyeDist / 0.032) * Math.cos(((y - 0.015) / 0.03) * Math.PI * 0.5);
        z -= Math.max(0, dent) * 0.014;
      }
    }

    // Cheekbones sculpting
    if (y < 0.01 && y > -0.065 && z > 0) {
      const ck = Math.exp(-Math.pow((y + 0.024) / 0.032, 2));
      x *= 1 + ck * (0.04 + cheek * 0.09);
      z += ck * (0.005 + cheek * 0.006);
    }

    // Lower jaw & chin tapering
    if (y < -0.02) {
      const t = Math.min(1, (-0.02 - y) / 0.14);
      const jawTaper = (0.86 + jaw * 0.16);
      x *= THREE.MathUtils.lerp(1, jawTaper, t * t);
      if (z > 0) {
        z *= THREE.MathUtils.lerp(1, 0.88 + chin * 0.12, t);
      }
      if (y < -0.1) {
        y -= (chin * 0.014) * ((y + 0.1) / -0.06);
      }
    }

    // Subtle back-of-skull curve
    if (z < -0.02 && y < -0.02) {
      z *= 0.94;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// All 31 Sculpted 3D Hairstyles (Every Men's & Women's Cut Accurately Built!)
// ============================================================================
function build3DHairGroup(cfg, hairMat, fadeMat, goldMat, bandMat) {
  const g = new THREE.Group();
  const s = cfg.hairstyle || "taper-curls";
  if (s === "bald") return g;

  const fw = 0.96 + ((clamp(cfg.faceWidth, 0, 100) - 50) / 50) * 0.08;
  g.scale.set(fw, 1, 1);

  const addTube = (pts, radius, mat = hairMat, tubularSegs = 16, radialSegs = 8) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    g.add(m);
    return m;
  };

  // Helper: Clean barber faded scalp cap (for fades, tapers, waves, curls, locs)
  const addScalpCap = (radius = 0.133, phiStart = 0, thetaEnd = Math.PI * 0.56, mat = hairMat, yOff = 0.008) => {
    const capGeo = new THREE.SphereGeometry(radius, 32, 20, phiStart, Math.PI * 2, 0, thetaEnd);
    capGeo.scale(0.95, 1.15, 1.05);
    const cap = new THREE.Mesh(capGeo, mat);
    cap.position.set(0, yOff, -0.006);
    cap.rotation.x = -0.18;
    cap.castShadow = true;
    g.add(cap);
    return cap;
  };

  // Helper: Low tapered temple & nape fade layer
  const addFadeBase = (thetaEnd = Math.PI * 0.64) => {
    addScalpCap(0.1325, 0, thetaEnd, fadeMat, 0.005);
  };

  // Helper: Dense sculpted 3D curl cluster field (for taper-curls, burst-fade, afro)
  const addCurlTufts = (centers, minR = 0.022, maxR = 0.032) => {
    const baseGeo = new THREE.IcosahedronGeometry(1, 2);
    const inst = new THREE.InstancedMesh(baseGeo, hairMat, centers.length);
    inst.castShadow = true;
    const dummy = new THREE.Object3D();
    centers.forEach(([x, y, z, sMul = 1], idx) => {
      const r = (minR + ((idx * 37) % 10) / 10 * (maxR - minR)) * sMul;
      dummy.position.set(x, y, z);
      dummy.rotation.set(idx * 0.7, idx * 1.1, idx * 0.4);
      dummy.scale.set(r * 1.08, r * 0.94, r * 1.04);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  };

  // 1. SKIN FADE BUZZ
  if (s === "buzz") {
    addFadeBase(Math.PI * 0.58);
    addScalpCap(0.1355, 0, Math.PI * 0.45, hairMat, 0.011);
    return g;
  }

  // 2. LOW TAPER FADE
  if (s === "low-taper") {
    addFadeBase(Math.PI * 0.66);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.141, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.48), hairMat);
    crown.scale.set(0.95, 1.12, 1.05);
    crown.position.set(0, 0.016, -0.004);
    crown.rotation.x = -0.14;
    crown.castShadow = true;
    g.add(crown);
    return g;
  }

  // 3. 360 WAVES (Custom brushed concentric wave material + crisp edge-up!)
  if (s === "waves") {
    addFadeBase(Math.PI * 0.62);
    const waveMat = hairMat.clone();
    waveMat.map = makeWaves360Texture(cfg.hairColor, 4);
    waveMat.roughness = 0.42;
    waveMat.clearcoat = 0.25;
    waveMat.needsUpdate = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1365, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.52), waveMat);
    cap.scale.set(0.96, 1.14, 1.05);
    cap.position.set(0, 0.01, -0.005);
    cap.rotation.x = -0.16;
    cap.castShadow = true;
    g.add(cap);
    return g;
  }

  // 4. HIGH-TOP FADE (Sculpted tall sponge flat-top + sharp faded sides)
  if (s === "high-top") {
    addFadeBase(Math.PI * 0.56);
    const topGeo = new THREE.CylinderGeometry(0.106, 0.114, 0.115, 28, 6);
    // Subtle rounded bevel on top edge
    const p = topGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const x = p.getX(i);
      const z = p.getZ(i);
      if (y > 0.03) {
        const t = (y - 0.03) / 0.03;
        p.setX(i, x * (1 - t * 0.06));
        p.setZ(i, z * (1.06 - t * 0.06));
      } else {
        p.setZ(i, z * 1.06);
      }
    }
    topGeo.computeVertexNormals();
    const flatTop = new THREE.Mesh(topGeo, hairMat);
    flatTop.position.set(0, 0.145, -0.005);
    flatTop.castShadow = true;
    g.add(flatTop);
    // Sponge-twist texture bumps on top surface
    const pts = [];
    for (let ring = 0; ring < 3; ring++) {
      const r = ring * 0.036;
      const count = ring === 0 ? 1 : ring * 7;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        pts.push([Math.cos(a) * r, 0.198 + (ring === 0 ? 0.004 : 0), Math.sin(a) * r - 0.005, 0.72]);
      }
    }
    addCurlTufts(pts, 0.018, 0.025);
    return g;
  }

  // 5. TAPER CURLS (Full volumetric curly sponge crown + clean temple fade)
  if (s === "taper-curls") {
    addFadeBase(Math.PI * 0.6);
    addScalpCap(0.138, 0, Math.PI * 0.44, hairMat, 0.015);
    const pts = [];
    for (let row = 0; row < 5; row++) {
      const phi = 0.18 + row * 0.24;
      const count = row === 0 ? 4 : 8 + row * 3;
      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2 + row * 0.4;
        const r = 0.134 + (row < 3 ? 0.018 : 0.006);
        const x = Math.sin(phi) * Math.cos(theta) * r * 0.92;
        const y = Math.cos(phi) * r * 1.12 + 0.022;
        const z = Math.sin(phi) * Math.sin(theta) * r * 1.04 - 0.005;
        if (y > 0.068 || z < 0.03) pts.push([x, y, z, 1.05]);
      }
    }
    addCurlTufts(pts, 0.023, 0.033);
    return g;
  }

  // 6. BURST FADE (Sculpted mohawk curls crown-to-nape + curved ear fade)
  if (s === "burst-fade") {
    addFadeBase(Math.PI * 0.52);
    const pts = [];
    for (let t = 0; t <= 12; t++) {
      const frac = t / 12; // 0 = front hairline, 1 = lower nape
      const angle = -0.35 + frac * 2.15;
      const rad = 0.145 + (frac < 0.5 ? 0.022 : 0.01);
      const cy = Math.cos(angle) * rad * 1.08 + 0.012;
      const cz = Math.sin(angle) * rad * 1.05 - 0.005;
      const width = frac < 0.7 ? 0.056 : 0.042;
      pts.push([0, cy, -cz, 1.12]);
      pts.push([-width, cy - 0.006, -cz, 0.92]);
      pts.push([width, cy - 0.006, -cz, 0.92]);
    }
    addCurlTufts(pts, 0.022, 0.031);
    return g;
  }

  // 7. TWO-STRAND TWISTS (Hanging sculpted 3D twists + tapered sides)
  if (s === "twists") {
    addFadeBase(Math.PI * 0.56);
    addScalpCap(0.136, 0, Math.PI * 0.42, hairMat, 0.012);
    const count = 24;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const ring = i % 3;
      const r0 = 0.03 + ring * 0.036;
      const sx = Math.cos(a) * r0;
      const sz = Math.sin(a) * r0 - 0.008;
      const dirX = Math.cos(a);
      const dirZ = Math.sin(a);
      const drop = dirZ > 0.25 ? 0.075 : 0.11;
      addTube([
        [sx, 0.148 - ring * 0.006, sz],
        [sx + dirX * 0.055, 0.125, sz + dirZ * 0.055],
        [sx + dirX * 0.095, 0.125 - drop, sz + dirZ * 0.088],
      ], 0.0125, hairMat, 12, 7);
    }
    return g;
  }

  // 8. RAZOR SIDE PART (Combed swept volume + visible razor part line + fade)
  if (s === "side-part") {
    addFadeBase(Math.PI * 0.62);
    // Main combed sweep body
    const sweepGeo = new THREE.SphereGeometry(0.142, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.46);
    sweepGeo.scale(0.96, 1.08, 1.06);
    const sweep = new THREE.Mesh(sweepGeo, hairMat);
    sweep.position.set(-0.008, 0.024, 0.004);
    sweep.rotation.set(-0.1, 0, 0.14);
    sweep.castShadow = true;
    g.add(sweep);
    // Sculpted side-swept front wave
    addTube([
      [0.058, 0.122, 0.092],
      [0.005, 0.145, 0.114],
      [-0.068, 0.128, 0.092],
      [-0.108, 0.085, 0.032],
    ], 0.034, hairMat, 16, 10);
    // Crisp razor part line (skin-colored subtle groove)
    const partSkin = new THREE.MeshStandardMaterial({ color: findSkinTone(cfg.skinTone).base, roughness: 0.6 });
    const partLine = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.01, 0.12), partSkin);
    partLine.position.set(0.068, 0.135, 0.012);
    partLine.rotation.set(0.18, -0.1, -0.45);
    g.add(partLine);
    return g;
  }

  // 9. CLASSIC POMPADOUR (Tall backwards-rolled front wave + sharp side taper)
  if (s === "pompadour") {
    addFadeBase(Math.PI * 0.6);
    addScalpCap(0.138, 0, Math.PI * 0.46, hairMat, 0.016);
    // High rolled front pomp wave
    const pompGeo = new THREE.CapsuleGeometry(0.058, 0.085, 14, 24);
    pompGeo.rotateZ(Math.PI * 0.5);
    pompGeo.scale(1.15, 0.95, 1.32);
    const pomp = new THREE.Mesh(pompGeo, hairMat);
    pomp.position.set(0, 0.165, 0.038);
    pomp.rotation.x = -0.22;
    pomp.castShadow = true;
    g.add(pomp);
    // Swept back transition crest
    const crest = new THREE.Mesh(new THREE.SphereGeometry(0.098, 24, 18), hairMat);
    crest.scale.set(0.95, 0.68, 1.24);
    crest.position.set(0, 0.145, -0.025);
    crest.castShadow = true;
    g.add(crest);
    return g;
  }

  // 10. SLEEK SLICK-BACK (Glossy combed back layers + clean taper)
  if (s === "slick-back") {
    addFadeBase(Math.PI * 0.64);
    const slickMat = hairMat.clone();
    slickMat.roughness = 0.28;
    slickMat.clearcoat = 0.4;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.142, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.5), slickMat);
    crown.scale.set(0.94, 1.06, 1.14);
    crown.position.set(0, 0.02, -0.02);
    crown.rotation.x = -0.25;
    crown.castShadow = true;
    g.add(crown);
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.026;
      addTube([
        [x, 0.115 - Math.abs(i) * 0.008, 0.095 - Math.abs(i) * 0.014],
        [x * 1.05, 0.155 - Math.abs(i) * 0.01, 0.01],
        [x * 0.9, 0.095 - Math.abs(i) * 0.008, -0.125],
      ], 0.021, slickMat, 14, 8);
    }
    return g;
  }

  // 11. TEXTURED QUIFF (Forward-lifted textured tufts + faded sides)
  if (s === "quiff") {
    addFadeBase(Math.PI * 0.6);
    addScalpCap(0.138, 0, Math.PI * 0.46, hairMat, 0.014);
    const spikes = [
      [[-0.06, 0.11, 0.08], [-0.04, 0.17, 0.115], [-0.02, 0.185, 0.075]],
      [[-0.02, 0.12, 0.09], [-0.01, 0.195, 0.12], [0.0, 0.19, 0.055]],
      [[0.025, 0.12, 0.09], [0.03, 0.19, 0.118], [0.025, 0.18, 0.05]],
      [[0.065, 0.11, 0.078], [0.06, 0.165, 0.105], [0.05, 0.165, 0.045]],
      [[0, 0.145, 0.04], [0, 0.175, -0.02], [0, 0.125, -0.105]],
    ];
    spikes.forEach(pts => addTube(pts, 0.032, hairMat, 14, 8));
    return g;
  }

  // 12. TEXTURED FRINGE (Curly forward bangs over forehead + tapered nape)
  if (s === "curly-shag") {
    addFadeBase(Math.PI * 0.65);
    addScalpCap(0.142, 0, Math.PI * 0.52, hairMat, 0.016);
    const pts = [];
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.026;
      const z = 0.122 - Math.abs(i) * 0.011;
      pts.push([x, 0.088 - (Math.abs(i) % 2) * 0.012, z, 1.05]);
      pts.push([x * 0.95, 0.138, z * 0.72, 1.15]);
      pts.push([x * 0.9, 0.155, -0.02 - Math.abs(i) * 0.01, 1.1]);
    }
    addCurlTufts(pts, 0.024, 0.035);
    return g;
  }

  // 13. TOP KNOT FADE / MAN BUN
  if (s === "man-bun") {
    addFadeBase(Math.PI * 0.56);
    addScalpCap(0.137, 0, Math.PI * 0.44, hairMat, 0.012);
    // Hair tie band + sculpted wrapped crown bun
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 10, 22), bandMat);
    tie.rotation.x = Math.PI * 0.5;
    tie.position.set(0, 0.165, -0.042);
    g.add(tie);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.052, 22, 18), hairMat);
    bun.scale.set(1.05, 0.85, 1.05);
    bun.position.set(0, 0.192, -0.052);
    bun.castShadow = true;
    g.add(bun);
    return g;
  }

  // 14. AFRO TAPER
  if (s === "short-afro") {
    addFadeBase(Math.PI * 0.62);
    const fro = new THREE.Mesh(new THREE.SphereGeometry(0.166, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    fro.scale.set(0.98, 1.06, 1.04);
    fro.position.set(0, 0.024, -0.008);
    fro.rotation.x = -0.14;
    fro.castShadow = true;
    g.add(fro);
    return g;
  }

  // 15. FULL CROWN AFRO
  if (s === "big-afro") {
    const fro = new THREE.Mesh(new THREE.SphereGeometry(0.228, 36, 28), hairMat);
    fro.scale.set(1.06, 1.0, 0.98);
    fro.position.set(0, 0.055, -0.035);
    fro.castShadow = true;
    g.add(fro);
    const pts = [];
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2;
      const elev = ((i * 5) % 9) / 9 * 1.1 - 0.15;
      const r = 0.21;
      const x = Math.cos(a) * Math.cos(elev) * r;
      const y = Math.sin(elev) * r + 0.055;
      const z = Math.sin(a) * Math.cos(elev) * r - 0.035;
      if (z < 0.095 || y > 0.095) pts.push([x, y, z, 1.4]);
    }
    addCurlTufts(pts, 0.032, 0.044);
    return g;
  }

  // 16. STRAIGHT-BACK CORNROWS (9 sculpted 3D braided rows flowing back + tails!)
  if (s === "cornrows") {
    addFadeBase(Math.PI * 0.56);
    const rows = [-0.088, -0.066, -0.044, -0.022, 0, 0.022, 0.044, 0.066, 0.088];
    rows.forEach((rx, idx) => {
      const lift = Math.sqrt(Math.max(0.01, 0.135 * 0.135 - rx * rx));
      addTube([
        [rx * 0.85, 0.072 + lift * 0.25, 0.105 - Math.abs(rx) * 0.5],
        [rx * 0.96, 0.03 + lift * 0.92, 0.045],
        [rx * 0.98, 0.02 + lift * 0.88, -0.065],
        [rx * 0.88, -0.04, -0.132],
        [rx * 0.78, -0.15 - (idx % 2) * 0.02, -0.125],
      ], 0.0115, hairMat, 20, 8);
    });
    return g;
  }

  // 17. SHORT LOCS FADE
  if (s === "dreadlocks-short") {
    addFadeBase(Math.PI * 0.58);
    addScalpCap(0.136, 0, Math.PI * 0.45, hairMat, 0.012);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const ring = i % 2;
      const r0 = 0.035 + ring * 0.042;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const front = dz > 0.3;
      addTube([
        [dx * r0, 0.145, dz * r0 - 0.008],
        [dx * (r0 + 0.075), 0.115, dz * (r0 + 0.075) - 0.008],
        [dx * (r0 + 0.105), front ? 0.035 : -0.03, dz * (r0 + 0.095) - 0.01],
      ], 0.014, hairMat, 14, 8);
    }
    return g;
  }

  // 18. SHOULDER LOCS
  if (s === "dreadlocks-long") {
    addScalpCap(0.138, 0, Math.PI * 0.52, hairMat, 0.012);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      // Keep face clear in front center
      if (dz > 0.78 && Math.abs(dx) < 0.45) continue;
      addTube([
        [dx * 0.055, 0.145, dz * 0.055 - 0.008],
        [dx * 0.148, 0.06, dz * 0.142 - 0.014],
        [dx * 0.158, -0.08, dz * 0.13 - 0.025],
        [dx * 0.152, -0.22 - (i % 3) * 0.025, dz * 0.115 - 0.03],
      ], 0.0145, hairMat, 18, 8);
    }
    return g;
  }

  // 19. CURTAIN FLOW
  if (s === "curtain-flow") {
    addScalpCap(0.142, 0, Math.PI * 0.56, hairMat, 0.014);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        addTube([
          [side * (0.015 + k * 0.015), 0.155, 0.045 - k * 0.032],
          [side * (0.112 + k * 0.008), 0.085, 0.085 - k * 0.045],
          [side * (0.125 + k * 0.005), -0.045 - k * 0.012, 0.045 - k * 0.052],
        ], 0.028, hairMat, 16, 8);
      }
    }
    return g;
  }

  // 20. TEXTURED PIXIE
  if (s === "pixie") {
    addScalpCap(0.142, 0, Math.PI * 0.62, hairMat, 0.014);
    addTube([
      [0.06, 0.125, 0.09],
      [-0.01, 0.118, 0.126],
      [-0.095, 0.07, 0.088],
    ], 0.03, hairMat, 14, 8);
    return g;
  }

  // 21. LAYERED WOLF CUT
  if (s === "wolf-cut") {
    addScalpCap(0.145, 0, Math.PI * 0.6, hairMat, 0.016);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        addTube([
          [side * (0.02 + k * 0.016), 0.15, 0.06 - k * 0.035],
          [side * (0.132 + k * 0.006), 0.04, 0.07 - k * 0.045],
          [side * (0.156 - k * 0.008), -0.14 - (k % 2) * 0.03, 0.02 - k * 0.045],
        ], 0.031, hairMat, 16, 8);
      }
    }
    return g;
  }

  // 22. CHIC BLUNT BOB
  if (s === "french-bob") {
    addScalpCap(0.144, 0, Math.PI * 0.56, hairMat, 0.014);
    const bobGeo = new THREE.CylinderGeometry(0.142, 0.152, 0.21, 32, 8, true, Math.PI * 0.34, Math.PI * 1.32);
    const bob = new THREE.Mesh(bobGeo, hairMat);
    bob.position.set(0, -0.022, -0.012);
    bob.material.side = THREE.DoubleSide;
    bob.castShadow = true;
    g.add(bob);
    return g;
  }

  // 23. LONG BOX BRAIDS (with metallic gold cuffs!)
  if (s === "box-braids") {
    addScalpCap(0.138, 0, Math.PI * 0.5, hairMat, 0.01);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      if (dz > 0.72 && Math.abs(dx) < 0.52) continue;
      const yEnd = -0.34 - (i % 3) * 0.028;
      const ex = dx * 0.165;
      const ez = dz * 0.135 - 0.024;
      addTube([
        [dx * 0.05, 0.146, dz * 0.05 - 0.006],
        [dx * 0.145, 0.05, dz * 0.135 - 0.012],
        [ex, -0.12, ez],
        [ex * 1.02, yEnd, ez - 0.01],
      ], 0.0125, hairMat, 18, 7);
      if (i % 3 === 0) {
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 0.02, 10), goldMat);
        cuff.position.set(ex * 1.01, yEnd + 0.05, ez - 0.008);
        g.add(cuff);
      }
    }
    return g;
  }

  // 24. BRAIDED TOP BUN
  if (s === "knotless-bun") {
    addScalpCap(0.138, 0, Math.PI * 0.58, hairMat, 0.01);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.009, 10, 24), goldMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.set(0, 0.165, -0.018);
    g.add(band);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.076, 24, 18), hairMat);
    bun.scale.set(1.08, 0.88, 1.06);
    bun.position.set(0, 0.215, -0.02);
    bun.castShadow = true;
    g.add(bun);
    return g;
  }

  // 25. NATURAL HIGH PUFF
  if (s === "high-puff") {
    addScalpCap(0.137, 0, Math.PI * 0.58, hairMat, 0.01);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.009, 10, 24), goldMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.set(0, 0.162, -0.015);
    g.add(band);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.105, 28, 22), hairMat);
    puff.position.set(0, 0.238, -0.018);
    puff.castShadow = true;
    g.add(puff);
    const pts = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      pts.push([Math.cos(a) * 0.092, 0.235 + (i % 3 - 1) * 0.036, Math.sin(a) * 0.092 - 0.018, 1.1]);
    }
    addCurlTufts(pts, 0.026, 0.036);
    return g;
  }

  // 26. CURLY TWIN PUFFS
  if (s === "twin-puffs") {
    addScalpCap(0.137, 0, Math.PI * 0.58, hairMat, 0.01);
    for (const side of [-1, 1]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.078, 22, 18), hairMat);
      puff.position.set(side * 0.135, 0.17, -0.02);
      puff.castShadow = true;
      g.add(puff);
    }
    return g;
  }

  // 27. SLEEK SPACE BUNS
  if (s === "space-buns") {
    addScalpCap(0.137, 0, Math.PI * 0.58, hairMat, 0.01);
    for (const side of [-1, 1]) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 18), hairMat);
      bun.position.set(side * 0.128, 0.165, -0.022);
      bun.castShadow = true;
      g.add(bun);
    }
    return g;
  }

  // 28. SLEEK PONYTAIL
  if (s === "ponytail-sleek") {
    addScalpCap(0.138, 0, Math.PI * 0.6, hairMat, 0.01);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 10, 20), bandMat);
    band.position.set(0, 0.13, -0.13);
    band.rotation.x = 0.6;
    g.add(band);
    addTube([
      [0, 0.13, -0.13],
      [0.01, 0.15, -0.21],
      [0.02, 0.02, -0.23],
      [0.015, -0.22, -0.2],
    ], 0.042, hairMat, 22, 12);
    return g;
  }

  // 29. SILK PRESS & 30. GLAM WAVES
  const isWaves = s === "long-waves";
  const sleekMat = hairMat.clone();
  sleekMat.roughness = isWaves ? 0.38 : 0.25;
  sleekMat.clearcoat = isWaves ? 0.28 : 0.45;
  addScalpCap(0.142, 0, Math.PI * 0.54, sleekMat, 0.014);
  for (let i = 0; i < 18; i++) {
    const frac = i / 17;
    const angle = Math.PI * 0.24 + frac * Math.PI * 1.52;
    const dx = Math.sin(angle);
    const dz = Math.cos(angle);
    const wave = isWaves ? 0.028 : 0.006;
    addTube([
      [dx * 0.08, 0.14, dz * 0.08 - 0.008],
      [dx * 0.155, 0.04, dz * 0.145 - 0.015],
      [dx * (0.162 + wave), -0.12, dz * 0.138 - 0.022],
      [dx * (0.152 - wave * 0.6), -0.31, dz * 0.13 - 0.026],
    ], 0.032, sleekMat, 20, 9);
  }
  return g;
}

// ============================================================================
// Complete 3D Avatar Character Builder (Composite Anatomical PBR Rig)
// ============================================================================
function buildAvatarCharacter(cfg, moodId, maxAniso) {
  const root = new THREE.Group();
  const skin = findSkinTone(cfg.skinTone);
  const moodOverride = moodId ? AVATAR_STICKER_MOODS.find(m => m.id === moodId) || null : null;

  // Body proportions from live sliders
  const buildN = (clamp(cfg.build, 0, 100) - 50) / 50; // -1..1
  const muscN = (clamp(cfg.muscles, 0, 100) - 50) / 50;
  const bustN = clamp(cfg.bust, 0, 100) / 100;
  const hipsN = (clamp(cfg.hips, 0, 100) - 50) / 50;

  const shHalf = 0.205 + buildN * 0.032 + muscN * 0.026;
  const chestW = 0.158 + buildN * 0.028 + muscN * 0.016;
  const waistW = 0.126 + buildN * 0.032 - muscN * 0.008;
  const hipW = 0.152 + buildN * 0.028 + hipsN * 0.034;
  const armR = 0.046 + buildN * 0.008 + muscN * 0.01;
  const legR = 0.068 + buildN * 0.014 + hipsN * 0.009;

  // Shared PBR Materials
  const { colorMap: skinMap, bumpMap: skinBump } = makeSkinTextures(skin, cfg, maxAniso);
  const skinMat = new THREE.MeshPhysicalMaterial({
    map: skinMap,
    bumpMap: skinBump,
    bumpScale: 0.0018,
    roughness: 0.46,
    metalness: 0.0,
    sheen: 0.34,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(skin.hi),
    clearcoat: 0.12,
    clearcoatRoughness: 0.48,
  });

  const hairMap = makeHairTextureMap(cfg.hairColor, cfg.hairTexture, maxAniso);
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: hairMap,
    bumpMap: hairMap,
    bumpScale: cfg.hairTexture === "coily" ? 0.008 : 0.004,
    roughness: cfg.hairTexture === "straight" ? 0.34 : cfg.hairTexture === "coily" ? 0.78 : 0.56,
    metalness: 0.02,
    sheen: 0.38,
    sheenColor: new THREE.Color(cfg.hairColor || "#1a181e").lerp(new THREE.Color("#ffffff"), 0.28),
  });

  const fadeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skin.base).lerp(new THREE.Color(cfg.hairColor || "#16161b"), 0.46),
    roughness: 0.72,
    metalness: 0.0,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5b942,
    metalness: 0.94,
    roughness: 0.16,
    clearcoat: 0.6,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c22,
    metalness: 0.72,
    roughness: 0.25,
  });

  const bandMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b26,
    roughness: 0.6,
  });

  // Garment PBR Material helper
  const makeGarmentMat = (hex, accent, kind, pattern = "none") => {
    const isLeather = ["moto-jacket", "leather-pants", "leather-shorts", "boots", "chelsea", "heels", "mary-janes"].includes(kind);
    const isDenim = ["denim-jacket", "jeans", "baggy-jeans", "ripped-jeans", "denim-skirt", "overalls"].includes(kind);
    const isSilk = ["silk-shirt", "midi-skirt", "windbreaker", "puffer"].includes(kind);
    const styleType = isDenim ? "denim" : kind === "flannel" ? "flannel" : "cotton";
    const map = makeFabricTexture(hex, accent, pattern, styleType, maxAniso);
    return new THREE.MeshPhysicalMaterial({
      map,
      roughness: isLeather ? 0.28 : isSilk ? 0.38 : isDenim ? 0.82 : 0.84,
      metalness: isSilk ? 0.14 : 0.02,
      clearcoat: isLeather ? 0.45 : isSilk ? 0.2 : 0.0,
      clearcoatRoughness: isLeather ? 0.32 : 0.5,
      sheen: isLeather ? 0.08 : 0.42,
      sheenRoughness: 0.72,
    });
  };

  const topMat = makeGarmentMat(cfg.topColor || "#6d28d9", cfg.topAccent || "#f8fafc", cfg.top, cfg.pattern);
  const accentMat = new THREE.MeshStandardMaterial({ color: cfg.topAccent || "#f8fafc", roughness: 0.68 });
  const bottomMat = makeGarmentMat(cfg.bottomColor || "#18181b", cfg.topAccent || "#f8fafc", cfg.bottom, cfg.bottom === "plaid-pants" ? "plaid" : "none");
  const shoeMat = makeGarmentMat(cfg.shoeColor || "#f8fafc", "#18181b", cfg.shoes);
  const soleMat = new THREE.MeshStandardMaterial({ color: "#e5e7eb", roughness: 0.55 });

  // ==========================================================================
  // 1. FEET, SOCKS, SANDALS, SLIPPERS & SHOES (Grounded flush at y = 0.0)
  // ==========================================================================
  const isBoot = ["boots", "chelsea", "heels"].includes(cfg.shoes);
  const isHighTop = cfg.shoes === "high-tops";
  const isSandal = ["strappy-sandals", "platform-sandals", "flip-flops", "sport-slides", "slides"].includes(cfg.shoes);
  const isSlipper = ["piggy-slippers", "plaid-slippers", "bear-slippers", "shearling-clogs"].includes(cfg.shoes);
  const corkMat = new THREE.MeshStandardMaterial({ color: 0xb98b5b, roughness: 0.85 });
  const fleeceMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.95 });

  for (const side of [-1, 1]) {
    const sx = side * (hipW * 0.56);
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(sx, 0, 0.015);
    shoeGroup.rotation.y = side * -0.07;

    // Optional 3D Socks (wrapping lower calf / ankle)
    const sockId = cfg.socks || "none";
    if (sockId !== "none") {
      const sockColor = sockId === "black-crew" ? 0x18181f
        : sockId === "pastel-ankle" ? 0xfbcfe8
        : sockId === "fuzzy-cozy" ? 0xfef3c7
        : 0xf8fafc;
      const sockH = sockId === "pastel-ankle" ? 0.11 : 0.21;
      const sockMat = new THREE.MeshStandardMaterial({ color: sockColor, roughness: sockId === "fuzzy-cozy" ? 0.96 : 0.84 });
      const sockCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(legR * 0.78, legR * 0.72, sockH, 18),
        sockMat
      );
      sockCyl.position.set(0, 0.06 + sockH * 0.5, -0.015);
      sockCyl.castShadow = true;
      shoeGroup.add(sockCyl);
      if (sockId === "striped-crew") {
        const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.8 });
        for (const sy of [0.225, 0.248]) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(legR * 0.785, 0.0055, 8, 20), stripeMat);
          ring.rotation.x = Math.PI * 0.5;
          ring.position.set(0, sy, -0.015);
          shoeGroup.add(ring);
        }
      }
      if (sockId === "fuzzy-cozy") {
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(legR * 0.8, 0.014, 10, 20), sockMat);
        cuff.rotation.x = Math.PI * 0.5;
        cuff.position.set(0, 0.06 + sockH, -0.015);
        shoeGroup.add(cuff);
      }
    }

    if (isSandal) {
      // Sculpted bare foot + subtle toes resting cleanly on sandal footbed!
      const soleH = cfg.shoes === "platform-sandals" ? 0.046 : 0.018;
      const footbedMat = cfg.shoes === "platform-sandals" ? corkMat : shoeMat;
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.092, soleH, 0.228), footbedMat);
      sole.position.set(0, soleH * 0.5, 0.026);
      sole.castShadow = true;
      sole.receiveShadow = true;
      shoeGroup.add(sole);

      const footMat = (cfg.socks && cfg.socks !== "none")
        ? new THREE.MeshStandardMaterial({ color: cfg.socks === "black-crew" ? 0x18181f : 0xf8fafc, roughness: 0.85 })
        : skinMat;
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.11, 8, 14), footMat);
      foot.rotation.x = Math.PI * 0.5;
      foot.scale.set(1.06, 1.0, 0.62);
      foot.position.set(0, soleH + 0.024, 0.022);
      foot.castShadow = true;
      shoeGroup.add(foot);

      const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.09, 14), footMat);
      ankle.position.set(0, soleH + 0.055, -0.018);
      shoeGroup.add(ankle);

      // Distinct strap architecture per sandal style
      if (cfg.shoes === "flip-flops") {
        for (const sSide of [-1, 1]) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, soleH + 0.018, 0.095),
            new THREE.Vector3(sSide * 0.028, soleH + 0.044, 0.048),
            new THREE.Vector3(sSide * 0.044, soleH + 0.012, 0.002),
          ]);
          shoeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.0065, 6, false), shoeMat));
        }
      } else if (cfg.shoes === "sport-slides" || cfg.shoes === "slides") {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.048, 0.072, 18, 1, true, -Math.PI * 0.52, Math.PI * 1.04),
          shoeMat
        );
        band.rotation.x = Math.PI * 0.5;
        band.scale.set(1.0, 1.0, 0.76);
        band.position.set(0, soleH + 0.014, 0.042);
        band.material.side = THREE.DoubleSide;
        shoeGroup.add(band);
      } else {
        // Strappy or Platform Sandals: toe strap + criss-cross instep + ankle buckle strap
        for (const sz of [0.078, 0.025]) {
          const strap = new THREE.Mesh(
            new THREE.TorusGeometry(0.043, 0.007, 8, 18, Math.PI),
            shoeMat
          );
          strap.position.set(0, soleH + 0.016, sz);
          strap.scale.set(1.02, 0.85, 1);
          shoeGroup.add(strap);
        }
        const ankleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0065, 8, 20), shoeMat);
        ankleStrap.rotation.x = Math.PI * 0.5;
        ankleStrap.position.set(0, soleH + 0.088, -0.016);
        shoeGroup.add(ankleStrap);
      }
    } else if (isSlipper) {
      // Plush character slippers & cozy shearling clogs!
      const soleH = 0.024;
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.105, soleH, 0.235), soleMat);
      sole.position.set(0, soleH * 0.5, 0.03);
      sole.castShadow = true;
      shoeGroup.add(sole);

      const slipColor = cfg.shoes === "piggy-slippers" ? 0xf9a8d4
        : cfg.shoes === "bear-slippers" ? 0x92623a
        : cfg.shoes === "plaid-slippers" ? 0xbe123c
        : 0xc2956e;
      const slipMat = cfg.shoes === "plaid-slippers"
        ? makeGarmentMat("#be123c", "#18181b", "flannel", "plaid")
        : new THREE.MeshStandardMaterial({ color: slipColor, roughness: 0.94 });

      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.095, 10, 18), slipMat);
      body.rotation.x = Math.PI * 0.5;
      body.scale.set(1.06, 1.04, 0.78);
      body.position.set(0, soleH + 0.04, 0.032);
      body.castShadow = true;
      shoeGroup.add(body);

      if (cfg.shoes === "plaid-slippers" || cfg.shoes === "shearling-clogs") {
        const fluff = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.016, 10, 20), fleeceMat);
        fluff.rotation.x = Math.PI * 0.5;
        fluff.position.set(0, soleH + 0.072, -0.018);
        shoeGroup.add(fluff);
      } else if (cfg.shoes === "piggy-slippers" || cfg.shoes === "bear-slippers") {
        const snoutMat = new THREE.MeshStandardMaterial({
          color: cfg.shoes === "piggy-slippers" ? 0xf472b6 : 0xd6b189,
          roughness: 0.75,
        });
        const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.022, 16), snoutMat);
        snout.rotation.x = Math.PI * 0.5;
        snout.position.set(0, soleH + 0.044, 0.132);
        shoeGroup.add(snout);
        const dotMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35 });
        for (const eSide of [-1, 1]) {
          // Cute plush eyes on top of slipper toe
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), dotMat);
          eye.position.set(eSide * 0.022, soleH + 0.076, 0.088);
          shoeGroup.add(eye);
          // Plush ears
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), slipMat);
          ear.scale.set(0.9, cfg.shoes === "piggy-slippers" ? 1.25 : 0.95, 0.55);
          ear.position.set(eSide * 0.042, soleH + 0.088, 0.045);
          ear.rotation.z = eSide * -0.35;
          shoeGroup.add(ear);
        }
      }
    } else {
      // Standard sneakers, high-tops, chunky runners, boots, loafers
      const soleH = cfg.shoes === "chunky" || cfg.shoes === "boots" ? 0.038 : 0.026;
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.095, soleH, 0.225), cfg.shoes === "boots" ? darkMetalMat : soleMat);
      sole.position.set(0, soleH * 0.5, 0.028);
      sole.castShadow = true;
      sole.receiveShadow = true;
      shoeGroup.add(sole);

      const upperH = isBoot ? 0.14 : isHighTop ? 0.1 : 0.068;
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.095, 8, 16), shoeMat);
      upper.rotation.x = Math.PI * 0.5;
      upper.scale.set(1.0, 1.05, 0.72);
      upper.position.set(0, soleH + 0.032, 0.032);
      upper.castShadow = true;
      shoeGroup.add(upper);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, upperH, 16), shoeMat);
      shaft.position.set(0, soleH + upperH * 0.5, -0.018);
      shaft.castShadow = true;
      shoeGroup.add(shaft);
    }

    root.add(shoeGroup);
  }

  // ==========================================================================
  // 2. LEGS & BOTTOMS (y: 0.12 -> 0.88)
  // ==========================================================================
  const isSkirt = ["pleated-skirt", "denim-skirt", "midi-skirt"].includes(cfg.bottom);
  const isShorts = ["shorts", "leather-shorts", "biker-shorts"].includes(cfg.bottom);
  const isBaggy = ["baggy-jeans", "cargo", "parachute", "wide-leg", "flared"].includes(cfg.bottom);
  const pantMul = isBaggy ? 1.24 : 1.04;

  // Pelvis / Hips block
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(hipW, 24, 18), isSkirt ? bottomMat : bottomMat);
  pelvis.scale.set(1.0, 0.78, 0.68);
  pelvis.position.set(0, 0.84, 0);
  pelvis.castShadow = true;
  root.add(pelvis);

  for (const side of [-1, 1]) {
    const lx = side * (hipW * 0.56);
    if (isSkirt || isShorts) {
      // Sculpted bare legs
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(legR * 0.92, 0.30, 10, 18), skinMat);
      thigh.position.set(lx, 0.63, 0);
      thigh.castShadow = true;
      root.add(thigh);
      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(legR * 0.72, 0.30, 10, 18), skinMat);
      calf.position.set(lx, 0.29, -0.008);
      calf.castShadow = true;
      root.add(calf);

      if (isShorts) {
        const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(legR * 1.15, legR * 1.1, 0.22, 18), bottomMat);
        shortLeg.position.set(lx, 0.73, 0);
        shortLeg.castShadow = true;
        root.add(shortLeg);
      }
    } else {
      // Full-length trousers/jeans/cargos
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(legR * pantMul * 1.05, legR * pantMul * 0.92, 0.38, 20), bottomMat);
      thigh.position.set(lx, 0.64, 0);
      thigh.castShadow = true;
      root.add(thigh);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(legR * pantMul * 0.92, legR * pantMul * (isBaggy ? 0.98 : 0.74), 0.39, 20), bottomMat);
      shin.position.set(lx, 0.28, -0.004);
      shin.castShadow = true;
      root.add(shin);
      // Cargo 3D pockets
      if (cfg.bottom === "cargo" || cfg.bottom === "parachute") {
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.08), bottomMat);
        pocket.position.set(lx + side * (legR * pantMul * 0.9), 0.54, 0.01);
        root.add(pocket);
      }
    }
  }

  if (isSkirt) {
    const skirtH = cfg.bottom === "midi-skirt" ? 0.44 : 0.26;
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(waistW * 1.04, hipW * 1.38, skirtH, 28), bottomMat);
    skirt.position.set(0, 0.87 - skirtH * 0.5, 0);
    skirt.castShadow = true;
    root.add(skirt);
  }

  // ==========================================================================
  // 3. TORSO, TOPS, VESTS, DRESSES & ARMS (y: 0.86 -> 1.44)
  // ==========================================================================
  const isDress = ["sundress", "tennis-dress"].includes(cfg.top);
  const isVest = ["vest-layer", "zip-vest", "fleece-vest", "puffer-vest"].includes(cfg.top);
  const isCrop = ["crop-top", "crop-hoodie", "corset"].includes(cfg.top);
  const longSleeve = !["tee", "oversized-tee", "tank", "crop-top", "corset", "jersey", "polo", "sundress", "tennis-dress"].includes(cfg.top);
  const sleeveless = ["tank", "corset", "jersey", "sundress", "tennis-dress"].includes(cfg.top);

  if (isCrop) {
    const midriff = new THREE.Mesh(new THREE.CylinderGeometry(waistW * 0.98, hipW * 0.92, 0.18, 22), skinMat);
    midriff.scale.set(1, 1, 0.68);
    midriff.position.set(0, 0.95, 0);
    midriff.castShadow = true;
    root.add(midriff);
  }

  const torsoBotY = isCrop ? 1.02 : 0.86;
  const torsoH = 1.39 - torsoBotY;
  const torsoGeo = new THREE.CylinderGeometry(chestW * (cfg.top === "puffer" || cfg.top === "puffer-vest" ? 1.18 : 1.05), waistW * (isCrop ? 1.0 : 1.08), torsoH, 28, 6);
  torsoGeo.scale(1, 1, 0.68);
  const torso = new THREE.Mesh(torsoGeo, topMat);
  torso.position.set(0, torsoBotY + torsoH * 0.5, 0);
  torso.castShadow = true;
  root.add(torso);

  // Flowing dress skirt extension for sundress / tennis-dress
  if (isDress) {
    const dressSkirtH = cfg.top === "sundress" ? 0.44 : 0.30;
    const dressSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(waistW * 1.04, hipW * 1.52, dressSkirtH, 28),
      topMat
    );
    dressSkirt.position.set(0, 0.88 - dressSkirtH * 0.5, 0);
    dressSkirt.castShadow = true;
    root.add(dressSkirt);
  }

  if (bustN > 0.32) {
    const bRad = 0.056 + bustN * 0.026;
    for (const side of [-1, 1]) {
      const bust = new THREE.Mesh(new THREE.SphereGeometry(bRad, 18, 14), topMat);
      bust.scale.set(1.05, 0.88, 0.78);
      bust.position.set(side * 0.068, 1.24, 0.068);
      root.add(bust);
    }
  }

  const shoulderBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, shHalf * 1.45, 10, 18), sleeveless ? skinMat : isVest ? accentMat : topMat);
  shoulderBar.rotation.z = Math.PI * 0.5;
  shoulderBar.scale.set(1, 1, 0.76);
  shoulderBar.position.set(0, 1.36, 0);
  shoulderBar.castShadow = true;
  root.add(shoulderBar);

  // Garment architectural details (Hoodie hood, Puffer baffles, Vests, Blazer lapels, Turtleneck)
  if (cfg.top === "hoodie" || cfg.top === "crop-hoodie" || cfg.top === "zip-hoodie") {
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.036, 12, 24), topMat);
    hood.rotation.x = Math.PI * 0.42;
    hood.position.set(0, 1.41, -0.025);
    hood.castShadow = true;
    root.add(hood);
    for (const sx of [-0.035, 0.035]) {
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6), accentMat);
      string.position.set(sx, 1.31, 0.102);
      root.add(string);
    }
  } else if (cfg.top === "puffer" || cfg.top === "puffer-vest") {
    for (const by of [0.98, 1.1, 1.22, 1.32]) {
      const baffle = new THREE.Mesh(new THREE.TorusGeometry(chestW * 0.92, 0.034, 10, 26), topMat);
      baffle.rotation.x = Math.PI * 0.5;
      baffle.scale.set(1.06, 0.74, 1);
      baffle.position.set(0, by, 0);
      root.add(baffle);
    }
  } else if (cfg.top === "zip-vest" || cfg.top === "fleece-vest") {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.082, 0.068, 20), topMat);
    collar.position.set(0, 1.42, 0);
    root.add(collar);
    const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.48, 0.015), darkMetalMat);
    zipLine.position.set(0, 1.13, 0.108);
    root.add(zipLine);
    if (cfg.top === "zip-vest") {
      const belt = new THREE.Mesh(new THREE.TorusGeometry(waistW * 1.05, 0.016, 10, 24), darkMetalMat);
      belt.rotation.x = Math.PI * 0.5;
      belt.scale.set(1.0, 0.72, 1);
      belt.position.set(0, 0.97, 0);
      root.add(belt);
    }
  } else if (cfg.top === "moto-jacket" || cfg.top === "blazer" || cfg.top === "trench") {
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.03), accentMat);
    inner.position.set(0, 1.22, 0.095);
    root.add(inner);
    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.024), topMat);
      lapel.position.set(side * 0.056, 1.27, 0.104);
      lapel.rotation.z = side * 0.22;
      root.add(lapel);
    }
  } else if (cfg.top === "turtleneck") {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.085, 18), topMat);
    collar.position.set(0, 1.44, 0);
    root.add(collar);
  }

  if (cfg.bottom === "overalls") {
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.035), bottomMat);
    bib.position.set(0, 1.15, 0.095);
    root.add(bib);
    for (const sx of [-0.068, 0.068]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.22, 0.022), bottomMat);
      strap.position.set(sx, 1.31, 0.088);
      root.add(strap);
    }
  }

  // Arms & Hands (relaxed natural slight bend)
  const sleeveMat = (cfg.top === "varsity" || isVest) ? accentMat : topMat;
  for (const side of [-1, 1]) {
    const ax = side * (shHalf + 0.02);
    const armGroup = new THREE.Group();
    armGroup.position.set(ax, 1.34, 0);
    armGroup.rotation.z = side * 0.09;

    // Upper arm
    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(armR, 0.22, 8, 16),
      longSleeve ? sleeveMat : skinMat
    );
    upperArm.position.set(0, -0.14, 0);
    upperArm.castShadow = true;
    armGroup.add(upperArm);

    // Short sleeve cap if tee/polo
    if (!longSleeve && !sleeveless) {
      const sleeveCap = new THREE.Mesh(new THREE.CylinderGeometry(armR * 1.16, armR * 1.24, 0.14, 16), sleeveMat);
      sleeveCap.position.set(0, -0.07, 0);
      sleeveCap.castShadow = true;
      armGroup.add(sleeveCap);
    }

    // Forearm
    const foreArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(armR * 0.84, 0.21, 8, 16),
      longSleeve ? sleeveMat : skinMat
    );
    foreArm.position.set(side * -0.012, -0.37, 0.025);
    foreArm.rotation.x = -0.12;
    foreArm.castShadow = true;
    armGroup.add(foreArm);

    // Sculpted Hand
    const hand = new THREE.Mesh(new THREE.SphereGeometry(armR * 0.88, 14, 12), skinMat);
    hand.scale.set(0.82, 1.35, 0.62);
    hand.position.set(side * -0.018, -0.525, 0.044);
    hand.castShadow = true;
    armGroup.add(hand);

    root.add(armGroup);
  }

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.13, 20), skinMat);
  neck.position.set(0, 1.44, -0.005);
  neck.castShadow = true;
  root.add(neck);

  // Accessories (Chains, Cuban link, Pearls, Crossbody, Scarf, Tie)
  const acc = cfg.accessory || "none";
  if (acc === "gold-chain" || acc === "hoops-chain" || acc === "pendant") {
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.0055, 10, 28), goldMat);
    chain.rotation.x = Math.PI * 0.44;
    chain.position.set(0, 1.38, 0.025);
    root.add(chain);
    if (acc === "pendant") {
      const pend = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), goldMat);
      pend.position.set(0, 1.305, 0.105);
      root.add(pend);
    }
  } else if (acc === "cuban") {
    const cuban = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.011, 12, 28), goldMat);
    cuban.rotation.x = Math.PI * 0.44;
    cuban.position.set(0, 1.375, 0.028);
    root.add(cuban);
  } else if (acc === "pearls") {
    const pearlMat = new THREE.MeshPhysicalMaterial({ color: 0xfefefe, roughness: 0.14, clearcoat: 0.9 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 10), pearlMat);
      p.position.set(Math.sin(a) * 0.076, 1.385 - Math.cos(a) * 0.015, Math.cos(a) * 0.076 + 0.014);
      root.add(p);
    }
  } else if (acc === "crossbody") {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.11, 1.4, 0.06),
      new THREE.Vector3(0.02, 1.18, 0.112),
      new THREE.Vector3(0.14, 0.96, 0.085),
    ]);
    const strap = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.015, 8, false), darkMetalMat);
    root.add(strap);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.105, 0.045), darkMetalMat);
    bag.position.set(0.145, 0.95, 0.085);
    root.add(bag);
  } else if (acc === "scarf") {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.026, 12, 24), accentMat);
    scarf.rotation.x = Math.PI * 0.5;
    scarf.position.set(0, 1.40, 0.005);
    root.add(scarf);
  } else if (acc === "tie") {
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.24, 4), darkMetalMat);
    tie.rotation.z = Math.PI;
    tie.scale.set(1, 1, 0.28);
    tie.position.set(0, 1.24, 0.112);
    root.add(tie);
  }

  // Dedicated 3D Bags (crossbody, tote, mini-backpack, belt-bag)
  const bagId = cfg.bag || "none";
  if (bagId !== "none") {
    const bagMat = new THREE.MeshPhysicalMaterial({
      color: bagId === "tote" ? 0xf3efe6 : bagId === "mini-backpack" ? 0x1e293b : 0x18181f,
      roughness: bagId === "tote" ? 0.88 : 0.42,
      clearcoat: bagId === "tote" ? 0 : 0.35,
    });
    if (bagId === "crossbody") {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.11, 1.4, 0.06),
        new THREE.Vector3(0.02, 1.18, 0.116),
        new THREE.Vector3(0.15, 0.94, 0.085),
      ]);
      root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.015, 8, false), bagMat));
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.115, 0.052), bagMat);
      pouch.position.set(0.155, 0.93, 0.085);
      pouch.castShadow = true;
      root.add(pouch);
    } else if (bagId === "tote") {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.01, 8, 22), bagMat);
      strap.rotation.y = Math.PI * 0.5;
      strap.scale.set(0.7, 1.45, 1);
      strap.position.set(shHalf + 0.03, 1.2, 0);
      root.add(strap);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 0.21), bagMat);
      body.position.set(shHalf + 0.06, 0.92, -0.01);
      body.castShadow = true;
      root.add(body);
    } else if (bagId === "mini-backpack") {
      const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.14, 10, 18), bagMat);
      pack.scale.set(1.05, 1.0, 0.65);
      pack.position.set(0, 1.16, -0.155);
      pack.castShadow = true;
      root.add(pack);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.045), accentMat);
      pocket.position.set(0, 1.07, -0.205);
      root.add(pocket);
    } else if (bagId === "belt-bag") {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(waistW * 1.1, 0.014, 8, 24), bagMat);
      strap.rotation.x = Math.PI * 0.5;
      strap.scale.set(1, 0.72, 1);
      strap.position.set(0, 0.92, 0);
      root.add(strap);
      const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.11, 8, 14), bagMat);
      pack.rotation.z = Math.PI * 0.5;
      pack.position.set(0.02, 0.92, 0.125);
      root.add(pack);
    }
  }

  // ==========================================================================
  // 4. SCULPTED 3D STYLIZED CARTOON HEAD & FEATURES (Head Center y = 1.635)
  // ==========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.635, 0);
  headGroup.scale.setScalar(1.12);
  headGroup.name = "avatarHeadGroup";

  const headMesh = new THREE.Mesh(buildSculptedHeadGeometry(cfg), skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Ears & optional Gold Hoops
  const fwShift = ((clamp(cfg.faceWidth, 0, 100) - 50) / 50) * 0.012;
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), skinMat);
    ear.scale.set(0.48, 1.22, 0.72);
    ear.position.set(side * (0.126 + fwShift), -0.006, -0.008);
    ear.rotation.y = side * 0.25;
    headGroup.add(ear);

    if (acc === "hoops" || acc === "hoops-chain") {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0036, 10, 22), goldMat);
      hoop.rotation.y = Math.PI * 0.5;
      hoop.position.set(side * (0.132 + fwShift), -0.036, -0.002);
      headGroup.add(hoop);
    }
  }

  // Eyes (Photorealistic iris texture + glossy cornea + sculpted eyelids + lashes)
  const eyeStyle = moodOverride?.eyes || cfg.eyeStyle || "classic";
  const irisTex = makeIrisTexture(cfg.eyeColor || "#382214", maxAniso);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: irisTex,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x110e14, roughness: 0.45 });

  for (const side of [-1, 1]) {
    const isRight = side > 0;
    const ex = side * 0.044;
    const ey = 0.012;
    const ez = 0.116;

    if (eyeStyle === "closed" || eyeStyle === "smiling" || (eyeStyle === "wink" && isRight)) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ex - 0.02, ey + (eyeStyle === "closed" ? 0.002 : -0.003), ez + 0.01),
        new THREE.Vector3(ex, ey + (eyeStyle === "closed" ? -0.005 : 0.008), ez + 0.016),
        new THREE.Vector3(ex + 0.02, ey + (eyeStyle === "closed" ? 0.002 : -0.003), ez + 0.01),
      ]);
      const lid = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0036, 6, false), lashMat);
      headGroup.add(lid);
    } else if (eyeStyle === "hearts") {
      const heartMat = new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.2, clearcoat: 0.8 });
      const heart = new THREE.Mesh(new THREE.SphereGeometry(0.019, 14, 12), heartMat);
      heart.scale.set(1.1, 0.95, 0.6);
      heart.position.set(ex, ey, ez + 0.004);
      headGroup.add(heart);
    } else {
      const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.0185, 20, 16), eyeMat);
      eyeball.position.set(ex, ey, ez);
      eyeball.rotation.y = -Math.PI * 0.5; // aligns UV center (u=0.5) forward along +Z
      headGroup.add(eyeball);

      // Upper eyelid crease + lash line
      const lidY = eyeStyle === "lidded" || eyeStyle === "focused" ? ey + 0.008 : ey + 0.013;
      const upperCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ex - 0.022, ey + 0.002, ez + 0.01),
        new THREE.Vector3(ex, lidY + 0.005, ez + 0.018),
        new THREE.Vector3(ex + 0.022, ey + (eyeStyle === "cat" ? 0.007 : 0.002), ez + 0.01),
      ]);
      const lash = new THREE.Mesh(new THREE.TubeGeometry(upperCurve, 12, 0.0035, 6, false), lashMat);
      headGroup.add(lash);

      // Subtle skin upper eyelid hood
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), skinMat);
      hood.position.set(ex, ey + 0.003, ez + 0.001);
      hood.rotation.x = eyeStyle === "lidded" ? 0.2 : -0.15;
      headGroup.add(hood);

      // Eye makeup accents
      if (cfg.eyeMakeup && cfg.eyeMakeup !== "none") {
        const emMap = { smoky: 0x2a1f36, gold: 0xd99b26, rose: 0xd9468f, graphic: 0x06b6d4, liner: 0x111115 };
        const emMat = new THREE.MeshStandardMaterial({
          color: emMap[cfg.eyeMakeup] || 0x111115,
          roughness: cfg.eyeMakeup === "gold" ? 0.25 : 0.6,
          metalness: cfg.eyeMakeup === "gold" ? 0.6 : 0.0,
          transparent: true,
          opacity: 0.72,
        });
        const shadow = new THREE.Mesh(new THREE.SphereGeometry(0.0215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.36), emMat);
        shadow.position.set(ex, ey + 0.006, ez + 0.002);
        shadow.rotation.x = -0.18;
        headGroup.add(shadow);
      }
    }
  }

  // Sculpted 3D Eyebrows
  const browColor = cfg.hairstyle === "bald" ? "#261c18" : (cfg.hairColor || "#1a181e");
  const browMat = new THREE.MeshStandardMaterial({ color: browColor, roughness: 0.72 });
  const bStyle = cfg.eyebrowStyle || "natural";
  const bThick = bStyle === "bold" ? 0.0062 : bStyle === "soft" ? 0.0036 : 0.0048;
  const bPeak = bStyle === "arched" || bStyle === "raised" ? 0.056 : bStyle === "straight" ? 0.044 : 0.05;
  for (const side of [-1, 1]) {
    const browPts = [
      new THREE.Vector3(side * 0.02, 0.043, 0.125),
      new THREE.Vector3(side * 0.045, bPeak + (bStyle === "raised" && side > 0 ? 0.008 : 0), 0.124),
      new THREE.Vector3(side * 0.072, 0.043, 0.106),
    ];
    if (bStyle === "slit" && side > 0) {
      // Split brow into two segments for authentic brow slit!
      const p1 = new THREE.CatmullRomCurve3([browPts[0], new THREE.Vector3(0.049, bPeak, 0.123)]);
      const p2 = new THREE.CatmullRomCurve3([new THREE.Vector3(0.058, bPeak - 0.002, 0.118), browPts[2]]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(p1, 10, bThick, 7, false), browMat));
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(p2, 8, bThick * 0.9, 7, false), browMat));
    } else {
      const bCurve = new THREE.CatmullRomCurve3(browPts);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 12, bThick, 7, false), browMat));
    }
  }

  // Sculpted 3D Nose (Bridge + Tip + Nostrils)
  const nStyle = cfg.noseStyle || "classic";
  const nWidth = nStyle === "broad" ? 0.017 : nStyle === "slim" || nStyle === "button" ? 0.011 : 0.014;
  const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.032, 8, 12), skinMat);
  bridge.position.set(0, -0.005, 0.132);
  bridge.rotation.x = -0.22;
  headGroup.add(bridge);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 14, 12), skinMat);
  tip.scale.set(1.05, 0.88, 1.05);
  tip.position.set(0, -0.025, 0.141);
  headGroup.add(tip);
  for (const side of [-1, 1]) {
    const ala = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 10), skinMat);
    ala.position.set(side * nWidth, -0.03, 0.131);
    headGroup.add(ala);
  }

  // Sculpted 3D Lips & Expression
  const mouthStyle = moodOverride?.mouth || cfg.mouthStyle || "smile";
  const lipHex = cfg.lipMakeup && cfg.lipMakeup !== "none" && cfg.lipMakeup !== "gloss" ? cfg.lipMakeup : skin.lip;
  const isGlossyLip = cfg.lipMakeup && cfg.lipMakeup !== "none";
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: lipHex,
    roughness: isGlossyLip ? 0.18 : 0.48,
    clearcoat: isGlossyLip ? 0.85 : 0.14,
    clearcoatRoughness: 0.2,
  });

  const smileLift = mouthStyle === "grin" || mouthStyle === "laugh" ? 0.008 : mouthStyle === "smirk" ? 0.005 : mouthStyle === "relaxed" ? 0 : 0.004;
  const mouthW = mouthStyle === "kiss" ? 0.017 : mouthStyle === "shock" ? 0.018 : 0.032;

  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-mouthW, -0.064 + smileLift, 0.118),
    new THREE.Vector3(-mouthW * 0.35, -0.059, 0.134),
    new THREE.Vector3(0, -0.062, 0.135),
    new THREE.Vector3(mouthW * 0.35, -0.059, 0.134),
    new THREE.Vector3(mouthW, -0.064 + (mouthStyle === "smirk" ? 0.01 : smileLift), 0.118),
  ]);
  headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 14, 0.0068, 8, false), lipMat));

  const lowerDrop = mouthStyle === "laugh" ? 0.014 : mouthStyle === "grin" ? 0.008 : 0.003;
  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-mouthW * 0.92, -0.066 + smileLift, 0.118),
    new THREE.Vector3(0, -0.072 - lowerDrop, 0.135),
    new THREE.Vector3(mouthW * 0.92, -0.066 + (mouthStyle === "smirk" ? 0.01 : smileLift), 0.118),
  ]);
  headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 14, 0.0085, 8, false), lipMat));

  if (mouthStyle === "grin" || mouthStyle === "laugh") {
    const teeth = new THREE.Mesh(
      new THREE.BoxGeometry(mouthW * 1.4, mouthStyle === "laugh" ? 0.014 : 0.009, 0.014),
      new THREE.MeshPhysicalMaterial({ color: 0xfafafa, roughness: 0.15, clearcoat: 0.7 })
    );
    teeth.position.set(0, -0.067, 0.125);
    headGroup.add(teeth);
  }

  // Facial Hair (All 8 sculpted 3D beard/mustache styles!)
  const fh = cfg.facialHair || "none";
  if (fh !== "none") {
    const beardMat = new THREE.MeshStandardMaterial({
      color: browColor,
      roughness: 0.85,
      transparent: fh === "stubble",
      opacity: fh === "stubble" ? 0.32 : 1.0,
    });
    if (fh === "mustache" || fh === "van-dyke" || fh === "goatee" || fh === "beard-trim" || fh === "beard-full") {
      const stacheCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.036, -0.057, 0.118),
        new THREE.Vector3(-0.014, -0.048, 0.134),
        new THREE.Vector3(0, -0.05, 0.136),
        new THREE.Vector3(0.014, -0.048, 0.134),
        new THREE.Vector3(0.036, -0.057, 0.118),
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(stacheCurve, 14, 0.0075, 7, false), beardMat));
    }
    if (fh === "goatee" || fh === "van-dyke") {
      const chinHair = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 14), beardMat);
      chinHair.scale.set(0.95, 1.05, 0.75);
      chinHair.position.set(0, -0.105, 0.092);
      headGroup.add(chinHair);
    }
    if (fh === "stubble" || fh === "chin-strap" || fh === "beard-trim" || fh === "beard-full") {
      const beardScale = fh === "beard-full" ? 1.12 : 1.02;
      const jawBeard = new THREE.Mesh(
        new THREE.SphereGeometry(0.126, 26, 18, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
        beardMat
      );
      jawBeard.scale.set(0.97 + fwShift * 4, fh === "beard-full" ? 1.24 : 1.12, 1.04 * beardScale);
      jawBeard.position.set(0, fh === "beard-full" ? -0.025 : -0.01, 0.012);
      headGroup.add(jawBeard);
    }
  }

  // 3D Sculpted Hair (All 31 cuts!)
  headGroup.add(build3DHairGroup(cfg, hairMat, fadeMat, goldMat, bandMat));

  // Eyewear (3D frames & glossy lenses)
  const ew = moodOverride?.eyes === "shades" ? "wayfarer" : (cfg.eyewear || "none");
  if (ew !== "none") {
    const ewGroup = new THREE.Group();
    const isShades = ["wayfarer", "cat-eye", "aviator", "y2k-shield", "heart-shades", "head-shades"].includes(ew);
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: ew === "y2k-shield" ? 0x38bdf8 : ew === "heart-shades" ? 0xf472b6 : ew === "tinted-amber" ? 0xf59e0b : isShades ? 0x0c0e14 : 0xffffff,
      roughness: 0.06,
      metalness: isShades ? 0.25 : 0.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: isShades ? 0.88 : 0.24,
    });
    const frameMat = ew === "round-wire" || ew === "aviator" ? goldMat : darkMetalMat;

    if (ew === "y2k-shield") {
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.048, 24, 1, true, -0.72, 1.44), lensMat);
      visor.position.set(0, 0.014, 0.005);
      ewGroup.add(visor);
    } else {
      for (const side of [-1, 1]) {
        const lens = new THREE.Mesh(
          ew === "round-wire" ? new THREE.CylinderGeometry(0.029, 0.029, 0.006, 20) : new THREE.BoxGeometry(0.056, 0.036, 0.008),
          lensMat
        );
        if (ew === "round-wire") lens.rotation.x = Math.PI * 0.5;
        lens.position.set(side * 0.046, 0.013, 0.142);
        ewGroup.add(lens);

        const rim = new THREE.Mesh(
          ew === "round-wire" ? new THREE.TorusGeometry(0.03, 0.0032, 8, 22) : new THREE.BoxGeometry(0.062, 0.041, 0.006),
          frameMat
        );
        rim.position.set(side * 0.046, 0.013, 0.139);
        if (ew !== "round-wire") rim.scale.set(1, 1, 0.5);
        ewGroup.add(rim);

        // Temple arm
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.14), frameMat);
        arm.position.set(side * 0.118, 0.014, 0.072);
        ewGroup.add(arm);
      }
      const bridgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.005, 0.006), frameMat);
      bridgeBar.position.set(0, 0.018, 0.142);
      ewGroup.add(bridgeBar);
    }

    if (ew === "head-shades") {
      ewGroup.position.set(0, 0.095, -0.02);
      ewGroup.rotation.x = -0.55;
    }
    headGroup.add(ewGroup);
  }

  // Headwear (Beanie, Fitted Cap, Backwards Cap, Bucket Hat, Headphones, Crown, Durag, Beret)
  const hw = moodOverride?.accent === "crown" ? "crown" : (cfg.headwear || "none");
  if (hw !== "none") {
    if (hw === "beanie" || hw === "star-beanie") {
      const bMat = new THREE.MeshStandardMaterial({ color: hw === "star-beanie" ? 0xf1f5f9 : 0x18181f, roughness: 0.85 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.148, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), bMat);
      dome.scale.set(0.98, 1.16, 1.06);
      dome.position.set(0, 0.024, -0.008);
      headGroup.add(dome);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.024, 12, 28), bMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, 0.078, -0.005);
      headGroup.add(cuff);
    } else if (hw === "cap" || hw === "cap-back") {
      const cMat = new THREE.MeshStandardMaterial({ color: 0x18181f, roughness: 0.72 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.145, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), cMat);
      dome.scale.set(0.98, 1.08, 1.05);
      dome.position.set(0, 0.028, -0.005);
      headGroup.add(dome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.132, 0.01, 24, 1, false, -0.95, 1.9), cMat);
      brim.position.set(0, 0.07, hw === "cap-back" ? -0.105 : 0.105);
      brim.rotation.y = hw === "cap-back" ? Math.PI : 0;
      headGroup.add(brim);
    } else if (hw === "bucket") {
      const bMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.138, 0.11, 24), bMat);
      top.position.set(0, 0.125, -0.005);
      headGroup.add(top);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.195, 0.045, 28, 1, true), bMat);
      brim.material.side = THREE.DoubleSide;
      brim.position.set(0, 0.072, -0.005);
      headGroup.add(brim);
    } else if (hw === "headphones") {
      const hpMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.22, clearcoat: 0.7 });
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.014, 12, 28, Math.PI), hpMat);
      arch.position.set(0, 0.025, -0.006);
      headGroup.add(arch);
      for (const side of [-1, 1]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.032, 20), hpMat);
        cup.rotation.z = Math.PI * 0.5;
        cup.position.set(side * 0.148, -0.004, -0.006);
        headGroup.add(cup);
      }
    } else if (hw === "crown") {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.042, 20, 1, true), goldMat);
      band.material.side = THREE.DoubleSide;
      band.position.set(0, 0.165, 0);
      headGroup.add(band);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 4), goldMat);
        pt.position.set(Math.sin(a) * 0.092, 0.205, Math.cos(a) * 0.092);
        headGroup.add(pt);
      }
    } else if (hw === "headband") {
      const hb = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.015, 10, 28), accentMat);
      hb.rotation.x = Math.PI * 0.45;
      hb.position.set(0, 0.068, 0.002);
      headGroup.add(hb);
    } else if (hw === "beret") {
      const berMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.85 });
      const beret = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 16), berMat);
      beret.scale.set(1.12, 0.42, 1.08);
      beret.position.set(0.025, 0.145, -0.005);
      beret.rotation.z = -0.22;
      headGroup.add(beret);
    } else if (hw === "durag") {
      const duMat = new THREE.MeshPhysicalMaterial({ color: 0x1e1b4b, roughness: 0.28, sheen: 0.8 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.142, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), duMat);
      cap.scale.set(0.98, 1.14, 1.06);
      cap.position.set(0, 0.015, -0.006);
      headGroup.add(cap);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.015), duMat);
      cape.position.set(0, -0.08, -0.14);
      cape.rotation.x = 0.14;
      headGroup.add(cape);
    } else if (hw === "bow") {
      const bowMat = new THREE.MeshPhysicalMaterial({ color: 0xf472b6, roughness: 0.35, sheen: 0.7 });
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), bowMat);
        wing.scale.set(1.2, 0.65, 0.5);
        wing.position.set(side * 0.052, 0.175, 0.01);
        headGroup.add(wing);
      }
    } else if (hw === "bear-beanie") {
      const bMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.9 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.148, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), bMat);
      dome.scale.set(0.98, 1.14, 1.06);
      dome.position.set(0, 0.026, -0.008);
      headGroup.add(dome);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.024, 12, 28), bMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, 0.078, -0.005);
      headGroup.add(cuff);
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), bMat);
        ear.scale.set(1, 1, 0.58);
        ear.position.set(side * 0.095, 0.182, 0);
        headGroup.add(ear);
      }
    } else if (hw === "frog-hat") {
      const frogMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.88 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
      const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.148, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), frogMat);
      dome.scale.set(1.0, 1.12, 1.06);
      dome.position.set(0, 0.028, -0.006);
      headGroup.add(dome);
      for (const side of [-1, 1]) {
        const bump = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), frogMat);
        bump.position.set(side * 0.068, 0.175, 0.048);
        headGroup.add(bump);
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), whiteMat);
        eyeW.position.set(side * 0.068, 0.178, 0.072);
        headGroup.add(eyeW);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), pupilMat);
        pupil.position.set(side * 0.068, 0.178, 0.091);
        headGroup.add(pupil);
      }
    } else if (hw === "turkey-hat") {
      const roastMat = new THREE.MeshPhysicalMaterial({ color: 0xb45309, roughness: 0.34, clearcoat: 0.45 });
      const frillMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.148, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), roastMat);
      body.scale.set(1.06, 1.24, 1.15);
      body.position.set(0, 0.038, -0.008);
      headGroup.add(body);
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.11, 8, 14), roastMat);
        leg.position.set(side * 0.115, 0.165, 0.015);
        leg.rotation.z = side * -0.45;
        headGroup.add(leg);
        const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.016, 0.042, 14), frillMat);
        frill.position.set(side * 0.148, 0.242, 0.018);
        frill.rotation.z = side * -0.45;
        headGroup.add(frill);
      }
    }
  }

  root.add(headGroup);
  return root;
}

// ============================================================================
// Complete Shazam-Inspired 3D Studio Stage Builder
// ============================================================================
function buildStudioEnvironment(backdropSpec) {
  const studioGroup = new THREE.Group();

  // 1. Seamless 360° Cyclorama Studio Dome (Shazam-inspired luminous cobalt glow!)
  const domeGeo = new THREE.SphereGeometry(14, 40, 28);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(backdropSpec.bgTop) },
      uMid: { value: new THREE.Color(backdropSpec.bgMid) },
      uBot: { value: new THREE.Color(backdropSpec.bgBottom) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBot;
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y * 0.5 + 0.5, 0.0, 1.0);
        // Shazam-like luminous studio center glow behind subject
        float glow = exp(-pow(vPos.y - 0.08, 2.0) * 6.5) * 0.72;
        vec3 baseCol = mix(uBot, uTop, smoothstep(0.12, 0.92, h));
        vec3 col = mix(baseCol, uMid, glow);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  studioGroup.add(dome);

  // 2. Studio Floor with Shazam-Style Concentric Sonar/Light Rings
  const floorTex = makeFloorSonarTexture(backdropSpec.ringColor, backdropSpec.floorColor);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.42,
    metalness: 0.25,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(6.5, 64), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.y = -0.052;
  floor.receiveShadow = true;
  studioGroup.add(floor);

  // 3. Elevated Circular 3D Studio Turntable Pedestal (Flush under avatar feet at y=0)
  const podiumGroup = new THREE.Group();
  const podiumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(backdropSpec.floorColor).multiplyScalar(0.85),
    roughness: 0.24,
    metalness: 0.55,
    clearcoat: 0.65,
  });
  const podiumTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.052, 48), podiumMat);
  podiumTop.position.y = -0.026;
  podiumTop.receiveShadow = true;
  podiumGroup.add(podiumTop);

  // Glowing electric sapphire LED rim ring around the turntable
  const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(backdropSpec.ringColor) });
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.695, 0.011, 12, 64), ledMat);
  ledRing.rotation.x = Math.PI * 0.5;
  ledRing.position.y = -0.008;
  podiumGroup.add(ledRing);

  // Secondary ambient sonar ring floating just above the floor
  const outerRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(backdropSpec.ringColor),
    transparent: true,
    opacity: 0.34,
  });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.007, 8, 64), outerRingMat);
  outerRing.rotation.x = Math.PI * 0.5;
  outerRing.position.y = -0.044;
  podiumGroup.add(outerRing);
  studioGroup.add(podiumGroup);

  // 4. Dark-Stage Props Group (hidden automatically in bright daylight studio!)
  const darkPropsGroup = new THREE.Group();
  darkPropsGroup.visible = !backdropSpec.isLight;

  const standMat = new THREE.MeshStandardMaterial({ color: 0x161822, metalness: 0.7, roughness: 0.34 });
  const softboxEmitMat = new THREE.MeshBasicMaterial({ color: 0xf8fbff });
  for (const side of [-1, 1]) {
    const sb = new THREE.Group();
    sb.position.set(side * 2.15, -0.05, -2.05);
    sb.lookAt(0, 1.15, 0);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 2.05, 10), standMat);
    pole.position.y = 1.02;
    sb.add(pole);

    for (let leg = 0; leg < 3; leg++) {
      const a = (leg / 3) * Math.PI * 2;
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 8), standMat);
      l.position.set(Math.cos(a) * 0.18, 0.18, Math.sin(a) * 0.18);
      l.rotation.z = -Math.cos(a) * 0.62;
      l.rotation.x = Math.sin(a) * 0.62;
      sb.add(l);
    }

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.14), standMat);
    housing.position.set(0, 2.05, 0);
    sb.add(housing);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.84), softboxEmitMat);
    face.position.set(0, 2.05, 0.072);
    sb.add(face);

    darkPropsGroup.add(sb);
  }

  const pillarLightMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(backdropSpec.ringColor),
    transparent: true,
    opacity: 0.45,
  });
  for (let i = 0; i < 5; i++) {
    const angle = Math.PI + (i - 2) * 0.48;
    const px = Math.sin(angle) * 3.85;
    const pz = Math.cos(angle) * 3.85;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 3.1, 10), standMat);
    pillar.position.set(px, 1.5, pz);
    darkPropsGroup.add(pillar);
    const strip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.5, 8), pillarLightMat);
    strip.position.set(px * 0.985, 1.5, pz * 0.985);
    darkPropsGroup.add(strip);
  }

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.018, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 })
  );
  halo.rotation.x = Math.PI * 0.5;
  halo.position.set(0, 2.75, 0);
  darkPropsGroup.add(halo);
  studioGroup.add(darkPropsGroup);

  // Soft minimal ground contact disc for bright daylight studio mode
  const lightFloorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(backdropSpec.floorColor || "#e4e9f2"),
    roughness: 0.92,
    metalness: 0.0,
  });
  const lightFloor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 64), lightFloorMat);
  lightFloor.rotation.x = -Math.PI * 0.5;
  lightFloor.position.y = -0.003;
  lightFloor.receiveShadow = true;
  lightFloor.visible = Boolean(backdropSpec.isLight);
  studioGroup.add(lightFloor);

  // Soft contact shadow oval directly beneath feet in daylight mode
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext("2d");
  const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 118);
  sGrad.addColorStop(0, "rgba(15, 23, 42, 0.24)");
  sGrad.addColorStop(0.55, "rgba(15, 23, 42, 0.09)");
  sGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.95),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI * 0.5;
  contactShadow.position.y = 0.002;
  contactShadow.visible = Boolean(backdropSpec.isLight);
  studioGroup.add(contactShadow);

  floor.visible = !backdropSpec.isLight;
  podiumGroup.visible = !backdropSpec.isLight;

  return {
    studioGroup,
    domeMat,
    floorMat,
    podiumMat,
    ledMat,
    outerRingMat,
    pillarLightMat,
    updateBackdrop(spec) {
      const isLight = Boolean(spec.isLight);
      domeMat.uniforms.uTop.value.set(spec.bgTop);
      domeMat.uniforms.uMid.value.set(spec.bgMid);
      domeMat.uniforms.uBot.value.set(spec.bgBottom);
      darkPropsGroup.visible = !isLight;
      floor.visible = !isLight;
      podiumGroup.visible = !isLight;
      lightFloor.visible = isLight;
      contactShadow.visible = isLight;
      lightFloorMat.color.set(spec.floorColor || "#e4e9f2");
      ledMat.color.set(spec.ringColor);
      outerRingMat.color.set(spec.ringColor);
      pillarLightMat.color.set(spec.ringColor);
      podiumMat.color.set(spec.floorColor).multiplyScalar(0.85);
      const nextFloor = makeFloorSonarTexture(spec.ringColor, spec.floorColor);
      if (floorMat.map) floorMat.map.dispose();
      floorMat.map = nextFloor;
      floorMat.needsUpdate = true;
    },
  };
}

// ============================================================================
// Camera Presets for 360° Interactive Studio Stage (Framed Above Bottom Drawer)
// ============================================================================
const CAMERA_PRESETS = {
  full: { pos: [0, 1.05, 3.72], target: [0, 0.52, 0] },
  headshot: { pos: [0, 1.66, 1.12], target: [0, 1.48, 0] },
  feet: { pos: [0.36, 0.34, 1.56], target: [0, -0.02, 0] },
  threeQuarter: { pos: [1.75, 1.1, 3.15], target: [0, 0.54, 0] },
  side: { pos: [3.45, 1.06, 0.16], target: [0, 0.54, 0] },
  back: { pos: [0, 1.1, -3.55], target: [0, 0.54, 0] },
};

function disposeObject3D(obj) {
  if (!obj) return;
  obj.traverse(child => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach(m => {
        if (m.map) m.map.dispose();
        if (m.bumpMap) m.bumpMap.dispose();
        if (m.normalMap) m.normalMap.dispose();
        m.dispose();
      });
    }
  });
}

// ============================================================================
// EXPORTED CONTROLLER: mountAvatar3DStage(containerEl, initialConfig, options)
// ============================================================================
export function mountAvatar3DStage(containerEl, initialConfig = {}, {
  cameraMode = "full",
  moodId = "",
  interactive = true,
  stageOnly = false,
} = {}) {
  let cfg = normalizeConfig(initialConfig);
  let activeMoodId = moodId;
  let disposed = false;

  const scene = new THREE.Scene();
  const initBackdrop = getBackdropSpec(cfg.backdrop);
  scene.fog = new THREE.FogExp2(initBackdrop.bgBottom, initBackdrop.isLight ? 0.012 : 0.048);

  const width = Math.max(240, containerEl.clientWidth || 380);
  const height = Math.max(220, containerEl.clientHeight || 420);
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);
  const preset = CAMERA_PRESETS[cameraMode] || CAMERA_PRESETS.full;
  camera.position.set(...preset.pos);

  const renderer = new THREE.WebGLRenderer({
    antialias: !IS_SOFTWARE_GL,
    powerPreference: "high-performance",
    alpha: false,
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(IS_SOFTWARE_GL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = !IS_SOFTWARE_GL;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "ot-avs-webgl-canvas";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  containerEl.replaceChildren(renderer.domElement);

  const maxAniso = IS_SOFTWARE_GL ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // Mandatory Studio Environment Reflections (RoomEnvironment)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  // 3-Point Studio Lighting Rig
  const hemiLight = new THREE.HemisphereLight(
    initBackdrop.fillColor,
    initBackdrop.bgBottom,
    initBackdrop.isLight ? 1.18 : 0.78
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(initBackdrop.keyColor, initBackdrop.isLight ? 1.95 : 2.2);
  keyLight.position.set(2.4, 3.6, 2.9);
  keyLight.castShadow = !IS_SOFTWARE_GL;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 10;
  keyLight.shadow.camera.left = -1.8;
  keyLight.shadow.camera.right = 1.8;
  keyLight.shadow.camera.top = 2.4;
  keyLight.shadow.camera.bottom = -0.4;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(initBackdrop.fillColor, 0.95);
  fillLight.position.set(-2.6, 1.9, 2.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(initBackdrop.rimColor, 1.85);
  rimLight.position.set(-1.4, 2.5, -2.8);
  scene.add(rimLight);

  // Build Shazam-Inspired 360° Studio Set
  const studio = buildStudioEnvironment(initBackdrop);
  scene.add(studio.studioGroup);

  // Build Initial 3D Avatar Character (skipped in stageOnly mode when restored avatar model is used)
  let avatarRoot = stageOnly ? null : buildAvatarCharacter(cfg, activeMoodId, maxAniso);
  if (avatarRoot) scene.add(avatarRoot);

  // Interactive 360° OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = interactive;
  controls.enableRotate = interactive;
  controls.enableDamping = !IS_SOFTWARE_GL;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.72;
  controls.maxDistance = 4.6;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = Math.PI * 0.52;
  controls.target.set(...preset.target);
  controls.update();

  // Smooth Camera Transition State (cancels immediately on user orbit drag!)
  let camTransitionActive = false;
  _camGoal.set(...preset.pos);
  _targetGoal.set(...preset.target);

  controls.addEventListener("start", () => {
    camTransitionActive = false;
  });

  // On-Demand + Software-WebGL-Safe Render Pacing
  let frameId = 0;
  let renderBusy = false;
  let renderDirty = false;
  const clock = new THREE.Clock();

  function afterDraw(cb) {
    try {
      const gl = renderer.getContext();
      const sync = gl && gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) { gl.deleteSync(sync); return; }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } catch {
      frameId = window.setTimeout(cb, 80);
    }
  }

  function requestRender() {
    if (disposed) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = requestAnimationFrame(() => {
      if (disposed) return;
      renderDirty = false;
      const dt = Math.min(0.05, clock.getDelta() || 0.016);

      if (camTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 7.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 7.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 7.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, 7.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, 7.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, 7.5, dt);
        if (camera.position.distanceTo(_camGoal) < 0.008 && controls.target.distanceTo(_targetGoal) < 0.008) {
          camera.position.copy(_camGoal);
          controls.target.copy(_targetGoal);
          camTransitionActive = false;
        } else {
          renderDirty = true;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (!disposed && renderDirty) requestRender();
      };
      if (IS_SOFTWARE_GL) afterDraw(done);
      else done();
    });
  }

  controls.addEventListener("change", requestRender);

  // Subtle idle breathing only on real GPUs when 3D mesh is active
  let idleTimer = 0;
  if (!IS_SOFTWARE_GL && !stageOnly) {
    const breathe = () => {
      if (disposed) return;
      const t = performance.now() * 0.0016;
      if (avatarRoot) {
        avatarRoot.position.y = Math.sin(t) * 0.006;
        const head = avatarRoot.getObjectByName("avatarHeadGroup");
        if (head) head.rotation.y = Math.sin(t * 0.65) * 0.05;
      }
      requestRender();
      idleTimer = window.setTimeout(breathe, 34);
    };
    idleTimer = window.setTimeout(breathe, 120);
  }

  // Responsive ResizeObserver
  const ro = new ResizeObserver(() => {
    if (disposed) return;
    const w = Math.max(200, containerEl.clientWidth || 360);
    const h = Math.max(180, containerEl.clientHeight || 360);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    requestRender();
  });
  ro.observe(containerEl);

  if (!IS_SOFTWARE_GL) {
    try { renderer.compile(scene, camera); } catch { /* ignore */ }
  }
  requestRender();

  return {
    updateConfig(nextConfig, nextMoodId = activeMoodId) {
      if (disposed) return;
      const prevBackdrop = cfg.backdrop;
      cfg = normalizeConfig(nextConfig);
      activeMoodId = nextMoodId;

      if (cfg.backdrop !== prevBackdrop) {
        const spec = getBackdropSpec(cfg.backdrop);
        studio.updateBackdrop(spec);
        scene.fog.color.set(spec.bgBottom);
        scene.fog.density = spec.isLight ? 0.012 : 0.048;
        hemiLight.color.set(spec.fillColor);
        hemiLight.groundColor.set(spec.bgBottom);
        hemiLight.intensity = spec.isLight ? 1.18 : 0.78;
        keyLight.color.set(spec.keyColor);
        keyLight.intensity = spec.isLight ? 1.95 : 2.2;
        fillLight.color.set(spec.fillColor);
        rimLight.color.set(spec.rimColor);
      }

      if (!stageOnly) {
        if (avatarRoot) {
          scene.remove(avatarRoot);
          disposeObject3D(avatarRoot);
        }
        avatarRoot = buildAvatarCharacter(cfg, activeMoodId, maxAniso);
        scene.add(avatarRoot);
      }
      requestRender();
    },

    setCameraPreset(presetName) {
      if (disposed) return;
      const p = CAMERA_PRESETS[presetName] || CAMERA_PRESETS.full;
      _camGoal.set(...p.pos);
      _targetGoal.set(...p.target);
      if (IS_SOFTWARE_GL) {
        camera.position.copy(_camGoal);
        controls.target.copy(_targetGoal);
        controls.update();
        camTransitionActive = false;
      } else {
        camTransitionActive = true;
      }
      requestRender();
    },

    spinBy(deltaRadians) {
      if (disposed) return;
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), deltaRadians);
      _camGoal.copy(controls.target).add(offset);
      _targetGoal.copy(controls.target);
      if (IS_SOFTWARE_GL) {
        camera.position.copy(_camGoal);
        controls.update();
      } else {
        camTransitionActive = true;
      }
      requestRender();
    },

    capturePortraitDataUrl(size = 512) {
      if (disposed) return "";
      const prevPos = camera.position.clone();
      const prevTarget = controls.target.clone();
      const prevAspect = camera.aspect;
      const prevSize = new THREE.Vector2();
      renderer.getSize(prevSize);

      try {
        camera.aspect = 1;
        camera.updateProjectionMatrix();
        camera.position.set(0.18, 1.63, 0.94);
        controls.target.set(0, 1.59, 0);
        controls.update();
        renderer.setSize(size, size, false);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL("image/png", 0.94);
      } catch {
        return "";
      } finally {
        camera.aspect = prevAspect;
        camera.updateProjectionMatrix();
        camera.position.copy(prevPos);
        controls.target.copy(prevTarget);
        controls.update();
        renderer.setSize(prevSize.x || width, prevSize.y || height, false);
        requestRender();
      }
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      clearTimeout(idleTimer);
      ro.disconnect();
      controls.dispose();
      if (avatarRoot) disposeObject3D(avatarRoot);
      disposeObject3D(studio.studioGroup);
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === containerEl) {
        containerEl.removeChild(renderer.domElement);
      }
    },
  };
}
