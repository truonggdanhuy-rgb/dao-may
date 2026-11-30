import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createToonMaterial } from '../engine/materials';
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
  PORTAL_X,
  PORTAL_Z,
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
  HarvestNodeHandle,
  HarvestNodeInfo,
} from './islandFloraProps';
import {
  buildRiverRocksAndWakes,
  createRiverWaterTextures,
  populateStreamAquaticFlora,
  StreamRockSpec,
} from './waterEffects';

export type { CircleCollider, HarvestNodeInfo, PicnicSeatInfo, QuestBoardAnchorInfo };

export type SurfaceType =
  | 'bridge'
  | 'water-edge'
  | 'path'
  | 'hill'
  | 'grass'
  | 'upper-town';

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

export interface PortalAnchorInfo {
  x: number;
  y: number;
  z: number;
  groundX: number;
  groundZ: number;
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
  ) => { x: number; z: number };
  getSpawnPoint: () => { x: number; y: number; z: number };
  getVineZone: () => VineZoneInfo;
  getPortalAnchor: () => PortalAnchorInfo;
  getPicnicSeats: () => PicnicSeatInfo[];
  getPicnicCenter: () => { x: number; z: number };
  getDiningSeats: () => PicnicSeatInfo[];
  getDiningTables: () => { id: number; x: number; z: number; seatIds: number[] }[];
  getQuestBoardAnchor: () => QuestBoardAnchorInfo;
  getQuestBoardRayTargets: () => THREE.Object3D[];
  getHarvestNodes: () => HarvestNodeInfo[];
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
  // East Plaza -> Spatial Portal Clearing (leads straight to South stone stairs)
  [
    [1.6, 2.0],
    [4.2, 2.55],
    [6.3, 2.65],
    [7.4, 2.55],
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
  const carve = (1 - smoothstep(0.75, 2.72, wd)) * 0.88;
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

/**
 * Prepare geometry for safe BufferGeometryUtils.mergeGeometries
 * (non-indexed, position + normal only, avoiding UV mismatches).
 */
function prepForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (g.attributes.uv) g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

function mergeClean(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const prepped = geos.map(prepForMerge);
  const merged = mergeGeometries(prepped, false);
  prepped.forEach((g) => g.dispose());
  geos.forEach((g) => g.dispose());
  if (!merged) {
    return new THREE.BoxGeometry(0.1, 0.1, 0.1);
  }
  return merged;
}

function createStratifiedRockGeometry(
  seed: number,
  sx: number,
  sy: number,
  sz: number,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ledge = Math.round(vy * 3.5) / 3.5;
    const n1 = Math.sin(vx * 3.4 + seed) * Math.cos(vz * 2.9 - seed * 0.7);
    const n2 = Math.sin(ledge * 5.2 + seed * 1.3);
    const factor = 1 + 0.18 * n1 + 0.09 * n2;
    const flatBottomY = vy < -0.22 ? -0.22 + (vy + 0.22) * 0.22 : vy;
    pos.setXYZ(i, vx * sx * factor, flatBottomY * sy * factor, vz * sz * factor);
  }
  geo.computeVertexNormals();
  return geo;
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
  const group = new THREE.Group();
  const rand = seededRand(20261129);

  // Bright sunlit sky atmosphere with soft cloud-horizon fog (NO ocean!)
  const skyColor = new THREE.Color('#CBEBFB');
  scene.background = skyColor;
  scene.fog = new THREE.Fog('#DCF2FD', 38, 102);

  // Warm Lil Gator / Animal Crossing 3-point sunlit lighting
  const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#98C47A', 1.18);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#FFF5DE', 0.94);
  keyLight.position.set(10, 18, 12);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#BDE8FF', 0.42);
  rimLight.position.set(-12, 8, -10);
  scene.add(rimLight);

  const circleColliders: CircleCollider[] = [];
  const boxColliders: BoxCollider[] = [];
  const harvestNodes: HarvestNodeHandle[] = [];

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
  const cDeepBed = new THREE.Color('#9B9B76');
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

        if (wd > 1.75) {
          tmpColor.lerp(cPath, 1 - smoothstep(0.55, 1.22, pd));
        }

        if (wd < 2.42) {
          const shoreBlend = 1 - smoothstep(1.48, 2.42, wd);
          tmpColor.lerp(cSand, shoreBlend);
          if (wd < 1.25) {
            tmpColor.lerp(cDeepBed, 1 - smoothstep(0.2, 1.25, wd));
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

  const waterMat = new THREE.MeshLambertMaterial({
    color: '#FFFFFF',
    map: waterTextures.streamTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    side: THREE.FrontSide,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const fallWaterMat = new THREE.MeshLambertMaterial({
    color: '#FFFFFF',
    map: waterTextures.fallTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    side: THREE.FrontSide,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const cWaterFoam = new THREE.Color('#CBEFFB');
  const cWaterEdge = new THREE.Color('#64C7EC');
  const cWaterDeep = new THREE.Color('#309ED4');

  // 7-column continuous stream + pond ribbon (no overlapping disc seam!)
  const brookStartZ = -11.2;
  const brookEndZ = 13.75;
  const brookSegs = 40;
  const brookCols = 7;
  const brookPos: number[] = [];
  const brookUvs: number[] = [];
  const brookVCols: number[] = [];
  const brookIdx: number[] = [];
  for (let i = 0; i <= brookSegs; i++) {
    const frac = i / brookSegs;
    const z = THREE.MathUtils.lerp(brookStartZ, brookEndZ, frac);
    const cx = brookCenterX(z);
    // Smooth cosine bell widening into the cozy pond around z = 6.2
    const pondDist = Math.abs(z - 6.2) / 2.85;
    const pondBulge = pondDist < 1 ? Math.pow(Math.cos(pondDist * Math.PI * 0.5), 1.35) * 1.28 : 0;
    const lipTaper = z > 12.2 ? smoothstep(12.2, brookEndZ, z) : 0;
    const halfW = THREE.MathUtils.lerp(1.58, 1.14, lipTaper) + pondBulge;
    const pondCenterShift = pondDist < 1 ? -0.38 * Math.pow(Math.cos(pondDist * Math.PI * 0.5), 1.35) : 0;
    const lipDrop = z > 13.05 ? smoothstep(13.05, brookEndZ, z) * 0.12 : 0;
    for (let c = 0; c < brookCols; c++) {
      const u = (c / (brookCols - 1)) * 2 - 1; // -1..1
      const absU = Math.abs(u);
      brookPos.push(cx + pondCenterShift + u * halfW, WATER_Y - lipDrop, z);
      brookUvs.push(c / (brookCols - 1), frac * 3.6);
      tmpColor.copy(cWaterDeep);
      tmpColor.lerp(cWaterEdge, smoothstep(0.36, 0.82, absU));
      tmpColor.lerp(
        cWaterFoam,
        Math.max(smoothstep(0.84, 1.0, absU), lipDrop > 0 ? 0.45 * (lipDrop / 0.12) : 0),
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
  brookMesh.renderOrder = 2;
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
  const padMat = new THREE.MeshLambertMaterial({ color: '#4A8C50' });
  const padAltMat = new THREE.MeshLambertMaterial({ color: '#539457' });
  const lotusSepalMat = new THREE.MeshLambertMaterial({ color: '#4B8249' });
  const lotusOuterMat = new THREE.MeshLambertMaterial({ color: '#E28BA7' });
  const lotusInnerMat = new THREE.MeshLambertMaterial({ color: '#EFAFC3' });
  const lotusPodMat = new THREE.MeshLambertMaterial({ color: '#D6B156' });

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
    padGroup.position.set(lx, WATER_Y + 0.018, lz);
    padGroup.rotation.y = rotY;
    padGroup.scale.setScalar(lr);

    // Clean notched pad disc without glossy/bright spoke ridges
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 0.98, 0.036, 18, 1, false, 0.24, Math.PI * 1.85),
      idx % 2 === 0 ? padMat : padAltMat,
    );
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

  for (let i = 0; i < 24; i++) {
    const pz = -9.2 + i * 0.92;
    // Never place aquatic plants across the bridge crossing corridor!
    if (Math.abs(pz) < 1.95) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const cx = brookCenterX(pz);
    const inPondZone = pz > 4.2 && pz < 8.4 && side < 0;
    const offset = inPondZone ? 2.65 + rand() * 0.5 : 1.25 + rand() * 0.42;
    const px = cx + side * offset;
    if (isNearLilyPad(px, pz, 0.9)) continue;
    if (i % 3 === 0) {
      cattailSpots.push([px, pz, 0.95 + rand() * 0.35]);
    } else if (i % 3 === 1) {
      riverReedSpots.push([px, pz, 0.88 + rand() * 0.4]);
    } else {
      waterFlowerSpots.push([px, pz, 0.9 + rand() * 0.32]);
    }
  }
  // Extra pond edge clusters strictly outside lily pads
  cattailSpots.push([-7.15, 5.1, 1.12], [-2.55, 6.9, 1.05], [-3.8, -4.6, 1.0]);
  riverReedSpots.push([-6.95, 7.8, 1.05], [-2.2, 4.1, 0.95], [-1.95, -6.2, 1.05]);
  waterFlowerSpots.push([-6.5, 3.8, 1.0], [-2.7, 8.2, 1.05], [-4.8, -3.2, 0.95]);

  const dummyAq = new THREE.Object3D();
  const aqLeafMat = createToonMaterial('#FFFFFF');
  const cattailBrownMat = createToonMaterial('#71462B');
  const greenReedPalette = [
    new THREE.Color('#4FA451'),
    new THREE.Color('#63BC5C'),
    new THREE.Color('#479458'),
  ];

  // 1) Cattails (reeds + brown spikes)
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
    const gy = Math.min(getTerrainHeight(ax, az), WATER_Y - 0.12);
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

  // 2) Emerging River Reed Grass Clusters
  const riverReedInst = new THREE.InstancedMesh(
    reedLeafGeo,
    aqLeafMat,
    riverReedSpots.length,
  );
  riverReedSpots.forEach(([ax, az, as], idx) => {
    const gy = Math.min(getTerrainHeight(ax, az), WATER_Y - 0.14);
    dummyAq.position.set(ax, gy, az);
    dummyAq.rotation.set(0, idx * 1.65, 0);
    dummyAq.scale.set(as * 1.15, as * 0.92, as * 1.15);
    dummyAq.updateMatrix();
    riverReedInst.setMatrixAt(idx, dummyAq.matrix);
    riverReedInst.setColorAt(idx, greenReedPalette[(idx + 1) % greenReedPalette.length]);
  });
  riverReedInst.instanceMatrix.needsUpdate = true;
  if (riverReedInst.instanceColor) riverReedInst.instanceColor.needsUpdate = true;
  riverReedInst.computeBoundingSphere();
  group.add(riverReedInst);

  // 3) Marsh Marigold / Water Iris Clusters (broad leaves + bright water blossoms)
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
    const gy = Math.min(getTerrainHeight(ax, az), WATER_Y - 0.12);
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

  // 4) Additional Riverside Arching Sedges, Floating Water Clover, Arrowhead Taro & River Pebbles
  const lowerSedges: [number, number, number, number][] = [];
  const lowerDuckweeds: [number, number, number][] = [];
  const lowerTaros: [number, number, number][] = [];
  const lowerRiverPebbles: [number, number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const pz = -9.6 + i * 0.94;
    if (Math.abs(pz) < 2.15) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const cx = brookCenterX(pz);
    const inPondZone = pz > 4.2 && pz < 8.4 && side < 0;
    const bankDist = inPondZone ? 2.68 : 1.44;
    const sx = cx + side * (bankDist + 0.15);
    if (!isNearLilyPad(sx, pz, 0.95)) {
      lowerSedges.push([sx, pz, 0.92 + (i % 3) * 0.14, i * 1.1]);
    }
    const tx = cx - side * (bankDist - 0.22);
    if (i % 2 === 0 && !isNearLilyPad(tx, pz + 0.25, 0.95)) {
      lowerTaros.push([tx, pz + 0.25, 0.88 + (i % 3) * 0.16]);
    }
    const dx = cx + side * (bankDist - 0.55);
    if (i % 3 === 0 && !isNearLilyPad(dx, pz + 0.14, 0.95)) {
      lowerDuckweeds.push([dx, pz + 0.14, 0.9 + (i % 2) * 0.25]);
    }
    lowerRiverPebbles.push([cx + (i % 2 === 0 ? -0.52 : 0.56), pz + 0.18, 0.72 + (i % 3) * 0.22]);
  }
  if (!isNearLilyPad(-3.75, 5.2, 0.9)) {
    lowerDuckweeds.push([-3.75, 5.2, 0.95]);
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
  // 4. DETAILED STRATIFIED MOSSY ROCKS ("Đá Tảng, Đá Vừa, Đá Cuội Bám Rêu")
  // ---------------------------------------------------------------------------
  const boulderStoneMat = createToonMaterial('#8B9095');
  const boulderDarkMat = createToonMaterial('#73787E');
  const mossMat = createToonMaterial('#5EAA4C');
  const mossLightMat = createToonMaterial('#79C85E');

  // 4A. Hero Mossy Boulders (Multi-tier rock strata + multi-lobe moss pads + fern sprigs)
  const heroBoulders: [number, number, number, number][] = [
    [-1.4, -8.8, 1.32, 0.4],
    [-4.3, -9.2, 1.12, 1.6],
    [-8.0, 7.1, 1.28, 2.1],
    [9.5, -7.2, 1.38, 0.9],
    [-11.2, -3.4, 1.24, 2.8],
    [5.4, 9.6, 1.18, 1.1],
  ];

  heroBoulders.forEach(([bx, bz, bs, brot], idx) => {
    const gy = getTerrainHeight(bx, bz);
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, gy - 0.1 * bs, bz);
    bGroup.rotation.y = brot;
    bGroup.scale.setScalar(bs);

    // Main stratified boulder + 2 interlocking base ledges
    const mainRock = new THREE.Mesh(
      createStratifiedRockGeometry(idx * 7 + 1, 1.05, 0.82, 0.94),
      boulderStoneMat,
    );
    mainRock.position.y = 0.45;
    bGroup.add(mainRock);

    const sideLedge = new THREE.Mesh(
      createStratifiedRockGeometry(idx * 13 + 3, 0.68, 0.5, 0.62),
      boulderDarkMat,
    );
    sideLedge.position.set(0.76, 0.25, 0.34);
    bGroup.add(sideLedge);

    const rearChunk = new THREE.Mesh(
      createStratifiedRockGeometry(idx * 19 + 5, 0.56, 0.46, 0.52),
      boulderDarkMat,
    );
    rearChunk.position.set(-0.66, 0.22, -0.45);
    bGroup.add(rearChunk);

    // 3 overlapping organic moss cushions hugging top & crevices
    const mossParts: [number, number, number, number, number, number, THREE.Material][] = [
      [-0.08, 0.72, 0.05, 0.72, 0.36, 0.66, mossMat],
      [0.32, 0.64, -0.18, 0.48, 0.28, 0.44, mossLightMat],
      [0.72, 0.44, 0.32, 0.46, 0.24, 0.42, mossMat],
    ];
    for (const [mx, my, mz, rx, ry, rz, mat] of mossParts) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(1, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        mat,
      );
      cap.position.set(mx, my, mz);
      cap.scale.set(rx, ry, rz);
      bGroup.add(cap);
    }

    // Tiny moss fern blades on boulder shoulder
    for (let f = 0; f < 3; f++) {
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.28, 4),
        mossLightMat,
      );
      blade.position.set(-0.18 + f * 0.14, 0.94, 0.08);
      blade.rotation.z = (f - 1) * 0.32;
      bGroup.add(blade);
    }

    group.add(bGroup);
    circleColliders.push({ x: bx, z: bz, radius: 1.05 * bs });
    harvestNodes.push({
      id: `lower_hb_${idx}`,
      kind: 'rock',
      x: bx,
      y: gy,
      z: bz,
      radius: 1.05 * bs,
      plateau: 'lower',
      applyShake: (wx, wz) => {
        bGroup.rotation.x = wx;
        bGroup.rotation.z = wz;
      },
    });
  });

  // 4B. Instanced Medium Stratified Mossy Rocks ("Đá Vừa Bám Rêu")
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

  const medMain = createStratifiedRockGeometry(99, 0.76, 0.52, 0.68);
  const medSub = createStratifiedRockGeometry(142, 0.44, 0.34, 0.42);
  medSub.translate(0.42, -0.1, 0.22);
  const medRockGeo = mergeClean([medMain, medSub]);

  const mossPadA = new THREE.SphereGeometry(0.52, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.5);
  mossPadA.scale(1.06, 0.38, 0.94);
  mossPadA.translate(-0.04, 0.24, 0);
  const mossPadB = new THREE.SphereGeometry(0.32, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
  mossPadB.scale(1.0, 0.35, 0.92);
  mossPadB.translate(0.38, 0.09, 0.2);
  const medMossGeo = mergeClean([mossPadA, mossPadB]);

  const medRockInst = new THREE.InstancedMesh(
    medRockGeo,
    createToonMaterial('#FFFFFF'),
    medRockPlacements.length,
  );
  const medMossInst = new THREE.InstancedMesh(
    medMossGeo,
    mossMat,
    medRockPlacements.length,
  );

  const rockTintColors = [
    new THREE.Color('#8E9398'),
    new THREE.Color('#7C8389'),
    new THREE.Color('#9D978C'),
  ];
  const dummy = new THREE.Object3D();
  const harvestShakeDummy = new THREE.Object3D();
  const fruitShakeDummy = new THREE.Object3D();
  const fruitLocalVec = new THREE.Vector3();

  medRockPlacements.forEach(([rx, rz, rs], idx) => {
    const gy = getTerrainHeight(rx, rz);
    const baseRotY = idx * 1.37;
    const baseRotZ = ((idx % 3) - 1) * 0.08;
    dummy.position.set(rx, gy + 0.14 * rs, rz);
    dummy.rotation.set(0, baseRotY, baseRotZ);
    dummy.scale.setScalar(rs);
    dummy.updateMatrix();
    medRockInst.setMatrixAt(idx, dummy.matrix);
    medMossInst.setMatrixAt(idx, dummy.matrix);
    medRockInst.setColorAt(idx, rockTintColors[idx % rockTintColors.length]);
    if (rs >= 0.6) {
      circleColliders.push({ x: rx, z: rz, radius: 0.58 * rs, jumpTopY: gy + 0.58 * rs });
    }
    harvestNodes.push({
      id: `lower_mr_${idx}`,
      kind: 'rock',
      x: rx,
      y: gy,
      z: rz,
      radius: Math.max(0.45, 0.58 * rs),
      plateau: 'lower',
      applyShake: (wx, wz) => {
        harvestShakeDummy.position.set(rx, gy + 0.14 * rs, rz);
        harvestShakeDummy.rotation.set(wx, baseRotY, baseRotZ + wz);
        harvestShakeDummy.scale.setScalar(rs);
        harvestShakeDummy.updateMatrix();
        medRockInst.setMatrixAt(idx, harvestShakeDummy.matrix);
        medMossInst.setMatrixAt(idx, harvestShakeDummy.matrix);
        medRockInst.instanceMatrix.needsUpdate = true;
        medMossInst.instanceMatrix.needsUpdate = true;
      },
    });
  });
  medRockInst.instanceMatrix.needsUpdate = true;
  if (medRockInst.instanceColor) medRockInst.instanceColor.needsUpdate = true;
  medMossInst.instanceMatrix.needsUpdate = true;
  medRockInst.computeBoundingSphere();
  medMossInst.computeBoundingSphere();
  group.add(medRockInst, medMossInst);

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
  // 5. DETAILED INSTANCED TREES (SCULPTED ROOT TRUNK + BRANCHES + LAYERED CROWN)
  // ---------------------------------------------------------------------------
  const treeSpecs: [number, number, number, boolean][] = [
    [-8.5, -7.8, 1.12, false],
    [-11.4, -1.6, 1.05, true],
    [-9.8, 4.4, 1.15, false],
    [-9.2, 8.8, 0.96, false],
    [3.8, -10.3, 1.12, true],
    [8.9, -8.5, 1.15, false],
    [11.4, -4.2, 1.04, true],
    [10.8, 1.2, 1.12, false],
    [9.4, 6.2, 1.08, false],
    [6.6, 10.6, 0.98, true],
    [-0.4, -9.6, 1.02, false],
    [-12.2, -6.5, 0.95, true],
    [4.9, 4.8, 1.04, false],
    [-7.4, -3.5, 0.96, false],
  ];

  // Build detailed sculpted trunk with flared roots + forked branches
  const trunkPts = [
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.45, 0.22),
    new THREE.Vector2(0.32, 0.65),
    new THREE.Vector2(0.28, 1.25),
    new THREE.Vector2(0.26, 1.75),
    new THREE.Vector2(0.01, 1.82),
  ];
  const trunkParts: THREE.BufferGeometry[] = [
    new THREE.LatheGeometry(trunkPts, 12),
  ];
  for (let r = 0; r < 3; r++) {
    const ra = (r / 3) * Math.PI * 2 + 0.4;
    const rootButtress = new THREE.CapsuleGeometry(0.11, 0.34, 4, 6);
    rootButtress.rotateZ(0.88);
    rootButtress.rotateY(ra);
    rootButtress.translate(Math.cos(ra) * 0.36, 0.14, -Math.sin(ra) * 0.36);
    trunkParts.push(rootButtress);
  }
  for (let b = 0; b < 2; b++) {
    const ba = b * Math.PI + 0.3;
    const branch = new THREE.CylinderGeometry(0.1, 0.15, 0.68, 7);
    branch.rotateZ(0.65);
    branch.rotateY(ba);
    branch.translate(Math.cos(ba) * 0.32, 1.48, -Math.sin(ba) * 0.32);
    trunkParts.push(branch);
  }
  const detailedTrunkGeo = mergeClean(trunkParts);

  // Merged lower scalloped canopy + mid asymmetric canopy + top puff
  const lowerCanopyParts: THREE.BufferGeometry[] = [];
  for (let c = 0; c < 3; c++) {
    const ca = (c / 3) * Math.PI * 2;
    const lobe = new THREE.SphereGeometry(0.88, 12, 10);
    lobe.scale(1.06, 0.88, 1.06);
    lobe.translate(Math.cos(ca) * 0.56, 1.98, Math.sin(ca) * 0.56);
    lowerCanopyParts.push(lobe);
  }
  const coreCrown = new THREE.SphereGeometry(1.02, 14, 12);
  coreCrown.translate(0, 2.24, 0);
  lowerCanopyParts.push(coreCrown);
  const crownBaseGeo = mergeClean(lowerCanopyParts);

  const midCanopyParts: THREE.BufferGeometry[] = [];
  for (let c = 0; c < 3; c++) {
    const ca = (c / 3) * Math.PI * 2 + 0.9;
    const lobe = new THREE.SphereGeometry(0.72, 12, 10);
    lobe.translate(Math.cos(ca) * 0.44, 2.48, Math.sin(ca) * 0.44);
    midCanopyParts.push(lobe);
  }
  const crownMidGeo = mergeClean(midCanopyParts);

  const crownTopGeo = new THREE.SphereGeometry(0.76, 12, 10);
  crownTopGeo.scale(1.05, 0.88, 1.05);
  crownTopGeo.translate(0.06, 2.92, 0.05);

  const treeCount = treeSpecs.length;
  const trunkInst = new THREE.InstancedMesh(
    detailedTrunkGeo,
    createToonMaterial('#9A6945'),
    treeCount,
  );
  const canopyBaseInst = new THREE.InstancedMesh(
    crownBaseGeo,
    createToonMaterial('#FFFFFF'),
    treeCount,
  );
  const canopyMidInst = new THREE.InstancedMesh(
    crownMidGeo,
    createToonMaterial('#FFFFFF'),
    treeCount,
  );
  const canopyTopInst = new THREE.InstancedMesh(
    crownTopGeo,
    createToonMaterial('#FFFFFF'),
    treeCount,
  );

  // Fruits with tiny leaf cap
  const fruitOrb = new THREE.SphereGeometry(0.16, 10, 8);
  const fruitLeaf = new THREE.ConeGeometry(0.065, 0.14, 5);
  fruitLeaf.rotateZ(-0.55);
  fruitLeaf.translate(0.06, 0.16, 0);
  const fruitInst = new THREE.InstancedMesh(
    fruitOrb,
    createToonMaterial('#F48332'),
    treeCount * 3,
  );
  const fruitLeafInst = new THREE.InstancedMesh(
    fruitLeaf,
    createToonMaterial('#4B9E4D'),
    treeCount * 3,
  );

  const greenDark = new THREE.Color('#53A050');
  const greenMid = new THREE.Color('#66B558');
  const greenLight = new THREE.Color('#7BCE62');
  const goldDark = new THREE.Color('#DF8834');
  const goldMid = new THREE.Color('#EDA040');
  const goldLight = new THREE.Color('#F7BA4E');

  treeSpecs.forEach(([tx, tz, ts, isGold], idx) => {
    const gy = getTerrainHeight(tx, tz);
    const rot = idx * 1.15;

    dummy.position.set(tx, gy - 0.04, tz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.setScalar(ts);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    canopyBaseInst.setMatrixAt(idx, dummy.matrix);
    canopyMidInst.setMatrixAt(idx, dummy.matrix);
    canopyTopInst.setMatrixAt(idx, dummy.matrix);

    canopyBaseInst.setColorAt(idx, isGold ? goldDark : greenDark);
    canopyMidInst.setColorAt(idx, isGold ? goldMid : greenMid);
    canopyTopInst.setColorAt(idx, isGold ? goldLight : greenLight);

    for (let f = 0; f < 3; f++) {
      const fa = rot + f * 2.1 + 0.4;
      dummy.position.set(
        tx + Math.cos(fa) * 0.96 * ts,
        gy + (2.05 + (f % 2) * 0.42) * ts,
        tz + Math.sin(fa) * 0.96 * ts,
      );
      dummy.rotation.set(0, fa, 0);
      dummy.scale.setScalar(ts);
      dummy.updateMatrix();
      fruitInst.setMatrixAt(idx * 3 + f, dummy.matrix);
      fruitLeafInst.setMatrixAt(idx * 3 + f, dummy.matrix);
    }

    circleColliders.push({ x: tx, z: tz, radius: 0.56 * ts });
    harvestNodes.push({
      id: `lower_tr_${idx}`,
      kind: 'tree',
      x: tx,
      y: gy,
      z: tz,
      radius: 0.56 * ts,
      plateau: 'lower',
      applyShake: (wx, wz) => {
        harvestShakeDummy.position.set(tx, gy - 0.04, tz);
        harvestShakeDummy.rotation.set(wx, rot, wz);
        harvestShakeDummy.scale.setScalar(ts);
        harvestShakeDummy.updateMatrix();
        trunkInst.setMatrixAt(idx, harvestShakeDummy.matrix);
        canopyBaseInst.setMatrixAt(idx, harvestShakeDummy.matrix);
        canopyMidInst.setMatrixAt(idx, harvestShakeDummy.matrix);
        canopyTopInst.setMatrixAt(idx, harvestShakeDummy.matrix);

        for (let f = 0; f < 3; f++) {
          const fa = rot + f * 2.1 + 0.4;
          fruitLocalVec
            .set(Math.cos(fa) * 0.96, 2.09 + (f % 2) * 0.42, Math.sin(fa) * 0.96)
            .multiplyScalar(ts)
            .applyEuler(harvestShakeDummy.rotation);
          fruitShakeDummy.position.set(
            tx + fruitLocalVec.x,
            gy - 0.04 + fruitLocalVec.y,
            tz + fruitLocalVec.z,
          );
          fruitShakeDummy.rotation.set(wx, fa, wz);
          fruitShakeDummy.scale.setScalar(ts);
          fruitShakeDummy.updateMatrix();
          fruitInst.setMatrixAt(idx * 3 + f, fruitShakeDummy.matrix);
          fruitLeafInst.setMatrixAt(idx * 3 + f, fruitShakeDummy.matrix);
        }

        trunkInst.instanceMatrix.needsUpdate = true;
        canopyBaseInst.instanceMatrix.needsUpdate = true;
        canopyMidInst.instanceMatrix.needsUpdate = true;
        canopyTopInst.instanceMatrix.needsUpdate = true;
        fruitInst.instanceMatrix.needsUpdate = true;
        fruitLeafInst.instanceMatrix.needsUpdate = true;
      },
    });
  });

  [
    trunkInst,
    canopyBaseInst,
    canopyMidInst,
    canopyTopInst,
    fruitInst,
    fruitLeafInst,
  ].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // ---------------------------------------------------------------------------
  // 6. CUTE LAYERED MUSHROOMS GROWING NEAR TREE ROOTS ("Nấm Mọc Gần Gốc Cây")
  // ---------------------------------------------------------------------------
  const mushroomCoords: [number, number, number][] = [];
  treeSpecs.forEach(([tx, tz, ts], idx) => {
    const clusterCount = idx % 2 === 0 ? 3 : 2;
    for (let m = 0; m < clusterCount; m++) {
      const ma = idx * 1.8 + m * 0.65 + 0.4;
      const dist = 0.72 * ts + m * 0.22;
      const mx = tx + Math.cos(ma) * dist;
      const mz = tz + Math.sin(ma) * dist;
      if (getWaterDistance(mx, mz) < 1.8) continue;
      mushroomCoords.push([mx, mz, 0.78 + rand() * 0.42]);
    }
  });

  const stalkPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.068, 0),
    new THREE.Vector2(0.058, 0.08),
    new THREE.Vector2(0.044, 0.18),
    new THREE.Vector2(0.062, 0.2),
    new THREE.Vector2(0.046, 0.24),
    new THREE.Vector2(0.001, 0.24),
  ];
  const mushroomStalkGeo = new THREE.LatheGeometry(stalkPts, 10);

  const capPts = [
    new THREE.Vector2(0.001, 0.34),
    new THREE.Vector2(0.09, 0.325),
    new THREE.Vector2(0.15, 0.275),
    new THREE.Vector2(0.165, 0.215),
    new THREE.Vector2(0.135, 0.205),
    new THREE.Vector2(0.001, 0.22),
  ];
  const mushroomCapGeo = new THREE.LatheGeometry(capPts, 14);

  // Cute white spot cluster on mushroom cap
  const spotParts: THREE.BufferGeometry[] = [];
  const spotOffsets: [number, number, number, number][] = [
    [0.06, 0.315, 0.04, 0.025],
    [-0.08, 0.29, 0.06, 0.022],
    [0.02, 0.285, -0.09, 0.024],
    [-0.05, 0.31, -0.05, 0.018],
    [0.1, 0.26, -0.02, 0.02],
  ];
  for (const [sx, sy, sz, sr] of spotOffsets) {
    const s = new THREE.SphereGeometry(sr, 6, 5);
    s.scale(1, 0.6, 1);
    s.translate(sx, sy, sz);
    spotParts.push(s);
  }
  const mushroomSpotsGeo = mergeClean(spotParts);

  const mushStalkInst = new THREE.InstancedMesh(
    mushroomStalkGeo,
    createToonMaterial('#FBF2E1'),
    mushroomCoords.length,
  );
  const mushCapInst = new THREE.InstancedMesh(
    mushroomCapGeo,
    createToonMaterial('#FFFFFF'),
    mushroomCoords.length,
  );
  const mushSpotInst = new THREE.InstancedMesh(
    mushroomSpotsGeo,
    createToonMaterial('#FFFDF8'),
    mushroomCoords.length,
  );

  const mushColors = [
    new THREE.Color('#E85A48'),
    new THREE.Color('#ECA044'),
    new THREE.Color('#EC7E8B'),
  ];

  mushroomCoords.forEach(([mx, mz, ms], idx) => {
    const gy = getTerrainHeight(mx, mz);
    dummy.position.set(mx, gy - 0.015, mz);
    dummy.rotation.set(
      (rand() - 0.5) * 0.14,
      rand() * Math.PI * 2,
      (rand() - 0.5) * 0.14,
    );
    dummy.scale.setScalar(ms);
    dummy.updateMatrix();
    mushStalkInst.setMatrixAt(idx, dummy.matrix);
    mushCapInst.setMatrixAt(idx, dummy.matrix);
    mushSpotInst.setMatrixAt(idx, dummy.matrix);
    mushCapInst.setColorAt(idx, mushColors[idx % mushColors.length]);
  });
  [mushStalkInst, mushCapInst, mushSpotInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // ---------------------------------------------------------------------------
  // 7. DETAILED BUSHES WITH BLOSSOMS & 6-PETAL FLOWERS & GRASS TUFTS
  // ---------------------------------------------------------------------------
  const bushCoords: [number, number, number][] = [
    [-1.8, -4.2, 0.95],
    [-6.6, -1.6, 1.05],
    [-6.9, 1.5, 0.9],
    [2.6, 2.2, 0.92],
    [3.6, 0.1, 0.85],
    [6.1, -2.5, 0.9],
    [8.9, -5.8, 1.05],
    [5.2, -7.8, 0.98],
    [3.1, -7.2, 0.88],
    [-8.2, -5.5, 1.05],
    [-10.2, 0.2, 0.95],
    [-11.8, 4.9, 0.9],
    [-8.1, 10.1, 0.95],
    [-0.6, 11.4, 0.92],
    [4.9, 11.2, 0.98],
    [8.2, 7.6, 1.0],
    [11.2, 3.8, 0.95],
    [11.6, -1.8, 0.9],
    [-4.8, -7.4, 0.92],
    [-1.4, 4.1, 0.85],
    [0.6, -5.8, 0.95],
    [6.9, -8.5, 0.9],
  ];

  // Sculpted 4-lobe lush bush base + top highlight cluster + blossoms
  const bushBaseParts: THREE.BufferGeometry[] = [];
  const bushLobes: [number, number, number, number][] = [
    [0, 0.34, 0, 0.5],
    [-0.36, 0.25, 0.16, 0.36],
    [0.36, 0.26, -0.14, 0.36],
    [0.08, 0.24, 0.34, 0.34],
  ];
  for (const [lx, ly, lz, lr] of bushLobes) {
    const s = new THREE.SphereGeometry(lr, 10, 8);
    s.scale(1.12, 0.86, 1.05);
    s.translate(lx, ly, lz);
    bushBaseParts.push(s);
  }
  const bushBaseGeo = mergeClean(bushBaseParts);

  const bushTopParts: THREE.BufferGeometry[] = [];
  const topA = new THREE.SphereGeometry(0.32, 9, 7);
  topA.translate(-0.1, 0.56, 0.08);
  const topB = new THREE.SphereGeometry(0.24, 8, 6);
  topB.translate(0.26, 0.45, 0.22);
  bushTopParts.push(topA, topB);
  const bushTopGeo = mergeClean(bushTopParts);

  // Small bush flowers (3 tiny 5-petal blooms per bush!)
  const bushBlossomParts: THREE.BufferGeometry[] = [];
  const bPositions: [number, number, number][] = [
    [-0.34, 0.48, 0.34],
    [0.36, 0.44, 0.24],
    [0.05, 0.68, -0.2],
  ];
  for (const [bx, by, bz] of bPositions) {
    const fl = new THREE.SphereGeometry(0.072, 7, 5);
    fl.scale(1.2, 0.7, 1.2);
    fl.translate(bx, by, bz);
    bushBlossomParts.push(fl);
  }
  const bushBlossomGeo = mergeClean(bushBlossomParts);

  const bushMainInst = new THREE.InstancedMesh(
    bushBaseGeo,
    createToonMaterial('#FFFFFF'),
    bushCoords.length,
  );
  const bushTopInst = new THREE.InstancedMesh(
    bushTopGeo,
    createToonMaterial('#FFFFFF'),
    bushCoords.length,
  );
  const bushFlowerInst = new THREE.InstancedMesh(
    bushBlossomGeo,
    createToonMaterial('#FFFFFF'),
    bushCoords.length,
  );

  const bushBlossomColors = [
    new THREE.Color('#FFF6D0'),
    new THREE.Color('#FFB2C4'),
    new THREE.Color('#FCD34D'),
  ];

  bushCoords.forEach(([bx, bz, bs], idx) => {
    const gy = getTerrainHeight(bx, bz);
    dummy.position.set(bx, gy - 0.02, bz);
    dummy.rotation.set(0, idx * 1.4, 0);
    dummy.scale.setScalar(bs);
    dummy.updateMatrix();
    bushMainInst.setMatrixAt(idx, dummy.matrix);
    bushTopInst.setMatrixAt(idx, dummy.matrix);
    bushFlowerInst.setMatrixAt(idx, dummy.matrix);

    bushMainInst.setColorAt(idx, idx % 2 === 0 ? greenDark : greenMid);
    bushTopInst.setColorAt(idx, greenLight);
    bushFlowerInst.setColorAt(
      idx,
      bushBlossomColors[idx % bushBlossomColors.length],
    );

    circleColliders.push({ x: bx, z: bz, radius: 0.58 * bs, jumpTopY: gy + 0.64 * bs });
  });
  [bushMainInst, bushTopInst, bushFlowerInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // Detailed 6-Petal Meadow Flowers ("Hoa 6 Cánh Chi Tiết")
  const flowerCoords: [number, number, number][] = [];
  for (let i = 0; i < 84 && flowerCoords.length < 60; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 2.0 + rand() * (getIslandRadius(angle) - 3.4);
    const fx = Math.cos(angle) * rad;
    const fz = Math.sin(angle) * rad;
    if (getWaterDistance(fx, fz) < 2.15) continue;
    if (getPathDistance(fx, fz) < 1.15) continue;
    if (Math.abs(fx - BRIDGE_CENTER_X) < 2.9 && Math.abs(fz) < 1.6) continue;
    flowerCoords.push([fx, fz, 0.85 + rand() * 0.4]);
  }

  // Stem + 2 cute side leaves
  const stemCyl = new THREE.CylinderGeometry(0.02, 0.026, 0.28, 6);
  stemCyl.translate(0, 0.14, 0);
  const leafA = new THREE.SphereGeometry(0.065, 6, 5);
  leafA.scale(1.4, 0.35, 0.65);
  leafA.rotateZ(0.42);
  leafA.translate(0.065, 0.08, 0);
  const leafB = new THREE.SphereGeometry(0.06, 6, 5);
  leafB.scale(1.4, 0.35, 0.65);
  leafB.rotateZ(-0.48);
  leafB.rotateY(1.8);
  leafB.translate(-0.055, 0.11, 0.03);
  const fStemLeafGeo = mergeClean([stemCyl, leafA, leafB]);

  // 6 sculpted petals around center
  const petalParts: THREE.BufferGeometry[] = [];
  for (let p = 0; p < 6; p++) {
    const pa = (p / 6) * Math.PI * 2;
    const petal = new THREE.SphereGeometry(0.068, 7, 5);
    petal.scale(0.85, 0.34, 1.38);
    petal.rotateX(-0.22);
    petal.translate(0, 0, 0.092);
    petal.rotateY(pa);
    petal.translate(0, 0.29, 0);
    petalParts.push(petal);
  }
  const fPetalsGeo = mergeClean(petalParts);

  const fCenterGeo = new THREE.SphereGeometry(0.054, 8, 6);
  fCenterGeo.scale(1, 0.65, 1);
  fCenterGeo.translate(0, 0.305, 0);

  const fStemInst = new THREE.InstancedMesh(
    fStemLeafGeo,
    createToonMaterial('#539B4D'),
    flowerCoords.length,
  );
  const fPetalInst = new THREE.InstancedMesh(
    fPetalsGeo,
    createToonMaterial('#FFFFFF'),
    flowerCoords.length,
  );
  const fCenterInst = new THREE.InstancedMesh(
    fCenterGeo,
    createToonMaterial('#F7B832'),
    flowerCoords.length,
  );

  const flowerPalette = [
    new THREE.Color('#FCE055'), // Sunny yellow
    new THREE.Color('#FF93A8'), // Coral rose
    new THREE.Color('#FFFBF2'), // Cream daisy
    new THREE.Color('#C3A8F7'), // Lavender
    new THREE.Color('#97D7FA'), // Sky blue
  ];

  flowerCoords.forEach(([fx, fz, fs], idx) => {
    const gy = getTerrainHeight(fx, fz);
    dummy.position.set(fx, gy, fz);
    dummy.rotation.set(
      (rand() - 0.5) * 0.12,
      idx * 0.85,
      (rand() - 0.5) * 0.12,
    );
    dummy.scale.setScalar(fs);
    dummy.updateMatrix();
    fStemInst.setMatrixAt(idx, dummy.matrix);
    fPetalInst.setMatrixAt(idx, dummy.matrix);
    fCenterInst.setMatrixAt(idx, dummy.matrix);
    fPetalInst.setColorAt(idx, flowerPalette[idx % flowerPalette.length]);
  });
  [fStemInst, fPetalInst, fCenterInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // Instanced Multi-Blade Grass Tufts (80 clusters in 1 draw call)
  const grassTuftCoords: [number, number, number][] = [];
  for (let i = 0; i < 115 && grassTuftCoords.length < 80; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 1.6 + rand() * (getIslandRadius(angle) - 2.6);
    const gx = Math.cos(angle) * rad;
    const gz = Math.sin(angle) * rad;
    if (getWaterDistance(gx, gz) < 1.85) continue;
    if (getPathDistance(gx, gz) < 0.95) continue;
    grassTuftCoords.push([gx, gz, 0.8 + rand() * 0.48]);
  }
  const bladeParts: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.ConeGeometry(0.055, 0.25, 4);
    blade.rotateZ((b - 1) * 0.34);
    blade.rotateY(b * 1.1);
    blade.translate((b - 1) * 0.04, 0.11, 0);
    bladeParts.push(blade);
  }
  const tuftGeo = mergeClean(bladeParts);
  const tuftInst = new THREE.InstancedMesh(
    tuftGeo,
    createToonMaterial('#FFFFFF'),
    grassTuftCoords.length,
  );
  grassTuftCoords.forEach(([gx, gz, gs], idx) => {
    const gy = getTerrainHeight(gx, gz);
    dummy.position.set(gx, gy - 0.02, gz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(gs);
    dummy.updateMatrix();
    tuftInst.setMatrixAt(idx, dummy.matrix);
    tuftInst.setColorAt(idx, idx % 2 === 0 ? greenMid : greenLight);
  });
  tuftInst.instanceMatrix.needsUpdate = true;
  if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
  tuftInst.computeBoundingSphere();
  group.add(tuftInst);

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
  buildLantern(6.9, -6.7);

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
  // 10. UPPER TOWN PLATEAU, CLIFF WATERFALL, GIANT VINE & SPATIAL PORTAL
  // ---------------------------------------------------------------------------
  const upperTown = buildUpperTownAndLandmarks(
    group,
    getTerrainHeight,
    WATER_Y,
    circleColliders,
    waterTextures,
  );
  harvestNodes.push(...upperTown.upperHarvestNodes);

  const harvestNodeById = new Map<string, HarvestNodeHandle>();
  for (const hn of harvestNodes) {
    harvestNodeById.set(hn.id, hn);
  }
  const activeShakes: {
    node: HarvestNodeHandle;
    elapsed: number;
    duration: number;
    dirX: number;
    dirZ: number;
  }[] = [];

  scene.add(group);

  // ---------------------------------------------------------------------------
  // PUBLIC QUERIES & COLLISION RESOLUTION
  // ---------------------------------------------------------------------------
  const getGroundHeight = (
    x: number,
    z: number,
    currentY = 0,
  ): number => {
    if (currentY >= 5.5) {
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
    if (currentY >= 5.5) return 'upper-town';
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
  ): { x: number; z: number } => {
    let rx = x;
    let rz = z;
    const canJumpClear = (col: CircleCollider) =>
      col.jumpTopY !== undefined &&
      airHeight > 0.08 &&
      currentY + 0.56 >= col.jumpTopY;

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

      // Keep inside upper plateau outer cliff rims
      rx = THREE.MathUtils.clamp(rx, -(UPPER_RX - 1.1), UPPER_RX - 1.1);
      const maxZ = upperSouthEdgeZ(rx) - 0.72;
      const minZ = upperNorthEdgeZ(rx) + 0.78;
      rz = THREE.MathUtils.clamp(rz, minZ, maxZ);

      // Keep out of upper stream except on cute arched wooden bridge
      const onUpperBridge =
        Math.abs(rx - UPPER_BRIDGE_X) <= UPPER_BRIDGE_HALF_LEN + 0.14 &&
        Math.abs(rz - UPPER_BRIDGE_Z) <= UPPER_BRIDGE_HALF_WIDTH + 0.04;
      if (!onUpperBridge && !isInsideUpperPlateau(rx, rz, 0.6)) {
        rz = THREE.MathUtils.clamp(rz, minZ, maxZ);
      }
      if (!onUpperBridge) {
        const swd = getUpperStreamDistance(rx, rz);
        const minStream = 1.25;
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
    if (!onBridge) {
      const wd = getWaterDistance(rx, rz);
      const minWaterClearance = 1.48;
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

    // Stop player smoothly in front of the towering North cliff wall & hanging vine
    const cliffLimitZ = getSouthCliffFaceZ(rx, 0) + 0.72;
    if (rz < cliffLimitZ) {
      rz = cliffLimitZ;
    }

    const angle = Math.atan2(rz, rx);
    const maxR = getIslandRadius(angle) - 0.72;
    const r = Math.hypot(rx, rz);
    if (r > maxR) {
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

        // While climbing the vine, never violently snap camera Y to UPPER_PLATEAU_Y at midpoint!
        if (isClimbing || playerY < 5.5) {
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
      !isClimbing && playerY >= 5.5
        ? UPPER_PLATEAU_Y + 0.65
        : Math.max(activeGroundY + 0.55, lowerGround + 0.75, 0.55);

    if (camPos.y < minFloorY) {
      camPos.y = minFloorY;
    }
  };

  return {
    group,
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
    getPortalAnchor: () => ({
      x: PORTAL_X,
      y: getTerrainHeight(PORTAL_X, PORTAL_Z) + 3.9,
      z: PORTAL_Z,
      groundX: PORTAL_X,
      groundZ: PORTAL_Z,
    }),
    getPicnicSeats,
    getPicnicCenter: () => ({ x: PICNIC_X, z: PICNIC_Z }),
    getDiningSeats: () => upperTown.diningSeats,
    getDiningTables: () => upperTown.tableCenters,
    getQuestBoardAnchor: () => upperTown.questBoardAnchor,
    getQuestBoardRayTargets: () => upperTown.questBoardRayTargets,
    getHarvestNodes: () => harvestNodes,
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
      return (elapsed: number, delta: number, playerY = 0) => {
        waterTextures.update(elapsed, delta);
        upperTown.update(elapsed, playerY);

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

        if (playerY < 8.5) {
          lowerRockWakes.update(elapsed);
          for (let i = 0; i < lowerCrestPuffs.length; i++) {
            const cs = 0.9 + Math.sin(elapsed * 4.0 + i * 1.2) * 0.14;
            lowerCrestPuffs[i].scale.set(1.2 * cs, 0.45 * cs, 0.9 * cs);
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
      group.traverse((obj) => {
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
      scene.remove(group);
      scene.remove(hemiLight);
      scene.remove(keyLight);
      scene.remove(rimLight);
    },
  };
}
