// Fast deterministic 2D noise, fBm, and ridged multifractal utilities
// used for natural terrain elevation, mountain ridges, rock displacement, and PBR textures.

export const GARDEN_RADIUS = 56;
export const POND_RADIUS = 7.4;
export const PATH_RADIUS = 11.4;

function hash2(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

export function noise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fz = smoothstep(z - iz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

export function fbm2D(x, z, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise2D(x * freq, z * freq);
    norm += amp;
    freq *= 2.03;
    amp *= 0.5;
  }
  return value / norm;
}

export function ridged2D(x, z, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise2D(x * freq, z * freq) * 2 - 1);
    value += amp * n * n;
    norm += amp;
    freq *= 2.08;
    amp *= 0.5;
  }
  return value / norm;
}

export function getPondBoundary(x, z) {
  const angle = Math.atan2(z, x);
  return POND_RADIUS + Math.sin(angle * 3) * 0.55 + Math.cos(angle * 5) * 0.35;
}

export function isPondPoint(x, z) {
  return Math.hypot(x, z) < getPondBoundary(x, z) - 0.1;
}

export function isPathPoint(x, z) {
  const r = Math.hypot(x, z);
  const angle = Math.atan2(z, x);
  const pathR = PATH_RADIUS + Math.sin(angle * 4) * 0.65;
  return Math.abs(r - pathR) < 1.1 && !isPondPoint(x, z);
}

/**
 * Shared continuous terrain heightfield:
 * - Soft walkable sanctuary valley around the central pond (r < 22m)
 * - Rolling forest foothills (22m - 48m)
 * - Dramatic ridged alpine mountain ranges ringing the 360° horizon (48m - 155m)
 */
export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const angle = Math.atan2(z, x);

  // Subtle organic undulation across the walkable meadow
  let h =
    (fbm2D(x * 0.055 + 11.3, z * 0.055 + 4.7, 3) - 0.5) * 0.95 +
    Math.sin(x * 0.11) * 0.12 +
    Math.cos(z * 0.11) * 0.12;

  // Smooth gently along the circular stepping-stone garden path
  const pathR = PATH_RADIUS + Math.sin(angle * 4) * 0.65;
  const distPath = Math.abs(r - pathR);
  if (distPath < 1.45) {
    h *= 0.38;
  }

  // Rolling forest foothills beyond the garden fence
  if (r > 20) {
    const tHill = Math.min(1, (r - 20) / 30);
    const hillEase = tHill * tHill * (3 - 2 * tHill);
    const hillNoise = fbm2D(x * 0.028 + 3.1, z * 0.028 + 8.4, 4);
    h += hillEase * (3.2 + hillNoise * 5.8);
  }

  // Massive distant ridged mountain ranges encircling all 360°
  if (r > 42) {
    const tMtn = Math.min(1, (r - 42) / 52);
    const mtnEase = Math.pow(tMtn, 1.55);
    const ridge = ridged2D(x * 0.017 + 19.2, z * 0.017 - 7.5, 5);
    const massMod = 0.62 + 0.38 * Math.sin(angle * 3 + 0.8) + 0.22 * Math.cos(angle * 5 - 1.2);
    h += mtnEase * (8.5 + ridge * 34.0) * massMod;
  }

  // Carve central pond basin around (0, 0)
  const pondR = getPondBoundary(x, z);
  if (r < pondR + 1.5) {
    const depth = Math.max(0, 1 - r / (pondR + 1.5));
    h -= depth * depth * 1.45;
  }

  return h;
}

/**
 * Estimates terrain slope (0 = flat, 1 = vertical cliff) via finite differences.
 */
export function getTerrainSlope(x, z, eps = 0.9) {
  const hx = getTerrainHeight(x + eps, z) - getTerrainHeight(x - eps, z);
  const hz = getTerrainHeight(x, z + eps) - getTerrainHeight(x, z - eps);
  const grad = Math.hypot(hx, hz) / (2 * eps);
  return grad / Math.sqrt(1 + grad * grad);
}
