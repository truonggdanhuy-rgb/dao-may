import * as THREE from 'three';
import { createLambertMaterial, createToonMaterial } from '../engine/materials';
import {
  buildWoodenFenceChain,
  CircleCollider,
  mergeClean,
  populateCohesiveIslandFlora,
} from './islandFloraProps';
import {
  BalloonAnchorInfo,
  buildHotAirBalloon,
  buildNatureSceneryProps,
} from './islandLandmarks';
import { createRiverWaterTextures } from './waterEffects';
import {
  FarmPlotState,
  getCropById,
  getPlotId,
  VALLEY_GRID_COLS,
  VALLEY_GRID_ROWS,
} from '../features/farming/farmingCatalog';
import {
  buildCropStageMesh,
  buildDairyCowRig,
  buildFarmHenRig,
} from '../features/farming/farmingAssets';

export interface ValleyInteractAnchor {
  x: number;
  y: number;
  z: number;
  groundX: number;
  groundZ: number;
}

export interface ValleyStage {
  group: THREE.Group;
  getGroundHeight: (x: number, z: number, currentY?: number) => number;
  resolveCollision: (
    x: number,
    z: number,
    actorRadius?: number,
    currentY?: number,
    airHeight?: number,
  ) => { x: number; z: number };
  getSpawnPoint: () => { x: number; y: number; z: number };
  getBalloonAnchor: () => BalloonAnchorInfo;
  getKitchenAnchor: () => ValleyInteractAnchor;
  getKitchenRayTargets: () => THREE.Object3D[];
  getFarmerAnchor: () => ValleyInteractAnchor;
  getFarmerRayTargets: () => THREE.Object3D[];
  getCowAnchor: () => ValleyInteractAnchor;
  getCowRayTargets: () => THREE.Object3D[];
  getCoopAnchor: () => ValleyInteractAnchor;
  getCoopRayTargets: () => THREE.Object3D[];
  getTargetPlotAtPlayer: (x: number, z: number, yaw: number) => string | null;
  getPlotWorldCenter: (plotId: string) => { x: number; y: number; z: number } | null;
  syncFarmPlots: (
    plots: Record<string, FarmPlotState>,
    highlightedPlotId: string | null,
  ) => void;
  syncLivestock: (milkReady: boolean, coopEggCount: number) => void;
  clampCameraPosition: (camPos: THREE.Vector3, activeGroundY: number) => void;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const VALLEY_WATER_Y = -0.34;
const VALLEY_BRIDGE_X = -5.65;
const VALLEY_BRIDGE_Z = 2.6;
const VALLEY_BRIDGE_HALF_LEN = 2.15;
const VALLEY_BRIDGE_HALF_WIDTH = 0.84;

const FARM_TILE_SIZE = 1.12;
const FARM_ORIGIN_X = -2.2;
const FARM_ORIGIN_Z = -2.0;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq <= 1e-6) return Math.hypot(px - ax, pz - az);
  const t = THREE.MathUtils.clamp(
    ((px - ax) * abx + (pz - az) * abz) / lenSq,
    0,
    1,
  );
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

function valleyBrookCenterX(z: number): number {
  const distFromBridge = Math.max(0, Math.abs(z - VALLEY_BRIDGE_Z) - 1.35);
  const blend = smoothstep(0, 3.2, distFromBridge);
  return VALLEY_BRIDGE_X + blend * Math.sin((z - VALLEY_BRIDGE_Z) * 0.22) * 0.85;
}

function getValleyWaterDist(x: number, z: number): number {
  const cx = valleyBrookCenterX(z);
  return Math.abs(x - cx);
}

const VALLEY_PATHS: [number, number][][] = [
  // Balloon deck -> Bridge -> Central courtyard
  [
    [-9.2, 2.6],
    [-7.6, 2.6],
    [-3.6, 2.6],
    [-3.1, 0.8],
    [-3.1, -3.5],
  ],
  // Courtyard -> Farmhouse Kitchen & Farmer Tom
  [
    [-3.1, -3.5],
    [0.6, -4.4],
    [5.4, -4.6],
    [7.2, -3.2],
  ],
  // Path down to Livestock & Coop gates
  [
    [7.0, -3.4],
    [7.0, 1.4],
  ],
  // Southern garden walkway
  [
    [-3.1, 2.6],
    [-2.8, 4.6],
    [2.4, 4.8],
  ],
];

function getValleyPathDist(x: number, z: number): number {
  let best = 999;
  for (const poly of VALLEY_PATHS) {
    for (let i = 0; i < poly.length - 1; i++) {
      const d = distToSegment(
        x,
        z,
        poly[i][0],
        poly[i][1],
        poly[i + 1][0],
        poly[i + 1][1],
      );
      if (d < best) best = d;
    }
  }
  return best;
}

function getValleyHillHeight(x: number, z: number): number {
  // Keep central farm valley cozy & flat inside radius ~12.8; gentle hills rise beyond!
  const ellipseDist = Math.hypot(x / 14.5, z / 12.2);
  const bowlRim = smoothstep(0.92, 1.48, ellipseDist) * 3.4;
  const knoll = Math.sin(x * 0.25) * Math.cos(z * 0.28) * 0.35 * smoothstep(0.88, 1.35, ellipseDist);
  return bowlRim + Math.max(0, knoll);
}

export function getValleyTerrainHeight(x: number, z: number): number {
  const hill = getValleyHillHeight(x, z);
  const wd = getValleyWaterDist(x, z);
  const carve = (1 - smoothstep(0.55, 2.15, wd)) * 1.1;
  return hill - carve;
}

function getValleyBridgeY(x: number, z: number): number | null {
  const dx = x - VALLEY_BRIDGE_X;
  const dz = z - VALLEY_BRIDGE_Z;
  if (
    Math.abs(dx) <= VALLEY_BRIDGE_HALF_LEN + 0.14 &&
    Math.abs(dz) <= VALLEY_BRIDGE_HALF_WIDTH + 0.04
  ) {
    const t = THREE.MathUtils.clamp(dx / VALLEY_BRIDGE_HALF_LEN, -1, 1);
    return 0.03 + Math.cos(t * (Math.PI / 2)) * 0.44;
  }
  return null;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function disposeObjTree(obj: THREE.Object3D) {
  obj.traverse((node) => {
    if ((node as THREE.Mesh).isMesh || (node as THREE.Points).isPoints) {
      const m = node as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mt) => mt.dispose());
      } else {
        m.material?.dispose();
      }
    }
  });
}

export function createValleyStage(scene: THREE.Scene): ValleyStage {
  const group = new THREE.Group();
  const rand = seededRand(20261130);

  // Warm golden-meadow valley sky
  scene.background = new THREE.Color('#D7F2FF');
  scene.fog = new THREE.Fog('#E3F6FF', 34, 90);

  const ambLight = new THREE.AmbientLight('#FFF8EC', 0.48);
  const hemiLight = new THREE.HemisphereLight('#FFFDF8', '#90C46E', 0.88);
  const keyLight = new THREE.DirectionalLight('#FFF3DA', 0.92);
  keyLight.position.set(11, 18, 13);
  const rimLight = new THREE.DirectionalLight('#BDE8FF', 0.36);
  rimLight.position.set(-12, 9, -10);
  scene.add(ambLight, hemiLight, keyLight, rimLight);

  const circleColliders: CircleCollider[] = [];
  const boxColliders: BoxCollider[] = [];

  // Bridge side handrail colliders
  boxColliders.push(
    {
      minX: VALLEY_BRIDGE_X - VALLEY_BRIDGE_HALF_LEN + 0.15,
      maxX: VALLEY_BRIDGE_X + VALLEY_BRIDGE_HALF_LEN - 0.15,
      minZ: VALLEY_BRIDGE_Z + VALLEY_BRIDGE_HALF_WIDTH - 0.04,
      maxZ: VALLEY_BRIDGE_Z + VALLEY_BRIDGE_HALF_WIDTH + 0.28,
    },
    {
      minX: VALLEY_BRIDGE_X - VALLEY_BRIDGE_HALF_LEN + 0.15,
      maxX: VALLEY_BRIDGE_X + VALLEY_BRIDGE_HALF_LEN - 0.15,
      minZ: VALLEY_BRIDGE_Z - VALLEY_BRIDGE_HALF_WIDTH - 0.28,
      maxZ: VALLEY_BRIDGE_Z - VALLEY_BRIDGE_HALF_WIDTH + 0.04,
    },
  );

  // ---------------------------------------------------------------------------
  // 1. VALLEY TERRAIN BOWL (Flat cozy central meadow + river carve + rolling hills)
  // ---------------------------------------------------------------------------
  const gridX = 72;
  const gridZ = 64;
  const widthX = 48;
  const depthZ = 42;
  const tPos: number[] = [];
  const tCols: number[] = [];
  const tIdx: number[] = [];

  const cGrass = new THREE.Color('#86CE63');
  const cCloverGrass = new THREE.Color('#7AC459');
  const cHillGrass = new THREE.Color('#95D96E');
  const cPath = new THREE.Color('#E8CA94');
  const cSand = new THREE.Color('#DFC893');
  const cShallowBed = new THREE.Color('#7BA69A');
  const cDeepBed = new THREE.Color('#3B6D75');
  const tmpC = new THREE.Color();

  for (let iz = 0; iz <= gridZ; iz++) {
    const pz = -depthZ * 0.5 + (iz / gridZ) * depthZ;
    for (let ix = 0; ix <= gridX; ix++) {
      const px = -widthX * 0.5 + (ix / gridX) * widthX;
      const py = getValleyTerrainHeight(px, pz);
      tPos.push(px, py, pz);

      const hill = getValleyHillHeight(px, pz);
      const wd = getValleyWaterDist(px, pz);
      const pd = getValleyPathDist(px, pz);
      const patch = Math.sin(px * 0.4) * Math.cos(pz * 0.4) * 0.5 + 0.5;

      tmpC.copy(cGrass).lerp(cCloverGrass, patch * 0.35);
      tmpC.lerp(cHillGrass, smoothstep(0.3, 2.2, hill));

      if (wd > 1.7) {
        tmpC.lerp(cPath, 1 - smoothstep(0.55, 1.25, pd));
      }
      if (wd < 2.15) {
        tmpC.lerp(cSand, 1 - smoothstep(1.35, 2.15, wd));
        if (wd < 1.38) {
          tmpC.lerp(cShallowBed, 1 - smoothstep(0.8, 1.38, wd));
        }
        if (wd < 0.85) {
          tmpC.lerp(cDeepBed, 1 - smoothstep(0.2, 0.85, wd));
        }
      }

      tCols.push(tmpC.r, tmpC.g, tmpC.b);
    }
  }

  const rowStride = gridX + 1;
  for (let iz = 0; iz < gridZ; iz++) {
    for (let ix = 0; ix < gridX; ix++) {
      const a = iz * rowStride + ix;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      tIdx.push(a, c, d, a, d, b);
    }
  }

  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(tCols, 3));
  terrainGeo.setIndex(tIdx);
  terrainGeo.computeVertexNormals();
  group.add(
    new THREE.Mesh(terrainGeo, createToonMaterial('#FFFFFF', { vertexColors: true })),
  );

  // ---------------------------------------------------------------------------
  // 2. VALLEY SPARKLING BROOK & ARCHED BRIDGE
  // ---------------------------------------------------------------------------
  const waterTextures = createRiverWaterTextures();
  const waterMat = createLambertMaterial('#FFFFFF', {
    map: waterTextures.streamTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.7,
    side: THREE.FrontSide,
    depthWrite: false,
  });

  const cWaterFoam = new THREE.Color('#B5EDFF');
  const cWaterEdge = new THREE.Color('#4DC3E8');
  const cWaterDeep = new THREE.Color('#1F8FC9');

  const brookSegs = 40;
  const brookCols = 5;
  const bPos: number[] = [];
  const bUvs: number[] = [];
  const bCols: number[] = [];
  const bIdx: number[] = [];
  for (let i = 0; i <= brookSegs; i++) {
    const frac = i / brookSegs;
    const bz = THREE.MathUtils.lerp(-20, 20, frac);
    const cx = valleyBrookCenterX(bz);
    const halfW = 1.68;
    for (let c = 0; c < brookCols; c++) {
      const u = (c / (brookCols - 1)) * 2 - 1;
      const absU = Math.abs(u);
      const tuck = absU > 0.85 ? 0.08 : 0;
      bPos.push(cx + u * halfW, VALLEY_WATER_Y - tuck, bz);
      bUvs.push(c / (brookCols - 1), frac * 4.5);
      tmpC.copy(cWaterDeep);
      tmpC.lerp(cWaterEdge, smoothstep(0.32, 0.82, absU));
      tmpC.lerp(cWaterFoam, smoothstep(0.84, 1.0, absU) * 0.55);
      bCols.push(tmpC.r, tmpC.g, tmpC.b);
    }
    if (i < brookSegs) {
      for (let c = 0; c < brookCols - 1; c++) {
        const a = i * brookCols + c;
        const b = a + 1;
        const d = (i + 1) * brookCols + c;
        const e = d + 1;
        bIdx.push(a, d, e, a, e, b);
      }
    }
  }
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
  bGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUvs, 2));
  bGeo.setAttribute('color', new THREE.Float32BufferAttribute(bCols, 3));
  bGeo.setIndex(bIdx);
  bGeo.computeVertexNormals();
  const brookMesh = new THREE.Mesh(bGeo, waterMat);
  brookMesh.renderOrder = 3;
  group.add(brookMesh);

  // Arched Wooden Bridge across the Valley Brook
  const bridgeGroup = new THREE.Group();
  const plankWoodMat = createToonMaterial('#C5874F');
  const plankAltMat = createToonMaterial('#B67943');
  const railWoodMat = createToonMaterial('#9C6438');
  const postCapMat = createToonMaterial('#EAD09B');

  for (let i = 0; i < 15; i++) {
    const u = i / 14;
    const px = THREE.MathUtils.lerp(
      VALLEY_BRIDGE_X - VALLEY_BRIDGE_HALF_LEN + 0.14,
      VALLEY_BRIDGE_X + VALLEY_BRIDGE_HALF_LEN - 0.14,
      u,
    );
    const t = (px - VALLEY_BRIDGE_X) / VALLEY_BRIDGE_HALF_LEN;
    const py = 0.03 + Math.cos(t * (Math.PI / 2)) * 0.44;
    const slope =
      (-Math.sin(t * (Math.PI / 2)) * (Math.PI / 2) * 0.44) / VALLEY_BRIDGE_HALF_LEN;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.09, VALLEY_BRIDGE_HALF_WIDTH * 2 + 0.08),
      i % 2 === 0 ? plankWoodMat : plankAltMat,
    );
    plank.position.set(px, py - 0.04, VALLEY_BRIDGE_Z);
    plank.rotation.z = Math.atan(slope);
    bridgeGroup.add(plank);
  }
  for (const sideSign of [-1, 1]) {
    const sideZ = VALLEY_BRIDGE_Z + sideSign * (VALLEY_BRIDGE_HALF_WIDTH + 0.04);
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = -1 + (i / 10) * 2;
      const bx = VALLEY_BRIDGE_X + t * VALLEY_BRIDGE_HALF_LEN;
      const by = 0.03 + Math.cos(t * (Math.PI / 2)) * 0.44;
      railPts.push(new THREE.Vector3(bx, by + 0.6, sideZ));
    }
    const handrail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 14, 0.05, 8, false),
      railWoodMat,
    );
    bridgeGroup.add(handrail);
    for (const pt of [-0.95, 0, 0.95]) {
      const px = VALLEY_BRIDGE_X + pt * VALLEY_BRIDGE_HALF_LEN;
      const py = 0.03 + Math.cos(pt * (Math.PI / 2)) * 0.44;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.075, 0.74, 8),
        railWoodMat,
      );
      post.position.set(px, py + 0.34, sideZ);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), postCapMat);
      cap.position.set(px, py + 0.72, sideZ);
      bridgeGroup.add(post, cap);
    }
  }
  group.add(bridgeGroup);

  // ---------------------------------------------------------------------------
  // 3. HOT AIR BALLOON RETURN PAD (West Bank across the bridge)
  // ---------------------------------------------------------------------------
  const balloon = buildHotAirBalloon(
    group,
    -9.6,
    2.6,
    getValleyTerrainHeight,
    circleColliders,
  );

  // ---------------------------------------------------------------------------
  // 4. COZY FARMHOUSE COTTAGE & OUTDOOR KITCHEN ("Nhà Bếp Thung Lũng")
  // ---------------------------------------------------------------------------
  const kitchenRayTargets: THREE.Object3D[] = [];
  const smokePuffs: { mesh: THREE.Mesh; offset: number }[] = [];
  const steamPuffs: { mesh: THREE.Mesh; offset: number }[] = [];

  {
    const cottageRoot = new THREE.Group();
    const cx = -1.7;
    const cz = -6.7;
    const gy = getValleyTerrainHeight(cx, cz);
    cottageRoot.position.set(cx, gy, cz);

    const wallMat = createToonMaterial('#FFF6E5');
    const timberMat = createToonMaterial('#8E5938');
    const roofMat = createToonMaterial('#E07152');
    const stoneMat = createToonMaterial('#94A3B8');
    const glowWinMat = createToonMaterial('#FFE694', {
      emissive: '#F59E0B',
      emissiveIntensity: 0.45,
    });
    const potIronMat = createToonMaterial('#334155');
    const soupMat = createToonMaterial('#FB923C', {
      emissive: '#EA580C',
      emissiveIntensity: 0.2,
    });
    const flameMat = createToonMaterial('#FF9F1C', {
      emissive: '#F97316',
      emissiveIntensity: 0.85,
    });

    // Stone foundation
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.24, 2.3), stoneMat);
    base.position.y = 0.12;
    cottageRoot.add(base);

    // Cottage walls
    const walls = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.75, 2.05), wallMat);
    walls.position.y = 1.1;
    cottageRoot.add(walls);
    kitchenRayTargets.push(walls);

    // Timber corner posts & beam
    for (const px of [-1.42, 1.42]) {
      for (const pz of [-1.02, 1.02]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.8, 0.16), timberMat);
        post.position.set(px, 1.12, pz);
        cottageRoot.add(post);
      }
    }

    // Pitched Terracotta Gable Roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.25, 1.25, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.22, 1.0, 0.94);
    roof.position.y = 2.52;
    cottageRoot.add(roof);

    // Cozy Stone Chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.35, 0.46), stoneMat);
    chimney.position.set(-0.92, 2.65, -0.35);
    cottageRoot.add(chimney);

    const smokeMat = createToonMaterial('#FFFFFF', { transparent: true, opacity: 0.72 });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.16 + i * 0.03, 8, 6), smokeMat);
      puff.position.set(cx - 0.92, gy + 3.45 + i * 0.38, cz - 0.35);
      group.add(puff);
      smokePuffs.push({ mesh: puff, offset: i * 0.25 });
    }

    // Arched Front Door + Porch Canopy
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.18, 0.12), timberMat);
    door.position.set(-0.42, 0.82, 1.05);
    const doorKnob = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 6),
      createToonMaterial('#FACC15'),
    );
    doorKnob.position.set(-0.2, 0.82, 1.13);
    cottageRoot.add(door, doorKnob);
    kitchenRayTargets.push(door);

    // Warm Glowing Windows
    for (const wx of [0.58, -1.06]) {
      if (wx < 0) continue; // front right window
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.1), timberMat);
      frame.position.set(wx, 1.18, 1.04);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.12), glowWinMat);
      glass.position.set(wx, 1.18, 1.05);
      const boxPlanter = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.2), timberMat);
      boxPlanter.position.set(wx, 0.84, 1.12);
      cottageRoot.add(frame, glass, boxPlanter);
    }

    // Outdoor Veranda Kitchen Hearth immediately to the right (+X = 2.15 local -> world x ≈ +0.45)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 1.85), plankWoodMat);
    deck.position.set(2.45, 0.08, 0.35);
    cottageRoot.add(deck);

    // Brick & Stone Hearth Stove
    const stoveBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.84, 0.82), stoneMat);
    stoveBase.position.set(2.1, 0.58, 0.12);
    const stoveFlue = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.42), stoneMat);
    stoveFlue.position.set(2.1, 1.48, -0.05);
    const fireHole = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.12), flameMat);
    fireHole.position.set(2.1, 0.46, 0.52);
    cottageRoot.add(stoveBase, stoveFlue, fireHole);
    kitchenRayTargets.push(stoveBase, stoveFlue);

    // Simmering Stew Pot on Hearth
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.24, 14), potIronMat);
    pot.position.set(2.1, 1.12, 0.16);
    const soup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14), soupMat);
    soup.position.set(2.1, 1.23, 0.16);
    cottageRoot.add(pot, soup);
    kitchenRayTargets.push(pot);

    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 5), smokeMat);
      sp.position.set(cx + 2.1, gy + 1.38 + i * 0.26, cz + 0.16);
      group.add(sp);
      steamPuffs.push({ mesh: sp, offset: i * 0.33 });
    }

    // Prep Counter with Wooden Cutting Board & Bread Loaf
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.68), plankWoodMat);
    counter.position.set(3.12, 0.55, 0.18);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.04, 0.32),
      createToonMaterial('#FDE68A'),
    );
    board.position.set(3.12, 0.96, 0.2);
    cottageRoot.add(counter, board);
    kitchenRayTargets.push(counter);

    // Awning Posts & Striped Porch Roof over Outdoor Kitchen
    for (const px of [1.65, 3.55]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.85, 8), timberMat);
      p.position.set(px, 1.05, 1.12);
      cottageRoot.add(p);
    }
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 1.65), roofMat);
    porchRoof.position.set(2.55, 2.02, 0.45);
    porchRoof.rotation.x = 0.22;
    cottageRoot.add(porchRoof);

    group.add(cottageRoot);
    boxColliders.push(
      { minX: cx - 1.55, maxX: cx + 1.55, minZ: cz - 1.15, maxZ: cz + 1.12 },
      { minX: cx + 1.55, maxX: cx + 3.62, minZ: cz - 0.35, maxZ: cz + 0.65 },
    );
  }

  // ---------------------------------------------------------------------------
  // 5. FARMER TOM NPC & SEED STALL ("Bác Tom - Hạt Giống")
  // ---------------------------------------------------------------------------
  const farmerRayTargets: THREE.Object3D[] = [];
  const farmerHeadGroup = new THREE.Group();
  const farmerArmWave = new THREE.Group();
  const farmerX = 5.4;
  const farmerZ = -6.4;
  {
    const gy = getValleyTerrainHeight(farmerX, farmerZ);
    const stall = new THREE.Group();
    stall.position.set(farmerX, gy, farmerZ);

    const counterMat = createToonMaterial('#B87B49');
    const awningA = createToonMaterial('#4CAF50');
    const awningB = createToonMaterial('#FFFBEB');

    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 0.72), counterMat);
    counter.position.set(0, 0.425, 0.35);
    stall.add(counter);
    farmerRayTargets.push(counter);

    for (const px of [-0.95, 0.95]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 2.0, 8), railWoodMat);
      post.position.set(px, 1.0, 0.35);
      stall.add(post);
    }

    for (let i = 0; i < 5; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.1, 1.15),
        i % 2 === 0 ? awningA : awningB,
      );
      stripe.position.set(-0.9 + i * 0.45, 2.04, 0.25);
      stripe.rotation.x = 0.25;
      stall.add(stripe);
    }

    // Seed sack & pumpkin prop on stall
    const sack = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 8),
      createToonMaterial('#F5E6C8'),
    );
    sack.scale.set(1, 1.18, 0.85);
    sack.position.set(-0.62, 1.02, 0.38);
    const pump = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      createToonMaterial('#EA580C'),
    );
    pump.scale.set(1.15, 0.88, 1.15);
    pump.position.set(0.65, 1.0, 0.38);
    stall.add(sack, pump);

    // Cute Farmer Tom NPC standing beside counter facing +Z
    const tom = new THREE.Group();
    tom.position.set(0, 0, -0.35);
    const furMat = createToonMaterial('#C58B58');
    const apronMat = createToonMaterial('#3B82F6');
    const hatMat = createToonMaterial('#EAB308');
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.32, 8, 12), apronMat);
    body.position.y = 0.48;
    tom.add(body);
    farmerRayTargets.push(body);

    farmerHeadGroup.position.set(0, 0.98, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), furMat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.045, 16), hatMat);
    brim.position.y = 0.22;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 14), hatMat);
    crown.position.y = 0.31;
    const muzzle = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 8),
      createToonMaterial('#FFF3DB'),
    );
    muzzle.position.set(0, -0.04, 0.24);
    const eyeMat = createToonMaterial('#1F1B18');
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), eyeMat);
      eye.position.set(s * 0.1, 0.04, 0.25);
      farmerHeadGroup.add(eye);
    }
    farmerHeadGroup.add(head, brim, crown, muzzle);
    tom.add(farmerHeadGroup);
    farmerRayTargets.push(head);

    farmerArmWave.position.set(0.28, 0.65, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 8), furMat);
    arm.position.y = -0.1;
    farmerArmWave.add(arm);
    tom.add(farmerArmWave);

    stall.add(tom);
    group.add(stall);
    boxColliders.push({ minX: farmerX - 1.15, maxX: farmerX + 1.15, minZ: farmerZ - 0.75, maxZ: farmerZ + 0.78 });
  }

  // ---------------------------------------------------------------------------
  // 6. DAIRY COW PASTURE ("Chuồng Bò Sữa") & CHICKEN COOP ("Chuồng Gà")
  // ---------------------------------------------------------------------------
  const cowRayTargets: THREE.Object3D[] = [];
  const cow1 = buildDairyCowRig('spotted');
  const cow2 = buildDairyCowRig('caramel');
  const milkBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    createToonMaterial('#FFFDF9', { emissive: '#93C5FD', emissiveIntensity: 0.45 }),
  );
  {
    const gy = getValleyTerrainHeight(9.4, 1.4);
    cow1.root.position.set(9.1, gy, 0.6);
    cow1.root.rotation.y = -Math.PI * 0.35;
    cow2.root.position.set(10.1, gy, 2.2);
    cow2.root.rotation.y = -Math.PI * 0.72;
    milkBeacon.position.set(9.1, gy + 1.45, 0.6);
    group.add(cow1.root, cow2.root, milkBeacon);
    cowRayTargets.push(...cow1.rayTargets, ...cow2.rayTargets);
    circleColliders.push({ x: 9.1, z: 0.6, radius: 0.55 }, { x: 10.1, z: 2.2, radius: 0.55 });

    // Wooden fence around pasture (open west gate around z=1.4 so player can step right in!)
    buildWoodenFenceChain(
      group,
      [
        [7.6, -0.3],
        [9.4, -0.3],
        [11.4, -0.3],
        [11.4, 1.5],
        [11.4, 3.3],
        [9.4, 3.3],
        [7.6, 3.3],
      ],
      getValleyTerrainHeight,
      circleColliders,
    );

    // Cute hay bale & water trough
    const hay = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.52, 10),
      createToonMaterial('#EAB308'),
    );
    hay.rotation.z = Math.PI / 2;
    hay.position.set(10.6, gy + 0.3, 0.4);
    const trough = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.24, 0.9),
      createToonMaterial('#8E5938'),
    );
    trough.position.set(8.2, gy + 0.12, 2.7);
    group.add(hay, trough);
    circleColliders.push({ x: 10.6, z: 0.4, radius: 0.4 });
  }

  const coopRayTargets: THREE.Object3D[] = [];
  const hens = [
    buildFarmHenRig('white'),
    buildFarmHenRig('gold'),
    buildFarmHenRig('brown'),
  ];
  const coopEggMeshes: THREE.Mesh[] = [];
  {
    const coopX = 9.4;
    const coopZ = -3.4;
    const gy = getValleyTerrainHeight(coopX, coopZ);

    const coopGroup = new THREE.Group();
    coopGroup.position.set(coopX, gy, coopZ);

    const coopBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.0, 1.2),
      createToonMaterial('#FDE68A'),
    );
    coopBody.position.set(0.4, 0.5, 0);
    const coopRoof = new THREE.Mesh(
      new THREE.ConeGeometry(1.18, 0.72, 4),
      createToonMaterial('#EF4444'),
    );
    coopRoof.rotation.y = Math.PI / 4;
    coopRoof.position.set(0.4, 1.32, 0);
    const doorHole = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.45, 0.38),
      createToonMaterial('#3B2618'),
    );
    doorHole.position.set(-0.26, 0.24, 0);

    // Straw egg nest box right beside the coop door
    const nestRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.08, 7, 16),
      createToonMaterial('#EAB308'),
    );
    nestRing.rotation.x = Math.PI / 2;
    nestRing.position.set(-0.62, 0.08, 0.48);
    coopGroup.add(coopBody, coopRoof, doorHole, nestRing);
    coopRayTargets.push(coopBody, coopRoof, nestRing);

    const eggOffsets: [number, number][] = [
      [-0.72, 0.44],
      [-0.52, 0.46],
      [-0.62, 0.6],
    ];
    for (const [ex, ez] of eggOffsets) {
      const egg = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 8),
        createToonMaterial('#FFFBEB'),
      );
      egg.scale.set(0.85, 1.2, 0.85);
      egg.position.set(ex, 0.14, ez);
      coopGroup.add(egg);
      coopRayTargets.push(egg);
      coopEggMeshes.push(egg);
    }

    group.add(coopGroup);
    circleColliders.push({ x: coopX + 0.4, z: coopZ, radius: 0.9 });

    const henSpots: [number, number, number][] = [
      [8.3, -2.5, 0.6],
      [7.9, -3.7, 2.2],
      [8.6, -4.2, -0.8],
    ];
    hens.forEach((h, idx) => {
      const [hx, hz, rot] = henSpots[idx];
      h.root.position.set(hx, getValleyTerrainHeight(hx, hz), hz);
      h.root.rotation.y = rot;
      group.add(h.root);
      coopRayTargets.push(...h.rayTargets);
    });

    buildWoodenFenceChain(
      group,
      [
        [7.6, -4.8],
        [9.8, -4.8],
        [10.8, -4.8],
        [10.8, -2.0],
        [7.6, -2.0],
      ],
      getValleyTerrainHeight,
      circleColliders,
    );
  }

  // Cute Stone Well near path
  {
    const wx = -2.8;
    const wz = 4.4;
    const gy = getValleyTerrainHeight(wx, wz);
    const well = new THREE.Group();
    well.position.set(wx, gy, wz);
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.5, 0.48, 12),
      createToonMaterial('#94A3B8'),
    );
    wall.position.y = 0.24;
    const waterDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.36, 12),
      createToonMaterial('#38BDF8'),
    );
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.y = 0.45;
    for (const sx of [-0.42, 0.42]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), railWoodMat);
      p.position.set(sx, 0.85, 0);
      well.add(p);
    }
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 0.45, 4),
      createToonMaterial('#C26B4A'),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.48;
    well.add(wall, waterDisc, roof);
    group.add(well);
    circleColliders.push({ x: wx, z: wz, radius: 0.62 });
  }

  // ---------------------------------------------------------------------------
  // 7. 8x6 = 48 TILLABLE FARM GRID PLOTS + TARGET RING + DYNAMIC CROP MESHES
  // ---------------------------------------------------------------------------
  const drySoilMat = createToonMaterial('#A37044');
  const wetSoilMat = createToonMaterial('#57351D');
  const grassPlotDotMat = createToonMaterial('#71BA52');

  const plotSlotMap = new Map<
    string,
    {
      col: number;
      row: number;
      cx: number;
      cz: number;
      gy: number;
      root: THREE.Group;
      grassMarkers: THREE.Group;
      soilGroup: THREE.Group;
      soilBed: THREE.Mesh;
      soilRidges: THREE.Mesh[];
      cropAnchor: THREE.Group;
      readyStar: THREE.Mesh;
      visualKey: string;
    }
  >();

  // Corner fence posts framing the 8x6 field cleanly without blocking access
  const fieldMinX = FARM_ORIGIN_X - FARM_TILE_SIZE * 0.55;
  const fieldMaxX = FARM_ORIGIN_X + (VALLEY_GRID_COLS - 0.45) * FARM_TILE_SIZE;
  const fieldMinZ = FARM_ORIGIN_Z - FARM_TILE_SIZE * 0.55;
  const fieldMaxZ = FARM_ORIGIN_Z + (VALLEY_GRID_ROWS - 0.45) * FARM_TILE_SIZE;
  for (const cx of [fieldMinX, fieldMaxX]) {
    for (const cz of [fieldMinZ, fieldMaxZ]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.085, 0.65, 8),
        railWoodMat,
      );
      post.position.set(cx, getValleyTerrainHeight(cx, cz) + 0.32, cz);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), postCapMat);
      cap.position.set(cx, getValleyTerrainHeight(cx, cz) + 0.66, cz);
      group.add(post, cap);
      circleColliders.push({ x: cx, z: cz, radius: 0.18 });
    }
  }

  const readyStarMat = createToonMaterial('#FDE047', {
    emissive: '#F59E0B',
    emissiveIntensity: 0.48,
  });

  for (let row = 0; row < VALLEY_GRID_ROWS; row++) {
    for (let col = 0; col < VALLEY_GRID_COLS; col++) {
      const plotId = getPlotId(col, row);
      const cx = FARM_ORIGIN_X + col * FARM_TILE_SIZE;
      const cz = FARM_ORIGIN_Z + row * FARM_TILE_SIZE;
      const gy = getValleyTerrainHeight(cx, cz);

      const root = new THREE.Group();
      root.position.set(cx, gy, cz);

      // Subtle grass-tile corner pegs so all 48 tillable tiles read clearly
      const grassMarkers = new THREE.Group();
      for (const sx of [-0.4, 0.4]) {
        for (const sz of [-0.4, 0.4]) {
          const peg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.055, 0.02, 6),
            grassPlotDotMat,
          );
          peg.position.set(sx, 0.01, sz);
          grassMarkers.add(peg);
        }
      }
      root.add(grassMarkers);

      // Sculpted ridged farm bed (shown when tilled / planted / ready)
      const soilGroup = new THREE.Group();
      soilGroup.visible = false;
      const soilBed = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.06, 0.96),
        drySoilMat,
      );
      soilBed.position.y = 0.03;
      soilGroup.add(soilBed);

      const soilRidges: THREE.Mesh[] = [];
      for (const rz of [-0.26, 0, 0.26]) {
        const ridge = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.075, 0.72, 4, 8),
          drySoilMat,
        );
        ridge.rotation.z = Math.PI / 2;
        ridge.scale.set(1, 1, 0.55);
        ridge.position.set(0, 0.055, rz);
        soilGroup.add(ridge);
        soilRidges.push(ridge);
      }
      root.add(soilGroup);

      const cropAnchor = new THREE.Group();
      cropAnchor.position.y = 0.075;
      root.add(cropAnchor);

      const readyStar = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        readyStarMat,
      );
      readyStar.position.y = 0.82;
      readyStar.visible = false;
      root.add(readyStar);

      group.add(root);
      plotSlotMap.set(plotId, {
        col,
        row,
        cx,
        cz,
        gy,
        root,
        grassMarkers,
        soilGroup,
        soilBed,
        soilRidges,
        cropAnchor,
        readyStar,
        visualKey: 'grass|none|0|0',
      });
    }
  }

  // Highlight reticle frame over player's targeted tile
  const highlightGroup = new THREE.Group();
  const hlMat = createToonMaterial('#FEF08A', {
    emissive: '#FACC15',
    emissiveIntensity: 0.4,
    transparent: true,
    opacity: 0.9,
  });
  for (const side of [-0.48, 0.48]) {
    const barZ = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.035, 0.065), hlMat);
    barZ.position.set(0, 0.055, side);
    const barX = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.035, 1.02), hlMat);
    barX.position.set(side, 0.055, 0);
    highlightGroup.add(barZ, barX);
  }
  highlightGroup.visible = false;
  group.add(highlightGroup);

  // ---------------------------------------------------------------------------
  // 8. PERIMETER VALLEY TREES, FLOWERING BUSHES & COHESIVE FLORA
  // ---------------------------------------------------------------------------
  const trees: [number, number, number, boolean][] = [
    [-12.6, -7.2, 1.12, false],
    [-11.8, 7.6, 1.08, true],
    [-8.6, -9.8, 1.15, false],
    [-5.2, -10.4, 1.05, true],
    [1.8, -10.8, 1.14, false],
    [8.2, -10.2, 1.12, true],
    [13.0, -7.4, 1.18, false],
    [13.4, -0.6, 1.1, true],
    [13.2, 5.8, 1.15, false],
    [8.4, 8.6, 1.08, true],
    [2.4, 8.8, 1.14, false],
    [-3.6, 8.6, 1.08, false],
    [-8.8, 9.2, 1.15, true],
    [10.2, -8.8, 1.06, false],
  ];

  const bushes: [number, number, number][] = [
    [-7.8, 0.2, 0.9],
    [-11.2, 4.8, 0.95],
    [-3.6, -3.9, 0.85],
    [2.2, -7.8, 0.92],
    [7.4, -7.6, 0.9],
    [11.8, -2.0, 0.9],
    [11.8, 4.4, 0.92],
    [5.8, 6.8, 0.9],
    [-0.6, 6.8, 0.92],
    [-7.6, 6.2, 0.9],
  ];

  const flowers: [number, number, number][] = [];
  const grassTufts: [number, number, number][] = [];

  for (let i = 0; i < 65; i++) {
    const a = rand() * Math.PI * 2;
    const r = 7.4 + rand() * 7.2;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r;
    if (getValleyWaterDist(fx, fz) < 2.2) continue;
    if (getValleyPathDist(fx, fz) < 1.1) continue;
    if (
      fx >= fieldMinX - 0.6 &&
      fx <= fieldMaxX + 0.6 &&
      fz >= fieldMinZ - 0.6 &&
      fz <= fieldMaxZ + 0.6
    ) {
      continue;
    }
    if (i % 2 === 0) flowers.push([fx, fz, 0.9 + rand() * 0.3]);
    else grassTufts.push([fx, fz, 0.85 + rand() * 0.35]);
  }

  populateCohesiveIslandFlora(
    group,
    getValleyTerrainHeight,
    circleColliders,
    {
      trees,
      heroBoulders: [],
      medRocks: [],
      bushes,
      flowers,
      grassTufts,
      seededRandFn: rand,
      idPrefix: 'valley',
      plateau: 'lower',
    },
  );

  buildNatureSceneryProps(group, getValleyTerrainHeight, circleColliders, {
    fallenLogs: [
      [-10.4, -3.2, 0.65, 0.9],
      [7.4, 5.8, -0.45, 0.95],
    ],
    cairns: [
      [-7.4, -2.6, 0.9],
      [6.2, 6.0, 0.85],
    ],
    clovers: flowers.slice(0, 20).map(([x, z]) => [x + 0.25, z - 0.2, 1.0]),
    dandelions: grassTufts.slice(0, 16).map(([x, z]) => [x - 0.2, z + 0.25, 0.95]),
  });

  scene.add(group);

  // ---------------------------------------------------------------------------
  // PUBLIC QUERIES & FARM PLOT SYNC
  // ---------------------------------------------------------------------------
  const getGroundHeight = (x: number, z: number): number => {
    const tY = getValleyTerrainHeight(x, z);
    const bY = getValleyBridgeY(x, z);
    return bY !== null ? Math.max(tY, bY) : tY;
  };

  const resolveCollision = (
    x: number,
    z: number,
    actorRadius = 0.36,
    currentY = 0,
    airHeight = 0,
  ): { x: number; z: number } => {
    let rx = x;
    let rz = z;

    for (const col of circleColliders) {
      if (
        col.jumpTopY !== undefined &&
        airHeight > 0.08 &&
        currentY + 0.56 >= col.jumpTopY
      ) {
        continue;
      }
      const dx = rx - col.x;
      const dz = rz - col.z;
      const minD = col.radius + actorRadius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.001;
        rx = col.x + (dx / d) * minD;
        rz = col.z + (dz / d) * minD;
      }
    }

    for (const box of boxColliders) {
      const cx = THREE.MathUtils.clamp(rx, box.minX, box.maxX);
      const cz = THREE.MathUtils.clamp(rz, box.minZ, box.maxZ);
      const dx = rx - cx;
      const dz = rz - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < actorRadius * actorRadius) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          rx = cx + (dx / d) * actorRadius;
          rz = cz + (dz / d) * actorRadius;
        } else {
          rz = box.maxZ + actorRadius;
        }
      }
    }

    const onBridge = getValleyBridgeY(rx, rz) !== null;
    if (!onBridge) {
      const wd = getValleyWaterDist(rx, rz);
      if (wd < 1.38) {
        const cx = valleyBrookCenterX(rz);
        const sign = rx >= cx ? 1 : -1;
        rx = cx + sign * 1.38;
      }
    }

    // Keep player smoothly inside cozy walkable valley perimeter
    rx = THREE.MathUtils.clamp(rx, -12.6, 12.6);
    rz = THREE.MathUtils.clamp(rz, -9.6, 8.8);
    return { x: rx, z: rz };
  };

  const getTargetPlotAtPlayer = (x: number, z: number, yaw: number): string | null => {
    // Check point ~0.58m in front of player first; fallback to under player's feet
    const probes: [number, number][] = [
      [x + Math.sin(yaw) * 0.58, z + Math.cos(yaw) * 0.58],
      [x, z],
    ];
    for (const [px, pz] of probes) {
      const col = Math.round((px - FARM_ORIGIN_X) / FARM_TILE_SIZE);
      const row = Math.round((pz - FARM_ORIGIN_Z) / FARM_TILE_SIZE);
      if (col >= 0 && col < VALLEY_GRID_COLS && row >= 0 && row < VALLEY_GRID_ROWS) {
        const id = getPlotId(col, row);
        const slot = plotSlotMap.get(id);
        if (
          slot &&
          Math.abs(px - slot.cx) <= FARM_TILE_SIZE * 0.6 &&
          Math.abs(pz - slot.cz) <= FARM_TILE_SIZE * 0.6
        ) {
          return id;
        }
      }
    }
    return null;
  };

  const syncFarmPlots = (
    plots: Record<string, FarmPlotState>,
    highlightedPlotId: string | null,
  ) => {
    for (const [id, slot] of plotSlotMap.entries()) {
      const st = plots[id];
      if (!st) continue;
      let cropStage: 0 | 1 | 2 = 0;
      if (st.stage === 'ready') {
        cropStage = 2;
      } else if (st.stage === 'planted' && st.cropId) {
        const def = getCropById(st.cropId);
        const frac = def ? st.elapsedSec / def.growSeconds : 0;
        cropStage = frac >= 0.45 ? 1 : 0;
      }
      const nextKey = `${st.stage}|${st.cropId ?? 'none'}|${st.watered ? 1 : 0}|${cropStage}`;
      if (nextKey !== slot.visualKey) {
        slot.visualKey = nextKey;
        const isDug = st.stage !== 'grass';
        slot.grassMarkers.visible = !isDug;
        slot.soilGroup.visible = isDug;
        const soilMat = st.watered ? wetSoilMat : drySoilMat;
        slot.soilBed.material = soilMat;
        for (const r of slot.soilRidges) {
          r.material = soilMat;
        }

        // Rebuild crop mesh inside anchor only when crop/stage changes
        while (slot.cropAnchor.children.length > 0) {
          const old = slot.cropAnchor.children[0];
          slot.cropAnchor.remove(old);
          disposeObjTree(old);
        }
        if ((st.stage === 'planted' || st.stage === 'ready') && st.cropId) {
          const mesh = buildCropStageMesh(st.cropId, cropStage);
          slot.cropAnchor.add(mesh);
        }
        slot.readyStar.visible = st.stage === 'ready';
      }
    }

    if (highlightedPlotId && plotSlotMap.has(highlightedPlotId)) {
      const target = plotSlotMap.get(highlightedPlotId)!;
      highlightGroup.position.set(target.cx, target.gy, target.cz);
      highlightGroup.visible = true;
    } else {
      highlightGroup.visible = false;
    }
  };

  let milkReadyFlag = false;

  const syncLivestock = (milkReady: boolean, coopEggCount: number) => {
    milkReadyFlag = milkReady;
    milkBeacon.visible = milkReady;
    for (let i = 0; i < coopEggMeshes.length; i++) {
      coopEggMeshes[i].visible = i < coopEggCount;
    }
  };

  const kitchenGy = getValleyTerrainHeight(0.6, -5.2);
  const farmerGy = getValleyTerrainHeight(farmerX, farmerZ);
  const cowGy = getValleyTerrainHeight(8.6, 1.4);
  const coopGy = getValleyTerrainHeight(8.4, -3.4);

  return {
    group,
    getGroundHeight,
    resolveCollision,
    getSpawnPoint: () => {
      const sx = -7.0;
      const sz = 4.2;
      return { x: sx, y: getGroundHeight(sx, sz), z: sz };
    },
    getBalloonAnchor: () => balloon.anchor,
    getKitchenAnchor: () => ({
      x: 0.5,
      y: kitchenGy + 2.05,
      z: -6.2,
      groundX: 0.5,
      groundZ: -5.0,
    }),
    getKitchenRayTargets: () => kitchenRayTargets,
    getFarmerAnchor: () => ({
      x: farmerX,
      y: farmerGy + 1.85,
      z: farmerZ,
      groundX: farmerX,
      groundZ: farmerZ + 1.5,
    }),
    getFarmerRayTargets: () => farmerRayTargets,
    getCowAnchor: () => ({
      x: 9.2,
      y: cowGy + 1.55,
      z: 1.4,
      groundX: 7.4,
      groundZ: 1.4,
    }),
    getCowRayTargets: () => cowRayTargets,
    getCoopAnchor: () => ({
      x: 8.9,
      y: coopGy + 1.45,
      z: -3.2,
      groundX: 7.4,
      groundZ: -3.2,
    }),
    getCoopRayTargets: () => coopRayTargets,
    getTargetPlotAtPlayer,
    getPlotWorldCenter: (plotId: string) => {
      const slot = plotSlotMap.get(plotId);
      if (!slot) return null;
      return { x: slot.cx, y: slot.gy, z: slot.cz };
    },
    syncFarmPlots,
    syncLivestock,
    clampCameraPosition: (camPos: THREE.Vector3, activeGroundY: number) => {
      const minY = Math.max(activeGroundY + 0.6, getValleyTerrainHeight(camPos.x, camPos.z) + 0.72);
      if (camPos.y < minY) camPos.y = minY;
    },
    update: (elapsed: number, delta: number) => {
      waterTextures.update(elapsed, delta);
      balloon.update(elapsed);
      cow1.update(elapsed, delta, milkReadyFlag);
      cow2.update(elapsed, delta, milkReadyFlag);
      for (const h of hens) h.update(elapsed, delta);

      farmerHeadGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.22;
      farmerArmWave.rotation.z = 0.25 + Math.max(0, Math.sin(elapsed * 2.5)) * 0.45;

      if (milkBeacon.visible) {
        milkBeacon.rotation.y = elapsed * 2.2;
        milkBeacon.position.y = cowGy + 1.45 + Math.sin(elapsed * 3.5) * 0.1;
      }

      for (const slot of plotSlotMap.values()) {
        if (slot.readyStar.visible) {
          slot.readyStar.rotation.y = elapsed * 2.4;
          slot.readyStar.position.y = 0.8 + Math.sin(elapsed * 4 + slot.col) * 0.08;
        }
      }

      for (const sp of smokePuffs) {
        const cycle = (elapsed * 0.28 + sp.offset) % 1;
        sp.mesh.position.y = kitchenGy + 3.35 + cycle * 1.3;
        sp.mesh.scale.setScalar(0.65 + cycle * 0.9);
      }
      for (const st of steamPuffs) {
        const cycle = (elapsed * 0.55 + st.offset) % 1;
        st.mesh.position.y = kitchenGy + 1.32 + cycle * 0.65;
        st.mesh.scale.setScalar(0.55 + Math.sin(cycle * Math.PI) * 0.45);
      }
    },
    dispose: () => {
      waterTextures.dispose();
      disposeObjTree(group);
      scene.remove(group);
      scene.remove(ambLight, hemiLight, keyLight, rimLight);
    },
  };
}
