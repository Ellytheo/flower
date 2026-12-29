import * as THREE from "three";
import {
  PATH_RADIUS,
  POND_RADIUS,
  fbm2D,
  getPondBoundary,
  getTerrainHeight,
  getTerrainSlope,
  isPathPoint,
  isPondPoint,
} from "./noise";
import {
  getBarkPBR,
  getLeafClusterTexture,
  getPineBoughTexture,
  getRockPBR,
  getTerrainTurfPBR,
} from "./pbrTextures";

/**
 * Builds the 360° atmospheric sky dome with glowing sun/moon disc
 * and animated multi-layer drifting FBM clouds.
 */
export function createAtmosphericSky(initialTheme) {
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(initialTheme.skyTop) },
    uHorizonColor: { value: new THREE.Color(initialTheme.skyHorizon) },
    uSunDir: { value: new THREE.Vector3(...initialTheme.sunPos).normalize() },
    uSunColor: { value: new THREE.Color(initialTheme.sunColor) },
    uCloudColor: { value: new THREE.Color("#ffffff") },
    uCloudOpacity: { value: 0.72 },
    uTime: { value: 0 },
  };

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(210, 40, 24),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uCloudColor;
        uniform float uCloudOpacity;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.04;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float elev = max(0.0, dir.y);
          vec3 col = mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.62, elev));

          // Soft atmospheric Rayleigh/Mie glow near sun
          float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
          col += uSunColor * pow(sunDot, 12.0) * 0.28;
          col += uSunColor * pow(sunDot, 180.0) * 0.85;

          // Drifting FBM clouds above the horizon
          if (dir.y > 0.03) {
            vec2 cloudUV = dir.xz / (dir.y + 0.16) * 1.45;
            vec2 drift = vec2(uTime * 0.014, uTime * 0.005);
            float c1 = fbm(cloudUV + drift);
            float c2 = fbm(cloudUV * 2.1 - drift * 0.6);
            float cloud = smoothstep(0.49, 0.78, c1 * 0.72 + c2 * 0.28);
            float horizonFade = smoothstep(0.03, 0.26, dir.y);
            vec3 litCloud = mix(uCloudColor * 0.78, uCloudColor + uSunColor * 0.18, pow(sunDot, 3.0) * 0.6 + 0.35);
            col = mix(col, litCloud, cloud * horizonFade * uCloudOpacity);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );

  // Subtle night starfield
  const starCount = 420;
  const starGeom = new THREE.BufferGeometry();
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.45;
    const r = 188;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  starGeom.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: "#ffffff",
    size: 0.78,
    transparent: true,
    opacity: 0,
  });
  const stars = new THREE.Points(starGeom, starMat);

  return { skyDome, skyUniforms, stars, starMat };
}

/**
 * Builds the expansive 240m×240m continuous valley + ridged mountain range terrain
 * with slope- and elevation-based blending between grass, loam, moss, granite cliff, and snow peaks.
 */
export function buildMountainTerrain(getZoneAtPos) {
  const turfPBR = getTerrainTurfPBR(36);
  const terrainGeom = new THREE.PlaneGeometry(240, 240, 152, 152);
  terrainGeom.rotateX(-Math.PI / 2);

  const pos = terrainGeom.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cGrass = new THREE.Color("#3a5a2d");
  const cMeadowLight = new THREE.Color("#546e38");
  const cWoodland = new THREE.Color("#294222");
  const cSoil = new THREE.Color("#4a3827");
  const cRichLoam = new THREE.Color("#332418");
  const cPath = new THREE.Color("#4e6437");
  const cMoss = new THREE.Color("#37522b");
  const cRock = new THREE.Color("#56595b");
  const cCliff = new THREE.Color("#414448");
  const cSnow = new THREE.Color("#d5dde5");
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const r = Math.hypot(x, z);
    const slope = getTerrainSlope(x, z, 1.1);
    const patch = fbm2D(x * 0.08 + 5.2, z * 0.08 - 3.1, 3);

    tmpCol.copy(cGrass).lerp(cMeadowLight, patch * 0.55);

    const zone = getZoneAtPos(x, z);
    if (zone?.id === "woodland") tmpCol.lerp(cWoodland, 0.42);

    // Subtle loam borders around the circular flowerbed path
    const angle = Math.atan2(z, x);
    const pathR = PATH_RADIUS + Math.sin(angle * 4) * 0.65;
    const distPath = Math.abs(r - pathR);
    if (distPath >= 1.3 && distPath < 3.0 && !isPondPoint(x, z)) {
      tmpCol.lerp(cSoil, 0.24 + (patch - 0.5) * 0.14);
    }
    if (isPathPoint(x, z)) {
      tmpCol.lerp(cPath, 0.44);
    }

    // Wet pond basin loam
    if (y < -0.15) tmpCol.lerp(cRichLoam, 0.85);

    // Distant forest foothills darken naturally into mossy pine floor
    if (r > 22) {
      const hillMix = Math.min(1, (r - 22) / 28);
      tmpCol.lerp(cMoss, hillMix * 0.48);
    }

    // Slope-based granite rock / cliff face blending
    if (slope > 0.26) {
      const rockMix = Math.min(1, (slope - 0.26) / 0.28);
      tmpCol.lerp(slope > 0.48 ? cCliff : cRock, rockMix * 0.92);
    }

    // Subtle alpine granite & snow-dusted ridges on the tallest distant peaks
    if (y > 14) {
      const alpineMix = Math.min(1, (y - 14) / 14);
      tmpCol.lerp(cRock, alpineMix * 0.65);
    }
    if (y > 23 && slope < 0.52) {
      const snowMix = Math.min(1, (y - 23) / 10) * (1 - slope * 0.7);
      tmpCol.lerp(cSnow, snowMix * 0.82);
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  terrainGeom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  terrainGeom.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: turfPBR.map,
    normalMap: turfPBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.94,
    metalness: 0.02,
  });

  const terrainMesh = new THREE.Mesh(terrainGeom, terrainMat);
  terrainMesh.receiveShadow = true;
  return terrainMesh;
}

/**
 * Upgraded pond water mesh with GPU multi-wave ripples, Fresnel sky reflection,
 * shoreline shallows tint, and soft sun sparkle.
 */
export function buildRealisticPondWater(initialTheme) {
  const waterUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(...initialTheme.sunPos).normalize() },
    uSunColor: { value: new THREE.Color(initialTheme.sunColor) },
    uSkyColor: { value: new THREE.Color(initialTheme.skyHorizon) },
  };

  const waterGeom = new THREE.CircleGeometry(POND_RADIUS + 1.65, 56);
  waterGeom.rotateX(-Math.PI / 2);

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vLocalXZ;
      varying float vWaveH;
      void main() {
        vec3 p = position;
        float d = length(p.xz);
        float w1 = sin(d * 1.5 - uTime * 1.65) * 0.018;
        float w2 = cos(p.x * 1.1 + uTime * 1.35) * 0.012;
        float w3 = sin((p.x + p.z) * 1.8 - uTime * 2.1) * 0.008;
        p.y += w1 + w2 + w3;
        vWaveH = w1 + w2 + w3;
        vLocalXZ = p.xz;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      varying vec3 vWorldPos;
      varying vec2 vLocalXZ;
      varying float vWaveH;

      void main() {
        float dist = length(vLocalXZ);
        float depth = clamp(1.0 - dist / 8.2, 0.0, 1.0);

        // Approximate perturbed surface normal from analytic ripple derivatives
        vec3 n = normalize(vec3(
          cos(vLocalXZ.x * 2.4 + uTime * 1.7) * 0.09,
          1.0,
          sin(vLocalXZ.y * 2.4 - uTime * 1.5) * 0.09
        ));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(0.0, dot(viewDir, n)), 3.2);

        vec3 shallowCol = vec3(0.24, 0.56, 0.58);
        vec3 deepCol = vec3(0.08, 0.25, 0.39);
        vec3 baseWater = mix(shallowCol, deepCol, smoothstep(0.0, 0.72, depth));

        // Sky Fresnel reflection
        vec3 col = mix(baseWater, uSkyColor * 0.92, fresnel * 0.68);

        // Crisp sun specular sparkle across ripples
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(0.0, dot(n, halfVec)), 90.0);
        col += uSunColor * spec * 1.1;

        // Subtle shoreline highlight tint
        float shore = smoothstep(0.0, 0.14, depth);
        float alpha = mix(0.45, 0.88, shore);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const waterMesh = new THREE.Mesh(waterGeom, waterMat);
  waterMesh.position.set(0, -0.32, 0);
  return { waterMesh, waterUniforms };
}

/**
 * Creates sculpted noise-displaced granite boulder geometry.
 */
function createSculptedRockGeometry(seed = 0, radius = 0.55) {
  const geom = new THREE.IcosahedronGeometry(radius, 2);
  const p = geom.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i);
    const vy = p.getY(i);
    const vz = p.getZ(i);
    const n = fbm2D(vx * 2.2 + seed, vz * 2.2 - seed * 0.7 + vy * 1.5, 3);
    const scale = 0.74 + n * 0.52;
    p.setXYZ(i, vx * scale * 1.18, vy * scale * 0.72, vz * scale);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Populates a rich, multi-species realistic forest (alpha-cutout pine boughs,
 * curved branching broadleaf/magnolia/cherry/maple canopies), ferns, mossy boulders,
 * and fallen weathered logs across the 360° hills and mountain foothills.
 */
export function buildForestAndFloor(envGroup) {
  const barkPBR = getBarkPBR(2);
  const rockPBR = getRockPBR(2);

  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkPBR.map,
    normalMap: barkPBR.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.92,
  });

  const foliageUniforms = { uTime: { value: 0 }, uGust: { value: 0 } };
  const addWindSway = (mat, strength = 0.14) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = foliageUniforms.uTime;
      shader.uniforms.uGust = foliageUniforms.uGust;
      shader.vertexShader = `uniform float uTime;\nuniform float uGust;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        float swayAmt = (sin(uTime * 1.4 + wp.x * 0.45 + wp.z * 0.35) * 0.5 + 0.5) * ${strength.toFixed(3)} + uGust * 0.14;
        transformed.x += swayAmt * max(0.0, position.y * 0.35);
        `
      );
    };
  };

  const pineBoughMat = new THREE.MeshStandardMaterial({
    map: getPineBoughTexture(),
    alphaTest: 0.36,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  addWindSway(pineBoughMat, 0.12);

  const leafMats = {
    woodland: new THREE.MeshStandardMaterial({
      map: getLeafClusterTexture("#477d38"),
      alphaTest: 0.35,
      roughness: 0.78,
      side: THREE.DoubleSide,
    }),
    sunlit: new THREE.MeshStandardMaterial({
      map: getLeafClusterTexture("#6fa33c"),
      alphaTest: 0.35,
      roughness: 0.76,
      side: THREE.DoubleSide,
    }),
    magnolia: new THREE.MeshStandardMaterial({
      map: getLeafClusterTexture("#f4ccd8"),
      alphaTest: 0.35,
      roughness: 0.68,
      side: THREE.DoubleSide,
    }),
    cherry: new THREE.MeshStandardMaterial({
      map: getLeafClusterTexture("#f7b7cb"),
      alphaTest: 0.35,
      roughness: 0.68,
      side: THREE.DoubleSide,
    }),
    maple: new THREE.MeshStandardMaterial({
      map: getLeafClusterTexture("#9b3b34"),
      alphaTest: 0.35,
      roughness: 0.74,
      side: THREE.DoubleSide,
    }),
  };
  Object.values(leafMats).forEach((m) => addWindSway(m, 0.16));

  // Shared card geometries
  const pineCardGeom = new THREE.PlaneGeometry(2.6, 2.2);
  pineCardGeom.translate(0, 0.85, 0);
  const leafCardGeom = new THREE.PlaneGeometry(2.5, 2.4);

  function addRealisticPine(x, z, scale = 1) {
    const y = getTerrainHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const h = 6.2 + Math.random() * 3.4;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.28, h, 8), trunkMat);
    trunk.position.y = h * 0.48;
    trunk.castShadow = true;
    tree.add(trunk);

    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const ty = 1.9 + frac * (h - 2.3);
      const boughCount = 4 + (t < 2 ? 2 : 0);
      const bScale = (1.28 - frac * 0.74) * (0.92 + Math.random() * 0.18);
      for (let b = 0; b < boughCount; b++) {
        const a = (b / boughCount) * Math.PI * 2 + t * 0.72 + Math.random() * 0.25;
        const card = new THREE.Mesh(pineCardGeom, pineBoughMat);
        card.position.set(Math.cos(a) * 0.15, ty, Math.sin(a) * 0.15);
        card.rotation.order = "YXZ";
        card.rotation.y = -a + Math.PI * 0.5;
        card.rotation.x = 0.88 - frac * 0.32;
        card.scale.setScalar(bScale);
        card.castShadow = t < 3;
        tree.add(card);
      }
    }

    tree.scale.setScalar(scale);
    tree.rotation.y = Math.random() * Math.PI * 2;
    envGroup.add(tree);
  }

  function addRealisticBroadleaf(x, z, type = "woodland", scale = 1) {
    const y = getTerrainHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const h = 3.2 + Math.random() * 1.4;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3((Math.random() - 0.5) * 0.28, h * 0.5, (Math.random() - 0.5) * 0.28),
      new THREE.Vector3((Math.random() - 0.5) * 0.18, h, (Math.random() - 0.5) * 0.18),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 7, 0.2, 7, false), trunkMat);
    trunk.castShadow = true;
    tree.add(trunk);

    const mat = leafMats[type] || leafMats.woodland;
    const top = curve.getPoint(1);

    // Secondary radiating branches + layered alpha-cutout leaf cards
    const branchCount = 4;
    for (let i = 0; i < branchCount; i++) {
      const a = (i / branchCount) * Math.PI * 2 + Math.random() * 0.35;
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(top.x, top.y - 0.65, top.z),
        new THREE.Vector3(top.x + Math.cos(a) * 1.05, top.y + 0.35, top.z + Math.sin(a) * 1.05),
      ]);
      const branch = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 4, 0.085, 5, false), trunkMat);
      tree.add(branch);

      const end = bCurve.getPoint(1);
      for (let c = 0; c < 2; c++) {
        const card = new THREE.Mesh(leafCardGeom, mat);
        card.position.set(end.x, end.y + 0.25 + c * 0.2, end.z);
        card.rotation.set((Math.random() - 0.5) * 0.45, a + c * Math.PI * 0.5, (Math.random() - 0.5) * 0.3);
        card.scale.setScalar(0.92 + Math.random() * 0.35);
        card.castShadow = true;
        tree.add(card);
      }
    }

    // Crown cap cards
    for (let c = 0; c < 3; c++) {
      const card = new THREE.Mesh(leafCardGeom, mat);
      card.position.set(top.x, top.y + 0.85 + c * 0.16, top.z);
      card.rotation.set(0.35 * (c === 2 ? 1.5 : 0.6), (c * Math.PI) / 3, 0);
      card.scale.setScalar(1.05 + Math.random() * 0.25);
      card.castShadow = true;
      tree.add(card);
    }

    tree.scale.setScalar(scale);
    envGroup.add(tree);
  }

  // Dense multi-layered 360° forest encircling foothills & mountain bases
  // Inner scenic framing ring (23m – 31m)
  for (let i = 0; i < 38; i++) {
    const a = (i / 38) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const r = 23.2 + Math.random() * 7.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (getTerrainSlope(x, z) > 0.46) continue;
    const deg = ((a * 180) / Math.PI + 360) % 360;
    const s = 0.88 + Math.random() * 0.38;
    if (i % 7 === 0) addRealisticBroadleaf(x, z, "maple", s);
    else if (deg > 20 && deg < 115 && i % 2 === 0)
      addRealisticBroadleaf(x, z, Math.random() > 0.45 ? "magnolia" : "cherry", s);
    else if (i % 3 === 0) addRealisticBroadleaf(x, z, Math.random() > 0.45 ? "sunlit" : "woodland", s);
    else addRealisticPine(x, z, s);
  }

  // Mid mountain forest belt (32m – 58m) — mostly taller conifers & woodland trees
  for (let i = 0; i < 58; i++) {
    const a = (i / 58) * Math.PI * 2 + (Math.random() - 0.5) * 0.09;
    const r = 32 + Math.random() * 25;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (getTerrainSlope(x, z) > 0.45) continue;
    const s = 1.05 + Math.random() * 0.65;
    if (i % 5 === 0) addRealisticBroadleaf(x, z, i % 10 === 0 ? "maple" : "woodland", s * 0.95);
    else addRealisticPine(x, z, s);
  }

  // Sculpted Mossy Granite Boulders around pond shoreline & forest floor
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPBR.map,
    normalMap: rockPBR.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: rockPBR.roughnessMap,
    roughness: 0.9,
  });
  const rockGeoms = [
    createSculptedRockGeometry(1.1, 0.58),
    createSculptedRockGeometry(4.7, 0.68),
    createSculptedRockGeometry(9.3, 0.48),
  ];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
    const br = getPondBoundary(Math.cos(a), Math.sin(a)) + 0.18 + Math.random() * 0.45;
    const rx = Math.cos(a) * br;
    const rz = Math.sin(a) * br;
    const ry = getTerrainHeight(rx, rz);
    const rock = new THREE.Mesh(rockGeoms[i % rockGeoms.length], rockMat);
    rock.position.set(rx, ry + 0.14, rz);
    rock.rotation.set(Math.random() * 0.3, Math.random() * Math.PI * 2, Math.random() * 0.25);
    rock.scale.setScalar(0.85 + Math.random() * 0.65);
    rock.castShadow = true;
    rock.receiveShadow = true;
    envGroup.add(rock);
  }
  // Larger hillside granite outcrops
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 19 + Math.random() * 20;
    const rx = Math.cos(a) * r;
    const rz = Math.sin(a) * r;
    const rock = new THREE.Mesh(rockGeoms[i % rockGeoms.length], rockMat);
    rock.position.set(rx, getTerrainHeight(rx, rz) + 0.25, rz);
    rock.rotation.y = Math.random() * Math.PI * 2;
    rock.scale.setScalar(1.4 + Math.random() * 1.4);
    rock.castShadow = true;
    rock.receiveShadow = true;
    envGroup.add(rock);
  }

  // Fallen weathered mossy logs along the outer woodland floor
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.35;
    const r = 18.2 + Math.random() * 4.5;
    const lx = Math.cos(a) * r;
    const lz = Math.sin(a) * r;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.8 + Math.random() * 1.5, 8), trunkMat);
    log.position.set(lx, getTerrainHeight(lx, lz) + 0.11, lz);
    log.rotation.z = Math.PI * 0.5;
    log.rotation.y = a + Math.random() * 1.1;
    log.castShadow = true;
    log.receiveShadow = true;
    envGroup.add(log);
  }

  // Instanced Forest Ferns carpeting shaded borders and woodland edge
  const fernShape = new THREE.Shape();
  fernShape.moveTo(0, 0);
  fernShape.bezierCurveTo(-0.14, 0.18, -0.09, 0.48, 0, 0.64);
  fernShape.bezierCurveTo(0.09, 0.48, 0.14, 0.18, 0, 0);
  const fernGeom = new THREE.ShapeGeometry(fernShape, 6);
  const fp = fernGeom.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const y = fp.getY(i);
    fp.setZ(i, Math.sin((y / 0.64) * Math.PI * 0.78) * 0.24 - Math.pow(y / 0.64, 2) * 0.14);
  }
  fernGeom.computeVertexNormals();
  const fernMat = new THREE.MeshStandardMaterial({
    color: "#3d7a31",
    roughness: 0.66,
    side: THREE.DoubleSide,
  });
  addWindSway(fernMat, 0.1);

  const fernCount = 260;
  const ferns = new THREE.InstancedMesh(fernGeom, fernMat, fernCount);
  const dummy = new THREE.Object3D();
  let fIdx = 0;
  for (let i = 0; i < 60 && fIdx < fernCount; i++) {
    const a = (i / 60) * Math.PI * 2 + Math.random() * 0.2;
    const r = 16.5 + Math.random() * 8.5;
    const cx = Math.cos(a) * r;
    const cz = Math.sin(a) * r;
    const cy = getTerrainHeight(cx, cz);
    const fronds = 4;
    for (let f = 0; f < fronds && fIdx < fernCount; f++) {
      dummy.position.set(cx, cy + 0.02, cz);
      dummy.rotation.order = "YXZ";
      dummy.rotation.y = (f / fronds) * Math.PI * 2 + Math.random() * 0.4;
      dummy.rotation.x = 0.72 + Math.random() * 0.25;
      dummy.scale.setScalar(0.75 + Math.random() * 0.55);
      dummy.updateMatrix();
      ferns.setMatrixAt(fIdx++, dummy.matrix);
    }
  }
  ferns.count = fIdx;
  ferns.instanceMatrix.needsUpdate = true;
  envGroup.add(ferns);

  // Feathery golden-hour meadow grass seed plumes (catching warm backlit sun)
  const plumeCanvas = document.createElement("canvas");
  plumeCanvas.width = 64;
  plumeCanvas.height = 192;
  const pCtx = plumeCanvas.getContext("2d");
  pCtx.clearRect(0, 0, 64, 192);
  pCtx.strokeStyle = "#d9c282";
  pCtx.lineWidth = 2.2;
  pCtx.beginPath();
  pCtx.moveTo(32, 192);
  pCtx.quadraticCurveTo(30, 100, 34, 10);
  pCtx.stroke();
  for (let i = 0; i < 42; i++) {
    const t = i / 42;
    const y = 92 - t * 80;
    const side = i % 2 === 0 ? 1 : -1;
    const len = Math.sin(t * Math.PI) * 18 + 5;
    pCtx.fillStyle = i % 3 === 0 ? "#f7e3a8" : "#d9b974";
    pCtx.save();
    pCtx.translate(32 + side * 2, y);
    pCtx.rotate(side * (0.35 + Math.random() * 0.25));
    pCtx.beginPath();
    pCtx.ellipse(side * len * 0.45, -2, len * 0.55, 2.8, 0, 0, Math.PI * 2);
    pCtx.fill();
    pCtx.restore();
  }
  const plumeTex = new THREE.CanvasTexture(plumeCanvas);
  plumeTex.colorSpace = THREE.SRGBColorSpace;
  const plumeMat = new THREE.MeshStandardMaterial({
    map: plumeTex,
    alphaTest: 0.28,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  addWindSway(plumeMat, 0.22);

  const plumeGeom = new THREE.PlaneGeometry(0.28, 0.96);
  plumeGeom.translate(0, 0.48, 0);
  const plumeCount = 190;
  const plumes = new THREE.InstancedMesh(plumeGeom, plumeMat, plumeCount);
  let pIdx = 0;
  for (let i = 0; i < 300 && pIdx < plumeCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 8.4 + Math.random() * 11.2;
    const px = Math.cos(a) * r;
    const pz = Math.sin(a) * r;
    if (isPondPoint(px, pz) || isPathPoint(px, pz)) continue;
    dummy.position.set(px, getTerrainHeight(px, pz) - 0.02, pz);
    dummy.rotation.order = "YXZ";
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.rotation.x = (Math.random() - 0.5) * 0.22;
    dummy.scale.setScalar(0.85 + Math.random() * 0.52);
    dummy.updateMatrix();
    plumes.setMatrixAt(pIdx++, dummy.matrix);
  }
  plumes.count = pIdx;
  plumes.instanceMatrix.needsUpdate = true;
  envGroup.add(plumes);

  return { foliageUniforms };
}
