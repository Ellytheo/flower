import * as THREE from "three";

// Shared curved 3D petal geometries & procedural textures cached for performance
let cachedCupPetal = null;
let cachedPointedPetal = null;
let cachedBroadPetal = null;
let cachedLilyPad = null;
let cachedLilyPadTex = null;
let cachedLilyLeaf = null;
let cachedCallaSpathe = null;
let cachedCallaSpatheTex = null;
let cachedCallaLeaf = null;
let cachedWaterLilyPetal = null;
const lilyTepalGeomCache = new Map();
const lilyTexCache = new Map();
const lilyBumpCache = new Map();
const waterLilyTexCache = new Map();

function getCupPetalGeometry() {
  if (cachedCupPetal) return cachedCupPetal;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-0.14, 0.14, -0.15, 0.36, 0, 0.45);
  shape.bezierCurveTo(0.15, 0.36, 0.14, 0.14, 0, 0);
  const geom = new THREE.ShapeGeometry(shape, 8);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = Math.sin((y / 0.45) * Math.PI) * 0.08 - x * x * 1.4;
    pos.setZ(i, z);
  }
  geom.computeVertexNormals();
  cachedCupPetal = geom;
  return geom;
}

function getPointedPetalGeometry() {
  if (cachedPointedPetal) return cachedPointedPetal;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-0.075, 0.12, -0.055, 0.34, 0, 0.44);
  shape.bezierCurveTo(0.055, 0.34, 0.075, 0.12, 0, 0);
  const geom = new THREE.ShapeGeometry(shape, 8);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = Math.sin((y / 0.44) * Math.PI * 0.85) * 0.055 - Math.pow(y / 0.44, 2) * 0.085;
    pos.setZ(i, z);
  }
  geom.computeVertexNormals();
  cachedPointedPetal = geom;
  return geom;
}

function getBroadPetalGeometry() {
  if (cachedBroadPetal) return cachedBroadPetal;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-0.2, 0.1, -0.22, 0.34, 0, 0.42);
  shape.bezierCurveTo(0.22, 0.34, 0.2, 0.1, 0, 0);
  const geom = new THREE.ShapeGeometry(shape, 7);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, Math.sin((y / 0.42) * Math.PI) * 0.05 - x * x * 0.8);
  }
  geom.computeVertexNormals();
  cachedBroadPetal = geom;
  return geom;
}

/**
 * Veined, gently upturned radial lily pad texture.
 */
function getLilyPadTexture() {
  if (cachedLilyPadTex) return cachedLilyPadTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const cx = 128;
  const cy = 128;

  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 128);
  grad.addColorStop(0, "#6f9c4f");
  grad.addColorStop(0.28, "#3f7f44");
  grad.addColorStop(0.82, "#2f6a3a");
  grad.addColorStop(0.95, "#4c5f36");
  grad.addColorStop(1, "#6b4840");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle organic mottling
  for (let i = 0; i < 65; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 110;
    ctx.fillStyle = i % 2 === 0 ? "rgba(115, 165, 82, 0.14)" : "rgba(35, 65, 38, 0.16)";
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 8 + Math.random() * 12, 4 + Math.random() * 8, a, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dichotomous radial veins
  ctx.strokeStyle = "rgba(148, 194, 108, 0.38)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const midR = 62;
    const midX = cx + Math.cos(a) * midR;
    const midY = cy + Math.sin(a) * midR;
    ctx.lineTo(midX, midY);
    ctx.lineTo(cx + Math.cos(a + 0.08) * 122, cy + Math.sin(a + 0.08) * 122);
    ctx.moveTo(midX, midY);
    ctx.lineTo(cx + Math.cos(a - 0.08) * 122, cy + Math.sin(a - 0.08) * 122);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedLilyPadTex = tex;
  return tex;
}

function getLilyPadGeometry() {
  if (cachedLilyPad) return cachedLilyPad;
  const rSegs = 28;
  const radSegs = 5;
  const startAngle = 0.24;
  const endAngle = Math.PI * 2 - 0.24;
  const maxR = 0.48;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let ir = 0; ir <= radSegs; ir++) {
    const rn = ir / radSegs;
    const r = rn * maxR;
    // Slight concave bowl & gently upturned floating rim
    const y = Math.pow(rn, 3.2) * 0.032 - (1 - rn) * 0.008;
    for (let ia = 0; ia <= rSegs; ia++) {
      const an = ia / rSegs;
      const a = startAngle + an * (endAngle - startAngle);
      const ripple = Math.sin(a * 7) * 0.008 * rn;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      positions.push(x, y + ripple, z);
      uvs.push(0.5 + (x / (maxR * 2)), 0.5 + (z / (maxR * 2)));
    }
  }

  const rowStride = rSegs + 1;
  for (let ir = 0; ir < radSegs; ir++) {
    for (let ia = 0; ia < rSegs; ia++) {
      const a = ir * rowStride + ia;
      const b = a + 1;
      const c = (ir + 1) * rowStride + ia;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  cachedLilyPad = geom;
  return geom;
}

/**
 * Parametric recurved botanical lily tepal geometry with central nectary keel
 * and gentle wavy margin ruffling.
 */
function getLilyTepalGeometry(isInner = false, reflex = 0.92, ripple = 0.012) {
  const key = `${isInner ? "in" : "out"}_${reflex.toFixed(2)}_${ripple.toFixed(3)}`;
  if (lilyTepalGeomCache.has(key)) return lilyTepalGeomCache.get(key);

  const uSegs = 12;
  const vSegs = 18;
  const length = isInner ? 0.54 : 0.56;
  const maxHalfWidth = isInner ? 0.145 : 0.118;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    // Natural lanceolate lily tepal width profile
    const baseFlare = Math.sin(Math.pow(v, 0.72) * Math.PI);
    const tipTaper = v > 0.72 ? 1 - Math.pow((v - 0.72) / 0.28, 1.8) * 0.25 : 1;
    const halfW = maxHalfWidth * baseFlare * tipTaper + (1 - v) * 0.018;

    // Graceful trumpet bell curving smoothly into a recurved tip
    const yBase = v * length * Math.cos(Math.pow(v, 1.6) * reflex * 0.48);
    const zCurve =
      Math.pow(v, 1.35) * 0.24 -
      Math.pow(Math.max(0, v - 0.38) / 0.62, 2.15) * (0.24 * reflex);

    for (let iu = 0; iu <= uSegs; iu++) {
      const uNorm = iu / uSegs; // 0..1
      const u = uNorm * 2 - 1; // -1..1
      const x = u * halfW;

      // Subtle central midrib crease + soft cup curvature
      const midrib = -Math.exp(-u * u * 18) * 0.016 * (1 - v * 0.65);
      const cup = -u * u * 0.036 * Math.sin(v * Math.PI * 0.9);

      // Gentle ruffled edge undulation typical of oriental/stargazer lilies
      const edgeWave =
        Math.pow(Math.abs(u), 1.7) *
        Math.sin(v * Math.PI * 4.5 + (isInner ? 0.8 : 0)) *
        ripple *
        Math.sin(v * Math.PI);

      // Subtle downward arch at tip
      const z = zCurve + cup + midrib + edgeWave;
      const y = yBase + Math.abs(u) * 0.008 * v;

      positions.push(x, y, z);
      uvs.push(uNorm, v);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  lilyTepalGeomCache.set(key, geom);
  return geom;
}

/**
 * High-detail procedural canvas texture for authentic lily tepals:
 * throat glow, edged margin, green nectary midrib, veins, and raised speckles.
 */
function getLilyTepalTexture(spec) {
  if (lilyTexCache.has(spec.id)) return lilyTexCache.get(spec.id);

  const w = 256;
  const h = 384;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  const isMadonna = spec.id === "madonna-lily";

  // Flip coordinate note: canvas Y=0 is top (UV v=1 tip), Y=h is bottom (UV v=0 base)
  if (isMadonna) {
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, "#e6e0a8");
    grad.addColorStop(0.22, "#f8f4df");
    grad.addColorStop(0.55, "#ffffff");
    grad.addColorStop(1, "#fffefc");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else {
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, spec.inner);
    grad.addColorStop(0.6, spec.outer);
    grad.addColorStop(1, spec.outer);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Delicate parallel longitudinal veins
  ctx.strokeStyle = isMadonna ? "rgba(210, 206, 185, 0.35)" : "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1.2;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * 5, h);
    ctx.quadraticCurveTo(w * 0.5 + i * 15, h * 0.5, w * 0.5 + i * 3, 0);
    ctx.stroke();
  }

  // Botanical freckles / raised papillae spots (when enabled on a lily spec)
  if (spec.spotted) {
    const spotCount = 85;
    const spotColor = "rgba(92, 10, 38, 0.85)";
    for (let i = 0; i < spotCount; i++) {
      const seed = Math.sin((i + 1) * 12.9898) * 43758.5453;
      const r1 = seed - Math.floor(seed);
      const seed2 = Math.sin((i + 1) * 78.233) * 43758.5453;
      const r2 = seed2 - Math.floor(seed2);

      const yNorm = 0.24 + r1 * 0.66;
      const spreadX = Math.sin(yNorm * Math.PI) * 0.34;
      const x = w * (0.5 + (r2 - 0.5) * 2 * spreadX);
      const y = h * yNorm;
      const rx = 2.0 + r1 * 2.0;
      const ry = rx * 1.4;

      ctx.fillStyle = spotColor;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, (r2 - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  lilyTexCache.set(spec.id, tex);
  return tex;
}

function getLilyBumpTexture(spotted = false) {
  const key = spotted ? "spotted" : "smooth";
  if (lilyBumpCache.has(key)) return lilyBumpCache.get(key);
  const w = 128;
  const h = 192;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, w, h);

  // Fine ribbed longitudinal veins
  for (let i = -9; i <= 9; i++) {
    ctx.strokeStyle = i % 2 === 0 ? "#9c9c9c" : "#6b6b6b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * 3, h);
    ctx.quadraticCurveTo(w * 0.5 + i * 8, h * 0.5, w * 0.5 + i * 1.5, 0);
    ctx.stroke();
  }

  if (spotted) {
    for (let i = 0; i < 60; i++) {
      const seed = Math.sin((i + 1) * 12.9898) * 43758.5453;
      const r1 = seed - Math.floor(seed);
      const seed2 = Math.sin((i + 1) * 78.233) * 43758.5453;
      const r2 = seed2 - Math.floor(seed2);
      const yNorm = 0.28 + r1 * 0.62;
      const spreadX = Math.sin(yNorm * Math.PI) * 0.32;
      ctx.fillStyle = "#cfcfcf";
      ctx.beginPath();
      ctx.arc(w * (0.5 + (r2 - 0.5) * 2 * spreadX), h * yNorm, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  lilyBumpCache.set(key, tex);
  return tex;
}

/**
 * Glossy lance-shaped lily stem leaf geometry with subtle V-fold midrib.
 */
function getLilyLeafGeometry() {
  if (cachedLilyLeaf) return cachedLilyLeaf;
  const uSegs = 6;
  const vSegs = 12;
  const len = 0.44;
  const maxW = 0.055;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const hw = maxW * Math.sin(Math.pow(v, 0.65) * Math.PI);
    const y = v * len * 0.62 - Math.pow(v, 2.1) * 0.14;
    const z = Math.sin(v * Math.PI * 0.6) * 0.28 + v * 0.08;
    for (let iu = 0; iu <= uSegs; iu++) {
      const un = iu / uSegs;
      const u = un * 2 - 1;
      const x = u * hw;
      const vFold = Math.abs(u) * 0.014 * Math.sin(v * Math.PI);
      positions.push(x, y + vFold, z);
      uvs.push(un, v);
    }
  }
  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  cachedLilyLeaf = geom;
  return geom;
}

/**
 * Sculptural parametric Calla Lily spathe: spiral-wrapped funnel base flaring
 * into an asymmetrical recurved pointed lip.
 */
function getCallaSpatheGeometry() {
  if (cachedCallaSpathe) return cachedCallaSpathe;
  const uSegs = 28;
  const vSegs = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const baseRadius = 0.022 + Math.pow(v, 1.35) * 0.145;
    const wrapAngle = Math.PI * (2.15 - v * 0.35);

    for (let iu = 0; iu <= uSegs; iu++) {
      const un = iu / uSegs; // 0..1 around wrap
      const theta = (un - 0.5) * wrapAngle; // 0 is dorsal back apex
      const dorsal = Math.cos(theta * 0.5) ** 2; // 1 at back, 0 at front overlap

      // Asymmetric graceful drip-tip flare on the dorsal side
      const y = v * 0.34 + Math.pow(v, 2.2) * dorsal * 0.16;
      const flare = Math.pow(v, 2.4) * (0.04 + dorsal * 0.12);
      const spiralOffset = (un - 0.5) * 0.012 * (1 - v);
      const r = baseRadius + flare + spiralOffset;

      const x = Math.sin(theta) * r * (0.95 + v * 0.18);
      const z = -Math.cos(theta) * r * (0.85 + v * 0.25);

      // Gentle lip curl backward near the rim
      const curl = Math.pow(Math.max(0, v - 0.65) / 0.35, 2) * 0.045 * (dorsal - 0.25);
      positions.push(x, y, z - curl);
      uvs.push(un, v);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  cachedCallaSpathe = geom;
  return geom;
}

function getCallaSpatheTexture() {
  if (cachedCallaSpatheTex) return cachedCallaSpatheTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, "#759c5b");
  grad.addColorStop(0.18, "#d4e0c5");
  grad.addColorStop(0.38, "#f7f7f0");
  grad.addColorStop(1, "#ffffff");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(182, 198, 168, 0.28)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i++) {
    const x = (i / 24) * 256;
    ctx.beginPath();
    ctx.moveTo(x, 256);
    ctx.quadraticCurveTo(x + (x - 128) * 0.08, 128, x, 0);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedCallaSpatheTex = tex;
  return tex;
}

function getCallaLeafGeometry() {
  if (cachedCallaLeaf) return cachedCallaLeaf;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-0.14, 0.04, -0.18, 0.24, 0, 0.42);
  shape.bezierCurveTo(0.18, 0.24, 0.14, 0.04, 0, 0);
  const geom = new THREE.ShapeGeometry(shape, 10);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, Math.sin((y / 0.42) * Math.PI) * 0.055 - x * x * 1.1);
  }
  geom.computeVertexNormals();
  cachedCallaLeaf = geom;
  return geom;
}

function getWaterLilyPetalGeometry() {
  if (cachedWaterLilyPetal) return cachedWaterLilyPetal;
  const uSegs = 6;
  const vSegs = 10;
  const length = 0.34;
  const maxHalfW = 0.082;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const hw = maxHalfW * Math.sin(Math.pow(v, 0.7) * Math.PI);
    const y = v * length;
    const z = Math.sin(v * Math.PI * 0.85) * 0.042;
    for (let iu = 0; iu <= uSegs; iu++) {
      const un = iu / uSegs;
      const u = un * 2 - 1;
      positions.push(u * hw, y, z - u * u * 0.025 * Math.sin(v * Math.PI));
      uvs.push(un, v);
    }
  }
  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  cachedWaterLilyPetal = geom;
  return geom;
}

function getWaterLilyPetalTexture(spec) {
  if (waterLilyTexCache.has(spec.id)) return waterLilyTexCache.get(spec.id);
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 192, 0, 0);
  grad.addColorStop(0, spec.inner);
  grad.addColorStop(0.32, spec.outer);
  grad.addColorStop(1, spec.outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 192);

  // Delicate blush / translucent tip tint
  if (spec.id === "white-water-lily") {
    const tip = ctx.createLinearGradient(0, 80, 0, 0);
    tip.addColorStop(0, "rgba(255, 224, 232, 0)");
    tip.addColorStop(1, "rgba(255, 228, 236, 0.45)");
    ctx.fillStyle = tip;
    ctx.fillRect(0, 0, 128, 192);
  }
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 1;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(64 + i * 4, 192);
    ctx.quadraticCurveTo(64 + i * 10, 96, 64 + i * 2, 0);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  waterLilyTexCache.set(spec.id, tex);
  return tex;
}

/**
 * Helper to build a single realistic curved lily stamen (filament + versatile T-anther).
 */
function addLilyStamen(parent, angle, tilt, length, filamentMat, antherMat) {
  const stamenGroup = new THREE.Group();
  stamenGroup.rotation.order = "YXZ";
  stamenGroup.rotation.y = angle;

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.015, 0),
    new THREE.Vector3(0, length * 0.48, Math.sin(tilt) * length * 0.35),
    new THREE.Vector3(0, length * 0.85, Math.sin(tilt) * length * 0.82),
    new THREE.Vector3(0, length * 0.92, Math.sin(tilt) * length * 1.05),
  ]);
  const filGeom = new THREE.TubeGeometry(curve, 8, 0.0085, 5, false);
  const filMesh = new THREE.Mesh(filGeom, filamentMat);
  stamenGroup.add(filMesh);

  const tip = curve.getPoint(1);
  // T-shaped versatile pollen-dusted anther balanced perpendicularly across the tip
  const anther = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.085, 5, 8), antherMat);
  anther.position.copy(tip);
  anther.rotation.z = Math.PI / 2 + (Math.sin(angle * 3) * 0.25);
  anther.rotation.x = 0.35;
  stamenGroup.add(anther);

  parent.add(stamenGroup);
}

// Shared backlit subsurface scattering (SSS) uniforms synced to scene sunlight
export const petalUniforms = {
  uSunDir: { value: new THREE.Vector3(28, 30, 18).normalize() },
  uSunColor: { value: new THREE.Color("#fff5df") },
  uTranslucency: { value: 0.65 },
};

const genericPetalTexCache = new Map();
const discTexCache = new Map();

/**
 * Injects physically inspired backlit subsurface scattering (petal translucency)
 * so sunlight glows warmly through thin flower petals when backlit.
 */
function applyPetalSSS(mat, strength = 0.62) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = petalUniforms.uSunDir;
    shader.uniforms.uSunColor = petalUniforms.uSunColor;
    shader.uniforms.uTranslucency = petalUniforms.uTranslucency;
    shader.vertexShader =
      `varying vec3 vSssWorldPos;\nvarying vec3 vSssWorldNormal;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <worldpos_vertex>",
      `
      #include <worldpos_vertex>
      vSssWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vSssWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
      `
    );
    shader.fragmentShader =
      `
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uTranslucency;
      varying vec3 vSssWorldPos;
      varying vec3 vSssWorldNormal;
      ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      vec3 sssView = normalize(cameraPosition - vSssWorldPos);
      vec3 sssLight = normalize(uSunDir);
      float backGlow = pow(clamp(dot(sssView, -sssLight + vSssWorldNormal * 0.25), 0.0, 1.0), 2.4);
      float wrapDiff = clamp(dot(vSssWorldNormal, sssLight) * 0.45 + 0.55, 0.0, 1.0);
      outgoingLight += diffuseColor.rgb * uSunColor * (backGlow * 0.85 + wrapDiff * 0.14) * (${strength.toFixed(3)} * uTranslucency);
      #include <opaque_fragment>
      `
    );
  };
  return mat;
}

/**
 * Procedural radial/base-to-tip veined petal texture for roses, tulips, daisies,
 * hibiscus, magnolias, and peonies.
 */
function getGenericPetalTexture(spec) {
  if (genericPetalTexCache.has(spec.id)) return genericPetalTexCache.get(spec.id);
  const w = 128;
  const h = 192;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  if (spec.archetype === "hibiscus") {
    grad.addColorStop(0, spec.inner);
    grad.addColorStop(0.28, spec.inner);
    grad.addColorStop(0.62, spec.outer);
    grad.addColorStop(1, spec.outer);
  } else if (spec.archetype === "magnolia") {
    grad.addColorStop(0, spec.outer);
    grad.addColorStop(0.38, spec.outer);
    grad.addColorStop(0.75, spec.inner);
    grad.addColorStop(1, "#fffdfc");
  } else if (spec.archetype === "tulip") {
    grad.addColorStop(0, spec.inner);
    grad.addColorStop(0.35, spec.outer);
    grad.addColorStop(0.88, spec.outer);
    grad.addColorStop(1, spec.inner);
  } else {
    grad.addColorStop(0, spec.inner);
    grad.addColorStop(0.42, spec.outer);
    grad.addColorStop(1, spec.outer);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle longitudinal translucent veins
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1.2;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * 4, h);
    ctx.quadraticCurveTo(w * 0.5 + i * 11, h * 0.52, w * 0.5 + i * 3, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  genericPetalTexCache.set(spec.id, tex);
  return tex;
}

/**
 * Procedural golden-angle spiral floret dot texture for daisy/sunflower centers.
 */
function getDiscTexture(centerHex = "#eab228") {
  if (discTexCache.has(centerHex)) return discTexCache.get(centerHex);
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const base = new THREE.Color(centerHex);
  const dark = base.clone().multiplyScalar(0.62);
  const light = base.clone().multiplyScalar(1.18);

  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 4, size * 0.5, size * 0.5, size * 0.52);
  grad.addColorStop(0, `#${dark.getHexString()}`);
  grad.addColorStop(0.65, `#${base.getHexString()}`);
  grad.addColorStop(1, `#${light.getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const florets = 140;
  for (let i = 0; i < florets; i++) {
    const r = Math.sqrt(i / florets) * (size * 0.46);
    const theta = i * 2.39996;
    const x = size * 0.5 + Math.cos(theta) * r;
    const y = size * 0.5 + Math.sin(theta) * r;
    ctx.fillStyle = i % 2 === 0 ? "rgba(65, 42, 8, 0.36)" : "rgba(255, 240, 175, 0.35)";
    ctx.beginPath();
    ctx.arc(x, y, 1.8 + (r / size) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  discTexCache.set(centerHex, tex);
  return tex;
}

/**
 * Builds a compact, realistic 3D Three.js flower Group with basal foliage.
 */
export function create3DFlower(spec, scale = 1) {
  const root = new THREE.Group();
  // Shortened natural garden height so lilies sit compactly at the viewer's POV
  const isLilyType = spec.archetype === "lily" || spec.archetype === "calla";
  const rawHeight = isLilyType ? spec.height * 0.42 : spec.aquatic ? spec.height * 0.5 : spec.height * 0.46;
  const stemHeight = Math.max(0.14, rawHeight * (0.86 + Math.random() * 0.24));

  if (spec.aquatic) {
    const padMat = new THREE.MeshStandardMaterial({
      map: getLilyPadTexture(),
      roughness: 0.42,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const pad = new THREE.Mesh(getLilyPadGeometry(), padMat);
    pad.position.y = 0.025;
    pad.rotation.y = Math.random() * Math.PI * 2;
    pad.receiveShadow = true;
    root.add(pad);

    // Secondary smaller floating pad on water-lilies & lotus for natural cluster feel
    if (spec.archetype === "water-lily" || spec.archetype === "lotus") {
      const pad2 = new THREE.Mesh(getLilyPadGeometry(), padMat);
      const sideA = Math.random() * Math.PI * 2;
      pad2.scale.setScalar(0.62 + Math.random() * 0.2);
      pad2.position.set(Math.cos(sideA) * 0.48, 0.022, Math.sin(sideA) * 0.48);
      pad2.rotation.y = Math.random() * Math.PI * 2;
      pad2.receiveShadow = true;
      root.add(pad2);
    }
  }

  const swayPivot = new THREE.Group();
  root.add(swayPivot);

  const stemMat = new THREE.MeshStandardMaterial({
    color: spec.stem,
    roughness: 0.72,
  });

  const leafMat = new THREE.MeshPhysicalMaterial({
    color: spec.archetype === "lavender" ? "#5d825a" : "#386f34",
    roughness: spec.archetype === "lily" || spec.archetype === "calla" ? 0.34 : 0.68,
    metalness: 0.02,
    clearcoat: spec.archetype === "lily" || spec.archetype === "calla" ? 0.28 : 0,
    side: THREE.DoubleSide,
  });

  // Basal foliage rosette (special lanceolate leaves for lilies, heart-leaves for calla)
  if (!spec.aquatic && spec.archetype !== "lily") {
    const leafCount = spec.archetype === "lavender" ? 6 : 4;
    for (let l = 0; l < leafCount; l++) {
      const leaf = new THREE.Mesh(getPointedPetalGeometry(), leafMat);
      const a = (l / leafCount) * Math.PI * 2 + Math.random() * 0.35;
      leaf.scale.set(0.55, 0.68, 0.6);
      leaf.position.set(0, 0.03, 0);
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = a;
      leaf.rotation.x = 0.75 + Math.random() * 0.35;
      leaf.castShadow = true;
      swayPivot.add(leaf);
    }
  } else if (spec.archetype === "calla") {
    for (let l = 0; l < 3; l++) {
      const leaf = new THREE.Mesh(getCallaLeafGeometry(), leafMat);
      const a = (l / 3) * Math.PI * 2 + 0.4;
      leaf.position.set(0, 0.04, 0);
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = a;
      leaf.rotation.x = 0.58 + Math.random() * 0.25;
      leaf.castShadow = true;
      swayPivot.add(leaf);
    }
  }

  if (stemHeight > 0.16) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.022, stemHeight * 0.5, 0.015),
      new THREE.Vector3(0, stemHeight, 0),
    ]);
    const stemGeom = new THREE.TubeGeometry(curve, 8, spec.archetype === "lily" ? 0.018 : 0.015, 7, false);
    const stemMesh = new THREE.Mesh(stemGeom, stemMat);
    stemMesh.castShadow = true;
    swayPivot.add(stemMesh);

    if (spec.archetype === "lily") {
      // Compact spiraled glossy lance-shaped leaves along the shortened lily stem
      const leafTiers = 4;
      for (let i = 0; i < leafTiers; i++) {
        const t = 0.2 + (i / leafTiers) * 0.58;
        const p = curve.getPoint(t);
        const leaf = new THREE.Mesh(getLilyLeafGeometry(), leafMat);
        leaf.position.copy(p);
        leaf.rotation.order = "YXZ";
        leaf.rotation.y = i * 2.399 + Math.random() * 0.2;
        leaf.rotation.x = 0.24 - t * 0.18;
        const lScale = 0.85 - t * 0.28;
        leaf.scale.setScalar(lScale);
        leaf.castShadow = true;
        swayPivot.add(leaf);
      }
    } else if (!spec.aquatic) {
      const midLeaf = new THREE.Mesh(getPointedPetalGeometry(), leafMat);
      midLeaf.scale.set(0.65, 0.6, 0.65);
      midLeaf.position.set(0.01, stemHeight * 0.48, 0);
      midLeaf.rotation.set(0.95, 0.5, -0.6);
      midLeaf.castShadow = true;
      swayPivot.add(midLeaf);
    }
  }

  // Flower Head
  const head = new THREE.Group();
  head.position.set(0, stemHeight, 0);
  head.rotation.x = spec.archetype === "lily" ? 0.3 : 0.16;
  swayPivot.add(head);

  const petalTex = getGenericPetalTexture(spec);
  const outerMat = applyPetalSSS(
    new THREE.MeshPhysicalMaterial({
      map: petalTex,
      roughness: 0.4,
      metalness: 0.02,
      sheen: 0.48,
      sheenRoughness: 0.48,
      sheenColor: new THREE.Color(spec.inner),
      side: THREE.DoubleSide,
    }),
    spec.archetype === "daisy" || spec.archetype === "hibiscus" ? 0.78 : 0.58
  );
  const innerMat = applyPetalSSS(
    new THREE.MeshPhysicalMaterial({
      map: petalTex,
      color: spec.inner,
      roughness: 0.36,
      metalness: 0.02,
      sheen: 0.52,
      sheenRoughness: 0.44,
      sheenColor: new THREE.Color("#ffffff"),
      side: THREE.DoubleSide,
    }),
    0.66
  );
  const centerMat = new THREE.MeshStandardMaterial({
    map: spec.archetype === "daisy" || spec.archetype === "sunflower" ? getDiscTexture(spec.center) : null,
    color: spec.archetype === "daisy" || spec.archetype === "sunflower" ? "#ffffff" : spec.center,
    roughness: 0.78,
  });

  const arch = spec.archetype;

  if (arch === "magnolia") {
    for (let ring = 0; ring < 2; ring++) {
      const count = ring === 0 ? 6 : 5;
      const tilt = ring === 0 ? 0.65 : 0.38;
      const mat = ring === 0 ? outerMat : innerMat;
      for (let i = 0; i < count; i++) {
        const petal = new THREE.Mesh(getCupPetalGeometry(), mat);
        petal.scale.set(0.95, 1.05, 0.95);
        petal.rotation.order = "YXZ";
        petal.rotation.y = (i / count) * Math.PI * 2 + ring * 0.45;
        petal.rotation.x = tilt;
        petal.castShadow = true;
        head.add(petal);
      }
    }
    const carpel = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), centerMat);
    carpel.position.y = 0.08;
    head.add(carpel);
  } else if (arch === "lily") {
    // Botanical green receptacle / pedicel swelling at base of the trumpet
    const receptacle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.02, 0.065, 8),
      stemMat
    );
    receptacle.position.y = -0.02;
    head.add(receptacle);

    const reflex = 0.78;
    const ripple = 0.009;

    const lilyTex = getLilyTepalTexture(spec);
    const lilyBump = getLilyBumpTexture(spec.spotted);
    const tepalMat = applyPetalSSS(
      new THREE.MeshPhysicalMaterial({
        map: lilyTex,
        bumpMap: lilyBump,
        bumpScale: spec.spotted ? 0.012 : 0.006,
        roughness: 0.36,
        metalness: 0.02,
        sheen: 0.55,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color("#fff6e8"),
        side: THREE.DoubleSide,
      }),
      0.72
    );

    const outerTepalGeom = getLilyTepalGeometry(false, reflex, ripple);
    const innerTepalGeom = getLilyTepalGeometry(true, reflex * 0.94, ripple * 1.15);

    // 3 outer sepals + 3 slightly broader inner petals alternating at 60°
    for (let i = 0; i < 6; i++) {
      const isInner = i % 2 === 1;
      const petal = new THREE.Mesh(isInner ? innerTepalGeom : outerTepalGeom, tepalMat);
      petal.rotation.order = "YXZ";
      petal.rotation.y = (i / 6) * Math.PI * 2;
      petal.rotation.x = isInner ? 0.14 : 0.24;
      petal.position.y = 0.01;
      petal.castShadow = true;
      petal.receiveShadow = true;
      head.add(petal);
    }

    // 6 graceful arching filaments + versatile T-shaped pollen-dusted anthers
    const filMat = new THREE.MeshStandardMaterial({
      color: "#e9ebd4",
      roughness: 0.48,
    });
    const antherMat = new THREE.MeshStandardMaterial({
      color: spec.center,
      roughness: 0.92,
      metalness: 0.02,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.52;
      addLilyStamen(head, a, 0.36, 0.31, filMat, antherMat);
    }

    // Central pistil: elongated curved style with 3-lobed glistening stigma
    const pistilCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(0.01, 0.17, 0.018),
      new THREE.Vector3(0.02, 0.33, 0.048),
    ]);
    const styleMesh = new THREE.Mesh(
      new THREE.TubeGeometry(pistilCurve, 8, 0.012, 6, false),
      new THREE.MeshStandardMaterial({ color: "#b7cf92", roughness: 0.45 })
    );
    head.add(styleMesh);
    const stigmaTip = pistilCurve.getPoint(1);
    const stigmaMat = new THREE.MeshStandardMaterial({
      color: "#7fa35a",
      roughness: 0.35,
    });
    for (let lobe = 0; lobe < 3; lobe++) {
      const la = (lobe / 3) * Math.PI * 2;
      const lobeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.018, 7, 7), stigmaMat);
      lobeMesh.position.set(
        stigmaTip.x + Math.cos(la) * 0.015,
        stigmaTip.y,
        stigmaTip.z + Math.sin(la) * 0.015
      );
      head.add(lobeMesh);
    }
  } else if (arch === "calla") {
    const spatheMat = applyPetalSSS(
      new THREE.MeshPhysicalMaterial({
        map: getCallaSpatheTexture(),
        roughness: 0.38,
        metalness: 0.02,
        sheen: 0.45,
        sheenColor: new THREE.Color("#f7f9f2"),
        side: THREE.DoubleSide,
      }),
      0.66
    );
    const spathe = new THREE.Mesh(getCallaSpatheGeometry(), spatheMat);
    spathe.position.y = 0.0;
    spathe.castShadow = true;
    spathe.receiveShadow = true;
    head.add(spathe);

    const spadixMat = new THREE.MeshStandardMaterial({
      color: spec.center,
      roughness: 0.88,
    });
    const spadix = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.016, 0.27, 10), spadixMat);
    spadix.position.set(0, 0.16, 0.015);
    spadix.rotation.x = 0.12;
    head.add(spadix);
    const spadixTip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), spadixMat);
    spadixTip.position.set(0, 0.295, 0.031);
    head.add(spadixTip);
  } else if (arch === "lotus" || arch === "water-lily") {
    const wlTex = getWaterLilyPetalTexture(spec);
    const wlMat = applyPetalSSS(
      new THREE.MeshPhysicalMaterial({
        map: wlTex,
        roughness: 0.34,
        metalness: 0.02,
        sheen: 0.4,
        sheenColor: new THREE.Color(spec.outer),
        side: THREE.DoubleSide,
      }),
      0.68
    );
    const rings = arch === "lotus" ? 3 : 4;
    const petalGeom = arch === "water-lily" ? getWaterLilyPetalGeometry() : getCupPetalGeometry();

    for (let r = 0; r < rings; r++) {
      const count = arch === "water-lily" ? 9 + (rings - r) : 7 + r * 2;
      const tilt = arch === "water-lily" ? 1.36 - r * 0.28 : 1.15 - r * 0.34;
      const pScale = arch === "water-lily" ? 1.12 - r * 0.15 : 0.78 - r * 0.08;
      for (let i = 0; i < count; i++) {
        const petal = new THREE.Mesh(petalGeom, wlMat);
        petal.scale.set(pScale, pScale, pScale);
        petal.rotation.order = "YXZ";
        petal.rotation.y = (i / count) * Math.PI * 2 + r * 0.38;
        petal.rotation.x = tilt;
        petal.position.y = 0.02 + r * 0.006;
        petal.castShadow = true;
        head.add(petal);
      }
    }

    // Golden stamen halo around central receptacle
    const stamenMat = new THREE.MeshStandardMaterial({ color: "#f5c23b", roughness: 0.65 });
    for (let s = 0; s < 14; s++) {
      const a = (s / 14) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.095, 5), stamenMat);
      st.position.set(Math.cos(a) * 0.072, 0.068, Math.sin(a) * 0.072);
      st.rotation.order = "YXZ";
      st.rotation.y = -a;
      st.rotation.z = 0.35;
      head.add(st);
    }

    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.04, 0.055, 10), centerMat);
    pod.position.y = 0.042;
    head.add(pod);
  } else if (arch === "rose" || arch === "peony") {
    // Golden-angle spiral phyllotaxis (137.5°) unfolding from tight upright bud to recurved outer silk petals
    const total = arch === "peony" ? 20 : 16;
    const petalGeom = getBroadPetalGeometry();
    for (let i = 0; i < total; i++) {
      const t = i / (total - 1);
      const petal = new THREE.Mesh(petalGeom, t < 0.4 ? innerMat : outerMat);
      const pScale = 0.34 + t * (arch === "peony" ? 0.56 : 0.48);
      petal.scale.set(pScale, pScale * 1.05, 0.72 + t * 0.25);
      petal.rotation.order = "YXZ";
      petal.rotation.y = i * 2.39996;
      petal.rotation.x = 0.16 + Math.pow(t, 0.85) * 0.92;
      petal.position.y = (1 - t) * 0.055;
      petal.castShadow = true;
      head.add(petal);
    }
    if (arch === "peony") {
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), centerMat);
      core.scale.y = 0.6;
      core.position.y = 0.05;
      head.add(core);
    }
  } else if (arch === "lavender" || arch === "foxglove") {
    // Tapered botanical floral spike with tiny green calyxes and clustered florets
    const calyxMat = new THREE.MeshStandardMaterial({ color: "#4e7049", roughness: 0.85 });
    const levels = 9;
    for (let l = 0; l < levels; l++) {
      const t = l / (levels - 1);
      const y = -0.15 + t * 0.34;
      const ringCount = 5 - Math.floor(t * 2);
      const rRing = 0.036 * (1 - t * 0.35);
      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2 + l * 0.85;
        const calyx = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.025, 5), calyxMat);
        calyx.position.set(Math.cos(a) * (rRing * 0.7), y - 0.01, Math.sin(a) * (rRing * 0.7));
        head.add(calyx);

        const bud = new THREE.Mesh(
          new THREE.SphereGeometry(0.032 - t * 0.008, 6, 6),
          l % 2 === 0 ? outerMat : innerMat
        );
        bud.scale.set(0.85, 1.35, 0.85);
        bud.position.set(Math.cos(a) * rRing, y + 0.008, Math.sin(a) * rRing);
        head.add(bud);
      }
    }
  } else if (arch === "tulip") {
    // Two offset overlapping whorls of spoon-cupped petals
    for (let i = 0; i < 6; i++) {
      const isInner = i % 2 === 1;
      const petal = new THREE.Mesh(getCupPetalGeometry(), isInner ? innerMat : outerMat);
      petal.scale.set(isInner ? 0.88 : 0.94, isInner ? 0.92 : 0.96, 0.92);
      petal.rotation.order = "YXZ";
      petal.rotation.y = (i / 6) * Math.PI * 2;
      petal.rotation.x = isInner ? 0.24 : 0.34;
      petal.castShadow = true;
      head.add(petal);
    }
  } else if (arch === "hibiscus") {
    // 5 broad overlapping veined scarlet petals + ruby throat + golden stamen column
    const pGeom = getBroadPetalGeometry();
    for (let i = 0; i < 5; i++) {
      const petal = new THREE.Mesh(pGeom, outerMat);
      petal.scale.set(1.06, 1.02, 0.92);
      petal.rotation.order = "YXZ";
      petal.rotation.y = (i / 5) * Math.PI * 2;
      petal.rotation.x = 1.02;
      petal.rotation.z = 0.14;
      petal.castShadow = true;
      head.add(petal);
    }
    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.018, 0.28, 7),
      new THREE.MeshStandardMaterial({ color: spec.inner, roughness: 0.45 })
    );
    column.position.y = 0.14;
    head.add(column);
    const pollenMat = new THREE.MeshStandardMaterial({ color: spec.center, roughness: 0.85 });
    for (let p = 0; p < 10; p++) {
      const a = (p / 10) * Math.PI * 2;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 5, 5), pollenMat);
      dot.position.set(Math.cos(a) * 0.024, 0.18 + (p % 3) * 0.028, Math.sin(a) * 0.024);
      head.add(dot);
    }
  } else if (arch === "hydrangea") {
    for (let i = 0; i < 16; i++) {
      const floret = new THREE.Mesh(new THREE.SphereGeometry(0.056, 7, 7), i % 2 === 0 ? outerMat : innerMat);
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 16);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      floret.position.set(
        Math.sin(phi) * Math.cos(theta) * 0.13,
        Math.cos(phi) * 0.1 + 0.06,
        Math.sin(phi) * Math.sin(theta) * 0.13
      );
      head.add(floret);
    }
  } else {
    // Daisy, Coneflower, Sunflower, etc. — slightly varied individual cupped florets
    const count = Math.min(spec.petals, 22);
    const geom = getPointedPetalGeometry();
    const pScale = arch === "sunflower" ? 0.92 : arch === "dahlia" ? 0.8 : 0.78;

    for (let i = 0; i < count; i++) {
      const petal = new THREE.Mesh(geom, i % 2 === 0 ? outerMat : innerMat);
      const lenVar = 0.92 + Math.sin(i * 3.7) * 0.1;
      petal.scale.set(pScale * 1.08, pScale * lenVar, pScale);
      petal.rotation.order = "YXZ";
      petal.rotation.y = (i / count) * Math.PI * 2 + Math.sin(i * 5.3) * 0.05;
      petal.rotation.x = 1.12 + Math.cos(i * 4.1) * 0.09;
      petal.castShadow = true;
      head.add(petal);
    }

    // Raised spiral-textured golden floret disc
    const discRadius = arch === "sunflower" ? 0.12 : arch === "coneflower" ? 0.08 : 0.082;
    const disc = new THREE.Mesh(new THREE.SphereGeometry(discRadius, 12, 10), centerMat);
    disc.scale.y = arch === "coneflower" ? 1.15 : 0.58;
    disc.position.y = arch === "coneflower" ? 0.045 : 0.024;
    head.add(disc);
  }

  root.scale.setScalar(scale);
  return { root, swayPivot, head };
}

/**
 * Crisp 2D portrait renderer (kept for utility compatibility).
 */
export function drawSpeciesPortrait2D(canvas, spec) {
  const c = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  c.clearRect(0, 0, w, h);
  c.fillStyle = spec.outer;
  c.beginPath();
  c.arc(w / 2, h / 2, 24, 0, Math.PI * 2);
  c.fill();
}
