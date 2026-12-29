import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { FLORA_CATALOG, getSpeciesById } from "../data/floraCatalog";
import { create3DFlower, petalUniforms } from "../three/flowerFactory";
import {
  GARDEN_RADIUS,
  PATH_RADIUS,
  POND_RADIUS,
  getPondBoundary,
  getTerrainHeight,
  isPathPoint,
  isPondPoint,
} from "../three/noise";
import {
  buildForestAndFloor,
  buildMountainTerrain,
  buildRealisticPondWater,
  createAtmosphericSky,
} from "../three/environmentBuilder";
import { getLeafClusterTexture, getRockPBR } from "../three/pbrTextures";

export { GARDEN_RADIUS, PATH_RADIUS, POND_RADIUS };

export const RADIAL_ZONES = [
  { id: "woodland", name: "Lily Dell", angleDeg: 0, center: 0, camPos: [0, 2.55, 13.4], lookAt: [0, 0.45, 7.6] },
  { id: "grove", name: "Magnolia Grove", angleDeg: 72, center: 72, camPos: [12.4, 2.75, 4.6], lookAt: [16.8, 0.75, 2.0] },
  { id: "garden", name: "Heritage Garden", angleDeg: 144, center: 144, camPos: [8.4, 2.7, -11.4], lookAt: [12.2, 0.65, -14.8] },
  { id: "meadow", name: "Wildflower Meadow", angleDeg: 216, center: 216, camPos: [-9.2, 2.7, -10.8], lookAt: [-13.4, 0.65, -14.2] },
  { id: "pond", name: "Lotus Pond", angleDeg: 288, center: 288, camPos: [-8.6, 2.65, 4.8], lookAt: [0, 0.15, 0] },
];

function getAngleDeg(x, z) {
  let deg = (Math.atan2(x, -z) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return deg;
}

function getZoneAtAngle(angleDeg) {
  const norm = ((angleDeg % 360) + 360) % 360;
  let best = RADIAL_ZONES[0];
  let bestDiff = 999;
  for (const z of RADIAL_ZONES) {
    let diff = Math.abs(norm - z.angleDeg);
    if (diff > 180) diff = 360 - diff;
    if (diff < bestDiff) {
      bestDiff = diff;
      best = z;
    }
  }
  return best;
}

const THEME_LIGHTING = {
  day: {
    skyTop: "#4f8ec9",
    skyHorizon: "#cce4f5",
    fog: "#cbe2f0",
    sunColor: "#fff8e7",
    sunIntensity: 1.65,
    ambient: "#b7d6c8",
    ambientIntensity: 0.78,
    sunPos: [28, 30, 18],
  },
  golden: {
    skyTop: "#5c4d7a",
    skyHorizon: "#f7b581",
    fog: "#f2c199",
    sunColor: "#ffbd6b",
    sunIntensity: 1.75,
    ambient: "#d99e7e",
    ambientIntensity: 0.72,
    sunPos: [-32, 13, 18],
  },
  night: {
    skyTop: "#060c1a",
    skyHorizon: "#1c2e4a",
    fog: "#15253c",
    sunColor: "#b8d0ff",
    sunIntensity: 0.85,
    ambient: "#2a3f5f",
    ambientIntensity: 0.56,
    sunPos: [16, 26, -12],
  },
};

export default function GardenCanvas3D({
  theme,
  selectedSpecies,
  plantMode = "flowers",
  initialExtraGrass = 0,
  layers,
  onViewChange,
  onBloomAdded,
  onGrassCountSync,
  onGrassAdded,
  externalActionRef,
}) {
  const mountRef = useRef(null);
  const selectedSpeciesRef = useRef(selectedSpecies);
  const plantModeRef = useRef(plantMode);
  const themeRef = useRef(theme);
  const layersRef = useRef(layers);
  const onViewChangeRef = useRef(onViewChange);

  useEffect(() => {
    selectedSpeciesRef.current = selectedSpecies;
  }, [selectedSpecies]);

  useEffect(() => {
    plantModeRef.current = plantMode;
  }, [plantMode]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    layersRef.current = layers;
  }, [layers]);

  useEffect(() => {
    onViewChangeRef.current = onViewChange;
  }, [onViewChange]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    const initialTheme = THEME_LIGHTING[themeRef.current];
    scene.fog = new THREE.FogExp2(initialTheme.fog, 0.0092);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 290);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    // -------------------------------------------------------------------------
    // 360° Atmospheric Sky Dome, Sun Halo, Drifting FBM Clouds & Night Stars
    // -------------------------------------------------------------------------
    const { skyDome, skyUniforms, stars, starMat } = createAtmosphericSky(initialTheme);
    scene.add(skyDome);
    scene.add(stars);

    // Generate subtle HDR-like sky environment map for realistic PBR reflections & bounce light
    const pmremGen = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(initialTheme.skyHorizon);
    const envSky = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 12),
      new THREE.MeshBasicMaterial({ color: initialTheme.skyTop, side: THREE.BackSide })
    );
    envScene.add(envSky);
    const envRT = pmremGen.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.55;
    pmremGen.dispose();

    // Lights
    const ambientLight = new THREE.AmbientLight(initialTheme.ambient, initialTheme.ambientIntensity);
    scene.add(ambientLight);
    scene.add(new THREE.HemisphereLight("#d8f0ff", "#3e5938", 0.58));

    const sunLight = new THREE.DirectionalLight(initialTheme.sunColor, initialTheme.sunIntensity);
    sunLight.position.set(...initialTheme.sunPos);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -38;
    sunLight.shadow.camera.right = 38;
    sunLight.shadow.camera.top = 38;
    sunLight.shadow.camera.bottom = -38;
    scene.add(sunLight);

    // =========================================================================
    // 4 ARCHITECTURAL GARDEN GROUPS
    // =========================================================================
    const groundGroup = new THREE.Group();
    const flowersGroup = new THREE.Group();
    const envGroup = new THREE.Group();
    const animGroup = new THREE.Group();
    scene.add(groundGroup, flowersGroup, envGroup, animGroup);

    // -------------------------------------------------------------------------
    // LAYER 1 – GROUND: Expansive 240m×240m valley + ridged alpine mountains
    // -------------------------------------------------------------------------
    const terrainMesh = buildMountainTerrain((x, z) => getZoneAtAngle(getAngleDeg(x, z)));
    groundGroup.add(terrainMesh);

    // Custom 3-Blade Fanned Grass Clump Geometry
    function createCurvedGrassBladeGeometry() {
      const segments = 2;
      const widthBase = 0.022;
      const heightBlade = 0.36;
      const positions = [];
      const uvs = [];
      const indices = [];
      const bladesPerClump = 3;

      for (let b = 0; b < bladesPerClump; b++) {
        const yaw = (b / bladesPerClump) * Math.PI * 2 + 0.2;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const offsetX = cosY * 0.025;
        const offsetZ = sinY * 0.025;
        const baseVert = b * (segments + 1) * 2;
        const hScale = b === 0 ? 1.0 : b === 1 ? 0.88 : 0.78;

        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const y = t * heightBlade * hScale;
          const w = widthBase * (1 - Math.pow(t, 1.3));
          const bend = Math.pow(t, 2) * 0.095;
          const lx = -w;
          const rx = w;
          const lz = bend;
          const rz = bend;

          positions.push(
            offsetX + lx * cosY - lz * sinY,
            y,
            offsetZ + lx * sinY + lz * cosY,
            offsetX + rx * cosY - rz * sinY,
            y,
            offsetZ + rx * sinY + rz * cosY
          );
          uvs.push(0, t, 1, t);

          if (i < segments) {
            const row = baseVert + i * 2;
            indices.push(row, row + 1, row + 2, row + 1, row + 3, row + 2);
          }
        }
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geom.setIndex(indices);
      geom.computeVertexNormals();
      return geom;
    }

    const grassCount = 95000;
    const bladeGeom = createCurvedGrassBladeGeometry();
    const grassUniforms = { uTime: { value: 0 }, uGust: { value: 0 } };
    const bladeMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.52,
      metalness: 0.03,
      side: THREE.DoubleSide,
    });

    bladeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = grassUniforms.uTime;
      shader.uniforms.uGust = grassUniforms.uGust;
      shader.vertexShader =
        `
        uniform float uTime;
        uniform float uGust;
        varying float vHeightRatio;
      ` + shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        vHeightRatio = clamp(position.y / 0.32, 0.0, 1.0);
        float worldX = instanceMatrix[3][0];
        float worldZ = instanceMatrix[3][2];
        float sway = sin(uTime * 2.2 + worldX * 0.5 + worldZ * 0.4) * 0.065 + uGust * 0.18;
        transformed.x += sway * pow(vHeightRatio, 1.5);
        transformed.z += cos(uTime * 1.7 + worldZ * 0.5) * 0.03 * pow(vHeightRatio, 1.5);
        `
      );

      shader.fragmentShader =
        `
        varying float vHeightRatio;
      ` + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
        #include <color_fragment>
        vec3 rootTint = vec3(0.36, 0.44, 0.24);
        vec3 tipTint = vec3(1.06, 1.08, 0.72);
        diffuseColor.rgb *= mix(rootTint, tipTint, smoothstep(0.0, 0.9, vHeightRatio));
        `
      );
    };

    const grassInstanced = new THREE.InstancedMesh(bladeGeom, bladeMat, grassCount);
    grassInstanced.receiveShadow = false;
    const dummy = new THREE.Object3D();
    // Natural muted botanical meadow grass palette (olive, moss, sage, sun-warmed straw)
    const bladePalette = [
      new THREE.Color("#365629"),
      new THREE.Color("#486933"),
      new THREE.Color("#5b753a"),
      new THREE.Color("#2e4a24"),
      new THREE.Color("#6e7a41"),
    ];
    let placedGrass = 0;

    for (let i = 0; i < grassCount * 2 && placedGrass < grassCount; i++) {
      const a = Math.random() * Math.PI * 2;
      // Rich dense grass right inside the visible garden circle
      const r = 6.2 + Math.pow(Math.random(), 0.78) * 24.5;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (isPondPoint(x, z)) continue;
      const y = getTerrainHeight(x, z);
      dummy.position.set(x, y - 0.015, z);
      dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.25);
      dummy.scale.set(1.0 + Math.random() * 0.55, 0.7 + Math.random() * 0.58, 1.0 + Math.random() * 0.55);
      dummy.updateMatrix();
      grassInstanced.setMatrixAt(placedGrass, dummy.matrix);
      grassInstanced.setColorAt(placedGrass, bladePalette[placedGrass % bladePalette.length]);
      placedGrass++;
    }
    grassInstanced.count = placedGrass;
    grassInstanced.instanceMatrix.needsUpdate = true;
    if (grassInstanced.instanceColor) grassInstanced.instanceColor.needsUpdate = true;
    groundGroup.add(grassInstanced);

    if (onGrassCountSync) onGrassCountSync(placedGrass);

    const CHUNK_SIZE = 65000;
    const extraGrassChunks = [];

    function getAvailableGrassChunk() {
      let chunk = extraGrassChunks[extraGrassChunks.length - 1];
      if (!chunk || chunk.count >= CHUNK_SIZE) {
        chunk = new THREE.InstancedMesh(bladeGeom, bladeMat, CHUNK_SIZE);
        chunk.count = 0;
        chunk.receiveShadow = false;
        groundGroup.add(chunk);
        extraGrassChunks.push(chunk);
      }
      return chunk;
    }

    function plantGrassTuftAt(cx, cz, count = 8000, spread = 4.5, persist = true) {
      let remaining = count;
      let added = 0;
      while (remaining > 0) {
        const chunk = getAvailableGrassChunk();
        const space = CHUNK_SIZE - chunk.count;
        const batch = Math.min(remaining, space);
        let chunkAdded = 0;

        for (let i = 0; i < batch; i++) {
          const gx = cx + (Math.random() - 0.5) * spread * 2;
          const gz = cz + (Math.random() - 0.5) * spread * 2;
          if (Math.hypot(gx, gz) > 38 || isPondPoint(gx, gz)) continue;
          const gy = getTerrainHeight(gx, gz);
          dummy.position.set(gx, gy - 0.015, gz);
          dummy.rotation.set((Math.random() - 0.5) * 0.3, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.3);
          dummy.scale.set(0.75 + Math.random() * 0.5, 0.65 + Math.random() * 0.65, 0.75 + Math.random() * 0.5);
          dummy.updateMatrix();
          const idx = chunk.count;
          chunk.setMatrixAt(idx, dummy.matrix);
          chunk.setColorAt(idx, bladePalette[idx % bladePalette.length]);
          chunk.count++;
          chunkAdded++;
        }

        if (chunkAdded > 0) {
          chunk.instanceMatrix.needsUpdate = true;
          if (chunk.instanceColor) chunk.instanceColor.needsUpdate = true;
          added += chunkAdded;
        }
        remaining -= batch;
      }

      if (added > 0 && persist && onGrassAdded) {
        onGrassAdded(added);
      }
    }

    // Small Weathered Ground Stones & Layered Foliage Groundcover Tufts (zero low-poly spheres)
    const groundRockPBR = getRockPBR(1);
    const stoneMat = new THREE.MeshStandardMaterial({
      map: groundRockPBR.map,
      normalMap: groundRockPBR.normalMap,
      roughness: 0.92,
    });
    const groundLeafCardGeom = new THREE.PlaneGeometry(0.44, 0.36);
    const groundLeafMat = new THREE.MeshStandardMaterial({
      map: getLeafClusterTexture("#3f6130"),
      alphaTest: 0.36,
      roughness: 0.82,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 120; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 8.4 + Math.random() * 19;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (isPondPoint(x, z)) continue;
      const y = getTerrainHeight(x, z);
      if (i % 2 === 0) {
        const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14 + Math.random() * 0.14, 1), stoneMat);
        stone.scale.set(1.25, 0.58, 0.95);
        stone.position.set(x, y + 0.035, z);
        stone.rotation.set(Math.random() * 0.3, Math.random() * Math.PI, Math.random() * 0.3);
        stone.receiveShadow = true;
        groundGroup.add(stone);
      } else if (!isPathPoint(x, z)) {
        for (let c = 0; c < 2; c++) {
          const tuft = new THREE.Mesh(groundLeafCardGeom, groundLeafMat);
          tuft.position.set(x, y + 0.11, z);
          tuft.rotation.set(-0.35, a + c * Math.PI * 0.5, 0);
          groundGroup.add(tuft);
        }
      }
    }

    if (initialExtraGrass > 0) {
      const toRestore = Math.min(initialExtraGrass, 520000);
      plantGrassTuftAt(0, 0, toRestore, 22, false);
    }

    // -------------------------------------------------------------------------
    // LAYER 3 – ENVIRONMENT: Fresnel Pond, Path, Fences, Shrubs, Realistic Forest & Floor
    // -------------------------------------------------------------------------
    const { waterMesh, waterUniforms } = buildRealisticPondWater(initialTheme);
    envGroup.add(waterMesh);

    // Circular Winding Stepping-Stone Garden Path
    const paverMat = new THREE.MeshStandardMaterial({ color: "#b5aa94", roughness: 0.9 });
    const paverCount = 48;
    for (let i = 0; i < paverCount; i++) {
      const a = (i / paverCount) * Math.PI * 2;
      const r = PATH_RADIUS + Math.sin(a * 4) * 0.65;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainHeight(x, z);
      const paver = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.08, 7), paverMat);
      paver.position.set(x, y + 0.025, z);
      paver.rotation.y = a + Math.random() * 0.5;
      paver.receiveShadow = true;
      envGroup.add(paver);
    }

    // 360° Perimeter Wooden Garden Fence
    const fenceMat = new THREE.MeshStandardMaterial({ color: "#6e5239", roughness: 0.88 });
    const fenceRadius = 21.5;
    const fencePosts = 40;
    for (let i = 0; i < fencePosts; i++) {
      const a1 = (i / fencePosts) * Math.PI * 2;
      const a2 = ((i + 1) / fencePosts) * Math.PI * 2;
      const x1 = Math.cos(a1) * fenceRadius;
      const z1 = Math.sin(a1) * fenceRadius;
      const y1 = getTerrainHeight(x1, z1);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.12, 0.16), fenceMat);
      post.position.set(x1, y1 + 0.54, z1);
      post.castShadow = true;
      envGroup.add(post);

      const x2 = Math.cos(a2) * fenceRadius;
      const z2 = Math.sin(a2) * fenceRadius;
      const y2 = getTerrainHeight(x2, z2);
      const dx = x2 - x1;
      const dz = z2 - z1;
      const segLen = Math.hypot(dx, dz);
      const mx = (x1 + x2) / 2;
      const mz = (z1 + z2) / 2;
      const my = (y1 + y2) / 2;
      const yawSeg = Math.atan2(dx, dz);

      const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, segLen), fenceMat);
      railTop.position.set(mx, my + 0.88, mz);
      railTop.rotation.y = yawSeg;
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, segLen), fenceMat);
      railBot.position.set(mx, my + 0.44, mz);
      railBot.rotation.y = yawSeg;
      envGroup.add(railTop, railBot);
    }

    // Naturalistic Alpha-Cutout Layered Shrubs encircling 360° (replacing low-poly dodecahedron blobs)
    const shrubCardGeom = new THREE.PlaneGeometry(1.15, 0.95);
    const shrubLeafMats = [
      new THREE.MeshStandardMaterial({
        map: getLeafClusterTexture("#355c2e"),
        alphaTest: 0.35,
        roughness: 0.82,
        side: THREE.DoubleSide,
      }),
      new THREE.MeshStandardMaterial({
        map: getLeafClusterTexture("#486e35"),
        alphaTest: 0.35,
        roughness: 0.8,
        side: THREE.DoubleSide,
      }),
      new THREE.MeshStandardMaterial({
        map: getLeafClusterTexture("#58763a"),
        alphaTest: 0.35,
        roughness: 0.8,
        side: THREE.DoubleSide,
      }),
    ];
    const shrubBlossomMats = [
      new THREE.MeshStandardMaterial({
        map: getLeafClusterTexture("#dce6f2"),
        alphaTest: 0.38,
        roughness: 0.72,
        side: THREE.DoubleSide,
      }),
      new THREE.MeshStandardMaterial({
        map: getLeafClusterTexture("#ecc8d8"),
        alphaTest: 0.38,
        roughness: 0.72,
        side: THREE.DoubleSide,
      }),
    ];

    function addOrganicShrub(x, z, scale = 1, flowering = false) {
      const shrub = new THREE.Group();
      shrub.position.set(x, getTerrainHeight(x, z), z);
      const baseMat = shrubLeafMats[Math.floor(Math.random() * shrubLeafMats.length)];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
        const card = new THREE.Mesh(shrubCardGeom, baseMat);
        card.position.set(Math.cos(a) * 0.28, 0.38 + (i % 2) * 0.14, Math.sin(a) * 0.28);
        card.rotation.set(-0.28 + Math.random() * 0.35, a, (Math.random() - 0.5) * 0.25);
        card.castShadow = true;
        shrub.add(card);
      }
      if (flowering) {
        const fMat = shrubBlossomMats[Math.floor(Math.random() * shrubBlossomMats.length)];
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + 0.3;
          const blossom = new THREE.Mesh(shrubCardGeom, fMat);
          blossom.scale.setScalar(0.55);
          blossom.position.set(Math.cos(a) * 0.22, 0.58 + (i % 2) * 0.1, Math.sin(a) * 0.22);
          blossom.rotation.set(-0.35, a, 0);
          shrub.add(blossom);
        }
      }
      shrub.scale.setScalar(scale);
      envGroup.add(shrub);
    }

    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const r = 17.8 + Math.random() * 2.4;
      addOrganicShrub(Math.cos(a) * r, Math.sin(a) * r, 0.9 + Math.random() * 0.4, Math.random() > 0.6);
    }

    // Wooden Garden Pergola / Arbor Arches placed across the circular path
    const arborMat = new THREE.MeshStandardMaterial({ color: "#684f3a", roughness: 0.9 });
    function addGardenArborAtAngle(angleRad) {
      const r = PATH_RADIUS + Math.sin(angleRad * 4) * 0.65;
      const ax = Math.cos(angleRad) * r;
      const az = Math.sin(angleRad) * r;
      const ay = getTerrainHeight(ax, az);
      const arbor = new THREE.Group();
      arbor.position.set(ax, ay, az);
      arbor.rotation.y = -angleRad + Math.PI / 2;

      const postOffsets = [
        [-1.3, -1.4],
        [1.3, -1.4],
        [-1.3, 1.4],
        [1.3, 1.4],
      ];
      for (const [ox, oz] of postOffsets) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.9, 0.16), arborMat);
        post.position.set(ox, 1.45, oz);
        post.castShadow = true;
        arbor.add(post);
      }
      for (let rx = -1.5; rx <= 1.5; rx += 0.6) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 3.3), arborMat);
        slat.position.set(rx, 2.92, 0);
        slat.castShadow = true;
        arbor.add(slat);
      }
      const beamL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.16), arborMat);
      beamL.position.set(0, 2.8, -1.4);
      const beamR = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.16), arborMat);
      beamR.position.set(0, 2.8, 1.4);
      arbor.add(beamL, beamR);

      // Draped alpha-cutout climbing vine clusters
      for (let i = 0; i < 8; i++) {
        const vine = new THREE.Mesh(shrubCardGeom, shrubLeafMats[i % shrubLeafMats.length]);
        vine.position.set((i - 3.5) * 0.44, 3.05, i % 2 === 0 ? -0.85 : 0.85);
        vine.rotation.set(0.65, (i % 2 === 0 ? 0.2 : -0.2), (Math.random() - 0.5) * 0.3);
        vine.scale.setScalar(1.05);
        vine.castShadow = true;
        arbor.add(vine);
      }
      envGroup.add(arbor);
    }
    addGardenArborAtAngle(Math.PI * 0.35);
    addGardenArborAtAngle(Math.PI * 1.35);

    // Realistic Multi-Species Forest, Sculpted Mossy Boulders, Fallen Logs & Ferns
    const { foliageUniforms } = buildForestAndFloor(envGroup);

    // -------------------------------------------------------------------------
    // LAYER 2 – FLOWERS: 360° radial beds + realistic hero Lily showcase
    // -------------------------------------------------------------------------
    const plantedFlowers = [];
    const pollenParticles = [];
    let gustStrength = 0;

    function pickSpecForPos(x, z, speciesId) {
      if (speciesId && speciesId !== "random") return getSpeciesById(speciesId);
      // Anywhere on the pond always produces lilies
      if (isPondPoint(x, z)) {
        const pondLilyIds = ["white-water-lily", "blue-water-lily", "calla-lily"];
        return getSpeciesById(pondLilyIds[Math.floor(Math.random() * pondLilyIds.length)]);
      }
      const zone = getZoneAtAngle(getAngleDeg(x, z));
      if (zone.id === "garden") {
        // Heritage Garden gets a vibrant mixed flowering of all terrestrial blooms
        const mixedPool = FLORA_CATALOG.filter(
          (f) => f.archetype !== "water-lily" && f.archetype !== "lotus"
        );
        return mixedPool[Math.floor(Math.random() * mixedPool.length)] || FLORA_CATALOG[0];
      }
      const pool = FLORA_CATALOG.filter((f) => f.zone === zone.id);
      return pool[Math.floor(Math.random() * pool.length)] || FLORA_CATALOG[0];
    }

    function plantFlowerAt(x, z, speciesId = "random", animateBloom = true, customScale = null) {
      const spec = pickSpecForPos(x, z, speciesId);
      const inPond = isPondPoint(x, z);
      const y = inPond && spec.aquatic ? -0.31 : getTerrainHeight(x, z);
      const baseScale = customScale ?? (spec.archetype === "lily" ? 1.08 + Math.random() * 0.22 : 0.92 + Math.random() * 0.24);

      const { root, swayPivot, head } = create3DFlower(spec, baseScale);
      root.position.set(x, y, z);
      if (animateBloom) root.scale.setScalar(0.05);
      flowersGroup.add(root);

      plantedFlowers.push({
        root,
        swayPivot,
        head,
        aquatic: Boolean(spec.aquatic && (spec.archetype === "water-lily" || spec.archetype === "lotus")),
        x,
        z,
        y,
        phase: Math.random() * Math.PI * 2,
        targetScale: baseScale,
        currentScale: animateBloom ? 0.05 : baseScale,
      });

      if (animateBloom) {
        for (let i = 0; i < 6; i++) {
          const p = new THREE.Mesh(
            new THREE.SphereGeometry(0.035, 5, 5),
            new THREE.MeshBasicMaterial({ color: "#fff6bd", transparent: true, opacity: 0.9 })
          );
          p.position.set(x, y + spec.height * 0.65, z);
          animGroup.add(p);
          pollenParticles.push({
            mesh: p,
            vx: (Math.random() - 0.5) * 0.03,
            vy: 0.02 + Math.random() * 0.03,
            vz: (Math.random() - 0.5) * 0.03,
            life: 1,
          });
        }
      }

      if (animateBloom && onBloomAdded) {
        onBloomAdded(1);
      }
    }

    function findNonOverlappingSpot(cx, cz, minDist = 0.6, spread = 2.4) {
      const minDistSq = minDist * minDist;
      for (let attempt = 0; attempt < 36; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = attempt === 0 ? 0 : (0.35 + Math.random() * 0.65) * spread;
        const tx = cx + Math.cos(angle) * radius;
        const tz = cz + Math.sin(angle) * radius;
        if (Math.hypot(tx, tz) > 20) continue;
        let overlaps = false;
        for (let i = 0; i < plantedFlowers.length; i++) {
          const dx = plantedFlowers[i].x - tx;
          const dz = plantedFlowers[i].z - tz;
          if (dx * dx + dz * dz < minDistSq) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps) return { x: tx, z: tz };
      }
      const a = Math.random() * Math.PI * 2;
      return { x: cx + Math.cos(a) * (spread + 0.6), z: cz + Math.sin(a) * (spread + 0.6) };
    }

    // Always plant a zone mix when sowing flowers
    function plantNonOverlappingFlowers(cx, cz, count = 7, spread = 2.4) {
      for (let i = 0; i < count; i++) {
        const spot = findNonOverlappingSpot(cx, cz, 0.58, spread);
        plantFlowerAt(spot.x, spot.z, "random", true);
      }
    }

    // 1. Hero Lily Showcase Cluster (short Madonna, Calla & pond lilies at viewer POV)
    const heroLilies = [
      { id: "madonna-lily", x: -1.35, z: 8.85, scale: 1.08 },
      { id: "madonna-lily", x: -0.45, z: 9.25, scale: 1.0 },
      { id: "madonna-lily", x: 0.45, z: 8.95, scale: 1.04 },
      { id: "madonna-lily", x: 1.25, z: 9.15, scale: 0.96 },
      { id: "calla-lily", x: -2.4, z: 7.3, scale: 1.02 },
      { id: "calla-lily", x: 2.3, z: 7.1, scale: 1.0 },
      { id: "calla-lily", x: -3.5, z: 5.5, scale: 0.95 },
      { id: "white-water-lily", x: -1.8, z: 2.2, scale: 1.18 },
      { id: "blue-water-lily", x: 1.7, z: 1.8, scale: 1.16 },
      { id: "white-water-lily", x: 0.2, z: -0.5, scale: 1.12 },
      { id: "white-water-lily", x: -2.9, z: -1.8, scale: 1.15 },
      { id: "blue-water-lily", x: 3.1, z: -1.4, scale: 1.12 },
    ];
    for (const h of heroLilies) {
      plantFlowerAt(h.x, h.z, h.id, false, h.scale);
    }

    // 2. Lush Pond filled exclusively with drifting clusters of lilies
    const pondLilyIds = ["white-water-lily", "blue-water-lily", "calla-lily"];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const r = 0.8 + Math.pow(Math.random(), 0.72) * 5.6;
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r;
      const isEdge = r > 4.6;
      const id = isEdge && i % 3 === 0 ? "calla-lily" : pondLilyIds[i % 2];
      plantFlowerAt(lx, lz, id, false, 0.92 + Math.random() * 0.3);
    }

    // 3. Structured 360° circular flowerbed borders inside & outside the path
    const ringCount = 54;
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2;
      const pathR = PATH_RADIUS + Math.sin(a * 4) * 0.65;

      // Inner bed between pond and path
      const rIn = pathR - 1.9 - Math.random() * 0.9;
      const ix = Math.cos(a) * rIn;
      const iz = Math.sin(a) * rIn;
      if (!isPondPoint(ix, iz)) {
        plantFlowerAt(ix, iz, "random", false);
      }

      // Outer lush beds beyond the circular path
      const rOut1 = pathR + 1.9 + Math.random() * 1.1;
      const ox1 = Math.cos(a) * rOut1;
      const oz1 = Math.sin(a) * rOut1;
      plantFlowerAt(ox1, oz1, "random", false);

      if (i % 2 === 0) {
        const rOut2 = pathR + 3.4 + Math.random() * 1.6;
        const ox2 = Math.cos(a + 0.04) * rOut2;
        const oz2 = Math.sin(a + 0.04) * rOut2;
        plantFlowerAt(ox2, oz2, "random", false);
      }
    }

    // -------------------------------------------------------------------------
    // LAYER 4 – ANIMATION: Butterflies, Honeybees, Pollen & Night Fireflies
    // -------------------------------------------------------------------------
    function createButterflyWingTexture(baseColor, veinColor) {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const g = c.getContext("2d");
      g.fillStyle = veinColor;
      g.beginPath();
      g.moveTo(8, 64);
      g.bezierCurveTo(20, 10, 118, 12, 118, 64);
      g.bezierCurveTo(100, 115, 24, 116, 8, 64);
      g.fill();

      g.fillStyle = baseColor;
      const cells = [
        [26, 42, 34, 16, -0.3],
        [36, 62, 30, 13, 0.05],
        [30, 82, 26, 12, 0.35],
        [72, 46, 22, 11, -0.25],
      ];
      for (const [cx, cy, rx, ry, rot] of cells) {
        g.save();
        g.translate(cx, cy);
        g.rotate(rot);
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = "#fffaf0";
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.arc(98 + Math.sin(i * 0.7) * 10, 28 + i * 14, 3.2, 0, Math.PI * 2);
        g.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    const monarchTex = createButterflyWingTexture("#f28a21", "#1a1410");
    const swallowtailTex = createButterflyWingTexture("#f2cf46", "#1c1814");
    const butterflies = [];
    const wingShapeGeom = new THREE.PlaneGeometry(0.24, 0.24);
    wingShapeGeom.translate(0.12, 0, 0);
    const bodyMat = new THREE.MeshStandardMaterial({ color: "#1c1714", roughness: 0.7 });

    for (let i = 0; i < 32; i++) {
      const bGroup = new THREE.Group();
      const wMat = new THREE.MeshBasicMaterial({
        map: i % 3 === 0 ? swallowtailTex : monarchTex,
        transparent: true,
        side: THREE.DoubleSide,
      });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.16, 5), bodyMat);
      body.rotation.x = Math.PI / 2;
      const leftWing = new THREE.Mesh(wingShapeGeom, wMat);
      leftWing.rotation.y = Math.PI;
      const rightWing = new THREE.Mesh(wingShapeGeom, wMat);
      bGroup.add(body, leftWing, rightWing);

      const a = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 14;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      bGroup.position.set(bx, 1.1 + Math.random() * 1.5, bz);
      animGroup.add(bGroup);

      butterflies.push({
        group: bGroup,
        leftWing,
        rightWing,
        baseX: bx,
        baseY: 1.0 + Math.random() * 1.5,
        baseZ: bz,
        phase: Math.random() * Math.PI * 2,
        speed: 0.55 + Math.random() * 0.75,
      });
    }

    // Animated Honeybees hovering near blooms & lilies
    const bees = [];
    const beeBodyMat = new THREE.MeshStandardMaterial({ color: "#f0b626", roughness: 0.6 });
    const beeStripeMat = new THREE.MeshStandardMaterial({ color: "#1e1a14", roughness: 0.7 });
    const beeWingMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 20; i++) {
      const bee = new THREE.Group();
      const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), beeBodyMat);
      thorax.scale.set(1, 0.85, 1.35);
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 6), beeStripeMat);
      stripe.rotation.x = Math.PI / 2;
      const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.035), beeWingMat);
      wL.position.set(-0.04, 0.035, 0);
      const wR = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.035), beeWingMat);
      wR.position.set(0.04, 0.035, 0);
      bee.add(thorax, stripe, wL, wR);

      const a = Math.random() * Math.PI * 2;
      const r = 3 + Math.random() * 12;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      bee.position.set(bx, 0.65 + Math.random() * 0.7, bz);
      animGroup.add(bee);

      bees.push({
        group: bee,
        wL,
        wR,
        baseX: bx,
        baseY: 0.6 + Math.random() * 0.7,
        baseZ: bz,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Floating sunlit pollen motes across the 360° circle
    const moteCount = 240;
    const moteGeom = new THREE.BufferGeometry();
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 20;
      motePos[i * 3] = Math.cos(a) * r;
      motePos[i * 3 + 1] = 0.5 + Math.random() * 3.8;
      motePos[i * 3 + 2] = Math.sin(a) * r;
    }
    moteGeom.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: "#fffbe0",
      size: 0.085,
      transparent: true,
      opacity: 0.55,
    });
    const motePoints = new THREE.Points(moteGeom, moteMat);
    animGroup.add(motePoints);

    // Fireflies (Night)
    const fireflyCount = 80;
    const fireflyGeom = new THREE.BufferGeometry();
    const fireflyPos = new Float32Array(fireflyCount * 3);
    for (let i = 0; i < fireflyCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 3 + Math.random() * 19;
      fireflyPos[i * 3] = Math.cos(a) * r;
      fireflyPos[i * 3 + 1] = 0.6 + Math.random() * 2.5;
      fireflyPos[i * 3 + 2] = Math.sin(a) * r;
    }
    fireflyGeom.setAttribute("position", new THREE.BufferAttribute(fireflyPos, 3));
    const fireflyMat = new THREE.PointsMaterial({
      color: "#e6ff8a",
      size: 0.16,
      transparent: true,
      opacity: 0,
    });
    const fireflyPoints = new THREE.Points(fireflyGeom, fireflyMat);
    animGroup.add(fireflyPoints);

    // -------------------------------------------------------------------------
    // GAME-STYLE FREE-WORLD FIRST-PERSON CONTROLS
    // - Drag anywhere: look freely 360° left/right AND up/down (no roll/tilt)
    // - WASD / Arrow keys: move forward, backward, strafe left, strafe right
    // - Shift: sprint | E / Space: rise | Q / C: crouch down near flowers
    // - Scroll wheel: walk forward/backward along view direction
    // -------------------------------------------------------------------------
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let dragMoved = false;

    const camPos = new THREE.Vector3(0, 2.55, 13.4);
    const targetCamPos = new THREE.Vector3(0, 2.55, 13.4);
    let yaw = 0; // 0 = looking North (-Z) toward compact lilies & central pond
    let targetYaw = 0;
    let pitch = -0.24; // taller view looking gently down across the garden
    let targetPitch = -0.24;
    let camHeight = 2.55;
    let targetHeight = 2.55;
    let autoCruise = false;
    let autoCruiseAngle = 0;

    camera.rotation.order = "YXZ";
    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();

    const keys = {
      left: false,
      right: false,
      forward: false,
      backward: false,
      up: false,
      down: false,
      sprint: false,
    };

    const clampWorldPos = (v) => {
      const dist = Math.hypot(v.x, v.z);
      const maxR = 20.6;
      if (dist > maxR) {
        const s = maxR / dist;
        v.x *= s;
        v.z *= s;
      }
      const pondEdge = getPondBoundary(v.x, v.z);
      if (dist < pondEdge - 0.5 && targetHeight < 1.25) {
        targetHeight = 1.25;
      }
    };

    const setLookToward = (from, to) => {
      const dx = to[0] - from[0];
      const dy = to[1] - from[1];
      const dz = to[2] - from[2];
      const desiredYaw = Math.atan2(-dx, -dz);
      let diff = ((desiredYaw - targetYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      targetYaw += diff;
      const horiz = Math.max(0.001, Math.hypot(dx, dz));
      targetPitch = Math.max(-1.05, Math.min(1.05, Math.atan2(dy, horiz)));
    };

    if (externalActionRef) {
      externalActionRef.current = {
        plantMoreFlowers: () => {
          const fx = camPos.x - Math.sin(yaw) * 4.2;
          const fz = camPos.z - Math.cos(yaw) * 4.2;
          plantNonOverlappingFlowers(fx, fz, 7, 3.2);
          gustStrength = 0.7;
        },
        plantMoreGrass: () => {
          plantGrassTuftAt(camPos.x, camPos.z, 260000, 14);
          gustStrength = 0.5;
        },
        sendGust: () => {
          gustStrength = 1.5;
        },
        setMoveKey: (name, active) => {
          if (name in keys) keys[name] = Boolean(active);
        },
        resetView: () => {
          targetCamPos.set(0, 2.55, 13.4);
          targetHeight = 2.55;
          setLookToward([0, 2.55, 13.4], [0, 0.45, 7.6]);
          autoCruise = false;
        },
        turnBy: (deltaYaw) => {
          targetYaw += deltaYaw;
          autoCruise = false;
        },
        focusZone: (zone) => {
          if (!zone) return;
          const dest = zone.camPos || [0, 1.32, 12.6];
          const aim = zone.lookAt || [0, 0.6, 0];
          targetCamPos.set(dest[0], dest[1], dest[2]);
          targetHeight = dest[1];
          setLookToward(dest, aim);
          autoCruise = false;
        },
        focusAngleDeg: (deg) => {
          const zone = getZoneAtAngle(deg);
          if (zone && zone.camPos) {
            targetCamPos.set(zone.camPos[0], zone.camPos[1], zone.camPos[2]);
            targetHeight = zone.camPos[1];
            setLookToward(zone.camPos, zone.lookAt);
          }
          autoCruise = false;
        },
        focusLilies: () => {
          targetCamPos.set(-0.2, 1.75, 11.4);
          targetHeight = 1.75;
          setLookToward([-0.2, 1.75, 11.4], [-0.1, 0.42, 8.9]);
          autoCruise = false;
        },
        setAutoOrbit: (val) => {
          autoCruise = Boolean(val);
          if (autoCruise) {
            autoCruiseAngle = Math.atan2(camPos.x, camPos.z);
          }
        },
      };
    }

    const onPointerDown = (e) => {
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      renderer.domElement.style.cursor = "grabbing";
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      const totalDx = e.clientX - dragStartX;
      const totalDy = e.clientY - dragStartY;
      if (Math.hypot(totalDx, totalDy) > 5) dragMoved = true;

      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;

      // Free FPS look: left/right rotates 360° yaw; up/down looks up & down (no horizon roll)
      targetYaw -= dx * 0.0052;
      targetPitch = Math.max(-1.05, Math.min(1.05, targetPitch - dy * 0.0046));
      if (dragMoved) autoCruise = false;
    };

    const onPointerUp = (e) => {
      if (isDragging && !dragMoved) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects([terrainMesh, waterMesh]);
        if (hits.length > 0) {
          const pt = hits[0].point;
          if (plantModeRef.current === "grass") {
            plantGrassTuftAt(pt.x, pt.z, 8000, 4.5);
          } else {
            // Always plant a zone mix of wildflowers
            plantNonOverlappingFlowers(pt.x, pt.z, 7, 2.4);
          }
        }
      }
      isDragging = false;
      renderer.domElement.style.cursor = "grab";
    };

    const onWheel = (e) => {
      if (!container.contains(e.target)) return;
      e.preventDefault();
      autoCruise = false;
      forwardVec.set(-Math.sin(targetYaw), 0, -Math.cos(targetYaw));
      const step = -Math.sign(e.deltaY) * Math.min(1.6, Math.abs(e.deltaY) * 0.012 + 0.35);
      targetCamPos.addScaledVector(forwardVec, step);
      clampWorldPos(targetCamPos);
    };

    // Two-finger pinch gesture to walk forward/backward on mobile touch devices
    let lastPinchDist = null;
    const onTouchMove = (e) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (lastPinchDist !== null) {
          const delta = dist - lastPinchDist;
          forwardVec.set(-Math.sin(targetYaw), 0, -Math.cos(targetYaw));
          targetCamPos.addScaledVector(forwardVec, delta * 0.045);
          clampWorldPos(targetCamPos);
          dragMoved = true;
          autoCruise = false;
        }
        lastPinchDist = dist;
      }
    };
    const onTouchEnd = () => {
      lastPinchDist = null;
    };

    const onKeyDown = (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keys.forward = true;
      if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.backward = true;
      if (e.key === "e" || e.key === "E" || e.key === " ") {
        if (e.key === " ") e.preventDefault();
        keys.up = true;
      }
      if (e.key === "q" || e.key === "Q" || e.key === "c" || e.key === "C") keys.down = true;
      if (e.key === "Shift") keys.sprint = true;
    };

    const onKeyUp = (e) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keys.forward = false;
      if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.backward = false;
      if (e.key === "e" || e.key === "E" || e.key === " ") keys.up = false;
      if (e.key === "q" || e.key === "Q" || e.key === "c" || e.key === "C") keys.down = false;
      if (e.key === "Shift") keys.sprint = false;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    renderer.domElement.addEventListener("touchmove", onTouchMove, { passive: true });
    renderer.domElement.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    // Pre-allocated theme colors to eliminate per-frame GC allocations
    const THEME_COLORS = Object.fromEntries(
      Object.entries(THEME_LIGHTING).map(([k, v]) => [
        k,
        {
          skyTop: new THREE.Color(v.skyTop),
          skyHorizon: new THREE.Color(v.skyHorizon),
          fog: new THREE.Color(v.fog),
          sunColor: new THREE.Color(v.sunColor),
        },
      ])
    );

    // Animation Loop (delta-time smoothed for 60Hz/120Hz/144Hz fluidity)
    let rafId = 0;
    let lastReportedKey = "";
    let lastReportTime = 0;
    let elapsed = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;
      const t = elapsed;
      gustStrength *= Math.exp(-2.8 * dt);

      groundGroup.visible = layersRef.current.ground;
      flowersGroup.visible = layersRef.current.flowers;
      envGroup.visible = layersRef.current.environment;
      animGroup.visible = layersRef.current.animation;

      if (autoCruise && !isDragging) {
        autoCruiseAngle += 0.14 * dt;
        const r = PATH_RADIUS + 0.4;
        targetCamPos.set(Math.sin(autoCruiseAngle) * r, targetHeight, Math.cos(autoCruiseAngle) * r);
        setLookToward([targetCamPos.x, targetHeight, targetCamPos.z], [0, 0.5, 0]);
      }

      // Frame-rate independent game-style movement with Shift sprint
      const walkSpeed = (keys.sprint ? 10.5 : 5.4) * dt;
      forwardVec.set(-Math.sin(targetYaw), 0, -Math.cos(targetYaw));
      rightVec.set(Math.cos(targetYaw), 0, -Math.sin(targetYaw));

      if (keys.forward) {
        targetCamPos.addScaledVector(forwardVec, walkSpeed);
        autoCruise = false;
      }
      if (keys.backward) {
        targetCamPos.addScaledVector(forwardVec, -walkSpeed);
        autoCruise = false;
      }
      if (keys.right) {
        targetCamPos.addScaledVector(rightVec, walkSpeed);
        autoCruise = false;
      }
      if (keys.left) {
        targetCamPos.addScaledVector(rightVec, -walkSpeed);
        autoCruise = false;
      }
      if (keys.up) targetHeight = Math.min(9.0, targetHeight + 3.8 * dt);
      if (keys.down) targetHeight = Math.max(0.95, targetHeight - 3.8 * dt);
      clampWorldPos(targetCamPos);

      // Exponential smoothing for silky-smooth camera position & look
      const posSmooth = 1 - Math.exp(-10 * dt);
      const lookSmooth = 1 - Math.exp(-12 * dt);
      camPos.x += (targetCamPos.x - camPos.x) * posSmooth;
      camPos.z += (targetCamPos.z - camPos.z) * posSmooth;
      camHeight += (targetHeight - camHeight) * posSmooth;
      yaw += (targetYaw - yaw) * lookSmooth;
      pitch += (targetPitch - pitch) * lookSmooth;

      const groundAtCam = getTerrainHeight(camPos.x, camPos.z);
      camPos.y = Math.max(groundAtCam + 0.9, camHeight);
      camera.position.copy(camPos);
      camera.rotation.set(pitch, yaw, 0, "YXZ");

      // Throttled HUD sync (~10Hz) so React never stutters 3D movement
      if (onViewChangeRef.current && t - lastReportTime > 0.1) {
        const deg = Math.round((((-yaw * 180) / Math.PI) % 360 + 360) % 360) % 360;
        const distCenter = Math.hypot(camPos.x, camPos.z);
        const posZone =
          distCenter < POND_RADIUS + 2.1
            ? RADIAL_ZONES.find((z) => z.id === "pond")
            : getZoneAtAngle(getAngleDeg(camPos.x, camPos.z));
        const reportKey = `${deg}_${posZone.id}`;
        if (reportKey !== lastReportedKey) {
          lastReportedKey = reportKey;
          lastReportTime = t;
          onViewChangeRef.current({ angleDeg: deg, zoneId: posZone.id, zoneName: posZone.name });
        }
      }

      // Theme lighting + 360° Sky Dome transition (zero allocations)
      const tl = THEME_LIGHTING[themeRef.current];
      const tc = THEME_COLORS[themeRef.current];
      const themeSmooth = 1 - Math.exp(-3.2 * dt);
      skyUniforms.uTopColor.value.lerp(tc.skyTop, themeSmooth);
      skyUniforms.uHorizonColor.value.lerp(tc.skyHorizon, themeSmooth);
      skyUniforms.uSunColor.value.lerp(tc.sunColor, themeSmooth);
      skyUniforms.uCloudOpacity.value += ((themeRef.current === "night" ? 0.2 : 0.72) - skyUniforms.uCloudOpacity.value) * themeSmooth;
      waterUniforms.uSkyColor.value.lerp(tc.skyHorizon, themeSmooth);
      waterUniforms.uSunColor.value.lerp(tc.sunColor, themeSmooth);
      petalUniforms.uSunColor.value.lerp(tc.sunColor, themeSmooth);
      petalUniforms.uTranslucency.value +=
        ((themeRef.current === "golden" ? 0.98 : themeRef.current === "night" ? 0.14 : 0.62) -
          petalUniforms.uTranslucency.value) *
        themeSmooth;
      scene.fog.color.lerp(tc.fog, themeSmooth);
      sunLight.color.lerp(tc.sunColor, themeSmooth);
      sunLight.intensity += (tl.sunIntensity - sunLight.intensity) * themeSmooth;
      ambientLight.intensity += (tl.ambientIntensity - ambientLight.intensity) * themeSmooth;
      fireflyMat.opacity += ((themeRef.current === "night" ? 0.92 : 0) - fireflyMat.opacity) * themeSmooth;
      starMat.opacity += ((themeRef.current === "night" ? 0.85 : 0) - starMat.opacity) * themeSmooth;

      if (layersRef.current.animation) {
        grassUniforms.uTime.value = t;
        grassUniforms.uGust.value = gustStrength;
        foliageUniforms.uTime.value = t;
        foliageUniforms.uGust.value = gustStrength;
        waterUniforms.uTime.value = t;
        skyUniforms.uTime.value = t;

        const bloomSmooth = 1 - Math.exp(-7 * dt);
        const faceSmooth = 1 - Math.exp(-6 * dt);
        for (const f of plantedFlowers) {
          if (f.currentScale < f.targetScale - 0.002) {
            f.currentScale += (f.targetScale - f.currentScale) * bloomSmooth;
            f.root.scale.setScalar(f.currentScale);
          }
          const wind = Math.sin(t * 1.7 + f.phase) * 0.065 + gustStrength * 0.18;
          f.swayPivot.rotation.z = wind;
          f.swayPivot.rotation.x = Math.cos(t * 1.3 + f.phase) * 0.035;

          // Smoothly turn every bloom to face the viewer's eyes
          if (f.head) {
            const dx = camera.position.x - f.x;
            const dz = camera.position.z - f.z;
            const distH = Math.hypot(dx, dz);
            if (distH > 0.25) {
              const targetHeadYaw = Math.atan2(dx, dz);
              let diff = ((targetHeadYaw - f.head.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
              if (diff < -Math.PI) diff += Math.PI * 2;
              f.head.rotation.order = "YXZ";
              f.head.rotation.y += diff * faceSmooth;
              if (!f.aquatic) {
                const dy = camera.position.y - (f.y + 0.35);
                const eyeTilt = Math.max(0.18, Math.min(1.15, Math.PI / 2 - Math.atan2(dy, distH)));
                f.head.rotation.x += (eyeTilt - f.head.rotation.x) * faceSmooth;
              }
            }
          }
        }

        for (const b of butterflies) {
          const flap = Math.sin(t * 13 + b.phase) * 0.72;
          b.leftWing.rotation.y = Math.PI - flap;
          b.rightWing.rotation.y = flap;
          b.group.position.x = b.baseX + Math.sin(t * b.speed + b.phase) * 2.2;
          b.group.position.y = b.baseY + Math.sin(t * 2.2 + b.phase) * 0.35;
          b.group.position.z = b.baseZ + Math.cos(t * b.speed * 0.8 + b.phase) * 2.2;
          b.group.rotation.y = Math.cos(t * b.speed + b.phase) * 0.8;
        }

        for (const bee of bees) {
          const buzz = Math.sin(t * 36 + bee.phase) * 0.65;
          bee.wL.rotation.z = buzz;
          bee.wR.rotation.z = -buzz;
          bee.group.position.x = bee.baseX + Math.sin(t * 1.3 + bee.phase) * 0.85;
          bee.group.position.y = bee.baseY + Math.sin(t * 3.1 + bee.phase) * 0.16;
          bee.group.position.z = bee.baseZ + Math.cos(t * 1.1 + bee.phase) * 0.75;
        }

        motePoints.rotation.y = t * 0.025;
        motePoints.position.y = Math.sin(t * 0.32) * 0.25;

        for (let i = pollenParticles.length - 1; i >= 0; i--) {
          const p = pollenParticles[i];
          p.mesh.position.x += p.vx + gustStrength * 0.04;
          p.mesh.position.y += p.vy;
          p.mesh.position.z += p.vz;
          p.life -= 0.02;
          p.mesh.material.opacity = Math.max(0, p.life);
          if (p.life <= 0) {
            animGroup.remove(p.mesh);
            pollenParticles.splice(i, 1);
          }
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("wheel", onWheel);
      renderer.domElement.removeEventListener("touchmove", onTouchMove);
      renderer.domElement.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="garden-3d-canvas" />;
}
