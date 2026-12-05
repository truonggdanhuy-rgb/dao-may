import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createLambertMaterial, createToonMaterial } from '../engine/materials';
import {
  CircleCollider,
  populateCohesiveIslandFlora,
} from './islandFloraProps';
import {
  BalloonAnchorInfo,
  buildHotAirBalloon,
  buildNatureSceneryProps,
} from './islandLandmarks';
import { createRiverWaterTextures, populateStreamAquaticFlora } from './waterEffects';
import {
  AnimalCareEntry,
  AnimalGroupKey,
  FarmPlotState,
  NectarBushEntry,
  getCropById,
  getPlotId,
  VALLEY_GRID_COLS,
  VALLEY_GRID_ROWS,
} from '../features/farming/farmingCatalog';
import {
  buildArtisanStationProp,
  buildBeehiveTreeProp,
  buildCropStageMesh,
  buildDairyCowRig,
  buildFarmHenRig,
  buildFeedMillProp,
  buildFluffySheepRig,
  buildNectarBushMesh,
  buildWateringCanMesh,
} from '../features/farming/farmingAssets';
import { buildBug3DMesh, BugRigMesh } from '../features/bugs/bugAssets';
import {
  BugDef,
  computeBugXuValue,
  pickBugForBehavior,
  rollBugWeight,
} from '../features/bugs/bugCatalog';
import type { NetCatchEvalResult } from '../features/bugs/bugManager';
import {
  BridgeStyleId,
  TerraformPathKind,
  decodeTerraformKey,
  encodeTerraformKey,
} from '../features/terraforming/terraformingCatalog';
import { buildStyledArchedBridge } from './villagerHouses';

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
    isDragonFlying?: boolean,
  ) => { x: number; z: number };
  getSpawnPoint: () => { x: number; y: number; z: number };
  getBalloonAnchor: () => BalloonAnchorInfo;
  getHomeAnchor: () => ValleyInteractAnchor;
  getHomeRayTargets: () => THREE.Object3D[];
  getKitchenAnchor: () => ValleyInteractAnchor;
  getKitchenRayTargets: () => THREE.Object3D[];
  getFarmerAnchor: () => ValleyInteractAnchor;
  getFarmerRayTargets: () => THREE.Object3D[];
  getCowAnchor: () => ValleyInteractAnchor;
  getCowRayTargets: () => THREE.Object3D[];
  getCoopAnchor: () => ValleyInteractAnchor;
  getCoopRayTargets: () => THREE.Object3D[];
  getSheepAnchor: () => ValleyInteractAnchor;
  getSheepRayTargets: () => THREE.Object3D[];
  getHiveAnchor: () => ValleyInteractAnchor;
  getHiveRayTargets: () => THREE.Object3D[];
  getArtisanAnchor: () => ValleyInteractAnchor;
  getArtisanRayTargets: () => THREE.Object3D[];
  getFeedMillAnchor: () => ValleyInteractAnchor;
  getFeedMillRayTargets: () => THREE.Object3D[];
  getWellCanAnchor: () => ValleyInteractAnchor;
  getWellCanRayTargets: () => THREE.Object3D[];
  setWellWateringCanVisible: (visible: boolean) => void;
  getFarmPlotRayTargets: () => THREE.Object3D[];
  getTargetPlotAtPlayer: (x: number, z: number, yaw: number) => string | null;
  getPlotWorldCenter: (plotId: string) => { x: number; y: number; z: number } | null;
  syncFarmPlots: (
    plots: Record<string, FarmPlotState>,
    highlightedPlotId: string | null,
  ) => void;
  syncLivestock: (
    milkReady: boolean,
    coopEggCount: number,
    woolReady?: boolean,
    honeyReady?: boolean,
    artisanActive?: boolean,
    animalCare?: Record<AnimalGroupKey, AnimalCareEntry>,
    feedMillActive?: boolean,
  ) => void;
  isValidNectarBushPos: (x: number, z: number) => boolean;
  getHiveWorldCenter: () => { x: number; y: number; z: number };
  getNectarBushRayTargets: () => THREE.Object3D[];
  syncNectarBushes: (
    bushes: NectarBushEntry[],
    preview?: { active: boolean; x: number; z: number; valid: boolean } | null,
  ) => void;
  getTerrainRayMesh: () => THREE.Object3D;
  snapTerraformCell: (
    x: number,
    z: number,
  ) => { gx: number; gz: number; key: string; valid: boolean };
  getBridgeRayTargets: () => THREE.Object3D[];
  syncTerraforming: (
    tiles: Record<string, TerraformPathKind>,
    bridgeStyle: BridgeStyleId,
    preview?: { active: boolean; gx: number; gz: number; valid: boolean } | null,
  ) => void;
  evaluateValleyNetCatch: (
    px: number,
    py: number,
    pz: number,
    yaw: number,
  ) => NetCatchEvalResult;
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

export const VALLEY_WATER_Y = -0.34;
const VALLEY_BRIDGE_X = -5.15;
export const VALLEY_BRIDGE_Z = 2.0;
const VALLEY_BRIDGE_HALF_LEN = 1.85;
export const VALLEY_BRIDGE_HALF_WIDTH = 0.78;

const FARM_TILE_SIZE = 0.9;
const FARM_ORIGIN_X = -2.35;
const FARM_ORIGIN_Z = -1.65;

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

export function valleyBrookCenterX(z: number): number {
  const distFromBridge = Math.max(0, Math.abs(z - VALLEY_BRIDGE_Z) - 1.25);
  const blend = smoothstep(0, 2.8, distFromBridge);
  return VALLEY_BRIDGE_X + blend * Math.sin((z - VALLEY_BRIDGE_Z) * 0.24) * 0.72;
}

function getValleyWaterDist(x: number, z: number): number {
  const cx = valleyBrookCenterX(z);
  return Math.abs(x - cx);
}

const VALLEY_PATHS: [number, number][][] = [
  // Balloon pad -> Bridge -> Central farm courtyard
  [
    [-8.4, -0.8],
    [-7.7, 1.0],
    [-7.0, 2.0],
    [-3.3, 2.0],
    [-2.95, 0.2],
    [-2.95, -3.2],
  ],
  // Courtyard -> Unified House & Kitchen -> Farmer Tom Stall -> Hen Coop
  [
    [-2.95, -3.2],
    [0.2, -3.75],
    [4.65, -3.85],
    [6.1, -2.4],
  ],
  // Eastern meadow trail down to Apiary Tree
  [
    [5.85, -2.4],
    [5.85, 3.85],
  ],
  // Southern garden walkway past Cobble Well & Artisan Mill
  [
    [-2.95, 2.0],
    [-2.75, 3.7],
    [1.45, 4.1],
    [5.85, 3.85],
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
  // Cozy Sky-Island-like valley bowl: expanded eastern meadow behind barns (~13.6), taller emerald mountain rim around valley
  const ex = x > 0 ? x / 13.6 : x / 11.4;
  const ellipseDist = Math.hypot(ex, z / 9.4);
  const bowlRim = smoothstep(0.9, 1.46, ellipseDist) * 5.2;
  const knoll =
    Math.sin(x * 0.3) *
    Math.cos(z * 0.32) *
    0.55 *
    smoothstep(0.88, 1.38, ellipseDist);
  return bowlRim + Math.max(0, knoll);
}

export function getValleyTerrainHeight(x: number, z: number): number {
  const hill = getValleyHillHeight(x, z);
  const wd = getValleyWaterDist(x, z);
  const carve = (1 - smoothstep(0.5, 1.9, wd)) * 1.05;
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
    return 0.03 + Math.cos(t * (Math.PI / 2)) * 0.42;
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
  scene.fog = new THREE.Fog('#E3F6FF', 28, 74);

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
      minX: VALLEY_BRIDGE_X - VALLEY_BRIDGE_HALF_LEN + 0.14,
      maxX: VALLEY_BRIDGE_X + VALLEY_BRIDGE_HALF_LEN - 0.14,
      minZ: VALLEY_BRIDGE_Z + VALLEY_BRIDGE_HALF_WIDTH - 0.04,
      maxZ: VALLEY_BRIDGE_Z + VALLEY_BRIDGE_HALF_WIDTH + 0.24,
    },
    {
      minX: VALLEY_BRIDGE_X - VALLEY_BRIDGE_HALF_LEN + 0.14,
      maxX: VALLEY_BRIDGE_X + VALLEY_BRIDGE_HALF_LEN - 0.14,
      minZ: VALLEY_BRIDGE_Z - VALLEY_BRIDGE_HALF_WIDTH - 0.24,
      maxZ: VALLEY_BRIDGE_Z - VALLEY_BRIDGE_HALF_WIDTH + 0.04,
    },
  );

  // ---------------------------------------------------------------------------
  // 1. COMPACT COZY VALLEY TERRAIN BOWL
  // ---------------------------------------------------------------------------
  const gridX = 64;
  const gridZ = 56;
  const widthX = 36;
  const depthZ = 32;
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
      const patch = Math.sin(px * 0.45) * Math.cos(pz * 0.45) * 0.5 + 0.5;

      tmpC.copy(cGrass).lerp(cCloverGrass, patch * 0.35);
      tmpC.lerp(cHillGrass, smoothstep(0.3, 2.0, hill));

      if (wd > 1.5) {
        tmpC.lerp(cPath, 1 - smoothstep(0.45, 1.05, pd));
      }
      if (wd < 1.9) {
        tmpC.lerp(cSand, 1 - smoothstep(1.2, 1.9, wd));
        if (wd < 1.25) {
          tmpC.lerp(cShallowBed, 1 - smoothstep(0.75, 1.25, wd));
        }
        if (wd < 0.78) {
          tmpC.lerp(cDeepBed, 1 - smoothstep(0.18, 0.78, wd));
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
  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    createToonMaterial('#FFFFFF', { vertexColors: true }),
  );
  group.add(terrainMesh);

  // ---------------------------------------------------------------------------
  // 2. VALLEY BROOK & ARCHED BRIDGE
  // ---------------------------------------------------------------------------
  const waterTextures = createRiverWaterTextures();
  const waterMat = createLambertMaterial('#FFFFFF', {
    map: waterTextures.streamTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    side: THREE.FrontSide,
    depthWrite: false,
  });

  const cWaterFoam = new THREE.Color('#B8F1FF');
  const cWaterEdge = new THREE.Color('#3AB7E5');
  const cWaterDeep = new THREE.Color('#147AB4');

  const brookSegs = 36;
  const brookCols = 5;
  const bPos: number[] = [];
  const bUvs: number[] = [];
  const bCols: number[] = [];
  const bIdx: number[] = [];
  for (let i = 0; i <= brookSegs; i++) {
    const frac = i / brookSegs;
    const bz = THREE.MathUtils.lerp(-15.5, 15.5, frac);
    const cx = valleyBrookCenterX(bz);
    const halfW = 1.44 + Math.sin(bz * 0.75) * 0.12 + Math.cos(bz * 1.35) * 0.05;
    for (let c = 0; c < brookCols; c++) {
      const u = (c / (brookCols - 1)) * 2 - 1;
      const absU = Math.abs(u);
      const tuck = absU > 0.82 ? 0.1 : 0;
      bPos.push(cx + u * halfW, VALLEY_WATER_Y - tuck, bz);
      bUvs.push(c / (brookCols - 1), frac * 4.0);
      tmpC.copy(cWaterDeep);
      tmpC.lerp(cWaterEdge, smoothstep(0.32, 0.82, absU));
      tmpC.lerp(cWaterFoam, smoothstep(0.84, 1.0, absU) * 0.58);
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

  let currentBridgeStyle: BridgeStyleId = 'classic';
  let bridgeGroup = new THREE.Group();
  let bridgeRayTargets: THREE.Object3D[] = [];
  const rebuildValleyBridge = (style: BridgeStyleId) => {
    if (bridgeGroup.parent) {
      group.remove(bridgeGroup);
      disposeObjTree(bridgeGroup);
    }
    const built = buildStyledArchedBridge({
      centerX: VALLEY_BRIDGE_X,
      centerZ: VALLEY_BRIDGE_Z,
      halfLen: VALLEY_BRIDGE_HALF_LEN,
      halfWidth: VALLEY_BRIDGE_HALF_WIDTH,
      baseY: 0.03,
      archLift: 0.42,
      plankCount: 13,
      style,
    });
    bridgeGroup = built.group;
    bridgeRayTargets = built.rayTargets;
    currentBridgeStyle = style;
    group.add(bridgeGroup);
  };
  rebuildValleyBridge('classic');

  const plankWoodMat = createToonMaterial('#C5874F');
  const railWoodMat = createToonMaterial('#9C6438');

  // ---------------------------------------------------------------------------
  // 3. HOT AIR BALLOON RETURN PAD (Set generously clear of bridge west ramp!)
  // ---------------------------------------------------------------------------
  const balloon = buildHotAirBalloon(
    group,
    -8.4,
    -0.8,
    getValleyTerrainHeight,
    circleColliders,
  );

  // ---------------------------------------------------------------------------
  // 4. UNIFIED FARMHOUSE + ATTACHED BAKERY KITCHEN ("Nhà Ở & Bếp Thung Lũng")
  //    Strict anti-Z-fighting: every trim, panel, door, window, and roof tile has
  //    clean geometric thickness (>= 0.05m) and distinct non-coplanar offsets!
  // ---------------------------------------------------------------------------
  const homeRayTargets: THREE.Object3D[] = [];
  const kitchenRayTargets: THREE.Object3D[] = [];
  const smokePuffs: { mesh: THREE.Mesh; offset: number }[] = [];
  const steamPuffs: { mesh: THREE.Mesh; offset: number }[] = [];

  const houseX = -0.9;
  const houseZ = -5.4;
  const houseGy = getValleyTerrainHeight(houseX, houseZ);

  {
    const homestead = new THREE.Group();
    homestead.position.set(houseX, houseGy, houseZ);

    const wallMat = createToonMaterial('#FFF6E5');
    const timberMat = createToonMaterial('#7C4D30');
    const trimMat = createToonMaterial('#9C6540');
    const roofMat = createToonMaterial('#DC6849');
    const roofAltMat = createToonMaterial('#B94E34');
    const stoneMat = createToonMaterial('#8F9DAE');
    const stoneDarkMat = createToonMaterial('#6E7C8E');
    const brickMat = createToonMaterial('#C86A4B');
    const shutterMat = createToonMaterial('#4B8F7C');
    const glowWinMat = createToonMaterial('#FFE694', {
      emissive: '#F59E0B',
      emissiveIntensity: 0.45,
    });
    const potIronMat = createToonMaterial('#334155');
    const soupMat = createToonMaterial('#FB923C', {
      emissive: '#EA580C',
      emissiveIntensity: 0.25,
    });
    const flameMat = createToonMaterial('#FF9F1C', {
      emissive: '#F97316',
      emissiveIntensity: 0.9,
    });
    const brassMat = createToonMaterial('#FACC15');

    // A. MAIN HOUSE WING (local x in [-1.4, +1.4], z in [-1.0, +1.0])
    const housePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(3.16, 0.36, 2.34),
      stoneDarkMat,
    );
    housePlinth.position.set(0, 0.18, 0);
    const frontPorchDeck = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.22, 0.58),
      plankWoodMat,
    );
    frontPorchDeck.position.set(-0.38, 0.15, 1.32);
    const frontStep = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.12, 0.36),
      stoneMat,
    );
    frontStep.position.set(-0.38, 0.06, 1.70);
    homestead.add(housePlinth, frontPorchDeck, frontStep);

    // Main plaster walls (2.76 x 1.66 x 1.98 -> seated firmly on elevated stone plinth)
    const walls = new THREE.Mesh(new THREE.BoxGeometry(2.76, 1.66, 1.98), wallMat);
    walls.position.set(0, 1.19, 0);
    homestead.add(walls);
    kitchenRayTargets.push(walls);

    // Protruding corner timber posts & waist dado trim (clearly outside wall plane!)
    for (const px of [-1.36, 1.36]) {
      for (const pz of [-0.97, 0.97]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 1.72, 0.18),
          timberMat,
        );
        post.position.set(px, 1.20, pz);
        homestead.add(post);
      }
    }
    const eavesBeamF = new THREE.Mesh(
      new THREE.BoxGeometry(2.96, 0.14, 0.16),
      timberMat,
    );
    eavesBeamF.position.set(0, 2.04, 0.98);
    const eavesBeamB = eavesBeamF.clone();
    eavesBeamB.position.z = -0.98;
    const dadoBandF = new THREE.Mesh(
      new THREE.BoxGeometry(2.84, 0.1, 0.12),
      trimMat,
    );
    dadoBandF.position.set(0, 0.80, 0.98);
    homestead.add(eavesBeamF, eavesBeamB, dadoBandF);

    // Gable Wall Extrusion
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-1.38, 0);
    gableShape.lineTo(1.38, 0);
    gableShape.lineTo(0, 1.04);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
      depth: 1.98,
      bevelEnabled: false,
    });
    gableGeo.translate(0, 0, -0.99);
    const gableBody = new THREE.Mesh(gableGeo, wallMat);
    gableBody.position.y = 2.02;
    homestead.add(gableBody);

    // Two-Slope Solid Gable Roof
    const roofPitch = Math.atan2(1.04, 1.38);
    const slopeLen = Math.hypot(1.38, 1.04) + 0.36;
    for (const side of [-1, 1]) {
      const slope = new THREE.Mesh(
        new THREE.BoxGeometry(slopeLen, 0.14, 2.44),
        roofMat,
      );
      slope.position.set(side * 0.78, 2.50, 0);
      slope.rotation.z = -side * roofPitch;
      homestead.add(slope);
      homeRayTargets.push(slope);

      const nx = side * Math.sin(roofPitch);
      const ny = Math.cos(roofPitch);
      const tileLedge = new THREE.Mesh(
        new THREE.BoxGeometry(slopeLen * 0.42, 0.08, 2.48),
        roofAltMat,
      );
      tileLedge.position.set(
        side * 0.62 + nx * 0.075,
        2.62 + ny * 0.075,
        0,
      );
      tileLedge.rotation.z = -side * roofPitch;
      homestead.add(tileLedge);

      for (const gz of [-1.14, 1.14]) {
        const rafter = new THREE.Mesh(
          new THREE.BoxGeometry(slopeLen + 0.04, 0.11, 0.1),
          timberMat,
        );
        rafter.position.set(side * 0.78, 2.46, gz);
        rafter.rotation.z = -side * roofPitch;
        homestead.add(rafter);
      }
    }

    const ridgeCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.18, 2.52),
      timberMat,
    );
    ridgeCap.position.set(0, 3.12, 0);
    homestead.add(ridgeCap);

    // Cute attic window in front gable triangle
    const atticFrame = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.12, 14),
      timberMat,
    );
    atticFrame.rotation.x = Math.PI / 2;
    atticFrame.position.set(0, 2.44, 1.0);
    const atticGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.14, 14),
      glowWinMat,
    );
    atticGlass.rotation.x = Math.PI / 2;
    atticGlass.position.set(0, 2.44, 1.02);
    homestead.add(atticFrame, atticGlass);

    // Tall Cozy Stone & Brick Chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.38, 0.48), stoneMat);
    chimney.position.set(-0.88, 2.94, -0.34);
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.58), brickMat);
    chimneyCap.position.set(-0.88, 3.66, -0.34);
    homestead.add(chimney, chimneyCap);

    const smokeMat = createToonMaterial('#FFFFFF', { transparent: true, opacity: 0.72 });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14 + i * 0.025, 8, 6), smokeMat);
      puff.position.set(houseX - 0.88, houseGy + 3.80 + i * 0.34, houseZ - 0.34);
      group.add(puff);
      smokePuffs.push({ mesh: puff, offset: i * 0.25 });
    }

    // Arched Oak Front Door + Awning + Lantern
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.24, 0.12), trimMat);
    doorFrame.position.set(-0.38, 0.96, 1.02);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.16, 0.12), timberMat);
    door.position.set(-0.38, 0.94, 1.06);
    const doorArch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.12, 12, 1, false, 0, Math.PI),
      timberMat,
    );
    doorArch.rotation.x = Math.PI / 2;
    doorArch.rotation.z = Math.PI / 2;
    doorArch.position.set(-0.38, 1.52, 1.06);
    const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), brassMat);
    doorKnob.position.set(-0.18, 0.90, 1.15);
    const doorCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.1, 0.54), roofMat);
    doorCanopy.position.set(-0.38, 1.80, 1.28);
    doorCanopy.rotation.x = 0.28;
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), glowWinMat);
    lantern.position.set(0.14, 1.58, 1.2);
    homestead.add(doorFrame, door, doorArch, doorKnob, doorCanopy, lantern);
    homeRayTargets.push(door, doorFrame, doorArch, doorKnob, doorCanopy);

    // Front Paned Window + Wooden Shutters + Flowerbox
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.58, 0.1), timberMat);
    winFrame.position.set(0.66, 1.30, 1.01);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.1), glowWinMat);
    winGlass.position.set(0.66, 1.30, 1.05);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.46, 0.1), timberMat);
    mullionV.position.set(0.66, 1.30, 1.08);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.1), timberMat);
    mullionH.position.set(0.66, 1.30, 1.08);
    for (const sx of [0.24, 1.08]) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.08), shutterMat);
      shutter.position.set(sx, 1.30, 1.03);
      homestead.add(shutter);
    }
    const boxPlanter = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.24), trimMat);
    boxPlanter.position.set(0.66, 0.92, 1.14);
    const bloomMatA = createToonMaterial('#F472B6');
    const bloomMatB = createToonMaterial('#FACC15');
    for (let bi = 0; bi < 4; bi++) {
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 7, 6),
        bi % 2 === 0 ? bloomMatA : bloomMatB,
      );
      bloom.position.set(0.41 + bi * 0.16, 1.04, 1.16);
      homestead.add(bloom);
    }
    homestead.add(winFrame, winGlass, mullionV, mullionH, boxPlanter);

    // B. SEAMLESSLY ATTACHED KITCHEN & BAKERY WING (elevated stone plinth + timber deck, ZERO Z-fighting!)
    const kitchenPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.18, 0.34, 2.06),
      stoneDarkMat,
    );
    kitchenPlinth.position.set(2.38, 0.17, 0.1);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.1, 1.94), plankWoodMat);
    deck.position.set(2.38, 0.39, 0.1);
    // Connecting back plaster half-wall stops strictly at x=3.23 so kitchenCornerPost (x=3.34, width=0.22 -> minX=3.23) never overlaps!
    const kitchenBackWall = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 1.54, 0.16),
      wallMat,
    );
    kitchenBackWall.position.set(2.34, 1.21, -0.78);
    const kitchenCornerPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.82, 0.22),
      timberMat,
    );
    kitchenCornerPost.position.set(3.34, 1.24, -0.78);
    homestead.add(kitchenPlinth, deck, kitchenBackWall, kitchenCornerPost);
    kitchenRayTargets.push(deck, kitchenBackWall, kitchenCornerPost);

    // Domed Brick Bread/Pizza Oven + Stone Hearth Stove
    const stoveBase = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.72, 0.84), stoneMat);
    stoveBase.position.set(1.94, 0.80, -0.18);
    const ovenDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.43, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      brickMat,
    );
    ovenDome.position.set(1.94, 1.16, -0.2);
    const stoveFlue = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.96, 10), brickMat);
    stoveFlue.position.set(1.94, 1.84, -0.4);
    const fireHole = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.1), flameMat);
    fireHole.position.set(1.94, 0.66, 0.24);
    const ovenMouth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.12, 10, 1, false, 0, Math.PI),
      flameMat,
    );
    ovenMouth.rotation.x = Math.PI / 2;
    ovenMouth.rotation.z = Math.PI / 2;
    ovenMouth.position.set(1.94, 1.18, 0.18);
    homestead.add(stoveBase, ovenDome, stoveFlue, fireHole, ovenMouth);
    kitchenRayTargets.push(stoveBase, ovenDome, stoveFlue);

    // Simmering Copper Stew Pot on Side Burner
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.22, 14), potIronMat);
    pot.position.set(2.26, 1.26, 0.06);
    const soup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 14), soupMat);
    soup.position.set(2.26, 1.36, 0.06);
    const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 6), timberMat);
    ladle.position.set(2.33, 1.46, 0.06);
    ladle.rotation.z = -0.35;
    homestead.add(pot, soup, ladle);
    kitchenRayTargets.push(pot);

    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 5), smokeMat);
      sp.position.set(houseX + 2.26, houseGy + 1.54 + i * 0.22, houseZ + 0.06);
      group.add(sp);
      steamPuffs.push({ mesh: sp, offset: i * 0.33 });
    }

    // Stacked Firewood Logs beside Hearth
    for (let li = 0; li < 3; li++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.34, 7), timberMat);
      log.rotation.x = Math.PI / 2;
      log.position.set(1.56, 0.50 + Math.floor(li / 2) * 0.1, 0.42 + (li % 2) * 0.12);
      homestead.add(log);
    }

    // Baker Prep Counter with Cutting Board, Dough Bowl, Rolling Pin, Fresh Loaf & Spice Shelf
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.68, 0.68), plankWoodMat);
    counter.position.set(2.92, 0.78, 0.06);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.07, 0.74), wallMat);
    counterTop.position.set(2.92, 1.15, 0.06);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.04, 0.28),
      createToonMaterial('#FDE68A'),
    );
    board.position.set(2.74, 1.20, 0.10);
    const loaf = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.13, 5, 8),
      createToonMaterial('#D97706'),
    );
    loaf.rotation.z = Math.PI / 2;
    loaf.position.set(2.74, 1.26, 0.10);
    const mixBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.07, 0.09, 12),
      createToonMaterial('#BAE6FD'),
    );
    mixBowl.position.set(3.16, 1.23, 0.22);
    const rollingPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.28, 8),
      trimMat,
    );
    rollingPin.rotation.z = Math.PI / 2;
    rollingPin.rotation.y = 0.35;
    rollingPin.position.set(3.14, 1.21, -0.06);
    const flourBag = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 8), wallMat);
    flourBag.position.set(3.22, 1.28, -0.2);

    // Hearth Cast-Iron Skillet with Sunny-Side Egg
    const skillet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.14, 0.045, 12),
      potIronMat,
    );
    skillet.position.set(1.66, 1.205, 0.08);
    const skilletHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.025, 0.18),
      potIronMat,
    );
    skilletHandle.position.set(1.66, 1.22, 0.29);
    const eggWhite = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.09, 0.015, 10),
      createToonMaterial('#FFFFFF'),
    );
    eggWhite.position.set(1.66, 1.23, 0.08);
    const eggYolk = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 8, 6),
      brassMat,
    );
    eggYolk.scale.set(1, 0.55, 1);
    eggYolk.position.set(1.66, 1.24, 0.08);

    // Herb Planter Box on front Kitchen Deck
    const kitchenPlanter = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.18, 0.26),
      trimMat,
    );
    kitchenPlanter.position.set(2.94, 0.51, 0.92);
    for (let hi = 0; hi < 3; hi++) {
      const herb = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 7, 6),
        createToonMaterial(hi === 1 ? '#4ADE80' : '#22C55E'),
      );
      herb.position.set(2.74 + hi * 0.2, 0.64, 0.92);
      homestead.add(herb);
    }

    // Spice Shelf + Hanging Copper Pans cleanly offset in front of Kitchen Back Wall
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.22), trimMat);
    shelf.position.set(2.8, 1.56, -0.58);
    const jarA = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), roofMat);
    jarA.position.set(2.58, 1.65, -0.58);
    const jarB = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), brassMat);
    jarB.position.set(2.8, 1.65, -0.58);
    const jarC = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), shutterMat);
    jarC.position.set(3.02, 1.65, -0.58);

    const copperMat = createToonMaterial('#E07A42');
    for (const [px, pr] of [
      [2.56, 0.11],
      [2.9, 0.09],
    ]) {
      const panHang = new THREE.Mesh(
        new THREE.CylinderGeometry(pr, pr * 0.86, 0.035, 12),
        copperMat,
      );
      panHang.rotation.x = Math.PI / 2;
      panHang.position.set(px, 1.32, -0.65);
      const panHandle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.03), potIronMat);
      panHandle.position.set(px, 1.46, -0.65);
      homestead.add(panHang, panHandle);
    }

    homestead.add(
      counter,
      counterTop,
      board,
      loaf,
      mixBowl,
      rollingPin,
      flourBag,
      skillet,
      skilletHandle,
      eggWhite,
      eggYolk,
      kitchenPlanter,
      shelf,
      jarA,
      jarB,
      jarC,
    );
    kitchenRayTargets.push(counter, counterTop, loaf, skillet);

    // Kitchen Veranda Timber Post & Sloped Roof cleanly attached OUTSIDE House corner (NO Z-fighting overlap!)
    const porchPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 1.64, 8), timberMat);
    porchPostR.position.set(3.34, 1.16, 0.96);
    const porchBracketL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.1), timberMat);
    porchBracketL.position.set(1.62, 1.88, 0.96);
    porchBracketL.rotation.z = -0.35;
    const porchBeam = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.11, 0.13), timberMat);
    porchBeam.position.set(2.47, 1.94, 0.96);
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.12, 2.08), roofMat);
    porchRoof.position.set(2.50, 2.08, 0.14);
    porchRoof.rotation.x = 0.19;
    const porchFascia = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.08, 0.08), trimMat);
    porchFascia.position.set(2.50, 1.90, 1.15);
    homestead.add(porchPostR, porchBracketL, porchBeam, porchRoof, porchFascia);
    kitchenRayTargets.push(porchRoof);

    group.add(homestead);
    boxColliders.push(
      { minX: houseX - 1.56, maxX: houseX + 1.48, minZ: houseZ - 1.14, maxZ: houseZ + 1.24 },
      { minX: houseX + 1.38, maxX: houseX + 3.44, minZ: houseZ - 0.94, maxZ: houseZ + 1.06 },
    );
  }

  // ---------------------------------------------------------------------------
  // 5. DETAILED FARMER TOM MARKET STALL ("Bác Tom - Hạt Giống")
  // ---------------------------------------------------------------------------
  const farmerRayTargets: THREE.Object3D[] = [];
  const farmerHeadGroup = new THREE.Group();
  const farmerArmWave = new THREE.Group();
  const farmerX = 4.65;
  const farmerZ = -5.45;
  {
    const gy = getValleyTerrainHeight(farmerX, farmerZ);
    const stall = new THREE.Group();
    stall.position.set(farmerX, gy, farmerZ);

    const plinthMat = createToonMaterial('#8291A1');
    const counterMat = createToonMaterial('#B87B49');
    const trimWoodMat = createToonMaterial('#7A4D2B');
    const panelWarmMat = createToonMaterial('#E8C99B');
    const awningA = createToonMaterial('#3C9D5B');
    const awningB = createToonMaterial('#FFFDF5');
    const lanternMat = createToonMaterial('#FDE047', {
      emissive: '#F59E0B',
      emissiveIntensity: 0.55,
    });

    // Stone floor plinth + planked wooden counter pushed forward (+Z=0.52) so Tom has plenty of room behind!
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.12, 1.88), plinthMat);
    plinth.position.set(0, 0.06, 0.12);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.78, 0.58), counterMat);
    counter.position.set(0, 0.51, 0.54);
    const counterInset = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.52, 0.06), panelWarmMat);
    counterInset.position.set(0, 0.51, 0.83);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.30, 0.08, 0.72), trimWoodMat);
    counterTop.position.set(0, 0.93, 0.54);
    // Low back display shelf behind Tom
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.16, 1.05, 0.12), counterMat);
    backWall.position.set(0, 0.64, -0.66);
    const backShelf = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 0.24), trimWoodMat);
    backShelf.position.set(0, 1.18, -0.56);
    stall.add(plinth, counter, counterInset, counterTop, backWall, backShelf);
    farmerRayTargets.push(counter, counterTop, backWall);

    // 4 Timber Stall Posts + Decorative Header Beam + Hanging Signboard
    for (const px of [-1.02, 1.02]) {
      for (const pz of [-0.62, 0.78]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.07, 2.08, 8),
          railWoodMat,
        );
        post.position.set(px, 1.12, pz);
        stall.add(post);
      }
    }
    const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.12, 0.12), trimWoodMat);
    headerBeam.position.set(0, 2.06, 0.78);
    // Hanging seed stall sign plank & brass lantern
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.30, 0.08),
      createToonMaterial('#FDE68A'),
    );
    signBoard.position.set(0, 1.82, 0.82);
    const signFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.35, 0.05),
      trimWoodMat,
    );
    signFrame.position.set(0, 1.82, 0.79);
    const signLeaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 6),
      awningA,
    );
    signLeaf.scale.set(1.25, 0.75, 0.5);
    signLeaf.position.set(-0.34, 1.82, 0.87);
    const stallLantern = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), lanternMat);
    stallLantern.position.set(-0.92, 1.82, 0.86);
    stall.add(headerBeam, signFrame, signBoard, signLeaf, stallLantern);

    // Striped Awning Roof + Front Scalloped Trim
    const awningBase = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.08, 1.66), trimWoodMat);
    awningBase.position.set(0, 2.18, 0.10);
    awningBase.rotation.x = 0.22;
    stall.add(awningBase);
    for (let i = 0; i < 5; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.09, 1.72),
        i % 2 === 0 ? awningA : awningB,
      );
      stripe.position.set(-0.92 + i * 0.46, 2.25, 0.12);
      stripe.rotation.x = 0.22;
      stall.add(stripe);

      const scallop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.21, 0.07, 10),
        i % 2 === 0 ? awningA : awningB,
      );
      scallop.rotation.x = Math.PI / 2;
      scallop.position.set(-0.92 + i * 0.46, 2.04, 0.94);
      stall.add(scallop);
    }

    // Seed Pouches & Spice Jars on Back Shelf + Produce Crates on Counter & Sides
    const shelfColors = ['#EF4444', '#F97316', '#FACC15', '#EC4899', '#A855F7'];
    for (let si = 0; si < shelfColors.length; si++) {
      const pouch = new THREE.Mesh(
        new THREE.BoxGeometry(0.20, 0.24, 0.08),
        createToonMaterial(shelfColors[si]),
      );
      pouch.position.set(-0.68 + si * 0.34, 1.33, -0.56);
      pouch.rotation.x = -0.15;
      stall.add(pouch);
    }

    const sack = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      createToonMaterial('#F5E6C8'),
    );
    sack.scale.set(1, 1.18, 0.85);
    sack.position.set(-0.74, 1.12, 0.54);
    const pump = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8),
      createToonMaterial('#EA580C'),
    );
    pump.scale.set(1.15, 0.88, 1.15);
    pump.position.set(0.72, 1.1, 0.54);
    const seedBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.14, 0.32),
      createToonMaterial('#FEF3C7'),
    );
    seedBox.position.set(0, 1.04, 0.54);

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.3, 0.42), counterMat);
    crate.position.set(0.78, 0.27, 1.10);
    const appleMat = createToonMaterial('#EF4444');
    for (const [ax, az] of [
      [0.66, 1.06],
      [0.86, 1.08],
      [0.76, 1.18],
    ]) {
      const ap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), appleMat);
      ap.position.set(ax, 0.46, az);
      stall.add(ap);
    }
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.52, 10), counterMat);
    barrel.position.set(-1.38, 0.32, 0.46);
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 10), trimWoodMat);
    hoop.position.set(-1.38, 0.42, 0.46);
    stall.add(sack, pump, seedBox, crate, barrel, hoop);

    // Detailed Farmer Tom Character standing comfortably BEHIND counter (z = -0.24, zero clipping!)
    const tom = new THREE.Group();
    tom.position.set(0, 0.12, -0.24);
    const furMat = createToonMaterial('#C58B58');
    const shirtMat = createToonMaterial('#FAF5EB');
    const apronMat = createToonMaterial('#3B82F6');
    const pocketMat = createToonMaterial('#2563EB');
    const hatMat = createToonMaterial('#EAB308');
    const hatBandMat = createToonMaterial('#3C9D5B');
    const bootMat = createToonMaterial('#5C3A21');

    // Legs & Boots
    for (const lx of [-0.11, 0.11]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.24, 8), apronMat);
      leg.position.set(lx, 0.18, 0);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.18), bootMat);
      boot.position.set(lx, 0.05, 0.02);
      tom.add(leg, boot);
    }

    // Shirt & Denim Overalls Bib
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.24, 8, 12), shirtMat);
    torso.position.y = 0.52;
    const bib = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.235, 0.32, 12), apronMat);
    bib.position.y = 0.44;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.04), pocketMat);
    pocket.position.set(0, 0.48, 0.225);
    tom.add(torso, bib, pocket);
    farmerRayTargets.push(torso, bib);

    // Cute Bear-Farmer Head with Ears, Snout, Cheek Blush, Ribboned Straw Hat
    farmerHeadGroup.position.set(0, 0.94, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), furMat);
    const muzzle = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 10, 8),
      createToonMaterial('#FFF3DB'),
    );
    muzzle.scale.set(1.15, 0.85, 0.85);
    muzzle.position.set(0, -0.04, 0.23);
    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 6),
      createToonMaterial('#4B2E1E'),
    );
    nose.position.set(0, -0.01, 0.31);
    const eyeMat = createToonMaterial('#1F1B18');
    const blushMat = createToonMaterial('#FDA4AF');
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), furMat);
      ear.position.set(s * 0.21, 0.19, -0.02);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), eyeMat);
      eye.position.set(s * 0.095, 0.05, 0.24);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), blushMat);
      blush.scale.set(1.2, 0.65, 0.4);
      blush.position.set(s * 0.16, -0.02, 0.21);
      farmerHeadGroup.add(ear, eye, blush);
    }
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.045, 18), hatMat);
    brim.position.y = 0.22;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.265, 0.06, 16), hatBandMat);
    hatBand.position.y = 0.26;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.255, 0.16, 16), hatMat);
    crown.position.y = 0.34;
    farmerHeadGroup.add(head, muzzle, nose, brim, hatBand, crown);
    tom.add(farmerHeadGroup);
    farmerRayTargets.push(head, brim);

    // Left Arm resting cleanly, Right Arm waving warmly
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.17, 6, 8), shirtMat);
    armL.position.set(-0.26, 0.56, 0.04);
    armL.rotation.z = 0.26;
    tom.add(armL);

    farmerArmWave.position.set(0.26, 0.64, 0.04);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.17, 6, 8), shirtMat);
    armR.position.y = -0.09;
    const pawR = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), furMat);
    pawR.position.y = -0.2;
    farmerArmWave.add(armR, pawR);
    tom.add(farmerArmWave);

    stall.add(tom);
    group.add(stall);
    boxColliders.push({
      minX: farmerX - 1.56,
      maxX: farmerX + 1.28,
      minZ: farmerZ - 0.84,
      maxZ: farmerZ + 1.26,
    });
  }

  // ---------------------------------------------------------------------------
  // 6. FREE-ROAMING COZY LIVESTOCK (Smaller scale + Separation AI + Care Beacons!)
  // ---------------------------------------------------------------------------
  interface RoamingAnimal {
    root: THREE.Group;
    kind: AnimalGroupKey;
    radius: number;
    x: number;
    z: number;
    yaw: number;
    targetX: number;
    targetZ: number;
    pauseTimer: number;
    speed: number;
    isMoving: boolean;
    updateRig: (elapsed: number, delta: number, isMoving: boolean) => void;
  }
  const roamingAnimals: RoamingAnimal[] = [];

  const farmAvoidMinX = FARM_ORIGIN_X - FARM_TILE_SIZE * 0.72;
  const farmAvoidMaxX = FARM_ORIGIN_X + (VALLEY_GRID_COLS - 0.28) * FARM_TILE_SIZE;
  const farmAvoidMinZ = FARM_ORIGIN_Z - FARM_TILE_SIZE * 0.72;
  const farmAvoidMaxZ = FARM_ORIGIN_Z + (VALLEY_GRID_ROWS - 0.28) * FARM_TILE_SIZE;

  const isFreeMeadowPoint = (px: number, pz: number, r: number): boolean => {
    if (px < -3.8 || px > 11.8 || pz < -6.8 || pz > 6.2) return false;
    if (getValleyWaterDist(px, pz) < 1.7 + r) return false;
    // Keep animals gently outside crop plots so they don't cover planted beds
    if (
      px >= farmAvoidMinX - r &&
      px <= farmAvoidMaxX + r &&
      pz >= farmAvoidMinZ - r &&
      pz <= farmAvoidMaxZ + r
    ) {
      return false;
    }
    for (const col of circleColliders) {
      if (Math.hypot(px - col.x, pz - col.z) < col.radius + r + 0.18) return false;
    }
    for (const box of boxColliders) {
      const cx = THREE.MathUtils.clamp(px, box.minX, box.maxX);
      const cz = THREE.MathUtils.clamp(pz, box.minZ, box.maxZ);
      if (Math.hypot(px - cx, pz - cz) < r + 0.22) return false;
    }
    return true;
  };

  const pickMeadowTarget = (curX: number, curZ: number, r: number): [number, number] => {
    // Prefer spacious eastern back pastures (~60%) while keeping a mix of roaming near barns (~40%)
    for (let tries = 0; tries < 28; tries++) {
      if (tries < 14 && Math.random() < 0.6) {
        const tx = 8.8 + Math.random() * 2.6;
        const tz = -4.5 + Math.random() * 9.0;
        if (isFreeMeadowPoint(tx, tz, r)) return [tx, tz];
      } else {
        const angle = Math.random() * Math.PI * 2;
        const dist = 1.6 + Math.random() * 4.5;
        const tx = THREE.MathUtils.clamp(curX + Math.cos(angle) * dist, -3.5, 11.4);
        const tz = THREE.MathUtils.clamp(curZ + Math.sin(angle) * dist, -6.5, 5.9);
        if (isFreeMeadowPoint(tx, tz, r)) return [tx, tz];
      }
    }
    // Safe fallback points across expanded Eastern back pastures & near barns
    const fallbacks: [number, number][] = [
      [9.6, -2.4],
      [10.4, 0.2],
      [10.2, 2.2],
      [9.4, 4.0],
      [9.2, -3.8],
      [5.8, -0.4],
      [7.4, 1.4],
      [6.2, 2.5],
      [5.0, 4.6],
    ];
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  };

  // Care & Production Status Orbs
  const cowRayTargets: THREE.Object3D[] = [];
  const cow1 = buildDairyCowRig('spotted');
  const cow2 = buildDairyCowRig('caramel');
  const milkBeaconMat = createToonMaterial('#FFFDF9', {
    emissive: '#93C5FD',
    emissiveIntensity: 0.48,
  });
  const sickBeaconMat = createToonMaterial('#FDA4AF', {
    emissive: '#E11D48',
    emissiveIntensity: 0.65,
  });
  const hungryBeaconMat = createToonMaterial('#FDE68A', {
    emissive: '#D97706',
    emissiveIntensity: 0.45,
  });

  const milkBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    milkBeaconMat,
  );
  {
    const c1x = 5.6;
    const c1z = 0.2;
    const c2x = 7.4;
    const c2z = 1.6;
    cow1.root.position.set(c1x, getValleyTerrainHeight(c1x, c1z), c1z);
    cow1.root.rotation.y = -Math.PI * 0.35;
    cow2.root.position.set(c2x, getValleyTerrainHeight(c2x, c2z), c2z);
    cow2.root.rotation.y = -Math.PI * 0.72;
    milkBeacon.position.set(c1x, cow1.root.position.y + 0.95, c1z);
    group.add(cow1.root, cow2.root, milkBeacon);
    cowRayTargets.push(...cow1.rayTargets, ...cow2.rayTargets);

    // Detailed Elevated Hay Shelter & Water Trough
    const shelterX = 8.15;
    const shelterZ = 0.4;
    const gy = getValleyTerrainHeight(shelterX, shelterZ);
    const shelter = new THREE.Group();
    shelter.position.set(shelterX, gy, shelterZ);
    const shelterPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.16, 1.22),
      createToonMaterial('#94A3B8'),
    );
    shelterPlinth.position.y = 0.08;
    shelter.add(shelterPlinth);
    for (const sx of [-0.58, 0.58]) {
      for (const sz of [-0.42, 0.42]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.065, 1.22, 8),
          railWoodMat,
        );
        post.position.set(sx, 0.68, sz);
        shelter.add(post);
      }
    }
    const shelterRoof = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 0.11, 1.34),
      createToonMaterial('#C26B4A'),
    );
    shelterRoof.position.set(0, 1.30, 0);
    shelterRoof.rotation.x = 0.16;
    const shelterFascia = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.07, 0.07), railWoodMat);
    shelterFascia.position.set(0, 1.18, 0.65);
    shelter.add(shelterRoof, shelterFascia);

    const hayMat = createToonMaterial('#EAB308');
    for (const [hx, hy, hz] of [
      [-0.24, 0.36, -0.06],
      [0.24, 0.36, -0.06],
      [0, 0.64, -0.1],
    ]) {
      const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 10), hayMat);
      hay.rotation.z = Math.PI / 2;
      hay.position.set(hx, hy, hz);
      shelter.add(hay);
    }
    const troughBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.1, 0.96),
      createToonMaterial('#94A3B8'),
    );
    troughBase.position.set(-1.15, 0.05, 0.22);
    const trough = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.24, 0.84),
      createToonMaterial('#8E5938'),
    );
    trough.position.set(-1.15, 0.18, 0.22);
    const troughWater = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.06, 0.74),
      createToonMaterial('#38BDF8'),
    );
    troughWater.position.set(-1.15, 0.28, 0.22);
    shelter.add(troughBase, trough, troughWater);
    group.add(shelter);
    boxColliders.push({
      minX: shelterX - 1.4,
      maxX: shelterX + 0.8,
      minZ: shelterZ - 0.62,
      maxZ: shelterZ + 0.68,
    });

    roamingAnimals.push(
      {
        root: cow1.root,
        kind: 'cow',
        radius: 0.48,
        x: c1x,
        z: c1z,
        yaw: -Math.PI * 0.35,
        targetX: 6.4,
        targetZ: -0.6,
        pauseTimer: 0.4,
        speed: 0.56,
        isMoving: false,
        updateRig: (e, d, mv) => cow1.update(e, d, milkReadyFlag, mv),
      },
      {
        root: cow2.root,
        kind: 'cow',
        radius: 0.48,
        x: c2x,
        z: c2z,
        yaw: -Math.PI * 0.72,
        targetX: 5.5,
        targetZ: 2.3,
        pauseTimer: 0.9,
        speed: 0.52,
        isMoving: false,
        updateRig: (e, d, mv) => cow2.update(e, d, milkReadyFlag, mv),
      },
    );
  }

  // Free-roaming Fluffy Sheep ("Cừu Bông")
  const sheepRayTargets: THREE.Object3D[] = [];
  const sheep1 = buildFluffySheepRig('cream');
  const sheep2 = buildFluffySheepRig('cotton');
  const woolBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    createToonMaterial('#FFFBEB', { emissive: '#FCD34D', emissiveIntensity: 0.48 }),
  );
  {
    const s1x = 5.4;
    const s1z = 2.6;
    const s2x = 7.4;
    const s2z = 3.1;
    sheep1.root.position.set(s1x, getValleyTerrainHeight(s1x, s1z), s1z);
    sheep1.root.rotation.y = -0.7;
    sheep2.root.position.set(s2x, getValleyTerrainHeight(s2x, s2z), s2z);
    sheep2.root.rotation.y = -2.1;
    woolBeacon.position.set(s1x, sheep1.root.position.y + 0.88, s1z);
    group.add(sheep1.root, sheep2.root, woolBeacon);
    sheepRayTargets.push(...sheep1.rayTargets, ...sheep2.rayTargets);

    roamingAnimals.push(
      {
        root: sheep1.root,
        kind: 'sheep',
        radius: 0.42,
        x: s1x,
        z: s1z,
        yaw: -0.7,
        targetX: 4.9,
        targetZ: 4.1,
        pauseTimer: 0.6,
        speed: 0.6,
        isMoving: false,
        updateRig: (e, d, mv) => sheep1.update(e, d, woolReadyFlag, mv),
      },
      {
        root: sheep2.root,
        kind: 'sheep',
        radius: 0.42,
        x: s2x,
        z: s2z,
        yaw: -2.1,
        targetX: 6.2,
        targetZ: 1.8,
        pauseTimer: 1.1,
        speed: 0.56,
        isMoving: false,
        updateRig: (e, d, mv) => sheep2.update(e, d, woolReadyFlag, mv),
      },
    );
  }

  // Detailed Gable Hen House + Free-roaming Hens ("Gà Đẻ Trứng")
  const coopRayTargets: THREE.Object3D[] = [];
  const hens = [
    buildFarmHenRig('white'),
    buildFarmHenRig('gold'),
    buildFarmHenRig('brown'),
  ];
  const coopEggMeshes: THREE.Mesh[] = [];
  const coopStatusBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    sickBeaconMat,
  );
  const coopX = 7.45;
  const coopZ = -2.45;
  const coopGy = getValleyTerrainHeight(coopX, coopZ);
  {
    const coopGroup = new THREE.Group();
    coopGroup.position.set(coopX, coopGy, coopZ);

    const wallCream = createToonMaterial('#FDE68A');
    const coopTrim = createToonMaterial('#9A5B32');
    const coopRoofMat = createToonMaterial('#E05344');

    // Stone foundation pad + elevated timber stilt deck + framed walls
    const coopStonePad = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.12, 1.34),
      createToonMaterial('#94A3B8'),
    );
    coopStonePad.position.set(0, 0.06, 0);
    coopGroup.add(coopStonePad);
    for (const lx of [-0.52, 0.52]) {
      for (const lz of [-0.44, 0.44]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.3, 0.11), coopTrim);
        leg.position.set(lx, 0.21, lz);
        coopGroup.add(leg);
      }
    }
    const coopDeck = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 1.18), coopTrim);
    coopDeck.position.set(0, 0.37, 0);
    const coopBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.78, 0.98), wallCream);
    coopBody.position.set(0, 0.80, 0);
    coopGroup.add(coopDeck, coopBody);
    coopRayTargets.push(coopBody, coopDeck);

    // Pitched two-slope gable coop roof (clean separation, zero cone overlap!)
    const coopSlopeL = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 1.24), coopRoofMat);
    coopSlopeL.position.set(-0.32, 1.32, 0);
    coopSlopeL.rotation.z = 0.56;
    const coopSlopeR = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 1.24), coopRoofMat);
    coopSlopeR.position.set(0.32, 1.32, 0);
    coopSlopeR.rotation.z = -0.56;
    const coopRidge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.28), coopTrim);
    coopRidge.position.set(0, 1.54, 0);
    coopGroup.add(coopSlopeL, coopSlopeR, coopRidge);
    coopRayTargets.push(coopSlopeL, coopSlopeR);

    // Coop Doorway + Sloped Ramp Ladder + Side Nest Box
    const doorHole = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.42, 0.36),
      createToonMaterial('#3B2618'),
    );
    doorHole.position.set(-0.6, 0.56, 0);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.32), plankWoodMat);
    ramp.position.set(-0.88, 0.19, 0);
    ramp.rotation.z = 0.52;
    coopGroup.add(doorHole, ramp);

    // Side Nest Box with Straw Ring & 3 Fresh Eggs
    const nestBox = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.56), coopTrim);
    nestBox.position.set(-0.56, 0.12, 0.66);
    const nestRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.065, 7, 14),
      createToonMaterial('#EAB308'),
    );
    nestRing.rotation.x = Math.PI / 2;
    nestRing.position.set(-0.56, 0.26, 0.66);
    coopGroup.add(nestBox, nestRing);
    coopRayTargets.push(nestBox, nestRing);

    const eggOffsets: [number, number][] = [
      [-0.64, 0.62],
      [-0.48, 0.63],
      [-0.56, 0.75],
    ];
    for (const [ex, ez] of eggOffsets) {
      const egg = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 8),
        createToonMaterial('#FFFBEB'),
      );
      egg.scale.set(0.85, 1.2, 0.85);
      egg.position.set(ex, 0.3, ez);
      coopGroup.add(egg);
      coopRayTargets.push(egg);
      coopEggMeshes.push(egg);
    }

    coopStatusBeacon.position.set(0, 1.88, 0);
    coopStatusBeacon.visible = false;
    coopGroup.add(coopStatusBeacon);

    group.add(coopGroup);
    boxColliders.push({
      minX: coopX - 1.05,
      maxX: coopX + 0.72,
      minZ: coopZ - 0.64,
      maxZ: coopZ + 0.96,
    });

    const henSpots: [number, number, number][] = [
      [5.9, -2.1, 0.6],
      [6.4, -3.5, 2.2],
      [5.2, -1.2, -0.8],
    ];
    hens.forEach((h, idx) => {
      const [hx, hz, rot] = henSpots[idx];
      h.root.position.set(hx, getValleyTerrainHeight(hx, hz), hz);
      h.root.rotation.y = rot;
      group.add(h.root);
      coopRayTargets.push(...h.rayTargets);
      roamingAnimals.push({
        root: h.root,
        kind: 'coop',
        radius: 0.26,
        x: hx,
        z: hz,
        yaw: rot,
        targetX: hx + 0.8,
        targetZ: hz + 0.5,
        pauseTimer: 0.3 + idx * 0.45,
        speed: 0.68,
        isMoving: false,
        updateRig: (e, d, mv) => h.update(e, d, false, mv),
      });
    });
  }

  // Flowering Apiary Beehive Tree ("Cây Tổ Ong") rotated inward toward farm courtyard!
  const hiveX = 6.35;
  const hiveZ = 3.85;
  const hiveGy = getValleyTerrainHeight(hiveX, hiveZ);
  const beehiveTree = buildBeehiveTreeProp();
  beehiveTree.root.position.set(hiveX, hiveGy, hiveZ);
  beehiveTree.root.rotation.y = -Math.PI * 0.68;
  const honeyBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    createToonMaterial('#FDE047', { emissive: '#F59E0B', emissiveIntensity: 0.55 }),
  );
  honeyBeacon.position.set(hiveX - 0.35, hiveGy + 1.95, hiveZ - 0.55);
  group.add(beehiveTree.root, honeyBeacon);
  circleColliders.push({ x: hiveX, z: hiveZ, radius: 0.66 });

  // Detailed Artisan Workshop Station ("Xưởng Chế Biến") rotated inward facing North (-Z) toward farm plots!
  const artisanX = 1.45;
  const artisanZ = 5.15;
  const artisanGy = getValleyTerrainHeight(artisanX, artisanZ);
  const artisanStation = buildArtisanStationProp();
  artisanStation.root.position.set(artisanX, artisanGy, artisanZ);
  artisanStation.root.rotation.y = Math.PI;
  const artisanBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.15, 0),
    createToonMaterial('#FDE047', { emissive: '#EC4899', emissiveIntensity: 0.55 }),
  );
  artisanBeacon.position.set(artisanX - 0.55, artisanGy + 1.82, artisanZ - 0.06);
  group.add(artisanStation.root, artisanBeacon);
  boxColliders.push({
    minX: artisanX - 1.24,
    maxX: artisanX + 1.24,
    minZ: artisanZ - 0.84,
    maxZ: artisanZ + 0.84,
  });

  // Standalone Animal Feed Mill ("Máy Làm Thức Ăn Chăn Nuôi") beside Southern Walkway!
  const feedMillX = 3.95;
  const feedMillZ = 5.15;
  const feedMillGy = getValleyTerrainHeight(feedMillX, feedMillZ);
  const feedMill = buildFeedMillProp();
  feedMill.root.position.set(feedMillX, feedMillGy, feedMillZ);
  feedMill.root.rotation.y = Math.PI;
  const feedMillBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    createToonMaterial('#86EFAC', { emissive: '#22C55E', emissiveIntensity: 0.55 }),
  );
  feedMillBeacon.position.set(feedMillX, feedMillGy + 1.75, feedMillZ);
  feedMillBeacon.visible = false;
  group.add(feedMill.root, feedMillBeacon);
  boxColliders.push({
    minX: feedMillX - 1.08,
    maxX: feedMillX + 1.08,
    minZ: feedMillZ - 0.80,
    maxZ: feedMillZ + 0.80,
  });

  // Detailed Cobble Well near South Path + Wooden Stool Holding the World Watering Can!
  const wellCanRayTargets: THREE.Object3D[] = [];
  const wellCanX = -1.90;
  const wellCanZ = 4.45;
  const wellCanGy = getValleyTerrainHeight(wellCanX, wellCanZ);
  const wellWateringCanGroup = buildWateringCanMesh();
  {
    const wx = -2.75;
    const wz = 4.45;
    const gy = getValleyTerrainHeight(wx, wz);
    const well = new THREE.Group();
    well.position.set(wx, gy, wz);

    const wellApron = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.82, 0.1, 14),
      createToonMaterial('#CBD5E1'),
    );
    wellApron.position.y = 0.05;
    well.add(wellApron);

    const stoneRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.52, 0.52, 14),
      createToonMaterial('#94A3B8'),
    );
    stoneRing.position.y = 0.30;
    const copingRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.075, 8, 16),
      createToonMaterial('#64748B'),
    );
    copingRim.rotation.x = Math.PI / 2;
    copingRim.position.y = 0.52;
    const waterCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 0.14, 14),
      createToonMaterial('#38BDF8'),
    );
    waterCore.position.y = 0.4;

    for (const sx of [-0.42, 0.42]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.05, 8), railWoodMat);
      p.position.set(sx, 0.96, 0);
      well.add(p);
    }
    const windlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.88, 10),
      plankWoodMat,
    );
    windlass.rotation.z = Math.PI / 2;
    windlass.position.set(0, 1.15, 0);
    const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), railWoodMat);
    crankArm.position.set(0.5, 1.15, 0);
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.08, 0.18, 10),
      plankWoodMat,
    );
    bucket.position.set(0, 0.82, 0);

    const roofMat = createToonMaterial('#C26B4A');
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.98), roofMat);
    roofL.position.set(-0.26, 1.56, 0);
    roofL.rotation.z = 0.52;
    const roofR = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.98), roofMat);
    roofR.position.set(0.26, 1.56, 0);
    roofR.rotation.z = -0.52;
    const roofRidge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.02), railWoodMat);
    roofRidge.position.set(0, 1.72, 0);

    well.add(
      stoneRing,
      copingRim,
      waterCore,
      windlass,
      crankArm,
      bucket,
      roofL,
      roofR,
      roofRidge,
    );
    group.add(well);
    circleColliders.push({ x: wx, z: wz, radius: 0.64 });

    // Wooden Stool Stand right beside Well holding the shared Watering Can
    const standGroup = new THREE.Group();
    standGroup.position.set(wellCanX, wellCanGy, wellCanZ);
    const standTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.06, 12),
      plankWoodMat,
    );
    standTop.position.y = 0.30;
    const standBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 0.28, 10),
      railWoodMat,
    );
    standBase.position.y = 0.14;
    standGroup.add(standBase, standTop);
    wellCanRayTargets.push(standTop, standBase);

    wellWateringCanGroup.position.set(0, 0.48, -0.05);
    wellWateringCanGroup.rotation.y = -0.45;
    wellWateringCanGroup.scale.setScalar(1.18);
    standGroup.add(wellWateringCanGroup);
    wellWateringCanGroup.traverse((n) => {
      if ((n as THREE.Mesh).isMesh) wellCanRayTargets.push(n);
    });
    group.add(standGroup);
    circleColliders.push({ x: wellCanX, z: wellCanZ, radius: 0.28 });
  }

  // ---------------------------------------------------------------------------
  // 7. COMPACT 8x6 = 48 TILLABLE FARM GRID PLOTS (Zero Z-fighting!)
  // ---------------------------------------------------------------------------
  const drySoilMat = createToonMaterial('#A37044');
  const wetSoilMat = createToonMaterial('#57351D');
  const fertilizedSoilMat = createToonMaterial('#7C4F28');
  const fertilizedWetSoilMat = createToonMaterial('#3F2513');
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
      fertSpecks: THREE.Group;
      cropAnchor: THREE.Group;
      visualKey: string;
    }
  >();

  const farmPlotRayTargets: THREE.Object3D[] = [];
  const farmHitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  });

  const fieldMinX = FARM_ORIGIN_X - FARM_TILE_SIZE * 0.55;
  const fieldMaxX = FARM_ORIGIN_X + (VALLEY_GRID_COLS - 0.45) * FARM_TILE_SIZE;
  const fieldMinZ = FARM_ORIGIN_Z - FARM_TILE_SIZE * 0.55;
  const fieldMaxZ = FARM_ORIGIN_Z + (VALLEY_GRID_ROWS - 0.45) * FARM_TILE_SIZE;

  const fertSpeckMat = createToonMaterial('#A3E635');

  // Neat wooden garden curb border & 4 corner lantern posts around the 8x6 garden field
  {
    const curbMinX = fieldMinX - 0.14;
    const curbMaxX = fieldMaxX + 0.14;
    const curbMinZ = fieldMinZ - 0.14;
    const curbMaxZ = fieldMaxZ + 0.14;
    const curbCenterX = (curbMinX + curbMaxX) / 2;
    const curbCenterZ = (curbMinZ + curbMaxZ) / 2;
    const spanX = curbMaxX - curbMinX;
    const spanZ = curbMaxZ - curbMinZ;
    const lanternGlowMat = createToonMaterial('#FEF08A', {
      emissive: '#F59E0B',
      emissiveIntensity: 0.55,
    });

    const addCurbBar = (cx: number, cz: number, lenX: number, lenZ: number) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(lenX, 0.08, lenZ),
        plankWoodMat,
      );
      m.position.set(cx, getValleyTerrainHeight(cx, cz) + 0.04, cz);
      group.add(m);
    };
    addCurbBar(curbCenterX, curbMinZ, spanX, 0.11);
    addCurbBar(curbCenterX, curbMaxZ, spanX, 0.11);
    addCurbBar(curbMaxX, curbCenterZ, 0.11, spanZ);
    // West border split cleanly around courtyard path entrance
    addCurbBar(curbMinX, (curbMinZ + -0.35) / 2, 0.11, -0.35 - curbMinZ);
    addCurbBar(curbMinX, (1.35 + curbMaxZ) / 2, 0.11, curbMaxZ - 1.35);

    for (const [lx, lz] of [
      [curbMinX, curbMinZ],
      [curbMaxX, curbMinZ],
      [curbMinX, curbMaxZ],
      [curbMaxX, curbMaxZ],
    ]) {
      const lgy = getValleyTerrainHeight(lx, lz);
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.62, 0.14),
        railWoodMat,
      );
      post.position.set(lx, lgy + 0.31, lz);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 6),
        lanternGlowMat,
      );
      bulb.position.set(lx, lgy + 0.67, lz);
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.1, 4),
        railWoodMat,
      );
      cap.rotation.y = Math.PI / 4;
      cap.position.set(lx, lgy + 0.77, lz);
      group.add(post, bulb, cap);
    }
  }

  for (let row = 0; row < VALLEY_GRID_ROWS; row++) {
    for (let col = 0; col < VALLEY_GRID_COLS; col++) {
      const plotId = getPlotId(col, row);
      const cx = FARM_ORIGIN_X + col * FARM_TILE_SIZE;
      const cz = FARM_ORIGIN_Z + row * FARM_TILE_SIZE;
      const gy = getValleyTerrainHeight(cx, cz);

      const root = new THREE.Group();
      root.position.set(cx, gy, cz);

      const grassMarkers = new THREE.Group();
      for (const sx of [-0.33, 0.33]) {
        for (const sz of [-0.33, 0.33]) {
          const peg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.05, 0.04, 6),
            grassPlotDotMat,
          );
          peg.position.set(sx, 0.025, sz);
          grassMarkers.add(peg);
        }
      }
      root.add(grassMarkers);

      // Raised rich soil bed cleanly above y=0
      const soilGroup = new THREE.Group();
      soilGroup.visible = false;
      const soilBed = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 0.09, 0.78),
        drySoilMat,
      );
      soilBed.position.y = 0.055;
      soilGroup.add(soilBed);

      const soilRidges: THREE.Mesh[] = [];
      for (const rz of [-0.21, 0, 0.21]) {
        const ridge = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.06, 0.56, 4, 8),
          drySoilMat,
        );
        ridge.rotation.z = Math.PI / 2;
        ridge.scale.set(1, 1, 0.55);
        ridge.position.set(0, 0.095, rz);
        soilGroup.add(ridge);
        soilRidges.push(ridge);
      }

      const fertSpecks = new THREE.Group();
      fertSpecks.visible = false;
      for (const [fx, fz] of [
        [-0.22, -0.14],
        [0.2, 0.16],
        [-0.12, 0.22],
        [0.22, -0.2],
      ]) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), fertSpeckMat);
        sp.position.set(fx, 0.125, fz);
        fertSpecks.add(sp);
      }
      soilGroup.add(fertSpecks);
      root.add(soilGroup);

      const cropAnchor = new THREE.Group();
      cropAnchor.position.y = 0.12;
      root.add(cropAnchor);

      // Flat invisible raycast plane for reliable Hay Day tap/drag plot selection
      const hitPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(FARM_TILE_SIZE * 0.94, FARM_TILE_SIZE * 0.94),
        farmHitMat,
      );
      hitPlane.rotation.x = -Math.PI / 2;
      hitPlane.position.y = 0.125;
      hitPlane.userData.farmPlotId = plotId;
      root.add(hitPlane);
      farmPlotRayTargets.push(hitPlane);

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
        fertSpecks,
        cropAnchor,
        visualKey: 'grass|none|0|0|0|normal',
      });
    }
  }

  // Highlight reticle frame cleanly outside soil bed perimeter
  const highlightGroup = new THREE.Group();
  const hlMat = createToonMaterial('#FEF08A', {
    emissive: '#FACC15',
    emissiveIntensity: 0.4,
    transparent: true,
    opacity: 0.9,
  });
  for (const side of [-0.425, 0.425]) {
    const barZ = new THREE.Mesh(new THREE.BoxGeometry(0.89, 0.04, 0.055), hlMat);
    barZ.position.set(0, 0.085, side);
    const barX = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.89), hlMat);
    barX.position.set(side, 0.085, 0);
    highlightGroup.add(barZ, barX);
  }
  highlightGroup.visible = false;
  group.add(highlightGroup);

  // ---------------------------------------------------------------------------
  // 8. COMPACT PERIMETER VALLEY TREES, BUSHES, MEADOW & MAIN-ISLAND RIVER FLORA
  // ---------------------------------------------------------------------------
  const rawTrees: [number, number, number, boolean][] = [
    [-10.4, -5.8, 1.08, false],
    [-9.8, 5.8, 1.04, true],
    [-8.6, -7.2, 1.1, false],
    [-1.4, -8.3, 1.04, true],
    [2.2, -8.4, 1.1, false],
    [6.8, -7.8, 1.08, true],
    [12.6, -5.4, 1.12, false],
    [13.0, -0.4, 1.06, true],
    [12.6, 4.8, 1.1, false],
    [6.8, 6.8, 1.04, true],
    [1.8, 7.2, 1.1, false],
    [-1.6, 7.2, 1.05, false],
    [-8.6, 6.5, 1.1, true],
  ];
  const trees = rawTrees.filter(([tx, tz]) => getValleyWaterDist(tx, tz) >= 2.7);

  const rawBushes: [number, number, number][] = [
    [-7.8, -3.4, 0.85],
    [-9.4, 3.8, 0.9],
    [-2.4, -3.4, 0.82],
    [2.2, -6.4, 0.88],
    [6.8, -6.0, 0.88],
    [12.3, -1.6, 0.85],
    [12.3, 3.4, 0.88],
    [4.4, 5.8, 0.88],
    [-0.8, 6.0, 0.88],
    [-8.2, 4.8, 0.86],
  ];
  const bushes = rawBushes.filter(([bx, bz]) => getValleyWaterDist(bx, bz) >= 2.35);

  const flowers: [number, number, number][] = [];
  const grassTufts: [number, number, number][] = [];

  for (let i = 0; i < 84; i++) {
    const a = rand() * Math.PI * 2;
    const r = 4.6 + rand() * 6.0;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r;
    if (getValleyWaterDist(fx, fz) < 2.1) continue;
    if (getValleyPathDist(fx, fz) < 1.0) continue;
    if (
      fx >= fieldMinX - 0.5 &&
      fx <= fieldMaxX + 0.5 &&
      fz >= fieldMinZ - 0.5 &&
      fz <= fieldMaxZ + 0.5
    ) {
      continue;
    }
    if (i % 2 === 0) flowers.push([fx, fz, 0.88 + rand() * 0.28]);
    else grassTufts.push([fx, fz, 0.85 + rand() * 0.32]);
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

  // Port Sky-Island Cattails, Marsh Marigolds/Iris, Duckweeds & Submerged Pebbles along Valley Brook
  const mergeClean = (parts: THREE.BufferGeometry[]) => {
    const clean = parts.map((g) => {
      const ng = g.index ? g.toNonIndexed() : g.clone();
      ng.deleteAttribute('uv');
      if (!ng.getAttribute('normal')) ng.computeVertexNormals();
      return ng;
    });
    const merged = mergeGeometries(clean, false);
    clean.forEach((c) => c.dispose());
    parts.forEach((p) => p.dispose());
    return merged;
  };

  const reedBladeParts: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 5; b++) {
    const ba = (b / 5) * Math.PI * 2;
    const h = 0.58 + (b % 2) * 0.18;
    const blade = new THREE.ConeGeometry(0.036, h, 4);
    blade.translate(0, h * 0.5, 0);
    blade.rotateZ(0.24 + (b % 3) * 0.06);
    blade.rotateY(ba);
    blade.translate(Math.cos(ba) * 0.05, 0, Math.sin(ba) * 0.05);
    reedBladeParts.push(blade);
  }
  const reedLeafGeo = mergeClean(reedBladeParts);
  const cattailStem = new THREE.CylinderGeometry(0.016, 0.02, 0.78, 5);
  cattailStem.translate(0.04, 0.39, 0.02);
  const cattailSpike = new THREE.CapsuleGeometry(0.044, 0.18, 4, 6);
  cattailSpike.translate(0.04, 0.68, 0.02);
  const cattailTip = new THREE.ConeGeometry(0.012, 0.08, 4);
  cattailTip.translate(0.04, 0.84, 0.02);
  const cattailSpikeGeo = mergeClean([cattailSpike]);
  const cattailStemGeo = mergeClean([cattailStem, cattailTip]);

  const cattailSpots: [number, number, number][] = [];
  const waterFlowerSpots: [number, number, number][] = [];
  const valleyDuckweeds: [number, number, number][] = [];
  const valleyRiverPebbles: [number, number, number][] = [];
  const valleySedges: [number, number, number, number][] = [];

  for (let i = 0; i < 16; i++) {
    const pz = -8.6 + i * 1.15;
    if (Math.abs(pz - VALLEY_BRIDGE_Z) < 1.95) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const cx = valleyBrookCenterX(pz);
    const bankX = cx + side * (2.05 + rand() * 0.32);
    if (i % 2 === 0) {
      cattailSpots.push([bankX, pz, 0.92 + rand() * 0.28]);
    } else {
      waterFlowerSpots.push([bankX, pz, 0.88 + rand() * 0.28]);
    }
    if (i % 3 === 0) {
      valleyDuckweeds.push([cx + side * 0.96, pz + 0.12, 0.85 + (i % 2) * 0.2]);
    }
    valleyRiverPebbles.push([cx + (i % 2 === 0 ? -0.52 : 0.52), pz + 0.16, 0.7 + (i % 3) * 0.2]);
  }

  const dummyAq = new THREE.Object3D();
  const greenReedPalette = [
    new THREE.Color('#4FA451'),
    new THREE.Color('#63BC5C'),
    new THREE.Color('#479458'),
  ];

  if (cattailSpots.length > 0) {
    const catLeafInst = new THREE.InstancedMesh(reedLeafGeo, createToonMaterial('#FFFFFF'), cattailSpots.length);
    const catStemInst = new THREE.InstancedMesh(cattailStemGeo, createToonMaterial('#56A14D'), cattailSpots.length);
    const catSpikeInst = new THREE.InstancedMesh(cattailSpikeGeo, createToonMaterial('#71462B'), cattailSpots.length);
    cattailSpots.forEach(([ax, az, as], idx) => {
      const gy = getValleyTerrainHeight(ax, az) - 0.02;
      dummyAq.position.set(ax, gy, az);
      dummyAq.rotation.set(0, idx * 1.1, 0);
      dummyAq.scale.setScalar(as);
      dummyAq.updateMatrix();
      catLeafInst.setMatrixAt(idx, dummyAq.matrix);
      catStemInst.setMatrixAt(idx, dummyAq.matrix);
      catSpikeInst.setMatrixAt(idx, dummyAq.matrix);
      catLeafInst.setColorAt(idx, greenReedPalette[idx % greenReedPalette.length]);
    });
    [catLeafInst, catStemInst, catSpikeInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }

  if (waterFlowerSpots.length > 0) {
    const marshLeafParts: THREE.BufferGeometry[] = [];
    for (let l = 0; l < 4; l++) {
      const la = (l / 4) * Math.PI * 2 + 0.3;
      const leaf = new THREE.SphereGeometry(0.14, 7, 5);
      leaf.scale(1.3, 0.25, 0.85);
      leaf.rotateZ(0.32);
      leaf.rotateY(la);
      leaf.translate(Math.cos(la) * 0.14, 0.18, Math.sin(la) * 0.14);
      marshLeafParts.push(leaf);
    }
    const marshStem = new THREE.CylinderGeometry(0.015, 0.02, 0.38, 5);
    marshStem.translate(0, 0.2, 0);
    marshLeafParts.push(marshStem);
    const marshLeafGeo = mergeClean(marshLeafParts);

    const marshBloomParts: THREE.BufferGeometry[] = [];
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      const petal = new THREE.SphereGeometry(0.062, 6, 5);
      petal.scale(0.85, 0.38, 1.32);
      petal.translate(0, 0, 0.08);
      petal.rotateY(pa);
      petal.translate(0, 0.4, 0);
      marshBloomParts.push(petal);
    }
    const marshBloomGeo = mergeClean(marshBloomParts);

    const marshLeafInst = new THREE.InstancedMesh(marshLeafGeo, createToonMaterial('#4AA24F'), waterFlowerSpots.length);
    const marshBloomInst = new THREE.InstancedMesh(marshBloomGeo, createToonMaterial('#FFFFFF'), waterFlowerSpots.length);
    const marshBloomPalette = [
      new THREE.Color('#FCD34D'),
      new THREE.Color('#B49BF7'),
      new THREE.Color('#FFF4D2'),
    ];
    waterFlowerSpots.forEach(([ax, az, as], idx) => {
      const gy = getValleyTerrainHeight(ax, az) - 0.02;
      dummyAq.position.set(ax, gy, az);
      dummyAq.rotation.set(0, idx * 0.9, 0);
      dummyAq.scale.setScalar(as);
      dummyAq.updateMatrix();
      marshLeafInst.setMatrixAt(idx, dummyAq.matrix);
      marshBloomInst.setMatrixAt(idx, dummyAq.matrix);
      marshBloomInst.setColorAt(idx, marshBloomPalette[idx % marshBloomPalette.length]);
    });
    [marshLeafInst, marshBloomInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }

  populateStreamAquaticFlora(
    group,
    getValleyTerrainHeight,
    () => VALLEY_WATER_Y,
    {
      sedges: valleySedges,
      duckweeds: valleyDuckweeds,
      waterTaros: [],
      riverPebbles: valleyRiverPebbles,
    },
  );

  buildNatureSceneryProps(group, getValleyTerrainHeight, circleColliders, {
    fallenLogs: [
      [-8.6, -3.4, 0.65, 0.85],
      [6.2, 5.3, -0.45, 0.9],
    ],
    cairns: [
      [-7.4, -2.2, 0.85],
      [4.8, 5.2, 0.82],
    ],
    clovers: flowers.slice(0, 26).map(([x, z]) => [x + 0.22, z - 0.18, 0.95]),
    dandelions: grassTufts.slice(0, 20).map(([x, z]) => [x - 0.18, z + 0.22, 0.9]),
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
    isDragonFlying = false,
  ): { x: number; z: number } => {
    let rx = x;
    let rz = z;

    if (isDragonFlying) {
      rx = THREE.MathUtils.clamp(rx, -13.4, 15.2);
      rz = THREE.MathUtils.clamp(rz, -10.8, 10.4);
      return { x: rx, z: rz };
    }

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
    if (!onBridge && airHeight <= 0.25) {
      const wd = getValleyWaterDist(rx, rz);
      if (wd < 1.04) {
        const cx = valleyBrookCenterX(rz);
        const sign = rx >= cx ? 1 : -1;
        rx = cx + sign * 1.04;
      }
    }

    rx = THREE.MathUtils.clamp(rx, -13.4, 15.2);
    rz = THREE.MathUtils.clamp(rz, -10.8, 10.4);
    return { x: rx, z: rz };
  };

  const getTargetPlotAtPlayer = (x: number, z: number, yaw: number): string | null => {
    const probes: [number, number][] = [
      [x + Math.sin(yaw) * 0.52, z + Math.cos(yaw) * 0.52],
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

  // ---------------------------------------------------------------------------
  // 9. GARDEN BUGS ON ACTIVE CROP & FLOWER PLOTS
  // ---------------------------------------------------------------------------
  interface GardenBugSlot {
    active: boolean;
    plotId: string;
    def: BugDef;
    rig: BugRigMesh | null;
    x: number;
    y: number;
    z: number;
    yaw: number;
    phase: number;
    cooldown: number;
  }
  const gardenBugSlots: GardenBugSlot[] = Array.from({ length: 1 }, (_, idx) => ({
    active: false,
    plotId: '',
    def: pickBugForBehavior('fly'),
    rig: null,
    x: 0,
    y: 0,
    z: 0,
    yaw: idx * 1.4,
    phase: idx * 1.7,
    cooldown: 14.0 + Math.random() * 14.0,
  }));
  let activeCropBugTargets: { id: string; x: number; y: number; z: number; weight: number }[] = [];

  const syncFarmPlots = (
    plots: Record<string, FarmPlotState>,
    highlightedPlotId: string | null,
  ) => {
    const bugCandidates: { id: string; x: number; y: number; z: number; weight: number }[] = [];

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
      if ((st.stage === 'planted' || st.stage === 'ready') && st.cropId) {
        const def = getCropById(st.cropId);
        bugCandidates.push({
          id,
          x: slot.cx,
          y: slot.gy + (cropStage === 2 ? 0.56 : 0.4),
          z: slot.cz,
          weight: (def?.isFlower ? 3 : 1) + (st.watered ? 1 : 0),
        });
      }

      const mutation = st.mutation ?? 'normal';
      const isFert = Boolean(st.fertilized);
      const nextKey = `${st.stage}|${st.cropId ?? 'none'}|${st.watered ? 1 : 0}|${isFert ? 1 : 0}|${cropStage}|${mutation}`;
      if (nextKey !== slot.visualKey) {
        slot.visualKey = nextKey;
        const isDug = st.stage !== 'grass';
        slot.grassMarkers.visible = !isDug;
        slot.soilGroup.visible = isDug;
        const soilMat = st.watered
          ? isFert
            ? fertilizedWetSoilMat
            : wetSoilMat
          : isFert
            ? fertilizedSoilMat
            : drySoilMat;
        slot.soilBed.material = soilMat;
        for (const r of slot.soilRidges) {
          r.material = soilMat;
        }
        slot.fertSpecks.visible = isFert;

        while (slot.cropAnchor.children.length > 0) {
          const old = slot.cropAnchor.children[0];
          slot.cropAnchor.remove(old);
          disposeObjTree(old);
        }
        if ((st.stage === 'planted' || st.stage === 'ready') && st.cropId) {
          const mesh = buildCropStageMesh(st.cropId, cropStage, mutation);
          slot.cropAnchor.add(mesh);
        }
      }
    }

    activeCropBugTargets = bugCandidates;

    if (highlightedPlotId && plotSlotMap.has(highlightedPlotId)) {
      const target = plotSlotMap.get(highlightedPlotId)!;
      highlightGroup.position.set(target.cx, target.gy, target.cz);
      highlightGroup.visible = true;
    } else {
      highlightGroup.visible = false;
    }
  };

  const evaluateValleyNetCatch = (
    px: number,
    _py: number,
    pz: number,
    yaw: number,
  ): NetCatchEvalResult => {
    const netX = px + Math.sin(yaw) * 1.0;
    const netZ = pz + Math.cos(yaw) * 1.0;
    let bestSlot: GardenBugSlot | null = null;
    let bestDist = 1.24;
    let missedNearBug = false;

    for (const slot of gardenBugSlots) {
      if (!slot.active || !slot.rig) continue;
      const d = Math.hypot(slot.x - netX, slot.z - netZ);
      if (d < bestDist) {
        bestDist = d;
        bestSlot = slot;
      } else if (Math.hypot(slot.x - px, slot.z - pz) < 2.1) {
        missedNearBug = true;
      }
    }

    if (!bestSlot) {
      return { caught: null, missedNearBug };
    }

    const def = bestSlot.def;
    const weightKg = rollBugWeight(def);
    const xuValue = computeBugXuValue(def, weightKg);

    bestSlot.active = false;
    bestSlot.cooldown = 28.0 + Math.random() * 18.0;
    if (bestSlot.rig) {
      group.remove(bestSlot.rig.group);
      disposeObjTree(bestSlot.rig.group);
      bestSlot.rig = null;
    }

    return {
      caught: { def, weightKg, xuValue },
      missedNearBug: false,
    };
  };

  let milkReadyFlag = false;
  let woolReadyFlag = false;
  let honeyReadyFlag = false;
  let artisanActiveFlag = false;
  let feedMillActiveFlag = false;
  let careSnapshot: Record<AnimalGroupKey, AnimalCareEntry> = {
    cow: { fed: true, sick: false },
    coop: { fed: true, sick: false },
    sheep: { fed: true, sick: false },
  };

  const syncLivestock = (
    milkReady: boolean,
    coopEggCount: number,
    woolReady = false,
    honeyReady = false,
    artisanActive = false,
    animalCare?: Record<AnimalGroupKey, AnimalCareEntry>,
    feedMillActive = false,
  ) => {
    milkReadyFlag = milkReady;
    woolReadyFlag = woolReady;
    honeyReadyFlag = honeyReady;
    artisanActiveFlag = artisanActive;
    feedMillActiveFlag = feedMillActive;
    if (animalCare) {
      careSnapshot = animalCare;
    }

    milkBeacon.visible = milkReady || careSnapshot.cow.sick || !careSnapshot.cow.fed;
    milkBeacon.material = careSnapshot.cow.sick
      ? sickBeaconMat
      : milkReady
        ? milkBeaconMat
        : hungryBeaconMat;

    woolBeacon.visible = woolReady || careSnapshot.sheep.sick || !careSnapshot.sheep.fed;
    woolBeacon.material = careSnapshot.sheep.sick
      ? sickBeaconMat
      : woolReady
        ? milkBeaconMat
        : hungryBeaconMat;

    coopStatusBeacon.visible = careSnapshot.coop.sick || !careSnapshot.coop.fed;
    coopStatusBeacon.material = careSnapshot.coop.sick ? sickBeaconMat : hungryBeaconMat;

    honeyBeacon.visible = honeyReady;
    artisanBeacon.visible = artisanActive;
    feedMillBeacon.visible = feedMillActive;
    for (let i = 0; i < coopEggMeshes.length; i++) {
      coopEggMeshes[i].visible = i < coopEggCount;
    }
  };

  // Hay Day-style Placeable Nectar Bushes + Animated Foraging Bees!
  const NECTAR_BUSH_MAX_RADIUS = 4.8;
  let currentNectarBushes: NectarBushEntry[] = [];
  const nectarBushMeshes = new Map<
    string,
    { root: THREE.Group; hasNectar: boolean; rayTargets: THREE.Object3D[] }
  >();
  let nectarBushRayTargets: THREE.Object3D[] = [];

  const bushPreviewRingMatValid = createToonMaterial('#4ADE80', {
    emissive: '#22C55E',
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.85,
  });
  const bushPreviewRingMatInvalid = createToonMaterial('#FB7185', {
    emissive: '#E11D48',
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.85,
  });
  const bushPlacementGroup = new THREE.Group();
  const bushPreviewRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.44, 24),
    bushPreviewRingMatValid,
  );
  bushPreviewRing.rotation.x = -Math.PI / 2;
  bushPreviewRing.position.y = 0.04;
  const bushGhost = buildNectarBushMesh(true);
  bushGhost.root.traverse((obj) => {
    const m = (obj as THREE.Mesh).material;
    if (m && !Array.isArray(m)) {
      m.transparent = true;
      m.opacity = 0.72;
    }
  });
  bushPlacementGroup.add(bushPreviewRing, bushGhost.root);
  bushPlacementGroup.visible = false;
  group.add(bushPlacementGroup);

  // Subtle ground aura circle showing 4.8m forage radius around Cây Tổ Ong when placing
  const hiveRadiusAura = new THREE.Mesh(
    new THREE.RingGeometry(NECTAR_BUSH_MAX_RADIUS - 0.1, NECTAR_BUSH_MAX_RADIUS, 44),
    createToonMaterial('#FDE047', {
      transparent: true,
      opacity: 0.55,
      emissive: '#F59E0B',
      emissiveIntensity: 0.35,
    }),
  );
  hiveRadiusAura.rotation.x = -Math.PI / 2;
  hiveRadiusAura.position.set(hiveX, hiveGy + 0.045, hiveZ);
  hiveRadiusAura.visible = false;
  group.add(hiveRadiusAura);

  // 3 3D Foraging Bees that fly directly between Cây Tổ Ong & active Nectar Bushes
  const forageBees: { group: THREE.Group; phase: number }[] = [];
  const fBeeBodyMat = createToonMaterial('#FACC15');
  const fBeeStripeMat = createToonMaterial('#2D2620');
  const fBeeWingMat = createToonMaterial('#FFFFFF', { transparent: true, opacity: 0.9 });
  for (let i = 0; i < 3; i++) {
    const fb = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), fBeeBodyMat);
    body.scale.set(0.85, 0.85, 1.3);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.032, 8), fBeeStripeMat);
    band.rotation.x = Math.PI / 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.05), fBeeWingMat);
    w.position.y = 0.05;
    fb.add(body, band, w);
    fb.visible = false;
    group.add(fb);
    forageBees.push({ group: fb, phase: i * 0.33 });
  }

  const isValidNectarBushPos = (px: number, pz: number): boolean => {
    const dHive = Math.hypot(px - hiveX, pz - hiveZ);
    if (dHive < 1.15 || dHive > NECTAR_BUSH_MAX_RADIUS) return false;
    if (px < -3.4 || px > 11.6 || pz < -6.8 || pz > 6.2) return false;
    if (getValleyWaterDist(px, pz) < 1.85) return false;
    if (getValleyPathDist(px, pz) < 0.7) return false;
    if (
      px >= fieldMinX - 0.5 &&
      px <= fieldMaxX + 0.5 &&
      pz >= fieldMinZ - 0.5 &&
      pz <= fieldMaxZ + 0.5
    ) {
      return false;
    }
    for (const col of circleColliders) {
      if (Math.hypot(px - col.x, pz - col.z) < col.radius + 0.42) return false;
    }
    for (const box of boxColliders) {
      const cx = THREE.MathUtils.clamp(px, box.minX, box.maxX);
      const cz = THREE.MathUtils.clamp(pz, box.minZ, box.maxZ);
      if (Math.hypot(px - cx, pz - cz) < 0.48) return false;
    }
    for (const b of currentNectarBushes) {
      if (Math.hypot(px - b.x, pz - b.z) < 0.85) return false;
    }
    return true;
  };

  const syncNectarBushes = (
    bushes: NectarBushEntry[],
    preview?: { active: boolean; x: number; z: number; valid: boolean } | null,
  ) => {
    currentNectarBushes = bushes;
    const nextIds = new Set(bushes.map((b) => b.id));

    for (const [id, entry] of nectarBushMeshes.entries()) {
      if (!nextIds.has(id)) {
        group.remove(entry.root);
        disposeObjTree(entry.root);
        nectarBushMeshes.delete(id);
      }
    }

    const rayList: THREE.Object3D[] = [];
    for (const b of bushes) {
      const hasNectar = b.nectarLeft > 0;
      const existing = nectarBushMeshes.get(b.id);
      if (!existing || existing.hasNectar !== hasNectar) {
        if (existing) {
          group.remove(existing.root);
          disposeObjTree(existing.root);
        }
        const built = buildNectarBushMesh(hasNectar);
        const by = getValleyTerrainHeight(b.x, b.z);
        built.root.position.set(b.x, by, b.z);
        built.root.traverse((obj) => {
          obj.userData.nectarBushId = b.id;
        });
        group.add(built.root);
        nectarBushMeshes.set(b.id, {
          root: built.root,
          hasNectar,
          rayTargets: built.rayTargets,
        });
        rayList.push(...built.rayTargets);
      } else {
        rayList.push(...existing.rayTargets);
      }
    }
    nectarBushRayTargets = rayList;

    if (preview?.active) {
      const py = getValleyTerrainHeight(preview.x, preview.z);
      bushPlacementGroup.position.set(preview.x, py, preview.z);
      bushPreviewRing.material = preview.valid
        ? bushPreviewRingMatValid
        : bushPreviewRingMatInvalid;
      bushPlacementGroup.visible = true;
      hiveRadiusAura.visible = true;
    } else {
      bushPlacementGroup.visible = false;
      hiveRadiusAura.visible = false;
    }
  };

  // ---------------------------------------------------------------------------
  // TERRAFORMING ZONE: Instanced Slope-Hugged Paths (Đất, Đá Cuội, Hoa Anh Đào)
  // ---------------------------------------------------------------------------
  const MAX_TERRA_TILES = 360;
  const dirtPadGeo = new THREE.CylinderGeometry(0.47, 0.5, 0.044, 10);
  dirtPadGeo.translate(0, 0.015, 0);
  const dirtEdgePebbleParts: THREE.BufferGeometry[] = [];
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2 + 0.2;
    const peb = new THREE.DodecahedronGeometry(0.075 + (p % 2) * 0.02, 0);
    peb.scale(1.1, 0.45, 0.95);
    peb.translate(Math.cos(a) * 0.38, 0.03, Math.sin(a) * 0.38);
    dirtEdgePebbleParts.push(peb);
  }
  const dirtPebbleGeo = mergeClean(dirtEdgePebbleParts);
  const dirtPadInst = new THREE.InstancedMesh(
    dirtPadGeo,
    createToonMaterial('#FFFFFF'),
    MAX_TERRA_TILES,
  );
  const dirtPebbleInst = new THREE.InstancedMesh(
    dirtPebbleGeo,
    createToonMaterial('#B58B5B'),
    MAX_TERRA_TILES,
  );

  const cobbleBaseGeo = new THREE.CylinderGeometry(0.46, 0.49, 0.036, 10);
  cobbleBaseGeo.translate(0, 0.012, 0);
  const cobbleStoneParts: THREE.BufferGeometry[] = [];
  const cobbleOffsets: [number, number, number][] = [
    [0, 0, 0.19],
    [-0.22, -0.14, 0.14],
    [0.21, -0.16, 0.15],
    [-0.18, 0.2, 0.15],
    [0.2, 0.18, 0.14],
    [-0.02, -0.27, 0.12],
    [0.04, 0.28, 0.12],
  ];
  for (let c = 0; c < cobbleOffsets.length; c++) {
    const [ox, oz, sr] = cobbleOffsets[c];
    const st = new THREE.CylinderGeometry(sr * 0.88, sr, 0.055, 7);
    st.translate(ox, 0.032, oz);
    cobbleStoneParts.push(st);
  }
  const cobbleClusterGeo = mergeClean(cobbleStoneParts);
  const cobbleBaseInst = new THREE.InstancedMesh(
    cobbleBaseGeo,
    createToonMaterial('#CBBFA8'),
    MAX_TERRA_TILES,
  );
  const cobbleClusterInst = new THREE.InstancedMesh(
    cobbleClusterGeo,
    createToonMaterial('#FFFFFF'),
    MAX_TERRA_TILES,
  );

  const sakuraPadGeo = new THREE.CylinderGeometry(0.47, 0.5, 0.042, 10);
  sakuraPadGeo.translate(0, 0.015, 0);
  const sakuraPetalParts: THREE.BufferGeometry[] = [];
  const petalCoords: [number, number, number][] = [
    [-0.24, -0.18, 0.058],
    [0.22, -0.2, 0.052],
    [-0.18, 0.22, 0.06],
    [0.24, 0.16, 0.055],
    [0.02, -0.02, 0.064],
    [-0.31, 0.05, 0.046],
    [0.08, 0.29, 0.048],
  ];
  for (let s = 0; s < petalCoords.length; s++) {
    const [sx, sz, sr] = petalCoords[s];
    const bloom = new THREE.CylinderGeometry(sr, sr * 0.72, 0.024, 5);
    bloom.rotateY(s * 0.8);
    bloom.translate(sx, 0.042, sz);
    sakuraPetalParts.push(bloom);
  }
  const sakuraPetalGeo = mergeClean(sakuraPetalParts);
  const sakuraPadInst = new THREE.InstancedMesh(
    sakuraPadGeo,
    createToonMaterial('#FFFFFF'),
    MAX_TERRA_TILES,
  );
  const sakuraPetalInst = new THREE.InstancedMesh(
    sakuraPetalGeo,
    createToonMaterial('#FFFFFF'),
    MAX_TERRA_TILES,
  );

  [
    dirtPadInst,
    dirtPebbleInst,
    cobbleBaseInst,
    cobbleClusterInst,
    sakuraPadInst,
    sakuraPetalInst,
  ].forEach((inst) => {
    inst.count = 0;
    inst.frustumCulled = false;
    group.add(inst);
  });

  const terraPreviewValidMat = new THREE.MeshBasicMaterial({
    color: '#EC4899',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const terraPreviewInvalidMat = new THREE.MeshBasicMaterial({
    color: '#EF4444',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const terraCursorMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.49, 20),
    terraPreviewValidMat,
  );
  terraCursorMesh.rotation.x = -Math.PI / 2;
  terraCursorMesh.visible = false;
  terraCursorMesh.renderOrder = 6;
  group.add(terraCursorMesh);

  const isValidTerraformCell = (gx: number, gz: number): boolean => {
    if (gx < -11 || gx > 11 || gz < -8 || gz > 8) return false;
    if (getValleyHillHeight(gx, gz) > 1.2) return false;
    if (getValleyWaterDist(gx, gz) < 1.55) return false;
    if (
      gx >= fieldMinX - 0.35 &&
      gx <= fieldMaxX + 0.35 &&
      gz >= fieldMinZ - 0.35 &&
      gz <= fieldMaxZ + 0.35
    ) {
      return false;
    }
    for (const col of circleColliders) {
      if (Math.hypot(gx - col.x, gz - col.z) < col.radius + 0.32) return false;
    }
    for (const box of boxColliders) {
      const cx = THREE.MathUtils.clamp(gx, box.minX, box.maxX);
      const cz = THREE.MathUtils.clamp(gz, box.minZ, box.maxZ);
      if (Math.hypot(gx - cx, gz - cz) < 0.38) return false;
    }
    return true;
  };

  const snapTerraformCell = (x: number, z: number) => {
    const gx = Math.round(x);
    const gz = Math.round(z);
    return {
      gx,
      gz,
      key: encodeTerraformKey(gx, gz),
      valid: isValidTerraformCell(gx, gz),
    };
  };

  const terraDummy = new THREE.Object3D();
  const terraUp = new THREE.Vector3(0, 1, 0);
  const terraNorm = new THREE.Vector3();
  const dirtPal = [
    new THREE.Color('#D59B62'),
    new THREE.Color('#CE9258'),
    new THREE.Color('#DDA66E'),
  ];
  const cobblePal = [
    new THREE.Color('#9AA4B4'),
    new THREE.Color('#A8B2C2'),
    new THREE.Color('#8A94A6'),
  ];
  const sakuraPadPal = [
    new THREE.Color('#FDE2EE'),
    new THREE.Color('#F9D6E6'),
    new THREE.Color('#FFF0F5'),
  ];
  const sakuraBloomPal = [
    new THREE.Color('#F472B6'),
    new THREE.Color('#FB7185'),
    new THREE.Color('#F9A8D4'),
  ];

  let lastTerraTilesRef: Record<string, TerraformPathKind> | null = null;
  const syncTerraforming = (
    tiles: Record<string, TerraformPathKind>,
    bridgeStyle: BridgeStyleId,
    preview?: { active: boolean; gx: number; gz: number; valid: boolean } | null,
  ) => {
    if (bridgeStyle !== currentBridgeStyle) {
      rebuildValleyBridge(bridgeStyle);
    }

    if (tiles !== lastTerraTilesRef) {
      lastTerraTilesRef = tiles;
      let dirtCount = 0;
      let cobbleCount = 0;
      let sakuraCount = 0;

      for (const [key, kind] of Object.entries(tiles)) {
        const coords = decodeTerraformKey(key);
        if (!coords) continue;
        const [gx, gz] = coords;
        if (!isValidTerraformCell(gx, gz)) continue;

        const gy = getValleyTerrainHeight(gx, gz);
        const hL = getValleyTerrainHeight(gx - 0.35, gz);
        const hR = getValleyTerrainHeight(gx + 0.35, gz);
        const hD = getValleyTerrainHeight(gx, gz - 0.35);
        const hU = getValleyTerrainHeight(gx, gz + 0.35);
        terraNorm.set(hL - hR, 0.7, hD - hU).normalize();

        const hash = Math.abs((gx * 73856093) ^ (gz * 19349663));
        const rotY = ((hash % 8) / 8) * Math.PI * 2;
        terraDummy.position.set(gx, gy + 0.012, gz);
        terraDummy.quaternion.setFromUnitVectors(terraUp, terraNorm);
        terraDummy.rotateY(rotY);
        terraDummy.scale.setScalar(1);
        terraDummy.updateMatrix();

        if (kind === 'dirt' && dirtCount < MAX_TERRA_TILES) {
          dirtPadInst.setMatrixAt(dirtCount, terraDummy.matrix);
          dirtPebbleInst.setMatrixAt(dirtCount, terraDummy.matrix);
          dirtPadInst.setColorAt(dirtCount, dirtPal[hash % dirtPal.length]);
          dirtCount++;
        } else if (kind === 'cobble' && cobbleCount < MAX_TERRA_TILES) {
          cobbleBaseInst.setMatrixAt(cobbleCount, terraDummy.matrix);
          cobbleClusterInst.setMatrixAt(cobbleCount, terraDummy.matrix);
          cobbleClusterInst.setColorAt(cobbleCount, cobblePal[hash % cobblePal.length]);
          cobbleCount++;
        } else if (kind === 'sakura' && sakuraCount < MAX_TERRA_TILES) {
          sakuraPadInst.setMatrixAt(sakuraCount, terraDummy.matrix);
          sakuraPetalInst.setMatrixAt(sakuraCount, terraDummy.matrix);
          sakuraPadInst.setColorAt(sakuraCount, sakuraPadPal[hash % sakuraPadPal.length]);
          sakuraPetalInst.setColorAt(sakuraCount, sakuraBloomPal[(hash + 1) % sakuraBloomPal.length]);
          sakuraCount++;
        }
      }

      dirtPadInst.count = dirtCount;
      dirtPebbleInst.count = dirtCount;
      cobbleBaseInst.count = cobbleCount;
      cobbleClusterInst.count = cobbleCount;
      sakuraPadInst.count = sakuraCount;
      sakuraPetalInst.count = sakuraCount;

      [
        dirtPadInst,
        dirtPebbleInst,
        cobbleBaseInst,
        cobbleClusterInst,
        sakuraPadInst,
        sakuraPetalInst,
      ].forEach((inst) => {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      });
    }

    if (preview?.active) {
      const py = getValleyTerrainHeight(preview.gx, preview.gz);
      terraCursorMesh.position.set(preview.gx, py + 0.055, preview.gz);
      terraCursorMesh.material = preview.valid
        ? terraPreviewValidMat
        : terraPreviewInvalidMat;
      terraCursorMesh.visible = true;
    } else {
      terraCursorMesh.visible = false;
    }
  };

  const farmerGy = getValleyTerrainHeight(farmerX, farmerZ);

  return {
    group,
    getGroundHeight,
    resolveCollision,
    getSpawnPoint: () => {
      const sx = -7.2;
      const sz = 2.0;
      return { x: sx, y: getGroundHeight(sx, sz), z: sz };
    },
    getBalloonAnchor: () => balloon.anchor,
    getHomeAnchor: () => ({
      x: houseX - 0.38,
      y: houseGy + 2.15,
      z: houseZ + 1.15,
      groundX: houseX - 0.38,
      groundZ: houseZ + 1.65,
    }),
    getHomeRayTargets: () => homeRayTargets,
    getKitchenAnchor: () => ({
      x: houseX + 2.42,
      y: houseGy + 2.25,
      z: houseZ + 0.12,
      groundX: houseX + 2.42,
      groundZ: houseZ + 1.45,
    }),
    getKitchenRayTargets: () => kitchenRayTargets,
    getFarmerAnchor: () => ({
      x: farmerX,
      y: farmerGy + 1.85,
      z: farmerZ,
      groundX: farmerX,
      groundZ: farmerZ + 1.45,
    }),
    getFarmerRayTargets: () => farmerRayTargets,
    getCowAnchor: () => ({
      x: cow1.root.position.x,
      y: cow1.root.position.y + 1.0,
      z: cow1.root.position.z,
      groundX: cow1.root.position.x,
      groundZ: cow1.root.position.z,
    }),
    getCowRayTargets: () => cowRayTargets,
    getCoopAnchor: () => ({
      x: coopX - 0.1,
      y: coopGy + 1.55,
      z: coopZ,
      groundX: coopX - 1.25,
      groundZ: coopZ,
    }),
    getCoopRayTargets: () => coopRayTargets,
    getSheepAnchor: () => ({
      x: sheep1.root.position.x,
      y: sheep1.root.position.y + 0.92,
      z: sheep1.root.position.z,
      groundX: sheep1.root.position.x,
      groundZ: sheep1.root.position.z,
    }),
    getSheepRayTargets: () => sheepRayTargets,
    getHiveAnchor: () => ({
      x: hiveX + 0.4,
      y: hiveGy + 2.0,
      z: hiveZ + 0.1,
      groundX: hiveX,
      groundZ: hiveZ,
    }),
    getHiveRayTargets: () => beehiveTree.rayTargets,
    getArtisanAnchor: () => ({
      x: artisanX,
      y: artisanGy + 2.1,
      z: artisanZ,
      groundX: artisanX,
      groundZ: artisanZ,
    }),
    getArtisanRayTargets: () => artisanStation.rayTargets,
    getFeedMillAnchor: () => ({
      x: feedMillX,
      y: feedMillGy + 2.0,
      z: feedMillZ,
      groundX: feedMillX,
      groundZ: feedMillZ,
    }),
    getFeedMillRayTargets: () => feedMill.rayTargets,
    getWellCanAnchor: () => ({
      x: wellCanX,
      y: wellCanGy + 0.92,
      z: wellCanZ,
      groundX: wellCanX,
      groundZ: wellCanZ,
    }),
    getWellCanRayTargets: () => wellCanRayTargets,
    setWellWateringCanVisible: (visible: boolean) => {
      wellWateringCanGroup.visible = visible;
    },
    getFarmPlotRayTargets: () => farmPlotRayTargets,
    getTargetPlotAtPlayer,
    getPlotWorldCenter: (plotId: string) => {
      const slot = plotSlotMap.get(plotId);
      if (!slot) return null;
      return { x: slot.cx, y: slot.gy, z: slot.cz };
    },
    syncFarmPlots,
    syncLivestock,
    isValidNectarBushPos,
    getHiveWorldCenter: () => ({ x: hiveX, y: hiveGy, z: hiveZ }),
    getNectarBushRayTargets: () => nectarBushRayTargets,
    syncNectarBushes,
    getTerrainRayMesh: () => terrainMesh,
    snapTerraformCell,
    getBridgeRayTargets: () => bridgeRayTargets,
    syncTerraforming,
    evaluateValleyNetCatch,
    clampCameraPosition: (camPos: THREE.Vector3, activeGroundY: number) => {
      const minY = Math.max(
        activeGroundY + 0.6,
        getValleyTerrainHeight(camPos.x, camPos.z) + 0.72,
      );
      if (camPos.y < minY) camPos.y = minY;
    },
    update: (elapsed: number, delta: number) => {
      const dt = Math.min(delta, 0.05);
      waterTextures.update(elapsed, dt);
      balloon.update(elapsed);
      beehiveTree.update(elapsed, honeyReadyFlag);
      artisanStation.update(elapsed, artisanActiveFlag);
      feedMill.update(elapsed, feedMillActiveFlag);

      // Animate bees flying between Cây Tổ Ong and active placed Nectar Bushes
      const activeBushes = currentNectarBushes.filter((b) => b.nectarLeft > 0);
      for (let i = 0; i < forageBees.length; i++) {
        const fb = forageBees[i];
        if (activeBushes.length === 0) {
          fb.group.visible = false;
        } else {
          fb.group.visible = true;
          const targetBush = activeBushes[i % activeBushes.length];
          const bGy = getValleyTerrainHeight(targetBush.x, targetBush.z);
          const cycle = (elapsed * 0.24 + fb.phase) % 1;
          const hx = hiveX + 0.35;
          const hy = hiveGy + 1.35;
          const hz = hiveZ - 0.15;
          const bx = targetBush.x + Math.sin(elapsed * 5 + i) * 0.12;
          const by = bGy + 0.56 + Math.sin(elapsed * 8 + i) * 0.06;
          const bz = targetBush.z + Math.cos(elapsed * 4.5 + i) * 0.12;

          let tMove = 0;
          if (cycle < 0.36) {
            tMove = cycle / 0.36;
          } else if (cycle < 0.64) {
            tMove = 1;
          } else {
            tMove = 1 - (cycle - 0.64) / 0.36;
          }
          const smooth = tMove * tMove * (3 - 2 * tMove);
          const arcLift = Math.sin(smooth * Math.PI) * 0.72;
          const fx = THREE.MathUtils.lerp(hx, bx, smooth);
          const fy = THREE.MathUtils.lerp(hy, by, smooth) + arcLift;
          const fz = THREE.MathUtils.lerp(hz, bz, smooth);
          fb.group.position.set(fx, fy, fz);
          if (cycle < 0.36) {
            fb.group.rotation.y = Math.atan2(bx - hx, bz - hz);
          } else if (cycle >= 0.64) {
            fb.group.rotation.y = Math.atan2(hx - bx, hz - bz);
          } else {
            fb.group.rotation.y = elapsed * 2.8 + i;
          }
        }
      }

      // Free-roaming gentle meadow wander AI with pairwise separation & obstacle repulsion
      for (let i = 0; i < roamingAnimals.length; i++) {
        const a = roamingAnimals[i];
        const sick = careSnapshot[a.kind].sick;
        const moveScale = sick ? 0.35 : 1.0;

        if (a.pauseTimer > 0) {
          a.pauseTimer -= dt;
          a.isMoving = false;
          if (a.pauseTimer <= 0) {
            const [tx, tz] = pickMeadowTarget(a.x, a.z, a.radius);
            a.targetX = tx;
            a.targetZ = tz;
          }
        } else {
          let dirX = a.targetX - a.x;
          let dirZ = a.targetZ - a.z;
          const dist = Math.hypot(dirX, dirZ);

          if (dist < 0.24) {
            a.pauseTimer = 1.0 + Math.random() * 1.8;
            a.isMoving = false;
          } else {
            dirX /= dist;
            dirZ /= dist;

            // Strong pairwise separation force so animals NEVER overlap or clump
            let sepX = 0;
            let sepZ = 0;
            for (let j = 0; j < roamingAnimals.length; j++) {
              if (i === j) continue;
              const o = roamingAnimals[j];
              const ox = a.x - o.x;
              const oz = a.z - o.z;
              const d = Math.hypot(ox, oz);
              const minSep = a.radius + o.radius + 0.45;
              if (d < minSep) {
                const push = (minSep - d) / minSep;
                const inv = d > 0.001 ? 1 / d : 1;
                sepX += (ox * inv || Math.cos(i)) * push * 2.2;
                sepZ += (oz * inv || Math.sin(i)) * push * 2.2;
              }
            }

            const steerX = dirX + sepX;
            const steerZ = dirZ + sepZ;
            const desiredYaw = Math.atan2(steerX, steerZ);
            let diff = desiredYaw - a.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            a.yaw += diff * Math.min(1, dt * 4.8);

            const step = Math.min(dist, a.speed * moveScale * dt);
            const nextX = a.x + Math.sin(a.yaw) * step;
            const nextZ = a.z + Math.cos(a.yaw) * step;
            if (isFreeMeadowPoint(nextX, nextZ, a.radius)) {
              a.x = nextX;
              a.z = nextZ;
              a.isMoving = true;
            } else {
              const [tx, tz] = pickMeadowTarget(a.x, a.z, a.radius);
              a.targetX = tx;
              a.targetZ = tz;
              a.pauseTimer = 0.25;
              a.isMoving = false;
            }
          }
        }

        // Gentle immediate separation nudge even when paused so two animals never stand merged
        for (let j = i + 1; j < roamingAnimals.length; j++) {
          const b = roamingAnimals[j];
          const dx = a.x - b.x;
          const dz = a.z - b.z;
          const d = Math.hypot(dx, dz);
          const minSep = a.radius + b.radius + 0.28;
          if (d < minSep) {
            const inv = d > 0.001 ? 1 / d : 1;
            const nudge = (minSep - d) * 0.45;
            const nx = a.x + dx * inv * nudge;
            const nz = a.z + dz * inv * nudge;
            if (isFreeMeadowPoint(nx, nz, a.radius)) {
              a.x = nx;
              a.z = nz;
            }
          }
        }

        a.root.position.set(a.x, getValleyTerrainHeight(a.x, a.z), a.z);
        a.root.rotation.y = a.yaw;
        a.updateRig(elapsed, dt, a.isMoving);
      }

      // Garden Bug spawning (scarce!) & wing flutter on active farm plots
      for (let i = 0; i < gardenBugSlots.length; i++) {
        const b = gardenBugSlots[i];
        if (!b.active) {
          b.cooldown -= dt;
          if (b.cooldown <= 0) {
            if (activeCropBugTargets.length >= 2 && Math.random() < 0.45) {
              const used = new Set(
                gardenBugSlots.filter((s) => s.active).map((s) => s.plotId),
              );
              const avail = activeCropBugTargets.filter((c) => !used.has(c.id));
              if (avail.length > 0) {
                const totalW = avail.reduce((s, c) => s + c.weight, 0);
                let pickR = Math.random() * totalW;
                let chosen = avail[0];
                for (const c of avail) {
                  pickR -= c.weight;
                  if (pickR <= 0) {
                    chosen = c;
                    break;
                  }
                }
                b.def = pickBugForBehavior('fly');
                b.rig = buildBug3DMesh(b.def.id);
                b.rig.group.scale.setScalar(b.def.scale * 1.15);
                b.plotId = chosen.id;
                b.x = chosen.x;
                b.y = chosen.y;
                b.z = chosen.z;
                b.yaw = Math.random() * Math.PI * 2;
                b.active = true;
                b.rig.group.position.set(b.x, b.y, b.z);
                b.rig.group.rotation.y = b.yaw;
                group.add(b.rig.group);
              } else {
                b.cooldown = 12.0;
              }
            } else {
              b.cooldown = 14.0 + Math.random() * 10.0;
            }
          }
        } else if (b.rig) {
          const stillActive = activeCropBugTargets.find((c) => c.id === b.plotId);
          if (!stillActive) {
            b.active = false;
            b.cooldown = 18.0;
            group.remove(b.rig.group);
            disposeObjTree(b.rig.group);
            b.rig = null;
          } else {
            const orbit = elapsed * 1.2 + b.phase;
            b.x = stillActive.x + Math.cos(orbit) * 0.22;
            b.z = stillActive.z + Math.sin(orbit) * 0.22;
            b.y = stillActive.y + Math.sin(elapsed * 3.2 + b.phase) * 0.08;
            b.yaw = -orbit;
            b.rig.group.position.set(b.x, b.y, b.z);
            b.rig.group.rotation.y = b.yaw;
            const flap = Math.sin(elapsed * 16 + b.phase) * 0.62;
            if (b.rig.wingLeftPivot) b.rig.wingLeftPivot.rotation.z = flap;
            if (b.rig.wingRightPivot) b.rig.wingRightPivot.rotation.z = -flap;
          }
        }
      }

      farmerHeadGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.22;
      farmerArmWave.rotation.z = 0.25 + Math.max(0, Math.sin(elapsed * 2.5)) * 0.45;

      if (milkBeacon.visible) {
        milkBeacon.rotation.y = elapsed * 2.2;
        milkBeacon.position.set(
          cow1.root.position.x,
          cow1.root.position.y + 0.92 + Math.sin(elapsed * 3.5) * 0.08,
          cow1.root.position.z,
        );
      }
      if (woolBeacon.visible) {
        woolBeacon.rotation.y = elapsed * 2.2;
        woolBeacon.position.set(
          sheep1.root.position.x,
          sheep1.root.position.y + 0.85 + Math.sin(elapsed * 3.5 + 1) * 0.08,
          sheep1.root.position.z,
        );
      }
      if (coopStatusBeacon.visible) {
        coopStatusBeacon.rotation.y = elapsed * 2.2;
        coopStatusBeacon.position.y = 1.88 + Math.sin(elapsed * 3.5 + 1.5) * 0.08;
      }
      if (honeyBeacon.visible) {
        honeyBeacon.rotation.y = elapsed * 2.2;
        honeyBeacon.position.y = hiveGy + 1.88 + Math.sin(elapsed * 3.5 + 2) * 0.08;
      }
      if (artisanBeacon.visible) {
        artisanBeacon.rotation.y = elapsed * 2.6;
        artisanBeacon.position.y = artisanGy + 1.78 + Math.sin(elapsed * 3.8) * 0.08;
      }
      if (feedMillBeacon.visible) {
        feedMillBeacon.rotation.y = elapsed * 2.6;
        feedMillBeacon.position.y = feedMillGy + 1.75 + Math.sin(elapsed * 3.8 + 0.8) * 0.08;
      }

      for (const sp of smokePuffs) {
        const cycle = (elapsed * 0.28 + sp.offset) % 1;
        sp.mesh.position.y = houseGy + 3.76 + cycle * 1.25;
        sp.mesh.scale.setScalar(0.65 + cycle * 0.85);
      }
      for (const st of steamPuffs) {
        const cycle = (elapsed * 0.55 + st.offset) % 1;
        st.mesh.position.y = houseGy + 1.50 + cycle * 0.62;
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
