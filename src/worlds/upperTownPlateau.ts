import * as THREE from 'three';
import { createToonMaterial } from '../engine/materials';
import {
  buildWoodenFenceChain,
  CircleCollider,
  HarvestNodeHandle,
  mergeClean,
  populateCohesiveIslandFlora,
} from './islandFloraProps';
import {
  buildRiverRocksAndWakes,
  populateStreamAquaticFlora,
  RiverWaterTextures,
  StreamRockSpec,
} from './waterEffects';
import {
  buildGenshinUpperTown,
  isInsideTownPlazaClearZone,
  QuestBoardAnchorInfo,
  TOWN_CENTER_X,
  TOWN_CENTER_Z,
} from './upperTownBuildings';

export type { QuestBoardAnchorInfo };

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface PicnicSeatInfo {
  id: number;
  label: string;
  color: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export const UPPER_PLATEAU_Y = 11.4;
export const UPPER_WATER_Y = 11.14;

export const UPPER_CENTER_X = 0;
export const UPPER_CENTER_Z = -34.5;
export const UPPER_RX = 32.0;
export const UPPER_RZ_SOUTH = 22.9; // South cliff stays at -34.5 + 22.9 = -11.6
export const UPPER_RZ_NORTH = 27.5; // Expanded +13m North (-62.0) for gentle walkable hill
const SOUTH_P = 4.2;
const NORTH_P = 2.2;

// Upper Cute Arched Wooden Bridge constants
export const UPPER_BRIDGE_X = -5.15;
export const UPPER_BRIDGE_Z = -23.0;
export const UPPER_BRIDGE_HALF_LEN = 2.35;
export const UPPER_BRIDGE_HALF_WIDTH = 0.8;

// Hilltop Sakura Clearing & Picnic Blanket center (NW expanded highland)
export const HILL_PEAK_X = -10.4;
export const HILL_PEAK_Z = -50.2;
export const HILL_PEAK_Y = UPPER_PLATEAU_Y + 5.8; // 17.2
export const PICNIC_X = -8.6;
export const PICNIC_Z = -49.5;

// Giant Climbable Vine X & exit Z on upper plateau
export const VINE_X = 1.6;
export const VINE_EXIT_Z = -13.25;

// Ancient Spatial Portal coordinates (Lower island East meadow)
export const PORTAL_X = 7.4;
export const PORTAL_Z = 1.0;

// Walkable winding dirt path climbing smoothly up Sakura Hill
const HILL_TRAIL: [number, number][] = [
  [-2.0, -23.0],
  [0.4, -28.8],
  [0.2, -34.6],
  [-1.5, -40.5],
  [-4.4, -45.6],
  [-7.2, -48.3],
  [-8.6, -49.2],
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
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

function getHillTrailDistance(x: number, z: number): {
  dist: number;
  progress: number;
} {
  let bestDist = 999;
  let bestProg = 0;
  const segCount = HILL_TRAIL.length - 1;
  for (let i = 0; i < segCount; i++) {
    const [ax, az] = HILL_TRAIL[i];
    const [bx, bz] = HILL_TRAIL[i + 1];
    const abx = bx - ax;
    const abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    const t =
      lenSq > 1e-6
        ? THREE.MathUtils.clamp(((x - ax) * abx + (z - az) * abz) / lenSq, 0, 1)
        : 0;
    const d = Math.hypot(x - (ax + abx * t), z - (az + abz * t));
    if (d < bestDist) {
      bestDist = d;
      bestProg = (i + t) / segCount;
    }
  }
  return { dist: bestDist, progress: bestProg };
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function upperSouthEdgeZ(x: number): number {
  const u = Math.min(1, Math.abs(x) / UPPER_RX);
  const inside = Math.max(0, 1 - Math.pow(u, SOUTH_P));
  return UPPER_CENTER_Z + UPPER_RZ_SOUTH * Math.pow(inside, 1 / SOUTH_P);
}

export function upperNorthEdgeZ(x: number): number {
  const u = Math.min(1, Math.abs(x) / UPPER_RX);
  const inside = Math.max(0, 1 - Math.pow(u, NORTH_P));
  return UPPER_CENTER_Z - UPPER_RZ_NORTH * Math.pow(inside, 1 / NORTH_P);
}

/**
 * Exact world-space Z of the South cliff wall at (x, y) INCLUDING strata displacement,
 * so the hanging vine, climbing character, waterfall, and collision stay 100% outside rock.
 */
export function getSouthCliffFaceZ(x: number, y: number): number {
  const ct = THREE.MathUtils.clamp(
    (UPPER_PLATEAU_Y - 0.24 - y) / (UPPER_PLATEAU_Y - 0.24 + 5.6),
    0,
    1,
  );
  const edgeZ = upperSouthEdgeZ(x);
  const dz = edgeZ - UPPER_CENTER_Z;
  const angle = Math.atan2(dz / UPPER_RZ_SOUTH, x / UPPER_RX);
  const strata =
    Math.sin(ct * Math.PI * 4.0 + angle * 5.0) * 0.011 +
    Math.cos(angle * 9.0 - ct * 3.0) * 0.009;
  const flare = ct <= 0.02 ? 1.015 : 1.012 + ct * 0.045 + strata;
  return UPPER_CENTER_Z + dz * flare;
}

export const VINE_BOTTOM_Z = getSouthCliffFaceZ(VINE_X, 0) + 0.36;
export const VINE_TOP_Z = getSouthCliffFaceZ(VINE_X, UPPER_PLATEAU_Y) + 0.36;

export function isInsideUpperPlateau(x: number, z: number, margin = 0): boolean {
  if (Math.abs(x) >= UPPER_RX - margin) return false;
  return (
    z <= upperSouthEdgeZ(x) - margin && z >= upperNorthEdgeZ(x) + margin
  );
}

function getUpperRimPoint(angle: number): [number, number] {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const isSouth = sinA >= 0;
  const p = isSouth ? SOUTH_P : NORTH_P;
  const rz = isSouth ? UPPER_RZ_SOUTH : UPPER_RZ_NORTH;
  const denom = Math.pow(Math.abs(cosA), p) + Math.pow(Math.abs(sinA), p);
  const scale = denom > 1e-6 ? Math.pow(denom, -1 / p) : 1;
  return [
    UPPER_CENTER_X + UPPER_RX * cosA * scale,
    UPPER_CENTER_Z + rz * sinA * scale,
  ];
}

export function upperStreamCenterX(z: number): number {
  if (z <= -32.0) {
    const t = THREE.MathUtils.clamp((-32.0 - z) / 9.2, 0, 1);
    return -9.2 + Math.sin(t * Math.PI) * 0.45 + t * 0.2;
  }
  if (z < -25.2) {
    const t = smoothstep(-32.0, -25.2, z);
    return THREE.MathUtils.lerp(-9.2, UPPER_BRIDGE_X, t);
  }
  if (z <= -20.8) {
    // Runs strictly straight North-South under the arched bridge so bridge & banks are 100% perpendicular
    return UPPER_BRIDGE_X;
  }
  const t = smoothstep(-20.8, -11.4, z);
  return THREE.MathUtils.lerp(UPPER_BRIDGE_X, -2.0, t);
}

export function getUpperStreamDistance(x: number, z: number): number {
  if (z < -41.2) {
    return Math.hypot(x - upperStreamCenterX(-41.2), z + 41.2);
  }
  if (z > -11.4) {
    return Math.hypot(x + 2.0, z + 11.6);
  }
  return Math.abs(x - upperStreamCenterX(z));
}

export function getUpperBridgeDeckY(x: number, z: number): number | null {
  const dx = x - UPPER_BRIDGE_X;
  const dz = z - UPPER_BRIDGE_Z;
  if (
    Math.abs(dx) <= UPPER_BRIDGE_HALF_LEN + 0.14 &&
    Math.abs(dz) <= UPPER_BRIDGE_HALF_WIDTH + 0.04
  ) {
    const t = THREE.MathUtils.clamp(dx / UPPER_BRIDGE_HALF_LEN, -1, 1);
    return UPPER_PLATEAU_Y + 0.02 + Math.cos(t * (Math.PI / 2)) * 0.38;
  }
  return null;
}

function getSakuraHillBaseOffset(x: number, z: number): number {
  const dHill = Math.hypot((x - HILL_PEAK_X) * 0.82, (z - HILL_PEAK_Z) * 0.9);
  // Wide flat 4.2m summit plateau so Sakura tree & 4-seat picnic mat sit completely level
  let mound = (1 - smoothstep(4.2, 17.2, dHill)) * 5.8;

  const ridge =
    Math.sin(x * 0.38 + z * 0.26) *
    Math.cos(z * 0.34 - x * 0.22) *
    0.2 *
    smoothstep(4.5, 8.5, dHill) *
    (1 - smoothstep(11.0, 17.2, dHill));
  mound += ridge;
  return Math.max(0, mound);
}

export function getUpperTerrainHeightRaw(x: number, z: number): number {
  let h = UPPER_PLATEAU_Y + getSakuraHillBaseOffset(x, z);

  // Smoothly grade the winding dirt path so walking up Sakura Hill is effortless
  const trail = getHillTrailDistance(x, z);
  if (trail.dist < 2.2) {
    const blend = 1 - smoothstep(0.95, 2.2, trail.dist);
    const rampTarget =
      UPPER_PLATEAU_Y + smoothstep(0.18, 0.95, trail.progress) * 5.8;
    h = THREE.MathUtils.lerp(h, rampTarget, blend * 0.75);
  }

  // Gentle scenic NE terrace mound pushed North clear of Town Square
  const dNeMound = Math.hypot(x - 22.8, z + 49.5);
  h += (1 - smoothstep(2.0, 6.2, dNeMound)) * 0.95;

  // Smooth wide river channel carve so grass edges never poke through water surface!
  const wd = getUpperStreamDistance(x, z);
  const carveDepth = z < -32.0 ? 0.74 : 0.7;
  const carve = (1 - smoothstep(0.72, 2.55, wd)) * carveDepth;
  h -= carve;

  return h;
}

export function getUpperTerrainHeight(x: number, z: number): number {
  const h = getUpperTerrainHeightRaw(x, z);
  const bridgeY = getUpperBridgeDeckY(x, z);
  if (bridgeY !== null) return Math.max(h, bridgeY);
  return h;
}

function getStreamSurfaceY(z: number): number {
  const cx = upperStreamCenterX(z);
  const hillAtStream = UPPER_PLATEAU_Y + getSakuraHillBaseOffset(cx, z);
  return Math.max(UPPER_WATER_Y, hillAtStream - 0.26);
}

export function getPicnicSeats(): PicnicSeatInfo[] {
  const y = getUpperTerrainHeightRaw(PICNIC_X, PICNIC_Z) + 0.05;
  return [
    {
      id: 0,
      label: 'Chỗ 1',
      color: '#F48C94',
      x: PICNIC_X,
      y,
      z: PICNIC_Z - 0.94,
      yaw: 0,
    },
    {
      id: 1,
      label: 'Chỗ 2',
      color: '#F7BA4E',
      x: PICNIC_X + 0.94,
      y,
      z: PICNIC_Z,
      yaw: -Math.PI / 2,
    },
    {
      id: 2,
      label: 'Chỗ 3',
      color: '#7DD3FC',
      x: PICNIC_X,
      y,
      z: PICNIC_Z + 0.94,
      yaw: Math.PI,
    },
    {
      id: 3,
      label: 'Chỗ 4',
      color: '#A78BFA',
      x: PICNIC_X - 0.94,
      y,
      z: PICNIC_Z,
      yaw: Math.PI / 2,
    },
  ];
}

export interface UpperTownResult {
  update: (elapsed: number, playerY?: number) => void;
  upperCircleColliders: CircleCollider[];
  upperBoxColliders: BoxCollider[];
  upperHarvestNodes: HarvestNodeHandle[];
  diningSeats: PicnicSeatInfo[];
  tableCenters: { id: number; x: number; z: number; seatIds: number[] }[];
  questBoardAnchor: QuestBoardAnchorInfo;
  questBoardRayTargets: THREE.Object3D[];
}

export function buildUpperTownAndLandmarks(
  parentGroup: THREE.Group,
  lowerTerrainHeight: (x: number, z: number) => number,
  lowerWaterY: number,
  lowerCircleColliders: CircleCollider[],
  waterTextures: RiverWaterTextures,
): UpperTownResult {
  const rand = seededRand(20261130);
  const upperCircleColliders: CircleCollider[] = [];
  const upperHarvestNodes: HarvestNodeHandle[] = [];
  const upperBoxColliders: BoxCollider[] = [
    {
      minX: UPPER_BRIDGE_X - UPPER_BRIDGE_HALF_LEN + 0.12,
      maxX: UPPER_BRIDGE_X + UPPER_BRIDGE_HALF_LEN - 0.12,
      minZ: UPPER_BRIDGE_Z + UPPER_BRIDGE_HALF_WIDTH - 0.04,
      maxZ: UPPER_BRIDGE_Z + UPPER_BRIDGE_HALF_WIDTH + 0.28,
    },
    {
      minX: UPPER_BRIDGE_X - UPPER_BRIDGE_HALF_LEN + 0.12,
      maxX: UPPER_BRIDGE_X + UPPER_BRIDGE_HALF_LEN - 0.12,
      minZ: UPPER_BRIDGE_Z - UPPER_BRIDGE_HALF_WIDTH - 0.28,
      maxZ: UPPER_BRIDGE_Z - UPPER_BRIDGE_HALF_WIDTH + 0.04,
    },
  ];
  const tmpColor = new THREE.Color();

  // ---------------------------------------------------------------------------
  // 1. EXPANDED SOLID UPPER TOWN PLATEAU + EARTH-STONE SAKURA HILL + CLIFF WALL
  // ---------------------------------------------------------------------------
  const segs = 112;
  const topRings = 44; // Smooth dense mesh for clean curved riverbanks & hill trails
  const cliffRings = 9;
  const underRings = 6;
  const totalRings = topRings + 1 + cliffRings + underRings;

  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cGrass = new THREE.Color('#7EC65E');
  const cPlazaGrass = new THREE.Color('#86CF66');
  const cEarthWarm = new THREE.Color('#A37B54');
  const cOchreClay = new THREE.Color('#B88E60');
  const cHillStone = new THREE.Color('#84868B');
  const cDirtPath = new THREE.Color('#DFC089');
  const cSand = new THREE.Color('#DFC893');
  const cBed = new THREE.Color('#9B9B76');
  const cCliffLip = new THREE.Color('#6AA554');
  const cCliffTop = new THREE.Color('#9C7859');
  const cCliffMid = new THREE.Color('#846853');
  const cCliffDeep = new THREE.Color('#68564D');

  positions.push(
    UPPER_CENTER_X,
    getUpperTerrainHeightRaw(UPPER_CENTER_X, UPPER_CENTER_Z),
    UPPER_CENTER_Z,
  );
  colors.push(cPlazaGrass.r, cPlazaGrass.g, cPlazaGrass.b);

  for (let r = 1; r <= totalRings; r++) {
    for (let s = 0; s < segs; s++) {
      const angle = (s / segs) * Math.PI * 2;
      const [rx, rz] = getUpperRimPoint(angle);
      const dx = rx - UPPER_CENTER_X;
      const dz = rz - UPPER_CENTER_Z;

      let px = rx;
      let pz = rz;
      let py = UPPER_PLATEAU_Y;

      if (r <= topRings) {
        const frac = r / topRings;
        px = UPPER_CENTER_X + dx * frac;
        pz = UPPER_CENTER_Z + dz * frac;
        py = getUpperTerrainHeightRaw(px, pz);

        const wd = getUpperStreamDistance(px, pz);
        const hillRel = Math.max(0, py - UPPER_PLATEAU_Y);
        const dPeak = Math.hypot(px - HILL_PEAK_X, pz - HILL_PEAK_Z);
        const trail = getHillTrailDistance(px, pz);

        tmpColor.copy(cGrass).lerp(cPlazaGrass, 1 - smoothstep(0.45, 0.9, frac));

        if (hillRel > 0.35 && dPeak > 4.2) {
          const slopeBand =
            smoothstep(0.45, 2.2, hillRel) * (1 - smoothstep(4.2, 6.2, dPeak));
          const rockMix =
            0.5 +
            0.5 *
              Math.sin(px * 0.62 + pz * 0.45) *
              Math.cos(pz * 0.58 - px * 0.35);
          const soilTone = new THREE.Color()
            .copy(cEarthWarm)
            .lerp(cOchreClay, 0.5 + 0.5 * Math.sin(px * 0.4 - pz * 0.3));
          const stoneMixColor = soilTone.lerp(
            cHillStone,
            smoothstep(0.42, 0.78, rockMix),
          );
          tmpColor.lerp(stoneMixColor, slopeBand * 0.85);
        } else if (dPeak <= 4.6) {
          tmpColor.lerp(cPlazaGrass, 1 - smoothstep(2.8, 4.6, dPeak));
        }

        const bridgeApproachDist = distToSegment(
          px,
          pz,
          -10.8,
          UPPER_BRIDGE_Z,
          -2.0,
          UPPER_BRIDGE_Z,
        );
        const combinedPathDist = Math.min(trail.dist, bridgeApproachDist);
        if (combinedPathDist < 1.55) {
          tmpColor.lerp(cDirtPath, 1 - smoothstep(0.65, 1.55, combinedPathDist));
        }

        if (wd < 2.2) {
          tmpColor.lerp(cSand, 1 - smoothstep(1.2, 2.2, wd));
          if (wd < 1.15) {
            tmpColor.lerp(cBed, 1 - smoothstep(0.3, 1.15, wd));
          }
        }

        const dPlaza = Math.hypot(px - TOWN_CENTER_X, pz - TOWN_CENTER_Z);
        if (dPlaza < 12.2) {
          tmpColor.lerp(cPlazaGrass, 1 - smoothstep(8.5, 12.2, dPlaza));
        }
      } else if (r === topRings + 1) {
        const lipScale = 1.015;
        px = UPPER_CENTER_X + dx * lipScale;
        pz = UPPER_CENTER_Z + dz * lipScale;
        py = getUpperTerrainHeightRaw(rx, rz) - 0.24;
        tmpColor.copy(cCliffLip);
      } else if (r <= topRings + 1 + cliffRings) {
        const crIdx = r - (topRings + 1);
        const ct = crIdx / cliffRings;
        const strata =
          Math.sin(ct * Math.PI * 4.0 + angle * 5.0) * 0.011 +
          Math.cos(angle * 9.0 - ct * 3.0) * 0.009;
        const flare = 1.012 + ct * 0.045 + strata;
        px = UPPER_CENTER_X + dx * flare;
        pz = UPPER_CENTER_Z + dz * flare;

        const topEdgeY = getUpperTerrainHeightRaw(rx, rz) - 0.24;
        py = THREE.MathUtils.lerp(topEdgeY, -5.6, Math.pow(ct, 0.95));

        if (ct < 0.22) {
          tmpColor.copy(cCliffLip).lerp(cCliffTop, ct / 0.22);
        } else {
          tmpColor.copy(cCliffTop).lerp(cCliffMid, smoothstep(0.22, 0.68, ct));
          tmpColor.lerp(cCliffDeep, smoothstep(0.68, 1.0, ct));
        }
      } else {
        const uIdx = r - (topRings + 1 + cliffRings);
        const ut = uIdx / underRings;
        const taper = Math.max(0.05, (1 - Math.pow(ut, 0.85)) * 1.05);
        const crag = 1 + 0.07 * Math.sin(angle * 7 + uIdx * 1.3);
        px = UPPER_CENTER_X + dx * taper * crag;
        pz = UPPER_CENTER_Z + dz * taper * crag;
        py = -5.6 - Math.pow(ut, 1.08) * 7.6;
        tmpColor.copy(cCliffMid).lerp(cCliffDeep, smoothstep(0.15, 0.9, ut));
      }

      positions.push(px, py, pz);
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let s = 0; s < segs; s++) {
    const next = (s + 1) % segs;
    indices.push(0, 1 + next, 1 + s);
  }
  for (let r = 1; r < totalRings; r++) {
    const rowA = 1 + (r - 1) * segs;
    const rowB = 1 + r * segs;
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      const a = rowA + s;
      const b = rowA + next;
      const c = rowB + s;
      const d = rowB + next;
      indices.push(a, b, d, a, d, c);
    }
  }

  const bottomApexIdx = positions.length / 3;
  positions.push(UPPER_CENTER_X, -14.2, UPPER_CENTER_Z);
  colors.push(cCliffDeep.r, cCliffDeep.g, cCliffDeep.b);
  const lastRowStart = 1 + (totalRings - 1) * segs;
  for (let s = 0; s < segs; s++) {
    const next = (s + 1) % segs;
    indices.push(lastRowStart + s, lastRowStart + next, bottomApexIdx);
  }

  const plateauGeo = new THREE.BufferGeometry();
  plateauGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  plateauGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  plateauGeo.setIndex(indices);
  plateauGeo.computeVertexNormals();

  parentGroup.add(
    new THREE.Mesh(
      plateauGeo,
      createToonMaterial('#FFFFFF', { vertexColors: true }),
    ),
  );

  // Two solid mossy cliff wing buttresses sealing NW & NE flanks behind lower island
  const buttressMat = createToonMaterial('#8B6E56');
  const buttressMossMat = createToonMaterial('#64AA52');
  for (const side of [-1, 1]) {
    const bx = side * 14.4;
    const bz = -9.6;
    const rock = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 3.6, 13.8, 10),
      buttressMat,
    );
    rock.position.set(bx, 1.4, bz);
    const topMoss = new THREE.Mesh(
      new THREE.SphereGeometry(2.9, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      buttressMossMat,
    );
    topMoss.scale.set(1.02, 0.42, 0.96);
    topMoss.position.set(bx, 8.2, bz);
    parentGroup.add(rock, topMoss);
    lowerCircleColliders.push({ x: bx, z: bz, radius: 3.1 });
  }

  // ---------------------------------------------------------------------------
  // 2. MOSSY HILL SPRING GROTTO + STREAM + CUTE ARCHED BRIDGE + CLIFF WATERFALL
  // ---------------------------------------------------------------------------
  const streamMat = new THREE.MeshLambertMaterial({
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

  const fallMat = new THREE.MeshLambertMaterial({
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

  const cFoam = new THREE.Color('#CBEFFB');
  const cMidWater = new THREE.Color('#64C7EC');
  const cDeepWater = new THREE.Color('#2FA7DE');

  const uStartZ = -41.2;
  const uLipZ = getSouthCliffFaceZ(-2.0, UPPER_WATER_Y) + 0.14; // Pour cleanly over cliff lip
  const uSegs = 46;
  const uCols = 7;
  const uPos: number[] = [];
  const uUvs: number[] = [];
  const uColsArr: number[] = [];
  const uIdx: number[] = [];

  for (let i = 0; i <= uSegs; i++) {
    const frac = i / uSegs;
    const z = THREE.MathUtils.lerp(uStartZ, uLipZ, frac);
    const cx = upperStreamCenterX(Math.min(z, -11.4));
    let wy = getStreamSurfaceY(Math.min(z, -11.4));
    // Smooth downward crest curve over the final 0.75m before waterfall drop
    const lipCurve = smoothstep(uLipZ - 0.85, uLipZ, z);
    wy -= lipCurve * 0.14;

    let halfW = z < -32.5 ? 1.12 : 1.38;
    if (z > -14.2) {
      const taper = smoothstep(-14.2, uLipZ, z);
      halfW = THREE.MathUtils.lerp(1.38, 1.14, taper);
    }

    for (let c = 0; c < uCols; c++) {
      const u = (c / (uCols - 1)) * 2 - 1;
      const absU = Math.abs(u);
      uPos.push(cx + u * halfW, wy, z);
      uUvs.push(c / (uCols - 1), frac * 3.2);
      tmpColor.copy(cDeepWater);
      tmpColor.lerp(cMidWater, smoothstep(0.28, 0.78, absU));
      // Blend crest foam right into the waterfall spillway edge
      const foamMix = Math.max(smoothstep(0.76, 1.0, absU), lipCurve * 0.68);
      tmpColor.lerp(cFoam, foamMix);
      uColsArr.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
    if (i < uSegs) {
      for (let c = 0; c < uCols - 1; c++) {
        const a = i * uCols + c;
        const b = a + 1;
        const d = (i + 1) * uCols + c;
        const e = d + 1;
        uIdx.push(a, d, e, a, e, b);
      }
    }
  }
  const uStreamGeo = new THREE.BufferGeometry();
  uStreamGeo.setAttribute('position', new THREE.Float32BufferAttribute(uPos, 3));
  uStreamGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uUvs, 2));
  uStreamGeo.setAttribute('color', new THREE.Float32BufferAttribute(uColsArr, 3));
  uStreamGeo.setIndex(uIdx);
  uStreamGeo.computeVertexNormals();
  const uStreamMesh = new THREE.Mesh(uStreamGeo, streamMat);
  uStreamMesh.renderOrder = 2;
  parentGroup.add(uStreamMesh);

  // Mossy Rock Spring Grotto on Sakura Hill flank
  const springX = upperStreamCenterX(-41.2);
  const springY = getStreamSurfaceY(-41.2);
  const springGroup = new THREE.Group();
  springGroup.position.set(springX, springY, -41.4);
  const grottoStoneMat = createToonMaterial('#82878D');
  const grottoMossMat = createToonMaterial('#63B254');
  for (const [ox, oy, oz, sx, sy, sz] of [
    [-1.05, 0.25, 0.1, 0.9, 0.85, 0.85],
    [1.05, 0.25, 0.1, 0.85, 0.8, 0.85],
    [0, 0.85, -0.45, 1.35, 0.95, 1.0],
  ]) {
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.82, 1),
      grottoStoneMat,
    );
    stone.scale.set(sx, sy, sz);
    stone.position.set(ox, oy, oz);
    const moss = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
      grottoMossMat,
    );
    moss.scale.set(sx * 0.95, 0.42, sz * 0.95);
    moss.position.set(ox, oy + 0.46 * sy, oz);
    springGroup.add(stone, moss);
  }
  parentGroup.add(springGroup);
  upperCircleColliders.push({ x: springX, z: -41.6, radius: 1.55 });
  upperHarvestNodes.push({
    id: 'upper_spring_rock',
    kind: 'rock',
    x: springX,
    y: springY,
    z: -41.4,
    radius: 1.55,
    plateau: 'upper',
    applyShake: (wx, wz) => {
      springGroup.rotation.x = wx * 0.75;
      springGroup.rotation.z = wz * 0.75;
    },
  });

  // CUTE ARCHED WOODEN BRIDGE ON UPPER PLATEAU ("Cầu Gỗ Xinh Xắn")
  const uBridgeGroup = new THREE.Group();
  const uPlankMat = createToonMaterial('#C5874F');
  const uPlankAltMat = createToonMaterial('#B67943');
  const uBridgeRailMat = createToonMaterial('#9C6438');
  const uPostCapMat = createToonMaterial('#EAD09B');
  const uLanternMat = createToonMaterial('#FFE694', {
    emissive: '#FFD05B',
    emissiveIntensity: 0.45,
  });

  for (const [idx, endX] of [
    UPPER_BRIDGE_X - UPPER_BRIDGE_HALF_LEN - 0.1,
    UPPER_BRIDGE_X + UPPER_BRIDGE_HALF_LEN + 0.1,
  ].entries()) {
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.05, UPPER_BRIDGE_HALF_WIDTH * 2 + 0.16),
      uBridgeRailMat,
    );
    apron.position.set(endX, UPPER_PLATEAU_Y - 0.005, UPPER_BRIDGE_Z);
    apron.rotation.z = idx === 0 ? 0.12 : -0.12;
    uBridgeGroup.add(apron);
  }

  const uPlankCount = 15;
  for (let i = 0; i < uPlankCount; i++) {
    const u = i / (uPlankCount - 1);
    const px = THREE.MathUtils.lerp(
      UPPER_BRIDGE_X - UPPER_BRIDGE_HALF_LEN + 0.14,
      UPPER_BRIDGE_X + UPPER_BRIDGE_HALF_LEN - 0.14,
      u,
    );
    const t = (px - UPPER_BRIDGE_X) / UPPER_BRIDGE_HALF_LEN;
    const py = UPPER_PLATEAU_Y + 0.02 + Math.cos(t * (Math.PI / 2)) * 0.38;
    const slope =
      (-Math.sin(t * (Math.PI / 2)) * (Math.PI / 2) * 0.38) /
      UPPER_BRIDGE_HALF_LEN;

    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.09, UPPER_BRIDGE_HALF_WIDTH * 2 + 0.08),
      i % 2 === 0 ? uPlankMat : uPlankAltMat,
    );
    plank.position.set(px, py - 0.04, UPPER_BRIDGE_Z);
    plank.rotation.z = Math.atan(slope);
    uBridgeGroup.add(plank);
  }

  for (const sideSign of [-1, 1]) {
    const sideZ = UPPER_BRIDGE_Z + sideSign * (UPPER_BRIDGE_HALF_WIDTH + 0.04);
    const beamPts: THREE.Vector3[] = [];
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = -1 + (i / 10) * 2;
      const bx = UPPER_BRIDGE_X + t * UPPER_BRIDGE_HALF_LEN;
      const by = UPPER_PLATEAU_Y + 0.02 + Math.cos(t * (Math.PI / 2)) * 0.38;
      beamPts.push(new THREE.Vector3(bx, by - 0.07, sideZ));
      railPts.push(new THREE.Vector3(bx, by + 0.58, sideZ));
    }
    const stringer = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(beamPts),
        16,
        0.072,
        8,
        false,
      ),
      uBridgeRailMat,
    );
    const handrail = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(railPts),
        16,
        0.052,
        8,
        false,
      ),
      uBridgeRailMat,
    );
    uBridgeGroup.add(stringer, handrail);

    for (const pt of [-0.96, 0, 0.96]) {
      const px = UPPER_BRIDGE_X + pt * UPPER_BRIDGE_HALF_LEN;
      const py = UPPER_PLATEAU_Y + 0.02 + Math.cos(pt * (Math.PI / 2)) * 0.38;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.078, 0.74, 8),
        uBridgeRailMat,
      );
      post.position.set(px, py + 0.32, sideZ);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 8),
        pt === 0 ? uLanternMat : uPostCapMat,
      );
      cap.position.set(px, py + 0.71, sideZ);
      uBridgeGroup.add(post, cap);
    }
  }
  parentGroup.add(uBridgeGroup);

  // SEAMLESS CLIFF-HUGGING WATERFALL SHEET (overlaps upper stream lip smoothly with zero gap!)
  const wfRows = 18;
  const wfCols = 7;
  const wfPos: number[] = [];
  const wfUvs: number[] = [];
  const wfColors: number[] = [];
  const wfIdx: number[] = [];

  for (let r = 0; r <= wfRows; r++) {
    const t = r / wfRows;
    const wy = THREE.MathUtils.lerp(
      UPPER_WATER_Y - 0.01,
      lowerWaterY - 0.08,
      t,
    );
    const cliffZ = getSouthCliffFaceZ(-2.0, wy);
    // Start slightly tucked inside upper stream lip and arc outward smoothly over the crest
    const lipArc = t < 0.14 ? Math.sin((t / 0.14) * (Math.PI / 2)) * 0.24 - 0.06 : 0.18;
    const basePlungeForward = t > 0.82 ? ((t - 0.82) / 0.18) * 0.28 : 0;
    const wz = cliffZ + lipArc + basePlungeForward;
    const halfW = THREE.MathUtils.lerp(1.18, 1.34, t);

    for (let c = 0; c < wfCols; c++) {
      const u = (c / (wfCols - 1)) * 2 - 1;
      const absU = Math.abs(u);
      const zCurve = (1 - absU * absU) * 0.24;
      wfPos.push(-2.0 + u * halfW, wy, wz + zCurve);
      wfUvs.push(c / (wfCols - 1), t * 2.4);
      tmpColor.copy(cDeepWater);
      tmpColor.lerp(cMidWater, smoothstep(0.25, 0.72, absU));
      const crestFoam = t < 0.1 ? (1 - t / 0.1) * 0.65 : 0;
      const plungeFoam = t > 0.88 ? ((t - 0.88) / 0.12) * 0.55 : 0;
      tmpColor.lerp(cFoam, Math.max(smoothstep(0.68, 1.0, absU), crestFoam, plungeFoam));
      wfColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
    if (r < wfRows) {
      for (let c = 0; c < wfCols - 1; c++) {
        const a = r * wfCols + c;
        const b = a + 1;
        const d = (r + 1) * wfCols + c;
        const e = d + 1;
        wfIdx.push(a, d, e, a, e, b);
      }
    }
  }
  const wfGeo = new THREE.BufferGeometry();
  wfGeo.setAttribute('position', new THREE.Float32BufferAttribute(wfPos, 3));
  wfGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wfUvs, 2));
  wfGeo.setAttribute('color', new THREE.Float32BufferAttribute(wfColors, 3));
  wfGeo.setIndex(wfIdx);
  wfGeo.computeVertexNormals();
  const cliffFallMesh = new THREE.Mesh(wfGeo, fallMat);
  cliffFallMesh.renderOrder = 3;
  parentGroup.add(cliffFallMesh);

  // Soft frothy crest foam puffs right along the waterfall lip + flanking mossy spillway boulders
  const splashMat = createToonMaterial('#F4FCFF', {
    transparent: true,
    opacity: 0.9,
  });
  const crestPuffs: THREE.Mesh[] = [];
  const crestZ = getSouthCliffFaceZ(-2.0, UPPER_WATER_Y) + 0.08;
  for (let i = 0; i < 5; i++) {
    const cxOff = -0.82 + i * 0.41;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.22 + (i % 2) * 0.04, 7, 5),
      splashMat,
    );
    puff.scale.set(1.25, 0.48, 0.95);
    puff.position.set(-2.0 + cxOff, UPPER_WATER_Y - 0.1, crestZ + (1 - Math.abs(cxOff)) * 0.14);
    parentGroup.add(puff);
    crestPuffs.push(puff);
  }

  const wfRockMat = createToonMaterial('#82888E');
  const wfMossMat = createToonMaterial('#62AD50');
  // Upper waterfall lip framing boulders (seal left/right spillway corners cleanly)
  ([
    [-3.32, 0.66],
    [-0.68, 0.62],
  ] as [number, number][]).forEach(([lx, ls], idx) => {
    const lz = uLipZ - 0.28;
    const ly = getUpperTerrainHeightRaw(lx, lz);
    const lGroup = new THREE.Group();
    lGroup.position.set(lx, ly, lz);
    const lRock = new THREE.Mesh(new THREE.DodecahedronGeometry(ls, 1), wfRockMat);
    lRock.scale.set(1.12, 0.72, 1.05);
    lRock.position.set(0, ls * 0.28, 0);
    const lMoss = new THREE.Mesh(
      new THREE.SphereGeometry(ls * 0.82, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
      wfMossMat,
    );
    lMoss.scale.set(1.02, 0.36, 0.96);
    lMoss.position.set(0, ls * 0.56, 0);
    lGroup.add(lRock, lMoss);
    parentGroup.add(lGroup);
    upperCircleColliders.push({ x: lx, z: lz, radius: ls * 0.85 });
    upperHarvestNodes.push({
      id: `upper_wf_rock_${idx}`,
      kind: 'rock',
      x: lx,
      y: ly,
      z: lz,
      radius: ls * 0.85,
      plateau: 'upper',
      applyShake: (wx, wz) => {
        lGroup.rotation.x = wx;
        lGroup.rotation.z = wz;
      },
    });
  });

  const plungeZ = getSouthCliffFaceZ(-2.0, lowerWaterY) + 0.48;
  const splashGroup = new THREE.Group();
  splashGroup.position.set(-2.0, lowerWaterY + 0.08, plungeZ);
  const splashPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.34 + (i % 2) * 0.1, 8, 6),
      splashMat,
    );
    puff.scale.set(1.25, 0.65, 1.1);
    puff.position.set(Math.cos(a) * 0.78, 0.04, Math.sin(a) * 0.5);
    splashGroup.add(puff);
    splashPuffs.push(puff);
  }
  parentGroup.add(splashGroup);

  ([
    [-3.45, plungeZ - 0.12, 0.82],
    [-0.5, plungeZ - 0.16, 0.74],
  ] as [number, number, number][]).forEach(([rx, rz, rs], idx) => {
    const gy = lowerTerrainHeight(rx, rz);
    const pGroup = new THREE.Group();
    pGroup.position.set(rx, gy, rz);
    const rMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), wfRockMat);
    rMesh.scale.set(1.1, 0.75, 1.0);
    rMesh.position.set(0, rs * 0.3, 0);
    const mCap = new THREE.Mesh(
      new THREE.SphereGeometry(rs * 0.8, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
      wfMossMat,
    );
    mCap.scale.set(1.0, 0.35, 0.95);
    mCap.position.set(0, rs * 0.62, 0);
    pGroup.add(rMesh, mCap);
    parentGroup.add(pGroup);
    lowerCircleColliders.push({ x: rx, z: rz, radius: rs * 0.85 });
    upperHarvestNodes.push({
      id: `lower_wf_rock_${idx}`,
      kind: 'rock',
      x: rx,
      y: gy,
      z: rz,
      radius: rs * 0.85,
      plateau: 'lower',
      applyShake: (wx, wz) => {
        pGroup.rotation.x = wx;
        pGroup.rotation.z = wz;
      },
    });
  });

  // Upper stream instream boulders + water-hitting-rock foam & wakes
  const upperStreamRockCoords: [number, number, number][] = [
    [-8.95, -37.2, 0.76],
    [-8.35, -32.8, 0.64],
    [-6.6, -27.2, 0.74],
    [-4.65, -18.8, 0.68],
    [-3.15, -15.4, 0.78],
    [-1.45, -13.6, 0.62],
  ];
  const upperRockSpecs: StreamRockSpec[] = upperStreamRockCoords.map(([rx, rz, rs]) => {
    const cx0 = upperStreamCenterX(rz - 0.35);
    const cx1 = upperStreamCenterX(rz + 0.35);
    const flowAngle = Math.atan2(cx1 - cx0, 0.7);
    return { x: rx, z: rz, scale: rs, flowAngle };
  });
  const upperRockWakes = buildRiverRocksAndWakes(
    parentGroup,
    upperRockSpecs,
    getUpperTerrainHeightRaw,
    (_x, z) => getStreamSurfaceY(Math.min(z, -11.4)),
    upperCircleColliders,
    upperHarvestNodes,
    'upper',
    'upper_stream',
  );

  // ---------------------------------------------------------------------------
  // 3. REALISTIC HANGING GIANT VINE (Standalone natural vine anchored in grass lip!)
  // ---------------------------------------------------------------------------
  const vineGroup = new THREE.Group();
  const vineBottomY = lowerTerrainHeight(VINE_X, VINE_BOTTOM_Z);
  const climbHeight = UPPER_PLATEAU_Y - vineBottomY;

  const vineStemMat = createToonMaterial('#4B8C40');
  const vineStemDarkMat = createToonMaterial('#3B7334');
  const vineRungMat = createToonMaterial('#87B55B');

  // Natural leafy root knot tucked straight onto the grassy upper cliff rim (zero wooden posts!)
  const topLipCliffZ = getSouthCliffFaceZ(VINE_X, UPPER_PLATEAU_Y);
  const topGrassRimZ = upperSouthEdgeZ(VINE_X) - 0.35;
  const topRootCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.085, 7, 14),
    vineStemDarkMat,
  );
  topRootCoil.rotation.x = Math.PI / 2;
  topRootCoil.position.set(VINE_X, UPPER_PLATEAU_Y + 0.04, topGrassRimZ);
  vineGroup.add(topRootCoil);

  // Thick braided double vine stems placed +0.36m cleanly IN FRONT of strata cliff face, curving over lip at top!
  const stemPtsA: THREE.Vector3[] = [];
  const stemPtsB: THREE.Vector3[] = [];
  const stemCurvePts = 18;
  for (let i = 0; i <= stemCurvePts; i++) {
    const t = i / stemCurvePts;
    const y = vineBottomY - 0.05 + t * (climbHeight + 0.14);
    const zCenter = getSouthCliffFaceZ(VINE_X, y) + 0.36;
    const wave = Math.sin(t * Math.PI * 5.0) * 0.18;
    const depthWave = Math.cos(t * Math.PI * 5.0) * 0.05;
    stemPtsA.push(new THREE.Vector3(VINE_X + wave, y, zCenter + depthWave));
    stemPtsB.push(new THREE.Vector3(VINE_X - wave, y, zCenter - depthWave));
  }
  // Keep lip clear before curving neatly inward into the grass rim
  stemPtsA.push(new THREE.Vector3(VINE_X + 0.11, UPPER_PLATEAU_Y + 0.12, topLipCliffZ + 0.28));
  stemPtsB.push(new THREE.Vector3(VINE_X - 0.11, UPPER_PLATEAU_Y + 0.12, topLipCliffZ + 0.28));
  stemPtsA.push(new THREE.Vector3(VINE_X + 0.06, UPPER_PLATEAU_Y + 0.02, topGrassRimZ));
  stemPtsB.push(new THREE.Vector3(VINE_X - 0.06, UPPER_PLATEAU_Y + 0.02, topGrassRimZ));
  const curveA = new THREE.CatmullRomCurve3(stemPtsA);
  const curveB = new THREE.CatmullRomCurve3(stemPtsB);

  vineGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(curveA, 40, 0.11, 8, false),
      vineStemMat,
    ),
    new THREE.Mesh(
      new THREE.TubeGeometry(curveB, 40, 0.088, 8, false),
      vineStemDarkMat,
    ),
  );

  // Horizontal climbable vine rungs woven cleanly between both stems (always outside cliff!)
  const rungGeos: THREE.BufferGeometry[] = [];
  const rungCount = 17;
  for (let i = 1; i <= rungCount; i++) {
    const t = i / (rungCount + 0.5);
    const y = vineBottomY + t * climbHeight;
    const z = getSouthCliffFaceZ(VINE_X, y) + 0.37;
    const rung = new THREE.CapsuleGeometry(0.055, 0.48, 4, 6);
    rung.rotateZ(Math.PI / 2);
    rung.rotateY((i % 2 === 0 ? 1 : -1) * 0.06);
    rung.translate(VINE_X, y, z);
    rungGeos.push(rung);
  }
  vineGroup.add(new THREE.Mesh(mergeClean(rungGeos), vineRungMat));

  // Mossy stone & coiled vine root pad anchoring bottom cleanly on lower grass
  const rootRock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.55, 1),
    grottoStoneMat,
  );
  rootRock.scale.set(1.25, 0.45, 1.0);
  rootRock.position.set(VINE_X, vineBottomY + 0.05, VINE_BOTTOM_Z);
  const rootPad = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.095, 7, 14),
    vineStemDarkMat,
  );
  rootPad.rotation.x = Math.PI / 2;
  rootPad.position.set(VINE_X, vineBottomY + 0.16, VINE_BOTTOM_Z);
  vineGroup.add(rootRock, rootPad);

  // Leaves & blossoms attached directly along curveA & curveB (ZERO detached floating leaves!)
  const vLeafA = new THREE.SphereGeometry(0.15, 7, 5);
  vLeafA.scale(1.38, 0.3, 0.82);
  vLeafA.rotateZ(0.28);
  const vLeafGeo = mergeClean([vLeafA]);
  const vLeafCount = 44;
  const vLeafInst = new THREE.InstancedMesh(
    vLeafGeo,
    createToonMaterial('#FFFFFF'),
    vLeafCount,
  );
  const vLeafPalette = [
    new THREE.Color('#5DC256'),
    new THREE.Color('#78D666'),
    new THREE.Color('#48A74D'),
  ];
  const dummyVine = new THREE.Object3D();
  const ptTmp = new THREE.Vector3();
  for (let i = 0; i < vLeafCount; i++) {
    const t = i / (vLeafCount - 1);
    (i % 2 === 0 ? curveA : curveB).getPointAt(t, ptTmp);
    const side = i % 2 === 0 ? 1 : -1;
    dummyVine.position.set(ptTmp.x + side * 0.16, ptTmp.y, ptTmp.z + 0.05);
    dummyVine.rotation.set(0.25, side * 0.55, side * 0.35);
    dummyVine.scale.setScalar(0.88 + (i % 4) * 0.14);
    dummyVine.updateMatrix();
    vLeafInst.setMatrixAt(i, dummyVine.matrix);
    vLeafInst.setColorAt(i, vLeafPalette[i % vLeafPalette.length]);
  }
  vLeafInst.instanceMatrix.needsUpdate = true;
  if (vLeafInst.instanceColor) vLeafInst.instanceColor.needsUpdate = true;
  vLeafInst.computeBoundingSphere();
  vineGroup.add(vLeafInst);

  const vBloomGeo = new THREE.SphereGeometry(0.088, 7, 5);
  const vBloomCount = 12;
  const vBloomInst = new THREE.InstancedMesh(
    vBloomGeo,
    createToonMaterial('#FFFFFF'),
    vBloomCount,
  );
  const vBloomPalette = [
    new THREE.Color('#FFB2C8'),
    new THREE.Color('#FCE068'),
    new THREE.Color('#FFF8DF'),
  ];
  for (let i = 0; i < vBloomCount; i++) {
    const t = (i + 0.5) / vBloomCount;
    (i % 2 === 0 ? curveA : curveB).getPointAt(t, ptTmp);
    const side = i % 2 === 0 ? 1 : -1;
    dummyVine.position.set(ptTmp.x + side * 0.14, ptTmp.y, ptTmp.z + 0.09);
    dummyVine.rotation.set(0, 0, 0);
    dummyVine.scale.set(1.05, 0.85, 1.05);
    dummyVine.updateMatrix();
    vBloomInst.setMatrixAt(i, dummyVine.matrix);
    vBloomInst.setColorAt(i, vBloomPalette[i % vBloomPalette.length]);
  }
  vBloomInst.instanceMatrix.needsUpdate = true;
  if (vBloomInst.instanceColor) vBloomInst.instanceColor.needsUpdate = true;
  vBloomInst.computeBoundingSphere();
  vineGroup.add(vBloomInst);

  parentGroup.add(vineGroup);

  // ---------------------------------------------------------------------------
  // 4. SPATIAL PORTAL ("Cổng Không Gian") ON LOWER ISLAND — STRAIGHT & ORNATE
  // ---------------------------------------------------------------------------
  const portalY = lowerTerrainHeight(PORTAL_X, PORTAL_Z);
  const portalGroup = new THREE.Group();
  portalGroup.position.set(PORTAL_X, portalY, PORTAL_Z);
  // Face squarely South (+Z) toward the main camera & stone approach path
  portalGroup.rotation.y = 0;

  const pStoneLight = createToonMaterial('#B5BCC4');
  const pStoneMid = createToonMaterial('#939CA6');
  const pStoneDark = createToonMaterial('#6E7782');
  const pGoldTrim = createToonMaterial('#E6C367');
  const pRuneGlow = createToonMaterial('#67E8F9', {
    emissive: '#22D3EE',
    emissiveIntensity: 0.75,
  });
  const pCrystalMat = createToonMaterial('#C084FC', {
    emissive: '#A855F7',
    emissiveIntensity: 0.55,
  });
  const pMossMat = createToonMaterial('#64B554');
  const pBlossomMat = createToonMaterial('#F9A8D4');

  // Deeply seated octagonal stepped stone sanctuary dais + wide front stairs (+Z)
  const daisSub = new THREE.Mesh(
    new THREE.CylinderGeometry(1.88, 2.04, 0.34, 8),
    pStoneDark,
  );
  daisSub.rotation.y = Math.PI / 8;
  daisSub.position.y = 0.02;
  const daisMid = new THREE.Mesh(
    new THREE.CylinderGeometry(1.56, 1.72, 0.16, 8),
    pStoneMid,
  );
  daisMid.rotation.y = Math.PI / 8;
  daisMid.position.y = 0.22;
  const daisTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.28, 1.38, 0.12, 8),
    pStoneLight,
  );
  daisTop.rotation.y = Math.PI / 8;
  daisTop.position.y = 0.33;
  const daisRuneRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.04, 0.038, 6, 32),
    pRuneGlow,
  );
  daisRuneRing.rotation.x = Math.PI / 2;
  daisRuneRing.position.y = 0.395;
  portalGroup.add(daisSub, daisMid, daisTop, daisRuneRing);

  // Two tidy wide stone steps on South (+Z) entrance
  const stepLower = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.14, 0.42),
    pStoneDark,
  );
  stepLower.position.set(0, 0.07, 1.82);
  const stepUpper = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.14, 0.38),
    pStoneMid,
  );
  stepUpper.position.set(0, 0.2, 1.56);
  portalGroup.add(stepLower, stepUpper);

  // Sculpted stone columns with stepped plinths, rune inlays, capitals & flanking lanterns
  for (const side of [-1, 1]) {
    const px = side * 1.04;
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.28, 0.58),
      pStoneDark,
    );
    plinth.position.set(px, 0.5, 0);
    const plinthTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.09, 0.5),
      pStoneMid,
    );
    plinthTrim.position.set(px, 0.67, 0);

    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 1.52, 0.38),
      pStoneLight,
    );
    pillar.position.set(px, 1.44, 0);

    const inlay = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.06, 0.41),
      pRuneGlow,
    );
    inlay.position.set(px, 1.44, 0);

    const capital = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.18, 0.52),
      pStoneMid,
    );
    capital.position.set(px, 2.25, 0);

    const goldCollar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.06, 0.46),
      pGoldTrim,
    );
    goldCollar.position.set(px, 2.13, 0);

    // Flanking stone lantern posts sitting cleanly on the front terrace corners
    const lanBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.19, 0.42, 6),
      pStoneDark,
    );
    lanBase.position.set(side * 1.48, 0.46, 0.72);
    const lanCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      pRuneGlow,
    );
    lanCrystal.scale.set(0.85, 1.35, 0.85);
    lanCrystal.position.set(side * 1.48, 0.82, 0.72);
    const lanCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.19, 0.14, 6),
      pStoneMid,
    );
    lanCap.position.set(side * 1.48, 1.02, 0.72);

    // Subtle moss & sky-flower accents nestled on column shoulders
    const moss = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.55),
      pMossMat,
    );
    moss.scale.set(1.1, 0.52, 0.95);
    moss.position.set(px + side * 0.08, 2.34, 0.06);
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 6, 5),
      pBlossomMat,
    );
    bloom.position.set(px + side * 0.14, 2.41, 0.14);

    portalGroup.add(
      plinth,
      plinthTrim,
      pillar,
      inlay,
      capital,
      goldCollar,
      lanBase,
      lanCrystal,
      lanCap,
      moss,
      bloom,
    );
  }

  // Ornate arch ring + carved stone voussoir blocks + glowing keystone crown
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(1.04, 0.2, 8, 28, Math.PI),
    pStoneLight,
  );
  arch.position.set(0, 2.26, 0);
  const archInnerRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.87, 0.04, 6, 24, Math.PI),
    pGoldTrim,
  );
  archInnerRim.position.set(0, 2.26, 0);
  portalGroup.add(arch, archInnerRim);

  for (let v = 1; v <= 5; v++) {
    const va = (v / 6) * Math.PI;
    const vx = Math.cos(va) * 1.06;
    const vy = 2.26 + Math.sin(va) * 1.06;
    const voussoir = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.28, 0.44),
      v === 3 ? pStoneMid : pStoneDark,
    );
    voussoir.position.set(vx, vy, 0);
    voussoir.rotation.z = va - Math.PI / 2;
    portalGroup.add(voussoir);
  }

  // Crown crystal housing & levitating amethyst keystone
  const crownHolder = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.26, 6),
    pGoldTrim,
  );
  crownHolder.rotation.x = Math.PI;
  crownHolder.position.set(0, 3.36, 0);
  const keystone = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    pCrystalMat,
  );
  keystone.scale.set(0.85, 1.42, 0.85);
  keystone.position.set(0, 3.62, 0);
  portalGroup.add(crownHolder, keystone);

  // Layered magical starlight portal mirror & twin swirling rune rings
  const portalCenterY = 1.9;
  const vortexBack = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 28),
    new THREE.MeshBasicMaterial({
      color: '#1E3A8A',
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  vortexBack.position.set(0, portalCenterY, -0.02);
  vortexBack.scale.set(0.96, 1.32, 1);

  const vortexCore = new THREE.Mesh(
    new THREE.CircleGeometry(0.82, 28),
    new THREE.MeshBasicMaterial({
      color: '#67E8F9',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  vortexCore.position.set(0, portalCenterY, 0.01);
  vortexCore.scale.set(0.94, 1.28, 1);

  const vortexRingOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.036, 6, 28),
    new THREE.MeshBasicMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.9,
    }),
  );
  vortexRingOuter.position.set(0, portalCenterY, 0.02);
  vortexRingOuter.scale.set(0.92, 1.24, 1);

  const vortexRingInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.03, 6, 24),
    new THREE.MeshBasicMaterial({
      color: '#F3E8FF',
      transparent: true,
      opacity: 0.92,
    }),
  );
  vortexRingInner.position.set(0, portalCenterY, 0.04);
  vortexRingInner.scale.set(0.92, 1.22, 1);

  portalGroup.add(vortexBack, vortexCore, vortexRingOuter, vortexRingInner);

  const portalShards: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      i % 2 === 0 ? pRuneGlow : pCrystalMat,
    );
    portalGroup.add(shard);
    portalShards.push(shard);
  }

  parentGroup.add(portalGroup);
  lowerCircleColliders.push({ x: PORTAL_X, z: PORTAL_Z, radius: 1.48 });

  // ---------------------------------------------------------------------------
  // 5. GRACEFUL SOFT SAKURA TREE + 4-SEAT PICNIC BLANKET & FOOD TABLE ON HILLTOP
  // ---------------------------------------------------------------------------
  const sakuraX = HILL_PEAK_X - 2.0;
  const sakuraZ = HILL_PEAK_Z - 1.4;
  const sakuraY = getUpperTerrainHeightRaw(sakuraX, sakuraZ);
  const sakuraGroup = new THREE.Group();
  sakuraGroup.position.set(sakuraX, sakuraY - 0.05, sakuraZ);

  const barkMat = createToonMaterial('#6B4A3E');
  const sakuraDeepMat = createToonMaterial('#F185AF');
  const sakuraMidMat = createToonMaterial('#FFA8C8');
  const sakuraLightMat = createToonMaterial('#FFD2E3');
  const sakuraCreamMat = createToonMaterial('#FFF0F6');

  // Graceful S-curved sakura trunk & spreading curved branches
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.18, 0.9, 0.08),
    new THREE.Vector3(0.06, 1.9, -0.05),
    new THREE.Vector3(0.18, 2.75, 0.04),
  ]);
  sakuraGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 18, 0.34, 12, false), barkMat),
  );
  const rootCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.62, 0.55, 12),
    barkMat,
  );
  rootCollar.position.y = 0.22;
  sakuraGroup.add(rootCollar);
  for (let r = 0; r < 5; r++) {
    const ra = (r / 5) * Math.PI * 2 + 0.3;
    const root = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.13, 0.55, 5, 7),
      barkMat,
    );
    root.rotation.z = 1.02;
    root.rotation.y = ra;
    root.position.set(Math.cos(ra) * 0.52, 0.12, -Math.sin(ra) * 0.52);
    sakuraGroup.add(root);
  }

  const branchTargets: [number, number, number][] = [
    [-1.75, 3.25, 0.75],
    [1.85, 3.3, 0.65],
    [0.25, 3.45, -1.7],
    [-1.35, 3.15, -1.25],
    [1.15, 3.55, -0.95],
  ];
  for (const [bx, by, bz] of branchTargets) {
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 2.25, 0),
      new THREE.Vector3(bx * 0.52, 2.75, bz * 0.52),
      new THREE.Vector3(bx, by, bz),
    ]);
    sakuraGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(bCurve, 12, 0.13, 8, false), barkMat),
    );
  }

  // Soft, delicate, layered sakura blossom canopy (26 smooth high-seg puffs + petal clusters!)
  const canopyBaseGeo = new THREE.SphereGeometry(1, 20, 16);
  const blossomPuffs: [number, number, number, number, THREE.Material][] = [
    // Deep warm rose foundation clusters
    [0, 3.65, 0, 1.38, sakuraMidMat],
    [-1.65, 3.2, 0.75, 1.12, sakuraDeepMat],
    [1.75, 3.25, 0.65, 1.08, sakuraDeepMat],
    [0.25, 3.35, -1.65, 1.15, sakuraDeepMat],
    [-1.3, 3.18, -1.15, 1.05, sakuraDeepMat],
    [1.35, 3.22, -0.95, 1.02, sakuraDeepMat],
    [0.1, 3.15, 1.55, 1.08, sakuraDeepMat],
    // Airy overlapping mid-canopy puffs
    [-0.95, 3.85, 0.55, 1.05, sakuraMidMat],
    [0.98, 3.82, 0.42, 1.02, sakuraMidMat],
    [-0.55, 3.9, -0.78, 1.04, sakuraMidMat],
    [0.68, 3.88, -0.72, 0.98, sakuraMidMat],
    [-2.15, 2.95, 0.18, 0.78, sakuraMidMat],
    [2.2, 2.98, 0.08, 0.76, sakuraMidMat],
    [-0.75, 2.92, 1.48, 0.75, sakuraMidMat],
    [0.88, 2.95, 1.38, 0.74, sakuraMidMat],
    // Soft sunlit outer pastel blush clouds
    [-1.35, 4.18, 0.12, 0.85, sakuraLightMat],
    [1.25, 4.12, 0.05, 0.82, sakuraLightMat],
    [0.05, 4.35, -0.45, 0.92, sakuraLightMat],
    [-0.35, 4.22, 0.78, 0.84, sakuraLightMat],
    [0.52, 4.25, 0.65, 0.78, sakuraLightMat],
    // Delicate creamy-white flower crown highlights & drooping blossom tips
    [0.08, 4.78, 0.05, 0.74, sakuraCreamMat],
    [-0.75, 4.55, -0.15, 0.64, sakuraCreamMat],
    [0.72, 4.52, 0.18, 0.6, sakuraCreamMat],
    [-1.92, 3.45, 0.85, 0.58, sakuraLightMat],
    [1.92, 3.5, 0.62, 0.56, sakuraLightMat],
    [0.18, 3.68, -1.95, 0.62, sakuraLightMat],
  ];
  for (const [cx, cy, cz, cr, mat] of blossomPuffs) {
    const puff = new THREE.Mesh(canopyBaseGeo, mat);
    puff.scale.set(cr * 1.12, cr * 0.74, cr * 1.08);
    puff.position.set(cx, cy, cz);
    sakuraGroup.add(puff);
  }

  // Tiny 5-petal sakura blossom accents dotting the outer canopy silhouette
  const miniPetalParts: THREE.BufferGeometry[] = [];
  for (let p = 0; p < 5; p++) {
    const pa = (p / 5) * Math.PI * 2;
    const pt = new THREE.SphereGeometry(0.065, 6, 4);
    pt.scale(0.85, 0.3, 1.35);
    pt.translate(0, 0, 0.078);
    pt.rotateY(pa);
    miniPetalParts.push(pt);
  }
  const sakuraSprigGeo = mergeClean(miniPetalParts);
  const sprigInst = new THREE.InstancedMesh(
    sakuraSprigGeo,
    createToonMaterial('#FFF7FA'),
    32,
  );
  const dTmp = new THREE.Object3D();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2 + (i % 3) * 0.4;
    const rad = 1.15 + (i % 4) * 0.42;
    const sy = 2.85 + ((i * 7) % 5) * 0.42;
    dTmp.position.set(Math.cos(a) * rad, sy, Math.sin(a) * rad);
    dTmp.rotation.set(0.35, a, 0.2);
    dTmp.scale.setScalar(1.0 + (i % 3) * 0.25);
    dTmp.updateMatrix();
    sprigInst.setMatrixAt(i, dTmp.matrix);
  }
  sprigInst.instanceMatrix.needsUpdate = true;
  sakuraGroup.add(sprigInst);

  parentGroup.add(sakuraGroup);
  upperCircleColliders.push({ x: sakuraX, z: sakuraZ, radius: 0.85 });
  upperHarvestNodes.push({
    id: 'upper_sakura_tree',
    kind: 'tree',
    x: sakuraX,
    y: sakuraY,
    z: sakuraZ,
    radius: 0.85,
    plateau: 'upper',
    applyShake: (wx, wz) => {
      sakuraGroup.rotation.x = wx * 0.65;
      sakuraGroup.rotation.z = wz * 0.65;
    },
  });

  // COZY 4-SEAT PICNIC BLANKET & SMALL FOOD TABLE ("Thảm picnic 4 chỗ & bàn nhỏ")
  const picnicY = getUpperTerrainHeightRaw(PICNIC_X, PICNIC_Z);
  const picnicGroup = new THREE.Group();
  picnicGroup.position.set(PICNIC_X, picnicY, PICNIC_Z);

  // Cream & Pastel Strawberry Gingham Picnic Mat
  const matBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.72, 0.032, 2.72),
    createToonMaterial('#FFF6EA'),
  );
  matBase.position.y = 0.016;
  picnicGroup.add(matBase);

  const stripePinkMat = createToonMaterial('#F7A8B8');
  for (const offset of [-0.92, -0.31, 0.31, 0.92]) {
    const stripeH = new THREE.Mesh(
      new THREE.BoxGeometry(2.68, 0.036, 0.16),
      stripePinkMat,
    );
    stripeH.position.set(0, 0.018, offset);
    const stripeV = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.036, 2.68),
      stripePinkMat,
    );
    stripeV.position.set(offset, 0.018, 0);
    picnicGroup.add(stripeH, stripeV);
  }

  // 4 Color-matched Floor Cushions corresponding to the 4 Seat Buttons
  const cushionConfigs: [number, number, string][] = [
    [0, -0.94, '#F48C94'], // Chỗ 1 (North)
    [0.94, 0, '#F7BA4E'],  // Chỗ 2 (East)
    [0, 0.94, '#7DD3FC'],  // Chỗ 3 (South)
    [-0.94, 0, '#A78BFA'], // Chỗ 4 (West)
  ];
  for (const [cx, cz, col] of cushionConfigs) {
    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.35, 0.075, 14),
      createToonMaterial(col),
    );
    cushion.position.set(cx, 0.055, cz);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.02, 6, 16),
      createToonMaterial('#FFFDF8'),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(cx, 0.09, cz);
    picnicGroup.add(cushion, rim);
  }

  // Small Low Wooden Tea Table in Center
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.54, 0.065, 20),
    createToonMaterial('#D59B62'),
  );
  tableTop.position.y = 0.34;
  picnicGroup.add(tableTop);
  for (let l = 0; l < 4; l++) {
    const la = (l / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.036, 0.32, 8),
      uBridgeRailMat,
    );
    leg.position.set(Math.cos(la) * 0.36, 0.16, Math.sin(la) * 0.36);
    picnicGroup.add(leg);
  }

  // Cute Simple Picnic Food & Tea Set on Table
  const porcelainMat = createToonMaterial('#FFFDF8');
  const teaGlazeMat = createToonMaterial('#8BE0C4');
  const berryMat = createToonMaterial('#F25C6E');
  const cakeMat = createToonMaterial('#FDE68A');
  const creamMat = createToonMaterial('#FFF7ED');

  // Ceramic Teapot
  const teapotBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 12, 10),
    teaGlazeMat,
  );
  teapotBody.scale.set(1.05, 0.85, 1.05);
  teapotBody.position.set(-0.18, 0.45, -0.14);
  const teapotLid = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 6),
    porcelainMat,
  );
  teapotLid.position.set(-0.18, 0.55, -0.14);
  const teapotSpout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.028, 0.1, 6),
    teaGlazeMat,
  );
  teapotSpout.rotation.z = -0.8;
  teapotSpout.position.set(-0.08, 0.48, -0.14);
  picnicGroup.add(teapotBody, teapotLid, teapotSpout);

  // 4 Tiny Teacups facing each seat
  for (const [tx, tz] of [
    [0, -0.36],
    [0.36, 0],
    [0, 0.36],
    [-0.36, 0],
  ]) {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.032, 0.055, 10),
      porcelainMat,
    );
    cup.position.set(tx, 0.4, tz);
    const tea = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.01, 10),
      createToonMaterial('#A7F3D0'),
    );
    tea.position.set(tx, 0.425, tz);
    picnicGroup.add(cup, tea);
  }

  // Central Dessert Plate with Strawberry Shortcake & Pastries
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.18, 0.025, 16),
    porcelainMat,
  );
  plate.position.set(0.1, 0.385, 0.06);
  picnicGroup.add(plate);

  for (let k = 0; k < 3; k++) {
    const ka = (k / 3) * Math.PI * 2 + 0.3;
    const cx = 0.1 + Math.cos(ka) * 0.085;
    const cz = 0.06 + Math.sin(ka) * 0.085;
    const cake = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.065, 0.085),
      cakeMat,
    );
    cake.position.set(cx, 0.43, cz);
    cake.rotation.y = ka;
    const icing = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.02, 0.088),
      creamMat,
    );
    icing.position.set(cx, 0.465, cz);
    icing.rotation.y = ka;
    const berry = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 7, 5),
      berryMat,
    );
    berry.position.set(cx, 0.488, cz);
    picnicGroup.add(cake, icing, berry);
  }

  parentGroup.add(picnicGroup);
  upperCircleColliders.push({
    x: PICNIC_X,
    z: PICNIC_Z,
    radius: 0.56,
    jumpTopY: picnicY + 0.42,
  });

  // Fallen pink petals & gently drifting petals around Sakura Hilltop
  const fallenPetalCount = 48;
  const fallenGeo = new THREE.SphereGeometry(0.11, 6, 4);
  fallenGeo.scale(1.35, 0.18, 0.95);
  const fallenInst = new THREE.InstancedMesh(
    fallenGeo,
    createToonMaterial('#FFFFFF'),
    fallenPetalCount,
  );
  const petalPal = [
    new THREE.Color('#FFB7D5'),
    new THREE.Color('#FF94C2'),
    new THREE.Color('#FFE4F0'),
  ];
  for (let i = 0; i < fallenPetalCount; i++) {
    const a = rand() * Math.PI * 2;
    const rad = 1.2 + rand() * 5.2;
    const fx = sakuraX + Math.cos(a) * rad;
    const fz = sakuraZ + Math.sin(a) * rad;
    // Keep fallen petals cleanly off the center of the food table
    if (Math.hypot(fx - PICNIC_X, fz - PICNIC_Z) < 1.35) continue;
    const fy = getUpperTerrainHeightRaw(fx, fz);
    dTmp.position.set(fx, fy + 0.02, fz);
    dTmp.rotation.set(0, rand() * Math.PI * 2, 0);
    dTmp.scale.setScalar(0.85 + rand() * 0.55);
    dTmp.updateMatrix();
    fallenInst.setMatrixAt(i, dTmp.matrix);
    fallenInst.setColorAt(i, petalPal[i % petalPal.length]);
  }
  fallenInst.instanceMatrix.needsUpdate = true;
  if (fallenInst.instanceColor) fallenInst.instanceColor.needsUpdate = true;
  fallenInst.computeBoundingSphere();
  parentGroup.add(fallenInst);

  const driftCount = 26;
  const driftBase: [number, number, number, number][] = [];
  const driftInst = new THREE.InstancedMesh(
    fallenGeo,
    createToonMaterial('#FFB7D5'),
    driftCount,
  );
  for (let i = 0; i < driftCount; i++) {
    const a = (i / driftCount) * Math.PI * 2;
    const r = 1.0 + rand() * 4.4;
    driftBase.push([
      sakuraX + Math.cos(a) * r,
      sakuraY + 1.4 + rand() * 2.8,
      sakuraZ + Math.sin(a) * r,
      rand() * Math.PI * 2,
    ]);
  }
  parentGroup.add(driftInst);

  // ---------------------------------------------------------------------------
  // 5B. MONDSTADT-STYLE TOWN SQUARE, 9 SHOPS, QUEST BOARD & 2 DINING TABLES
  // ---------------------------------------------------------------------------
  const townPlaza = buildGenshinUpperTown(
    parentGroup,
    UPPER_PLATEAU_Y,
    upperCircleColliders,
    upperHarvestNodes,
  );

  // ---------------------------------------------------------------------------
  // 6. COHESIVE SHARED FLORA (TREES, ROCKS, BUSHES, FLOWERS, MUSHROOMS, GRASS)
  // ---------------------------------------------------------------------------
  const isBlockedForProp = (px: number, pz: number, clearTrail = 1.7) => {
    if (!isInsideUpperPlateau(px, pz, 1.9)) return true;
    if (getUpperStreamDistance(px, pz) < 2.45) return true;
    if (getHillTrailDistance(px, pz).dist < clearTrail) return true;
    if (distToSegment(px, pz, VINE_X, VINE_TOP_Z, VINE_X, VINE_EXIT_Z) < 2.0) {
      return true;
    }
    if (Math.hypot(px - sakuraX, pz - sakuraZ) < 3.6) return true;
    if (Math.hypot(px - PICNIC_X, pz - PICNIC_Z) < 2.75) return true;
    if (isInsideTownPlazaClearZone(px, pz)) return true;
    return false;
  };

  const uTrees: [number, number, number, boolean][] = [
    [-24.2, -19.5, 1.16, false],
    [-26.5, -29.5, 1.22, true],
    [-25.5, -40.5, 1.18, false],
    [-21.2, -50.8, 1.2, true],
    [-1.2, -57.2, 1.15, false],
    [10.8, -55.8, 1.22, true],
    [20.6, -49.2, 1.18, false],
    [29.8, -39.2, 1.16, false],
    [30.4, -28.0, 1.18, true],
    [29.2, -17.5, 1.1, false],
    [-16.2, -15.2, 1.12, true],
    [3.5, -45.8, 1.08, false],
    [-16.8, -27.5, 1.14, false],
    [20.8, -42.8, 1.15, true],
    [11.8, -45.5, 1.1, false],
  ];

  const uHeroBoulders: [number, number, number, number][] = [
    [-18.8, -44.2, 1.35, 0.6],
    [-17.2, -54.2, 1.28, 2.2],
    [-4.8, -56.2, 1.15, 1.1],
    [-21.5, -17.5, 1.12, 0.3],
    [30.2, -34.5, 1.12, 1.9],
    [24.5, -44.8, 1.08, 2.7],
  ];

  const uMedRocks: [number, number, number][] = [
    [-13.5, -40.2, 0.68],
    [-16.0, -47.5, 0.72],
    [-8.5, -43.5, 0.62],
    [-14.5, -24.5, 0.64],
    [-12.2, -14.8, 0.6],
    [-4.8, -14.2, 0.56],
    [9.0, -44.5, 0.66],
    [15.5, -48.2, 0.7],
    [30.0, -23.0, 0.62],
    [4.5, -54.0, 0.65],
    [-22.5, -35.5, 0.68],
    [-23.8, -24.5, 0.6],
  ];

  const uBushes: [number, number, number][] = [
    [-14.8, -16.5, 1.0],
    [-19.5, -23.0, 1.05],
    [-23.5, -34.0, 1.02],
    [-21.8, -45.0, 1.08],
    [-15.2, -56.5, 1.0],
    [-2.5, -53.2, 0.96],
    [8.2, -51.5, 1.05],
    [15.8, -44.5, 1.02],
    [24.2, -43.0, 0.98],
    [29.6, -21.0, 1.04],
    [27.4, -15.6, 0.96],
    [-7.2, -14.2, 0.92],
    [-12.5, -31.8, 0.94],
    [-4.2, -37.5, 0.9],
    [-7.8, -54.8, 0.95],
    [2.8, -42.5, 0.94],
  ];

  const uFlowers: [number, number, number][] = [];
  for (let i = 0; i < 240 && uFlowers.length < 95; i++) {
    const fx = (rand() - 0.5) * 58;
    const fz = -13.0 - rand() * 47.0;
    if (isBlockedForProp(fx, fz, 1.45)) continue;
    uFlowers.push([fx, fz, 0.88 + rand() * 0.42]);
  }

  const uGrassTufts: [number, number, number][] = [];
  for (let i = 0; i < 240 && uGrassTufts.length < 110; i++) {
    const gx = (rand() - 0.5) * 58;
    const gz = -13.0 - rand() * 47.0;
    if (isBlockedForProp(gx, gz, 1.2)) continue;
    uGrassTufts.push([gx, gz, 0.82 + rand() * 0.48]);
  }

  populateCohesiveIslandFlora(parentGroup, getUpperTerrainHeightRaw, upperCircleColliders, {
    trees: uTrees,
    heroBoulders: uHeroBoulders,
    medRocks: uMedRocks,
    bushes: uBushes,
    flowers: uFlowers,
    grassTufts: uGrassTufts,
    seededRandFn: rand,
    harvestNodes: upperHarvestNodes,
    plateau: 'upper',
    idPrefix: 'upper',
    skipMushroom: (mx, mz) =>
      getUpperStreamDistance(mx, mz) < 2.0 ||
      Math.hypot(mx - PICNIC_X, mz - PICNIC_Z) < 2.4,
  });

  // Tall wildflower spikes
  const spikeStem = new THREE.CylinderGeometry(0.018, 0.022, 0.44, 5);
  spikeStem.translate(0, 0.22, 0);
  const spikeBudParts: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 4; b++) {
    const bud = new THREE.SphereGeometry(0.06, 6, 5);
    bud.translate(
      Math.cos(b * 1.6) * 0.045,
      0.34 + b * 0.06,
      Math.sin(b * 1.6) * 0.045,
    );
    spikeBudParts.push(bud);
  }
  const spikeSpots: [number, number, number][] = [];
  for (let i = 0; i < 120 && spikeSpots.length < 44; i++) {
    const sx = (rand() - 0.5) * 56;
    const sz = -13.5 - rand() * 46.0;
    if (isBlockedForProp(sx, sz, 1.5)) continue;
    spikeSpots.push([sx, sz, 0.9 + rand() * 0.4]);
  }
  if (spikeSpots.length > 0) {
    const spikeStemInst = new THREE.InstancedMesh(
      spikeStem,
      createToonMaterial('#4B9A4C'),
      spikeSpots.length,
    );
    const spikeBloomInst = new THREE.InstancedMesh(
      mergeClean(spikeBudParts),
      createToonMaterial('#FFFFFF'),
      spikeSpots.length,
    );
    const spikePal = [
      new THREE.Color('#B794F4'),
      new THREE.Color('#F6AD55'),
      new THREE.Color('#F687B3'),
    ];
    spikeSpots.forEach(([sx, sz, ss], idx) => {
      const gy = getUpperTerrainHeightRaw(sx, sz);
      dTmp.position.set(sx, gy, sz);
      dTmp.rotation.set(0, idx * 1.2, 0);
      dTmp.scale.setScalar(ss);
      dTmp.updateMatrix();
      spikeStemInst.setMatrixAt(idx, dTmp.matrix);
      spikeBloomInst.setMatrixAt(idx, dTmp.matrix);
      spikeBloomInst.setColorAt(idx, spikePal[idx % spikePal.length]);
    });
    [spikeStemInst, spikeBloomInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      parentGroup.add(inst);
    });
  }

  // Aquatic reeds along upper stream
  const uReedParts: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2;
    const blade = new THREE.ConeGeometry(0.036, 0.56, 4);
    blade.translate(0, 0.28, 0);
    blade.rotateZ(0.24);
    blade.rotateY(ba);
    blade.translate(Math.cos(ba) * 0.04, 0, Math.sin(ba) * 0.04);
    uReedParts.push(blade);
  }
  const uReedCoords: [number, number][] = [];
  const uSedges: [number, number, number, number][] = [];
  const uDuckweeds: [number, number, number][] = [];
  const uTaros: [number, number, number][] = [];
  const uRiverPebbles: [number, number, number][] = [];

  for (let i = 0; i < 20; i++) {
    const rz = -39.5 + i * 1.4;
    if (Math.abs(rz + 23.0) < 2.2) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const cx = upperStreamCenterX(rz);
    const bankOff = rz < -32.0 ? 1.05 : 1.32;
    uReedCoords.push([cx + side * bankOff, rz]);
    uSedges.push([cx - side * (bankOff + 0.14), rz + 0.35, 0.9 + (i % 3) * 0.14, i * 1.2]);
    if (i % 3 === 0) {
      uTaros.push([cx + side * (bankOff - 0.22), rz - 0.25, 0.92 + (i % 2) * 0.18]);
    }
    if (i % 2 === 0 && rz < -13.0) {
      uDuckweeds.push([cx + side * (bankOff - 0.45), rz + 0.18, 0.85 + (i % 3) * 0.18]);
    }
    uRiverPebbles.push([cx + (i % 2 === 0 ? -0.45 : 0.48), rz + 0.2, 0.75 + (i % 3) * 0.25]);
  }

  const uReedInst = new THREE.InstancedMesh(
    mergeClean(uReedParts),
    createToonMaterial('#55AA52'),
    uReedCoords.length,
  );
  uReedCoords.forEach(([ax, az], idx) => {
    const gy = Math.min(getUpperTerrainHeightRaw(ax, az), getStreamSurfaceY(az) - 0.1);
    dTmp.position.set(ax, gy, az);
    dTmp.rotation.set(0, idx * 1.3, 0);
    dTmp.scale.setScalar(1.0);
    dTmp.updateMatrix();
    uReedInst.setMatrixAt(idx, dTmp.matrix);
  });
  uReedInst.instanceMatrix.needsUpdate = true;
  uReedInst.computeBoundingSphere();
  parentGroup.add(uReedInst);

  populateStreamAquaticFlora(
    parentGroup,
    getUpperTerrainHeightRaw,
    (_x, z) => getStreamSurfaceY(Math.min(z, -11.4)),
    {
      sedges: uSedges,
      duckweeds: uDuckweeds,
      waterTaros: uTaros,
      riverPebbles: uRiverPebbles,
    },
  );

  // Trail lanterns aligned strictly along the grassy roadside (1.75m outside dirt path, facing inward)
  const trailLanternSpecs: [number, number, number][] = [
    [0, 0.55, 1],
    [1, 0.5, -1],
    [2, 0.55, 1],
    [3, 0.55, -1],
  ];
  const lanternPoleGeo = new THREE.CylinderGeometry(0.06, 0.08, 1.35, 8);
  const lanternArmGeo = new THREE.BoxGeometry(0.36, 0.07, 0.07);
  const lanternBulbGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.22, 8);
  const lanternHoodGeo = new THREE.ConeGeometry(0.16, 0.12, 8);
  for (const [segIdx, t, side] of trailLanternSpecs) {
    const [ax, az] = HILL_TRAIL[segIdx];
    const [bx, bz] = HILL_TRAIL[segIdx + 1];
    const tx = bx - ax;
    const tz = bz - az;
    const segLen = Math.hypot(tx, tz) || 1;
    // Perpendicular unit vector pointing toward side
    const nx = (-tz / segLen) * side;
    const nz = (tx / segLen) * side;
    const trailX = THREE.MathUtils.lerp(ax, bx, t);
    const trailZ = THREE.MathUtils.lerp(az, bz, t);
    const lx = trailX + nx * 1.78;
    const lz = trailZ + nz * 1.78;
    const gy = getUpperTerrainHeightRaw(lx, lz);
    const lGroup = new THREE.Group();
    lGroup.position.set(lx, gy, lz);
    // Point lantern arm (+X local) strictly inward toward trail center
    lGroup.rotation.y = Math.atan2(-(trailZ - lz), trailX - lx);
    const pole = new THREE.Mesh(lanternPoleGeo, uBridgeRailMat);
    pole.position.y = 0.67;
    const arm = new THREE.Mesh(lanternArmGeo, uBridgeRailMat);
    arm.position.set(0.14, 1.28, 0);
    const lamp = new THREE.Mesh(lanternBulbGeo, uLanternMat);
    lamp.position.set(0.27, 1.12, 0);
    const hood = new THREE.Mesh(lanternHoodGeo, grottoStoneMat);
    hood.position.set(0.27, 1.25, 0);
    lGroup.add(pole, arm, lamp, hood);
    parentGroup.add(lGroup);
    upperCircleColliders.push({ x: lx, z: lz, radius: 0.32 });
  }

  // ---------------------------------------------------------------------------
  // 7. PERIMETER WOODEN SAFETY FENCES ALONG CLIFF RIMS
  // ---------------------------------------------------------------------------
  const makeRimPoints = (xs: number[], isSouth: boolean, inset = 0.72): [number, number][] =>
    xs.map((x) => [
      x,
      isSouth ? upperSouthEdgeZ(x) - inset : upperNorthEdgeZ(x) + inset,
    ]);

  buildWoodenFenceChain(
    parentGroup,
    makeRimPoints([-25.0, -22.2, -19.4, -16.6, -13.8, -11.0, -8.2, -5.8, -3.7], true),
    getUpperTerrainHeightRaw,
    upperCircleColliders,
  );
  // Split South-East rim fence cleanly around Grocery cottage & trellis (18.4, -15.4)
  buildWoodenFenceChain(
    parentGroup,
    makeRimPoints([2.9, 5.2, 7.8, 10.6, 13.4, 15.0], true),
    getUpperTerrainHeightRaw,
    upperCircleColliders,
  );
  buildWoodenFenceChain(
    parentGroup,
    makeRimPoints([22.2, 24.6, 26.8], true),
    getUpperTerrainHeightRaw,
    upperCircleColliders,
  );
  buildWoodenFenceChain(
    parentGroup,
    makeRimPoints([-20.5, -17.5, -14.5, -11.5, -8.5, -5.5, -2.5, 0.5, 3.5], false, 1.0),
    getUpperTerrainHeightRaw,
    upperCircleColliders,
  );
  buildWoodenFenceChain(
    parentGroup,
    [
      [29.2, -19.5],
      [30.5, -23.0],
      [31.0, -27.0],
      [31.1, -31.0],
      [31.0, -35.0],
      [30.3, -39.0],
    ],
    getUpperTerrainHeightRaw,
    upperCircleColliders,
  );
  buildWoodenFenceChain(
    parentGroup,
    [
      [-29.2, -19.5],
      [-30.5, -23.0],
      [-31.0, -27.0],
      [-31.1, -31.0],
      [-31.0, -35.0],
      [-30.3, -39.0],
    ],
    getUpperTerrainHeightRaw,
    upperCircleColliders,
  );

  return {
    upperCircleColliders,
    upperBoxColliders,
    upperHarvestNodes,
    diningSeats: townPlaza.diningSeats,
    tableCenters: townPlaza.tableCenters,
    questBoardAnchor: townPlaza.questBoardAnchor,
    questBoardRayTargets: townPlaza.questBoardRayTargets,
    update: (elapsed: number, playerY = 0) => {
      const onTown = playerY >= 5.5;
      const onLower = playerY < 8.5;
      const nearHill = playerY >= 10.5;
      const nearWaterfall = playerY >= 2.0;

      townPlaza.update(elapsed, onTown && playerY < 16.5);

      if (onLower) {
        keystone.position.y = 3.62 + Math.sin(elapsed * 2.2) * 0.07;
        keystone.rotation.y = elapsed * 0.9;
        vortexRingOuter.rotation.z = elapsed * 0.55;
        vortexRingInner.rotation.z = -elapsed * 0.85;
        const coreScale = 1 + Math.sin(elapsed * 2.6) * 0.04;
        vortexCore.scale.set(0.94 * coreScale, 1.28 * coreScale, 1);

        for (let i = 0; i < portalShards.length; i++) {
          const a = elapsed * 0.85 + (i / portalShards.length) * Math.PI * 2;
          portalShards[i].position.set(
            Math.cos(a) * 0.9,
            portalCenterY + Math.sin(a) * 1.15,
            Math.sin(elapsed * 1.6 + i) * 0.14,
          );
          portalShards[i].rotation.y = elapsed * 1.5 + i;
        }
      }

      if (nearWaterfall) {
        for (let i = 0; i < crestPuffs.length; i++) {
          const cs = 0.9 + Math.sin(elapsed * 4.2 + i * 1.1) * 0.14;
          crestPuffs[i].scale.set(1.25 * cs, 0.48 * cs, 0.95 * cs);
        }

        for (let i = 0; i < splashPuffs.length; i++) {
          const s = 0.88 + Math.sin(elapsed * 4.5 + i * 1.2) * 0.22;
          splashPuffs[i].scale.set(1.25 * s, 0.65 * s, 1.1 * s);
        }

        upperRockWakes.update(elapsed);
      }

      if (nearHill) {
        for (let i = 0; i < driftCount; i++) {
          const [bx, by, bz, ph] = driftBase[i];
          const fallCycle = ((elapsed * 0.42 + ph) % 3.2) / 3.2;
          dTmp.position.set(
            bx + Math.sin(elapsed * 1.1 + ph) * 0.65,
            by - fallCycle * 2.8,
            bz + Math.cos(elapsed * 0.9 + ph) * 0.55,
          );
          dTmp.rotation.set(
            elapsed * 1.4 + ph,
            elapsed * 1.1 + ph,
            Math.sin(elapsed * 2 + ph) * 0.4,
          );
          dTmp.scale.setScalar(0.9);
          dTmp.updateMatrix();
          driftInst.setMatrixAt(i, dTmp.matrix);
        }
        driftInst.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
