import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createLambertMaterial,
  createToonMaterial,
} from '../engine/materials';
import {
  buildUpperTownAndLandmarks,
  getPicnicSeats,
  getSouthCliffFaceZ,
  getUpperStreamDistance,
  getUpperTerrainHeight,
  isInsideUpperPlateau,
  PICNIC_X,
  PICNIC_Z,
  PicnicSeatInfo,
  QuestBoardAnchorInfo,
  UPPER_BRIDGE_HALF_LEN,
  UPPER_BRIDGE_HALF_WIDTH,
  UPPER_BRIDGE_X,
  UPPER_BRIDGE_Z,
  UPPER_PLATEAU_Y,
  UPPER_RX,
  upperNorthEdgeZ,
  upperSouthEdgeZ,
  upperStreamCenterX,
  VINE_BOTTOM_Z,
  VINE_EXIT_Z,
  VINE_TOP_Z,
  VINE_X,
} from './upperTownPlateau';
import {
  buildWoodenFenceChain,
  CircleCollider,
  FruitTreeHandle,
  FruitTreeInfo,
  HarvestNodeHandle,
  HarvestNodeInfo,
  populateCohesiveIslandFlora,
  TreeFruitKind,
} from './islandFloraProps';
import {
  BalloonAnchorInfo,
  CloudBoatAnchorInfo,
  buildCloudBoat,
  buildHotAirBalloon,
  buildNatureSceneryProps,
  buildWaterwheel,
} from './islandLandmarks';
import { JACOB_PATH_WAYPOINTS } from '../characters/jacobNpc';
import {
  buildRiverRocksAndWakes,
  createRiverWaterTextures,
  populateStreamAquaticFlora,
  StreamRockSpec,
} from './waterEffects';

import { CAVE_PORTAL_X, CavePondInfo, createCaveSystem } from './caveInterior';
import {
  FERRIS_SEAT_ID,
  SPRING_HORSE_SEAT_IDS,
  type ObservatoryElevatorInfo,
  type UpperWestParkHandle,
  type WestParkFerrisSeatHandle,
  type WestParkLandmarkAnchor,
  type WestParkSpringHorseHandle,
} from './upperWestPark';

export type {
  BalloonAnchorInfo,
  CircleCollider,
  CloudBoatAnchorInfo,
  FruitTreeInfo,
  HarvestNodeInfo,
  ObservatoryElevatorInfo,
  PicnicSeatInfo,
  QuestBoardAnchorInfo,
  WestParkFerrisSeatHandle,
  WestParkLandmarkAnchor,
  WestParkSpringHorseHandle,
};

export { FERRIS_SEAT_ID, SPRING_HORSE_SEAT_IDS };
export const SWING_SEAT_ID = 900;

export type SurfaceType =
  | 'bridge'
  | 'water-edge'
  | 'path'
  | 'hill'
  | 'grass'
  | 'upper-town'
  | 'cave';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface VineZoneInfo {
  x: number;
  bottomZ: number;
  bottomY: number;
  topZ: number;
  topY: number;
  exitZ: number;
  getCliffZAtY: (y: number) => number;
}

export interface SwingSeatHandle extends PicnicSeatInfo {
  setOccupied: (occupied: boolean) => void;
  getWorldPose: (outPos: THREE.Vector3) => number;
}

export interface SkyIslandStage {
  group: THREE.Group;
  getGroundHeight: (x: number, z: number, currentY?: number) => number;
  getSurfaceType: (x: number, z: number, currentY?: number) => SurfaceType;
  resolveCollision: (
    x: number,
    z: number,
    actorRadius?: number,
    currentY?: number,
    airHeight?: number,
    isDragonFlying?: boolean,
  ) => { x: number; z: number };
  getSpawnPoint: () => { x: number; y: number; z: number };
  getVineZone: () => VineZoneInfo;
  getBalloonAnchor: () => BalloonAnchorInfo;
  getCloudBoatAnchor: () => CloudBoatAnchorInfo;
  getCloudBoatRayTargets: () => THREE.Object3D[];
  getPicnicSeats: () => PicnicSeatInfo[];
  getPicnicCenter: () => { x: number; z: number };
  getSwingSeat: () => SwingSeatHandle;
  isInCave: () => boolean;
  setInCave: (inCave: boolean) => void;
  getCaveZone: () => {
    portalX: number;
    portalZ: number;
    transitionZ: number;
    exitZ: number;
    cavernCenterX: number;
    cavernCenterZ: number;
  };
  getCaveSignAnchor: () => THREE.Vector3;
  getCaveSignRayTargets: () => THREE.Object3D[];
  getCavePondInfo: () => CavePondInfo;
  getSoupPotAnchor: () => THREE.Vector3;
  getSoupPotRayTargets: () => THREE.Object3D[];
  getDiningSeats: () => PicnicSeatInfo[];
  getDiningTables: () => { id: number; x: number; z: number; seatIds: number[] }[];
  getQuestBoardAnchor: () => QuestBoardAnchorInfo;
  getQuestBoardRayTargets: () => THREE.Object3D[];
  getUpperSpringHorses: () => WestParkSpringHorseHandle[];
  getSpringHorsesCenter: () => { x: number; z: number };
  getUpperFerrisSeat: () => WestParkFerrisSeatHandle;
  getWestPark: () => UpperWestParkHandle;
  getObservatoryElevator: () => ObservatoryElevatorInfo;
  getHarvestNodes: () => HarvestNodeInfo[];
  getFruitTreeNodes: () => FruitTreeInfo[];
  harvestFruitTree: (nodeId: string) => boolean;
  harvestMushroomNode: (nodeId: string) => string | null;
  triggerHarvestHit: (nodeId: string, hitDirX: number, hitDirZ: number) => void;
  clampCameraPosition: (
    camPos: THREE.Vector3,
    playerY: number,
    activeGroundY: number,
    isClimbing?: boolean,
  ) => void;
  update: (elapsed: number, delta: number, playerY?: number) => void;
  dispose: () => void;
}

const WATER_Y = -0.34;
const BRIDGE_CENTER_X = -3.3;
const BRIDGE_HALF_LEN = 2.42; // Spans cleanly from -5.72 to -0.88 onto solid grass banks
const BRIDGE_HALF_WIDTH = 0.84;
const SOUP_POT_X = -12.0;
const SOUP_POT_Z = 6.2;
const CLOUD_BOAT_X = -13.85;
const CLOUD_BOAT_Z = 8.75;
const CLOUD_BOAT_GROUND_X = -12.55;
const CLOUD_BOAT_GROUND_Z = 7.92;

// Winding path segments aligned straight into both bridge ramps, portal & vine!
const PATH_POLYLINES: [number, number][][] = [
  // East Plaza -> Straight into Bridge East Ramp
  [
    [1.6, 2.0],
    [0.5, 0.3],
    [-0.1, 0.0],
    [-0.95, 0.0],
  ],
  // Bridge West Ramp -> Straight out into West Mossy Grove
  [
    [-5.65, 0.0],
    [-7.1, 0.0],
    [-9.0, 0.9],
    [-11.0, 3.0],
  ],
  // Plaza -> North-East Scenic Hill
  [
    [0.7, 0.8],
    [2.6, -1.6],
    [4.8, -3.9],
    [6.6, -5.6],
  ],
  // North Trail -> Giant Cliff Vine Base
  [
    [2.6, -1.6],
    [2.0, -5.2],
    [1.6, -8.3],
    [1.6, -10.5],
  ],
  // Plaza -> East Scenic Meadow
  [
    [1.6, 2.0],
    [4.0, 2.8],
    [5.8, 3.8],
    [6.6, 5.2],
  ],
  // Plaza -> Pond Wooden Fishing Dock
  [
    [0.5, 1.8],
    [-0.2, 3.6],
    [-0.75, 5.1],
    [-1.25, 6.2],
  ],
  // Plaza -> South Cloud Lookout
  [
    [1.0, 1.5],
    [1.7, 4.8],
    [2.3, 8.2],
    [1.7, 11.1],
  ],
];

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
  const cx = ax + abx * t;
  const cz = az + abz * t;
  return Math.hypot(px - cx, pz - cz);
}

function getPathDistance(x: number, z: number): number {
  let best = 999;
  for (const poly of PATH_POLYLINES) {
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

export function getIslandRadius(angle: number): number {
  return (
    15.2 +
    1.35 * Math.sin(angle * 2 + 0.4) +
    0.95 * Math.cos(angle * 3 - 0.5) +
    0.55 * Math.sin(angle * 5 + 0.9)
  );
}

/**
 * Brook flows straight north-south across the bridge crossing (|z| <= 1.4)
 * so the arched wooden bridge sits 100% perpendicular and centered over water.
 */
export function brookCenterX(z: number): number {
  const distFromBridge = Math.max(0, Math.abs(z) - 1.4);
  const blend = smoothstep(0, 3.6, distFromBridge);
  const sign = z >= 0 ? 1 : -1;
  return (
    BRIDGE_CENTER_X -
    sign * blend * Math.sin(distFromBridge * 0.25) * 1.65
  );
}

function getWaterDistance(x: number, z: number): number {
  let streamDist = 999;
  if (z >= -11.0) {
    const cx = brookCenterX(z);
    streamDist = Math.abs(x - cx);
  } else {
    const cx = brookCenterX(-11.0);
    streamDist = Math.hypot(x - cx, z + 11.0);
  }

  // Serene pond widening in South-West around (-5.22, 6.2)
  const pondDist = Math.hypot((x + 5.22) * 0.72, (z - 6.2) * 0.85) - 1.35;
  return Math.min(streamDist, pondDist);
}

function getHillHeight(x: number, z: number): number {
  // North-East Scenic Hill
  const dHill = Math.hypot(x - 6.6, z + 5.6);
  const mainHill = (1 - smoothstep(2.1, 6.2, dHill)) * 1.42;

  // Walkable ramp ridge along the NE trail from (1.8, -1.2) to (6.4, -5.4)
  const rampDist = distToSegment(x, z, 1.8, -1.2, 6.4, -5.4);
  const along = THREE.MathUtils.clamp(
    ((x - 1.8) * 4.6 + (z + 1.2) * -4.2) / (4.6 * 4.6 + 4.2 * 4.2),
    0,
    1,
  );
  const rampH =
    (1 - smoothstep(0.95, 2.3, rampDist)) * smoothstep(0.05, 0.95, along) * 1.38;

  // Gentle West Mossy Knoll
  const dWest = Math.hypot(x + 9.4, z + 5.2);
  const westKnoll = (1 - smoothstep(1.2, 4.4, dWest)) * 0.62;

  return Math.max(mainHill, rampH) + westKnoll;
}

export function getTerrainHeight(x: number, z: number): number {
  const hill = getHillHeight(x, z);
  const wd = getWaterDistance(x, z);
  const carve = (1 - smoothstep(0.55, 2.35, wd)) * 1.14;
  const micro =
    Math.sin(x * 0.35) *
    Math.cos(z * 0.35) *
    0.042 *
    (1 - smoothstep(1.5, 2.5, wd));
  return hill - carve + micro;
}

export function getBridgeDeckY(x: number, z: number): number | null {
  const dx = x - BRIDGE_CENTER_X;
  if (
    Math.abs(dx) <= BRIDGE_HALF_LEN + 0.14 &&
    Math.abs(z) <= BRIDGE_HALF_WIDTH + 0.04
  ) {
    const t = THREE.MathUtils.clamp(dx / BRIDGE_HALF_LEN, -1, 1);
    return 0.025 + Math.cos(t * (Math.PI / 2)) * 0.48;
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

export function createSkyIslandStage(scene: THREE.Scene): SkyIslandStage {
  const stageRoot = new THREE.Group();
  // All outdoor islands/flora live inside `group` so entering the underground cave hides outdoor geometry in 1 toggle!
  const group = new THREE.Group();
  stageRoot.add(group);
  const rand = seededRand(20261129);

  // Bright sunlit sky atmosphere with soft cloud-horizon fog (NO ocean!)
  const skyColor = new THREE.Color('#CBEBFB');
  const caveBgColor = new THREE.Color('#161B26');
  const outdoorFog = new THREE.Fog('#DCF2FD', 38, 102);
  const caveFog = new THREE.Fog('#161B26', 18, 46);
  scene.background = skyColor;
  scene.fog = outdoorFog;

  // Warm Lil Gator / Animal Crossing 3-point + ambient sunlit lighting
  // AmbientLight uses simple vec3 uniform (safe even if legacy mobile GPU drops struct light arrays)
  const ambLight = new THREE.AmbientLight('#FFF9EE', 0.45);
  scene.add(ambLight);

  const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#98C47A', 0.86);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#FFF5DE', 0.9);
  keyLight.position.set(10, 18, 12);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#BDE8FF', 0.38);
  rimLight.position.set(-12, 8, -10);
  scene.add(rimLight);

  const circleColliders: CircleCollider[] = [];
  const boxColliders: BoxCollider[] = [];
  const harvestNodes: HarvestNodeHandle[] = [];
  const fruitTreeHandles: FruitTreeHandle[] = [];

  // Bridge side handrail colliders
  boxColliders.push(
    {
      minX: BRIDGE_CENTER_X - BRIDGE_HALF_LEN + 0.15,
      maxX: BRIDGE_CENTER_X + BRIDGE_HALF_LEN - 0.15,
      minZ: BRIDGE_HALF_WIDTH - 0.04,
      maxZ: BRIDGE_HALF_WIDTH + 0.3,
    },
    {
      minX: BRIDGE_CENTER_X - BRIDGE_HALF_LEN + 0.15,
      maxX: BRIDGE_CENTER_X + BRIDGE_HALF_LEN - 0.15,
      minZ: -BRIDGE_HALF_WIDTH - 0.3,
      maxZ: -BRIDGE_HALF_WIDTH + 0.04,
    },
  );

  // ---------------------------------------------------------------------------
  // 1. SCULPTED SKY ISLAND TERRAIN TOP + MOSSY OVERHANG LIP + ROCKY UNDERSIDE
  // ---------------------------------------------------------------------------
  const rings = 48;
  const segs = 76;
  const terrainPositions: number[] = [];
  const terrainColors: number[] = [];
  const terrainIndices: number[] = [];

  const cGrass = new THREE.Color('#7EC65E');
  const cHillGrass = new THREE.Color('#92D66A');
  const cPath = new THREE.Color('#E3C58F');
  const cSand = new THREE.Color('#DFC893');
  const cShallowBed = new THREE.Color('#7BA69A');
  const cDeepBed = new THREE.Color('#3B6D75');
  const cCliffEdge = new THREE.Color('#6AA554');
  const cUnderRock = new THREE.Color('#9B7758');
  const tmpColor = new THREE.Color();

  {
    const cy = getTerrainHeight(0, 0);
    terrainPositions.push(0, cy, 0);
    const pd = getPathDistance(0, 0);
    tmpColor.copy(cGrass).lerp(cPath, 1 - smoothstep(0.55, 1.15, pd));
    terrainColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
  }

  const totalRings = rings + 2;
  for (let r = 1; r <= totalRings; r++) {
    for (let s = 0; s < segs; s++) {
      const angle = (s / segs) * Math.PI * 2;
      const rimR = getIslandRadius(angle);
      let radiusFrac = r / rings;
      let yOffset = 0;

      if (r === rings + 1) {
        radiusFrac = 1.022;
        yOffset = -0.18;
      } else if (r === rings + 2) {
        radiusFrac = 0.995;
        yOffset = -0.52;
      }

      const px = Math.cos(angle) * rimR * radiusFrac;
      const pz = Math.sin(angle) * rimR * radiusFrac;
      const py = getTerrainHeight(px, pz) + yOffset;
      terrainPositions.push(px, py, pz);

      if (r >= rings + 2) {
        tmpColor.copy(cUnderRock);
      } else if (r === rings + 1) {
        tmpColor.copy(cCliffEdge);
      } else {
        const hill = getHillHeight(px, pz);
        const wd = getWaterDistance(px, pz);
        const pd = getPathDistance(px, pz);

        tmpColor.copy(cGrass);
        tmpColor.lerp(cHillGrass, smoothstep(0.25, 1.25, hill));

        if (wd > 1.85) {
          tmpColor.lerp(cPath, 1 - smoothstep(0.55, 1.22, pd));
        }

        if (wd < 2.38) {
          const shoreBlend = 1 - smoothstep(1.56, 2.38, wd);
          tmpColor.lerp(cSand, shoreBlend);
          if (wd < 1.55) {
            tmpColor.lerp(cShallowBed, 1 - smoothstep(0.95, 1.55, wd));
          }
          if (wd < 1.02) {
            tmpColor.lerp(cDeepBed, 1 - smoothstep(0.25, 1.02, wd));
          }
        }
      }

      terrainColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let s = 0; s < segs; s++) {
    const next = (s + 1) % segs;
    terrainIndices.push(0, 1 + next, 1 + s);
  }
  for (let r = 1; r < totalRings; r++) {
    const rowStart = 1 + (r - 1) * segs;
    const nextRowStart = 1 + r * segs;
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      const a = rowStart + s;
      const b = rowStart + next;
      const c = nextRowStart + s;
      const d = nextRowStart + next;
      terrainIndices.push(a, b, d, a, d, c);
    }
  }

  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(terrainPositions, 3),
  );
  terrainGeo.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(terrainColors, 3),
  );
  terrainGeo.setIndex(terrainIndices);
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    createToonMaterial('#FFFFFF', { vertexColors: true }),
  );
  group.add(terrainMesh);

  // Floating Sky Island Craggy Rocky Underside ("Đế Đá Đảo Mây")
  const underSegs = 28;
  const underRings = 6;
  const underPos: number[] = [];
  const underCols: number[] = [];
  const underIdx: number[] = [];
  const cRockTop = new THREE.Color('#9C7859');
  const cRockMid = new THREE.Color('#806652');
  const cRockDeep = new THREE.Color('#66554C');

  for (let r = 0; r < underRings; r++) {
    const t = r / (underRings - 1);
    const radiusScale =
      r === 0 ? 0.99 : Math.max(0.06, Math.pow(1 - t, 0.72) * 0.95);
    const depthY = r === 0 ? -0.48 : -0.5 - Math.pow(t, 1.15) * 6.8;

    for (let s = 0; s < underSegs; s++) {
      const angle = (s / underSegs) * Math.PI * 2;
      const rimR = getIslandRadius(angle);
      const crag =
        r === 0
          ? 1
          : 1 +
            0.13 * Math.sin(angle * 7 + r * 1.4) +
            0.09 * Math.cos(angle * 11 - r);
      const px = Math.cos(angle) * rimR * radiusScale * crag;
      const pz = Math.sin(angle) * rimR * radiusScale * crag;
      const py =
        (r === 0 ? getTerrainHeight(px, pz) : 0) +
        depthY +
        (r > 0 && r < underRings - 1 ? Math.sin(angle * 5 + r) * 0.38 : 0);

      underPos.push(px, py, pz);
      tmpColor.copy(cRockTop).lerp(cRockMid, smoothstep(0.1, 0.55, t));
      tmpColor.lerp(cRockDeep, smoothstep(0.55, 1.0, t));
      underCols.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let r = 0; r < underRings - 1; r++) {
    const rowA = r * underSegs;
    const rowB = (r + 1) * underSegs;
    for (let s = 0; s < underSegs; s++) {
      const next = (s + 1) % underSegs;
      underIdx.push(
        rowA + s,
        rowA + next,
        rowB + next,
        rowA + s,
        rowB + next,
        rowB + s,
      );
    }
  }

  // Close the bottom apex so the lower island rocky underside is 100% solid
  const underBottomApexIdx = underPos.length / 3;
  underPos.push(0, -7.85, 0);
  underCols.push(cRockDeep.r, cRockDeep.g, cRockDeep.b);
  const underLastRow = (underRings - 1) * underSegs;
  for (let s = 0; s < underSegs; s++) {
    const next = (s + 1) % underSegs;
    underIdx.push(underLastRow + s, underLastRow + next, underBottomApexIdx);
  }

  const underGeo = new THREE.BufferGeometry();
  underGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(underPos, 3),
  );
  underGeo.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(underCols, 3),
  );
  underGeo.setIndex(underIdx);
  underGeo.computeVertexNormals();
  group.add(
    new THREE.Mesh(
      underGeo,
      createToonMaterial('#FFFFFF', { vertexColors: true }),
    ),
  );

  // ---------------------------------------------------------------------------
  // 2. CRYSTAL SKY BROOK & POND (FLOWING RIPPLES + SEAMLESS WATERFALL + ROCK WAKES)
  //    + DETAILED LILY PADS & 3D BLOOMING LOTUS FLOWERS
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

  const fallWaterMat = createLambertMaterial('#FFFFFF', {
    map: waterTextures.fallTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    side: THREE.FrontSide,
    depthWrite: false,
  });

  const cWaterFoam = new THREE.Color('#B8F1FF');
  const cWaterEdge = new THREE.Color('#3AB7E5');
  const cWaterDeep = new THREE.Color('#147AB4');

  // 7-column continuous stream + pond ribbon recessed cleanly inside sculpted banks
  const brookStartZ = -11.2;
  const brookEndZ = 13.75;
  const brookSegs = 44;
  const brookCols = 7;
  const brookPos: number[] = [];
  const brookUvs: number[] = [];
  const brookVCols: number[] = [];
  const brookIdx: number[] = [];
  for (let i = 0; i <= brookSegs; i++) {
    const frac = i / brookSegs;
    const z = THREE.MathUtils.lerp(brookStartZ, brookEndZ, frac);
    const cx = brookCenterX(z);
    // Smoothly widen ribbon to cover full sculpted pond basin around z = 6.2
    const pondT = Math.abs(z - 6.2) / 3.4;
    const pondBell = pondT < 1 ? Math.pow(Math.cos(pondT * Math.PI * 0.5), 1.25) : 0;
    const lipTaper = z > 12.2 ? smoothstep(12.2, brookEndZ, z) : 0;
    const centerX = THREE.MathUtils.lerp(cx, -5.0, pondBell * 0.85);
    const edgeRipple = Math.sin(z * 0.72) * 0.12 + Math.cos(z * 1.25) * 0.05;
    const halfW = THREE.MathUtils.lerp(1.84, 1.24, lipTaper) + pondBell * 2.25 + edgeRipple;
    const lipDrop = z > 13.05 ? smoothstep(13.05, brookEndZ, z) * 0.12 : 0;
    for (let c = 0; c < brookCols; c++) {
      const u = (c / (brookCols - 1)) * 2 - 1; // -1..1
      const absU = Math.abs(u);
      // Tuck outermost water skirt vertices cleanly beneath sculpted bank wall
      const edgeTuck = absU > 0.82 ? 0.11 : 0;
      brookPos.push(centerX + u * halfW, WATER_Y - lipDrop - edgeTuck, z);
      brookUvs.push(c / (brookCols - 1), frac * 3.6);
      tmpColor.copy(cWaterDeep);
      tmpColor.lerp(cWaterEdge, smoothstep(0.32, 0.82, absU));
      tmpColor.lerp(
        cWaterFoam,
        Math.max(smoothstep(0.84, 1.0, absU) * 0.58, lipDrop > 0 ? 0.48 * (lipDrop / 0.12) : 0),
      );
      brookVCols.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
    if (i < brookSegs) {
      for (let c = 0; c < brookCols - 1; c++) {
        const a = i * brookCols + c;
        const b = a + 1;
        const d = (i + 1) * brookCols + c;
        const e = d + 1;
        brookIdx.push(a, d, e, a, e, b);
      }
    }
  }
  const brookGeo = new THREE.BufferGeometry();
  brookGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(brookPos, 3),
  );
  brookGeo.setAttribute('uv', new THREE.Float32BufferAttribute(brookUvs, 2));
  brookGeo.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(brookVCols, 3),
  );
  brookGeo.setIndex(brookIdx);
  brookGeo.computeVertexNormals();
  const brookMesh = new THREE.Mesh(brookGeo, waterMat);
  brookMesh.renderOrder = 3;
  group.add(brookMesh);

  // Seamless curved ribbon Waterfall spilling over the South-West cloud cliff edge
  const fallCenterX = brookCenterX(brookEndZ);
  const cliffAngle = Math.atan2(brookEndZ, fallCenterX);
  const cliffEdgeR = getIslandRadius(cliffAngle);
  const fallX = Math.cos(cliffAngle) * (cliffEdgeR - 0.15);
  const fallZ = Math.sin(cliffAngle) * (cliffEdgeR - 0.15);

  const lwfRows = 14;
  const lwfCols = 7;
  const lwfPos: number[] = [];
  const lwfUvs: number[] = [];
  const lwfColors: number[] = [];
  const lwfIdx: number[] = [];
  for (let r = 0; r <= lwfRows; r++) {
    const t = r / lwfRows;
    const wy = THREE.MathUtils.lerp(WATER_Y - 0.08, -6.2, Math.pow(t, 0.92));
    const zArc = t < 0.18 ? (t / 0.18) * 0.55 - 0.25 : 0.3 + (t - 0.18) * 1.1;
    const xArc = -t * 0.35;
    const halfW = THREE.MathUtils.lerp(1.14, 1.32, t);
    for (let c = 0; c < lwfCols; c++) {
      const u = (c / (lwfCols - 1)) * 2 - 1;
      const absU = Math.abs(u);
      const zCurve = (1 - absU * absU) * 0.2;
      lwfPos.push(fallX + xArc + u * halfW, wy, fallZ + zArc + zCurve);
      lwfUvs.push(c / (lwfCols - 1), t * 2.2);
      tmpColor.copy(cWaterDeep);
      tmpColor.lerp(cWaterEdge, smoothstep(0.26, 0.74, absU));
      const crest = t < 0.12 ? (1 - t / 0.12) * 0.65 : 0;
      const mist = t > 0.78 ? ((t - 0.78) / 0.22) * 0.65 : 0;
      tmpColor.lerp(cWaterFoam, Math.max(smoothstep(0.7, 1.0, absU), crest, mist));
      lwfColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
    if (r < lwfRows) {
      for (let c = 0; c < lwfCols - 1; c++) {
        const a = r * lwfCols + c;
        const b = a + 1;
        const d = (r + 1) * lwfCols + c;
        const e = d + 1;
        lwfIdx.push(a, d, e, a, e, b);
      }
    }
  }
  const lwfGeo = new THREE.BufferGeometry();
  lwfGeo.setAttribute('position', new THREE.Float32BufferAttribute(lwfPos, 3));
  lwfGeo.setAttribute('uv', new THREE.Float32BufferAttribute(lwfUvs, 2));
  lwfGeo.setAttribute('color', new THREE.Float32BufferAttribute(lwfColors, 3));
  lwfGeo.setIndex(lwfIdx);
  lwfGeo.computeVertexNormals();
  const waterfallMesh = new THREE.Mesh(lwfGeo, fallWaterMat);
  waterfallMesh.renderOrder = 3;
  group.add(waterfallMesh);

  // Lower waterfall lip foam puffs
  const lowerCrestMat = createToonMaterial('#F4FCFF', {
    transparent: true,
    opacity: 0.86,
  });
  const lowerCrestPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const off = -0.66 + i * 0.44;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 7, 5),
      lowerCrestMat,
    );
    puff.scale.set(1.2, 0.45, 0.9);
    puff.position.set(fallX + off, WATER_Y - 0.1, fallZ + 0.02);
    group.add(puff);
    lowerCrestPuffs.push(puff);
  }

  // Lower Brook & Pond instream rocks + water-hitting-rock bow waves & wakes
  const lowerStreamRockSpecs: StreamRockSpec[] = (
    [
      [-2.55, -7.8, 0.74],
      [-4.1, -5.2, 0.66],
      [-2.95, -3.1, 0.6],
      [-4.05, 3.35, 0.72],
      [-5.65, 4.45, 0.68],
      [-3.35, 7.6, 0.78],
      [-4.35, 10.1, 0.64],
    ] as [number, number, number][]
  ).map(([rx, rz, rs]) => {
    const cx0 = brookCenterX(rz - 0.35);
    const cx1 = brookCenterX(rz + 0.35);
    const flowAngle = Math.atan2(cx1 - cx0, 0.7);
    return { x: rx, z: rz, scale: rs, flowAngle };
  });
  const lowerRockWakes = buildRiverRocksAndWakes(
    group,
    lowerStreamRockSpecs,
    getTerrainHeight,
    () => WATER_Y,
    circleColliders,
    harvestNodes,
    'lower',
    'lower_stream',
  );

  // Sparse, Matte Lily Pads & Delicate Lotus Blossoms (zero glare/highlights)
  const padMat = createLambertMaterial('#4A8C50');
  const padAltMat = createLambertMaterial('#539457');
  const lotusSepalMat = createLambertMaterial('#4B8249');
  const lotusOuterMat = createLambertMaterial('#E28BA7');
  const lotusInnerMat = createLambertMaterial('#EFAFC3');
  const lotusPodMat = createLambertMaterial('#D6B156');

  const lilyPadSpecs: [number, number, number, number, boolean][] = [
    [-5.65, 5.4, 0.48, 0.6, true],
    [-4.15, 6.75, 0.42, 3.8, false],
    [-5.55, 7.5, 0.44, 1.9, true],
  ];

  const isNearLilyPad = (px: number, pz: number, clearance = 0.95): boolean => {
    for (const [lx, lz, lr] of lilyPadSpecs) {
      if (Math.hypot(px - lx, pz - lz) < lr + clearance) return true;
    }
    return false;
  };

  const buildDetailedLilyPad = (
    lx: number,
    lz: number,
    lr: number,
    rotY: number,
    hasLotus: boolean,
    idx: number,
  ) => {
    const padGroup = new THREE.Group();
    padGroup.position.set(lx, WATER_Y + 0.032, lz);
    padGroup.rotation.y = rotY;
    padGroup.scale.setScalar(lr);

    // Clean notched pad disc sitting cleanly above water at any camera pitch
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 0.98, 0.044, 18, 1, false, 0.24, Math.PI * 1.85),
      idx % 2 === 0 ? padMat : padAltMat,
    );
    base.renderOrder = 4;
    padGroup.add(base);

    if (hasLotus) {
      const lotus = new THREE.Group();
      lotus.position.set(0.03, 0.025, 0.03);
      lotus.scale.setScalar(0.76);

      const petalGeo = new THREE.SphereGeometry(0.14, 8, 6);
      petalGeo.scale(0.68, 1.42, 0.3);
      petalGeo.translate(0, 0.14, 0);

      for (let s = 0; s < 4; s++) {
        const spPivot = new THREE.Group();
        spPivot.rotation.y = (s / 4) * Math.PI * 2 + 0.35;
        const sepal = new THREE.Mesh(petalGeo, lotusSepalMat);
        sepal.scale.set(0.84, 0.72, 0.84);
        sepal.rotation.x = 1.22;
        sepal.position.z = 0.055;
        spPivot.add(sepal);
        lotus.add(spPivot);
      }

      for (let p = 0; p < 6; p++) {
        const pPivot = new THREE.Group();
        pPivot.rotation.y = (p / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(petalGeo, lotusOuterMat);
        petal.rotation.x = 0.98;
        petal.position.z = 0.068;
        pPivot.add(petal);
        lotus.add(pPivot);
      }

      for (let p = 0; p < 5; p++) {
        const pPivot = new THREE.Group();
        pPivot.rotation.y = ((p + 0.5) / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(petalGeo, lotusInnerMat);
        petal.scale.setScalar(0.76);
        petal.rotation.x = 0.5;
        petal.position.z = 0.042;
        pPivot.add(petal);
        lotus.add(pPivot);
      }

      const pod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.05, 0.08, 10),
        lotusPodMat,
      );
      pod.position.y = 0.075;
      lotus.add(pod);
      lotus.traverse((o) => {
        o.renderOrder = 4;
      });

      padGroup.add(lotus);
    }

    group.add(padGroup);
  };

  lilyPadSpecs.forEach(([lx, lz, lr, rotY, hasLotus], idx) => {
    buildDetailedLilyPad(lx, lz, lr, rotY, hasLotus, idx);
  });

  // ---------------------------------------------------------------------------
  // 2B. INSTANCED AQUATIC PLANTS ALONG SHALLOW RIVER & POND SHORES ("Cỏ Thủy Sinh")
  // ---------------------------------------------------------------------------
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

  // Type 1: Tall River Reeds & Cattails (Cỏ nến & Sậy ven sông)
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
  const riverReedSpots: [number, number, number][] = [];
  const waterFlowerSpots: [number, number, number][] = [];

  for (let i = 0; i < 18; i++) {
    const pz = -9.2 + i * 1.15;
    // Never place aquatic plants across the bridge crossing corridor!
    if (Math.abs(pz) < 2.2) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const cx = brookCenterX(pz);
    const inPondZone = pz > 3.8 && pz < 8.6 && side < 0;
    const offset = inPondZone ? 3.25 + rand() * 0.45 : 2.18 + rand() * 0.36;
    const px = cx + side * offset;
    if (isNearLilyPad(px, pz, 0.95)) continue;
    if (i % 2 === 0) {
      cattailSpots.push([px, pz, 0.95 + rand() * 0.3]);
    } else {
      waterFlowerSpots.push([px, pz, 0.9 + rand() * 0.3]);
    }
  }
  // Extra pond bank clusters strictly outside water edge
  cattailSpots.push([-7.75, 5.2, 1.08], [-1.95, 7.2, 1.0], [-5.2, -5.4, 0.98]);
  waterFlowerSpots.push([-7.35, 3.8, 0.98], [-2.15, 8.6, 1.02], [-5.6, -3.4, 0.95]);

  const dummyAq = new THREE.Object3D();
  const aqLeafMat = createToonMaterial('#FFFFFF');
  const cattailBrownMat = createToonMaterial('#71462B');
  const greenReedPalette = [
    new THREE.Color('#4FA451'),
    new THREE.Color('#63BC5C'),
    new THREE.Color('#479458'),
  ];

  // 1) Cattails on upper dry/damp bank (strictly outside water ribbon)
  const catLeafInst = new THREE.InstancedMesh(
    reedLeafGeo,
    aqLeafMat,
    cattailSpots.length,
  );
  const catStemInst = new THREE.InstancedMesh(
    cattailStemGeo,
    createToonMaterial('#56A14D'),
    cattailSpots.length,
  );
  const catSpikeInst = new THREE.InstancedMesh(
    cattailSpikeGeo,
    cattailBrownMat,
    cattailSpots.length,
  );
  cattailSpots.forEach(([ax, az, as], idx) => {
    const gy = getTerrainHeight(ax, az) - 0.02;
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

  // 2) Keep open water surface crisp without grass tufts poking through
  void riverReedSpots;

  // 3) Marsh Marigold / Water Iris Clusters along outer bank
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

  const marshLeafInst = new THREE.InstancedMesh(
    marshLeafGeo,
    createToonMaterial('#4AA24F'),
    waterFlowerSpots.length,
  );
  const marshBloomInst = new THREE.InstancedMesh(
    marshBloomGeo,
    createToonMaterial('#FFFFFF'),
    waterFlowerSpots.length,
  );
  const marshBloomPalette = [
    new THREE.Color('#FCD34D'), // Marsh marigold gold
    new THREE.Color('#B49BF7'), // Water iris violet
    new THREE.Color('#FFF4D2'), // Cream water blossom
  ];
  waterFlowerSpots.forEach(([ax, az, as], idx) => {
    const gy = getTerrainHeight(ax, az) - 0.02;
    dummyAq.position.set(ax, gy, az);
    dummyAq.rotation.set(0, idx * 0.9, 0);
    dummyAq.scale.setScalar(as);
    dummyAq.updateMatrix();
    marshLeafInst.setMatrixAt(idx, dummyAq.matrix);
    marshBloomInst.setMatrixAt(idx, dummyAq.matrix);
    marshBloomInst.setColorAt(
      idx,
      marshBloomPalette[idx % marshBloomPalette.length],
    );
  });
  [marshLeafInst, marshBloomInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // 4) Floating Water Clover & Submerged River Pebbles (no spiky grass clipping into water)
  const lowerSedges: [number, number, number, number][] = [];
  const lowerDuckweeds: [number, number, number][] = [];
  const lowerTaros: [number, number, number][] = [];
  const lowerRiverPebbles: [number, number, number][] = [];
  for (let i = 0; i < 20; i++) {
    const pz = -9.6 + i * 1.1;
    if (Math.abs(pz) < 2.25) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const cx = brookCenterX(pz);
    const inPondZone = pz > 4.0 && pz < 8.6 && side < 0;
    const dx = cx + side * (inPondZone ? 1.85 : 0.92);
    if (i % 3 === 0 && !isNearLilyPad(dx, pz + 0.14, 0.95)) {
      lowerDuckweeds.push([dx, pz + 0.14, 0.85 + (i % 2) * 0.22]);
    }
    lowerRiverPebbles.push([cx + (i % 2 === 0 ? -0.48 : 0.52), pz + 0.18, 0.72 + (i % 3) * 0.22]);
  }
  if (!isNearLilyPad(-3.85, 5.2, 0.9)) {
    lowerDuckweeds.push([-3.85, 5.2, 0.9]);
  }
  populateStreamAquaticFlora(
    group,
    getTerrainHeight,
    () => WATER_Y,
    {
      sedges: lowerSedges,
      duckweeds: lowerDuckweeds,
      waterTaros: lowerTaros,
      riverPebbles: lowerRiverPebbles,
    },
  );

  // ---------------------------------------------------------------------------
  // 3. STRAIGHT & SYMMETRICAL ARCHED WOODEN BRIDGE ("Cầu Gỗ Thẳng Hàng")
  // ---------------------------------------------------------------------------
  const bridgeGroup = new THREE.Group();
  const plankWoodMat = createToonMaterial('#C5874F');
  const plankAltMat = createToonMaterial('#B67943');
  const railWoodMat = createToonMaterial('#9C6438');
  const postCapMat = createToonMaterial('#EAD09B');

  // Flush ground-landing threshold boards on East & West banks (zero bump!)
  for (const [idx, endX] of [
    BRIDGE_CENTER_X - BRIDGE_HALF_LEN - 0.1,
    BRIDGE_CENTER_X + BRIDGE_HALF_LEN + 0.1,
  ].entries()) {
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.045, BRIDGE_HALF_WIDTH * 2 + 0.16),
      railWoodMat,
    );
    apron.position.set(endX, -0.008, 0);
    apron.rotation.z = idx === 0 ? 0.12 : -0.12;
    bridgeGroup.add(apron);
  }

  // 17 sculpted planks smoothly arching across the water
  const plankCount = 17;
  for (let i = 0; i < plankCount; i++) {
    const u = i / (plankCount - 1);
    const px = THREE.MathUtils.lerp(
      BRIDGE_CENTER_X - BRIDGE_HALF_LEN + 0.14,
      BRIDGE_CENTER_X + BRIDGE_HALF_LEN - 0.14,
      u,
    );
    const t = (px - BRIDGE_CENTER_X) / BRIDGE_HALF_LEN;
    const py = 0.025 + Math.cos(t * (Math.PI / 2)) * 0.48;
    const slope =
      (-Math.sin(t * (Math.PI / 2)) * (Math.PI / 2) * 0.48) / BRIDGE_HALF_LEN;

    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.09, BRIDGE_HALF_WIDTH * 2 + 0.08),
      i % 2 === 0 ? plankWoodMat : plankAltMat,
    );
    plank.position.set(px, py - 0.04, 0);
    plank.rotation.z = Math.atan(slope);
    bridgeGroup.add(plank);
  }

  // Curved side stringers, handrails & capped posts
  for (const sideSign of [-1, 1]) {
    const sideZ = sideSign * (BRIDGE_HALF_WIDTH + 0.04);
    const beamPts: THREE.Vector3[] = [];
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = -1 + (i / 10) * 2;
      const bx = BRIDGE_CENTER_X + t * BRIDGE_HALF_LEN;
      const by = 0.025 + Math.cos(t * (Math.PI / 2)) * 0.48;
      beamPts.push(new THREE.Vector3(bx, by - 0.07, sideZ));
      railPts.push(new THREE.Vector3(bx, by + 0.62, sideZ));
    }
    const stringer = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(beamPts),
        16,
        0.075,
        8,
        false,
      ),
      railWoodMat,
    );
    const handrail = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(railPts),
        16,
        0.052,
        8,
        false,
      ),
      railWoodMat,
    );
    bridgeGroup.add(stringer, handrail);

    for (const pt of [-0.96, 0, 0.96]) {
      const px = BRIDGE_CENTER_X + pt * BRIDGE_HALF_LEN;
      const py = 0.025 + Math.cos(pt * (Math.PI / 2)) * 0.48;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.078, 0.78, 8),
        railWoodMat,
      );
      post.position.set(px, py + 0.34, sideZ);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 10, 8),
        postCapMat,
      );
      cap.position.set(px, py + 0.75, sideZ);
      bridgeGroup.add(post, cap);
    }
  }
  group.add(bridgeGroup);

  // ---------------------------------------------------------------------------
  // 4. DETAILED MOSSY ROCKS, PICKABLE FRUIT TREES, FLOWERING BUSHES & SCENERY
  // ---------------------------------------------------------------------------
  const boulderDarkMat = createToonMaterial('#73787E');
  const dummy = new THREE.Object3D();

  const heroBoulders: [number, number, number, number][] = [
    [-1.4, -8.8, 1.32, 0.4],
    [-4.3, -9.2, 1.12, 1.6],
    [-8.0, 7.1, 1.28, 2.1],
    [9.5, -7.2, 1.38, 0.9],
    [-11.2, -3.4, 1.24, 2.8],
    [5.4, 9.6, 1.18, 1.1],
  ];

  const medRockPlacements: [number, number, number][] = [
    [-1.3, -5.8, 0.66],
    [-5.8, -4.4, 0.6],
    [-1.4, -2.3, 0.54],
    [-6.2, 2.3, 0.62],
    [-7.4, 4.7, 0.72],
    [-2.0, 4.9, 0.55],
    [-6.9, 8.9, 0.68],
    [-2.3, 9.4, 0.6],
    [3.8, -6.9, 0.64],
    [8.2, -3.1, 0.7],
    [10.2, -5.2, 0.56],
    [4.4, -1.6, 0.5],
    [-8.6, -1.8, 0.62],
    [-10.4, -5.8, 0.68],
    [-11.8, 1.4, 0.58],
    [-8.9, 4.8, 0.54],
    [7.4, 4.8, 0.64],
    [9.1, 2.2, 0.56],
    [3.2, 11.2, 0.62],
    [-0.8, 10.6, 0.54],
  ];

  // 4C. Instanced Sparse Stepping Stones ("Lối Đi Đá Thưa") + Shore Pebbles
  //     (Strictly kept clear of bridge ramps & approaches!)
  const isNearBridge = (x: number, z: number) =>
    Math.abs(x - BRIDGE_CENTER_X) < 3.55 && Math.abs(z) < 1.95;

  const steppingStones: [number, number, number][] = [];
  for (const poly of PATH_POLYLINES) {
    for (let i = 0; i < poly.length - 1; i++) {
      const [ax, az] = poly[i];
      const [bx, bz] = poly[i + 1];
      const segLen = Math.hypot(bx - ax, bz - az);
      const count = Math.max(2, Math.floor(segLen / 1.1));
      for (let k = 0; k < count; k++) {
        const t = (k + 0.35 + rand() * 0.3) / count;
        const jitterX = (rand() - 0.5) * 0.34;
        const jitterZ = (rand() - 0.5) * 0.34;
        const sx = THREE.MathUtils.lerp(ax, bx, t) + jitterX;
        const sz = THREE.MathUtils.lerp(az, bz, t) + jitterZ;
        if (isNearBridge(sx, sz)) continue;
        steppingStones.push([sx, sz, 0.22 + rand() * 0.13]);
      }
    }
  }
  for (let i = 0; i < 18; i++) {
    const pz = -8.5 + i * 1.2;
    const side = i % 2 === 0 ? 1 : -1;
    const px = brookCenterX(pz) + side * (1.62 + rand() * 0.42);
    if (isNearBridge(px, pz)) continue;
    steppingStones.push([px, pz, 0.14 + rand() * 0.1]);
  }

  const stoneGeo = new THREE.CylinderGeometry(0.95, 1.08, 0.14, 9);
  const stoneInst = new THREE.InstancedMesh(
    stoneGeo,
    createToonMaterial('#FFFFFF'),
    steppingStones.length,
  );
  const pebbleTints = [
    new THREE.Color('#D5CCC0'),
    new THREE.Color('#C4BCB0'),
    new THREE.Color('#DFD7CA'),
  ];
  steppingStones.forEach(([sx, sz, sr], idx) => {
    const gy = getTerrainHeight(sx, sz);
    dummy.position.set(sx, gy + 0.004, sz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sr, 0.22, sr * (0.78 + rand() * 0.35));
    dummy.updateMatrix();
    stoneInst.setMatrixAt(idx, dummy.matrix);
    stoneInst.setColorAt(idx, pebbleTints[idx % pebbleTints.length]);
  });
  stoneInst.instanceMatrix.needsUpdate = true;
  if (stoneInst.instanceColor) stoneInst.instanceColor.needsUpdate = true;
  stoneInst.computeBoundingSphere();
  group.add(stoneInst);

  // ---------------------------------------------------------------------------
  // 5-7. COHESIVE SHARED FLORA (FRUIT TREES, MUSHROOMS, 42 FLOWERING BUSHES, FLOWERS, GRASS)
  //      + ANIMAL CROSSING NATURE SCENERY (FALLEN LOGS, CAIRNS, CLOVERS, DANDELIONS)
  // ---------------------------------------------------------------------------
  const treeSpecs: [number, number, number, boolean, TreeFruitKind?][] = [
    [-8.5, -7.8, 1.12, false, 'apple'],
    [-11.4, -1.6, 1.05, true, 'none'],
    [-9.8, 4.4, 1.15, false, 'berry'],
    [-9.2, 8.8, 0.96, false, 'apple'],
    [3.8, -10.3, 1.12, true, 'none'],
    [8.9, -8.5, 1.15, false, 'berry'],
    [11.4, -4.2, 1.04, true, 'none'],
    [10.8, 1.2, 1.12, false, 'apple'],
    [9.4, 6.2, 1.08, false, 'berry'],
    [6.6, 10.6, 0.98, true, 'none'],
    [-0.4, -9.6, 1.02, false, 'apple'],
    [-12.2, -6.5, 0.95, true, 'none'],
    [4.9, 4.8, 1.04, false, 'berry'],
    [-7.4, -3.5, 0.96, false, 'apple'],
  ];

  const rawBushCoords: [number, number, number][] = [
    [-1.8, -4.4, 0.92],
    [2.8, 2.5, 0.9],
    [6.1, -2.5, 0.9],
    [9.4, -5.2, 0.96],
    [5.2, -8.2, 0.95],
    [-8.6, -5.8, 0.98],
    [-11.8, 4.9, 0.9],
    [-8.2, 10.1, 0.94],
    [-0.6, 11.4, 0.92],
    [5.2, 11.1, 0.95],
    [8.6, 7.6, 0.96],
    [11.4, 3.8, 0.92],
    [11.6, -1.8, 0.9],
    [-4.8, -7.8, 0.9],
    [0.6, -5.8, 0.92],
    [-10.6, -8.6, 0.92],
    [-10.8, 7.2, 0.92],
    [12.4, -5.6, 0.92],
    [7.4, -10.2, 0.92],
    [-0.4, 8.2, 0.88],
  ];

  const isLowerMeadowBlocked = (px: number, pz: number, pathClear = 1.15) => {
    if (getWaterDistance(px, pz) < 2.65) return true;
    if (getPathDistance(px, pz) < pathClear) return true;
    if (Math.abs(px - BRIDGE_CENTER_X) < 3.0 && Math.abs(pz) < 1.6) return true;
    if (Math.hypot(px - 6.6, pz + 5.6) < 2.35) return true; // Keep Hot Air Balloon pad clear
    if (Math.hypot(px - SOUP_POT_X, pz - SOUP_POT_Z) < 1.7) return true; // Keep Soup Pot clearing open
    if (Math.hypot(px - CLOUD_BOAT_GROUND_X, pz - CLOUD_BOAT_GROUND_Z) < 1.85) return true; // Keep Cloud Boat boarding rim open
    return false;
  };

  const isNearJacobPatrol = (px: number, pz: number, clearance = 1.85) => {
    for (let i = 0; i < JACOB_PATH_WAYPOINTS.length; i++) {
      const a = JACOB_PATH_WAYPOINTS[i];
      const b = JACOB_PATH_WAYPOINTS[(i + 1) % JACOB_PATH_WAYPOINTS.length];
      if (distToSegment(px, pz, a.x, a.z, b.x, b.z) < clearance) return true;
    }
    return false;
  };

  // Curate well-spaced bushes that never overlap each other, paths, trees, rocks, or Jacob's patrol route
  const bushCoords: [number, number, number][] = [];
  for (const [bx, bz, bs] of rawBushCoords) {
    if (isLowerMeadowBlocked(bx, bz, 1.55)) continue;
    if (isNearJacobPatrol(bx, bz, 1.85)) continue;
    let crowded = false;
    for (const [ex, ez] of bushCoords) {
      if (Math.hypot(bx - ex, bz - ez) < 2.25) {
        crowded = true;
        break;
      }
    }
    if (crowded) continue;
    for (const [tx, tz, ts] of treeSpecs) {
      if (Math.hypot(bx - tx, bz - tz) < 1.35 * ts) {
        crowded = true;
        break;
      }
    }
    if (crowded) continue;
    for (const [rx, rz, rs] of heroBoulders) {
      if (Math.hypot(bx - rx, bz - rz) < 1.3 * rs) {
        crowded = true;
        break;
      }
    }
    if (!crowded) bushCoords.push([bx, bz, bs]);
  }

  const flowerCoords: [number, number, number][] = [];
  for (let i = 0; i < 120 && flowerCoords.length < 68; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 1.9 + rand() * (getIslandRadius(angle) - 3.3);
    const fx = Math.cos(angle) * rad;
    const fz = Math.sin(angle) * rad;
    if (isLowerMeadowBlocked(fx, fz, 1.15)) continue;
    flowerCoords.push([fx, fz, 0.85 + rand() * 0.4]);
  }

  const grassTuftCoords: [number, number, number][] = [];
  for (let i = 0; i < 140 && grassTuftCoords.length < 88; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 1.6 + rand() * (getIslandRadius(angle) - 2.6);
    const gx = Math.cos(angle) * rad;
    const gz = Math.sin(angle) * rad;
    if (isLowerMeadowBlocked(gx, gz, 0.95)) continue;
    grassTuftCoords.push([gx, gz, 0.8 + rand() * 0.48]);
  }

  populateCohesiveIslandFlora(group, getTerrainHeight, circleColliders, {
    trees: treeSpecs,
    heroBoulders,
    medRocks: medRockPlacements,
    bushes: bushCoords,
    flowers: flowerCoords,
    grassTufts: grassTuftCoords,
    seededRandFn: rand,
    harvestNodes,
    fruitTrees: fruitTreeHandles,
    plateau: 'lower',
    idPrefix: 'lower',
    skipMushroom: (mx, mz) => getWaterDistance(mx, mz) < 1.8,
  });

  // Lower Island Landmarks: Hot Air Balloon on NE Hilltop, Wooden Undershot Waterwheel
  const balloon = buildHotAirBalloon(
    group,
    6.6,
    -5.6,
    getTerrainHeight,
    circleColliders,
  );
  const lowerWaterwheel = buildWaterwheel(
    group,
    -0.82,
    -4.1,
    WATER_Y,
    -1,
    getTerrainHeight,
    circleColliders,
  );

  // Lower Island Natural Animal Crossing Scenery (Fallen logs, stream cairns, clovers & dandelions)
  const lowerClovers: [number, number, number][] = [];
  const lowerDandelions: [number, number, number][] = [];
  for (let i = 0; i < 110 && lowerClovers.length < 44; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 1.8 + rand() * (getIslandRadius(angle) - 2.9);
    const cx = Math.cos(angle) * rad;
    const cz = Math.sin(angle) * rad;
    if (isLowerMeadowBlocked(cx, cz, 1.0)) continue;
    lowerClovers.push([cx, cz, 0.9 + rand() * 0.45]);
  }
  for (let i = 0; i < 90 && lowerDandelions.length < 28; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 2.0 + rand() * (getIslandRadius(angle) - 3.1);
    const dx = Math.cos(angle) * rad;
    const dz = Math.sin(angle) * rad;
    if (isLowerMeadowBlocked(dx, dz, 1.1)) continue;
    lowerDandelions.push([dx, dz, 0.85 + rand() * 0.4]);
  }
  buildNatureSceneryProps(group, getTerrainHeight, circleColliders, {
    fallenLogs: [
      [-9.2, -1.0, 0.42, 0.96],
      [7.6, 8.2, -0.58, 0.98],
      [-5.4, 9.6, 0.25, 0.94],
    ],
    cairns: [
      [-1.05, -6.9, 0.92],
      [-6.8, 3.6, 0.95],
      [0.2, 4.9, 0.88],
    ],
    clovers: lowerClovers,
    dandelions: lowerDandelions,
  });

  // ---------------------------------------------------------------------------
  // 8. TIDY CONNECTED FENCES, SIGNPOSTS & SKY LANTERNS
  // ---------------------------------------------------------------------------
  const fenceWoodMat = createToonMaterial('#C58B52');

  // Neat connected South Cloud Lookout Balcony Fence
  buildWoodenFenceChain(
    group,
    [
      [0.25, 11.95],
      [1.65, 12.15],
      [3.05, 11.95],
      [4.35, 11.55],
    ],
    getTerrainHeight,
    circleColliders,
    fenceWoodMat,
    postCapMat,
  );

  // Neat connected North-East Hilltop Terrace Fence
  buildWoodenFenceChain(
    group,
    [
      [7.8, -3.55],
      [8.65, -4.65],
      [8.95, -5.95],
    ],
    getTerrainHeight,
    circleColliders,
    fenceWoodMat,
    postCapMat,
  );

  // Cozy Signposts
  const buildSignpost = (x: number, z: number, rotY: number) => {
    const gy = getTerrainHeight(x, z);
    const sign = new THREE.Group();
    sign.position.set(x, gy, z);
    sign.rotation.y = rotY;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.085, 1.05, 8),
      railWoodMat,
    );
    post.position.y = 0.52;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.34, 0.08),
      plankWoodMat,
    );
    board.position.set(0, 0.84, 0.05);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.12, 8),
      railWoodMat,
    );
    cap.position.y = 1.08;
    sign.add(post, board, cap);
    group.add(sign);
    circleColliders.push({ x, z, radius: 0.36 });
  };
  buildSignpost(-0.7, -1.2, 0.35);
  buildSignpost(4.65, -4.55, -0.5);

  // Warm Sky Lantern Posts
  const lanternGlowMat = createToonMaterial('#FFE694', {
    emissive: '#FFD05B',
    emissiveIntensity: 0.45,
  });
  const buildLantern = (x: number, z: number) => {
    const gy = getTerrainHeight(x, z);
    const lGroup = new THREE.Group();
    lGroup.position.set(x, gy, z);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 1.35, 8),
      railWoodMat,
    );
    pole.position.y = 0.67;
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.07, 0.07),
      railWoodMat,
    );
    arm.position.set(0.14, 1.28, 0);
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.22, 8),
      lanternGlowMat,
    );
    lamp.position.set(0.28, 1.12, 0);
    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.12, 8),
      boulderDarkMat,
    );
    hood.position.set(0.28, 1.25, 0);
    lGroup.add(pole, arm, lamp, hood);
    group.add(lGroup);
    circleColliders.push({ x, z, radius: 0.32 });
  };
  buildLantern(1.75, 2.55);
  buildLantern(-6.2, -1.2);
  buildLantern(4.95, -7.2);

  // ---------------------------------------------------------------------------
  // 9. SKY ISLAND FLUFFY CLOUDS & DISTANT FLOATING MINI-ISLETS ("Đảo Mây")
  // ---------------------------------------------------------------------------
  interface CloudCluster {
    baseX: number;
    baseY: number;
    baseZ: number;
    speed: number;
    phase: number;
    puffStart: number;
    puffOffsets: [number, number, number, number][];
  }

  const cloudClusters: CloudCluster[] = [];
  let totalPuffs = 0;

  const cloudRings: [number, number, number, number][] = [
    [10, 19.5, 26.0, -3.6],
    [12, 27.0, 38.0, -2.0],
  ];

  for (const [count, minR, maxR, baseY] of cloudRings) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand() * 0.4;
      const dist = minR + rand() * (maxR - minR);
      const cx = Math.cos(a) * dist;
      const cz = Math.sin(a) * dist;
      // Never place any cloud touching or sitting inside either Sky Island!
      if (isInsideUpperPlateau(cx, cz, -6.5)) continue;
      if (Math.hypot(cx, cz) < 18.5) continue;
      const cy = baseY + (rand() - 0.5) * 1.4;
      const cScale = 1.05 + rand() * 0.6;

      const puffOffsets: [number, number, number, number][] = [
        [0, 0, 0, 1.55 * cScale],
        [-1.15 * cScale, -0.15 * cScale, 0.2 * cScale, 1.15 * cScale],
        [1.18 * cScale, -0.1 * cScale, -0.15 * cScale, 1.2 * cScale],
        [0.15 * cScale, 0.48 * cScale, -0.25 * cScale, 1.05 * cScale],
      ];

      cloudClusters.push({
        baseX: cx,
        baseY: cy,
        baseZ: cz,
        speed: 0.14 + rand() * 0.18,
        phase: rand() * Math.PI * 2,
        puffStart: totalPuffs,
        puffOffsets,
      });
      totalPuffs += puffOffsets.length;
    }
  }

  // Far-horizon high clouds strictly outside the expanded upper plateau perimeter
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const cx = Math.cos(a) * (48 + rand() * 14);
    const cz = -34.5 + Math.sin(a) * (44 + rand() * 12);
    if (isInsideUpperPlateau(cx, cz, -9.0)) continue;
    const cy = 14.5 + (rand() - 0.5) * 3.0;
    const cScale = 1.35 + rand() * 0.4;
    const puffOffsets: [number, number, number, number][] = [
      [0, 0, 0, 1.55 * cScale],
      [-1.15 * cScale, -0.15 * cScale, 0.2 * cScale, 1.15 * cScale],
      [1.18 * cScale, -0.1 * cScale, -0.15 * cScale, 1.2 * cScale],
      [0.15 * cScale, 0.48 * cScale, -0.25 * cScale, 1.05 * cScale],
    ];
    cloudClusters.push({
      baseX: cx,
      baseY: cy,
      baseZ: cz,
      speed: 0.12 + rand() * 0.12,
      phase: rand() * Math.PI * 2,
      puffStart: totalPuffs,
      puffOffsets,
    });
    totalPuffs += puffOffsets.length;
  }

  const cloudInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 12, 10),
    createToonMaterial('#FFFFFF'),
    totalPuffs,
  );
  const cloudPalette = [
    new THREE.Color('#FFFFFF'),
    new THREE.Color('#F7FBFF'),
    new THREE.Color('#FFFBF2'),
  ];
  cloudClusters.forEach((cl, cIdx) => {
    cl.puffOffsets.forEach(([ox, oy, oz, pr], pIdx) => {
      dummy.position.set(cl.baseX + ox, cl.baseY + oy, cl.baseZ + oz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(pr * 1.25, pr * 0.78, pr * 1.08);
      dummy.updateMatrix();
      const id = cl.puffStart + pIdx;
      cloudInst.setMatrixAt(id, dummy.matrix);
      cloudInst.setColorAt(id, cloudPalette[(cIdx + pIdx) % cloudPalette.length]);
    });
  });
  cloudInst.instanceMatrix.needsUpdate = true;
  if (cloudInst.instanceColor) cloudInst.instanceColor.needsUpdate = true;
  cloudInst.frustumCulled = false;
  group.add(cloudInst);

  // Two decorative miniature floating sky islets in the background
  const buildMiniSkyIslet = (x: number, y: number, z: number, scale: number) => {
    const mini = new THREE.Group();
    mini.position.set(x, y, z);
    mini.scale.setScalar(scale);
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.0, 0.45, 14),
      createToonMaterial('#82C462'),
    );
    const rock = new THREE.Mesh(
      new THREE.ConeGeometry(1.95, 2.8, 10),
      boulderDarkMat,
    );
    rock.rotation.x = Math.PI;
    rock.position.y = -1.6;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.25, 1.1, 8),
      railWoodMat,
    );
    trunk.position.set(0.2, 0.75, 0);
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 12, 10),
      createToonMaterial('#6CC05B'),
    );
    leaf.position.set(0.2, 1.55, 0);
    mini.add(top, rock, trunk, leaf);
    group.add(mini);
  };
  buildMiniSkyIslet(-32, 3.0, 10, 1.15);
  buildMiniSkyIslet(31, 3.5, 9, 1.0);

  // ---------------------------------------------------------------------------
  // 10. UPPER TOWN PLATEAU, CLIFF WATERFALL, LOWER SWING & UNDERGROUND CAVE
  // ---------------------------------------------------------------------------
  const upperTown = buildUpperTownAndLandmarks(
    group,
    getTerrainHeight,
    WATER_Y,
    circleColliders,
    waterTextures,
  );
  harvestNodes.push(...upperTown.upperHarvestNodes);
  fruitTreeHandles.push(...upperTown.upperFruitTrees);

  // COZY TALL SINGLE-POST WOODEN GARDEN SWING ("Xích Đu Gỗ Đảo Mây")
  const SWING_X = 0.55;
  const SWING_Z = 7.35;
  const SWING_YAW = -0.35;
  const swingGroundY = getTerrainHeight(SWING_X, SWING_Z);
  const swingGroup = new THREE.Group();
  swingGroup.position.set(SWING_X, swingGroundY, SWING_Z);
  swingGroup.rotation.y = SWING_YAW;

  const swingFrameMat = createToonMaterial('#9A6238');
  const swingTrimMat = createToonMaterial('#7D4E2C');
  const swingSeatMat = createToonMaterial('#D29356');
  const swingRopeMat = createToonMaterial('#DFC394');
  const swingLeafMat = createToonMaterial('#53AB4D');
  const swingBlossomMat = createToonMaterial('#FF93A8');

  const postHalfSpan = 0.92;
  const beamHeight = 2.66;

  // Single sturdy upright timber post per side (zero V-frame clutter!) + grounded base blocks
  for (const side of [-1, 1]) {
    const legX = side * postHalfSpan;
    const footPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.11, 0.72),
      swingTrimMat,
    );
    footPad.position.set(legX, 0.055, 0);
    const footBrace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.105, 0.24, 8),
      swingTrimMat,
    );
    footBrace.position.set(legX, 0.18, 0);

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.084, beamHeight, 10),
      swingFrameMat,
    );
    post.position.set(legX, beamHeight * 0.5, 0);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), postCapMat);
    cap.position.set(legX, beamHeight + 0.07, 0);

    swingGroup.add(footPad, footBrace, post, cap);

    const worldLegX = SWING_X + Math.cos(SWING_YAW) * legX;
    const worldLegZ = SWING_Z - Math.sin(SWING_YAW) * legX;
    circleColliders.push({ x: worldLegX, z: worldLegZ, radius: 0.34 });
  }

  // Tall top cross-beam comfortably clear above seated character's head
  const topBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, postHalfSpan * 2 + 0.36, 10),
    swingFrameMat,
  );
  topBeam.rotation.z = Math.PI / 2;
  topBeam.position.set(0, beamHeight - 0.04, 0);
  swingGroup.add(topBeam);
  for (const side of [-1, 1]) {
    const endCap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 6), postCapMat);
    endCap.position.set(side * (postHalfSpan + 0.18), beamHeight - 0.04, 0);
    const flowerBud = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 7, 5),
      swingBlossomMat,
    );
    flowerBud.position.set(side * (postHalfSpan - 0.18), beamHeight + 0.05, 0.05);
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 6, 5),
      swingLeafMat,
    );
    leaf.scale.set(1.2, 0.45, 0.8);
    leaf.position.set(side * (postHalfSpan - 0.28), beamHeight + 0.03, -0.04);
    swingGroup.add(endCap, flowerBud, leaf);
  }

  // Oscillating seat pivot anchored high at crossbar (y = 2.62), seat hanging cleanly at y = 0.56
  const swingSeatPivot = new THREE.Group();
  swingSeatPivot.position.set(0, beamHeight - 0.04, 0);
  const swingSeatLocalY = -(beamHeight - 0.04 - 0.56); // -2.06

  for (const side of [-1, 1]) {
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, Math.abs(swingSeatLocalY), 6),
      swingRopeMat,
    );
    rope.position.set(side * 0.46, swingSeatLocalY * 0.5, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.014, 6, 10), swingTrimMat);
    ring.rotation.y = Math.PI * 0.5;
    ring.position.set(side * 0.46, 0, 0);
    swingSeatPivot.add(rope, ring);
  }

  const seatBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.075, 0.38),
    swingSeatMat,
  );
  seatBoard.position.set(0, swingSeatLocalY, 0);
  const seatCushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.042, 0.3),
    createToonMaterial('#F7BA4E'),
  );
  seatCushion.position.set(0, swingSeatLocalY + 0.048, 0);
  swingSeatPivot.add(seatBoard, seatCushion);
  swingGroup.add(swingSeatPivot);
  group.add(swingGroup);

  let swingOccupied = false;
  let swingCurrentPitch = 0;
  const swingSeatAnchorObj = new THREE.Object3D();
  swingSeatAnchorObj.position.set(0, swingSeatLocalY + 0.06, 0.02);
  swingSeatPivot.add(swingSeatAnchorObj);

  const swingSeatHandle: SwingSeatHandle = {
    id: SWING_SEAT_ID,
    label: 'Ngồi xích đu',
    color: '#E07A42',
    x: SWING_X,
    y: swingGroundY + 0.62,
    z: SWING_Z,
    yaw: SWING_YAW,
    setOccupied: (occupied: boolean) => {
      swingOccupied = occupied;
    },
    getWorldPose: (outPos: THREE.Vector3) => {
      swingSeatPivot.updateMatrixWorld(true);
      swingSeatAnchorObj.getWorldPosition(outPos);
      return swingCurrentPitch;
    },
  };

  // CUTE ANIMATED CAMPFIRE SOUP POT ("Nồi Súp Ấm Áp Đảo Mây")
  const soupGroundY = getTerrainHeight(SOUP_POT_X, SOUP_POT_Z);
  const soupPotGroup = new THREE.Group();
  soupPotGroup.position.set(SOUP_POT_X, soupGroundY, SOUP_POT_Z);
  soupPotGroup.rotation.y = -0.32;

  const soupStoneMat = createToonMaterial('#7D8591');
  const soupLogMat = createToonMaterial('#7C4B2A');
  const soupEmberMat = createToonMaterial('#F97316', {
    emissive: '#EA580C',
    emissiveIntensity: 0.9,
  });
  const flameOuterMat = createToonMaterial('#EF4444', {
    emissive: '#DC2626',
    emissiveIntensity: 0.75,
  });
  const flameMidMat = createToonMaterial('#FB923C', {
    emissive: '#F97316',
    emissiveIntensity: 0.85,
  });
  const flameCoreMat = createToonMaterial('#FDE047', {
    emissive: '#FACC15',
    emissiveIntensity: 0.95,
  });
  const potBodyMat = createToonMaterial('#E27248');
  const potRimMat = createToonMaterial('#FFF3E0');
  const potSoupMat = createToonMaterial('#F7BC4E');
  const steamMat = new THREE.MeshBasicMaterial({
    color: '#FFFDF7',
    transparent: true,
    opacity: 0.56,
  });

  // Ring of 8 rounded firepit stones
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.135, 0),
      soupStoneMat,
    );
    stone.scale.set(1.18, 0.72, 0.95);
    stone.position.set(Math.cos(a) * 0.44, 0.07, Math.sin(a) * 0.44);
    stone.rotation.set(i * 0.3, a, 0.1 * i);
    soupPotGroup.add(stone);
  }

  // Glowing ember bed + crossed firewood logs
  const emberBed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.055, 10),
    soupEmberMat,
  );
  emberBed.position.y = 0.03;
  soupPotGroup.add(emberBed);

  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.058, 0.62, 7),
      soupLogMat,
    );
    log.rotation.z = Math.PI * 0.46;
    log.rotation.y = (i / 3) * Math.PI;
    log.position.y = 0.085;
    soupPotGroup.add(log);
  }

  // Stylized multi-layered campfire flames flickering under pot
  const flameMeshes: { mesh: THREE.Mesh; speed: number; phase: number; baseY: number }[] = [];
  const flameSpecs: [number, number, number, number, THREE.Material, number][] = [
    [0, 0.22, 0, 0.14, flameOuterMat, 0.44],
    [0.08, 0.21, 0.06, 0.10, flameMidMat, 0.34],
    [-0.08, 0.20, -0.05, 0.095, flameMidMat, 0.32],
    [0.01, 0.23, 0.02, 0.075, flameCoreMat, 0.25],
  ];
  flameSpecs.forEach(([fx, fy, fz, r, mat, h], idx) => {
    const fl = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat);
    fl.position.set(fx, fy, fz);
    soupPotGroup.add(fl);
    flameMeshes.push({ mesh: fl, speed: 7.5 + idx * 2.1, phase: idx * 1.4, baseY: fy });
  });

  // Rustic wooden tripod poles + crossbar supporting pot
  const tripodMat = createToonMaterial('#8B5831');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.044, 1.38, 7),
      tripodMat,
    );
    pole.position.set(Math.cos(a) * 0.34, 0.62, Math.sin(a) * 0.34);
    pole.lookAt(0, 1.24, 0);
    pole.rotateX(Math.PI * 0.5);
    soupPotGroup.add(pole);
  }
  const tripodApex = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 8, 6),
    swingRopeMat,
  );
  tripodApex.position.set(0, 1.24, 0);
  const hangerChain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6),
    swingTrimMat,
  );
  hangerChain.position.set(0, 1.02, 0);
  soupPotGroup.add(tripodApex, hangerChain);

  // Cute chunky enamel soup pot (with ears, cream rim, simmering soup + bubbling lid + ladle!)
  const potGroup = new THREE.Group();
  potGroup.position.set(0, 0.54, 0);
  soupPotGroup.add(potGroup);

  const potBelly = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 14, 10),
    potBodyMat,
  );
  potBelly.scale.set(1.06, 0.84, 1.06);
  const potRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.285, 0.038, 7, 16),
    potRimMat,
  );
  potRim.rotation.x = Math.PI * 0.5;
  potRim.position.y = 0.165;
  const potSoupSurf = new THREE.Mesh(
    new THREE.CylinderGeometry(0.265, 0.25, 0.04, 14),
    potSoupMat,
  );
  potSoupSurf.position.y = 0.145;
  potGroup.add(potBelly, potRim, potSoupSurf);

  // Side pot ear handles
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.022, 6, 10, Math.PI),
      potRimMat,
    );
    ear.position.set(s * 0.32, 0.08, 0);
    ear.rotation.z = s * -Math.PI * 0.5;
    potGroup.add(ear);
  }

  // Cute wooden ladle sticking cheerily out of the stew
  const ladleStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.015, 0.34, 6),
    swingSeatMat,
  );
  ladleStick.position.set(0.14, 0.26, 0.08);
  ladleStick.rotation.set(0.22, 0, -0.45);
  potGroup.add(ladleStick);

  // Boiling soup bubbles popping around rim
  const soupBubbles: { mesh: THREE.Mesh; phase: number; ox: number; oz: number }[] = [];
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2 + 0.5;
    const ox = Math.cos(ba) * 0.14;
    const oz = Math.sin(ba) * 0.14;
    const bub = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 7, 6),
      flameCoreMat,
    );
    bub.position.set(ox, 0.17, oz);
    potGroup.add(bub);
    soupBubbles.push({ mesh: bub, phase: b * 0.95, ox, oz });
  }

  // Cute rattling domed lid bubbling up & down from steam pressure!
  const lidGroup = new THREE.Group();
  const LID_BASE_Y = 0.185;
  lidGroup.position.set(-0.02, LID_BASE_Y, -0.01);
  const lidDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
    potBodyMat,
  );
  lidDome.scale.set(1.02, 0.48, 1.02);
  const lidKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 8, 6),
    potRimMat,
  );
  lidKnob.position.y = 0.145;
  lidGroup.add(lidDome, lidKnob);
  potGroup.add(lidGroup);

  // Rising fluffy steam puffs
  const steamPuffs: { mesh: THREE.Mesh; phase: number; ox: number; oz: number }[] = [];
  for (let s = 0; s < 5; s++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), steamMat);
    const ox = Math.cos(s * 1.9) * 0.08;
    const oz = Math.sin(s * 1.9) * 0.08;
    sp.position.set(ox, 0.88 + s * 0.14, oz);
    soupPotGroup.add(sp);
    steamPuffs.push({ mesh: sp, phase: s * 0.2, ox, oz });
  }

  // Invisible tap hitbox for Soup Pot
  const soupHitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 1.3, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  soupHitProxy.position.y = 0.65;
  soupPotGroup.add(soupHitProxy);

  group.add(soupPotGroup);
  circleColliders.push({ x: SOUP_POT_X, z: SOUP_POT_Z, radius: 0.72 });

  const soupPotAnchor = new THREE.Vector3(SOUP_POT_X, soupGroundY + 0.85, SOUP_POT_Z);
  const soupPotRayTargets: THREE.Object3D[] = [potBelly, lidDome, soupHitProxy];

  // HOVERING CLOUD BOAT ("THUYỀN MÂY BỒNG BỀNH") OFF THE SOUTH-WEST SKY RIM
  const cloudBoat = buildCloudBoat(
    group,
    CLOUD_BOAT_X,
    CLOUD_BOAT_Z,
    CLOUD_BOAT_GROUND_X,
    CLOUD_BOAT_GROUND_Z,
    getTerrainHeight,
  );

  // CLIFF CAVE ARCHWAY + DESCENDING STAIRS + SPACIOUS LIT CAVERN
  const portalCliffZ = getSouthCliffFaceZ(CAVE_PORTAL_X, 0);
  const caveSystem = createCaveSystem(portalCliffZ, getTerrainHeight, circleColliders);
  harvestNodes.push(...caveSystem.harvestNodes);
  group.add(caveSystem.portalGroup);
  stageRoot.add(caveSystem.cavernGroup);

  const harvestNodeById = new Map<string, HarvestNodeHandle>();
  for (const hn of harvestNodes) {
    harvestNodeById.set(hn.id, hn);
  }
  const fruitTreeById = new Map<string, FruitTreeHandle>();
  for (const ft of fruitTreeHandles) {
    fruitTreeById.set(ft.id, ft);
  }
  const activeShakes: {
    node: HarvestNodeHandle;
    elapsed: number;
    duration: number;
    dirX: number;
    dirZ: number;
  }[] = [];

  stageRoot.updateMatrixWorld(true);
  scene.add(stageRoot);

  let inCaveState = false;
  const setInCave = (inCave: boolean) => {
    if (inCaveState === inCave) return;
    inCaveState = inCave;
    group.visible = !inCave;
    caveSystem.setLightsEnabled(inCave);
    if (inCave) {
      scene.background = caveBgColor;
      scene.fog = caveFog;
      ambLight.intensity = 0.68;
      hemiLight.color.set('#FFE0B8');
      hemiLight.groundColor.set('#4D4742');
      hemiLight.intensity = 0.78;
      keyLight.intensity = 0.16;
      rimLight.intensity = 0.22;
    } else {
      scene.background = skyColor;
      scene.fog = outdoorFog;
      ambLight.intensity = 0.45;
      hemiLight.color.set('#FFFFFF');
      hemiLight.groundColor.set('#98C47A');
      hemiLight.intensity = 0.86;
      keyLight.intensity = 0.9;
      rimLight.intensity = 0.38;
    }
  };

  // ---------------------------------------------------------------------------
  // PUBLIC QUERIES & COLLISION RESOLUTION
  // ---------------------------------------------------------------------------
  const getGroundHeight = (
    x: number,
    z: number,
    currentY = 0,
  ): number => {
    if (inCaveState) {
      return caveSystem.getGroundHeight(x, z);
    }
    if (currentY >= UPPER_PLATEAU_Y - 0.8 && isInsideUpperPlateau(x, z, 0.25)) {
      const summitY = upperTown.westPark.elevator.getGroundHeight(x, z, currentY);
      if (summitY !== null) return summitY;
      return getUpperTerrainHeight(x, z);
    }
    const tY = getTerrainHeight(x, z);
    const bY = getBridgeDeckY(x, z);
    if (bY !== null) return Math.max(tY, bY);
    return tY;
  };

  const getSurfaceType = (
    x: number,
    z: number,
    currentY = 0,
  ): SurfaceType => {
    if (inCaveState) return 'cave';
    if (currentY >= UPPER_PLATEAU_Y - 0.8 && isInsideUpperPlateau(x, z, 0.25)) {
      return 'upper-town';
    }
    if (getBridgeDeckY(x, z) !== null) return 'bridge';
    if (getWaterDistance(x, z) < 2.25) return 'water-edge';
    if (getPathDistance(x, z) < 1.1) return 'path';
    if (getHillHeight(x, z) > 0.35) return 'hill';
    return 'grass';
  };

  const resolveCollision = (
    x: number,
    z: number,
    actorRadius = 0.36,
    currentY = 0,
    airHeight = 0,
    isDragonFlying = false,
  ): { x: number; z: number } => {
    if (inCaveState) {
      return caveSystem.resolveCollision(x, z, actorRadius);
    }

    let rx = x;
    let rz = z;
    const canJumpClear = (col: CircleCollider) =>
      col.jumpTopY !== undefined &&
      airHeight > 0.08 &&
      currentY + 0.56 >= col.jumpTopY;

    // Flying high on the Dragon Mount clears ALL ground/water/building obstacles; keep only cliff (when below rim) and outer world perimeter
    if (isDragonFlying) {
      if (currentY >= UPPER_PLATEAU_Y - 0.35) {
        rx = THREE.MathUtils.clamp(rx, -(UPPER_RX - 0.35), UPPER_RX - 0.35);
        const minNorthZ = upperNorthEdgeZ(rx) + 0.35;
        if (rz < minNorthZ) rz = minNorthZ;

        const southPlateauZ = upperSouthEdgeZ(rx);
        if (rz > southPlateauZ) {
          // Over the wide East/West Upper Plateau wings outside the Lower Island footprint, stay within Upper Plateau south rim
          if (Math.abs(rx) > 15.2) {
            rz = southPlateauZ;
          } else {
            const angle = Math.atan2(rz, rx);
            const maxR = getIslandRadius(angle) + 0.35;
            const r = Math.hypot(rx, rz);
            if (r > maxR) {
              rx = (rx / r) * maxR;
              rz = (rz / r) * maxR;
            }
          }
        }
        return { x: rx, z: rz };
      }

      // Flying over Lower Island below Upper Plateau rim: pass freely over river, bridges, rocks, fences, houses & trees, but stay outside rock cliff wall
      const cliffLimitZ = getSouthCliffFaceZ(rx, 0) + 0.34;
      if (rz < cliffLimitZ) {
        rz = cliffLimitZ;
      }
      const angle = Math.atan2(rz, rx);
      const maxR = getIslandRadius(angle) + 0.35;
      const r = Math.hypot(rx, rz);
      if (r > maxR) {
        rx = (rx / r) * maxR;
        rz = (rz / r) * maxR;
      }
      return { x: rx, z: rz };
    }

    if (
      currentY >= upperTown.westPark.elevator.deckY - 3.5 &&
      upperTown.westPark.elevator.getGroundHeight(x, z, currentY) !== null
    ) {
      return upperTown.westPark.elevator.resolveSummitCollision(x, z, actorRadius);
    }

    if (currentY >= 5.5) {
      // Upper Town Plateau collisions
      for (const col of upperTown.upperCircleColliders) {
        if (canJumpClear(col)) continue;
        const dx = rx - col.x;
        const dz = rz - col.z;
        const minD = col.radius + actorRadius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minD * minD) {
          const dist = Math.sqrt(distSq) || 0.001;
          rx = col.x + (dx / dist) * minD;
          rz = col.z + (dz / dist) * minD;
        }
      }

      for (const box of upperTown.upperBoxColliders) {
        const closestX = THREE.MathUtils.clamp(rx, box.minX, box.maxX);
        const closestZ = THREE.MathUtils.clamp(rz, box.minZ, box.maxZ);
        const dx = rx - closestX;
        const dz = rz - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < actorRadius * actorRadius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            rx = closestX + (dx / dist) * actorRadius;
            rz = closestZ + (dz / dist) * actorRadius;
          } else {
            rz = rz >= UPPER_BRIDGE_Z ? box.maxZ + actorRadius : box.minZ - actorRadius;
          }
        }
      }

      // Keep inside upper plateau outer cliff rims with generous exploration space
      rx = THREE.MathUtils.clamp(rx, -(UPPER_RX - 0.52), UPPER_RX - 0.52);
      const maxZ = upperSouthEdgeZ(rx) - 0.38;
      const minZ = upperNorthEdgeZ(rx) + 0.42;
      rz = THREE.MathUtils.clamp(rz, minZ, maxZ);

      // Keep out of upper stream except on cute arched wooden bridge
      const onUpperBridge =
        Math.abs(rx - UPPER_BRIDGE_X) <= UPPER_BRIDGE_HALF_LEN + 0.14 &&
        Math.abs(rz - UPPER_BRIDGE_Z) <= UPPER_BRIDGE_HALF_WIDTH + 0.04;
      if (!onUpperBridge && !isInsideUpperPlateau(rx, rz, 0.34)) {
        rz = THREE.MathUtils.clamp(rz, minZ, maxZ);
      }
      if (!onUpperBridge && airHeight <= 0.25) {
        const swd = getUpperStreamDistance(rx, rz);
        const minStream = 1.04;
        if (swd < minStream && rz < -11.5 && rz > -41.4) {
          const cx = upperStreamCenterX(rz);
          const sign = rx >= cx ? 1 : -1;
          rx = cx + sign * minStream;
        }
      }

      return { x: rx, z: rz };
    }

    // Lower Island collisions
    for (const col of circleColliders) {
      if (canJumpClear(col)) continue;
      const dx = rx - col.x;
      const dz = rz - col.z;
      const minD = col.radius + actorRadius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minD * minD) {
        const dist = Math.sqrt(distSq) || 0.001;
        rx = col.x + (dx / dist) * minD;
        rz = col.z + (dz / dist) * minD;
      }
    }

    for (const box of boxColliders) {
      const closestX = THREE.MathUtils.clamp(rx, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(rz, box.minZ, box.maxZ);
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < actorRadius * actorRadius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          rx = closestX + (dx / dist) * actorRadius;
          rz = closestZ + (dz / dist) * actorRadius;
        } else {
          rz = rz >= 0 ? box.minZ - actorRadius : box.maxZ + actorRadius;
        }
      }
    }

    const onBridge = getBridgeDeckY(rx, rz) !== null;
    if (!onBridge && airHeight <= 0.25) {
      const wd = getWaterDistance(rx, rz);
      const minWaterClearance = 1.12;
      if (wd < minWaterClearance) {
        const cx = brookCenterX(rz);
        const dPond = Math.hypot((rx + 4.9) * 0.84, rz - 6.2) - 1.05;
        if (dPond <= Math.abs(rx - cx)) {
          const px = rx + 4.9;
          const pz = rz - 6.2;
          const len = Math.hypot(px, pz) || 0.001;
          const targetLen = (minWaterClearance + 1.05) / 0.9;
          rx = -4.9 + (px / len) * targetLen;
          rz = 6.2 + (pz / len) * targetLen;
        } else {
          const sign = rx >= cx ? 1 : -1;
          rx = cx + sign * minWaterClearance;
        }
      }
    }

    // Stop player smoothly in front of towering North cliff wall EXCEPT inside Cave Archway!
    const cliffLimitZ = getSouthCliffFaceZ(rx, 0) + 0.34;
    const inCaveCorridor = Math.abs(rx - CAVE_PORTAL_X) <= 1.08;
    if (rz < cliffLimitZ && !inCaveCorridor) {
      rz = cliffLimitZ;
    }

    const angle = Math.atan2(rz, rx);
    const maxR = getIslandRadius(angle) - 0.3;
    const r = Math.hypot(rx, rz);
    if (r > maxR && !inCaveCorridor) {
      rx = (rx / r) * maxR;
      rz = (rz / r) * maxR;
    }

    return { x: rx, z: rz };
  };

  const clampCameraPosition = (
    camPos: THREE.Vector3,
    playerY: number,
    activeGroundY: number,
    isClimbing = false,
  ) => {
    if (inCaveState) {
      caveSystem.clampCameraPosition(camPos);
      return;
    }

    // 1. Prevent camera from penetrating the towering Upper Town cliff or dipping under the plateau
    if (Math.abs(camPos.x) < UPPER_RX + 1.0) {
      const southLimit = getSouthCliffFaceZ(camPos.x, 0) + 0.95;
      const northLimit = upperNorthEdgeZ(camPos.x) - 1.0;
      if (camPos.z <= southLimit && camPos.z >= northLimit) {
        const clampedX = THREE.MathUtils.clamp(
          camPos.x,
          -(UPPER_RX - 0.4),
          UPPER_RX - 0.4,
        );
        const upperSurfY = isInsideUpperPlateau(clampedX, camPos.z, 0.25)
          ? getUpperTerrainHeight(clampedX, camPos.z)
          : UPPER_PLATEAU_Y;

        // While climbing the vine or flying below plateau rim, never violently snap camera Y to UPPER_PLATEAU_Y!
        if (isClimbing || playerY < UPPER_PLATEAU_Y - 0.8) {
          if (camPos.y < upperSurfY + 0.85) {
            if (camPos.z > southLimit - 4.8) {
              camPos.z = southLimit;
            } else {
              camPos.y = upperSurfY + 0.85;
            }
          }
        } else if (camPos.y < upperSurfY + 0.75) {
          camPos.y = upperSurfY + 0.75;
        }
      }
    }

    // 2. Keep camera strictly above the lower island terrain and never below ground level
    const angle = Math.atan2(camPos.z, camPos.x);
    const radialDist = Math.hypot(camPos.x, camPos.z);
    const lowerGround =
      radialDist <= getIslandRadius(angle) + 1.4
        ? Math.max(WATER_Y, getTerrainHeight(camPos.x, camPos.z))
        : 0;

    const minFloorY =
      !isClimbing &&
      playerY >= UPPER_PLATEAU_Y - 0.8 &&
      isInsideUpperPlateau(camPos.x, camPos.z, 0.4)
        ? UPPER_PLATEAU_Y + 0.65
        : Math.max(activeGroundY + 0.55, lowerGround + 0.75, 0.55);

    if (camPos.y < minFloorY) {
      camPos.y = minFloorY;
    }
  };

  return {
    group: stageRoot,
    getGroundHeight,
    getSurfaceType,
    resolveCollision,
    getSpawnPoint: () => {
      const sx = 0.6;
      const sz = 1.4;
      return { x: sx, y: getGroundHeight(sx, sz, 0), z: sz };
    },
    getVineZone: () => ({
      x: VINE_X,
      bottomZ: VINE_BOTTOM_Z,
      bottomY: getTerrainHeight(VINE_X, VINE_BOTTOM_Z),
      topZ: VINE_TOP_Z,
      topY: UPPER_PLATEAU_Y,
      exitZ: VINE_EXIT_Z,
      getCliffZAtY: (y: number) => getSouthCliffFaceZ(VINE_X, y),
    }),
    getBalloonAnchor: () => balloon.anchor,
    getCloudBoatAnchor: () => cloudBoat.anchor,
    getCloudBoatRayTargets: () => cloudBoat.rayTargets,
    getPicnicSeats,
    getPicnicCenter: () => ({ x: PICNIC_X, z: PICNIC_Z }),
    getSwingSeat: () => swingSeatHandle,
    isInCave: () => inCaveState,
    setInCave,
    getCaveZone: () => ({
      portalX: caveSystem.portalX,
      portalZ: caveSystem.portalZ,
      transitionZ: caveSystem.transitionZ,
      exitZ: caveSystem.exitZ,
      cavernCenterX: caveSystem.cavernCenterX,
      cavernCenterZ: caveSystem.cavernCenterZ,
    }),
    getCaveSignAnchor: () => caveSystem.signAnchor,
    getCaveSignRayTargets: () => caveSystem.signRayTargets,
    getCavePondInfo: () => caveSystem.pondInfo,
    getSoupPotAnchor: () => soupPotAnchor,
    getSoupPotRayTargets: () => soupPotRayTargets,
    getDiningSeats: () => upperTown.diningSeats,
    getDiningTables: () => upperTown.tableCenters,
    getQuestBoardAnchor: () => upperTown.questBoardAnchor,
    getQuestBoardRayTargets: () => upperTown.questBoardRayTargets,
    getUpperSpringHorses: () => upperTown.westPark.springHorseSeats,
    getSpringHorsesCenter: () => upperTown.westPark.springHorsesCenter,
    getUpperFerrisSeat: () => upperTown.westPark.ferrisSeat,
    getWestPark: () => upperTown.westPark,
    getObservatoryElevator: () => upperTown.westPark.elevator,
    getHarvestNodes: () => harvestNodes,
    getFruitTreeNodes: () => fruitTreeHandles,
    harvestFruitTree: (nodeId: string) => {
      const ft = fruitTreeById.get(nodeId);
      if (!ft) return false;
      return ft.harvest(performance.now());
    },
    harvestMushroomNode: (nodeId: string) => {
      const hn = harvestNodeById.get(nodeId);
      if (!hn || hn.kind !== 'mushroom' || !hn.harvestMushroom) return null;
      return hn.harvestMushroom(performance.now()) ? hn.mushroomId ?? 'mushroom_common' : null;
    },
    triggerHarvestHit: (nodeId: string, hitDirX: number, hitDirZ: number) => {
      const node = harvestNodeById.get(nodeId);
      if (!node) return;
      const len = Math.hypot(hitDirX, hitDirZ) || 1;
      const existing = activeShakes.find((s) => s.node.id === nodeId);
      if (existing) {
        existing.elapsed = 0;
        existing.dirX = hitDirX / len;
        existing.dirZ = hitDirZ / len;
      } else {
        activeShakes.push({
          node,
          elapsed: 0,
          duration: 0.36,
          dirX: hitDirX / len,
          dirZ: hitDirZ / len,
        });
      }
    },
    clampCameraPosition,
    update: (() => {
      let lastCloudUpdate = -1;
      let swingAmp = 0.04;
      return (elapsed: number, delta: number, playerY = 0) => {
        for (let i = activeShakes.length - 1; i >= 0; i--) {
          const sh = activeShakes[i];
          sh.elapsed += delta;
          if (sh.elapsed >= sh.duration) {
            sh.node.applyShake(0, 0);
            activeShakes.splice(i, 1);
          } else {
            const p = sh.elapsed / sh.duration;
            const amp = (sh.node.kind === 'tree' ? 0.085 : 0.065) * (1 - p);
            const osc = Math.sin(p * Math.PI * 5.0) * amp;
            sh.node.applyShake(sh.dirZ * osc, -sh.dirX * osc);
          }
        }

        if (inCaveState) {
          caveSystem.update(elapsed, delta, true);
          return;
        }
        caveSystem.update(elapsed, delta, false);

        waterTextures.update(elapsed, delta);
        upperTown.update(elapsed, delta, playerY);

        // Smooth garden swing sway (gentler when empty, lively when seated)
        const targetAmp = swingOccupied ? 0.34 : 0.045;
        swingAmp += (targetAmp - swingAmp) * Math.min(1, delta * 3.5);
        swingCurrentPitch = Math.sin(elapsed * 2.15) * swingAmp;
        swingSeatPivot.rotation.x = swingCurrentPitch;

        if (playerY < 8.5) {
          balloon.update(elapsed);
          cloudBoat.update(elapsed);
          lowerWaterwheel.update(elapsed);
          lowerRockWakes.update(elapsed);
          for (let i = 0; i < lowerCrestPuffs.length; i++) {
            const cs = 0.9 + Math.sin(elapsed * 4.0 + i * 1.2) * 0.14;
            lowerCrestPuffs[i].scale.set(1.2 * cs, 0.45 * cs, 0.9 * cs);
          }

          // Animated cozy soup pot: flickering campfire + boiling lid rattle + bubbles + rising steam!
          for (let i = 0; i < flameMeshes.length; i++) {
            const f = flameMeshes[i];
            const flick = 0.86 + Math.sin(elapsed * f.speed + f.phase) * 0.22;
            f.mesh.scale.set(0.92 + Math.cos(elapsed * f.speed) * 0.1, flick, 0.92);
            f.mesh.position.y = f.baseY + (flick - 1) * 0.08;
          }
          const boilPulse = 0.55 + 0.45 * Math.sin(elapsed * 2.1);
          const lidBounce = Math.abs(Math.sin(elapsed * 16.0)) * 0.045 * boilPulse;
          lidGroup.position.y = LID_BASE_Y + lidBounce;
          lidGroup.rotation.z = Math.sin(elapsed * 19.0) * 0.075 * boilPulse - 0.06;
          lidGroup.rotation.x = Math.cos(elapsed * 13.0) * 0.045 * boilPulse;
          for (let b = 0; b < soupBubbles.length; b++) {
            const sb = soupBubbles[b];
            const bp = (elapsed * 1.7 + sb.phase) % 1;
            sb.mesh.position.set(sb.ox, 0.155 + bp * 0.045, sb.oz);
            sb.mesh.scale.setScalar(Math.sin(bp * Math.PI) * 1.15);
          }
          for (let s = 0; s < steamPuffs.length; s++) {
            const sp = steamPuffs[s];
            const prog = (elapsed * 0.55 + sp.phase) % 1;
            sp.mesh.position.set(
              sp.ox + Math.sin(elapsed * 2.3 + s) * 0.04,
              0.78 + prog * 0.58,
              sp.oz + Math.cos(elapsed * 1.9 + s) * 0.04,
            );
            const sc = Math.sin(prog * Math.PI) * (0.85 + prog * 0.65);
            sp.mesh.scale.setScalar(Math.max(0.01, sc));
          }
        }

        // Refresh picked fruit trees & harvested mushrooms after cooldown timer
        if (lastCloudUpdate < 0 || elapsed - lastCloudUpdate >= 0.05) {
          const nowMs = performance.now();
          for (let i = 0; i < fruitTreeHandles.length; i++) {
            fruitTreeHandles[i].updateRegrow(nowMs);
          }
          for (let i = 0; i < harvestNodes.length; i++) {
            harvestNodes[i].updateRegrow?.(nowMs);
          }
        }

        // Throttle distant cloud drifting matrix updates to ~20 Hz to save CPU on desktop
        if (lastCloudUpdate < 0 || elapsed - lastCloudUpdate >= 0.05) {
          lastCloudUpdate = elapsed;
          for (let cIdx = 0; cIdx < cloudClusters.length; cIdx++) {
            const cl = cloudClusters[cIdx];
            const driftX = Math.sin(elapsed * cl.speed + cl.phase) * 0.95;
            const bobY = Math.cos(elapsed * cl.speed * 1.4 + cl.phase) * 0.22;
            for (let pIdx = 0; pIdx < cl.puffOffsets.length; pIdx++) {
              const [ox, oy, oz, pr] = cl.puffOffsets[pIdx];
              dummy.position.set(
                cl.baseX + ox + driftX,
                cl.baseY + oy + bobY,
                cl.baseZ + oz,
              );
              dummy.rotation.set(0, 0, 0);
              dummy.scale.set(pr * 1.25, pr * 0.78, pr * 1.08);
              dummy.updateMatrix();
              cloudInst.setMatrixAt(cl.puffStart + pIdx, dummy.matrix);
            }
          }
          cloudInst.instanceMatrix.needsUpdate = true;
        }
      };
    })(),
    dispose: () => {
      waterTextures.dispose();
      caveSystem.dispose();
      stageRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const item = obj as THREE.Mesh;
          item.geometry?.dispose();
          if (Array.isArray(item.material)) {
            item.material.forEach((m) => m.dispose());
          } else {
            item.material?.dispose();
          }
        }
      });
      scene.remove(stageRoot);
      scene.remove(ambLight);
      scene.remove(hemiLight);
      scene.remove(keyLight);
      scene.remove(rimLight);
    },
  };
}
