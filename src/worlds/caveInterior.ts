import * as THREE from 'three';
import { createLambertMaterial, createToonMaterial } from '../engine/materials';
import { CircleCollider, HarvestNodeHandle } from './islandFloraProps';
import { getSouthCliffFaceZ } from './upperTownPlateau';

export const CAVE_PORTAL_X = -5.6;
export const CAVE_FLOOR_Y = -6.0;
export const CAVE_PORTAL_CLIFF_Z = getSouthCliffFaceZ(CAVE_PORTAL_X, 0);
export const CAVE_STAIR_TOP_Z = CAVE_PORTAL_CLIFF_Z + 0.36;
export const CAVE_STAIR_BOT_Z = CAVE_PORTAL_CLIFF_Z - 6.84;

// Expanded 2x+ Enchanted Cave Wonderland dimensions
export const CAVE_WALK_RX = 23.0;
export const CAVE_WALK_RZ = 21.0;
export const CAVE_CENTER_X = CAVE_PORTAL_X;
export const CAVE_CENTER_Z = CAVE_STAIR_BOT_Z - 19.8;

// Underground glowing fairy fishing pond (West enchanted glade)
export const CAVE_POND_CENTER_X = CAVE_CENTER_X - 9.8;
export const CAVE_POND_CENTER_Z = CAVE_CENTER_Z + 1.4;
export const CAVE_POND_RX = 4.55;
export const CAVE_POND_RZ = 3.45;
export const CAVE_POND_WATER_Y = CAVE_FLOOR_Y + 0.04;

// Cave mining signpost tucked right beside the root corner of the stairs
export const CAVE_SIGN_X = CAVE_PORTAL_X + 1.56;
export const CAVE_SIGN_Z = CAVE_STAIR_BOT_Z - 0.14;

export type CaveStrangePlantSpecies =
  | 'bellflower'
  | 'crystal_fern'
  | 'moon_lotus'
  | 'spore_coral';

export interface CaveStrangePlantSpec {
  id: string;
  species: CaveStrangePlantSpecies;
  name: string;
  x: number;
  y: number;
  z: number;
  scale: number;
  radius: number;
  harvestable: boolean;
}

// Strange glowing fairy-cave flora spots (structured cleanly for future harvesting + cave bug habitats)
export const CAVE_FLORA_SPOTS: CaveStrangePlantSpec[] = [
  // Fairy Pond West & Shore Ring
  { id: 'cave_flora_0', species: 'moon_lotus', name: 'Sen Ánh Trăng', x: CAVE_POND_CENTER_X - 5.1, y: CAVE_FLOOR_Y, z: CAVE_POND_CENTER_Z - 1.4, scale: 1.08, radius: 0.55, harvestable: true },
  { id: 'cave_flora_1', species: 'bellflower', name: 'Chuông Đèn Thần Tiên', x: CAVE_POND_CENTER_X - 4.8, y: CAVE_FLOOR_Y, z: CAVE_POND_CENTER_Z + 2.6, scale: 1.12, radius: 0.45, harvestable: true },
  { id: 'cave_flora_2', species: 'crystal_fern', name: 'Dương Xỉ Pha Lê', x: CAVE_POND_CENTER_X + 0.6, y: CAVE_FLOOR_Y, z: CAVE_POND_CENTER_Z + 4.3, scale: 1.05, radius: 0.48, harvestable: true },
  { id: 'cave_flora_3', species: 'moon_lotus', name: 'Sen Ánh Trăng', x: CAVE_POND_CENTER_X + 4.8, y: CAVE_FLOOR_Y, z: CAVE_POND_CENTER_Z - 2.2, scale: 1.0, radius: 0.52, harvestable: true },
  { id: 'cave_flora_4', species: 'spore_coral', name: 'San Hô Bào Tử', x: CAVE_POND_CENTER_X - 1.6, y: CAVE_FLOOR_Y, z: CAVE_POND_CENTER_Z - 4.4, scale: 1.15, radius: 0.5, harvestable: true },

  // South-West & South-East Enchanted Corners beside Staircase
  { id: 'cave_flora_5', species: 'bellflower', name: 'Chuông Đèn Thần Tiên', x: CAVE_CENTER_X - 7.8, y: CAVE_FLOOR_Y, z: CAVE_STAIR_BOT_Z - 1.2, scale: 1.16, radius: 0.46, harvestable: true },
  { id: 'cave_flora_6', species: 'crystal_fern', name: 'Dương Xỉ Pha Lê', x: CAVE_CENTER_X - 11.4, y: CAVE_FLOOR_Y, z: CAVE_STAIR_BOT_Z - 4.2, scale: 1.1, radius: 0.48, harvestable: true },
  { id: 'cave_flora_7', species: 'spore_coral', name: 'San Hô Bào Tử', x: CAVE_CENTER_X + 7.2, y: CAVE_FLOOR_Y, z: CAVE_STAIR_BOT_Z - 1.4, scale: 1.08, radius: 0.5, harvestable: true },
  { id: 'cave_flora_8', species: 'bellflower', name: 'Chuông Đèn Thần Tiên', x: CAVE_CENTER_X + 11.8, y: CAVE_FLOOR_Y, z: CAVE_STAIR_BOT_Z - 4.6, scale: 1.12, radius: 0.45, harvestable: true },

  // Central Fairy Glade & Stepping Trail
  { id: 'cave_flora_9', species: 'moon_lotus', name: 'Sen Ánh Trăng', x: CAVE_CENTER_X - 2.6, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 6.4, scale: 1.04, radius: 0.52, harvestable: true },
  { id: 'cave_flora_10', species: 'crystal_fern', name: 'Dương Xỉ Pha Lê', x: CAVE_CENTER_X + 3.2, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 5.8, scale: 1.08, radius: 0.48, harvestable: true },
  { id: 'cave_flora_11', species: 'bellflower', name: 'Chuông Đèn Thần Tiên', x: CAVE_CENTER_X - 1.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 2.8, scale: 1.18, radius: 0.46, harvestable: true },
  { id: 'cave_flora_12', species: 'spore_coral', name: 'San Hô Bào Tử', x: CAVE_CENTER_X + 2.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 4.2, scale: 1.14, radius: 0.5, harvestable: true },

  // Deep North Crystal Wonderland Alcoves
  { id: 'cave_flora_13', species: 'bellflower', name: 'Chuông Đèn Thần Tiên', x: CAVE_CENTER_X - 13.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 8.6, scale: 1.2, radius: 0.48, harvestable: true },
  { id: 'cave_flora_14', species: 'moon_lotus', name: 'Sen Ánh Trăng', x: CAVE_CENTER_X - 9.2, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 12.8, scale: 1.12, radius: 0.55, harvestable: true },
  { id: 'cave_flora_15', species: 'crystal_fern', name: 'Dương Xỉ Pha Lê', x: CAVE_CENTER_X - 3.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 14.6, scale: 1.15, radius: 0.5, harvestable: true },
  { id: 'cave_flora_16', species: 'spore_coral', name: 'San Hô Bào Tử', x: CAVE_CENTER_X + 1.6, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 15.8, scale: 1.22, radius: 0.52, harvestable: true },
  { id: 'cave_flora_17', species: 'bellflower', name: 'Chuông Đèn Thần Tiên', x: CAVE_CENTER_X + 7.6, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 13.4, scale: 1.16, radius: 0.48, harvestable: true },
  { id: 'cave_flora_18', species: 'crystal_fern', name: 'Dương Xỉ Pha Lê', x: CAVE_CENTER_X + 12.6, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 9.8, scale: 1.14, radius: 0.48, harvestable: true },

  // East Luminous Mineral Meadow
  { id: 'cave_flora_19', species: 'moon_lotus', name: 'Sen Ánh Trăng', x: CAVE_CENTER_X + 9.4, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 2.4, scale: 1.1, radius: 0.54, harvestable: true },
  { id: 'cave_flora_20', species: 'spore_coral', name: 'San Hô Bào Tử', x: CAVE_CENTER_X + 14.2, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 1.8, scale: 1.18, radius: 0.52, harvestable: true },
  { id: 'cave_flora_21', species: 'bellflower', name: 'Chuông Đèn Thần Tiên', x: CAVE_CENTER_X + 10.6, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 6.8, scale: 1.1, radius: 0.46, harvestable: true },
  { id: 'cave_flora_22', species: 'crystal_fern', name: 'Dương Xỉ Pha Lê', x: CAVE_CENTER_X + 15.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 4.8, scale: 1.08, radius: 0.48, harvestable: true },
  { id: 'cave_flora_23', species: 'spore_coral', name: 'San Hô Bào Tử', x: CAVE_CENTER_X - 16.4, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 3.6, scale: 1.12, radius: 0.5, harvestable: true },
];

// 11 Rich Craggy Cave Ore Boulders spaced widely across the 2x Wonderland cavern
export const CAVE_ORE_BOULDER_SPECS: [number, number, number][] = [
  [CAVE_CENTER_X - 15.6, CAVE_CENTER_Z - 6.8, 1.08],
  [CAVE_CENTER_X - 11.4, CAVE_CENTER_Z - 14.2, 1.14],
  [CAVE_CENTER_X - 4.6, CAVE_CENTER_Z - 16.4, 1.1],
  [CAVE_CENTER_X + 2.8, CAVE_CENTER_Z - 16.6, 1.16],
  [CAVE_CENTER_X + 10.4, CAVE_CENTER_Z - 13.8, 1.12],
  [CAVE_CENTER_X + 15.8, CAVE_CENTER_Z - 8.2, 1.15],
  [CAVE_CENTER_X + 16.8, CAVE_CENTER_Z - 1.2, 1.08],
  [CAVE_CENTER_X + 14.8, CAVE_CENTER_Z + 6.4, 1.1],
  [CAVE_CENTER_X + 8.8, CAVE_CENTER_Z + 11.4, 1.05],
  [CAVE_CENTER_X + 6.2, CAVE_CENTER_Z - 4.8, 1.04],
  [CAVE_CENTER_X - 5.2, CAVE_CENTER_Z - 7.8, 1.06],
];

export interface CavePondInfo {
  centerX: number;
  centerZ: number;
  rx: number;
  rz: number;
  waterY: number;
}

export interface CaveSystem {
  /** Mounted inside exteriorGroup (disappears when player enters cave map). */
  portalGroup: THREE.Group;
  /** Hidden standalone cavern map (visible ONLY when player steps inside cave). */
  cavernGroup: THREE.Group;
  portalX: number;
  portalZ: number;
  transitionZ: number;
  exitZ: number;
  cavernCenterX: number;
  cavernCenterZ: number;
  harvestNodes: HarvestNodeHandle[];
  signAnchor: THREE.Vector3;
  signRayTargets: THREE.Object3D[];
  pondInfo: CavePondInfo;
  getGroundHeight: (x: number, z: number) => number;
  resolveCollision: (
    x: number,
    z: number,
    actorRadius?: number,
  ) => { x: number; z: number };
  clampCameraPosition: (camPos: THREE.Vector3) => void;
  setLightsEnabled: (enabled: boolean) => void;
  update: (elapsed: number, delta: number, inCave: boolean) => void;
  dispose: () => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
}

// Module-scope reusable scratch objects for zero-GC runtime animation
const _moteMat4 = new THREE.Matrix4();
const _motePos = new THREE.Vector3();
const _moteQuat = new THREE.Quaternion();
const _moteScale = new THREE.Vector3();
const _moteEuler = new THREE.Euler();

/**
 * Builds:
 * 1) Exterior Natural Stacked-Boulder Cave Mouth with draping vines, moss,
 *    multi-petal flowers, animated songbird, and shaded rocky threshold.
 * 2) Expanded 2x+ Enchanted Cave Wonderland ("Vùng Đất Thần Tiên Hang Động"):
 *    - Clean wall-integrated staircase doorway (no oversized pedestal cylinder or 3 boulders)
 *    - 4 sparse delicate ceiling-hung lanterns + strictly 2 pooled PointLights for mobile FPS
 *    - Multi-lobe vaulted cavern dome with crystal groves, stalactites, & glowing moss glades
 *    - Enlarged bioluminescent Fairy Pond with lotus pads
 *    - 4 distinct instanced strange underground plant species + glowing cave grasses
 *    - 11 craggy ore boulders with gold & diamond accents + stair-root mining signpost
 */
export function createCaveSystem(
  portalCliffZ: number,
  getLowerTerrainY: (x: number, z: number) => number,
  exteriorColliders: CircleCollider[],
): CaveSystem {
  const portalGroup = new THREE.Group();
  const cavernGroup = new THREE.Group();
  cavernGroup.visible = false;

  const portalBaseY = getLowerTerrainY(CAVE_PORTAL_X, portalCliffZ + 0.55);
  const transitionZ = portalCliffZ + 0.14;
  const exitZ = portalCliffZ + 0.42;

  // Descending staircase geometry (18 wild stone steps)
  const stepCount = 18;
  const stairTopZ = portalCliffZ + 0.36;
  const stairBotZ = portalCliffZ - 6.84;
  const stepRise = (portalBaseY - CAVE_FLOOR_Y) / stepCount;
  const stepDepth = (stairTopZ - stairBotZ) / stepCount;
  const stairWalkHalfW = 1.18;

  // Expanded 2x+ Enchanted Cavern Dimensions
  const cavCenterX = CAVE_CENTER_X;
  const cavCenterZ = CAVE_CENTER_Z;
  const cavWalkRx = CAVE_WALK_RX;
  const cavWalkRz = CAVE_WALK_RZ;
  const cavCeilingY = 12.2; // 18.2m ceiling above floor for completely open camera rotation

  // Materials (Toon & Lambert for optimal old Android & iPad GPU perf)
  const extBoulderMatA = createToonMaterial('#767C85');
  const extBoulderMatB = createToonMaterial('#636973');
  const extBoulderMatC = createToonMaterial('#82878F');
  const extBoulderEarth = createToonMaterial('#6D675F');
  const extMossMatA = createToonMaterial('#5AA848');
  const extMossMatB = createToonMaterial('#4B923D');
  const vineStemMat = createToonMaterial('#3F7B36');
  const vineLeafMat = createToonMaterial('#67BA4D');

  const stepStoneMatA = createLambertMaterial('#8A919E');
  const stepStoneMatB = createLambertMaterial('#767E8B');
  const stepStoneMatC = createLambertMaterial('#959CA7');
  const cavFloorMat = createLambertMaterial('#485066');
  const cavWallMat = createLambertMaterial('#FFFFFF', {
    vertexColors: true,
  });
  const ironMat = createLambertMaterial('#2D3138');
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: '#FFF0B8' });
  const lanternRimMat = createLambertMaterial('#96663B');
  const crystalCyanMat = createLambertMaterial('#7CE3F5', {
    emissive: '#1D6B82',
    emissiveIntensity: 0.52,
  });
  const crystalAmethystMat = createLambertMaterial('#C084FC', {
    emissive: '#6B21A8',
    emissiveIntensity: 0.48,
  });
  const crystalMintMat = createLambertMaterial('#6EE7B7', {
    emissive: '#047857',
    emissiveIntensity: 0.46,
  });

  // ---------------------------------------------------------------------------
  // 1. EXTERIOR NATURAL STACKED-BOULDER CAVE MOUTH (CLEAN SHADED ALCOVE)
  // ---------------------------------------------------------------------------
  const archRoot = new THREE.Group();
  archRoot.position.set(CAVE_PORTAL_X, portalBaseY, portalCliffZ + 0.32);

  const alcoveShadowMat = new THREE.MeshBasicMaterial({ color: '#0A0D14' });
  const alcoveStoneMat = createLambertMaterial('#3A404E');
  const alcoveBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 2.35, 0.14),
    alcoveShadowMat,
  );
  alcoveBack.position.set(0, 1.15, -0.22);
  const alcoveLeftWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 2.35, 0.72),
    alcoveStoneMat,
  );
  alcoveLeftWall.position.set(-1.02, 1.15, 0.08);
  const alcoveRightWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 2.35, 0.72),
    alcoveStoneMat,
  );
  alcoveRightWall.position.set(1.02, 1.15, 0.08);
  const alcoveRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.32, 0.76),
    alcoveStoneMat,
  );
  alcoveRoof.position.set(0, 2.32, 0.06);
  archRoot.add(alcoveBack, alcoveLeftWall, alcoveRightWall, alcoveRoof);

  const mouthBulb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.055, 0.14, 7),
    lanternGlowMat,
  );
  mouthBulb.position.set(0.68, 1.68, 0.14);
  const mouthCap = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.08, 7), ironMat);
  mouthCap.position.set(0.68, 1.77, 0.14);
  const mouthArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.04), ironMat);
  mouthArm.position.set(0.8, 1.81, 0.14);
  archRoot.add(mouthBulb, mouthCap, mouthArm);

  const addBoulder = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    rx: number,
    ry: number,
    rz: number,
    mat: THREE.Material,
  ) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), mat);
    m.scale.set(sx, sy, sz);
    m.rotation.set(rx, ry, rz);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  addBoulder(archRoot, -1.48, 0.56, 0.22, 1.38, 1.05, 1.28, 0.2, 0.5, -0.1, extBoulderMatB);
  addBoulder(archRoot, -1.14, 0.34, 0.48, 0.92, 0.72, 0.88, -0.1, 1.1, 0.2, extBoulderMatA);
  addBoulder(archRoot, -1.42, 1.38, 0.14, 1.22, 1.02, 1.18, 0.3, -0.4, 0.18, extBoulderMatA);
  addBoulder(archRoot, -1.12, 1.98, 0.26, 1.06, 0.85, 0.98, -0.2, 0.7, -0.25, extBoulderMatC);
  addBoulder(archRoot, -2.12, 0.42, -0.06, 1.18, 0.84, 1.05, 0.15, 0.8, 0.12, extBoulderEarth);

  addBoulder(archRoot, 1.5, 0.58, 0.24, 1.42, 1.08, 1.28, -0.15, -0.6, 0.12, extBoulderMatB);
  addBoulder(archRoot, 1.16, 0.32, 0.46, 0.88, 0.68, 0.84, 0.2, 0.4, -0.18, extBoulderMatC);
  addBoulder(archRoot, 1.4, 1.42, 0.16, 1.25, 1.04, 1.16, -0.25, 0.9, -0.14, extBoulderMatA);
  addBoulder(archRoot, 1.1, 2.04, 0.28, 1.08, 0.88, 0.98, 0.18, -0.3, 0.24, extBoulderMatB);
  addBoulder(archRoot, 2.14, 0.44, -0.04, 1.14, 0.82, 1.02, -0.1, -0.9, -0.1, extBoulderEarth);

  addBoulder(archRoot, -0.64, 2.46, 0.22, 1.12, 0.78, 1.08, 0.12, 0.35, -0.28, extBoulderMatB);
  addBoulder(archRoot, 0.04, 2.66, 0.26, 1.28, 0.84, 1.14, -0.14, 0.85, 0.08, extBoulderMatA);
  addBoulder(archRoot, 0.72, 2.44, 0.24, 1.14, 0.78, 1.06, 0.2, -0.45, 0.26, extBoulderMatC);
  addBoulder(archRoot, -0.32, 2.94, 0.0, 1.18, 0.68, 0.98, 0.1, 1.2, -0.08, extBoulderEarth);
  addBoulder(archRoot, 0.44, 2.88, 0.02, 1.06, 0.65, 0.96, -0.12, -0.7, 0.15, extBoulderMatB);

  const stepPadSpecs: [number, number, number, number, number, number][] = [
    [-0.42, 0.02, 0.62, 0.78, 0.09, 0.56],
    [0.36, 0.01, 0.68, 0.7, 0.08, 0.5],
    [0.02, 0.02, 0.3, 1.05, 0.09, 0.52],
  ];
  for (const [sx, sy, sz, w, h, d] of stepPadSpecs) {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.55, w * 0.62, h, 7),
      extBoulderMatC,
    );
    pad.scale.set(1, 1, d / w);
    pad.position.set(sx, sy, sz);
    pad.rotation.y = sx * 0.7;
    archRoot.add(pad);
  }

  for (const side of [-1, 1]) {
    exteriorColliders.push({
      x: CAVE_PORTAL_X + side * 1.48,
      z: portalCliffZ + 0.45,
      radius: 0.66,
    });
  }

  const mossCaps: [number, number, number, number, number, number][] = [
    [-1.46, 1.88, 0.2, 0.85, 0.34, 0.78],
    [-0.68, 2.86, 0.24, 0.88, 0.34, 0.82],
    [0.06, 3.08, 0.26, 1.05, 0.38, 0.88],
    [0.78, 2.82, 0.26, 0.86, 0.34, 0.8],
    [1.46, 1.92, 0.22, 0.82, 0.34, 0.76],
    [-1.7, 0.98, 0.28, 0.68, 0.28, 0.62],
    [1.74, 1.02, 0.28, 0.65, 0.28, 0.6],
  ];
  for (let i = 0; i < mossCaps.length; i++) {
    const [mx, my, mz, msx, msy, msz] = mossCaps[i];
    const moss = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.52),
      i % 2 === 0 ? extMossMatA : extMossMatB,
    );
    moss.scale.set(msx, msy, msz);
    moss.position.set(mx, my, mz);
    archRoot.add(moss);
  }

  const vineCurves: THREE.CatmullRomCurve3[] = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.75, 2.95, 0.44),
      new THREE.Vector3(-1.12, 2.48, 0.68),
      new THREE.Vector3(-1.32, 1.88, 0.76),
      new THREE.Vector3(-1.26, 1.24, 0.7),
      new THREE.Vector3(-1.38, 0.72, 0.64),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.45, 3.05, 0.46),
      new THREE.Vector3(0.08, 2.75, 0.78),
      new THREE.Vector3(-0.32, 2.38, 0.86),
      new THREE.Vector3(-0.48, 2.02, 0.84),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.95, 2.78, 0.54),
      new THREE.Vector3(1.22, 2.22, 0.77),
      new THREE.Vector3(1.18, 1.56, 0.78),
      new THREE.Vector3(1.32, 0.94, 0.68),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32, 2.66, 0.76),
      new THREE.Vector3(0.48, 2.25, 0.86),
      new THREE.Vector3(0.42, 1.92, 0.84),
    ]),
  ];

  const leafGeo = new THREE.ConeGeometry(0.085, 0.18, 4);
  leafGeo.scale(1.1, 1.0, 0.34);

  for (const curve of vineCurves) {
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 14, 0.032, 5, false),
      vineStemMat,
    );
    archRoot.add(tube);

    const leafCount = 7;
    for (let i = 1; i <= leafCount; i++) {
      const t = i / (leafCount + 0.6);
      const pt = curve.getPoint(t);
      const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? vineLeafMat : extMossMatA);
      const sideSign = i % 2 === 0 ? 1 : -1;
      leaf.position.set(pt.x + sideSign * 0.055, pt.y - 0.02, pt.z + 0.03);
      leaf.rotation.set(0.55, sideSign * 0.45, sideSign * 1.15);
      archRoot.add(leaf);
    }
  }

  const petalBaseGeo = new THREE.SphereGeometry(0.055, 7, 5);
  petalBaseGeo.scale(0.85, 0.35, 1.45);
  const stamenGeo = new THREE.SphereGeometry(0.034, 7, 6);
  const calyxLeafGeo = new THREE.ConeGeometry(0.045, 0.11, 4);
  calyxLeafGeo.scale(1.0, 1.0, 0.32);

  const flowerPalettes = [
    createToonMaterial('#FFD0DF'),
    createToonMaterial('#DFC7FF'),
    createToonMaterial('#FFF0A6'),
    createToonMaterial('#FFB7B2'),
  ];
  const stamenMat = createToonMaterial('#F7B52C');

  const addDetailedFlower = (
    x: number,
    y: number,
    z: number,
    rotX: number,
    rotY: number,
    rotZ: number,
    paletteIdx: number,
    scale = 1,
  ) => {
    const fGrp = new THREE.Group();
    fGrp.position.set(x, y, z);
    fGrp.rotation.set(rotX, rotY, rotZ);
    fGrp.scale.setScalar(scale);

    for (const s of [-1, 1]) {
      const bl = new THREE.Mesh(calyxLeafGeo, vineLeafMat);
      bl.position.set(s * 0.055, -0.01, -0.01);
      bl.rotation.set(0.3, s * 0.4, s * 1.15);
      fGrp.add(bl);
    }
    const pMat = flowerPalettes[paletteIdx % flowerPalettes.length];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(petalBaseGeo, pMat);
      petal.position.set(Math.sin(a) * 0.068, 0.012, Math.cos(a) * 0.068);
      petal.rotation.set(0.18, a, 0);
      fGrp.add(petal);
    }
    const center = new THREE.Mesh(stamenGeo, stamenMat);
    center.position.set(0, 0.028, 0);
    fGrp.add(center);

    archRoot.add(fGrp);
  };

  addDetailedFlower(-1.28, 2.02, 0.76, 1.1, -0.3, 0, 0, 1.12);
  addDetailedFlower(-1.26, 1.46, 0.8, 1.25, -0.15, 0.2, 2, 0.96);
  addDetailedFlower(-1.42, 0.88, 0.68, 1.15, -0.4, -0.1, 1, 1.05);
  addDetailedFlower(-0.34, 2.52, 0.84, 1.28, 0.05, 0, 1, 1.16);
  addDetailedFlower(0.08, 2.86, 0.78, 1.08, 0.1, 0, 0, 1.18);
  addDetailedFlower(0.46, 2.18, 0.86, 1.32, 0.12, 0, 3, 1.02);
  addDetailedFlower(1.2, 2.16, 0.8, 1.18, 0.3, 0, 2, 1.1);
  addDetailedFlower(1.24, 1.38, 0.8, 1.2, 0.25, 0, 0, 0.98);
  addDetailedFlower(-1.02, 2.88, 0.48, 0.65, -0.25, 0, 3, 0.95);
  addDetailedFlower(1.06, 2.66, 0.66, 0.92, 0.22, 0, 1, 1.0);

  const birdRoot = new THREE.Group();
  birdRoot.position.set(0.86, 3.02, 0.44);
  birdRoot.rotation.y = -0.35;

  const birdBlueMat = createToonMaterial('#6EC1E4');
  const birdWingMat = createToonMaterial('#4B96BC');
  const birdBellyMat = createToonMaterial('#FFF0D6');
  const birdBeakMat = createToonMaterial('#F49B38');
  const birdEyeMat = createToonMaterial('#1B2028');
  const birdGlintMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const birdLegMat = createToonMaterial('#D9873E');

  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.011, 0.11, 5), birdLegMat);
    leg.position.set(s * 0.055, 0.055, 0.02);
    const toeF = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.055), birdLegMat);
    toeF.position.set(s * 0.055, 0.008, 0.04);
    birdRoot.add(leg, toeF);
  }
  const birdBody = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), birdBlueMat);
  birdBody.scale.set(0.95, 0.88, 1.18);
  birdBody.position.set(0, 0.19, 0);
  const birdBelly = new THREE.Mesh(new THREE.SphereGeometry(0.118, 9, 7), birdBellyMat);
  birdBelly.scale.set(0.85, 0.82, 0.92);
  birdBelly.position.set(0, 0.165, 0.055);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 6), birdWingMat);
    wing.scale.set(0.36, 0.65, 1.12);
    wing.position.set(s * 0.128, 0.19, -0.02);
    wing.rotation.set(-0.22, s * 0.12, -s * 0.15);
    birdRoot.add(wing);
  }
  const birdTail = new THREE.Group();
  birdTail.position.set(0, 0.19, -0.14);
  const tailMain = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.18), birdWingMat);
  tailMain.position.set(0, 0.03, -0.07);
  tailMain.rotation.x = 0.38;
  birdTail.add(tailMain);

  const birdHead = new THREE.Group();
  birdHead.position.set(0, 0.31, 0.095);
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.102, 10, 8), birdBlueMat);
  const crownTuft = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 5), birdWingMat);
  crownTuft.position.set(0, 0.105, -0.015);
  crownTuft.rotation.x = -0.35;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.072, 6), birdBeakMat);
  beak.rotation.x = Math.PI * 0.5;
  beak.position.set(0, -0.005, 0.115);
  birdHead.add(headSphere, crownTuft, beak);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.021, 7, 6), birdEyeMat);
    eye.position.set(s * 0.068, 0.022, 0.068);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 5, 5), birdGlintMat);
    glint.position.set(s * 0.072, 0.031, 0.084);
    birdHead.add(eye, glint);
  }

  birdRoot.add(birdBody, birdBelly, birdTail, birdHead);
  archRoot.add(birdRoot);
  portalGroup.add(archRoot);

  // ---------------------------------------------------------------------------
  // 2. POOLED LIGHTING (STRICTLY 2 POINT LIGHTS FOR LEGACY MOBILE & IPAD FPS)
  // ---------------------------------------------------------------------------
  const stairLight = new THREE.PointLight('#FFCD7A', 0, 56, 0.45);
  stairLight.position.set(CAVE_PORTAL_X, 2.2, portalCliffZ - 3.6);
  const cavernLight = new THREE.PointLight('#E6D9FF', 0, 96, 0.36);
  cavernLight.position.set(cavCenterX, 5.4, cavCenterZ);
  cavernGroup.add(stairLight, cavernLight);

  // ---------------------------------------------------------------------------
  // 3. ORGANIC SCULPTED ENCHANTED CAVERN SHELL (2X EXPANDED FAIRYLAND DOME)
  // ---------------------------------------------------------------------------
  const segs = 28;
  const wallRings = 8;
  const shellRx = cavWalkRx + 2.8;
  const shellRz = cavWalkRz + 5.2;
  const shellCenterZ = cavCenterZ + 3.2; // wraps behind stair top cleanly without blocking cam
  const shellPositions: number[] = [];
  const shellColors: number[] = [];
  const shellIndices: number[] = [];

  const cCavBase = new THREE.Color('#3C4663');
  const cCavMid = new THREE.Color('#4B4E75');
  const cCavHigh = new THREE.Color('#2E3754');
  const cCavPeak = new THREE.Color('#1E243B');
  const tmpC = new THREE.Color();

  const getCaveWallScale = (angle: number, fracY: number) => {
    const waveA = Math.sin(angle * 3 + 0.7) * 0.085;
    const waveB = Math.cos(angle * 5 - 1.1) * 0.055;
    const strata = Math.sin(fracY * Math.PI * 3.0 + angle * 2.0) * 0.04;
    const domeCurve = Math.sqrt(Math.max(0.06, 1 - Math.pow(fracY, 1.72)));
    return (0.99 + waveA + waveB + strata) * domeCurve;
  };

  const getCeilingYAt = (px: number, pz: number): number => {
    const nx = (px - cavCenterX) / shellRx;
    const nz = (pz - shellCenterZ) / shellRz;
    const rFrac = Math.min(0.95, Math.hypot(nx, nz));
    const domeHeightFactor = Math.sqrt(Math.max(0.08, 1 - Math.pow(rFrac, 2.0)));
    return THREE.MathUtils.lerp(CAVE_FLOOR_Y + 3.5, cavCeilingY + 1.1, domeHeightFactor);
  };

  for (let r = 0; r < wallRings; r++) {
    const fracY = r / (wallRings - 1);
    const ringY = THREE.MathUtils.lerp(CAVE_FLOOR_Y - 0.5, cavCeilingY, Math.pow(fracY, 0.76));
    for (let s = 0; s < segs; s++) {
      const angle = (s / segs) * Math.PI * 2;
      const scale = getCaveWallScale(angle, fracY * 0.92);
      const px = cavCenterX + Math.cos(angle) * shellRx * scale;
      const pz = shellCenterZ + Math.sin(angle) * shellRz * scale;
      shellPositions.push(px, ringY, pz);

      const tintNoise = 0.5 + 0.5 * Math.sin(angle * 7 + r * 1.4);
      tmpC.copy(cCavBase).lerp(cCavMid, tintNoise);
      if (fracY > 0.42) {
        tmpC.lerp(cCavHigh, smoothstep(0.42, 0.82, fracY));
      }
      if (fracY > 0.78) {
        tmpC.lerp(cCavPeak, smoothstep(0.78, 1.0, fracY));
      }
      shellColors.push(tmpC.r, tmpC.g, tmpC.b);
    }
  }

  const domeApexIdx = shellPositions.length / 3;
  shellPositions.push(cavCenterX, cavCeilingY + 1.8, shellCenterZ);
  shellColors.push(cCavPeak.r, cCavPeak.g, cCavPeak.b);

  for (let r = 0; r < wallRings - 1; r++) {
    const rowA = r * segs;
    const rowB = (r + 1) * segs;
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      const a = rowA + s;
      const b = rowA + next;
      const c = rowB + s;
      const d = rowB + next;
      shellIndices.push(a, d, b, a, c, d);
    }
  }
  const topRow = (wallRings - 1) * segs;
  for (let s = 0; s < segs; s++) {
    const next = (s + 1) % segs;
    shellIndices.push(topRow + s, domeApexIdx, topRow + next);
  }

  const rawShellGeo = new THREE.BufferGeometry();
  rawShellGeo.setAttribute('position', new THREE.Float32BufferAttribute(shellPositions, 3));
  rawShellGeo.setAttribute('color', new THREE.Float32BufferAttribute(shellColors, 3));
  rawShellGeo.setIndex(shellIndices);
  const shellGeo = rawShellGeo.toNonIndexed();
  rawShellGeo.dispose();
  shellGeo.computeVertexNormals();
  cavernGroup.add(new THREE.Mesh(shellGeo, cavWallMat));

  // Main cavern floor disc + enchanted moss/mineral glade carpets (staggered Y to avoid Z-fighting)
  const floorDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(shellRx * 1.06, shellRx * 1.08, 0.8, 28),
    cavFloorMat,
  );
  floorDisc.scale.set(1, 1, shellRz / shellRx);
  floorDisc.position.set(cavCenterX, CAVE_FLOOR_Y - 0.4, shellCenterZ);
  cavernGroup.add(floorDisc);

  const gladeSpecs: { x: number; z: number; rx: number; rz: number; rot: number; yOff: number; color: string }[] = [
    { x: CAVE_POND_CENTER_X + 0.5, z: CAVE_POND_CENTER_Z, rx: 8.6, rz: 6.8, rot: 0.2, yOff: 0.012, color: '#24585A' },
    { x: cavCenterX - 3.2, z: cavCenterZ - 11.8, rx: 10.4, rz: 6.8, rot: -0.25, yOff: 0.016, color: '#285C53' },
    { x: cavCenterX + 10.6, z: cavCenterZ - 2.4, rx: 8.2, rz: 9.2, rot: 0.42, yOff: 0.02, color: '#334E68' },
    { x: cavCenterX - 9.2, z: CAVE_STAIR_BOT_Z - 3.6, rx: 5.4, rz: 4.2, rot: -0.35, yOff: 0.024, color: '#2A5B52' },
    { x: cavCenterX + 9.2, z: CAVE_STAIR_BOT_Z - 3.8, rx: 5.8, rz: 4.4, rot: 0.3, yOff: 0.026, color: '#2F5266' },
  ];
  const gladeCircleGeo = new THREE.CircleGeometry(1, 20);
  for (const g of gladeSpecs) {
    const disc = new THREE.Mesh(gladeCircleGeo, createLambertMaterial(g.color));
    disc.rotation.x = -Math.PI * 0.5;
    disc.rotation.z = g.rot;
    disc.scale.set(g.rx, g.rz, 1);
    disc.position.set(g.x, CAVE_FLOOR_Y + g.yOff, g.z);
    cavernGroup.add(disc);
  }

  // ---------------------------------------------------------------------------
  // 4. HANGING CEILING LANTERNS (4 SPARSE WARM LANTERNS, ZERO POST PILLARS!)
  // ---------------------------------------------------------------------------
  const lanternFlames: THREE.Mesh[] = [];
  const buildHangingLantern = (x: number, z: number, targetY: number) => {
    const ceilY = getCeilingYAt(x, z);
    const hangLen = Math.max(1.2, ceilY - targetY);
    const lGrp = new THREE.Group();
    lGrp.position.set(x, ceilY, z);

    const anchorCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.35, 6), ironMat);
    anchorCap.rotation.x = Math.PI;
    anchorCap.position.y = -0.14;

    const chainRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, hangLen, 5),
      ironMat,
    );
    chainRod.position.y = -hangLen * 0.5;

    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 8), ironMat);
    hood.position.y = -hangLen - 0.06;

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.28, 8),
      lanternGlowMat,
    );
    glass.position.y = -hangLen - 0.22;

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.12, 0.07, 8),
      lanternRimMat,
    );
    rim.position.y = -hangLen - 0.38;

    lGrp.add(anchorCap, chainRod, hood, glass, rim);
    cavernGroup.add(lGrp);
    lanternFlames.push(glass);
  };

  buildHangingLantern(CAVE_PORTAL_X - 1.55, stairBotZ + 2.2, CAVE_FLOOR_Y + 4.4);
  buildHangingLantern(CAVE_POND_CENTER_X + 3.6, CAVE_POND_CENTER_Z + 1.8, CAVE_FLOOR_Y + 4.3);
  buildHangingLantern(cavCenterX + 3.2, cavCenterZ - 1.2, CAVE_FLOOR_Y + 4.6);
  buildHangingLantern(cavCenterX - 2.4, cavCenterZ - 12.2, CAVE_FLOOR_Y + 4.5);

  // ---------------------------------------------------------------------------
  // 5. PERIMETER ROCK LEDGES, INSTANCED STALACTITES & MULTI-HUED CRYSTALS
  // ---------------------------------------------------------------------------
  const rockMatA = createLambertMaterial('#464E63');
  const rockMatB = createLambertMaterial('#525B73');
  const boulderClusterGeo = new THREE.DodecahedronGeometry(1.0, 0);

  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2 + 0.14;
    if (Math.sin(angle) > 0.78) continue;

    const scaleAtAngle = getCaveWallScale(angle, 0);
    const rx = cavCenterX + Math.cos(angle) * shellRx * scaleAtAngle * 0.96;
    const rz = shellCenterZ + Math.sin(angle) * shellRz * scaleAtAngle * 0.96;
    const h = 3.2 + (i % 4) * 1.25;

    const ledgeRock = new THREE.Mesh(boulderClusterGeo, i % 2 === 0 ? rockMatA : rockMatB);
    ledgeRock.scale.set(2.1 + (i % 2) * 0.65, h * 0.58, 1.9 + ((i + 1) % 2) * 0.5);
    ledgeRock.rotation.set((i % 3) * 0.16, angle + 0.5, ((i + 1) % 3) * 0.12);
    ledgeRock.position.set(rx, CAVE_FLOOR_Y + h * 0.42, rz);
    cavernGroup.add(ledgeRock);
  }

  // Instanced Ceiling Stalactites (1 draw call for 20 stalactites)
  const stalactiteGeo = new THREE.ConeGeometry(0.45, 2.5, 5);
  const stalactiteInst = new THREE.InstancedMesh(stalactiteGeo, rockMatA, 20);
  const randStal = seededRand(4041);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + randStal() * 0.2;
    const distFrac = 0.28 + (i % 4) * 0.16;
    const sx = cavCenterX + Math.cos(a) * shellRx * distFrac;
    const sz = shellCenterZ + Math.sin(a) * shellRz * distFrac;
    const cy = getCeilingYAt(sx, sz);
    const sc = 0.72 + randStal() * 0.65;
    _motePos.set(sx, cy - 0.65 * sc, sz);
    _moteEuler.set(Math.PI + (randStal() - 0.5) * 0.12, randStal() * Math.PI, (randStal() - 0.5) * 0.12);
    _moteQuat.setFromEuler(_moteEuler);
    _moteScale.set(sc * 0.95, sc * 1.15, sc * 0.95);
    _moteMat4.compose(_motePos, _moteQuat, _moteScale);
    stalactiteInst.setMatrixAt(i, _moteMat4);
  }
  stalactiteInst.instanceMatrix.needsUpdate = true;
  stalactiteInst.computeBoundingSphere();
  cavernGroup.add(stalactiteInst);

  // Instanced Luminous Crystal Groves around perimeter (3 draw calls total!)
  const crystalGeo = new THREE.ConeGeometry(0.26, 1.32, 5);
  const crystalClusters = [
    { mat: crystalCyanMat, count: 36, seed: 101 },
    { mat: crystalAmethystMat, count: 28, seed: 202 },
    { mat: crystalMintMat, count: 24, seed: 303 },
  ];
  for (let b = 0; b < crystalClusters.length; b++) {
    const cfg = crystalClusters[b];
    const rng = seededRand(cfg.seed);
    const inst = new THREE.InstancedMesh(crystalGeo, cfg.mat, cfg.count);
    let idx = 0;
    const groupCount = Math.floor(cfg.count / 3);
    for (let g = 0; g < groupCount; g++) {
      const ang = ((g + b * 0.33) / groupCount) * Math.PI * 2 + 0.2;
      if (Math.sin(ang) > 0.75) {
        // Redirect south stair gap crystals to scenic NE/NW/W corners
        const altAng = ang + Math.PI;
        const wScale = getCaveWallScale(altAng, 0);
        const cx = cavCenterX + Math.cos(altAng) * shellRx * wScale * 0.87;
        const cz = shellCenterZ + Math.sin(altAng) * shellRz * wScale * 0.87;
        for (let k = 0; k < 3; k++) {
          const sc = 0.72 + rng() * 0.75;
          _motePos.set(cx + (k - 1) * 0.34, CAVE_FLOOR_Y + sc * 0.55, cz + (rng() - 0.5) * 0.35);
          _moteEuler.set((rng() - 0.5) * 0.4, rng() * Math.PI, (k - 1) * 0.28);
          _moteQuat.setFromEuler(_moteEuler);
          _moteScale.set(sc * 0.85, sc * 1.15, sc * 0.85);
          _moteMat4.compose(_motePos, _moteQuat, _moteScale);
          inst.setMatrixAt(idx++, _moteMat4);
        }
        continue;
      }
      const wScale = getCaveWallScale(ang, 0);
      const cx = cavCenterX + Math.cos(ang) * shellRx * wScale * 0.88;
      const cz = shellCenterZ + Math.sin(ang) * shellRz * wScale * 0.88;
      for (let k = 0; k < 3; k++) {
        const sc = 0.75 + rng() * 0.85;
        _motePos.set(cx + (k - 1) * 0.36, CAVE_FLOOR_Y + sc * 0.55, cz + (rng() - 0.5) * 0.4);
        _moteEuler.set((rng() - 0.5) * 0.42, rng() * Math.PI, (k - 1) * 0.3);
        _moteQuat.setFromEuler(_moteEuler);
        _moteScale.set(sc * 0.88, sc * 1.2, sc * 0.88);
        _moteMat4.compose(_motePos, _moteQuat, _moteScale);
        inst.setMatrixAt(idx++, _moteMat4);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    cavernGroup.add(inst);
  }

  // ---------------------------------------------------------------------------
  // 6. CLEAN WALL-INTEGRATED EXIT DOORWAY & WILD STONE STAIRS (NO GIANT PEDESTAL/3 ROCKS!)
  // ---------------------------------------------------------------------------
  const exitArchY = portalBaseY;
  const exitArchZ = stairTopZ + 0.56;

  // Sleek recessed stone doorway piers flush against the stair top width (zero oversized cylinder or 3 rocks)
  const portalStoneMat = createLambertMaterial('#363D4F');
  const portalLintelMat = createLambertMaterial('#464E63');
  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.38, 0.76), portalStoneMat);
  leftJamb.position.set(CAVE_PORTAL_X - 1.24, exitArchY + 1.18, exitArchZ - 0.12);
  const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.38, 0.76), portalStoneMat);
  rightJamb.position.set(CAVE_PORTAL_X + 1.24, exitArchY + 1.18, exitArchZ - 0.12);
  const topLintel = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.34, 0.82), portalLintelMat);
  topLintel.position.set(CAVE_PORTAL_X, exitArchY + 2.42, exitArchZ - 0.12);

  // Subtle moss trim over the doorway lintel
  const lintelMoss = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.48),
    extMossMatB,
  );
  lintelMoss.scale.set(1.5, 0.25, 0.55);
  lintelMoss.position.set(CAVE_PORTAL_X, exitArchY + 2.58, exitArchZ - 0.08);
  cavernGroup.add(leftJamb, rightJamb, topLintel, lintelMoss);

  const exitGlowDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.12, 2.28),
    new THREE.MeshBasicMaterial({ color: '#C4ECFF', side: THREE.DoubleSide }),
  );
  exitGlowDoor.position.set(CAVE_PORTAL_X, exitArchY + 1.14, exitArchZ - 0.34);
  cavernGroup.add(exitGlowDoor);

  const slabMats = [stepStoneMatA, stepStoneMatB, stepStoneMatC];
  const curbRockGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const mossTuftGeo = new THREE.SphereGeometry(0.14, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.5);

  const stepTopAtIndex = (idx: number) => portalBaseY - (idx + 1) * stepRise;

  for (let i = 0; i < stepCount; i++) {
    const exactTopY = stepTopAtIndex(i);
    const sz = stairTopZ - (i + 0.5) * stepDepth;

    const colH = Math.max(0.25, exactTopY - CAVE_FLOOR_Y - 0.12);
    const supportCol = new THREE.Mesh(
      new THREE.BoxGeometry(2.58, colH, stepDepth - 0.02),
      cavFloorMat,
    );
    supportCol.position.set(CAVE_PORTAL_X, CAVE_FLOOR_Y + colH * 0.5 - 0.05, sz);
    cavernGroup.add(supportCol);

    const slabH = stepRise + 0.12;
    const slabSpecs: [number, number, number][] = [
      [-0.86, 0.78, -0.006],
      [0.0, 0.88, 0.0],
      [0.86, 0.78, -0.003],
    ];
    for (let sIdx = 0; sIdx < slabSpecs.length; sIdx++) {
      const [ox, sw, yDrop] = slabSpecs[sIdx];
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(sw, slabH, stepDepth - 0.008),
        slabMats[(i + sIdx) % slabMats.length],
      );
      slab.position.set(
        CAVE_PORTAL_X + ox,
        exactTopY + yDrop - slabH * 0.5,
        sz,
      );
      cavernGroup.add(slab);
    }

    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(curbRockGeo, slabMats[(i + (side > 0 ? 1 : 0)) % 3]);
      curb.scale.set(1.06, 0.72 + (i % 3) * 0.08, 0.92);
      curb.rotation.set(i * 0.4, side * 0.6, i * 0.3);
      curb.position.set(CAVE_PORTAL_X + side * 1.42, exactTopY - 0.02, sz);
      cavernGroup.add(curb);

      if ((i + (side > 0 ? 1 : 0)) % 4 === 0) {
        const stepMoss = new THREE.Mesh(mossTuftGeo, extMossMatB);
        stepMoss.scale.set(1.05, 0.46, 0.85);
        stepMoss.position.set(CAVE_PORTAL_X + side * 1.38, exactTopY + 0.11, sz + 0.04);
        cavernGroup.add(stepMoss);
      }
    }
  }

  // Flat scenic stepping flagstones leading out from the stair base across the enchanted cavern
  const tileGeo = new THREE.CylinderGeometry(1.05, 1.15, 0.045, 8);
  const tileMat = createLambertMaterial('#5D667D');
  const pathTileCoords: [number, number, number][] = [
    [CAVE_PORTAL_X, stairBotZ - 1.6, 0.95],
    [CAVE_PORTAL_X - 0.8, stairBotZ - 4.2, 0.9],
    [CAVE_PORTAL_X - 3.6, stairBotZ - 6.8, 0.88],
    [CAVE_PORTAL_X - 6.4, stairBotZ - 9.8, 0.92],
    [CAVE_PORTAL_X + 1.8, stairBotZ - 6.6, 0.9],
    [CAVE_PORTAL_X + 4.8, stairBotZ - 10.6, 0.96],
    [CAVE_PORTAL_X + 2.2, cavCenterZ - 4.8, 0.94],
    [CAVE_PORTAL_X - 2.6, cavCenterZ - 9.4, 0.92],
    [CAVE_PORTAL_X + 7.8, cavCenterZ - 2.2, 0.88],
    [CAVE_PORTAL_X + 10.6, cavCenterZ - 6.4, 0.86],
  ];
  for (let i = 0; i < pathTileCoords.length; i++) {
    const [tx, tz, sc] = pathTileCoords[i];
    const tile = new THREE.Mesh(tileGeo, tileMat);
    tile.scale.set(sc * (0.9 + (i % 3) * 0.12), 1, sc * (0.8 + (i % 2) * 0.14));
    tile.position.set(tx, CAVE_FLOOR_Y + 0.024, tz);
    tile.rotation.y = i * 0.85;
    cavernGroup.add(tile);
  }

  // ---------------------------------------------------------------------------
  // 7. ENCHANTED FAIRY FISHING POND (WEST COVE OF WONDERLAND)
  // ---------------------------------------------------------------------------
  const pondX = CAVE_POND_CENTER_X;
  const pondZ = CAVE_POND_CENTER_Z;
  const pondRx = CAVE_POND_RX;
  const pondRz = CAVE_POND_RZ;
  const pondGroup = new THREE.Group();
  pondGroup.position.set(pondX, CAVE_FLOOR_Y, pondZ);
  cavernGroup.add(pondGroup);

  const pondBasinMat = new THREE.MeshBasicMaterial({ color: '#08273A' });
  const pondBasin = new THREE.Mesh(new THREE.CircleGeometry(1, 24), pondBasinMat);
  pondBasin.rotation.x = -Math.PI * 0.5;
  pondBasin.scale.set(pondRx, pondRz, 1);
  pondBasin.position.y = 0.015;
  pondGroup.add(pondBasin);

  const pondWaterMat = new THREE.MeshBasicMaterial({
    color: '#2CE0F2',
    transparent: true,
    opacity: 0.78,
  });
  const pondWater = new THREE.Mesh(new THREE.CircleGeometry(0.98, 26), pondWaterMat);
  pondWater.rotation.x = -Math.PI * 0.5;
  pondWater.scale.set(pondRx, pondRz, 1);
  pondWater.position.y = 0.04;
  pondGroup.add(pondWater);

  // Expanding bioluminescent water ripples
  const pondRipples: THREE.Mesh[] = [];
  const rippleGeo = new THREE.RingGeometry(0.36, 0.44, 20);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: '#B8FAFF',
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
  });
  for (let r = 0; r < 3; r++) {
    const rp = new THREE.Mesh(rippleGeo, rippleMat);
    rp.rotation.x = -Math.PI * 0.5;
    rp.position.set((r - 1) * 1.15, 0.054, (r % 2 === 0 ? 0.55 : -0.65));
    pondGroup.add(rp);
    pondRipples.push(rp);
  }

  // Luminous lily pads & floating fairy pond blossoms
  const padMat = createToonMaterial('#2DD4BF', { emissive: '#0D9488', emissiveIntensity: 0.35 });
  const padFlowerMat = createToonMaterial('#F9A8D4', { emissive: '#DB2777', emissiveIntensity: 0.42 });
  const lilyOffsets: [number, number, number][] = [
    [-1.9, 1.0, 0.44],
    [1.8, -1.1, 0.38],
    [-0.9, -1.6, 0.42],
    [2.3, 0.85, 0.35],
    [0.2, 1.8, 0.4],
  ];
  const padGeo = new THREE.CylinderGeometry(1, 1, 0.03, 10);
  const padBlossomGeo = new THREE.ConeGeometry(0.16, 0.14, 6);
  for (let i = 0; i < lilyOffsets.length; i++) {
    const [lx, lz, ls] = lilyOffsets[i];
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.scale.set(ls, 1, ls * 0.88);
    pad.position.set(lx, 0.056, lz);
    pad.rotation.y = i * 1.1;
    pondGroup.add(pad);
    if (i % 2 === 0) {
      const fl = new THREE.Mesh(padBlossomGeo, padFlowerMat);
      fl.rotation.x = Math.PI;
      fl.position.set(lx, 0.13, lz);
      pondGroup.add(fl);
    }
  }

  // Shoreline rocks & glowing water crystals around pond rim
  const pondRimMatA = createLambertMaterial('#5B657A');
  const pondRimMatB = createLambertMaterial('#495163');
  const pondCrystalGlow = createLambertMaterial('#67E8F9', {
    emissive: '#0891B2',
    emissiveIntensity: 0.65,
  });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rx = Math.cos(a) * (pondRx + 0.18);
    const rz = Math.sin(a) * (pondRz + 0.16);
    const rimRock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.38, 0),
      i % 2 === 0 ? pondRimMatA : pondRimMatB,
    );
    rimRock.scale.set(1.25 + (i % 3) * 0.2, 0.46 + (i % 2) * 0.15, 1.05);
    rimRock.rotation.set(0.1 * i, a, 0.08 * i);
    rimRock.position.set(rx, 0.13, rz);
    pondGroup.add(rimRock);

    if (i % 4 === 1) {
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pondCrystalGlow);
      cr.scale.set(0.85, 1.9, 0.85);
      cr.position.set(rx * 0.98, 0.28, rz * 0.98);
      cr.rotation.z = Math.cos(a) * -0.25;
      pondGroup.add(cr);
    }
  }

  // ---------------------------------------------------------------------------
  // 8. STRANGE GLOWING CAVE GRASSES & "THỰC VẬT LẠ" (4 INSTANCED WONDERLAND SPECIES!)
  // ---------------------------------------------------------------------------
  // 8A. Strange Bioluminescent Cave Grasses (2 InstancedMesh batches = 2 draw calls for 160 tufts!)
  const grassBladeGeo = new THREE.ConeGeometry(0.085, 0.52, 4);
  grassBladeGeo.translate(0, 0.26, 0);
  const grassTealMat = createLambertMaterial('#34D399', {
    emissive: '#059669',
    emissiveIntensity: 0.42,
  });
  const grassVioletMat = createLambertMaterial('#818CF8', {
    emissive: '#4338CA',
    emissiveIntensity: 0.45,
  });

  const grassPerBatch = 90;
  const grassInstTeal = new THREE.InstancedMesh(grassBladeGeo, grassTealMat, grassPerBatch);
  const grassInstViolet = new THREE.InstancedMesh(grassBladeGeo, grassVioletMat, grassPerBatch);
  const grassRng = seededRand(8811);

  for (let batch = 0; batch < 2; batch++) {
    const inst = batch === 0 ? grassInstTeal : grassInstViolet;
    let placed = 0;
    let guard = 0;
    while (placed < grassPerBatch && guard < 900) {
      guard++;
      const a = grassRng() * Math.PI * 2;
      const rr = 0.25 + Math.sqrt(grassRng()) * 0.72;
      const gx = cavCenterX + Math.cos(a) * cavWalkRx * rr;
      const gz = cavCenterZ + Math.sin(a) * cavWalkRz * rr;
      // Avoid spawning inside pond or on stairs
      const pNorm = Math.hypot((gx - pondX) / (pondRx + 0.5), (gz - pondZ) / (pondRz + 0.5));
      if (pNorm < 1.04) continue;
      if (gz > stairBotZ - 0.8 && Math.abs(gx - CAVE_PORTAL_X) < 2.2) continue;

      const sc = 0.65 + grassRng() * 0.85;
      _motePos.set(gx, CAVE_FLOOR_Y + 0.01, gz);
      _moteEuler.set((grassRng() - 0.5) * 0.42, grassRng() * Math.PI * 2, (grassRng() - 0.5) * 0.42);
      _moteQuat.setFromEuler(_moteEuler);
      _moteScale.set(sc * 0.9, sc * (0.85 + grassRng() * 0.5), sc * 0.9);
      _moteMat4.compose(_motePos, _moteQuat, _moteScale);
      inst.setMatrixAt(placed++, _moteMat4);
    }
    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    cavernGroup.add(inst);
  }

  // Glowing moss pillow cushions (1 draw call for 48 moss clusters)
  const mossPillowGeo = new THREE.SphereGeometry(0.32, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const mossPillowMat = createLambertMaterial('#2DD4BF', {
    emissive: '#0F766E',
    emissiveIntensity: 0.36,
  });
  const mossPillowInst = new THREE.InstancedMesh(mossPillowGeo, mossPillowMat, 48);
  const mossRng = seededRand(5150);
  let mossPlaced = 0;
  for (let i = 0; i < 48; i++) {
    const spot = CAVE_FLORA_SPOTS[i % CAVE_FLORA_SPOTS.length];
    const ang = mossRng() * Math.PI * 2;
    const dist = 0.45 + mossRng() * 0.85;
    const mx = spot.x + Math.cos(ang) * dist;
    const mz = spot.z + Math.sin(ang) * dist;
    const sc = 0.72 + mossRng() * 0.78;
    _motePos.set(mx, CAVE_FLOOR_Y + 0.01, mz);
    _moteEuler.set(0, mossRng() * Math.PI * 2, 0);
    _moteQuat.setFromEuler(_moteEuler);
    _moteScale.set(sc, sc * 0.48, sc * 0.88);
    _moteMat4.compose(_motePos, _moteQuat, _moteScale);
    mossPillowInst.setMatrixAt(mossPlaced++, _moteMat4);
  }
  mossPillowInst.count = mossPlaced;
  mossPillowInst.instanceMatrix.needsUpdate = true;
  mossPillowInst.computeBoundingSphere();
  cavernGroup.add(mossPillowInst);

  // 8B. 4 Distinct Instanced "Thực Vật Lạ" Species (Structured cleanly & ultra-lightweight!)
  const bellSpots = CAVE_FLORA_SPOTS.filter((f) => f.species === 'bellflower');
  const fernSpots = CAVE_FLORA_SPOTS.filter((f) => f.species === 'crystal_fern');
  const lotusSpots = CAVE_FLORA_SPOTS.filter((f) => f.species === 'moon_lotus');
  const coralSpots = CAVE_FLORA_SPOTS.filter((f) => f.species === 'spore_coral');

  const plantStemMat = createToonMaterial('#1F7A6E', { emissive: '#0F4C46', emissiveIntensity: 0.35 });
  const bellGlowMat = createLambertMaterial('#7DD3FC', { emissive: '#0284C7', emissiveIntensity: 0.75 });
  const fernFrondMat = createLambertMaterial('#5EEAD4', { emissive: '#0D9488', emissiveIntensity: 0.55 });
  const lotusPadMat = createToonMaterial('#312E81', { emissive: '#1E1B4B', emissiveIntensity: 0.3 });
  const lotusPetalMat = createLambertMaterial('#F0ABFC', { emissive: '#A21CAF', emissiveIntensity: 0.6 });
  const coralStalkMat = createLambertMaterial('#A78BFA', { emissive: '#5B21B6', emissiveIntensity: 0.48 });
  const coralCapMat = createLambertMaterial('#67E8F9', { emissive: '#0891B2', emissiveIntensity: 0.78 });

  // 1) Chuông Đèn Thần Tiên (Bellflower)
  if (bellSpots.length > 0) {
    const stemGeo = new THREE.CylinderGeometry(0.04, 0.065, 1.05, 6);
    stemGeo.translate(0, 0.52, 0);
    const bellGeo = new THREE.ConeGeometry(0.22, 0.34, 7);
    const leafPadGeo = new THREE.ConeGeometry(0.14, 0.42, 4);
    leafPadGeo.translate(0, 0.21, 0);

    const stems = new THREE.InstancedMesh(stemGeo, plantStemMat, bellSpots.length);
    const bells = new THREE.InstancedMesh(bellGeo, bellGlowMat, bellSpots.length * 2);
    const leaves = new THREE.InstancedMesh(leafPadGeo, fernFrondMat, bellSpots.length * 2);

    bellSpots.forEach((sp, i) => {
      _motePos.set(sp.x, sp.y, sp.z);
      _moteEuler.set(0.14, i * 1.1, 0.08);
      _moteQuat.setFromEuler(_moteEuler);
      _moteScale.setScalar(sp.scale);
      _moteMat4.compose(_motePos, _moteQuat, _moteScale);
      stems.setMatrixAt(i, _moteMat4);

      for (let b = 0; b < 2; b++) {
        const ang = i * 1.1 + b * 2.4;
        _motePos.set(
          sp.x + Math.sin(ang) * 0.24 * sp.scale,
          sp.y + (0.86 - b * 0.16) * sp.scale,
          sp.z + Math.cos(ang) * 0.24 * sp.scale,
        );
        _moteEuler.set(0.18, ang, 0.12);
        _moteQuat.setFromEuler(_moteEuler);
        _moteScale.setScalar(sp.scale * (1 - b * 0.18));
        _moteMat4.compose(_motePos, _moteQuat, _moteScale);
        bells.setMatrixAt(i * 2 + b, _moteMat4);

        _motePos.set(sp.x + Math.cos(ang) * 0.12 * sp.scale, sp.y + 0.04, sp.z + Math.sin(ang) * 0.12 * sp.scale);
        _moteEuler.set(0.85, ang, 0);
        _moteQuat.setFromEuler(_moteEuler);
        _moteScale.set(sp.scale, sp.scale, sp.scale * 0.35);
        _moteMat4.compose(_motePos, _moteQuat, _moteScale);
        leaves.setMatrixAt(i * 2 + b, _moteMat4);
      }
    });
    [stems, bells, leaves].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      cavernGroup.add(inst);
    });
  }

  // 2) Dương Xỉ Pha Lê (Crystal Fern)
  if (fernSpots.length > 0) {
    const frondGeo = new THREE.ConeGeometry(0.15, 0.78, 4);
    frondGeo.scale(1.0, 1.0, 0.28);
    frondGeo.translate(0, 0.39, 0);
    const heartGeo = new THREE.OctahedronGeometry(0.11, 0);

    const fronds = new THREE.InstancedMesh(frondGeo, fernFrondMat, fernSpots.length * 5);
    const hearts = new THREE.InstancedMesh(heartGeo, coralCapMat, fernSpots.length);

    fernSpots.forEach((sp, i) => {
      _motePos.set(sp.x, sp.y + 0.22 * sp.scale, sp.z);
      _moteEuler.set(0, i * 0.7, 0);
      _moteQuat.setFromEuler(_moteEuler);
      _moteScale.setScalar(sp.scale);
      _moteMat4.compose(_motePos, _moteQuat, _moteScale);
      hearts.setMatrixAt(i, _moteMat4);

      for (let f = 0; f < 5; f++) {
        const a = (f / 5) * Math.PI * 2 + i * 0.4;
        _motePos.set(sp.x + Math.sin(a) * 0.08, sp.y + 0.04, sp.z + Math.cos(a) * 0.08);
        _moteEuler.set(0.66, a, 0);
        _moteQuat.setFromEuler(_moteEuler);
        _moteScale.setScalar(sp.scale * (0.9 + (f % 2) * 0.16));
        _moteMat4.compose(_motePos, _moteQuat, _moteScale);
        fronds.setMatrixAt(i * 5 + f, _moteMat4);
      }
    });
    [fronds, hearts].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      cavernGroup.add(inst);
    });
  }

  // 3) Sen Ánh Trăng (Moon Lotus)
  if (lotusSpots.length > 0) {
    const baseLeafGeo = new THREE.CylinderGeometry(0.42, 0.44, 0.05, 8);
    const petalGeo = new THREE.ConeGeometry(0.14, 0.34, 4);
    petalGeo.scale(1.0, 1.0, 0.42);
    petalGeo.translate(0, 0.17, 0);
    const orbGeo = new THREE.SphereGeometry(0.095, 7, 6);

    const bases = new THREE.InstancedMesh(baseLeafGeo, lotusPadMat, lotusSpots.length);
    const petals = new THREE.InstancedMesh(petalGeo, lotusPetalMat, lotusSpots.length * 6);
    const orbs = new THREE.InstancedMesh(orbGeo, bellGlowMat, lotusSpots.length);

    lotusSpots.forEach((sp, i) => {
      _motePos.set(sp.x, sp.y + 0.03, sp.z);
      _moteEuler.set(0, i * 0.8, 0);
      _moteQuat.setFromEuler(_moteEuler);
      _moteScale.setScalar(sp.scale);
      _moteMat4.compose(_motePos, _moteQuat, _moteScale);
      bases.setMatrixAt(i, _moteMat4);

      _motePos.set(sp.x, sp.y + 0.16 * sp.scale, sp.z);
      _moteScale.setScalar(sp.scale);
      _moteMat4.compose(_motePos, _moteQuat, _moteScale);
      orbs.setMatrixAt(i, _moteMat4);

      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2 + i * 0.5;
        _motePos.set(
          sp.x + Math.sin(a) * 0.12 * sp.scale,
          sp.y + 0.06,
          sp.z + Math.cos(a) * 0.12 * sp.scale,
        );
        _moteEuler.set(0.75, a, 0);
        _moteQuat.setFromEuler(_moteEuler);
        _moteScale.setScalar(sp.scale);
        _moteMat4.compose(_motePos, _moteQuat, _moteScale);
        petals.setMatrixAt(i * 6 + p, _moteMat4);
      }
    });
    [bases, petals, orbs].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      cavernGroup.add(inst);
    });
  }

  // 4) San Hô Bào Tử (Spore Coral)
  if (coralSpots.length > 0) {
    const stalkGeo = new THREE.CylinderGeometry(0.05, 0.095, 0.72, 6);
    stalkGeo.translate(0, 0.36, 0);
    const capGeo = new THREE.SphereGeometry(0.14, 7, 6);
    capGeo.scale(1.15, 0.65, 1.15);

    const stalks = new THREE.InstancedMesh(stalkGeo, coralStalkMat, coralSpots.length * 3);
    const caps = new THREE.InstancedMesh(capGeo, coralCapMat, coralSpots.length * 3);

    coralSpots.forEach((sp, i) => {
      for (let c = 0; c < 3; c++) {
        const a = (c / 3) * Math.PI * 2 + i * 0.9;
        const dist = 0.14 * sp.scale;
        const hScale = (0.72 + (c === 1 ? 0.38 : c * 0.12)) * sp.scale;
        const sx = sp.x + Math.sin(a) * dist;
        const sz = sp.z + Math.cos(a) * dist;
        _motePos.set(sx, sp.y + 0.02, sz);
        _moteEuler.set(Math.cos(a) * 0.22, a, -Math.sin(a) * 0.22);
        _moteQuat.setFromEuler(_moteEuler);
        _moteScale.set(sp.scale, hScale, sp.scale);
        _moteMat4.compose(_motePos, _moteQuat, _moteScale);
        stalks.setMatrixAt(i * 3 + c, _moteMat4);

        const tipX = sx + Math.sin(a) * 0.14 * hScale;
        const tipZ = sz + Math.cos(a) * 0.14 * hScale;
        _motePos.set(tipX, sp.y + 0.72 * hScale, tipZ);
        _moteEuler.set(0, a, 0);
        _moteQuat.setFromEuler(_moteEuler);
        _moteScale.setScalar(sp.scale * (0.85 + (c === 1 ? 0.25 : 0)));
        _moteMat4.compose(_motePos, _moteQuat, _moteScale);
        caps.setMatrixAt(i * 3 + c, _moteMat4);
      }
    });
    [stalks, caps].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      cavernGroup.add(inst);
    });
  }

  // 8C. Floating Bioluminescent Fairy Motes / Spores (Single InstancedMesh draw call, zero GC!)
  const MOTE_COUNT = 36;
  const moteGeo = new THREE.OctahedronGeometry(0.055, 0);
  const moteMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const moteInst = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
  moteInst.frustumCulled = false;

  interface FairyMoteData {
    bx: number;
    by: number;
    bz: number;
    phase: number;
    speed: number;
    amp: number;
  }
  const moteData: FairyMoteData[] = [];
  const moteColors = [
    new THREE.Color('#7DD3FC'),
    new THREE.Color('#6EE7B7'),
    new THREE.Color('#E879F9'),
    new THREE.Color('#FDE68A'),
  ];
  const moteRng = seededRand(9090);
  for (let i = 0; i < MOTE_COUNT; i++) {
    const anchor = CAVE_FLORA_SPOTS[i % CAVE_FLORA_SPOTS.length];
    moteData.push({
      bx: anchor.x + (moteRng() - 0.5) * 2.4,
      by: CAVE_FLOOR_Y + 0.75 + moteRng() * 2.3,
      bz: anchor.z + (moteRng() - 0.5) * 2.4,
      phase: moteRng() * Math.PI * 2,
      speed: 0.75 + moteRng() * 0.85,
      amp: 0.35 + moteRng() * 0.45,
    });
    moteInst.setColorAt(i, moteColors[i % moteColors.length]);
  }
  if (moteInst.instanceColor) moteInst.instanceColor.needsUpdate = true;
  cavernGroup.add(moteInst);

  // ---------------------------------------------------------------------------
  // 9. LARGE CRAGGY CAVERN ORE BOULDERS + DECORATIVE GOLD & DIAMONDS!
  // ---------------------------------------------------------------------------
  const cavBoulderColliders: CircleCollider[] = [];
  const harvestNodes: HarvestNodeHandle[] = [];

  const caveRockBodyMat = createToonMaterial('#3B4254');
  const caveRockEdgeMat = createToonMaterial('#4B5368');
  const caveRockPlateMat = createToonMaterial('#2D3342');
  const goldAccentMat = createToonMaterial('#FACC15', {
    emissive: '#CA8A04',
    emissiveIntensity: 0.68,
  });
  const diamondAccentMat = createToonMaterial('#67E8F9', {
    emissive: '#06B6D4',
    emissiveIntensity: 0.78,
  });

  const sharedOreShardGeo = new THREE.OctahedronGeometry(0.16, 0);
  const sharedGoldNuggetGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const oreShimmerMeshes: { mesh: THREE.Mesh; baseScale: number; phase: number }[] = [];

  CAVE_ORE_BOULDER_SPECS.forEach(([bx, bz, bScale], idx) => {
    const boulderGroup = new THREE.Group();
    boulderGroup.position.set(bx, CAVE_FLOOR_Y, bz);

    const visual = new THREE.Group();
    boulderGroup.add(visual);

    const mainCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62 * bScale, 1.05 * bScale, 1.55 * bScale, 6),
      caveRockBodyMat,
    );
    mainCore.position.y = 0.76 * bScale;
    mainCore.rotation.y = idx * 0.85;
    visual.add(mainCore);

    const peakSpire = new THREE.Mesh(
      new THREE.ConeGeometry(0.64 * bScale, 0.82 * bScale, 6),
      caveRockEdgeMat,
    );
    peakSpire.position.set(0.08 * bScale, 1.88 * bScale, -0.06 * bScale);
    peakSpire.rotation.set(0.16, idx * 0.7, -0.14);
    visual.add(peakSpire);

    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2 + idx * 0.6;
      const flank = new THREE.Mesh(
        new THREE.ConeGeometry(0.58 * bScale, 1.15 * bScale, 5),
        s % 2 === 0 ? caveRockPlateMat : caveRockEdgeMat,
      );
      flank.position.set(
        Math.cos(a) * 0.68 * bScale,
        0.52 * bScale,
        Math.sin(a) * 0.68 * bScale,
      );
      flank.rotation.set(Math.sin(a) * 0.34, a, -Math.cos(a) * 0.34);
      visual.add(flank);
    }

    for (let gIdx = 0; gIdx < 3; gIdx++) {
      const ga = idx * 1.1 + gIdx * 2.1;
      const gold = new THREE.Mesh(sharedGoldNuggetGeo, goldAccentMat);
      const gs = (0.78 + (gIdx % 2) * 0.25) * bScale;
      gold.scale.set(gs * 1.15, gs * 0.85, gs);
      gold.position.set(
        Math.cos(ga) * 0.78 * bScale,
        (0.55 + gIdx * 0.34) * bScale,
        Math.sin(ga) * 0.78 * bScale,
      );
      gold.rotation.set(gIdx, ga, 0.4);
      visual.add(gold);
      oreShimmerMeshes.push({ mesh: gold, baseScale: gs, phase: idx + gIdx * 1.3 });
    }

    for (let dIdx = 0; dIdx < 2; dIdx++) {
      const da = idx * 1.5 + dIdx * 3.1 + 0.9;
      const dia = new THREE.Mesh(sharedOreShardGeo, diamondAccentMat);
      const ds = (0.85 + dIdx * 0.22) * bScale;
      dia.scale.set(ds * 0.75, ds * 1.45, ds * 0.75);
      dia.position.set(
        Math.cos(da) * 0.72 * bScale,
        (0.88 + dIdx * 0.42) * bScale,
        Math.sin(da) * 0.72 * bScale,
      );
      dia.rotation.set(Math.sin(da) * 0.55, da, -Math.cos(da) * 0.55);
      visual.add(dia);
      oreShimmerMeshes.push({ mesh: dia, baseScale: ds, phase: idx * 2 + dIdx * 1.7 });
    }

    cavernGroup.add(boulderGroup);
    cavBoulderColliders.push({
      x: bx,
      z: bz,
      radius: 0.98 * bScale,
    });

    const visualRoot = visual;
    const rockId = `cave_rock_${idx}`;
    harvestNodes.push({
      id: rockId,
      kind: 'rock',
      plateau: 'cave',
      x: bx,
      y: CAVE_FLOOR_Y,
      z: bz,
      radius: 1.38 * bScale,
      applyShake: (wobbleX: number, wobbleZ: number) => {
        visualRoot.rotation.set(wobbleX, 0, wobbleZ);
      },
    });
  });

  // ---------------------------------------------------------------------------
  // 10. SMALL CLICKABLE MINING GUIDE SIGNPOST RIGHT AT STAIR ROOT CORNER
  // ---------------------------------------------------------------------------
  const signGroup = new THREE.Group();
  signGroup.position.set(CAVE_SIGN_X, CAVE_FLOOR_Y, CAVE_SIGN_Z);
  signGroup.rotation.y = -0.34;

  const signWoodMat = createToonMaterial('#8B5A33');
  const signDarkMat = createToonMaterial('#5C3A20');
  const signBoardMat = createToonMaterial('#F7ECD5');
  const signCrystalMat = diamondAccentMat;

  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.08, 0.92, 7),
    signWoodMat,
  );
  signPost.position.y = 0.46;
  const signPlank = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.52, 0.08),
    signDarkMat,
  );
  signPlank.position.set(0, 0.94, 0);
  const signFace = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.42, 0.095),
    signBoardMat,
  );
  signFace.position.set(0, 0.94, 0.005);

  const lineA = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.045, 0.02),
    signWoodMat,
  );
  lineA.position.set(0, 1.02, 0.055);
  const lineB = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 0.02),
    signWoodMat,
  );
  lineB.position.set(0, 0.92, 0.055);
  const signGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    signCrystalMat,
  );
  signGem.position.set(0, 1.28, 0);

  const signHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.35, 0.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  signHitProxy.position.y = 0.72;

  signGroup.add(signPost, signPlank, signFace, lineA, lineB, signGem, signHitProxy);
  cavernGroup.add(signGroup);

  const signAnchor = new THREE.Vector3(CAVE_SIGN_X, CAVE_FLOOR_Y + 0.95, CAVE_SIGN_Z);
  const signRayTargets: THREE.Object3D[] = [signPlank, signFace, signGem, signHitProxy];

  // ---------------------------------------------------------------------------
  // 11. GROUND HEIGHT & WIDE FREE MOVEMENT ACROSS EVERY CAVERN NOOK & ALCOVE
  // ---------------------------------------------------------------------------
  const getGroundHeight = (_x: number, z: number): number => {
    if (z >= stairTopZ) return portalBaseY;
    if (z <= stairBotZ) return CAVE_FLOOR_Y;

    const exactStep = (stairTopZ - z) / stepDepth;
    const idx = Math.min(stepCount - 1, Math.max(0, Math.floor(exactStep)));
    const frac = exactStep - idx;
    const prevY = idx === 0 ? portalBaseY : stepTopAtIndex(idx - 1);
    const curY = stepTopAtIndex(idx);
    const edgeEase = smoothstep(0.0, 0.22, frac);
    return THREE.MathUtils.lerp(prevY, curY, edgeEase);
  };

  const resolveCollision = (
    x: number,
    z: number,
    actorRadius = 0.36,
  ): { x: number; z: number } => {
    let rx = x;
    let rz = z;

    const stairInnerHalfW = stairWalkHalfW - actorRadius * 0.2;
    const onStairCorridor =
      rz > stairBotZ + 0.05 && Math.abs(rx - CAVE_PORTAL_X) <= stairInnerHalfW + 0.35;

    if (onStairCorridor) {
      rx = THREE.MathUtils.clamp(
        rx,
        CAVE_PORTAL_X - stairInnerHalfW,
        CAVE_PORTAL_X + stairInnerHalfW,
      );
      rz = Math.min(rz, exitZ + 0.2);
      return { x: rx, z: rz };
    }

    // Wide organic walkable boundary following sculpted cavern dome walls & coves
    const walkRx = cavWalkRx + 0.45 - actorRadius;
    const walkRz = cavWalkRz + 0.55 - actorRadius;
    const nx = (rx - cavCenterX) / walkRx;
    const nz = (rz - cavCenterZ) / walkRz;
    const normR = Math.hypot(nx, nz);
    if (normR > 1) {
      rx = cavCenterX + (nx / normR) * walkRx;
      rz = cavCenterZ + (nz / normR) * walkRz;
    }

    // Keep player out of the raised side-curb stone wall of the staircase while allowing full SW/SE nook access
    const stairCurbHalfW = stairWalkHalfW + 0.42 + actorRadius;
    if (
      rz > stairBotZ - actorRadius * 0.4 &&
      Math.abs(rx - CAVE_PORTAL_X) < stairCurbHalfW
    ) {
      if (rz < stairBotZ + 0.45) {
        rz = stairBotZ - actorRadius * 0.4;
      } else {
        rx =
          rx >= CAVE_PORTAL_X
            ? CAVE_PORTAL_X + stairCurbHalfW
            : CAVE_PORTAL_X - stairCurbHalfW;
      }
    }

    // Keep player smoothly on the glowing pond shoreline (can walk right up to water edge)
    const pnx = (rx - pondX) / (pondRx + actorRadius * 0.42);
    const pnz = (rz - pondZ) / (pondRz + actorRadius * 0.42);
    const pNorm = Math.hypot(pnx, pnz);
    if (pNorm > 1e-5 && pNorm < 1) {
      rx = pondX + (pnx / pNorm) * (pondRx + actorRadius * 0.42);
      rz = pondZ + (pnz / pNorm) * (pondRz + actorRadius * 0.42);
    }

    // Push around cave ore boulders
    for (let i = 0; i < cavBoulderColliders.length; i++) {
      const c = cavBoulderColliders[i];
      const dx = rx - c.x;
      const dz = rz - c.z;
      const dist = Math.hypot(dx, dz);
      const minD = c.radius + actorRadius;
      if (dist > 1e-5 && dist < minD) {
        rx = c.x + (dx / dist) * minD;
        rz = c.z + (dz / dist) * minD;
      }
    }

    // Signpost collision
    const sdx = rx - CAVE_SIGN_X;
    const sdz = rz - CAVE_SIGN_Z;
    const sDist = Math.hypot(sdx, sdz);
    const sMin = 0.38 + actorRadius;
    if (sDist > 1e-5 && sDist < sMin) {
      rx = CAVE_SIGN_X + (sdx / sDist) * sMin;
      rz = CAVE_SIGN_Z + (sdz / sDist) * sMin;
    }

    return { x: rx, z: rz };
  };

  const clampCameraPosition = (camPos: THREE.Vector3) => {
    const camRx = shellRx - 1.2;
    const camRz = shellRz - 1.4;
    const nx = (camPos.x - cavCenterX) / camRx;
    const nz = (camPos.z - shellCenterZ) / camRz;
    const normR = Math.hypot(nx, nz);
    if (normR > 1) {
      camPos.x = cavCenterX + (nx / normR) * camRx;
      camPos.z = shellCenterZ + (nz / normR) * camRz;
    }
    const floorUnderCam =
      camPos.z >= stairBotZ && Math.abs(camPos.x - CAVE_PORTAL_X) <= 1.6
        ? getGroundHeight(camPos.x, camPos.z)
        : CAVE_FLOOR_Y;
    camPos.y = THREE.MathUtils.clamp(
      camPos.y,
      floorUnderCam + 0.65,
      cavCeilingY - 1.1,
    );
  };

  const setLightsEnabled = (enabled: boolean) => {
    stairLight.intensity = enabled ? 16.0 : 0;
    cavernLight.intensity = enabled ? 28.0 : 0;
    cavernGroup.visible = enabled;
    portalGroup.visible = !enabled;
  };

  return {
    portalGroup,
    cavernGroup,
    portalX: CAVE_PORTAL_X,
    portalZ: portalCliffZ,
    transitionZ,
    exitZ,
    cavernCenterX: cavCenterX,
    cavernCenterZ: cavCenterZ,
    harvestNodes,
    signAnchor,
    signRayTargets,
    pondInfo: {
      centerX: pondX,
      centerZ: pondZ,
      rx: pondRx,
      rz: pondRz,
      waterY: CAVE_POND_WATER_Y,
    },
    getGroundHeight,
    resolveCollision,
    clampCameraPosition,
    setLightsEnabled,
    update: (elapsed: number, _delta: number, inCave: boolean) => {
      if (!inCave) {
        birdHead.rotation.y = Math.sin(elapsed * 1.45) * 0.34;
        birdHead.rotation.x = Math.sin(elapsed * 2.2) * 0.08;
        birdTail.rotation.x = Math.sin(elapsed * 3.1) * 0.14;
        return;
      }
      const pulse = 1 + Math.sin(elapsed * 3.1) * 0.045;
      stairLight.intensity = 16.0 * pulse;
      cavernLight.intensity = 28.0 * (1 + Math.cos(elapsed * 2.4) * 0.04);
      for (let i = 0; i < lanternFlames.length; i++) {
        const s = 0.96 + Math.sin(elapsed * 4.2 + i * 1.3) * 0.05;
        lanternFlames[i].scale.set(s, 1, s);
      }

      // Pond gentle shimmer ripples
      for (let r = 0; r < pondRipples.length; r++) {
        const phase = (elapsed * 0.52 + r * 0.33) % 1;
        const rScale = 0.55 + phase * 1.65;
        pondRipples[r].scale.setScalar(rScale);
      }

      // Signpost top gem bobbing + subtle ore twinkle
      signGem.position.y = 1.28 + Math.sin(elapsed * 2.5) * 0.03;
      signGem.rotation.y = elapsed * 0.9;
      for (let i = 0; i < oreShimmerMeshes.length; i++) {
        const item = oreShimmerMeshes[i];
        const tw = 1 + Math.sin(elapsed * 2.8 + item.phase) * 0.045;
        item.mesh.scale.y = item.baseScale * tw;
      }

      // Drifting bioluminescent fairy motes (zero GC)
      _moteQuat.set(0, 0, 0, 1);
      for (let i = 0; i < MOTE_COUNT; i++) {
        const md = moteData[i];
        const t = elapsed * md.speed + md.phase;
        _motePos.set(
          md.bx + Math.sin(t * 0.9) * md.amp,
          md.by + Math.sin(t * 1.45) * 0.28,
          md.bz + Math.cos(t * 0.78) * md.amp,
        );
        const pulseSc = 0.78 + Math.sin(t * 2.4) * 0.28;
        _moteScale.setScalar(pulseSc);
        _moteMat4.compose(_motePos, _moteQuat, _moteScale);
        moteInst.setMatrixAt(i, _moteMat4);
      }
      moteInst.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      [portalGroup, cavernGroup].forEach((grp) => {
        grp.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.isMesh) {
            m.geometry?.dispose();
            if (Array.isArray(m.material)) {
              m.material.forEach((mt) => mt.dispose());
            } else {
              m.material?.dispose();
            }
          }
        });
      });
    },
  };
}
