import * as THREE from "three";
import { fbm2D } from "./noise";

// Cached procedural PBR texture sets (albedo sRGB, Sobel tangent normal, roughness).
// Optional high-resolution swap-in: place Poly Haven / ambientCG maps under
// `public/textures/` (e.g. `grass_albedo.jpg`, `rock_normal.jpg`, `bark_albedo.jpg`)
// and load with THREE.TextureLoader if desired.

const cache = new Map();

function buildNormalFromHeight(heightData, size, strength = 2.6) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  const out = img.data;

  const hAt = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightData[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (hAt(x + 1, y) - hAt(x - 1, y)) * strength;
      const dy = (hAt(x, y + 1) - hAt(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * size + x) * 4;
      out[idx] = Math.round(((nx * inv) * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round(((ny * inv) * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round(((nz * inv) * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createCanvasTex(canvas, isColor = true, repeat = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich stratified granite / mossy mountain rock PBR set.
 */
export function getRockPBR(repeat = 4) {
  const key = `rock_${repeat}`;
  if (cache.has(key)) return cache.get(key);

  const size = 256;
  const hData = new Float32Array(size * size);
  const cAlbedo = document.createElement("canvas");
  cAlbedo.width = size;
  cAlbedo.height = size;
  const aCtx = cAlbedo.getContext("2d");
  const aImg = aCtx.createImageData(size, size);

  const cRough = document.createElement("canvas");
  cRough.width = size;
  cRough.height = size;
  const rCtx = cRough.getContext("2d");
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const strata = Math.sin(v * Math.PI * 10 + fbm2D(u * 6, v * 6, 3) * 2.5) * 0.16;
      const n = fbm2D(u * 9 + 2.1, v * 9 + 5.7, 4);
      const crack = Math.abs(fbm2D(u * 14 + 9.2, v * 14 + 1.3, 3) - 0.5) < 0.03 ? -0.26 : 0;
      const h = Math.max(0, Math.min(1, n + strata + crack));
      hData[y * size + x] = h;

      const idx = (y * size + x) * 4;
      // Lichen / warm mineral flecks mixed into cool slate-granite
      const mossMix = h > 0.62 && n > 0.55 ? 0.25 : 0;
      const base = 78 + h * 92;
      aImg.data[idx] = Math.round(base * (1 - mossMix) + 86 * mossMix);
      aImg.data[idx + 1] = Math.round((base + 3) * (1 - mossMix) + 118 * mossMix);
      aImg.data[idx + 2] = Math.round((base + 8) * (1 - mossMix) + 68 * mossMix);
      aImg.data[idx + 3] = 255;

      const rough = Math.round(168 + (1 - h) * 72);
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const map = createCanvasTex(cAlbedo, true, repeat);
  const normalMap = buildNormalFromHeight(hData, size, 4.2);
  normalMap.repeat.set(repeat, repeat);
  const roughnessMap = createCanvasTex(cRough, false, repeat);

  const result = { map, normalMap, roughnessMap };
  cache.set(key, result);
  return result;
}

/**
 * Furrowed woodland tree bark PBR set with subtle moss hints.
 */
export function getBarkPBR(repeat = 2) {
  const key = `bark_${repeat}`;
  if (cache.has(key)) return cache.get(key);

  const size = 256;
  const hData = new Float32Array(size * size);
  const cAlbedo = document.createElement("canvas");
  cAlbedo.width = size;
  cAlbedo.height = size;
  const aCtx = cAlbedo.getContext("2d");
  const aImg = aCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const furrow = fbm2D(u * 22 + 3.4, v * 4.5 + 1.2, 4);
      const ridge = Math.sin(u * Math.PI * 18 + furrow * 3.8) * 0.5 + 0.5;
      const h = furrow * 0.55 + ridge * 0.45;
      hData[y * size + x] = h;

      const moss = v > 0.72 && furrow > 0.52 ? (v - 0.72) * 1.6 : 0;
      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.round((56 + h * 54) * (1 - moss) + 64 * moss);
      aImg.data[idx + 1] = Math.round((42 + h * 42) * (1 - moss) + 104 * moss);
      aImg.data[idx + 2] = Math.round((32 + h * 30) * (1 - moss) + 52 * moss);
      aImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);

  const map = createCanvasTex(cAlbedo, true, repeat);
  const normalMap = buildNormalFromHeight(hData, size, 4.8);
  normalMap.repeat.set(repeat, repeat);

  const result = { map, normalMap };
  cache.set(key, result);
  return result;
}

/**
 * Lush meadow turf + organic humus PBR set for the terrain.
 */
export function getTerrainTurfPBR(repeat = 26) {
  const key = `turf_${repeat}`;
  if (cache.has(key)) return cache.get(key);

  const size = 512;
  const hData = new Float32Array(size * size);
  const cAlbedo = document.createElement("canvas");
  cAlbedo.width = size;
  cAlbedo.height = size;
  const ctx = cAlbedo.getContext("2d");

  ctx.fillStyle = "#8ea378";
  ctx.fillRect(0, 0, size, size);

  // Broad organic color patches
  for (let i = 0; i < 480; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const rad = 12 + Math.random() * 28;
    const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
    if (i % 3 === 0) {
      g.addColorStop(0, "rgba(110, 134, 86, 0.22)");
    } else if (i % 3 === 1) {
      g.addColorStop(0, "rgba(162, 178, 128, 0.18)");
    } else {
      g.addColorStop(0, "rgba(86, 74, 54, 0.14)");
    }
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }

  // Fine directional turf micro-strokes
  for (let i = 0; i < 20000; i++) {
    const gx = Math.random() * size;
    const gy = Math.random() * size;
    const shade = 122 + Math.floor(Math.random() * 92);
    const boost = 22 + Math.floor(Math.random() * 38);
    ctx.strokeStyle = `rgba(${shade - 14}, ${Math.min(255, shade + boost)}, ${shade - 28}, 0.62)`;
    ctx.lineWidth = 0.8 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + (Math.random() - 0.5) * 4, gy - (2 + Math.random() * 5.5));
    ctx.stroke();
  }

  // Organic soil & pebble flecks
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = i % 3 === 0 ? "rgba(62, 50, 34, 0.34)" : "rgba(190, 198, 158, 0.26)";
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, 0.6 + Math.random() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const raw = ctx.getImageData(0, 0, size, size).data;
  for (let i = 0; i < size * size; i++) {
    hData[i] = (raw[i * 4] * 0.3 + raw[i * 4 + 1] * 0.55 + raw[i * 4 + 2] * 0.15) / 255;
  }

  const map = createCanvasTex(cAlbedo, true, repeat);
  const normalMap = buildNormalFromHeight(hData, size, 3.0);
  normalMap.repeat.set(repeat, repeat);

  const result = { map, normalMap };
  cache.set(key, result);
  return result;
}

/**
 * Alpha-cutout feathered pine bough texture for realistic conifer trees.
 */
export function getPineBoughTexture() {
  if (cache.has("pine_bough")) return cache.get("pine_bough");

  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, size, size);

  // Central woody twig
  ctx.strokeStyle = "#4d3826";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.96);
  ctx.quadraticCurveTo(size * 0.52, size * 0.5, size * 0.5, size * 0.08);
  ctx.stroke();

  // Radiating pine needle fans
  for (let i = 0; i < 420; i++) {
    const t = i / 420;
    const baseY = size * (0.94 - t * 0.84);
    const spread = Math.sin(Math.pow(t, 0.72) * Math.PI) * 108 + 14;
    const side = i % 2 === 0 ? 1 : -1;
    const len = spread * (0.55 + Math.random() * 0.52);
    const angle = side * (0.55 + Math.random() * 0.85) - Math.PI * 0.5;
    const g = 74 + Math.floor(Math.random() * 58 + t * 28);
    ctx.strokeStyle = `rgb(${28 + Math.floor(Math.random() * 22)}, ${g}, ${32 + Math.floor(Math.random() * 18)})`;
    ctx.lineWidth = 2.6 + Math.random() * 1.8;
    ctx.beginPath();
    ctx.moveTo(size * 0.5 + side * 2, baseY);
    ctx.lineTo(size * 0.5 + Math.cos(angle) * len, baseY + Math.sin(angle) * len * 0.6);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cache.set("pine_bough", tex);
  return tex;
}

/**
 * Alpha-cutout layered broadleaf cluster texture for deciduous, magnolia, cherry & maple trees.
 */
export function getLeafClusterTexture(tintHex = "#ffffff") {
  const key = `leaf_cluster_${tintHex}`;
  if (cache.has(key)) return cache.get(key);

  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, size, size);

  const baseColor = new THREE.Color(tintHex);
  const cx = size * 0.5;
  const cy = size * 0.52;

  for (let i = 0; i < 68; i++) {
    const a = (i / 68) * Math.PI * 2 + Math.random() * 0.5;
    const r = Math.pow(Math.random(), 0.58) * 88;
    const lx = cx + Math.cos(a) * r;
    const ly = cy + Math.sin(a) * r * 0.9;
    const shade = 0.72 + Math.random() * 0.42;
    const col = baseColor.clone().multiplyScalar(shade);
    ctx.fillStyle = `#${col.getHexString()}`;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a + Math.random() * 0.8);
    ctx.beginPath();
    ctx.ellipse(0, 0, 18 + Math.random() * 14, 10 + Math.random() * 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}
