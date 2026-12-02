import * as THREE from 'three';
import { createLambertMaterial, createToonMaterial } from '../engine/materials';
import { buildMushroom3DMesh } from '../features/mushrooms/mushroomAssets';
import {
  CircleCollider,
  createStratifiedRockGeometry,
  HarvestNodeHandle,
  mergeClean,
} from './islandFloraProps';
import { getSouthCliffFaceZ } from './upperTownPlateau';
import { createRiverWaterTextures } from './waterEffects';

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

// Underground natural fishing pond (West enchanted glade)
export const CAVE_POND_CENTER_X = CAVE_CENTER_X - 9.8;
export const CAVE_POND_CENTER_Z = CAVE_CENTER_Z + 1.4;
export const CAVE_POND_RX = 4.55;
export const CAVE_POND_RZ = 3.45;
export const CAVE_POND_WATER_Y = CAVE_FLOOR_Y + 0.04;

// Cave mining signpost tucked right beside the root corner of the stairs
export const CAVE_SIGN_X = CAVE_PORTAL_X + 1.56;
export const CAVE_SIGN_Z = CAVE_STAIR_BOT_Z - 0.14;

export type CaveStrangePlantSpecies =
  | 'flower_bush'
  | 'tentacle_bush'
  | 'glow_mushroom';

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

// Detailed multi-petal Cave Flower Bushes (bug habitats for new cave butterflies & ladybugs — all well clear of the pond!)
export const CAVE_FLOWER_BUSH_SPOTS: CaveStrangePlantSpec[] = [
  { id: 'cave_flower_0', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X - 7.6, y: CAVE_FLOOR_Y, z: CAVE_STAIR_BOT_Z - 1.5, scale: 1.08, radius: 0.52, harvestable: true },
  { id: 'cave_flower_1', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X + 7.4, y: CAVE_FLOOR_Y, z: CAVE_STAIR_BOT_Z - 1.8, scale: 1.12, radius: 0.52, harvestable: true },
  { id: 'cave_flower_2', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X + 12.4, y: CAVE_FLOOR_Y, z: CAVE_STAIR_BOT_Z - 5.2, scale: 1.05, radius: 0.5, harvestable: true },
  { id: 'cave_flower_3', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X - 3.2, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 8.6, scale: 1.1, radius: 0.52, harvestable: true },
  { id: 'cave_flower_4', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X + 3.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 7.2, scale: 1.06, radius: 0.5, harvestable: true },
  { id: 'cave_flower_5', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X - 1.4, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 2.6, scale: 1.15, radius: 0.54, harvestable: true },
  { id: 'cave_flower_6', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X + 2.4, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 9.4, scale: 1.08, radius: 0.52, harvestable: true },
  { id: 'cave_flower_7', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X - 8.2, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 12.6, scale: 1.14, radius: 0.54, harvestable: true },
  { id: 'cave_flower_8', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X - 1.6, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 14.8, scale: 1.12, radius: 0.52, harvestable: true },
  { id: 'cave_flower_9', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X + 6.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 13.8, scale: 1.1, radius: 0.52, harvestable: true },
  { id: 'cave_flower_10', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X + 12.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 9.6, scale: 1.06, radius: 0.5, harvestable: true },
  { id: 'cave_flower_11', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X + 9.4, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 1.8, scale: 1.12, radius: 0.52, harvestable: true },
  { id: 'cave_flower_12', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X + 14.4, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 2.4, scale: 1.08, radius: 0.52, harvestable: true },
  { id: 'cave_flower_13', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X + 10.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 8.2, scale: 1.04, radius: 0.5, harvestable: true },
  { id: 'cave_flower_14', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X - 16.4, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 5.2, scale: 1.1, radius: 0.52, harvestable: true },
  { id: 'cave_flower_15', species: 'flower_bush', name: 'Bụi Hoa Huỳnh Thảo', x: CAVE_CENTER_X - 15.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 7.4, scale: 1.06, radius: 0.5, harvestable: true },
];

// Cute rounded glowing tentacle shrubs
const CAVE_TENTACLE_BUSH_SPOTS: CaveStrangePlantSpec[] = [
  { id: 'cave_tentacle_0', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X - 11.4, y: CAVE_FLOOR_Y, z: CAVE_STAIR_BOT_Z - 4.4, scale: 1.08, radius: 0.48, harvestable: true },
  { id: 'cave_tentacle_1', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X + 5.6, y: CAVE_FLOOR_Y, z: CAVE_STAIR_BOT_Z - 5.8, scale: 1.04, radius: 0.48, harvestable: true },
  { id: 'cave_tentacle_2', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X - 3.4, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 2.2, scale: 1.1, radius: 0.48, harvestable: true },
  { id: 'cave_tentacle_3', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X + 3.2, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 1.6, scale: 1.12, radius: 0.48, harvestable: true },
  { id: 'cave_tentacle_4', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X - 13.6, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 9.2, scale: 1.16, radius: 0.5, harvestable: true },
  { id: 'cave_tentacle_5', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X - 7.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 15.6, scale: 1.08, radius: 0.48, harvestable: true },
  { id: 'cave_tentacle_6', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X + 0.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 17.2, scale: 1.14, radius: 0.5, harvestable: true },
  { id: 'cave_tentacle_7', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X + 9.8, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 11.4, scale: 1.1, radius: 0.48, harvestable: true },
  { id: 'cave_tentacle_8', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X + 16.0, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z - 4.4, scale: 1.06, radius: 0.48, harvestable: true },
  { id: 'cave_tentacle_9', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X + 12.6, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 4.4, scale: 1.1, radius: 0.48, harvestable: true },
  { id: 'cave_tentacle_10', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X - 9.6, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 9.2, scale: 1.06, radius: 0.48, harvestable: true },
  { id: 'cave_tentacle_11', species: 'tentacle_bush', name: 'Bụi Xúc Tu Phát Sáng', x: CAVE_CENTER_X - 18.0, y: CAVE_FLOOR_Y, z: CAVE_CENTER_Z + 1.2, scale: 1.12, radius: 0.5, harvestable: true },
];

export const CAVE_FLORA_SPOTS: CaveStrangePlantSpec[] = [
  ...CAVE_FLOWER_BUSH_SPOTS,
  ...CAVE_TENTACLE_BUSH_SPOTS,
];

// 11 Natural Cave Ore Boulders spaced widely across the 2x Wonderland cavern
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

// Harvestable Glowing Cave Mushroom locations (regrow every 24s)
const CAVE_HARVEST_MUSHROOM_SPECS: { x: number; z: number; scale: number; id: string }[] = [
  { x: CAVE_CENTER_X - 4.8, z: CAVE_STAIR_BOT_Z - 3.6, scale: 1.24, id: 'mushroom_cave_jelly' },
  { x: CAVE_CENTER_X + 4.4, z: CAVE_STAIR_BOT_Z - 3.2, scale: 1.22, id: 'mushroom_cave_jelly' },
  { x: CAVE_CENTER_X - 12.4, z: CAVE_CENTER_Z + 7.2, scale: 1.25, id: 'mushroom_cave_jelly' },
  { x: CAVE_CENTER_X + 1.2, z: CAVE_CENTER_Z + 4.2, scale: 1.18, id: 'mushroom_cave_jelly' },
  { x: CAVE_CENTER_X + 7.6, z: CAVE_CENTER_Z + 2.4, scale: 1.24, id: 'mushroom_cave_jelly' },
  { x: CAVE_CENTER_X + 13.8, z: CAVE_CENTER_Z - 2.6, scale: 1.2, id: 'mushroom_cave_jelly' },
  { x: CAVE_CENTER_X - 1.8, z: CAVE_CENTER_Z - 11.2, scale: 1.26, id: 'mushroom_cave_jelly' },
  { x: CAVE_CENTER_X + 5.6, z: CAVE_CENTER_Z - 9.8, scale: 1.22, id: 'mushroom_cave_jelly' },
  { x: CAVE_CENTER_X - 10.6, z: CAVE_CENTER_Z - 10.8, scale: 1.3, id: 'mushroom_cave_moonbell' },
  { x: CAVE_CENTER_X + 0.6, z: CAVE_CENTER_Z - 15.2, scale: 1.32, id: 'mushroom_cave_moonbell' },
  { x: CAVE_CENTER_X + 11.8, z: CAVE_CENTER_Z - 11.8, scale: 1.28, id: 'mushroom_cave_moonbell' },
  { x: CAVE_CENTER_X - 17.2, z: CAVE_CENTER_Z - 1.8, scale: 1.26, id: 'mushroom_cave_moonbell' },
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
 * 2) Calm Twilight Enchanted Cave Wonderland ("Vùng Đất Thần Tiên Hang Động"):
 *    - Soft warm stair lamp + balanced cavern light (never blinding/glaring)
 *    - Clean wall-integrated staircase doorway
 *    - Zero spiky shapes anywhere (no cones/stalactites/spiky grass/crystals)
 *    - Natural cave pond matching island river blue water, random shoreline rock clusters,
 *      big mossy waterfall rock pouring animated water into the pond, and ONLY green lily pads & green lotus blooms
 *    - Bioluminescent smooth mushrooms (both decorative & harvestable), cute tentacle shrubs,
 *      and detailed 5-petal flower bushes attracting cave butterflies & ladybugs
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
  const cavCeilingY = 12.2;

  // Materials (Toon & Lambert for optimal old Android & iPad GPU perf)
  const extBoulderMatA = createToonMaterial('#767C85');
  const extBoulderMatB = createToonMaterial('#636973');
  const extBoulderMatC = createToonMaterial('#82878F');
  const extBoulderEarth = createToonMaterial('#6D675F');
  const extMossMatA = createToonMaterial('#5AA848');
  const extMossMatB = createToonMaterial('#4B923D');
  const vineStemMat = createToonMaterial('#3F7B36');
  const vineLeafMat = createToonMaterial('#67BA4D');

  // Calm twilight subterranean tones (gentle contrast, zero glare)
  const stepStoneMatA = createLambertMaterial('#6B7384');
  const stepStoneMatB = createLambertMaterial('#5C6474');
  const stepStoneMatC = createLambertMaterial('#767E8E');
  const cavFloorMat = createLambertMaterial('#30384C');
  const cavWallMat = createLambertMaterial('#FFFFFF', {
    vertexColors: true,
  });
  const ironMat = createLambertMaterial('#262B33');
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: '#E8C684' });
  const lanternRimMat = createLambertMaterial('#7D5533');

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
  // 2. POOLED CALM TWILIGHT LIGHTING (STRICTLY 2 POINT LIGHTS, ZERO GLARE)
  // ---------------------------------------------------------------------------
  const STAIR_LIGHT_BASE = 5.0;
  const CAVERN_LIGHT_BASE = 8.4;
  const stairLight = new THREE.PointLight('#E6BC78', 0, 26, 1.0);
  stairLight.position.set(CAVE_PORTAL_X, 2.0, portalCliffZ - 3.8);
  const cavernLight = new THREE.PointLight('#B6B2E2', 0, 64, 0.78);
  cavernLight.position.set(cavCenterX, 5.4, cavCenterZ);
  cavernGroup.add(stairLight, cavernLight);

  // ---------------------------------------------------------------------------
  // 3. ORGANIC SCULPTED ENCHANTED CAVERN SHELL (CALM TWILIGHT DOME)
  // ---------------------------------------------------------------------------
  const segs = 28;
  const wallRings = 8;
  const shellRx = cavWalkRx + 2.8;
  const shellRz = cavWalkRz + 5.2;
  const shellCenterZ = cavCenterZ + 3.2;
  const shellPositions: number[] = [];
  const shellColors: number[] = [];
  const shellIndices: number[] = [];

  const cCavBase = new THREE.Color('#283044');
  const cCavMid = new THREE.Color('#323A54');
  const cCavHigh = new THREE.Color('#20263A');
  const cCavPeak = new THREE.Color('#141826');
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

  // Cavern floor + calm moss glade carpets (staggered Y to avoid Z-fighting)
  const floorDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(shellRx * 1.06, shellRx * 1.08, 0.8, 28),
    cavFloorMat,
  );
  floorDisc.scale.set(1, 1, shellRz / shellRx);
  floorDisc.position.set(cavCenterX, CAVE_FLOOR_Y - 0.4, shellCenterZ);
  cavernGroup.add(floorDisc);

  const gladeSpecs: { x: number; z: number; rx: number; rz: number; rot: number; yOff: number; color: string }[] = [
    { x: CAVE_POND_CENTER_X + 0.5, z: CAVE_POND_CENTER_Z, rx: 8.6, rz: 6.8, rot: 0.2, yOff: 0.012, color: '#1E4645' },
    { x: cavCenterX - 3.2, z: cavCenterZ - 11.8, rx: 10.4, rz: 6.8, rot: -0.25, yOff: 0.016, color: '#224A42' },
    { x: cavCenterX + 10.6, z: cavCenterZ - 2.4, rx: 8.2, rz: 9.2, rot: 0.42, yOff: 0.02, color: '#273F52' },
    { x: cavCenterX - 9.2, z: CAVE_STAIR_BOT_Z - 3.6, rx: 5.4, rz: 4.2, rot: -0.35, yOff: 0.024, color: '#214842' },
    { x: cavCenterX + 9.2, z: CAVE_STAIR_BOT_Z - 3.8, rx: 5.8, rz: 4.4, rot: 0.3, yOff: 0.026, color: '#254252' },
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
  // 4. HANGING CEILING LANTERNS (4 SPARSE WARM LANTERNS)
  // ---------------------------------------------------------------------------
  const lanternFlames: THREE.Mesh[] = [];
  const buildHangingLantern = (x: number, z: number, targetY: number) => {
    const ceilY = getCeilingYAt(x, z);
    const hangLen = Math.max(1.2, ceilY - targetY);
    const lGrp = new THREE.Group();
    lGrp.position.set(x, ceilY, z);

    const anchorCap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), ironMat);
    anchorCap.scale.set(1.2, 0.55, 1.2);
    anchorCap.position.y = -0.06;

    const chainRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, hangLen, 5),
      ironMat,
    );
    chainRod.position.y = -hangLen * 0.5;

    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
      ironMat,
    );
    hood.scale.set(1.05, 0.65, 1.05);
    hood.position.y = -hangLen - 0.1;

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.11, 0.25, 8),
      lanternGlowMat,
    );
    glass.position.y = -hangLen - 0.22;

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.11, 0.06, 8),
      lanternRimMat,
    );
    rim.position.y = -hangLen - 0.37;

    lGrp.add(anchorCap, chainRod, hood, glass, rim);
    cavernGroup.add(lGrp);
    lanternFlames.push(glass);
  };

  buildHangingLantern(CAVE_PORTAL_X - 1.55, stairBotZ + 2.2, CAVE_FLOOR_Y + 4.4);
  buildHangingLantern(CAVE_POND_CENTER_X + 3.6, CAVE_POND_CENTER_Z + 1.8, CAVE_FLOOR_Y + 4.3);
  buildHangingLantern(cavCenterX + 3.2, cavCenterZ - 1.2, CAVE_FLOOR_Y + 4.6);
  buildHangingLantern(cavCenterX - 2.4, cavCenterZ - 12.2, CAVE_FLOOR_Y + 4.5);

  // ---------------------------------------------------------------------------
  // 5. SMOOTH PERIMETER ROCK LEDGES (ZERO SPIKY STALACTITES OR CRYSTAL CONES!)
  // ---------------------------------------------------------------------------
  const rockMatA = createLambertMaterial('#353C4E');
  const rockMatB = createLambertMaterial('#3E475C');
  const boulderClusterGeo = new THREE.DodecahedronGeometry(1.0, 1);

  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2 + 0.14;
    if (Math.sin(angle) > 0.78) continue;

    const scaleAtAngle = getCaveWallScale(angle, 0);
    const rx = cavCenterX + Math.cos(angle) * shellRx * scaleAtAngle * 0.96;
    const rz = shellCenterZ + Math.sin(angle) * shellRz * scaleAtAngle * 0.96;
    const h = 3.2 + (i % 4) * 1.15;

    const ledgeRock = new THREE.Mesh(boulderClusterGeo, i % 2 === 0 ? rockMatA : rockMatB);
    ledgeRock.scale.set(2.1 + (i % 2) * 0.65, h * 0.56, 1.9 + ((i + 1) % 2) * 0.5);
    ledgeRock.rotation.set((i % 3) * 0.14, angle + 0.5, ((i + 1) % 3) * 0.12);
    ledgeRock.position.set(rx, CAVE_FLOOR_Y + h * 0.4, rz);
    cavernGroup.add(ledgeRock);
  }

  // ---------------------------------------------------------------------------
  // 6. CLEAN WALL-INTEGRATED EXIT DOORWAY & STONE STAIRS (SOFTER AMBIENT GLOW)
  // ---------------------------------------------------------------------------
  const exitArchY = portalBaseY;
  const exitArchZ = stairTopZ + 0.56;

  const portalStoneMat = createLambertMaterial('#2D3445');
  const portalLintelMat = createLambertMaterial('#3A4256');
  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.38, 0.76), portalStoneMat);
  leftJamb.position.set(CAVE_PORTAL_X - 1.24, exitArchY + 1.18, exitArchZ - 0.12);
  const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.38, 0.76), portalStoneMat);
  rightJamb.position.set(CAVE_PORTAL_X + 1.24, exitArchY + 1.18, exitArchZ - 0.12);
  const topLintel = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.34, 0.82), portalLintelMat);
  topLintel.position.set(CAVE_PORTAL_X, exitArchY + 2.42, exitArchZ - 0.12);

  const lintelMoss = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.48),
    extMossMatB,
  );
  lintelMoss.scale.set(1.5, 0.25, 0.55);
  lintelMoss.position.set(CAVE_PORTAL_X, exitArchY + 2.58, exitArchZ - 0.08);
  cavernGroup.add(leftJamb, rightJamb, topLintel, lintelMoss);

  const exitGlowDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.12, 2.28),
    new THREE.MeshBasicMaterial({ color: '#7CA4C4', side: THREE.DoubleSide }),
  );
  exitGlowDoor.position.set(CAVE_PORTAL_X, exitArchY + 1.14, exitArchZ - 0.34);
  cavernGroup.add(exitGlowDoor);

  const slabMats = [stepStoneMatA, stepStoneMatB, stepStoneMatC];
  const curbRockGeo = new THREE.DodecahedronGeometry(0.28, 1);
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

  // Flat scenic stepping flagstones leading across the cavern
  const tileGeo = new THREE.CylinderGeometry(1.05, 1.15, 0.045, 9);
  const tileMat = createLambertMaterial('#485064');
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
  // 7. NATURAL CAVE FISHING POND + WATERFALL BOULDER + GREEN LOTUSES ONLY!
  //    (River-matched blue water, NO ripple rings, random shoreline rocks)
  // ---------------------------------------------------------------------------
  const pondX = CAVE_POND_CENTER_X;
  const pondZ = CAVE_POND_CENTER_Z;
  const pondRx = CAVE_POND_RX;
  const pondRz = CAVE_POND_RZ;
  const pondGroup = new THREE.Group();
  pondGroup.position.set(pondX, CAVE_FLOOR_Y, pondZ);
  cavernGroup.add(pondGroup);

  const caveWaterTextures = createRiverWaterTextures();

  // Deep recessed underwater bed
  const pondBasinMat = new THREE.MeshBasicMaterial({ color: '#0A3352' });
  const pondBasin = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28), pondBasinMat);
  pondBasin.rotation.x = -Math.PI * 0.5;
  pondBasin.scale.set(pondRx, pondRz, 1);
  pondBasin.position.y = 0.014;
  pondGroup.add(pondBasin);

  // Vertex-colored river-matched pond water disc (same azure-teal gradient as surface brook!)
  const wSegs = 28;
  const wRings = 5;
  const wPos: number[] = [0, 0.042, 0];
  const wUvs: number[] = [0.5, 0.5];
  const wCols: number[] = [];
  const wIdx: number[] = [];
  const cPondDeep = new THREE.Color('#147AB4');
  const cPondMid = new THREE.Color('#2AA3D8');
  const cPondEdge = new THREE.Color('#4AC2EC');
  wCols.push(cPondDeep.r, cPondDeep.g, cPondDeep.b);

  for (let r = 1; r <= wRings; r++) {
    const frac = r / wRings;
    tmpC.copy(cPondDeep).lerp(cPondMid, smoothstep(0.15, 0.72, frac));
    tmpC.lerp(cPondEdge, smoothstep(0.7, 1.0, frac));
    for (let s = 0; s < wSegs; s++) {
      const a = (s / wSegs) * Math.PI * 2;
      const wobble = r === wRings ? 1 + Math.sin(a * 3 + 0.4) * 0.035 : 1;
      const px = Math.cos(a) * pondRx * frac * wobble;
      const pz = Math.sin(a) * pondRz * frac * wobble;
      wPos.push(px, 0.042, pz);
      wUvs.push(0.5 + Math.cos(a) * frac * 1.4, 0.5 + Math.sin(a) * frac * 1.4);
      wCols.push(tmpC.r, tmpC.g, tmpC.b);
    }
  }
  // Center triangle fan
  for (let s = 0; s < wSegs; s++) {
    const next = (s + 1) % wSegs;
    wIdx.push(0, 1 + next, 1 + s);
  }
  // Outer rings
  for (let r = 1; r < wRings; r++) {
    const rowA = 1 + (r - 1) * wSegs;
    const rowB = 1 + r * wSegs;
    for (let s = 0; s < wSegs; s++) {
      const next = (s + 1) % wSegs;
      wIdx.push(rowA + s, rowA + next, rowB + next);
      wIdx.push(rowA + s, rowB + next, rowB + s);
    }
  }

  const pondWaterGeo = new THREE.BufferGeometry();
  pondWaterGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
  pondWaterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wUvs, 2));
  pondWaterGeo.setAttribute('color', new THREE.Float32BufferAttribute(wCols, 3));
  pondWaterGeo.setIndex(wIdx);
  pondWaterGeo.computeVertexNormals();

  const pondWaterMat = createLambertMaterial('#FFFFFF', {
    map: caveWaterTextures.streamTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  });
  const pondWater = new THREE.Mesh(pondWaterGeo, pondWaterMat);
  pondWater.renderOrder = 3;
  pondGroup.add(pondWater);

  // Subtle natural earthen pond bank rim (soft organic shore border, no uniform rock ring!)
  const pondBankMat = createLambertMaterial('#354B4C');
  const bankRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.1, 28),
    pondBankMat,
  );
  bankRing.rotation.x = -Math.PI * 0.5;
  bankRing.scale.set(pondRx, pondRz, 1);
  bankRing.position.y = 0.026;
  pondGroup.add(bankRing);

  // Big Mossy Waterfall Boulder Outcrop on the NW shore pouring water down into the pond!
  const wfWorldX = pondX - 3.35;
  const wfWorldZ = pondZ - 2.15;
  const wfLocalX = -3.35;
  const wfLocalZ = -2.15;
  const wfYaw = Math.atan2(0 - wfLocalX, 0 - wfLocalZ); // faces inward toward pond center

  const wfGroup = new THREE.Group();
  wfGroup.position.set(wfLocalX, 0, wfLocalZ);
  wfGroup.rotation.y = wfYaw;

  const wfRockMatA = createToonMaterial('#4B5569');
  const wfRockMatB = createToonMaterial('#3B4457');
  const wfMossMat = createToonMaterial('#3D8B54');

  const mainMass = new THREE.Mesh(
    createStratifiedRockGeometry(771, 1.55, 1.35, 1.28),
    wfRockMatA,
  );
  mainMass.position.set(0, 0.95, -0.22);
  wfGroup.add(mainMass);

  const upperShelf = new THREE.Mesh(
    createStratifiedRockGeometry(772, 1.18, 0.85, 1.05),
    wfRockMatB,
  );
  upperShelf.position.set(-0.22, 1.85, -0.34);
  upperShelf.rotation.y = 0.45;
  wfGroup.add(upperShelf);

  const sideFlankL = new THREE.Mesh(
    createStratifiedRockGeometry(773, 0.88, 0.72, 0.82),
    wfRockMatB,
  );
  sideFlankL.position.set(-1.12, 0.54, 0.14);
  wfGroup.add(sideFlankL);

  const sideFlankR = new THREE.Mesh(
    createStratifiedRockGeometry(774, 0.82, 0.65, 0.76),
    wfRockMatA,
  );
  sideFlankR.position.set(1.06, 0.48, 0.18);
  wfGroup.add(sideFlankR);

  // Lush mossy caps crowning the waterfall rock
  const wfMossCapA = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5),
    wfMossMat,
  );
  wfMossCapA.scale.set(1.15, 0.36, 0.95);
  wfMossCapA.position.set(-0.18, 2.38, -0.3);
  const wfMossCapB = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
    wfMossMat,
  );
  wfMossCapB.scale.set(1.05, 0.34, 0.88);
  wfMossCapB.position.set(0.82, 1.38, 0.04);
  wfGroup.add(wfMossCapA, wfMossCapB);

  // Curved cascading waterfall ribbon pouring smoothly from the top rock ledge into the pond
  const fallRows = 12;
  const fallCols = 6;
  const fPos: number[] = [];
  const fUvs: number[] = [];
  const fCols: number[] = [];
  const fIdx: number[] = [];
  const cFallFoam = new THREE.Color('#DDF8FF');
  for (let r = 0; r <= fallRows; r++) {
    const t = r / fallRows;
    const wy = THREE.MathUtils.lerp(2.05, 0.02, Math.pow(t, 0.92));
    const wz = t < 0.2 ? THREE.MathUtils.lerp(0.08, 0.62, t / 0.2) : 0.62 + (t - 0.2) * 0.65;
    const halfW = THREE.MathUtils.lerp(0.42, 0.62, t);
    for (let c = 0; c < fallCols; c++) {
      const u = (c / (fallCols - 1)) * 2 - 1;
      const absU = Math.abs(u);
      const curveZ = (1 - absU * absU) * 0.12;
      fPos.push(u * halfW, wy, wz + curveZ);
      fUvs.push(c / (fallCols - 1), t * 1.8);
      tmpC.copy(cPondDeep).lerp(cPondEdge, smoothstep(0.2, 0.72, absU));
      const crest = t < 0.14 ? (1 - t / 0.14) * 0.52 : 0;
      const splash = t > 0.82 ? ((t - 0.82) / 0.18) * 0.68 : 0;
      tmpC.lerp(cFallFoam, Math.max(smoothstep(0.7, 1.0, absU), crest, splash));
      fCols.push(tmpC.r, tmpC.g, tmpC.b);
    }
    if (r < fallRows) {
      for (let c = 0; c < fallCols - 1; c++) {
        const a = r * fallCols + c;
        const b = a + 1;
        const d = (r + 1) * fallCols + c;
        const e = d + 1;
        fIdx.push(a, d, e, a, e, b);
      }
    }
  }
  const fallGeo = new THREE.BufferGeometry();
  fallGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
  fallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUvs, 2));
  fallGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCols, 3));
  fallGeo.setIndex(fIdx);
  fallGeo.computeVertexNormals();
  const fallWaterMat = createLambertMaterial('#FFFFFF', {
    map: caveWaterTextures.fallTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const caveWaterfallMesh = new THREE.Mesh(fallGeo, fallWaterMat);
  caveWaterfallMesh.renderOrder = 4;
  wfGroup.add(caveWaterfallMesh);

  // Soft splash foam puffs right where the waterfall hits the pond
  const wfFoamMat = createToonMaterial('#E8FAFF', { transparent: true, opacity: 0.82 });
  const wfSplashPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), wfFoamMat);
    puff.scale.set(1.25, 0.42, 0.95);
    puff.position.set(-0.42 + i * 0.28, 0.06, 1.24 + (i % 2) * 0.14);
    wfGroup.add(puff);
    wfSplashPuffs.push(puff);
  }
  pondGroup.add(wfGroup);

  // Natural scattered shoreline boulder clusters (organic random clusters with open mossy banks, NOT a ring!)
  const shoreClusterSpecs: [number, number, number, number][] = [
    // Cluster near waterfall right bank
    [1.82, 0.94, 0.62, 0.2],
    [1.96, 1.12, 0.48, 1.3],
    // Cluster on North-East pond edge
    [0.85, 0.98, 0.68, 2.4],
    [0.72, 1.06, 0.44, 0.7],
    [0.98, 0.9, 0.38, 1.9],
    // Lone weathered stones on South-East shore
    [-0.45, 0.96, 0.56, 0.9],
    [-0.6, 1.04, 0.36, 2.1],
    // Small cluster on South-West corner
    [-2.05, 0.95, 0.52, 1.5],
    [-2.22, 1.02, 0.38, 2.8],
    // Cluster on East bank
    [0.14, 1.02, 0.6, 0.4],
    [0.28, 1.08, 0.35, 1.7],
  ];
  const shoreMatA = createToonMaterial('#4B5568');
  const shoreMatB = createToonMaterial('#3B4354');
  shoreClusterSpecs.forEach(([ang, radialMult, sc, rotY], i) => {
    const rx = Math.cos(ang) * pondRx * radialMult;
    const rz = Math.sin(ang) * pondRz * radialMult;
    const rock = new THREE.Mesh(
      createStratifiedRockGeometry(900 + i, 0.65 * sc, 0.42 * sc, 0.58 * sc),
      i % 2 === 0 ? shoreMatA : shoreMatB,
    );
    rock.rotation.set((i % 3) * 0.08, rotY, ((i + 1) % 3) * 0.06);
    rock.position.set(rx, 0.14 * sc, rz);
    pondGroup.add(rock);
  });

  // Pond Surface Flora: ONLY Green Lily Pads ("lá sen") & Green Lotus Blooms ("hoa sen màu xanh lục")!
  const lilyPadMatA = createToonMaterial('#46A74F');
  const lilyPadMatB = createToonMaterial('#58BA60');
  const lotusGreenOuterMat = createToonMaterial('#6CD170');
  const lotusGreenInnerMat = createToonMaterial('#9EEBA0');
  const lotusGreenCenterMat = createToonMaterial('#C8F7C5');

  const padShape = new THREE.Shape();
  padShape.moveTo(0, 0);
  padShape.absarc(0, 0, 1, 0.18, Math.PI * 2 - 0.18, false);
  padShape.lineTo(0, 0);
  const notchPadGeo = new THREE.ExtrudeGeometry(padShape, {
    depth: 0.022,
    bevelEnabled: false,
    curveSegments: 14,
  });
  notchPadGeo.rotateX(-Math.PI * 0.5);

  const lotusPetalGeo = new THREE.SphereGeometry(0.11, 8, 6);
  lotusPetalGeo.scale(0.62, 0.45, 1.38);

  const buildGreenLotusBloom = (scale: number, isBud: boolean) => {
    const bg = new THREE.Group();
    bg.scale.setScalar(scale);

    const outerCount = isBud ? 5 : 6;
    for (let p = 0; p < outerCount; p++) {
      const a = (p / outerCount) * Math.PI * 2;
      const pet = new THREE.Mesh(lotusPetalGeo, lotusGreenOuterMat);
      const tilt = isBud ? 0.92 : 0.42;
      pet.position.set(
        Math.sin(a) * (isBud ? 0.065 : 0.125),
        isBud ? 0.085 : 0.045,
        Math.cos(a) * (isBud ? 0.065 : 0.125),
      );
      pet.rotation.set(tilt, a, 0);
      bg.add(pet);
    }

    if (!isBud) {
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + 0.3;
        const inner = new THREE.Mesh(lotusPetalGeo, lotusGreenInnerMat);
        inner.scale.setScalar(0.76);
        inner.position.set(Math.sin(a) * 0.075, 0.085, Math.cos(a) * 0.075);
        inner.rotation.set(0.78, a, 0);
        bg.add(inner);
      }
      const pod = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 8, 6),
        lotusGreenCenterMat,
      );
      pod.scale.set(1, 0.72, 1);
      pod.position.y = 0.095;
      bg.add(pod);
    }
    return bg;
  };

  const lilySpecs: { x: number; z: number; scale: number; rot: number; lotus: 'none' | 'bloom' | 'bud' }[] = [
    { x: -1.35, z: 1.45, scale: 0.48, rot: 0.4, lotus: 'bloom' },
    { x: -0.65, z: 1.95, scale: 0.36, rot: 2.1, lotus: 'none' },
    { x: 1.75, z: -1.15, scale: 0.46, rot: 1.2, lotus: 'bloom' },
    { x: 2.35, z: -0.6, scale: 0.34, rot: 3.4, lotus: 'bud' },
    { x: -0.55, z: -1.65, scale: 0.44, rot: 4.1, lotus: 'none' },
    { x: 0.25, z: -1.45, scale: 0.38, rot: 0.9, lotus: 'bud' },
    { x: 1.85, z: 1.15, scale: 0.46, rot: 2.6, lotus: 'bloom' },
    { x: 1.15, z: 1.65, scale: 0.33, rot: 5.0, lotus: 'none' },
    { x: 0.15, z: 0.65, scale: 0.42, rot: 1.7, lotus: 'none' },
  ];
  lilySpecs.forEach((lp, i) => {
    const pad = new THREE.Mesh(
      notchPadGeo,
      i % 2 === 0 ? lilyPadMatA : lilyPadMatB,
    );
    pad.scale.set(lp.scale, 1, lp.scale * 0.92);
    pad.position.set(lp.x, 0.048, lp.z);
    pad.rotation.y = lp.rot;
    pondGroup.add(pad);

    if (lp.lotus !== 'none') {
      const lotus = buildGreenLotusBloom(0.95, lp.lotus === 'bud');
      lotus.position.set(lp.x + 0.04, 0.062, lp.z - 0.02);
      lotus.rotation.y = lp.rot * 0.7;
      pondGroup.add(lotus);
    }
  });

  // ---------------------------------------------------------------------------
  // 8. CAVE FLORA: ONLY SMOOTH GLOWING MUSHROOMS, CUTE TENTACLE BUSHES & DETAILED FLOWER BUSHES!
  //    (Zero spiky cones, crystals, or jagged grasses anywhere!)
  // ---------------------------------------------------------------------------
  // 8A. Soft Rounded Moss Cushions (1 draw call for 52 soft moss cushions)
  const mossPillowGeo = new THREE.SphereGeometry(0.32, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const mossPillowMat = createLambertMaterial('#2B7B6B', {
    emissive: '#0D4A3F',
    emissiveIntensity: 0.2,
  });
  const mossPillowInst = new THREE.InstancedMesh(mossPillowGeo, mossPillowMat, 52);
  const mossRng = seededRand(5150);
  let mossPlaced = 0;
  for (let i = 0; i < 52; i++) {
    const spot = CAVE_FLORA_SPOTS[i % CAVE_FLORA_SPOTS.length];
    const ang = mossRng() * Math.PI * 2;
    const dist = 0.52 + mossRng() * 0.95;
    const mx = spot.x + Math.cos(ang) * dist;
    const mz = spot.z + Math.sin(ang) * dist;
    const pNorm = Math.hypot((mx - pondX) / (pondRx + 0.9), (mz - pondZ) / (pondRz + 0.9));
    if (pNorm < 1.0) continue;
    const sc = 0.72 + mossRng() * 0.76;
    _motePos.set(mx, CAVE_FLOOR_Y + 0.01, mz);
    _moteEuler.set(0, mossRng() * Math.PI * 2, 0);
    _moteQuat.setFromEuler(_moteEuler);
    _moteScale.set(sc, sc * 0.45, sc * 0.9);
    _moteMat4.compose(_motePos, _moteQuat, _moteScale);
    mossPillowInst.setMatrixAt(mossPlaced++, _moteMat4);
  }
  mossPillowInst.count = mossPlaced;
  mossPillowInst.instanceMatrix.needsUpdate = true;
  mossPillowInst.computeBoundingSphere();
  cavernGroup.add(mossPillowInst);

  // 8B. Harvestable Glowing Cave Mushrooms (12 interactive nodes + regrow ticked in cave update!)
  const harvestNodes: HarvestNodeHandle[] = [];
  const CAVE_MUSHROOM_REGROW_MS = 24000;
  const caveRegrowTimers = new Map<string, number>();

  CAVE_HARVEST_MUSHROOM_SPECS.forEach((ms, idx) => {
    const mushMesh = buildMushroom3DMesh(ms.id);
    mushMesh.position.set(ms.x, CAVE_FLOOR_Y - 0.01, ms.z);
    mushMesh.rotation.y = idx * 1.15;
    mushMesh.scale.setScalar(ms.scale);
    cavernGroup.add(mushMesh);

    const nodeId = `cave_mushroom_${idx}`;
    const handle: HarvestNodeHandle = {
      id: nodeId,
      kind: 'mushroom',
      mushroomId: ms.id,
      available: true,
      x: ms.x,
      y: CAVE_FLOOR_Y,
      z: ms.z,
      radius: 0.4,
      plateau: 'cave',
      applyShake: (wobbleX: number, wobbleZ: number) => {
        mushMesh.rotation.x = wobbleX;
        mushMesh.rotation.z = wobbleZ;
      },
      harvestMushroom: (nowMs: number) => {
        if (!handle.available) return false;
        handle.available = false;
        caveRegrowTimers.set(nodeId, nowMs + CAVE_MUSHROOM_REGROW_MS);
        mushMesh.visible = false;
        return true;
      },
      updateRegrow: (nowMs: number) => {
        const readyAt = caveRegrowTimers.get(nodeId) ?? 0;
        if (!handle.available && readyAt > 0 && nowMs >= readyAt) {
          handle.available = true;
          caveRegrowTimers.delete(nodeId);
          mushMesh.visible = true;
        }
      },
    };
    harvestNodes.push(handle);
  });

  // Ambient Decorative Smooth Bioluminescent Mushroom Clusters (24 soft clusters, 2 instanced draw calls)
  const decoStemParts: THREE.BufferGeometry[] = [];
  const decoCapParts: THREE.BufferGeometry[] = [];
  const decoSpecs: [number, number, number, number][] = [
    [0, 0, 0.24, 0.14],
    [-0.14, 0.07, 0.16, 0.095],
    [0.13, -0.06, 0.14, 0.082],
  ];
  for (const [ox, oz, h, r] of decoSpecs) {
    const st = new THREE.CylinderGeometry(r * 0.3, r * 0.45, h, 9);
    st.translate(ox, h * 0.5, oz);
    decoStemParts.push(st);
    const cp = new THREE.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58);
    cp.scale(1.08, 0.85, 1.08);
    cp.translate(ox, h * 0.94, oz);
    decoCapParts.push(cp);
  }
  const decoStemGeo = mergeClean(decoStemParts);
  const decoCapGeo = mergeClean(decoCapParts);
  const decoStemInst = new THREE.InstancedMesh(
    decoStemGeo,
    createToonMaterial('#E8F5FA'),
    24,
  );
  const decoCapInst = new THREE.InstancedMesh(
    decoCapGeo,
    createToonMaterial('#FFFFFF', { emissive: '#1E5B70', emissiveIntensity: 0.28 }),
    24,
  );
  const decoCapColors = [
    new THREE.Color('#5CE1E6'),
    new THREE.Color('#C084FC'),
    new THREE.Color('#7DD3FC'),
    new THREE.Color('#6EE7B7'),
  ];
  const decoRng = seededRand(6421);
  let decoPlaced = 0;
  let decoGuard = 0;
  while (decoPlaced < 24 && decoGuard < 400) {
    decoGuard++;
    const a = decoRng() * Math.PI * 2;
    const rr = 0.22 + Math.sqrt(decoRng()) * 0.72;
    const mx = cavCenterX + Math.cos(a) * cavWalkRx * rr;
    const mz = cavCenterZ + Math.sin(a) * cavWalkRz * rr;
    if (Math.hypot((mx - pondX) / (pondRx + 1.2), (mz - pondZ) / (pondRz + 1.2)) < 1) continue;
    if (mz > stairBotZ - 1.2 && Math.abs(mx - CAVE_PORTAL_X) < 2.6) continue;
    const sc = 0.85 + decoRng() * 0.65;
    _motePos.set(mx, CAVE_FLOOR_Y, mz);
    _moteEuler.set(0, decoRng() * Math.PI * 2, 0);
    _moteQuat.setFromEuler(_moteEuler);
    _moteScale.setScalar(sc);
    _moteMat4.compose(_motePos, _moteQuat, _moteScale);
    decoStemInst.setMatrixAt(decoPlaced, _moteMat4);
    decoCapInst.setMatrixAt(decoPlaced, _moteMat4);
    decoCapInst.setColorAt(decoPlaced, decoCapColors[decoPlaced % decoCapColors.length]);
    decoPlaced++;
  }
  decoStemInst.count = decoPlaced;
  decoCapInst.count = decoPlaced;
  decoStemInst.instanceMatrix.needsUpdate = true;
  decoCapInst.instanceMatrix.needsUpdate = true;
  if (decoCapInst.instanceColor) decoCapInst.instanceColor.needsUpdate = true;
  decoStemInst.computeBoundingSphere();
  decoCapInst.computeBoundingSphere();
  cavernGroup.add(decoStemInst, decoCapInst);

  // 8C. Cute Bioluminescent Tentacle Bushes ("Các bụi cây xúc tu cute")
  if (CAVE_TENTACLE_BUSH_SPOTS.length > 0) {
    const baseParts: THREE.BufferGeometry[] = [];
    const stalkParts: THREE.BufferGeometry[] = [];
    const bulbParts: THREE.BufferGeometry[] = [];

    const mound = new THREE.SphereGeometry(0.32, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
    mound.scale(1.12, 0.72, 1.12);
    mound.translate(0, 0.02, 0);
    baseParts.push(mound);

    for (let t = 0; t < 5; t++) {
      const a = (t / 5) * Math.PI * 2 + 0.25;
      const reach = t === 0 ? 0.14 : 0.34 + (t % 2) * 0.08;
      const height = t === 0 ? 0.68 : 0.44 + (t % 2) * 0.11;
      const tipX = Math.cos(a) * reach;
      const tipZ = Math.sin(a) * reach;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.08, 0.08, Math.sin(a) * 0.08),
        new THREE.Vector3(Math.cos(a) * reach * 0.45, height * 0.65, Math.sin(a) * reach * 0.45),
        new THREE.Vector3(tipX, height, tipZ),
      ]);
      const tube = new THREE.TubeGeometry(curve, 9, t === 0 ? 0.048 : 0.038, 7, false);
      stalkParts.push(tube);

      const bulb = new THREE.SphereGeometry(t === 0 ? 0.085 : 0.068, 9, 7);
      bulb.translate(tipX, height + 0.015, tipZ);
      bulbParts.push(bulb);
    }

    const tBaseGeo = mergeClean(baseParts);
    const tStalkGeo = mergeClean(stalkParts);
    const tBulbGeo = mergeClean(bulbParts);

    const tBaseInst = new THREE.InstancedMesh(
      tBaseGeo,
      createToonMaterial('#1F6B60'),
      CAVE_TENTACLE_BUSH_SPOTS.length,
    );
    const tStalkInst = new THREE.InstancedMesh(
      tStalkGeo,
      createToonMaterial('#34B8A2'),
      CAVE_TENTACLE_BUSH_SPOTS.length,
    );
    const tBulbInst = new THREE.InstancedMesh(
      tBulbGeo,
      createToonMaterial('#FFFFFF', { emissive: '#22A89C', emissiveIntensity: 0.32 }),
      CAVE_TENTACLE_BUSH_SPOTS.length,
    );
    const bulbPalettes = [
      new THREE.Color('#7EE8FA'),
      new THREE.Color('#FBCFE8'),
      new THREE.Color('#DDD6FE'),
      new THREE.Color('#A7F3D0'),
    ];

    CAVE_TENTACLE_BUSH_SPOTS.forEach((sp, i) => {
      _motePos.set(sp.x, sp.y, sp.z);
      _moteEuler.set(0, i * 1.15, 0);
      _moteQuat.setFromEuler(_moteEuler);
      _moteScale.setScalar(sp.scale);
      _moteMat4.compose(_motePos, _moteQuat, _moteScale);
      tBaseInst.setMatrixAt(i, _moteMat4);
      tStalkInst.setMatrixAt(i, _moteMat4);
      tBulbInst.setMatrixAt(i, _moteMat4);
      tBulbInst.setColorAt(i, bulbPalettes[i % bulbPalettes.length]);
    });
    [tBaseInst, tStalkInst, tBulbInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      cavernGroup.add(inst);
    });
    if (tBulbInst.instanceColor) tBulbInst.instanceColor.needsUpdate = true;
  }

  // 8D. Detailed Cave Flower Bushes ("Hoa và các bụi hoa chi tiết" — 4 instanced draw calls total!)
  if (CAVE_FLOWER_BUSH_SPOTS.length > 0) {
    // 1) Leafy shrub mound + small skirt leaves
    const shrubParts: THREE.BufferGeometry[] = [];
    const mainShrub = new THREE.SphereGeometry(0.46, 12, 9);
    mainShrub.scale(1.14, 0.72, 1.08);
    mainShrub.translate(0, 0.25, 0);
    shrubParts.push(mainShrub);

    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2 + 0.35;
      const lobe = new THREE.SphereGeometry(0.28, 10, 7);
      lobe.scale(1.06, 0.78, 1.06);
      lobe.translate(Math.cos(ca) * 0.28, 0.18, Math.sin(ca) * 0.28);
      shrubParts.push(lobe);
    }
    const shrubGeo = mergeClean(shrubParts);
    const shrubInst = new THREE.InstancedMesh(
      shrubGeo,
      createToonMaterial('#FFFFFF'),
      CAVE_FLOWER_BUSH_SPOTS.length,
    );
    const shrubGreens = [
      new THREE.Color('#2E8B57'),
      new THREE.Color('#359C64'),
      new THREE.Color('#2A7C62'),
    ];

    // 2) Detailed 5-petal flower head (calyx + 5 smooth curved petals + warm glowing stamen)
    const calyxParts: THREE.BufferGeometry[] = [];
    const petalParts: THREE.BufferGeometry[] = [];
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const sepal = new THREE.SphereGeometry(0.042, 6, 5);
      sepal.scale(0.85, 0.24, 1.3);
      sepal.rotateY(a);
      sepal.translate(Math.sin(a) * 0.048, -0.008, Math.cos(a) * 0.048);
      calyxParts.push(sepal);

      const pet = new THREE.SphereGeometry(0.056, 8, 6);
      pet.scale(0.82, 0.3, 1.38);
      pet.rotateX(0.22);
      pet.rotateY(a);
      pet.translate(Math.sin(a) * 0.072, 0.012, Math.cos(a) * 0.072);
      petalParts.push(pet);
    }
    const detailedCalyxGeo = mergeClean(calyxParts);
    const detailedPetalGeo = mergeClean(petalParts);
    const detailedStamenGeo = new THREE.SphereGeometry(0.036, 8, 6);
    detailedStamenGeo.translate(0, 0.024, 0);

    // 7 detailed flowers per bush (5 perched on shrub crown + 2 blossoming at base)
    const FLOWERS_PER_BUSH = 7;
    const totalFlowers = CAVE_FLOWER_BUSH_SPOTS.length * FLOWERS_PER_BUSH;
    const calyxInst = new THREE.InstancedMesh(
      detailedCalyxGeo,
      createToonMaterial('#47A857'),
      totalFlowers,
    );
    const petalInst = new THREE.InstancedMesh(
      detailedPetalGeo,
      createToonMaterial('#FFFFFF', { emissive: '#3B2C54', emissiveIntensity: 0.14 }),
      totalFlowers,
    );
    const stamenInst = new THREE.InstancedMesh(
      detailedStamenGeo,
      createToonMaterial('#FDE08D', { emissive: '#CA8A04', emissiveIntensity: 0.26 }),
      totalFlowers,
    );

    const flowerColorPalette = [
      new THREE.Color('#FFB8D2'), // Sakura pink
      new THREE.Color('#C4B5FD'), // Soft lavender
      new THREE.Color('#99F6E4'), // Mint aqua
      new THREE.Color('#FDE68A'), // Cream buttercup
      new THREE.Color('#BAE6FD'), // Periwinkle sky
    ];

    const crownOffsets: [number, number, number, number, number, number][] = [
      [0.0, 0.56, 0.04, 0.12, 0.0, 1.15],
      [0.3, 0.42, 0.16, 0.48, 0.5, 1.0],
      [-0.32, 0.4, 0.12, 0.45, -0.55, 0.98],
      [0.14, 0.43, -0.28, -0.45, 0.25, 0.96],
      [-0.2, 0.39, -0.24, -0.4, -0.35, 0.92],
      // 2 skirt ground blossoms around bush base
      [0.54, 0.06, 0.36, 0.08, 0.35, 0.95],
      [-0.52, 0.06, 0.4, 0.1, -0.4, 0.92],
    ];

    let fIdx = 0;
    CAVE_FLOWER_BUSH_SPOTS.forEach((sp, bIdx) => {
      _motePos.set(sp.x, sp.y, sp.z);
      _moteEuler.set(0, bIdx * 0.9, 0);
      _moteQuat.setFromEuler(_moteEuler);
      _moteScale.setScalar(sp.scale);
      _moteMat4.compose(_motePos, _moteQuat, _moteScale);
      shrubInst.setMatrixAt(bIdx, _moteMat4);
      shrubInst.setColorAt(bIdx, shrubGreens[bIdx % shrubGreens.length]);

      for (let k = 0; k < FLOWERS_PER_BUSH; k++) {
        const [ox, oy, oz, rx, rz, fSc] = crownOffsets[k];
        const cosB = Math.cos(bIdx * 0.9);
        const sinB = Math.sin(bIdx * 0.9);
        const wx = sp.x + (ox * cosB + oz * sinB) * sp.scale;
        const wz = sp.z + (-ox * sinB + oz * cosB) * sp.scale;
        _motePos.set(wx, sp.y + oy * sp.scale, wz);
        _moteEuler.set(rx, bIdx * 0.9 + k * 0.7, rz);
        _moteQuat.setFromEuler(_moteEuler);
        _moteScale.setScalar(sp.scale * fSc);
        _moteMat4.compose(_motePos, _moteQuat, _moteScale);
        calyxInst.setMatrixAt(fIdx, _moteMat4);
        petalInst.setMatrixAt(fIdx, _moteMat4);
        stamenInst.setMatrixAt(fIdx, _moteMat4);
        petalInst.setColorAt(fIdx, flowerColorPalette[(bIdx + k) % flowerColorPalette.length]);
        fIdx++;
      }
    });

    [shrubInst, calyxInst, petalInst, stamenInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      cavernGroup.add(inst);
    });
    if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
    if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  }

  // 8E. Floating Bioluminescent Fairy Motes (soft ambient glow, zero GC)
  const MOTE_COUNT = 28;
  const moteGeo = new THREE.SphereGeometry(0.046, 6, 5);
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
    new THREE.Color('#DDD6FE'),
    new THREE.Color('#FDE68A'),
  ];
  const moteRng = seededRand(9090);
  for (let i = 0; i < MOTE_COUNT; i++) {
    const anchor = CAVE_FLORA_SPOTS[i % CAVE_FLORA_SPOTS.length];
    moteData.push({
      bx: anchor.x + (moteRng() - 0.5) * 2.2,
      by: CAVE_FLOOR_Y + 0.7 + moteRng() * 2.1,
      bz: anchor.z + (moteRng() - 0.5) * 2.2,
      phase: moteRng() * Math.PI * 2,
      speed: 0.7 + moteRng() * 0.75,
      amp: 0.35 + moteRng() * 0.4,
    });
    moteInst.setColorAt(i, moteColors[i % moteColors.length]);
  }
  if (moteInst.instanceColor) moteInst.instanceColor.needsUpdate = true;
  cavernGroup.add(moteInst);

  // ---------------------------------------------------------------------------
  // 9. NATURAL CAVERN ORE BOULDERS + GOLD & DIAMOND ACCENTS (ROUNDED BOULDERS, ZERO SPIKES!)
  // ---------------------------------------------------------------------------
  const cavBoulderColliders: CircleCollider[] = [
    // Waterfall boulder collider on NW pond shore
    { x: wfWorldX, z: wfWorldZ, radius: 1.48 },
  ];

  const caveRockBodyMat = createToonMaterial('#384052');
  const caveRockEdgeMat = createToonMaterial('#475066');
  const caveRockPlateMat = createToonMaterial('#2B3140');
  const goldAccentMat = createToonMaterial('#FACC15', {
    emissive: '#B45309',
    emissiveIntensity: 0.38,
  });
  const diamondAccentMat = createToonMaterial('#67E8F9', {
    emissive: '#0891B2',
    emissiveIntensity: 0.42,
  });

  const sharedOreShardGeo = new THREE.DodecahedronGeometry(0.15, 0);
  const sharedGoldNuggetGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const oreShimmerMeshes: { mesh: THREE.Mesh; baseScale: number; phase: number }[] = [];

  CAVE_ORE_BOULDER_SPECS.forEach(([bx, bz, bScale], idx) => {
    const boulderGroup = new THREE.Group();
    boulderGroup.position.set(bx, CAVE_FLOOR_Y, bz);

    const visual = new THREE.Group();
    boulderGroup.add(visual);

    const mainCore = new THREE.Mesh(
      createStratifiedRockGeometry(300 + idx, 0.98 * bScale, 0.92 * bScale, 0.94 * bScale),
      caveRockBodyMat,
    );
    mainCore.position.y = 0.78 * bScale;
    mainCore.rotation.y = idx * 0.85;
    visual.add(mainCore);

    const upperCap = new THREE.Mesh(
      createStratifiedRockGeometry(400 + idx, 0.62 * bScale, 0.48 * bScale, 0.58 * bScale),
      caveRockEdgeMat,
    );
    upperCap.position.set(0.08 * bScale, 1.44 * bScale, -0.05 * bScale);
    upperCap.rotation.set(0.14, idx * 0.7, -0.12);
    visual.add(upperCap);

    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2 + idx * 0.6;
      const flank = new THREE.Mesh(
        createStratifiedRockGeometry(500 + idx * 3 + s, 0.52 * bScale, 0.42 * bScale, 0.48 * bScale),
        s % 2 === 0 ? caveRockPlateMat : caveRockEdgeMat,
      );
      flank.position.set(
        Math.cos(a) * 0.68 * bScale,
        0.38 * bScale,
        Math.sin(a) * 0.68 * bScale,
      );
      flank.rotation.set(Math.sin(a) * 0.2, a, -Math.cos(a) * 0.2);
      visual.add(flank);
    }

    for (let gIdx = 0; gIdx < 3; gIdx++) {
      const ga = idx * 1.1 + gIdx * 2.1;
      const gold = new THREE.Mesh(sharedGoldNuggetGeo, goldAccentMat);
      const gs = (0.78 + (gIdx % 2) * 0.25) * bScale;
      gold.scale.set(gs * 1.15, gs * 0.85, gs);
      gold.position.set(
        Math.cos(ga) * 0.78 * bScale,
        (0.55 + gIdx * 0.3) * bScale,
        Math.sin(ga) * 0.78 * bScale,
      );
      gold.rotation.set(gIdx, ga, 0.4);
      visual.add(gold);
      oreShimmerMeshes.push({ mesh: gold, baseScale: gs, phase: idx + gIdx * 1.3 });
    }

    for (let dIdx = 0; dIdx < 2; dIdx++) {
      const da = idx * 1.5 + dIdx * 3.1 + 0.9;
      const dia = new THREE.Mesh(sharedOreShardGeo, diamondAccentMat);
      const ds = (0.8 + dIdx * 0.2) * bScale;
      dia.scale.set(ds * 0.95, ds * 1.05, ds * 0.95);
      dia.position.set(
        Math.cos(da) * 0.72 * bScale,
        (0.84 + dIdx * 0.36) * bScale,
        Math.sin(da) * 0.72 * bScale,
      );
      dia.rotation.set(Math.sin(da) * 0.4, da, -Math.cos(da) * 0.4);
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
    new THREE.DodecahedronGeometry(0.082, 0),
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

    const stairInnerHalfW = stairWalkHalfW - actorRadius * 0.22;
    const onStairCorridor =
      rz >= stairBotZ - actorRadius * 0.65 &&
      Math.abs(rx - CAVE_PORTAL_X) <= stairInnerHalfW;

    if (onStairCorridor) {
      rx = THREE.MathUtils.clamp(
        rx,
        CAVE_PORTAL_X - stairInnerHalfW,
        CAVE_PORTAL_X + stairInnerHalfW,
      );
      rz = Math.min(rz, exitZ + 0.25);
      return { x: rx, z: rz };
    }

    const walkRx = cavWalkRx + 0.45 - actorRadius;
    const walkRz = cavWalkRz + 0.55 - actorRadius;
    const nx = (rx - cavCenterX) / walkRx;
    const nz = (rz - cavCenterZ) / walkRz;
    const normR = Math.hypot(nx, nz);
    if (normR > 1) {
      rx = cavCenterX + (nx / normR) * walkRx;
      rz = cavCenterZ + (nz / normR) * walkRz;
    }

    const stairCurbHalfW = stairWalkHalfW + 0.42 + actorRadius;
    if (
      rz > stairBotZ - actorRadius * 0.4 &&
      Math.abs(rx - CAVE_PORTAL_X) < stairCurbHalfW &&
      Math.abs(rx - CAVE_PORTAL_X) > stairInnerHalfW
    ) {
      if (rz < stairBotZ + 0.35) {
        rz = stairBotZ - actorRadius * 0.4;
      } else {
        rx =
          rx >= CAVE_PORTAL_X
            ? CAVE_PORTAL_X + stairCurbHalfW
            : CAVE_PORTAL_X - stairCurbHalfW;
      }
    }

    // Keep player smoothly on the pond shoreline (can walk right up to water edge)
    const pnx = (rx - pondX) / (pondRx + actorRadius * 0.42);
    const pnz = (rz - pondZ) / (pondRz + actorRadius * 0.42);
    const pNorm = Math.hypot(pnx, pnz);
    if (pNorm > 1e-5 && pNorm < 1) {
      rx = pondX + (pnx / pNorm) * (pondRx + actorRadius * 0.42);
      rz = pondZ + (pnz / pNorm) * (pondRz + actorRadius * 0.42);
    }

    // Push around cave ore boulders & pond waterfall boulder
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
    stairLight.intensity = enabled ? STAIR_LIGHT_BASE : 0;
    cavernLight.intensity = enabled ? CAVERN_LIGHT_BASE : 0;
    cavernGroup.visible = enabled;
    portalGroup.visible = !enabled;
  };

  let lastRegrowCheck = -1;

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
    update: (elapsed: number, delta: number, inCave: boolean) => {
      if (!inCave) {
        birdHead.rotation.y = Math.sin(elapsed * 1.45) * 0.34;
        birdHead.rotation.x = Math.sin(elapsed * 2.2) * 0.08;
        birdTail.rotation.x = Math.sin(elapsed * 3.1) * 0.14;
        return;
      }

      const pulse = 1 + Math.sin(elapsed * 2.6) * 0.035;
      stairLight.intensity = STAIR_LIGHT_BASE * pulse;
      cavernLight.intensity = CAVERN_LIGHT_BASE * (1 + Math.cos(elapsed * 2.0) * 0.03);

      for (let i = 0; i < lanternFlames.length; i++) {
        const s = 0.97 + Math.sin(elapsed * 3.8 + i * 1.3) * 0.04;
        lanternFlames[i].scale.set(s, 1, s);
      }

      // Smooth flowing pond shimmer + rock waterfall stream
      caveWaterTextures.update(elapsed, delta);
      for (let i = 0; i < wfSplashPuffs.length; i++) {
        const cs = 0.9 + Math.sin(elapsed * 4.2 + i * 1.3) * 0.14;
        wfSplashPuffs[i].scale.set(1.25 * cs, 0.42 * cs, 0.95 * cs);
      }

      // Signpost top gem bobbing + subtle ore twinkle
      signGem.position.y = 1.28 + Math.sin(elapsed * 2.5) * 0.03;
      signGem.rotation.y = elapsed * 0.9;
      for (let i = 0; i < oreShimmerMeshes.length; i++) {
        const item = oreShimmerMeshes[i];
        const tw = 1 + Math.sin(elapsed * 2.6 + item.phase) * 0.04;
        item.mesh.scale.y = item.baseScale * tw;
      }

      // Tick cave mushroom 24s regrow cleanly (since skyIslandStage returns early while inCave)
      if (lastRegrowCheck < 0 || elapsed - lastRegrowCheck >= 0.25) {
        lastRegrowCheck = elapsed;
        const nowMs = performance.now();
        for (let i = 0; i < harvestNodes.length; i++) {
          harvestNodes[i].updateRegrow?.(nowMs);
        }
      }

      // Drifting soft fairy motes (zero GC)
      _moteQuat.set(0, 0, 0, 1);
      for (let i = 0; i < MOTE_COUNT; i++) {
        const md = moteData[i];
        const t = elapsed * md.speed + md.phase;
        _motePos.set(
          md.bx + Math.sin(t * 0.9) * md.amp,
          md.by + Math.sin(t * 1.45) * 0.24,
          md.bz + Math.cos(t * 0.78) * md.amp,
        );
        const pulseSc = 0.78 + Math.sin(t * 2.2) * 0.22;
        _moteScale.setScalar(pulseSc);
        _moteMat4.compose(_motePos, _moteQuat, _moteScale);
        moteInst.setMatrixAt(i, _moteMat4);
      }
      moteInst.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      caveWaterTextures.dispose();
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
