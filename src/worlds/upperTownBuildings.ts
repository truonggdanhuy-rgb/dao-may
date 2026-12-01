import * as THREE from 'three';
import {
  createLambertMaterial,
  createToonMaterial,
} from '../engine/materials';
import { CircleCollider, HarvestNodeHandle, mergeClean } from './islandFloraProps';
import type { PicnicSeatInfo } from './upperTownPlateau';
import { TOWN_SHOP_PLACEMENTS } from '../types/townSystem';

export interface QuestBoardAnchorInfo {
  x: number;
  y: number;
  z: number;
  groundX: number;
  groundZ: number;
}

export interface UpperTownPlazaResult {
  update: (elapsed: number, activeTownZone?: boolean) => void;
  diningSeats: PicnicSeatInfo[];
  tableCenters: { id: number; x: number; z: number; seatIds: number[] }[];
  questBoardAnchor: QuestBoardAnchorInfo;
  questBoardRayTargets: THREE.Object3D[];
}

export const TOWN_CENTER_X = 14.5;
export const TOWN_CENTER_Z = -26.8;
export const QUEST_BOARD_POS = { x: 9.6, z: -23.4, rotY: -0.45 };

export const TABLE_1_CENTER = { x: 9.8, z: -19.2 };
export const TABLE_2_CENTER = { x: 12.6, z: -18.0 };
export const BENCH_1_CENTER = { x: 14.5, z: -31.8 };
export const BENCH_2_CENTER = { x: 18.8, z: -26.8 };

export function isInsideTownPlazaClearZone(px: number, pz: number): boolean {
  if (Math.hypot(px - TOWN_CENTER_X, pz - TOWN_CENTER_Z) < 16.0) return true;
  if (px >= 0.8 && px <= 29.8 && pz <= -12.6 && pz >= -42.5) return true;
  return false;
}

class TownBatchBuilder {
  private buckets = new Map<
    string,
    {
      geos: THREE.BufferGeometry[];
      kind: 'toon' | 'lambert' | 'emissive';
      color: string;
      emissive?: string;
      emissiveIntensity?: number;
    }
  >();

  private m4 = new THREE.Matrix4();
  private pos = new THREE.Vector3();
  private quat = new THREE.Quaternion();
  private euler = new THREE.Euler();
  private scl = new THREE.Vector3();

  private pushGeo(
    key: string,
    kind: 'toon' | 'lambert' | 'emissive',
    color: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Matrix4,
    emissive?: string,
    emissiveIntensity?: number,
  ) {
    geo.applyMatrix4(mat);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = {
        geos: [],
        kind,
        color,
        emissive,
        emissiveIntensity,
      };
      this.buckets.set(key, bucket);
    }
    bucket.geos.push(geo);
  }

  private add(
    key: string,
    kind: 'toon' | 'lambert' | 'emissive',
    color: string,
    geo: THREE.BufferGeometry,
    parentMat: THREE.Matrix4 | null,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
    emissive?: string,
    emissiveIntensity?: number,
  ) {
    this.pos.set(x, y, z);
    this.euler.set(rx, ry, rz, 'YXZ');
    this.quat.setFromEuler(this.euler);
    this.scl.set(sx, sy, sz);
    this.m4.compose(this.pos, this.quat, this.scl);
    if (parentMat) this.m4.premultiply(parentMat);
    this.pushGeo(key, kind, color, geo, this.m4, emissive, emissiveIntensity);
  }

  public toon(
    color: string,
    geo: THREE.BufferGeometry,
    parentMat: THREE.Matrix4 | null,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    this.add(`toon:${color}`, 'toon', color, geo, parentMat, x, y, z, rx, ry, rz, sx, sy, sz);
  }

  public lambert(
    color: string,
    geo: THREE.BufferGeometry,
    parentMat: THREE.Matrix4 | null,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    this.add(`lambert:${color}`, 'lambert', color, geo, parentMat, x, y, z, rx, ry, rz, sx, sy, sz);
  }

  public emissive(
    color: string,
    emissiveHex: string,
    intensity: number,
    geo: THREE.BufferGeometry,
    parentMat: THREE.Matrix4 | null,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    const key = `emissive:${color}:${emissiveHex}:${intensity}`;
    this.add(
      key,
      'emissive',
      color,
      geo,
      parentMat,
      x,
      y,
      z,
      rx,
      ry,
      rz,
      sx,
      sy,
      sz,
      emissiveHex,
      intensity,
    );
  }

  public flush(parentGroup: THREE.Group) {
    this.buckets.forEach((b) => {
      if (b.geos.length === 0) return;
      const merged = mergeClean(b.geos);
      let mat: THREE.Material;
      if (b.kind === 'lambert') {
        mat = createLambertMaterial(b.color);
      } else if (b.kind === 'emissive') {
        mat = createToonMaterial(b.color, {
          emissive: b.emissive,
          emissiveIntensity: b.emissiveIntensity ?? 0.45,
        });
      } else {
        mat = createToonMaterial(b.color);
      }
      parentGroup.add(new THREE.Mesh(merged, mat));
    });
    this.buckets.clear();
  }
}

function makeMatrix(x: number, y: number, z: number, rotY = 0, scale = 1): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(scale, scale, scale));
  return m;
}

function localToWorldXZ(
  cx: number,
  cz: number,
  rotY: number,
  lx: number,
  lz: number,
): [number, number] {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return [cx + lx * cos + lz * sin, cz - lx * sin + lz * cos];
}

function addRotatedBoxColliders(
  colliders: CircleCollider[],
  cx: number,
  cz: number,
  rotY: number,
  width: number,
  depth: number,
  jumpTopY?: number,
) {
  const stepX = Math.max(1, Math.round(width / 1.25));
  const stepZ = Math.max(1, Math.round(depth / 1.25));
  const cellW = width / stepX;
  const cellD = depth / stepZ;
  const rad = Math.max(cellW, cellD) * 0.54;
  for (let ix = 0; ix < stepX; ix++) {
    const lx = -width * 0.5 + (ix + 0.5) * cellW;
    for (let iz = 0; iz < stepZ; iz++) {
      const lz = -depth * 0.5 + (iz + 0.5) * cellD;
      const [wx, wz] = localToWorldXZ(cx, cz, rotY, lx, lz);
      colliders.push(
        jumpTopY !== undefined
          ? { x: wx, z: wz, radius: rad, jumpTopY }
          : { x: wx, z: wz, radius: rad },
      );
    }
  }
}

function addLocalBoxCollider(
  colliders: CircleCollider[],
  cx: number,
  cz: number,
  rotY: number,
  lx: number,
  lz: number,
  width: number,
  depth: number,
  jumpTopY?: number,
) {
  const [wx, wz] = localToWorldXZ(cx, cz, rotY, lx, lz);
  addRotatedBoxColliders(colliders, wx, wz, rotY, width, depth, jumpTopY);
}

function createPitchedRoofPrism(width: number, height: number, depth: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createCobblePlazaApron(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Cleanly tucked inside the courtyard & shop perimeters so zero harsh cement slab juts onto the outer grass!
  const pts: [number, number][] = [
    [6.8, 16.0],
    [5.2, 18.2],
    [4.4, 21.8],
    [4.4, 25.2],
    [3.8, 28.0],
    [5.2, 34.4],
    [10.4, 38.2],
    [19.8, 38.0],
    [26.2, 32.4],
    [27.2, 24.8],
    [25.0, 18.4],
    [19.2, 14.8],
    [14.0, 15.6],
    [9.4, 15.6],
  ];
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

const FLOWER_BLOOM_COLORS = ['#FF7EA5', '#FDE047', '#A78BFA', '#67C8FF', '#FF9F68'];

/**
 * Botanical Flower Planter: sculpted rim + recessed dark soil + multi-blade grass/fern tufts +
 * trailing ivy vines + real 5-petal blossoms, tulip cups, and lavender spikes (ZERO clay blobs!).
 */
function addFlowerBox(
  batch: TownBatchBuilder,
  parentMat: THREE.Matrix4 | null,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  style: 'stone' | 'wood',
  seed: number,
  rotY = 0,
) {
  const localMat = makeMatrix(x, y, z, rotY, 1);
  if (parentMat) localMat.premultiply(parentMat);

  const frameColor = style === 'stone' ? '#A69F93' : '#8A5A3B';
  const rimColor = style === 'stone' ? '#D2CABC' : '#AA744C';
  const baseColor = style === 'stone' ? '#8D867B' : '#6E472D';

  // Stepped base molding + planter box + projecting lip + recessed soil (zero Z-fighting)
  batch.toon(baseColor, new THREE.BoxGeometry(w + 0.05, 0.06, d + 0.05), localMat, 0, 0.03, 0);
  batch.toon(frameColor, new THREE.BoxGeometry(w, h - 0.06, d), localMat, 0, 0.06 + (h - 0.06) * 0.5, 0);
  batch.toon(rimColor, new THREE.BoxGeometry(w + 0.08, 0.065, d + 0.08), localMat, 0, h + 0.015, 0);
  batch.lambert(
    '#5E3F2C',
    new THREE.BoxGeometry(Math.max(0.16, w - 0.12), 0.04, Math.max(0.14, d - 0.12)),
    localMat,
    0,
    h + 0.008,
    0,
  );

  const cols = Math.max(2, Math.round(w / 0.32));
  const rows = Math.max(1, Math.round(d / 0.34));
  const baseTop = h + 0.025;

  for (let ix = 0; ix < cols; ix++) {
    const fracX = cols === 1 ? 0 : ix / (cols - 1) - 0.5;
    const fx = fracX * w * 0.7;
    for (let iz = 0; iz < rows; iz++) {
      const fz = rows === 1 ? 0 : (iz / (rows - 1) - 0.5) * d * 0.36;
      const idx = seed + ix * 5 + iz * 7;

      // 1) Lush layered foliage cushion + crisp fern blades (natural shrub volume, never sticks in soil)
      const bushCol = idx % 2 === 0 ? '#4FA74D' : '#64BE5B';
      batch.toon(
        bushCol,
        new THREE.SphereGeometry(0.11, 7, 5),
        localMat,
        fx,
        baseTop + 0.05,
        fz,
        0,
        idx * 0.6,
        0,
        1.15,
        0.72,
        1.05,
      );
      for (let b = 0; b < 4; b++) {
        const ba = (b / 4) * Math.PI * 2 + idx * 0.5;
        const bladeH = 0.16 + (b % 2) * 0.05;
        batch.toon(
          b % 2 === 0 ? '#57B354' : '#73CE68',
          new THREE.ConeGeometry(0.028, bladeH, 4),
          localMat,
          fx + Math.cos(ba) * 0.065,
          baseTop + bladeH * 0.38,
          fz + Math.sin(ba) * 0.065,
          Math.sin(ba) * 0.52,
          ba,
          -Math.cos(ba) * 0.52,
        );
      }

      // 2) Varied-height blossoms tucked into the foliage (no stiff single-row lollipop sticks!)
      const bloomCol = FLOWER_BLOOM_COLORS[idx % FLOWER_BLOOM_COLORS.length];
      const stemH = 0.12 + ((idx % 3) * 0.045);
      const bx = fx + ((idx % 2 === 0 ? 1 : -1) * 0.035);
      const bz = fz + ((iz % 2 === 0 ? 1 : -1) * 0.025);
      batch.toon('#479448', new THREE.CylinderGeometry(0.01, 0.013, stemH, 5), localMat, bx, baseTop + stemH * 0.5 + 0.04, bz);
      const headY = baseTop + stemH + 0.05;
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + idx * 0.35;
        batch.toon(
          bloomCol,
          new THREE.SphereGeometry(0.034, 6, 4),
          localMat,
          bx + Math.cos(pa) * 0.04,
          headY,
          bz + Math.sin(pa) * 0.04,
          0,
          -pa,
          0,
          1.22,
          0.36,
          0.74,
        );
      }
      batch.toon('#FACC15', new THREE.SphereGeometry(0.024, 5, 4), localMat, bx, headY + 0.01, bz);
    }

    // Trailing leafy sprigs hanging cleanly OUTSIDE the front lip (zero box clipping!)
    if (ix % 2 === 0) {
      const lipFrontZ = d * 0.5 + 0.07;
      batch.toon(
        '#57B554',
        new THREE.SphereGeometry(0.055, 6, 5),
        localMat,
        fx,
        h - 0.01,
        lipFrontZ,
        0,
        0,
        0,
        1.1,
        0.8,
        0.75,
      );
      batch.toon(
        '#6CD165',
        new THREE.SphereGeometry(0.042, 6, 5),
        localMat,
        fx + 0.045,
        h - 0.065,
        lipFrontZ + 0.012,
        0,
        0,
        0,
        0.95,
        0.85,
        0.7,
      );
    }
  }
}

/**
 * Detailed 5-petal flower blossom helper used on trellises, hanging baskets & floral archways.
 */
function addFivePetalBlossom(
  batch: TownBatchBuilder,
  parentMat: THREE.Matrix4,
  x: number,
  y: number,
  z: number,
  petalColor: string,
  scale = 1,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const fm = makeMatrix(x, y, z, ry, scale);
  if (rx !== 0 || rz !== 0) {
    const tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz, 'YXZ'));
    fm.multiply(tilt);
  }
  fm.premultiply(parentMat);
  for (let p = 0; p < 5; p++) {
    const pa = (p / 5) * Math.PI * 2;
    batch.toon(
      petalColor,
      new THREE.SphereGeometry(0.036, 6, 4),
      fm,
      Math.cos(pa) * 0.042,
      0,
      Math.sin(pa) * 0.042,
      0,
      -pa,
      0,
      1.25,
      0.38,
      0.76,
    );
  }
  batch.toon('#FACC15', new THREE.SphereGeometry(0.025, 5, 4), fm, 0, 0.012, 0);
}

/**
 * Detailed Wrought-Iron Wall Hanging Flower Basket ("Giỏ hoa treo tường"):
 * scroll iron bracket + 3 hanging chains + woven wicker basket + trailing ivy + 5-petal flowers.
 */
function addHangingFlowerBasket(
  batch: TownBatchBuilder,
  parentMat: THREE.Matrix4,
  x: number,
  y: number,
  z: number,
  rotY: number,
  seed: number,
) {
  const m = makeMatrix(x, y, z, rotY, 1);
  m.premultiply(parentMat);
  const iron = '#3D424A';

  // Wrought-iron mounting backplate, horizontal arm & curved diagonal brace
  batch.toon(iron, new THREE.BoxGeometry(0.08, 0.42, 0.04), m, 0, 0.06, 0.025);
  batch.toon(iron, new THREE.BoxGeometry(0.045, 0.045, 0.48), m, 0, 0.24, 0.24);
  batch.toon(iron, new THREE.BoxGeometry(0.036, 0.34, 0.036), m, 0, 0.11, 0.14, 0.72, 0, 0);
  batch.toon(iron, new THREE.TorusGeometry(0.045, 0.012, 5, 10), m, 0, 0.19, 0.44, 0, Math.PI / 2, 0);

  // 3 slim iron suspension chains converging to hook
  const basketY = -0.18;
  const hookY = 0.18;
  const chainR = 0.21;
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2 + 0.3;
    const rx = Math.cos(a) * chainR;
    const rz = 0.44 + Math.sin(a) * chainR;
    const dx = -rx;
    const dy = hookY - basketY;
    const dz = 0.44 - rz;
    const len = Math.hypot(dx, dy, dz);
    const pitch = Math.atan2(dz, dy);
    const roll = -Math.atan2(dx, dy);
    batch.toon('#5E6570', new THREE.CylinderGeometry(0.008, 0.008, len, 5), m, rx * 0.5, (basketY + hookY) * 0.5, (0.44 + rz) * 0.5, pitch, 0, roll);
  }

  // Woven wicker basket bowl + braided rim + dark soil
  batch.toon('#A87143', new THREE.CylinderGeometry(0.24, 0.13, 0.2, 12), m, 0, basketY - 0.1, 0.44);
  batch.toon('#C68E5A', new THREE.TorusGeometry(0.24, 0.024, 6, 14), m, 0, basketY, 0.44, Math.PI / 2, 0, 0);
  batch.lambert('#5B3E2B', new THREE.CylinderGeometry(0.21, 0.21, 0.04, 10), m, 0, basketY - 0.005, 0.44);

  // Lush foliage cushion, fern blades, trailing ivy sprigs & crisp 5-petal blooms
  batch.toon('#4FA74D', new THREE.SphereGeometry(0.17, 7, 5), m, 0, basketY + 0.06, 0.44, 0, 0, 0, 1.2, 0.68, 1.2);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + seed * 0.6;
    const bx = Math.cos(a) * 0.15;
    const bz = 0.44 + Math.sin(a) * 0.15;
    batch.toon(i % 2 === 0 ? '#5EC059' : '#73CE68', new THREE.ConeGeometry(0.032, 0.17, 4), m, bx, basketY + 0.09, bz, Math.sin(a) * 0.55, a, -Math.cos(a) * 0.55);
    const bloomCol = FLOWER_BLOOM_COLORS[(seed + i) % FLOWER_BLOOM_COLORS.length];
    addFivePetalBlossom(batch, m, bx * 0.92, basketY + 0.15 + (i % 2) * 0.03, bz - (bz - 0.44) * 0.08, bloomCol, 0.88, Math.sin(a) * 0.28, a, -Math.cos(a) * 0.28);

    // Trailing ivy hanging down over the basket rim
    if (i % 2 === 0) {
      batch.toon('#54B352', new THREE.SphereGeometry(0.046, 6, 5), m, Math.cos(a) * 0.25, basketY - 0.05, 0.44 + Math.sin(a) * 0.25, 0, 0, 0, 0.9, 1.15, 0.9);
      batch.toon('#6BD064', new THREE.SphereGeometry(0.036, 5, 4), m, Math.cos(a) * 0.24, basketY - 0.14, 0.44 + Math.sin(a) * 0.24);
    }
  }
  addFivePetalBlossom(batch, m, 0, basketY + 0.19, 0.44, FLOWER_BLOOM_COLORS[seed % FLOWER_BLOOM_COLORS.length], 1.02);
}

/**
 * Detailed Grounded Climbing Trellis ("Giàn hoa cắm xuống đất dựa tường"):
 * planted inside a stone-edged ground soil box right against the exterior back wall,
 * with leaning oak lattice stakes, winding vines, crisp leaves & 5-petal flowers.
 */
function addGroundedBackTrellis(
  batch: TownBatchBuilder,
  parentMat: THREE.Matrix4,
  trelX: number,
  wallBackZ: number,
  seed: number,
) {
  const m = makeMatrix(trelX, 0, wallBackZ, 0, 1);
  m.premultiply(parentMat);
  const timber = '#6C4A33';
  const slat = '#8A5D3E';

  // Stone-bordered soil bed seated cleanly on ground (y = 0..0.24) flush against back plinth
  batch.toon('#9E9689', new THREE.BoxGeometry(1.06, 0.22, 0.34), m, 0, 0.11, -0.17);
  batch.toon('#BEB7A8', new THREE.BoxGeometry(1.12, 0.055, 0.4), m, 0, 0.23, -0.17);
  batch.lambert('#5B3E2B', new THREE.BoxGeometry(0.94, 0.04, 0.24), m, 0, 0.24, -0.17);

  // Leaning timber trellis legs planted directly into soil (y = 0.16) and resting against wall top (y = 2.15)
  const leanAngle = -0.055; // tilts base at -0.18 toward wall at -0.05
  for (const tx of [-0.38, 0, 0.38]) {
    batch.toon(timber, new THREE.BoxGeometry(0.055, 2.04, 0.05), m, tx, 1.16, -0.12, leanAngle, 0, 0);
  }
  // Arched crown beam & horizontal crossbars resting along the leaning frame
  batch.toon(timber, new THREE.BoxGeometry(0.96, 0.07, 0.06), m, 0, 2.18, -0.065, leanAngle, 0, 0);
  for (const ty of [0.56, 0.96, 1.36, 1.76]) {
    const tz = -0.15 + ((ty - 0.56) / 1.6) * 0.075;
    batch.toon(slat, new THREE.BoxGeometry(0.88, 0.04, 0.036), m, 0, ty, tz, leanAngle, 0, 0);
  }

  // Winding woody climbing vine stems emerging directly from the ground soil
  for (const [vx0, vx1, phase] of [
    [-0.24, 0.28, 0],
    [0.24, -0.22, 1.4],
  ]) {
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 7; s++) {
      const t = s / 7;
      const py = 0.24 + t * 1.88;
      const px = THREE.MathUtils.lerp(vx0, vx1, t) + Math.sin(t * Math.PI * 2.4 + phase) * 0.09;
      const pz = -0.17 + t * 0.095 - 0.02;
      pts.push(new THREE.Vector3(px, py, pz));
    }
    const vineGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.022, 6, false);
    batch.toon('#477E3D', vineGeo, m, 0, 0, 0);

    // Leaf clusters & 5-petal flowers blooming up the climbing vine
    for (let k = 1; k <= 5; k++) {
      const p = pts[k];
      const leafCol = (k + seed) % 2 === 0 ? '#57B354' : '#6FD165';
      for (const side of [-1, 1]) {
        batch.toon(
          leafCol,
          new THREE.ConeGeometry(0.038, 0.14, 4),
          m,
          p.x + side * 0.065,
          p.y + 0.02,
          p.z - 0.015,
          -0.45,
          side * 0.4,
          side * 0.65,
        );
      }
      if (k % 2 === 1 || k === 4) {
        const bCol = FLOWER_BLOOM_COLORS[(seed + k + Math.round(vx0 * 10 + 10)) % FLOWER_BLOOM_COLORS.length];
        addFivePetalBlossom(batch, m, p.x, p.y + 0.03, p.z - 0.04, bCol, 0.96, -Math.PI * 0.45, 0, 0);
      }
    }
  }
}

/**
 * Curved Octagonal Mondstadt Stone Garden Urn Planter (cohesive with circular fountain & benches!).
 */
function addRoundGardenUrnPlanter(
  batch: TownBatchBuilder,
  x: number,
  y: number,
  z: number,
  radius: number,
  seed: number,
) {
  const m = makeMatrix(x, y, z, seed * 0.4, 1);
  // Carved octagonal stone pedestal + wide bowl + overhanging rim + recessed dark soil
  batch.toon('#968E82', new THREE.CylinderGeometry(radius * 0.72, radius * 0.84, 0.12, 8), m, 0, 0.06, 0);
  batch.toon('#B8B0A2', new THREE.CylinderGeometry(radius, radius * 0.78, 0.24, 8), m, 0, 0.22, 0);
  batch.toon('#D6CEBF', new THREE.CylinderGeometry(radius * 1.09, radius * 1.05, 0.07, 8), m, 0, 0.36, 0);
  batch.lambert('#5B3E2B', new THREE.CylinderGeometry(radius * 0.9, radius * 0.9, 0.04, 8), m, 0, 0.355, 0);

  // Layered lush bush core + surrounding fern blades + colorful flower cluster
  batch.toon('#4BA349', new THREE.SphereGeometry(radius * 0.56, 8, 6), m, 0, 0.46, 0, 0, 0, 0, 1.08, 0.76, 1.08);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed * 0.3;
    const rOff = radius * 0.46;
    const bx = Math.cos(a) * rOff;
    const bz = Math.sin(a) * rOff;
    batch.toon(
      i % 2 === 0 ? '#5EC059' : '#73CE68',
      new THREE.SphereGeometry(radius * 0.32, 7, 5),
      m,
      bx,
      0.43,
      bz,
      0,
      a,
      0,
      1.1,
      0.72,
      1.1,
    );
    const bloomCol = FLOWER_BLOOM_COLORS[(seed + i) % FLOWER_BLOOM_COLORS.length];
    batch.toon(bloomCol, new THREE.SphereGeometry(0.055, 6, 5), m, bx * 0.95, 0.57 + (i % 2) * 0.05, bz * 0.95);
    batch.toon('#FDE047', new THREE.SphereGeometry(0.025, 5, 4), m, bx * 0.95, 0.61 + (i % 2) * 0.05, bz * 0.95);
  }
  batch.toon(
    FLOWER_BLOOM_COLORS[seed % FLOWER_BLOOM_COLORS.length],
    new THREE.SphereGeometry(0.065, 6, 5),
    m,
    0,
    0.69,
    0,
  );
}

/**
 * Detailed Recessed Mullioned Window: stone/wood sill + lintel pediment +
 * outer timber frame + warm 4-pane glass + cross mullions + louvered wooden shutters with iron hinges.
 */
function addDetailedWindow(
  batch: TownBatchBuilder,
  parentMat: THREE.Matrix4,
  wx: number,
  wy: number,
  wz: number,
  rotY: number,
  shutterColor: string,
  withFlowerBox = false,
  seed = 1,
) {
  const wm = makeMatrix(wx, wy, wz, rotY, 1);
  wm.premultiply(parentMat);
  const timber = '#6C4A33';
  const iron = '#3D424A';

  // 4-bar hollow timber frame (never overlaps glass!)
  batch.toon(timber, new THREE.BoxGeometry(0.86, 0.08, 0.06), wm, 0, 0.35, 0.03);
  batch.toon(timber, new THREE.BoxGeometry(0.86, 0.08, 0.06), wm, 0, -0.35, 0.03);
  batch.toon(timber, new THREE.BoxGeometry(0.08, 0.62, 0.06), wm, -0.39, 0, 0.03);
  batch.toon(timber, new THREE.BoxGeometry(0.08, 0.62, 0.06), wm, 0.39, 0, 0.03);

  // Projecting stone lintel & bottom sill ledge (clear of frame)
  batch.toon('#B9B1A3', new THREE.BoxGeometry(0.98, 0.09, 0.12), wm, 0, 0.435, 0.065);
  batch.toon('#C9C1B3', new THREE.BoxGeometry(0.98, 0.09, 0.14), wm, 0, -0.435, 0.075);

  // Recessed warm backlit glass inside hollow frame (zero Z-fighting with frame!)
  batch.emissive('#FFF1AE', '#FFD666', 0.44, new THREE.BoxGeometry(0.7, 0.62, 0.02), wm, 0, 0, 0.015);

  // Staggered cross mullions proud of glass (different Z depths so center cross never Z-fights)
  batch.toon(timber, new THREE.BoxGeometry(0.06, 0.62, 0.022), wm, 0, 0, 0.042);
  batch.toon(timber, new THREE.BoxGeometry(0.7, 0.06, 0.022), wm, 0, 0, 0.052);

  // Louvered shutters cleanly flanking outside frame (+0.04m side gap)
  for (const side of [-1, 1]) {
    const sx = side * 0.59;
    batch.toon(shutterColor, new THREE.BoxGeometry(0.24, 0.72, 0.036), wm, sx, 0, 0.025);
    for (const sy of [-0.2, -0.07, 0.07, 0.2]) {
      batch.toon('#5E3F2C', new THREE.BoxGeometry(0.15, 0.034, 0.016), wm, sx, sy, 0.052);
    }
    for (const hy of [-0.3, 0.3]) {
      batch.toon(iron, new THREE.BoxGeometry(0.15, 0.034, 0.018), wm, sx - side * 0.035, hy, 0.054);
    }
  }

  if (withFlowerBox) {
    addFlowerBox(batch, wm, 0, -0.49, 0.18, 0.84, 0.24, 0.18, 'wood', seed);
  }
}

/**
 * Detailed Stone-Arch Planked Wooden Door (placed cleanly on interior back walls):
 * individual stone arch voussoirs, keystone, vertical planked oak door, iron hinges & brass ring handle.
 */
function addDetailedArchDoor(
  batch: TownBatchBuilder,
  parentMat: THREE.Matrix4,
  dx: number,
  dy: number,
  dz: number,
  doorColor = '#7C4B2C',
) {
  const dm = makeMatrix(dx, dy, dz, 0, 1);
  dm.premultiply(parentMat);
  const iron = '#3D424A';

  // Stone threshold sill + vertical stone jambs
  batch.toon('#B9B1A3', new THREE.BoxGeometry(1.38, 0.1, 0.2), dm, 0, 0.05, 0.06);
  for (const side of [-1, 1]) {
    batch.toon('#9E9689', new THREE.BoxGeometry(0.16, 1.38, 0.14), dm, side * 0.56, 0.76, 0.04);
  }
  // Individually segmented stone arch voussoirs + proud keystone
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * 0.4 + (i / 4) * Math.PI * 0.8;
    const isKey = i === 2;
    batch.toon(
      isKey ? '#BEB7A8' : '#9E9689',
      new THREE.BoxGeometry(isKey ? 0.24 : 0.2, isKey ? 0.26 : 0.2, isKey ? 0.18 : 0.14),
      dm,
      Math.sin(a) * 0.56,
      1.42 + Math.cos(a) * 0.52,
      0.045,
      0,
      0,
      -a,
    );
  }

  // Planked oak door slab + vertical trim battens + iron strap hinges + brass ring
  batch.toon(doorColor, new THREE.BoxGeometry(0.94, 1.36, 0.08), dm, 0, 0.76, 0.04);
  batch.toon(doorColor, new THREE.CylinderGeometry(0.47, 0.47, 0.08, 12), dm, 0, 1.42, 0.04, Math.PI / 2, 0, 0);
  for (const px of [-0.28, 0, 0.28]) {
    batch.toon('#5E361E', new THREE.BoxGeometry(0.035, 1.34, 0.03), dm, px, 0.78, 0.085);
  }
  for (const hy of [0.46, 1.16]) {
    batch.toon(iron, new THREE.BoxGeometry(0.56, 0.055, 0.03), dm, -0.18, hy, 0.092);
  }
  batch.toon('#E8C15A', new THREE.TorusGeometry(0.06, 0.016, 6, 12), dm, 0.28, 0.84, 0.1);
}

function addWaterJar(
  batch: TownBatchBuilder,
  parentMat: THREE.Matrix4 | null,
  x: number,
  y: number,
  z: number,
  glazeColor: string,
  scale = 1,
) {
  const localMat = makeMatrix(x, y, z, 0, scale);
  if (parentMat) localMat.premultiply(parentMat);

  const jarPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.28, 0.2),
    new THREE.Vector2(0.27, 0.36),
    new THREE.Vector2(0.17, 0.48),
    new THREE.Vector2(0.21, 0.54),
    new THREE.Vector2(0.18, 0.55),
    new THREE.Vector2(0.15, 0.46),
  ];
  batch.toon(glazeColor, new THREE.LatheGeometry(jarPts, 12), localMat, 0, 0, 0);
  batch.lambert('#4FB6E4', new THREE.CylinderGeometry(0.15, 0.15, 0.03, 10), localMat, 0, 0.47, 0);
  batch.toon('#EAD3AC', new THREE.TorusGeometry(0.275, 0.018, 6, 14), localMat, 0, 0.3, 0, Math.PI / 2, 0, 0);
}

function addOakBarrel(
  batch: TownBatchBuilder,
  parentMat: THREE.Matrix4 | null,
  x: number,
  y: number,
  z: number,
  scale = 1,
) {
  const localMat = makeMatrix(x, y, z, 0, scale);
  if (parentMat) localMat.premultiply(parentMat);

  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.21, 0.01),
    new THREE.Vector2(0.26, 0.28),
    new THREE.Vector2(0.21, 0.56),
    new THREE.Vector2(0.001, 0.56),
  ];
  batch.toon('#9E6A42', new THREE.LatheGeometry(pts, 12), localMat, 0, 0, 0);
  for (const hy of [0.14, 0.42]) {
    batch.toon('#585E68', new THREE.TorusGeometry(0.242, 0.018, 6, 14), localMat, 0, hy, 0, Math.PI / 2, 0, 0);
  }
}

function addHandcart(
  batch: TownBatchBuilder,
  colliders: CircleCollider[],
  x: number,
  y: number,
  z: number,
  rotY: number,
  cargoKind: 'produce' | 'crates' | 'ore',
) {
  const m = makeMatrix(x, y, z, rotY, 1);

  batch.toon('#A66F45', new THREE.BoxGeometry(1.12, 0.08, 0.72), m, 0, 0.34, 0);
  for (const sz of [-0.33, 0.33]) {
    batch.toon('#8D5A36', new THREE.BoxGeometry(1.12, 0.24, 0.06), m, 0, 0.48, sz);
  }
  batch.toon('#8D5A36', new THREE.BoxGeometry(0.06, 0.24, 0.72), m, -0.53, 0.48, 0);
  batch.toon('#8D5A36', new THREE.BoxGeometry(0.06, 0.24, 0.72), m, 0.53, 0.48, 0);

  for (const hz of [-0.24, 0.24]) {
    batch.toon('#7A4C2C', new THREE.CylinderGeometry(0.032, 0.032, 0.68, 6), m, 0.82, 0.38, hz, 0, 0, -1.35);
    batch.toon('#7A4C2C', new THREE.CylinderGeometry(0.03, 0.03, 0.32, 6), m, 0.44, 0.16, hz);
  }

  for (const wz of [-0.41, 0.41]) {
    batch.toon('#5E646E', new THREE.TorusGeometry(0.25, 0.028, 6, 14), m, -0.18, 0.26, wz);
    batch.toon('#8C5935', new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), m, -0.18, 0.26, wz, Math.PI / 2, 0, 0);
    for (let s = 0; s < 4; s++) {
      batch.toon('#BA8254', new THREE.BoxGeometry(0.46, 0.025, 0.025), m, -0.18, 0.26, wz, 0, 0, (s / 4) * Math.PI);
    }
  }

  if (cargoKind === 'produce') {
    batch.toon('#C68D58', new THREE.BoxGeometry(0.44, 0.22, 0.46), m, -0.22, 0.48, 0);
    for (let a = 0; a < 5; a++) {
      batch.toon(
        a % 2 === 0 ? '#E8524A' : '#F49D37',
        new THREE.SphereGeometry(0.09, 7, 6),
        m,
        -0.3 + (a % 3) * 0.1,
        0.62,
        -0.1 + Math.floor(a / 3) * 0.16,
      );
    }
    batch.toon('#E6D6B8', new THREE.SphereGeometry(0.22, 8, 6), m, 0.24, 0.5, 0, 0, 0, 0, 1.15, 0.72, 1.1);
  } else if (cargoKind === 'crates') {
    batch.toon('#C8925A', new THREE.BoxGeometry(0.45, 0.28, 0.48), m, -0.2, 0.52, 0);
    batch.toon('#D87093', new THREE.CylinderGeometry(0.08, 0.08, 0.44, 8), m, 0.25, 0.46, -0.12, Math.PI / 2, 0, 0);
    batch.toon('#5EB8C4', new THREE.CylinderGeometry(0.08, 0.08, 0.44, 8), m, 0.25, 0.46, 0.12, Math.PI / 2, 0, 0);
  } else {
    batch.toon('#767C85', new THREE.DodecahedronGeometry(0.18, 0), m, -0.2, 0.48, -0.08);
    batch.toon('#9399A2', new THREE.DodecahedronGeometry(0.16, 0), m, 0.14, 0.48, 0.08);
    batch.toon('#60A5FA', new THREE.OctahedronGeometry(0.13, 0), m, 0.0, 0.56, -0.06);
  }

  colliders.push({ x, z, radius: 0.76, jumpTopY: y + 0.66 });
}

function addBicycle(
  batch: TownBatchBuilder,
  colliders: CircleCollider[],
  x: number,
  y: number,
  z: number,
  rotY: number,
  frameColor: string,
) {
  const m = makeMatrix(x, y, z, rotY, 1);

  for (const wx of [-0.42, 0.42]) {
    batch.toon('#3B4048', new THREE.TorusGeometry(0.24, 0.032, 6, 16), m, wx, 0.25, 0);
    batch.toon('#D6DCE5', new THREE.TorusGeometry(0.2, 0.014, 6, 14), m, wx, 0.25, 0);
    batch.toon('#94A3B8', new THREE.CylinderGeometry(0.035, 0.035, 0.06, 8), m, wx, 0.25, 0, Math.PI / 2, 0, 0);
  }

  const bar = (x0: number, y0: number, x1: number, y1: number, r = 0.022, col = frameColor) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx) - Math.PI / 2;
    batch.toon(col, new THREE.CylinderGeometry(r, r, len, 6), m, (x0 + x1) * 0.5, (y0 + y1) * 0.5, 0, 0, 0, angle);
  };
  bar(-0.42, 0.25, -0.04, 0.27);
  bar(-0.42, 0.25, -0.14, 0.58);
  bar(-0.04, 0.27, -0.17, 0.65);
  bar(-0.15, 0.58, 0.26, 0.58);
  bar(-0.04, 0.27, 0.26, 0.56);
  bar(0.42, 0.25, 0.24, 0.72);

  batch.toon('#7A482A', new THREE.BoxGeometry(0.18, 0.055, 0.11), m, -0.18, 0.69, 0);
  batch.toon('#CBD5E1', new THREE.CylinderGeometry(0.016, 0.016, 0.42, 6), m, 0.23, 0.74, 0, Math.PI / 2, 0, 0);
  for (const gz of [-0.2, 0.2]) {
    batch.toon('#7A482A', new THREE.CylinderGeometry(0.022, 0.022, 0.08, 6), m, 0.23, 0.74, gz, Math.PI / 2, 0, 0);
  }

  batch.toon('#C98D52', new THREE.BoxGeometry(0.17, 0.16, 0.22), m, 0.36, 0.62, 0);
  batch.toon('#63B55B', new THREE.ConeGeometry(0.055, 0.12, 4), m, 0.36, 0.74, 0);
  batch.toon('#FF7EA5', new THREE.SphereGeometry(0.042, 6, 5), m, 0.37, 0.79, 0.03);

  colliders.push({ x, z, radius: 0.54, jumpTopY: y + 0.7 });
}

function addStreetLamp(
  batch: TownBatchBuilder,
  colliders: CircleCollider[],
  x: number,
  y: number,
  z: number,
  rotY: number,
) {
  const m = makeMatrix(x, y, z, rotY, 1);
  batch.toon('#5E6570', new THREE.CylinderGeometry(0.13, 0.18, 0.42, 8), m, 0, 0.21, 0);
  batch.toon('#474D57', new THREE.CylinderGeometry(0.055, 0.075, 2.35, 8), m, 0, 1.38, 0);
  batch.toon('#474D57', new THREE.BoxGeometry(0.55, 0.06, 0.06), m, 0.24, 2.48, 0);
  batch.toon('#474D57', new THREE.CylinderGeometry(0.04, 0.14, 0.14, 6), m, 0.46, 2.38, 0);
  batch.emissive('#FFF2B2', '#FFD15C', 0.68, new THREE.CylinderGeometry(0.11, 0.085, 0.24, 6), m, 0.46, 2.21, 0);
  batch.toon('#474D57', new THREE.ConeGeometry(0.12, 0.08, 6), m, 0.46, 2.06, 0, Math.PI, 0, 0);
  colliders.push({ x, z, radius: 0.28 });
}

function addSittableBench(
  batch: TownBatchBuilder,
  seatsOut: PicnicSeatInfo[],
  seatIdsOut: number[],
  colliders: CircleCollider[],
  startSeatId: number,
  labelPrefix: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
) {
  const m = makeMatrix(x, y, z, rotY, 1);
  batch.toon('#B97E4B', new THREE.BoxGeometry(1.75, 0.08, 0.52), m, 0, 0.41, 0);
  batch.toon('#B97E4B', new THREE.BoxGeometry(1.75, 0.38, 0.07), m, 0, 0.74, -0.23, -0.12, 0, 0);
  for (const sx of [-0.72, 0.72]) {
    batch.toon('#525864', new THREE.BoxGeometry(0.09, 0.41, 0.46), m, sx, 0.2, 0);
    batch.toon('#525864', new THREE.BoxGeometry(0.08, 0.56, 0.08), m, sx, 0.64, -0.22);
  }
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const cushions: [number, string, string][] = [
    [-0.42, '#81B29A', `${labelPrefix} trái`],
    [0.42, '#F2CC8F', `${labelPrefix} phải`],
  ];
  cushions.forEach(([lx, col, lbl], idx) => {
    batch.toon(col, new THREE.BoxGeometry(0.56, 0.06, 0.4), m, lx, 0.48, 0.02);
    const id = startSeatId + idx;
    const wx = x + lx * cos;
    const wz = z - lx * sin;
    seatsOut.push({
      id,
      label: lbl,
      color: col,
      x: wx,
      y: y + 0.36,
      z: wz,
      yaw: rotY,
    });
    seatIdsOut.push(id);
  });

  const backX = x - Math.sin(rotY) * 0.24;
  const backZ = z - Math.cos(rotY) * 0.24;
  addRotatedBoxColliders(colliders, backX, backZ, rotY, 1.65, 0.28, y + 0.68);
}

/**
 * Helper to draw a wooden shop counter inside an open U-shaped pavilion
 * (registers compact collider + leaves room behind counter for future NPC!).
 */
function addInteriorCounter(
  batch: TownBatchBuilder,
  colliders: CircleCollider[],
  shopX: number,
  shopZ: number,
  rotY: number,
  m: THREE.Matrix4,
  lx: number,
  lz: number,
  cw: number,
  cd: number,
  bodyCol = '#9E683E',
  topCol = '#D29B64',
) {
  // Waist-height 0.70m counter so proportional NPCs stand clearly visible behind it
  batch.toon(bodyCol, new THREE.BoxGeometry(cw, 0.56, cd), m, lx, 0.355, lz);
  batch.toon(topCol, new THREE.BoxGeometry(cw + 0.1, 0.065, cd + 0.12), m, lx, 0.668, lz);
  batch.toon('#6E472B', new THREE.BoxGeometry(cw - 0.16, 0.4, 0.04), m, lx, 0.36, lz + cd * 0.5 + 0.01);
  addLocalBoxCollider(colliders, shopX, shopZ, rotY, lx, lz, cw, cd);
}

interface OpenPavilionOpts {
  w: number;
  d: number;
  h1: number; // Tall open ground floor clearance for NPCs & players (2.45..2.75m)
  h2: number; // Overhanging half-timber 2nd story
  roofH: number;
  roofColor: string;
  trimColor: string;
  wallColor?: string;
  floorColor?: string;
  plinthColor?: string;
  shutterColor?: string;
  awningColor?: string;
  awningStripe?: string;
  hasChimney?: boolean;
  hasDormer?: boolean;
  backDoorX?: number;
  omitRightWindow?: boolean;
  hasGroundTrellis?: boolean;
}

/**
 * Open-Front U-Shaped Mondstadt Shop Pavilion ("Nhà chữ U mở mặt tiền, cao rộng để NPC & người chơi bước vào"):
 * - NO front wall, NO closed front door! Wide open front framed by stone plinth piers, oak pillars & knee braces.
 * - Left, Back, and Right walls are solid with interior plank floor, ceiling beams, hanging lantern & back arched door.
 * - 2nd overhanging story, recessed shuttered windows, flower boxes, dormer, and pitched roof stay intact above.
 * - Zero coplanar faces anywhere -> zero architecture Z-fighting!
 */
function addOpenMondstadtPavilion(
  batch: TownBatchBuilder,
  colliders: CircleCollider[],
  cx: number,
  cy: number,
  cz: number,
  rotY: number,
  opts: OpenPavilionOpts,
): THREE.Matrix4 {
  const m = makeMatrix(cx, cy, cz, rotY, 1);
  const { w, d, h1, h2, roofH } = opts;
  const h = h1 + h2;
  const wallColor = opts.wallColor ?? '#F6ECD7';
  const floorColor = opts.floorColor ?? '#C79B6B';
  const plinthColor = opts.plinthColor ?? '#979084';
  const timber = '#6C4A33';
  const shutterColor = opts.shutterColor ?? opts.roofColor;
  const wallT = 0.24;

  const sideW = wallT;
  const sideX = w * 0.5 - sideW * 0.5;
  const backZ = -d * 0.5 + wallT * 0.5;
  const wainscotH = 0.5;
  const upperWallH = h1 - wainscotH;

  // 1. Walkable Interior Floor Deck strictly inside the U-walls (zero wall/plinth overlap!)
  batch.lambert(floorColor, new THREE.BoxGeometry(w - wallT * 2 - 0.06, 0.055, d - wallT - 0.06), m, 0, 0.048, wallT * 0.5);
  batch.lambert('#C9C1B3', new THREE.BoxGeometry(w - 0.54, 0.04, 0.6), m, 0, 0.03, d * 0.5 + 0.25);

  // 2. U-SHAPED 3 WALLS ONLY (Left, Back, Right — Front is 100% OPEN, zero corner overlap!)
  // Back wall plinth & plaster
  batch.toon(plinthColor, new THREE.BoxGeometry(w + 0.08, wainscotH, wallT + 0.08), m, 0, wainscotH * 0.5, backZ);
  batch.toon(wallColor, new THREE.BoxGeometry(w + 0.02, upperWallH, wallT), m, 0, wainscotH + upperWallH * 0.5, backZ);

  // Left & Right side walls spanning strictly between back wall front face and front stone pier back face
  const sideStartZ = -d * 0.5 + wallT;
  const sideEndZ = d * 0.5 - 0.27;
  const sideLen = Math.max(0.5, sideEndZ - sideStartZ);
  const sideCenterZ = (sideStartZ + sideEndZ) * 0.5;
  const sidePlinthH = 0.48; // 2cm step below back plinth & pier -> zero coplanar top/corner fight

  for (const sx of [-1, 1]) {
    batch.toon(plinthColor, new THREE.BoxGeometry(sideW + 0.06, sidePlinthH, sideLen), m, sx * sideX, sidePlinthH * 0.5, sideCenterZ);
    batch.toon(wallColor, new THREE.BoxGeometry(sideW, upperWallH, sideLen), m, sx * sideX, wainscotH + upperWallH * 0.5, sideCenterZ);
    // Front stone corner pier (4cm taller than side plinth) + oak pillar strictly between pier & lintel
    const pierX = sx * (w * 0.5 - 0.09);
    const pierZ = d * 0.5 - 0.08;
    const pierH = 0.54;
    const lintelH = 0.14;
    const colH = h1 - pierH - lintelH;
    batch.toon('#AEA79B', new THREE.BoxGeometry(0.38, pierH, 0.38), m, pierX, pierH * 0.5, pierZ);
    batch.toon(timber, new THREE.BoxGeometry(0.26, colH, 0.26), m, pierX, pierH + colH * 0.5, pierZ);
    // Diagonal wooden arch knee-braces supporting the open front header beam
    batch.toon(
      timber,
      new THREE.BoxGeometry(0.14, 0.62, 0.18),
      m,
      sx * (w * 0.5 - 0.38),
      h1 - 0.31,
      pierZ,
      0,
      0,
      sx * 0.72,
    );
  }

  // Front Timber Lintel Beam (y = h1 - 0.14 .. h1) + Interior Ceiling Beams & Hanging Lantern
  batch.toon(timber, new THREE.BoxGeometry(w + 0.18, 0.14, 0.28), m, 0, h1 - 0.07, d * 0.5 - 0.08);
  for (const bz of [-d * 0.2, d * 0.15]) {
    batch.toon(timber, new THREE.BoxGeometry(w - wallT * 2 - 0.04, 0.12, 0.16), m, 0, h1 - 0.08, bz);
  }
  batch.toon('#474D57', new THREE.CylinderGeometry(0.025, 0.025, 0.26, 6), m, 0, h1 - 0.18, 0.15);
  batch.toon('#474D57', new THREE.ConeGeometry(0.18, 0.1, 6), m, 0, h1 - 0.3, 0.15);
  batch.emissive('#FFF2B2', '#FFD15C', 0.72, new THREE.CylinderGeometry(0.12, 0.1, 0.2, 6), m, 0, h1 - 0.42, 0.15);

  if (opts.backDoorX !== undefined) {
    addDetailedArchDoor(batch, m, opts.backDoorX, 0.075, backZ + wallT * 0.5 + 0.01);
  }

  // 3. OVERHANGING HALF-TIMBER 2ND STORY (zero overlap between collars, plaster, and corner posts!)
  const w2 = w + 0.28;
  const d2 = d + 0.28;
  // Lower collar beam strictly spanning y = h1 .. h1 + 0.14
  batch.toon(timber, new THREE.BoxGeometry(w2 + 0.12, 0.14, d2 + 0.12), m, 0, h1 + 0.07, 0);
  for (let i = -1; i <= 1; i++) {
    batch.toon(timber, new THREE.BoxGeometry(0.14, 0.22, 0.24), m, i * (w * 0.34), h1 - 0.11, d * 0.5 + 0.06);
  }
  const upperBase = h1 + 0.14;
  const topCollarH = 0.1;
  const upperBodyH = h2 - 0.14 - topCollarH;
  batch.toon(wallColor, new THREE.BoxGeometry(w2, upperBodyH, d2), m, 0, upperBase + upperBodyH * 0.5, 0);

  // Corner & center timber posts strictly spanning upperBase .. h - topCollarH, proud +0.01m outside plaster
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      batch.toon(
        timber,
        new THREE.BoxGeometry(0.18, upperBodyH, 0.18),
        m,
        sx * (w2 * 0.5 - 0.01),
        upperBase + upperBodyH * 0.5,
        sz * (d2 * 0.5 - 0.01),
      );
    }
  }
  batch.toon(timber, new THREE.BoxGeometry(0.16, upperBodyH, 0.08), m, 0, upperBase + upperBodyH * 0.5, d2 * 0.5 + 0.03);
  batch.toon(timber, new THREE.BoxGeometry(0.16, upperBodyH, 0.08), m, 0, upperBase + upperBodyH * 0.5, -d2 * 0.5 - 0.03);
  batch.toon(timber, new THREE.BoxGeometry(w2 + 0.14, topCollarH, d2 + 0.14), m, 0, h - topCollarH * 0.5, 0);

  // 1st-Story Exterior Back Wall Details (half-timber studs split cleanly around window, shuttered flower-box window & climbing ivy trellis!)
  const backWin1Side = (opts.backDoorX ?? 0) >= 0 ? -1 : 1;
  const backWin1Y = wainscotH + upperWallH * 0.52;
  const backWin1LintTop = backWin1Y + 0.47;
  const backWin1BoxBot = backWin1Y - 0.57;
  for (const side of [-1, 1]) {
    const px = side * (w * 0.22);
    if (side === backWin1Side) {
      const botStubH = backWin1BoxBot - wainscotH;
      if (botStubH > 0.04) {
        batch.toon(timber, new THREE.BoxGeometry(0.14, botStubH, 0.06), m, px, wainscotH + botStubH * 0.5, -d * 0.5 - 0.02);
      }
      const topStubH = h1 - backWin1LintTop;
      if (topStubH > 0.04) {
        batch.toon(timber, new THREE.BoxGeometry(0.14, topStubH, 0.06), m, px, backWin1LintTop + topStubH * 0.5, -d * 0.5 - 0.02);
      }
    } else {
      batch.toon(timber, new THREE.BoxGeometry(0.14, upperWallH, 0.06), m, px, wainscotH + upperWallH * 0.5, -d * 0.5 - 0.02);
    }
  }
  addDetailedWindow(
    batch,
    m,
    backWin1Side * (w * 0.24),
    backWin1Y,
    -d * 0.5,
    Math.PI,
    shutterColor,
    true,
    Math.round(cx + 31),
  );
  // Opposite exterior back half: detailed Grounded Climbing Trellis (selected cottages) OR Hanging Flower Basket
  const trelX = -backWin1Side * (w * 0.24);
  if (opts.hasGroundTrellis) {
    addGroundedBackTrellis(batch, m, trelX, -d * 0.5, Math.round(cx + 19));
  } else {
    addHangingFlowerBasket(batch, m, trelX, 1.72, -d * 0.5 - 0.02, Math.PI, Math.round(cx + 19));
  }
  // Additional charming side hanging basket near back eaves when side has space
  if (!opts.omitRightWindow) {
    addHangingFlowerBasket(batch, m, w * 0.5 + 0.02, 1.82, -d * 0.18, Math.PI * 0.5, Math.round(cz + 23));
  }

  // 4. DETAILED RECESSED WINDOWS ON 2ND STORY FRONT, BACK (for hill view!) & SIDES
  const winY = upperBase + upperBodyH * 0.5;
  for (const wx of [-w2 * 0.28, w2 * 0.28]) {
    addDetailedWindow(batch, m, wx, winY, d2 * 0.5, 0, shutterColor, true, Math.round(cx + wx * 7));
  }
  const backWindows2 = opts.hasChimney ? [w2 * 0.24] : [-w2 * 0.26, w2 * 0.26];
  for (const wx of backWindows2) {
    addDetailedWindow(batch, m, wx, winY, -d2 * 0.5, Math.PI, shutterColor, true, Math.round(cz + wx * 5));
  }
  for (const sx of [-1, 1]) {
    if (sx > 0 && opts.omitRightWindow) continue;
    addDetailedWindow(batch, m, sx * (w2 * 0.5), winY, 0, sx * Math.PI * 0.5, shutterColor, false, Math.round(cz));
  }

  // 5. STEEP PITCHED ROOF WITH NON-COPLANAR BARGEBOARDS & GOLDEN FINIALS
  const roofW = w2 + 0.64;
  const roofD = d2 + 0.72;
  const roofGeo = createPitchedRoofPrism(roofD, roofH, roofW);
  roofGeo.rotateY(Math.PI / 2);
  batch.toon(opts.roofColor, roofGeo, m, 0, h, 0);
  batch.toon(opts.trimColor, new THREE.BoxGeometry(roofW + 0.14, 0.18, 0.24), m, 0, h + roofH + 0.02, 0);

  const slopeLen = Math.hypot(roofD * 0.5, roofH);
  const slopeAngle = Math.atan2(roofH, roofD * 0.5);
  for (const sx of [-1, 1]) {
    const gx = sx * (roofW * 0.5 + 0.06);
    batch.toon(timber, new THREE.BoxGeometry(0.12, 0.15, slopeLen + 0.1), m, gx, h + roofH * 0.5 + 0.02, roofD * 0.25, slopeAngle, 0, 0);
    batch.toon(timber, new THREE.BoxGeometry(0.12, 0.15, slopeLen + 0.1), m, gx, h + roofH * 0.5 + 0.02, -roofD * 0.25, -slopeAngle, 0, 0);
    batch.toon('#E8C15A', new THREE.ConeGeometry(0.11, 0.38, 6), m, gx, h + roofH + 0.2, 0);
  }

  if (opts.hasDormer !== false) {
    const dormY = h + roofH * 0.44;
    const dormZ = d2 * 0.26;
    batch.toon(wallColor, new THREE.BoxGeometry(1.02, 0.84, 0.96), m, 0, dormY, dormZ);
    const dormRoof = createPitchedRoofPrism(1.26, 0.56, 1.16);
    batch.toon(opts.roofColor, dormRoof, m, 0, dormY + 0.42, dormZ + 0.04);
    batch.toon(timber, new THREE.BoxGeometry(0.76, 0.07, 0.05), m, 0, dormY + 0.3, dormZ + 0.5);
    batch.toon(timber, new THREE.BoxGeometry(0.76, 0.07, 0.05), m, 0, dormY - 0.22, dormZ + 0.5);
    batch.toon(timber, new THREE.BoxGeometry(0.07, 0.46, 0.05), m, -0.34, dormY + 0.04, dormZ + 0.5);
    batch.toon(timber, new THREE.BoxGeometry(0.07, 0.46, 0.05), m, 0.34, dormY + 0.04, dormZ + 0.5);
    batch.emissive('#FFF1AE', '#FFD666', 0.44, new THREE.BoxGeometry(0.6, 0.46, 0.02), m, 0, dormY + 0.04, dormZ + 0.49);
    batch.toon(timber, new THREE.BoxGeometry(0.05, 0.46, 0.022), m, 0, dormY + 0.04, dormZ + 0.514);
    batch.toon(timber, new THREE.BoxGeometry(0.6, 0.05, 0.022), m, 0, dormY + 0.04, dormZ + 0.524);
  }

  if (opts.hasChimney) {
    batch.toon('#8E8A82', new THREE.BoxGeometry(0.64, roofH + 0.95, 0.64), m, -w2 * 0.34, h + (roofH + 0.95) * 0.42, -d2 * 0.22);
    batch.toon('#6E6A63', new THREE.BoxGeometry(0.78, 0.16, 0.78), m, -w2 * 0.34, h + roofH + 0.88, -d2 * 0.22);
  }

  if (opts.awningColor) {
    const awW = Math.min(w - 0.4, 3.6);
    const awB = opts.awningStripe ?? '#FFF8EA';
    const strips = 5;
    const sw = awW / strips;
    for (let s = 0; s < strips; s++) {
      batch.toon(
        s % 2 === 0 ? opts.awningColor : awB,
        new THREE.BoxGeometry(sw, 0.08, 1.04),
        m,
        -awW * 0.5 + (s + 0.5) * sw,
        h1 - 0.14,
        d * 0.5 + 0.44,
        0.26,
        0,
        0,
      );
    }
    for (const px of [-awW * 0.42, awW * 0.42]) {
      batch.toon(timber, new THREE.CylinderGeometry(0.036, 0.036, 0.72, 6), m, px, h1 - 0.36, d * 0.5 + 0.32, -0.78, 0, 0);
    }
  }

  // 6. U-SHAPED WALL COLLIDERS ONLY (Left, Back, Right + 2 front piers) -> Interior is WALKABLE!
  addLocalBoxCollider(colliders, cx, cz, rotY, -sideX, 0, 0.38, d + 0.1);
  addLocalBoxCollider(colliders, cx, cz, rotY, sideX, 0, 0.38, d + 0.1);
  addLocalBoxCollider(colliders, cx, cz, rotY, 0, backZ, w + 0.1, 0.4);
  for (const sx of [-1, 1]) {
    const [px, pz] = localToWorldXZ(cx, cz, rotY, sx * (w * 0.5 - 0.08), d * 0.5 - 0.06);
    colliders.push({ x: px, z: pz, radius: 0.24 });
  }

  return m;
}

export function buildGenshinUpperTown(
  parentGroup: THREE.Group,
  upperPlateauY: number,
  upperCircleColliders: CircleCollider[],
  upperHarvestNodes?: HarvestNodeHandle[],
): UpperTownPlazaResult {
  const batch = new TownBatchBuilder();
  const y0 = upperPlateauY;

  // ---------------------------------------------------------------------------
  // 1. ZERO-FLICKER MONDSTADT COBBLESTONE PLAZA & OPEN PROMENADE
  // ---------------------------------------------------------------------------
  batch.lambert('#BFB7A8', createCobblePlazaApron(), null, 0, y0 - 0.1, 0);
  batch.lambert('#D3CBB9', new THREE.CylinderGeometry(5.6, 5.75, 0.14, 32), null, TOWN_CENTER_X, y0 - 0.002, TOWN_CENTER_Z);
  batch.lambert('#B3AA9C', new THREE.CylinderGeometry(3.8, 3.9, 0.14, 24), null, TOWN_CENTER_X, y0 + 0.018, TOWN_CENTER_Z);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    batch.lambert(
      '#DCD4C3',
      new THREE.BoxGeometry(0.32, 0.024, 1.65),
      null,
      TOWN_CENTER_X + Math.sin(a) * 4.7,
      y0 + 0.072,
      TOWN_CENTER_Z + Math.cos(a) * 4.7,
      0,
      a,
      0,
    );
  }

  // Smooth natural cobblestone stepping paths connecting Vine Climb -> Floral Archway & Bridge -> Fence Entrance
  const southArchWalkway: [number, number, number, string][] = [
    [2.5, -13.6, 0.58, '#CEC6B6'],
    [3.8, -14.1, 0.62, '#D8D0C0'],
    [5.1, -14.6, 0.58, '#C6BEAE'],
    [6.4, -15.2, 0.64, '#D6CEBE'],
    [7.8, -15.8, 0.7, '#CFC7B7'],
    [9.2, -16.6, 0.64, '#D5CDBD'],
  ];
  const westBridgeWalkway: [number, number, number, string][] = [
    [-2.0, -23.0, 0.56, '#D4CCBC'],
    [-0.7, -23.1, 0.62, '#C8C0B0'],
    [0.7, -23.25, 0.64, '#D6CEBE'],
    [2.1, -23.4, 0.62, '#CBC3B3'],
    [3.6, -23.5, 0.66, '#D3CBB9'],
  ];
  for (const [sx, sz, sr, col] of [...southArchWalkway, ...westBridgeWalkway]) {
    batch.lambert(col, new THREE.CylinderGeometry(sr, sr * 1.06, 0.055, 8), null, sx, y0 + 0.02, sz, 0, sx * 0.7, 0);
  }
  // Small mossy edge pebbles softening both stone pathways into grass
  for (const [px, pz, pr] of [
    [3.2, -14.5, 0.16],
    [4.6, -13.8, 0.18],
    [5.8, -15.6, 0.15],
    [-1.2, -22.4, 0.16],
    [0.2, -23.9, 0.17],
    [1.6, -22.6, 0.15],
  ] as [number, number, number][]) {
    batch.lambert('#B8B0A0', new THREE.CylinderGeometry(pr, pr * 1.15, 0.04, 6), null, px, y0 + 0.015, pz, 0, px, 0);
  }

  // ---------------------------------------------------------------------------
  // 1B. TWO DISTINCT TOWN ENTRANCES:
  //     (A) SOUTH VINE APPROACH: Detailed Climbing Flower Vine Archway ("Cổng Hoa Leo")
  //     (B) WEST BRIDGE APPROACH: Cozy Timber Garden Fence Corridor ("Hàng Rào Lối Vào Cầu")
  // ---------------------------------------------------------------------------
  // (A) Floral Vine Archway centered cleanly over (8.0, -15.9)
  {
    const archM = makeMatrix(8.0, y0, -15.9, 2.15, 1);
    const halfSpan = 1.45;
    const timber = '#6C4A33';
    for (const sx of [-1, 1]) {
      const px = sx * halfSpan;
      // Stone plinth & timber post
      batch.toon('#9E9689', new THREE.BoxGeometry(0.42, 0.44, 0.42), archM, px, 0.22, 0);
      batch.toon('#C6BEB0', new THREE.BoxGeometry(0.48, 0.07, 0.48), archM, px, 0.45, 0);
      batch.toon(timber, new THREE.CylinderGeometry(0.11, 0.13, 2.25, 10), archM, px, 1.56, 0);
      // Small stone border & flowering tuft beside pillar base
      batch.toon('#57B354', new THREE.SphereGeometry(0.16, 6, 5), archM, px - sx * 0.28, 0.1, 0.12, 0, 0, 0, 1.1, 0.7, 1.0);
      addFivePetalBlossom(batch, archM, px - sx * 0.28, 0.2, 0.14, sx < 0 ? '#FF85A9' : '#7DD3FC', 0.9);
      const [colX, colZ] = localToWorldXZ(8.0, -15.9, 2.15, px, 0);
      upperCircleColliders.push({ x: colX, z: colZ, radius: 0.34 });
    }

    // Smooth curved overhead wooden arch rib + outer decorative arch + knee braces
    const archCurvePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const ax = THREE.MathUtils.lerp(-halfSpan, halfSpan, t);
      const ay = 2.6 + Math.sin(t * Math.PI) * 0.68;
      archCurvePts.push(new THREE.Vector3(ax, ay, 0));
    }
    const archCurve = new THREE.CatmullRomCurve3(archCurvePts);
    batch.toon(timber, new THREE.TubeGeometry(archCurve, 20, 0.095, 8, false), archM, 0, 0, 0);

    for (const sx of [-1, 1]) {
      batch.toon(timber, new THREE.BoxGeometry(0.09, 0.56, 0.09), archM, sx * (halfSpan - 0.24), 2.42, 0, 0, 0, sx * 0.75);
    }

    // Center hanging warm lantern beneath arch crest
    batch.toon('#474D57', new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6), archM, 0, 3.12, 0);
    batch.toon('#474D57', new THREE.ConeGeometry(0.13, 0.08, 6), archM, 0, 2.98, 0);
    batch.emissive('#FFF2B2', '#FFD15C', 0.74, new THREE.CylinderGeometry(0.095, 0.08, 0.17, 6), archM, 0, 2.86, 0);

    // Twisting woody climbing vines wrapping up both posts & draping across arch crown
    for (const side of [-1, 1]) {
      const vinePts: THREE.Vector3[] = [];
      for (let s = 0; s <= 14; s++) {
        const t = s / 14;
        const vy = 0.28 + t * 2.38;
        const a = t * Math.PI * 3.2 + (side > 0 ? 0.5 : 0);
        const vx = side * halfSpan + Math.cos(a) * 0.145;
        const vz = Math.sin(a) * 0.145;
        vinePts.push(new THREE.Vector3(vx, vy, vz));
      }
      batch.toon('#467E3C', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vinePts), 22, 0.032, 6, false), archM, 0, 0, 0);

      for (let k = 1; k <= 6; k++) {
        const p = vinePts[k * 2];
        const lCol = k % 2 === 0 ? '#57B354' : '#73CE68';
        for (const ls of [-1, 1]) {
          batch.toon(lCol, new THREE.ConeGeometry(0.042, 0.16, 4), archM, p.x + ls * 0.06, p.y, p.z + (k % 2 === 0 ? 0.04 : -0.04), 0.4 * ls, k, ls * 0.72);
        }
        const bCol = FLOWER_BLOOM_COLORS[(k + (side > 0 ? 2 : 0)) % FLOWER_BLOOM_COLORS.length];
        addFivePetalBlossom(batch, archM, p.x + (p.x > 0 ? 0.05 : -0.05), p.y + 0.03, p.z > 0 ? p.z + 0.06 : p.z - 0.06, bCol, 1.04, p.z > 0 ? Math.PI * 0.42 : -Math.PI * 0.42, 0, 0);
      }
    }

    // Lush overhead vine garland & clustered detailed 5-petal blossoms along the arch curve
    const topVinePts = archCurvePts.map((pt, idx) =>
      new THREE.Vector3(pt.x, pt.y + Math.sin(idx * 1.1) * 0.08, Math.cos(idx * 1.1) * 0.11),
    );
    batch.toon('#467E3C', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topVinePts), 24, 0.034, 6, false), archM, 0, 0, 0);
    for (let i = 1; i < topVinePts.length - 1; i++) {
      const pt = topVinePts[i];
      batch.toon(i % 2 === 0 ? '#57B354' : '#6ED165', new THREE.ConeGeometry(0.046, 0.17, 4), archM, pt.x, pt.y + 0.05, pt.z + 0.05, 0.6, i * 0.8, 0.4);
      batch.toon(i % 2 === 0 ? '#6ED165' : '#57B354', new THREE.ConeGeometry(0.042, 0.15, 4), archM, pt.x, pt.y + 0.04, pt.z - 0.05, -0.6, i * 0.8, -0.4);
      if (i % 2 === 1) {
        const bCol = FLOWER_BLOOM_COLORS[i % FLOWER_BLOOM_COLORS.length];
        addFivePetalBlossom(batch, archM, pt.x, pt.y + 0.09, pt.z + 0.08, bCol, 1.08, 0.55, 0, 0);
        addFivePetalBlossom(batch, archM, pt.x + 0.06, pt.y + 0.06, pt.z - 0.08, FLOWER_BLOOM_COLORS[(i + 2) % FLOWER_BLOOM_COLORS.length], 0.96, -0.55, 0, 0);
      }
    }
  }

  // (B) West Bridge Low Wooden Entrance Guide Fence Corridor ("Hàng Rào Lối Vào Cầu", 3.1m wide open corridor)
  {
    const fenceRailMatColor = '#A56F42';
    const fencePostMatColor = '#8E5B34';
    const capColor = '#EAD09B';
    const addBridgeGuideRail = (
      posts: [number, number][],
      lanternFirstPost: boolean,
    ) => {
      for (let i = 0; i < posts.length; i++) {
        const [px, pz] = posts[i];
        const isFirst = lanternFirstPost && i === 0;
        const postH = isFirst ? 1.02 : 0.78;
        batch.toon(fencePostMatColor, new THREE.CylinderGeometry(0.072, 0.085, postH, 8), null, px, y0 + postH * 0.5, pz);
        if (isFirst) {
          batch.emissive('#FFE89C', '#FFCA4B', 0.62, new THREE.SphereGeometry(0.105, 10, 8), null, px, y0 + postH + 0.07, pz);
          // Cozy floral tuft at entrance post foot
          batch.toon('#57B354', new THREE.SphereGeometry(0.14, 6, 5), null, px - 0.18, y0 + 0.08, pz + (pz < -23 ? -0.18 : 0.18), 0, 0, 0, 1.1, 0.7, 1.1);
        } else {
          batch.toon(capColor, new THREE.SphereGeometry(0.086, 8, 6), null, px, y0 + postH + 0.03, pz);
        }
        upperCircleColliders.push({ x: px, z: pz, radius: 0.2, jumpTopY: y0 + postH + 0.04 });

        if (i < posts.length - 1) {
          const [nx, nz] = posts[i + 1];
          const mx = (px + nx) * 0.5;
          const mz = (pz + nz) * 0.5;
          const len = Math.hypot(nx - px, nz - pz);
          const ang = Math.atan2(nx - px, nz - pz);
          for (const ry of [0.3, 0.58]) {
            batch.toon(fenceRailMatColor, new THREE.BoxGeometry(0.06, 0.068, len), null, mx, y0 + ry, mz, 0, ang, 0);
          }
          const midX = mx;
          const midZ = mz;
          upperCircleColliders.push({ x: midX, z: midZ, radius: 0.18, jumpTopY: y0 + 0.72 });
        }
      }
    };

    // Leaves HILL_TRAIL (-2.0, -23.0 -> 0.4, -28.8) 100% open while framing the bridge-to-plaza walkway!
    addBridgeGuideRail(
      [
        [-0.25, -24.85],
        [0.85, -24.85],
        [1.9, -24.85],
      ],
      true,
    );
    addBridgeGuideRail(
      [
        [-0.65, -21.75],
        [0.5, -21.75],
        [1.65, -21.75],
        [2.8, -21.75],
      ],
      true,
    );
  }

  // ---------------------------------------------------------------------------
  // 2. MONDSTADT FOUNTAIN WITH HOLLOW CARVED STONE BASINS (ZERO WATER Z-FIGHTING!)
  // ---------------------------------------------------------------------------
  batch.toon('#C6BEB0', new THREE.CylinderGeometry(2.15, 2.35, 0.24, 16), null, TOWN_CENTER_X, y0 + 0.14, TOWN_CENTER_Z);
  // Hollow Lower Basin Profile (rim at y0 + 0.68, recessed pool floor at y0 + 0.36)
  const lowerBasinPts = [
    new THREE.Vector2(0.001, 0.24),
    new THREE.Vector2(1.96, 0.24),
    new THREE.Vector2(1.9, 0.68),
    new THREE.Vector2(1.66, 0.68),
    new THREE.Vector2(1.64, 0.36),
    new THREE.Vector2(0.001, 0.36),
  ];
  batch.toon('#DCD5C7', new THREE.LatheGeometry(lowerBasinPts, 18), null, TOWN_CENTER_X, y0, TOWN_CENTER_Z);
  batch.lambert('#4BB6E6', new THREE.CylinderGeometry(1.66, 1.66, 0.05, 22), null, TOWN_CENTER_X, y0 + 0.585, TOWN_CENTER_Z);

  batch.toon('#CFC7B8', new THREE.CylinderGeometry(0.4, 0.54, 1.12, 10), null, TOWN_CENTER_X, y0 + 0.9, TOWN_CENTER_Z);
  // Hollow Upper Basin Profile (rim at y0 + 1.64, recessed floor at y0 + 1.44)
  const upperBasinPts = [
    new THREE.Vector2(0.001, 1.38),
    new THREE.Vector2(0.46, 1.38),
    new THREE.Vector2(0.96, 1.64),
    new THREE.Vector2(0.76, 1.64),
    new THREE.Vector2(0.72, 1.46),
    new THREE.Vector2(0.001, 1.46),
  ];
  batch.toon('#DCD5C7', new THREE.LatheGeometry(upperBasinPts, 16), null, TOWN_CENTER_X, y0, TOWN_CENTER_Z);
  batch.lambert('#67D4F5', new THREE.CylinderGeometry(0.76, 0.76, 0.04, 18), null, TOWN_CENTER_X, y0 + 1.56, TOWN_CENTER_Z);

  batch.toon('#CFC7B8', new THREE.CylinderGeometry(0.22, 0.32, 0.72, 10), null, TOWN_CENTER_X, y0 + 1.92, TOWN_CENTER_Z);
  batch.toon('#E6C367', new THREE.TorusGeometry(0.26, 0.04, 6, 14), null, TOWN_CENTER_X, y0 + 2.26, TOWN_CENTER_Z, Math.PI / 2, 0, 0);
  upperCircleColliders.push({ x: TOWN_CENTER_X, z: TOWN_CENTER_Z, radius: 2.32 });

  const fountainCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    createToonMaterial('#7DD3FC', { emissive: '#38BDF8', emissiveIntensity: 0.48 }),
  );
  fountainCrystal.scale.set(0.85, 1.35, 0.85);
  fountainCrystal.position.set(TOWN_CENTER_X, y0 + 2.7, TOWN_CENTER_Z);
  parentGroup.add(fountainCrystal);

  const fountainRippleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.78, 0.96, 24),
    new THREE.MeshBasicMaterial({
      color: '#E0F7FF',
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  fountainRippleRing.rotation.x = -Math.PI / 2;
  fountainRippleRing.position.set(TOWN_CENTER_X, y0 + 0.625, TOWN_CENTER_Z);
  parentGroup.add(fountainRippleRing);

  // 4 Fountain Surround Octagonal Mondstadt Garden Urn Planters (zero boxy blobs!)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fx = TOWN_CENTER_X + Math.cos(a) * 3.18;
    const fz = TOWN_CENTER_Z + Math.sin(a) * 3.18;
    addRoundGardenUrnPlanter(batch, fx, y0 + 0.04, fz, 0.52, i * 3 + 1);
    upperCircleColliders.push({ x: fx, z: fz, radius: 0.56, jumpTopY: y0 + 0.64 });
  }

  // ---------------------------------------------------------------------------
  // 3. DOUBLE-SIDED QUEST BOARD ("Bảng nhiệm vụ") AT (9.6, -23.4) FACING SSW
  // ---------------------------------------------------------------------------
  const qbMat = makeMatrix(QUEST_BOARD_POS.x, y0 + 0.03, QUEST_BOARD_POS.z, QUEST_BOARD_POS.rotY, 1);
  batch.toon('#9E9689', new THREE.BoxGeometry(1.88, 0.24, 0.54), qbMat, 0, 0.12, 0);
  for (const sx of [-0.78, 0.78]) {
    batch.toon('#6E4930', new THREE.BoxGeometry(0.14, 1.98, 0.14), qbMat, sx, 1.12, 0);
  }
  batch.toon('#8A5A3B', new THREE.BoxGeometry(1.56, 1.12, 0.12), qbMat, 0, 1.32, 0);
  batch.lambert('#C89E6E', new THREE.BoxGeometry(1.38, 0.94, 0.15), qbMat, 0, 1.32, 0);
  const notes: [number, number, number, string][] = [
    [-0.42, 1.48, 0.08, '#E05252'],
    [0.02, 1.44, -0.06, '#EAB308'],
    [0.44, 1.5, 0.04, '#3B82F6'],
    [-0.22, 1.08, -0.05, '#10B981'],
    [0.28, 1.1, 0.09, '#E05252'],
  ];
  for (const side of [1, -1]) {
    for (const [nx, ny, nrot, sealCol] of notes) {
      batch.lambert('#FAF0D7', new THREE.BoxGeometry(0.32, 0.36, 0.025), qbMat, nx, ny, side * 0.086, 0, 0, nrot * side);
      batch.toon(sealCol, new THREE.CylinderGeometry(0.034, 0.034, 0.025, 8), qbMat, nx, ny + 0.13, side * 0.102, Math.PI / 2, 0, 0);
    }
  }
  const qbRoof = createPitchedRoofPrism(0.78, 0.44, 2.02);
  qbRoof.rotateY(Math.PI / 2);
  batch.toon('#3F6E82', qbRoof, qbMat, 0, 2.02, 0);
  batch.toon('#E8C15A', new THREE.OctahedronGeometry(0.12, 0), qbMat, 0, 2.52, 0);
  batch.toon('#474D57', new THREE.BoxGeometry(0.35, 0.05, 0.05), qbMat, 0.96, 1.92, 0);
  batch.emissive('#FFF1AE', '#FFD15C', 0.65, new THREE.CylinderGeometry(0.08, 0.065, 0.18, 6), qbMat, 1.1, 1.78, 0);
  addOakBarrel(batch, qbMat, -1.24, 0, 0.06, 0.88);
  addFlowerBox(batch, qbMat, 0, 0, 0.44, 1.32, 0.32, 0.26, 'wood', 7);
  addRotatedBoxColliders(upperCircleColliders, QUEST_BOARD_POS.x, QUEST_BOARD_POS.z, QUEST_BOARD_POS.rotY, 1.95, 0.72);

  const questBoardHitBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 2.55, 0.85),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  questBoardHitBox.position.set(QUEST_BOARD_POS.x, y0 + 1.28, QUEST_BOARD_POS.z);
  questBoardHitBox.rotation.y = QUEST_BOARD_POS.rotY;
  parentGroup.add(questBoardHitBox);

  // ---------------------------------------------------------------------------
  // 4. OPEN-FRONT U-SHAPED MONDSTADT TOWN — 9 WALK-IN SHOPS READY FOR NPCs!
  // ---------------------------------------------------------------------------

  // [1] TÒA THỊ CHÍNH (Town Hall — Open Grand Civic Hall, Side Wings & Proud Clock Belfry Spire)
  {
    const { x, z, rotY } = TOWN_SHOP_PLACEMENTS.mayor;
    const m = addOpenMondstadtPavilion(batch, upperCircleColliders, x, y0, z, rotY, {
      w: 5.8,
      d: 4.0,
      h1: 2.75,
      h2: 1.45,
      roofH: 1.85,
      roofColor: '#366886',
      trimColor: '#E5BC5B',
      hasDormer: false,
      backDoorX: 0,
    });
    batch.lambert('#B84248', new THREE.BoxGeometry(1.75, 0.02, 2.75), m, 0, 0.082, 0.55);
    batch.lambert('#F3C95E', new THREE.BoxGeometry(1.45, 0.024, 2.65), m, 0, 0.084, 0.55);
    addInteriorCounter(batch, upperCircleColliders, x, z, rotY, m, 0, -0.45, 2.1, 0.65, '#7A4C2C', '#D9A76A');
    batch.lambert('#FAF0D7', new THREE.BoxGeometry(0.42, 0.04, 0.3), m, -0.35, 0.72, -0.45, 0, 0.15, 0);
    batch.toon('#E5B84B', new THREE.CylinderGeometry(0.08, 0.1, 0.24, 8), m, 0.55, 0.82, -0.45);
    for (const sx of [-2.35, 2.35]) {
      batch.toon('#7A4C2C', new THREE.BoxGeometry(0.48, 1.85, 1.45), m, sx, 0.98, -0.5);
      addLocalBoxCollider(upperCircleColliders, x, z, rotY, sx, -0.5, 0.5, 1.45);
    }

    // Left & Right Civic Side Wings (plinth top y=0.38, plaster starts y=0.38, roof starts y=3.08 -> ZERO Z-fighting!)
    for (const wx of [-4.05, 4.05]) {
      batch.toon('#979084', new THREE.BoxGeometry(2.0, 0.38, 2.95), m, wx, 0.19, -0.2);
      batch.toon('#F6ECD7', new THREE.BoxGeometry(1.88, 2.7, 2.82), m, wx, 1.73, -0.2);
      const wingRoof = createPitchedRoofPrism(3.2, 1.2, 2.08);
      wingRoof.rotateY(Math.PI / 2);
      batch.toon('#2C5873', wingRoof, m, wx, 3.08, -0.2);
      addDetailedWindow(batch, m, wx, 1.78, 1.21, 0, '#2C5873', true, Math.round(wx + 20));
      addDetailedWindow(batch, m, wx, 1.82, -1.61, Math.PI, '#2C5873', true, Math.round(wx + 40));
      addLocalBoxCollider(upperCircleColliders, x, z, rotY, wx, -0.2, 2.0, 2.95);
    }

    // Tall Central Clock Belfry Tower + Proud Protruding Golden Clock Face
    const towerBase = 2.75 + 1.45;
    batch.toon('#F6ECD7', new THREE.BoxGeometry(2.15, 2.45, 2.15), m, 0, towerBase + 1.15, -0.1);
    batch.toon('#6C4A33', new THREE.BoxGeometry(2.3, 0.16, 2.3), m, 0, towerBase + 2.35, -0.1);
    batch.toon('#264F69', new THREE.ConeGeometry(1.74, 2.2, 4), m, 0, towerBase + 3.48, -0.1, 0, Math.PI / 4, 0);
    batch.toon('#E8C15A', new THREE.SphereGeometry(0.15, 8, 6), m, 0, towerBase + 4.62, -0.1);
    batch.toon('#E8C15A', new THREE.ConeGeometry(0.08, 0.45, 6), m, 0, towerBase + 4.9, -0.1);
    batch.toon('#E5B84B', new THREE.CylinderGeometry(0.7, 0.7, 0.12, 18), m, 0, towerBase + 1.35, 1.04, Math.PI / 2, 0, 0);
    batch.lambert('#FFF9EA', new THREE.CylinderGeometry(0.57, 0.57, 0.08, 18), m, 0, towerBase + 1.35, 1.1, Math.PI / 2, 0, 0);
    batch.toon('#3B2A1E', new THREE.BoxGeometry(0.06, 0.36, 0.04), m, 0, towerBase + 1.49, 1.16);
    batch.toon('#3B2A1E', new THREE.BoxGeometry(0.26, 0.05, 0.04), m, 0.11, towerBase + 1.35, 1.16);

    // Grand Front Portico Columns & Proud Hanging Blue-Gold Banners at z = 2.30 (zero wall intersection!)
    for (const bx of [-1.85, 1.85]) {
      batch.toon('#D6CEBD', new THREE.CylinderGeometry(0.15, 0.18, 2.65, 8), m, bx, 1.32, 2.25);
      addLocalBoxCollider(upperCircleColliders, x, z, rotY, bx, 2.25, 0.36, 0.36);
    }
    for (const bx of [-2.76, 2.76]) {
      batch.toon('#6C4A33', new THREE.BoxGeometry(0.06, 0.06, 0.24), m, bx, 3.48, 2.22);
      batch.toon('#6C4A33', new THREE.BoxGeometry(0.56, 0.06, 0.06), m, bx, 3.48, 2.3);
      batch.toon('#2B6CB0', new THREE.BoxGeometry(0.46, 1.48, 0.04), m, bx, 2.7, 2.3);
      batch.toon('#F6C953', new THREE.BoxGeometry(0.3, 0.22, 0.04), m, bx, 2.68, 2.34);
    }
    addFlowerBox(batch, m, -3.65, 0, 1.95, 1.25, 0.44, 0.32, 'stone', 1);
    addFlowerBox(batch, m, 3.65, 0, 1.95, 1.25, 0.44, 0.32, 'stone', 2);
  }

  // [2] XƯỞNG CHẾ TẠO BẢN VẼ (Open Blueprint & Crafting Workshop)
  {
    const { x, z, rotY } = TOWN_SHOP_PLACEMENTS.blueprint;
    const m = addOpenMondstadtPavilion(batch, upperCircleColliders, x, y0, z, rotY, {
      w: 4.8,
      d: 3.5,
      h1: 2.48,
      h2: 1.22,
      roofH: 1.48,
      roofColor: '#437C73',
      trimColor: '#E3B75E',
      awningColor: '#4E9489',
      hasChimney: true,
      backDoorX: -1.35,
    });
    // Blueprint Serving Counter in front of Milo (0.55, -0.95) + Drafting Table Left
    addInteriorCounter(batch, upperCircleColliders, x, z, rotY, m, 0.45, -0.35, 1.85, 0.65, '#7A4C2C', '#C48A52');
    batch.lambert('#2F74B5', new THREE.BoxGeometry(1.12, 0.04, 0.56), m, 0.45, 0.72, -0.35, 0.06, 0, 0);
    batch.lambert('#E0F2FE', new THREE.BoxGeometry(0.7, 0.05, 0.06), m, 0.45, 0.75, -0.35, 0.06, 0.25, 0);
    batch.toon('#9E683E', new THREE.BoxGeometry(1.05, 0.72, 0.62), m, -1.45, 0.42, 0.48);
    addLocalBoxCollider(upperCircleColliders, x, z, rotY, -1.45, 0.48, 1.05, 0.62);
    batch.toon('#B9814C', new THREE.CylinderGeometry(0.28, 0.22, 0.48, 10), m, 1.55, 0.3, 0.72);
    for (let s = 0; s < 3; s++) {
      batch.toon('#EFF6FF', new THREE.CylinderGeometry(0.05, 0.05, 0.62, 8), m, 1.46 + s * 0.09, 0.58, 0.72, 0.14 * (s - 1), 0, (s - 1) * 0.18);
    }
    addLocalBoxCollider(upperCircleColliders, x, z, rotY, 1.55, 0.72, 0.56, 0.56);
    batch.toon('#E5B84B', new THREE.CylinderGeometry(0.06, 0.08, 0.72, 8), m, 0, 5.28, 0);
    batch.toon('#E5B84B', new THREE.TorusGeometry(0.32, 0.04, 6, 14), m, 0, 5.65, 0);
    batch.toon('#7DD3FC', new THREE.OctahedronGeometry(0.12, 0), m, 0, 5.65, 0);
    batch.toon('#8A5A3B', new THREE.BoxGeometry(1.24, 0.62, 0.08), m, 0, 2.78, 2.02);
    batch.lambert('#3B82C4', new THREE.BoxGeometry(1.02, 0.46, 0.05), m, 0, 2.78, 2.06);
    batch.toon('#FBBF24', new THREE.TorusGeometry(0.14, 0.035, 6, 10), m, 0.26, 2.78, 2.1);
  }

  // [3] XƯỞNG RÈN (Detailed Blacksmith Forge — Brick Arch Furnace, Leather Bellows, Sculpted Anvil, Tool Rack & Quench Tub)
  const forgeSpec = TOWN_SHOP_PLACEMENTS.blacksmith;
  const forgeX = forgeSpec.x;
  const forgeZ = forgeSpec.z;
  let hearthEmberMesh: THREE.Mesh;
  let hearthFlameMesh: THREE.Mesh;
  const forgeSmokePuffs: THREE.Mesh[] = [];
  {
    const rotY = forgeSpec.rotY;
    const m = addOpenMondstadtPavilion(batch, upperCircleColliders, forgeX, y0, forgeZ, rotY, {
      w: 4.8,
      d: 3.5,
      h1: 2.52,
      h2: 1.18,
      roofH: 1.44,
      roofColor: '#A14635',
      trimColor: '#4F555E',
      wallColor: '#EADEC7',
      plinthColor: '#787C82',
      hasChimney: false,
      backDoorX: 0.7,
    });

    // 1) Multi-tier Stone & Brick Blast Furnace tucked neatly in Left-Back Corner (-1.5, -0.95)
    // Stepped stone foundation hearth pad + dark hearth apron
    batch.toon('#767A82', new THREE.BoxGeometry(1.48, 0.16, 1.38), m, -1.5, 0.155, -0.92);
    batch.toon('#5E626A', new THREE.BoxGeometry(1.28, 1.88, 1.16), m, -1.5, 1.16, -0.96);
    // Iron corner reinforcement straps around furnace body
    for (const fy of [0.68, 1.48, 1.98]) {
      batch.toon('#3A3F47', new THREE.BoxGeometry(1.34, 0.08, 1.22), m, -1.5, fy, -0.96);
    }
    // Red terracotta brick firebox arch & recessed dark firebox facing +Z
    batch.toon('#9E4230', new THREE.BoxGeometry(0.96, 0.92, 0.18), m, -1.5, 0.68, -0.36);
    batch.toon('#231E1D', new THREE.BoxGeometry(0.66, 0.62, 0.16), m, -1.5, 0.56, -0.32);
    // Brick arch voussoir cap stones across firebox opening
    for (let v = -2; v <= 2; v++) {
      const a = v * 0.28;
      batch.toon(
        v === 0 ? '#C45B44' : '#B24C37',
        new THREE.BoxGeometry(0.18, 0.14, 0.2),
        m,
        -1.5 + Math.sin(a) * 0.34,
        0.86 + Math.cos(a) * 0.14,
        -0.31,
        0,
        0,
        -a,
      );
    }
    // Iron firebox grate bars & projecting stone hearth sill with tongs resting
    for (const gx of [-1.72, -1.58, -1.42, -1.28]) {
      batch.toon('#3A3F47', new THREE.CylinderGeometry(0.018, 0.018, 0.44, 6), m, gx, 0.46, -0.25);
    }
    batch.toon('#8D939C', new THREE.BoxGeometry(0.98, 0.12, 0.36), m, -1.5, 0.25, -0.22);

    // Flared iron smoke hood above furnace leading out to exterior brick-trimmed chimney
    batch.toon('#474D56', new THREE.CylinderGeometry(0.42, 0.68, 0.52, 4), m, -1.5, 2.28, -0.96, 0, Math.PI / 4, 0);
    batch.toon('#6C7078', new THREE.BoxGeometry(0.96, 3.38, 0.96), m, -2.55, 3.38, -0.95);
    // Chimney terracotta collar + stone cap + twin terracotta flue pots
    batch.toon('#9E4230', new THREE.BoxGeometry(1.06, 0.28, 1.06), m, -2.55, 4.92, -0.95);
    batch.toon('#454950', new THREE.BoxGeometry(1.16, 0.16, 1.16), m, -2.55, 5.14, -0.95);
    for (const cz of [-1.14, -0.76]) {
      batch.toon('#B2513B', new THREE.CylinderGeometry(0.15, 0.18, 0.34, 8), m, -2.55, 5.36, cz);
    }

    // Mounted Oak & Leather Bellows beside furnace feeding air nozzle into firebox
    batch.toon('#7A4D2E', new THREE.BoxGeometry(0.44, 0.36, 0.52), m, -0.68, 0.44, -1.04);
    batch.toon('#8B4A2E', new THREE.CylinderGeometry(0.18, 0.24, 0.36, 8), m, -0.68, 0.72, -1.04, 0.18, 0, 0.22);
    batch.toon('#5E371E', new THREE.BoxGeometry(0.42, 0.06, 0.44), m, -0.66, 0.9, -1.04, 0, 0, 0.22);
    batch.toon('#3F444E', new THREE.CylinderGeometry(0.055, 0.055, 0.36, 8), m, -0.88, 0.58, -1.04, 0, 0, Math.PI / 2);

    addLocalBoxCollider(upperCircleColliders, forgeX, forgeZ, rotY, -1.5, -0.95, 1.48, 1.32);

    // 2) Forge Counter in front of Bruno (0.65, -0.34) with Iron Ingots, Cloud Crystal & Brass Lantern
    addInteriorCounter(batch, upperCircleColliders, forgeX, forgeZ, rotY, m, 0.65, -0.34, 1.55, 0.58, '#525862', '#8D95A2');
    // Stacked iron ingots + brass pedestal Cloud Crystal + warm counter lantern
    batch.toon('#CBD5E1', new THREE.BoxGeometry(0.26, 0.075, 0.13), m, 0.26, 0.735, -0.34, 0, 0.15, 0);
    batch.toon('#94A3B8', new THREE.BoxGeometry(0.26, 0.075, 0.13), m, 0.42, 0.735, -0.26, 0, -0.2, 0);
    batch.toon('#E2E8F0', new THREE.BoxGeometry(0.24, 0.07, 0.12), m, 0.34, 0.805, -0.3, 0, 0.06, 0);
    batch.toon('#D9A441', new THREE.CylinderGeometry(0.11, 0.13, 0.04, 8), m, 0.94, 0.71, -0.35);
    batch.emissive('#7DD3FC', '#38BDF8', 0.55, new THREE.OctahedronGeometry(0.11, 0), m, 0.94, 0.83, -0.35);
    batch.toon('#3F454F', new THREE.BoxGeometry(0.14, 0.03, 0.14), m, 1.24, 0.71, -0.28);
    batch.emissive('#FFE89E', '#FFAE33', 0.72, new THREE.CylinderGeometry(0.055, 0.055, 0.13, 6), m, 1.24, 0.79, -0.28);
    batch.toon('#3F454F', new THREE.ConeGeometry(0.09, 0.07, 6), m, 1.24, 0.88, -0.28);

    // 3) Sculpted Heavy Iron Anvil on Iron-Hooped Oak Block (-0.75, 0.55) with Glowing Billet & Hammer
    batch.toon('#7D5132', new THREE.CylinderGeometry(0.31, 0.36, 0.5, 12), m, -0.75, 0.32, 0.55);
    batch.toon('#3A3F47', new THREE.TorusGeometry(0.325, 0.022, 6, 14), m, -0.75, 0.44, 0.55, Math.PI / 2, 0, 0);
    batch.toon('#3F454F', new THREE.BoxGeometry(0.46, 0.07, 0.34), m, -0.75, 0.59, 0.55);
    batch.toon('#353A43', new THREE.BoxGeometry(0.26, 0.14, 0.22), m, -0.75, 0.68, 0.55);
    batch.toon('#474D58', new THREE.BoxGeometry(0.62, 0.14, 0.28), m, -0.72, 0.79, 0.55);
    batch.toon('#474D58', new THREE.ConeGeometry(0.115, 0.32, 8), m, -0.34, 0.8, 0.55, 0, 0, -Math.PI / 2);
    // Red-hot forging billet + hammer resting atop the anvil
    batch.emissive('#FF8C24', '#FF4D00', 0.85, new THREE.BoxGeometry(0.22, 0.04, 0.08), m, -0.76, 0.88, 0.58, 0, 0.24, 0);
    batch.toon('#8A5A3B', new THREE.CylinderGeometry(0.025, 0.028, 0.38, 6), m, -0.66, 0.88, 0.46, 0, -0.35, Math.PI / 2);
    batch.toon('#94A3B8', new THREE.BoxGeometry(0.13, 0.09, 0.15), m, -0.52, 0.89, 0.5, 0, -0.35, 0);
    addLocalBoxCollider(upperCircleColliders, forgeX, forgeZ, rotY, -0.75, 0.55, 0.84, 0.68);

    // 4) Detailed Tool & Armament Rack along Right Wall + Water Quench Barrel
    batch.toon('#6C4A33', new THREE.BoxGeometry(0.16, 1.5, 1.32), m, 2.02, 0.82, -0.22);
    batch.toon('#8A5A3B', new THREE.BoxGeometry(0.22, 0.08, 1.36), m, 1.98, 1.54, -0.22);
    // Hung Stone Pickaxe on rack
    batch.toon('#8A5A3B', new THREE.CylinderGeometry(0.022, 0.024, 0.78, 6), m, 1.88, 0.94, -0.58);
    batch.toon('#94A3B8', new THREE.BoxGeometry(0.06, 0.1, 0.42), m, 1.88, 1.24, -0.58);
    // Hung Broadsword on rack
    batch.toon('#CBD5E1', new THREE.BoxGeometry(0.035, 0.76, 0.09), m, 1.88, 0.92, -0.18);
    batch.toon('#D9A441', new THREE.BoxGeometry(0.05, 0.06, 0.24), m, 1.88, 1.24, -0.18);
    batch.toon('#7A4D2E', new THREE.CylinderGeometry(0.024, 0.024, 0.18, 6), m, 1.88, 1.34, -0.18);
    // Decorative Forge Shield on rack
    batch.toon('#474D57', new THREE.CylinderGeometry(0.26, 0.26, 0.05, 12), m, 1.88, 1.02, 0.24, 0, 0, Math.PI / 2);
    batch.toon('#D9A441', new THREE.SphereGeometry(0.07, 8, 6), m, 1.85, 1.02, 0.24);

    // Oak Quench Barrel with shimmering blue cooling water
    addOakBarrel(batch, m, 1.65, 0.075, 0.88, 0.92);
    batch.lambert('#38BDF8', new THREE.CylinderGeometry(0.185, 0.185, 0.025, 12), m, 1.65, 0.58, 0.88);
    addLocalBoxCollider(upperCircleColliders, forgeX, forgeZ, rotY, 1.65, 0.88, 0.56, 0.56);

    // Glowing Coal Crate outside front-left pier for extra forge personality
    batch.toon('#7A4D2E', new THREE.BoxGeometry(0.56, 0.34, 0.46), m, -1.78, 0.245, 1.98);
    batch.toon('#27272A', new THREE.DodecahedronGeometry(0.12, 0), m, -1.86, 0.44, 1.96);
    batch.toon('#3F3F46', new THREE.DodecahedronGeometry(0.11, 0), m, -1.68, 0.44, 2.02);
    batch.emissive('#FF7B1C', '#F97316', 0.45, new THREE.DodecahedronGeometry(0.09, 0), m, -1.76, 0.48, 1.94);
    addLocalBoxCollider(upperCircleColliders, forgeX, forgeZ, rotY, -1.78, 1.98, 0.58, 0.48);

    // 5) Ornate Hanging Hammer & Anvil Signboard proud of 2nd-story beam (z = 2.02)
    batch.toon('#525862', new THREE.BoxGeometry(1.26, 0.62, 0.08), m, 0, 2.8, 2.02);
    batch.toon('#D9A441', new THREE.BoxGeometry(1.32, 0.06, 0.1), m, 0, 3.12, 2.02);
    batch.toon('#D9A441', new THREE.BoxGeometry(1.32, 0.06, 0.1), m, 0, 2.48, 2.02);
    batch.toon('#F59E0B', new THREE.BoxGeometry(0.42, 0.12, 0.05), m, 0, 2.82, 2.08, 0, 0, 0.65);
    batch.toon('#F59E0B', new THREE.BoxGeometry(0.42, 0.12, 0.05), m, 0, 2.82, 2.08, 0, 0, -0.65);
    batch.toon('#CBD5E1', new THREE.BoxGeometry(0.28, 0.1, 0.05), m, 0, 2.66, 2.08);

    const fm = makeMatrix(forgeX, y0, forgeZ, rotY, 1);
    const emberPos = new THREE.Vector3(-1.5, 0.42, -0.32).applyMatrix4(fm);
    hearthEmberMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 8, 6),
      createToonMaterial('#FFA226', { emissive: '#FF5412', emissiveIntensity: 0.9 }),
    );
    hearthEmberMesh.scale.set(1.25, 0.6, 0.8);
    hearthEmberMesh.position.copy(emberPos);
    parentGroup.add(hearthEmberMesh);

    const flamePos = new THREE.Vector3(-1.5, 0.62, -0.34).applyMatrix4(fm);
    hearthFlameMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.36, 7),
      createToonMaterial('#FDE047', { emissive: '#FF6B1A', emissiveIntensity: 0.95 }),
    );
    hearthFlameMesh.position.copy(flamePos);
    parentGroup.add(hearthFlameMesh);

    const smokeOrigin = new THREE.Vector3(-2.55, 5.56, -0.95).applyMatrix4(fm);
    const smokeMat = createToonMaterial('#E2E8F0', { transparent: true, opacity: 0.62 });
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.24 + i * 0.04, 7, 5), smokeMat);
      puff.userData.basePos = smokeOrigin.clone();
      puff.userData.phase = i * 2.1;
      parentGroup.add(puff);
      forgeSmokePuffs.push(puff);
    }
  }

  // [4] QUÁN ĂN (Open Crimson Bistro + Interior Kitchen Counter & 2 Outdoor Tables / 8 Chairs!)
  {
    const { x, z, rotY } = TOWN_SHOP_PLACEMENTS.restaurant;
    const m = addOpenMondstadtPavilion(batch, upperCircleColliders, x, y0, z, rotY, {
      w: 5.0,
      d: 3.5,
      h1: 2.48,
      h2: 1.22,
      roofH: 1.5,
      roofColor: '#B84A4A',
      trimColor: '#E9C46A',
      awningColor: '#C94D4D',
      awningStripe: '#FFF7E8',
      hasChimney: true,
      backDoorX: -1.45,
      hasGroundTrellis: true,
    });
    addInteriorCounter(batch, upperCircleColliders, x, z, rotY, m, 0.62, -0.45, 2.2, 0.68, '#8A522E', '#DFAD72');
    batch.toon('#474D57', new THREE.CylinderGeometry(0.2, 0.22, 0.22, 10), m, 0.1, 0.81, -0.45);
    batch.toon('#FFFDF8', new THREE.CylinderGeometry(0.16, 0.12, 0.05, 10), m, 0.95, 0.725, -0.45);
    batch.toon('#E68A3E', new THREE.SphereGeometry(0.11, 7, 5), m, 0.95, 0.785, -0.45, 0, 0, 0, 1.2, 0.7, 0.9);
    addOakBarrel(batch, m, -1.78, 0.075, 0.65, 0.88);
    batch.toon('#8A5A3B', new THREE.BoxGeometry(1.18, 0.56, 0.08), m, 0, 2.78, 2.02);
    batch.toon('#FBBF24', new THREE.CylinderGeometry(0.04, 0.04, 0.42, 6), m, -0.18, 2.78, 2.08, 0, 0, 0.35);
    batch.toon('#FBBF24', new THREE.SphereGeometry(0.08, 7, 5), m, 0.18, 2.88, 2.08, 0, 0, 0, 0.8, 1.2, 0.5);
    batch.toon('#FBBF24', new THREE.CylinderGeometry(0.03, 0.03, 0.34, 6), m, 0.18, 2.72, 2.08);
    batch.toon('#7A4D30', new THREE.BoxGeometry(0.54, 0.84, 0.08), m, -2.55, 0.48, 2.05, -0.18, 0.25, 0);
    batch.lambert('#2E3A44', new THREE.BoxGeometry(0.42, 0.66, 0.04), m, -2.55, 0.5, 2.09, -0.18, 0.25, 0);
  }

  // 2 Outdoor Quán Ăn Dining Tables & 8 Interactive Chairs (Ghế 1..8)
  const diningSeats: PicnicSeatInfo[] = [];
  const diningTablesSpec = [
    { id: 1, x: TABLE_1_CENTER.x, z: TABLE_1_CENTER.z, cloth: '#D95D5D', startIdx: 0 },
    { id: 2, x: TABLE_2_CENTER.x, z: TABLE_2_CENTER.z, cloth: '#5B9A7D', startIdx: 4 },
  ];
  const chairColors = ['#E07A5F', '#F2CC8F', '#81B29A', '#F4A261'];

  for (const tbl of diningTablesSpec) {
    const tm = makeMatrix(tbl.x, y0 + 0.04, tbl.z, 0, 1);
    batch.toon('#7C4E2E', new THREE.CylinderGeometry(0.11, 0.18, 0.72, 10), tm, 0, 0.36, 0);
    batch.toon('#7C4E2E', new THREE.CylinderGeometry(0.38, 0.42, 0.07, 10), tm, 0, 0.035, 0);
    batch.toon('#C68B53', new THREE.CylinderGeometry(0.68, 0.66, 0.07, 18), tm, 0, 0.73, 0);
    batch.toon('#FFF8EC', new THREE.CylinderGeometry(0.56, 0.56, 0.02, 16), tm, 0, 0.77, 0);
    batch.toon(tbl.cloth, new THREE.BoxGeometry(0.24, 0.024, 1.04), tm, 0, 0.782, 0);
    batch.emissive('#FFE89C', '#FFCA4B', 0.48, new THREE.CylinderGeometry(0.065, 0.055, 0.14, 8), tm, 0, 0.87, 0);
    batch.toon('#474D57', new THREE.ConeGeometry(0.09, 0.07, 8), tm, 0, 0.96, 0);
    upperCircleColliders.push({ x: tbl.x, z: tbl.z, radius: 0.6, jumpTopY: y0 + 0.78 });

    for (let c = 0; c < 4; c++) {
      const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const seatX = tbl.x + dx * 0.92;
      const seatZ = tbl.z + dz * 0.92;
      const yaw = Math.atan2(-dx, -dz);

      batch.toon('#FFFDF8', new THREE.CylinderGeometry(0.11, 0.09, 0.02, 12), tm, dx * 0.4, 0.79, dz * 0.4);
      batch.toon(
        c % 2 === 0 ? '#E8A848' : '#E06B58',
        new THREE.SphereGeometry(0.05, 7, 5),
        tm,
        dx * 0.4,
        0.82,
        dz * 0.4,
        0,
        0,
        0,
        1.2,
        0.65,
        0.9,
      );

      const cm = makeMatrix(seatX, y0 + 0.04, seatZ, yaw, 1);
      batch.toon('#96613A', new THREE.BoxGeometry(0.42, 0.06, 0.42), cm, 0, 0.34, 0);
      batch.toon(chairColors[c], new THREE.BoxGeometry(0.36, 0.055, 0.36), cm, 0, 0.39, 0);
      for (const lx of [-0.16, 0.16]) {
        for (const lz of [-0.16, 0.16]) {
          batch.toon('#7A4D2E', new THREE.CylinderGeometry(0.025, 0.022, 0.34, 6), cm, lx, 0.17, lz);
        }
        batch.toon('#7A4D2E', new THREE.CylinderGeometry(0.026, 0.026, 0.48, 6), cm, lx, 0.58, -0.17);
      }
      batch.toon('#96613A', new THREE.BoxGeometry(0.38, 0.16, 0.05), cm, 0, 0.72, -0.17);

      const seatNum = tbl.startIdx + c + 1;
      diningSeats.push({
        id: 3 + seatNum,
        label: `Ghế ${seatNum}`,
        color: chairColors[c],
        x: seatX,
        y: y0 + 0.36,
        z: seatZ,
        yaw,
      });
    }
  }

  // [5] TIỆM TẠP HÓA (Open General Grocery — Facing Inward NNW into Plaza!)
  {
    const { x, z, rotY } = TOWN_SHOP_PLACEMENTS.grocery;
    const m = addOpenMondstadtPavilion(batch, upperCircleColliders, x, y0, z, rotY, {
      w: 4.8,
      d: 3.5,
      h1: 2.48,
      h2: 1.18,
      roofH: 1.46,
      roofColor: '#D67A38',
      trimColor: '#F3D27A',
      awningColor: '#E89B34',
      backDoorX: 1.25,
      hasGroundTrellis: true,
    });
    addInteriorCounter(batch, upperCircleColliders, x, z, rotY, m, -0.45, -0.5, 1.9, 0.65);
    batch.toon('#9C653D', new THREE.BoxGeometry(0.65, 0.56, 1.45), m, -1.75, 0.35, 0.35);
    batch.toon('#BA8254', new THREE.BoxGeometry(0.5, 0.18, 1.32), m, -1.7, 0.68, 0.35, 0, 0, -0.2);
    for (let f = 0; f < 4; f++) {
      batch.toon('#E64840', new THREE.SphereGeometry(0.085, 7, 5), m, -1.74, 0.78, -0.1 + f * 0.25);
      batch.toon('#F59E0B', new THREE.SphereGeometry(0.09, 7, 5), m, -1.58, 0.74, -0.05 + f * 0.24);
    }
    addLocalBoxCollider(upperCircleColliders, x, z, rotY, -1.75, 0.35, 0.65, 1.45);
    batch.toon('#E6D5B8', new THREE.SphereGeometry(0.24, 8, 6), m, 1.65, 0.25, 0.6, 0, 0, 0, 1.15, 0.85, 1.0);
    addWaterJar(batch, m, 1.65, 0.075, 1.12, '#B85D3B', 0.92);
    batch.toon('#8A5A3B', new THREE.BoxGeometry(1.12, 0.56, 0.08), m, 0, 2.78, 2.02);
    batch.toon('#E64840', new THREE.SphereGeometry(0.16, 9, 7), m, 0, 2.78, 2.08);
    batch.toon('#5BB356', new THREE.ConeGeometry(0.06, 0.14, 5), m, 0.06, 2.95, 2.08, 0, 0, -0.5);
  }

  // [6] TIỆM PHỤ KIỆN (Open Accessories Boutique — Facing Inward WNW into Plaza!)
  {
    const { x, z, rotY } = TOWN_SHOP_PLACEMENTS.accessories;
    const m = addOpenMondstadtPavilion(batch, upperCircleColliders, x, y0, z, rotY, {
      w: 4.8,
      d: 3.5,
      h1: 2.48,
      h2: 1.18,
      roofH: 1.48,
      roofColor: '#6770BA',
      trimColor: '#F3D27A',
      awningColor: '#7A83CC',
      backDoorX: 1.25,
    });
    addInteriorCounter(batch, upperCircleColliders, x, z, rotY, m, -0.4, -0.45, 2.0, 0.65);
    batch.toon('#F6D58E', new THREE.CylinderGeometry(0.26, 0.26, 0.04, 12), m, -0.8, 0.72, -0.45);
    batch.toon('#F6D58E', new THREE.CylinderGeometry(0.13, 0.14, 0.12, 10), m, -0.8, 0.78, -0.45);
    batch.toon('#EC4899', new THREE.CylinderGeometry(0.145, 0.145, 0.04, 10), m, -0.8, 0.75, -0.45);
    batch.toon('#9E5B3A', new THREE.BoxGeometry(0.28, 0.24, 0.16), m, 0.15, 0.82, -0.45);
    batch.toon('#8A5A3B', new THREE.CylinderGeometry(0.32, 0.36, 0.48, 10), m, -1.55, 0.31, 0.85);
    const paraColors = ['#F472B6', '#38BDF8', '#FACC15'];
    for (let u = 0; u < 3; u++) {
      const ux = -1.65 + u * 0.11;
      const uz = 0.82 + (u % 2) * 0.08;
      const tilt = (u - 1) * 0.2;
      batch.toon('#6E472D', new THREE.CylinderGeometry(0.022, 0.022, 1.12, 6), m, ux, 0.82, uz, tilt, 0, (u - 1) * 0.12);
      batch.toon(paraColors[u], new THREE.ConeGeometry(0.3, 0.32, 8), m, ux + (u - 1) * 0.05, 1.32, uz + tilt * 0.15, tilt, 0, (u - 1) * 0.12);
    }
    addLocalBoxCollider(upperCircleColliders, x, z, rotY, -1.55, 0.85, 0.65, 0.65);
    batch.toon('#8A5A3B', new THREE.BoxGeometry(1.12, 0.56, 0.08), m, 0, 2.78, 2.02);
    batch.toon('#38BDF8', new THREE.ConeGeometry(0.28, 0.24, 8), m, 0, 2.84, 2.12);
    batch.toon('#6E472D', new THREE.CylinderGeometry(0.025, 0.025, 0.34, 6), m, 0, 2.68, 2.12);
  }

  // [7] TIỆM THỜI TRANG (Open Fashion Boutique — Facing West toward Fountain!)
  {
    const { x, z, rotY } = TOWN_SHOP_PLACEMENTS.fashion;
    const m = addOpenMondstadtPavilion(batch, upperCircleColliders, x, y0, z, rotY, {
      w: 4.8,
      d: 3.5,
      h1: 2.55,
      h2: 1.24,
      roofH: 1.56,
      roofColor: '#9E4770',
      trimColor: '#F3D27A',
      awningColor: '#B85A86',
      backDoorX: -1.35,
    });
    addInteriorCounter(batch, upperCircleColliders, x, z, rotY, m, 0.6, -0.5, 2.0, 0.65, '#8E4A65', '#E5C4B0');
    batch.toon('#DCD5C7', new THREE.BoxGeometry(1.36, 0.24, 0.68), m, -1.35, 0.19, 0.58);
    for (const [mx, dressCol] of [
      [-1.64, '#F472B6'],
      [-1.06, '#60A5FA'],
    ] as [number, string][]) {
      batch.toon('#6C4A33', new THREE.CylinderGeometry(0.032, 0.042, 0.54, 6), m, mx, 0.58, 0.58);
      batch.toon(dressCol, new THREE.ConeGeometry(0.22, 0.48, 10), m, mx, 0.88, 0.58);
      batch.toon(dressCol, new THREE.CylinderGeometry(0.11, 0.13, 0.26, 8), m, mx, 1.18, 0.58);
      batch.toon('#EFE2CF', new THREE.SphereGeometry(0.09, 8, 6), m, mx, 1.42, 0.58);
    }
    addLocalBoxCollider(upperCircleColliders, x, z, rotY, -1.35, 0.58, 1.36, 0.68);
    batch.toon('#8A5A3B', new THREE.BoxGeometry(0.55, 0.56, 0.85), m, 1.75, 0.35, 0.55);
    // Fabric rolls oriented cleanly along X-axis with explicit air gaps (ZERO overlap / ZERO Z-fighting!)
    for (const [fz, fy, col] of [
      [0.38, 0.718, '#E11D48'],
      [0.66, 0.718, '#FBBF24'],
      [0.52, 0.875, '#38BDF8'],
    ] as [number, number, string][]) {
      batch.toon(col, new THREE.CylinderGeometry(0.085, 0.085, 0.46, 10), m, 1.75, fy, fz, 0, 0, Math.PI / 2);
      batch.toon('#6C4A33', new THREE.CylinderGeometry(0.024, 0.024, 0.52, 6), m, 1.75, fy, fz, 0, 0, Math.PI / 2);
    }
    addLocalBoxCollider(upperCircleColliders, x, z, rotY, 1.75, 0.55, 0.55, 0.85);
    batch.toon('#8A5A3B', new THREE.BoxGeometry(1.14, 0.56, 0.08), m, 0, 2.84, 2.02);
    batch.toon('#F9A8D4', new THREE.ConeGeometry(0.18, 0.34, 8), m, 0, 2.8, 2.08);
  }

  // [8] CỬA HÀNG THÚ CƯNG (Lively Open Pet Shop — Facing WSW toward Fountain!)
  {
    const { x, z, rotY } = TOWN_SHOP_PLACEMENTS.pets;
    const m = addOpenMondstadtPavilion(batch, upperCircleColliders, x, y0, z, rotY, {
      w: 4.8,
      d: 3.5,
      h1: 2.48,
      h2: 1.18,
      roofH: 1.48,
      roofColor: '#D69A3B',
      trimColor: '#FFF3D1',
      awningColor: '#56B48F',
      backDoorX: 1.25,
    });
    addInteriorCounter(batch, upperCircleColliders, x, z, rotY, m, -0.45, -0.5, 1.9, 0.65, '#8B5A3C', '#E8B878');

    // Counter props: glass treat jars + Chuột Bé white mouse showcase cushion on right edge
    for (const [jx, jz, jCol, lidCol] of [
      [-1.12, -0.46, '#FDBA74', '#A66D42'],
      [-0.86, -0.56, '#F472B6', '#A66D42'],
    ] as [number, number, string, string][]) {
      batch.toon('#E0F2FE', new THREE.CylinderGeometry(0.085, 0.09, 0.22, 10), m, jx, 0.81, jz);
      batch.toon(jCol, new THREE.CylinderGeometry(0.068, 0.072, 0.14, 8), m, jx, 0.78, jz);
      batch.toon(lidCol, new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10), m, jx, 0.93, jz);
    }

    // Miniature sculpted White Mouse ("Chuột Bé") mascot on plush mint cushion
    batch.toon('#86EFAC', new THREE.CylinderGeometry(0.18, 0.2, 0.07, 12), m, 0.2, 0.735, -0.42);
    batch.toon('#FFFDF9', new THREE.SphereGeometry(0.105, 10, 8), m, 0.2, 0.85, -0.42, 0, 0, 0, 1.0, 0.88, 1.18);
    batch.toon('#FFFDF9', new THREE.SphereGeometry(0.085, 10, 8), m, 0.2, 0.96, -0.34);
    batch.toon('#FFFDF9', new THREE.CylinderGeometry(0.048, 0.048, 0.025, 10), m, 0.13, 1.04, -0.35, Math.PI / 2, 0, 0.25);
    batch.toon('#FFFDF9', new THREE.CylinderGeometry(0.048, 0.048, 0.025, 10), m, 0.27, 1.04, -0.35, Math.PI / 2, 0, -0.25);
    batch.toon('#F9B4CA', new THREE.CylinderGeometry(0.032, 0.032, 0.028, 8), m, 0.13, 1.04, -0.346, Math.PI / 2, 0, 0.25);
    batch.toon('#F9B4CA', new THREE.CylinderGeometry(0.032, 0.032, 0.028, 8), m, 0.27, 1.04, -0.346, Math.PI / 2, 0, -0.25);
    batch.toon('#F4729B', new THREE.SphereGeometry(0.018, 6, 5), m, 0.2, 0.96, -0.255);
    batch.lambert('#1E293B', new THREE.SphereGeometry(0.014, 6, 5), m, 0.165, 0.975, -0.268);
    batch.lambert('#1E293B', new THREE.SphereGeometry(0.014, 6, 5), m, 0.235, 0.975, -0.268);

    // Cute wooden pet-house + round striped cushion bed + chew toys on left side
    batch.toon('#C68B53', new THREE.BoxGeometry(0.84, 0.58, 0.76), m, -1.52, 0.36, 0.62);
    const dogRoof = createPitchedRoofPrism(1.02, 0.44, 0.92);
    batch.toon('#D95D5D', dogRoof, m, -1.52, 0.65, 0.62);
    batch.lambert('#3B2A1E', new THREE.CylinderGeometry(0.17, 0.17, 0.06, 10), m, -1.52, 0.3, 0.99, Math.PI / 2, 0, 0);
    addLocalBoxCollider(upperCircleColliders, x, z, rotY, -1.52, 0.62, 0.9, 0.8);

    // Cozy round plush pet bed & cheese/bone toys
    batch.toon('#F9A8D4', new THREE.TorusGeometry(0.28, 0.09, 8, 16), m, -0.82, 0.13, 0.95, Math.PI / 2, 0, 0);
    batch.toon('#FFF1F2', new THREE.CylinderGeometry(0.26, 0.28, 0.09, 14), m, -0.82, 0.09, 0.95);
    batch.toon('#FACC15', new THREE.BoxGeometry(0.18, 0.11, 0.14), m, -0.82, 0.18, 0.95, 0, 0.4, 0);
    batch.toon('#F8FAFC', new THREE.CapsuleGeometry(0.032, 0.14, 4, 6), m, -1.42, 0.1, 1.24, Math.PI / 2, 0.35, 0);

    // Multi-level Pet Climbing Tower ("Cây leo thú cưng") on right interior side
    batch.toon('#A66D42', new THREE.BoxGeometry(0.66, 0.08, 0.62), m, 1.72, 0.09, 0.05);
    batch.toon('#E5C697', new THREE.CylinderGeometry(0.075, 0.075, 0.95, 10), m, 1.56, 0.58, -0.05);
    batch.toon('#E5C697', new THREE.CylinderGeometry(0.075, 0.075, 1.48, 10), m, 1.88, 0.84, 0.15);
    batch.toon('#FDE68A', new THREE.CylinderGeometry(0.26, 0.26, 0.07, 12), m, 1.56, 1.06, -0.05);
    batch.toon('#F9A8D4', new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), m, 1.88, 1.58, 0.15);
    batch.toon('#6C4A33', new THREE.CylinderGeometry(0.01, 0.01, 0.22, 5), m, 1.72, 1.43, 0.18);
    batch.toon('#FBBF24', new THREE.SphereGeometry(0.055, 8, 6), m, 1.72, 1.31, 0.18);
    addLocalBoxCollider(upperCircleColliders, x, z, rotY, 1.72, 0.05, 0.72, 0.68);

    // Filled food & water bowls + bouncy play ball + kibble sack
    batch.toon('#38BDF8', new THREE.CylinderGeometry(0.14, 0.16, 0.1, 10), m, 1.32, 0.12, 0.92);
    batch.toon('#93C5FD', new THREE.CylinderGeometry(0.12, 0.12, 0.03, 10), m, 1.32, 0.165, 0.92);
    batch.toon('#FB923C', new THREE.CylinderGeometry(0.14, 0.16, 0.1, 10), m, 1.7, 0.12, 0.92);
    batch.toon('#92400E', new THREE.SphereGeometry(0.11, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5), m, 1.7, 0.15, 0.92, 0, 0, 0, 1, 0.45, 1);
    batch.toon('#F43F5E', new THREE.SphereGeometry(0.12, 8, 6), m, 1.5, 0.19, 1.24);
    batch.toon('#D97706', new THREE.CylinderGeometry(0.18, 0.22, 0.42, 8), m, 0.78, 0.26, -0.55);
    batch.toon('#FEF3C7', new THREE.CylinderGeometry(0.14, 0.18, 0.08, 8), m, 0.78, 0.47, -0.55);

    // Cheerful pastel bunting pennants across storefront beam & framed pet poster inside back wall
    for (let b = 0; b < 7; b++) {
      const bx = -1.5 + b * 0.5;
      const bCol = b % 3 === 0 ? '#F9A8D4' : b % 3 === 1 ? '#FDE047' : '#7DD3FC';
      batch.toon(bCol, new THREE.ConeGeometry(0.12, 0.2, 4), m, bx, 2.26, 1.72, Math.PI, 0, 0);
    }
    batch.toon('#8A5A3B', new THREE.BoxGeometry(0.74, 0.56, 0.05), m, -0.75, 1.65, -1.61);
    batch.toon('#FFF7ED', new THREE.BoxGeometry(0.62, 0.44, 0.06), m, -0.75, 1.65, -1.6);
    batch.toon('#F472B6', new THREE.SphereGeometry(0.11, 8, 6), m, -0.75, 1.66, -1.565, 0, 0, 0, 1, 0.85, 0.35);

    // Exterior paw-print signboard
    batch.toon('#8A5A3B', new THREE.BoxGeometry(1.14, 0.56, 0.08), m, 0, 2.78, 2.02);
    batch.toon('#F6C953', new THREE.SphereGeometry(0.15, 8, 6), m, 0, 2.72, 2.08, 0, 0, 0, 1.15, 0.9, 0.4);
    for (const [px, py] of [
      [-0.14, 2.9],
      [-0.04, 2.95],
      [0.05, 2.95],
      [0.15, 2.9],
    ]) {
      batch.toon('#F6C953', new THREE.SphereGeometry(0.055, 7, 5), m, px, py, 2.08, 0, 0, 0, 1, 1.1, 0.45);
    }
  }

  // [9] CỬA HÀNG SINH VẬT (Open Creature & Egg Hatchery — Facing SW toward Fountain!)
  const eggShopSpec = TOWN_SHOP_PLACEMENTS.creatures;
  const eggShopX = eggShopSpec.x;
  const eggShopZ = eggShopSpec.z;
  let floatingCreatureEgg: THREE.Group;
  {
    const rotY = eggShopSpec.rotY;
    const m = addOpenMondstadtPavilion(batch, upperCircleColliders, eggShopX, y0, eggShopZ, rotY, {
      w: 4.8,
      d: 3.5,
      h1: 2.52,
      h2: 1.18,
      roofH: 1.48,
      roofColor: '#36979B',
      trimColor: '#F3D27A',
      awningColor: '#48B3B8',
      backDoorX: 1.25,
      omitRightWindow: true,
      hasGroundTrellis: true,
    });
    batch.toon('#979084', new THREE.CylinderGeometry(1.02, 1.06, 0.52, 14), m, 2.68, 0.26, -0.2);
    batch.toon('#F6ECD7', new THREE.CylinderGeometry(0.92, 0.98, 3.35, 14), m, 2.68, 2.18, -0.2);
    batch.toon('#26767B', new THREE.ConeGeometry(1.2, 1.85, 14), m, 2.68, 4.74, -0.2);
    batch.toon('#F6C953', new THREE.SphereGeometry(0.14, 8, 6), m, 2.68, 5.72, -0.2);
    const [txW, tzW] = localToWorldXZ(eggShopX, eggShopZ, rotY, 2.68, -0.2);
    upperCircleColliders.push({ x: txW, z: tzW, radius: 1.08 });

    // Research Counter & Props in front of Nova (-0.35, -1.15)
    addInteriorCounter(batch, upperCircleColliders, eggShopX, eggShopZ, rotY, m, -0.35, -0.5, 1.95, 0.68, '#2C757A', '#D9A76A');
    batch.lambert('#FAF0D7', new THREE.BoxGeometry(0.36, 0.035, 0.26), m, -0.65, 0.72, -0.48, 0, 0.18, 0);
    batch.toon('#66D68A', new THREE.BoxGeometry(0.06, 0.04, 0.24), m, -0.65, 0.725, -0.48, 0, 0.18, 0);
    batch.toon('#E8C15A', new THREE.TorusGeometry(0.065, 0.012, 6, 12), m, -0.15, 0.72, -0.44, Math.PI / 2, 0, 0);
    batch.toon('#6C4A33', new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6), m, -0.06, 0.72, -0.4, Math.PI / 2, 0, -0.45);
    batch.emissive('#7DD3FC', '#38BDF8', 0.45, new THREE.CylinderGeometry(0.055, 0.065, 0.18, 8), m, 0.25, 0.79, -0.52);
    batch.emissive('#F9A8D4', '#F472B6', 0.45, new THREE.CylinderGeometry(0.045, 0.05, 0.14, 8), m, 0.42, 0.77, -0.45);

    // Wall Specimen & Potion Shelf mounted on back wall left of door
    batch.toon('#7A4C2C', new THREE.BoxGeometry(1.15, 0.07, 0.26), m, -1.18, 1.38, -1.42);
    for (const bx of [-1.62, -0.74]) {
      batch.toon('#5E361E', new THREE.BoxGeometry(0.06, 0.18, 0.22), m, bx, 1.28, -1.44);
    }
    batch.emissive('#66D68A', '#34D399', 0.4, new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8), m, -1.45, 1.5, -1.4);
    batch.emissive('#38BDF8', '#0EA5E9', 0.4, new THREE.CylinderGeometry(0.045, 0.06, 0.14, 8), m, -1.24, 1.49, -1.4);
    batch.toon('#FAF0D7', new THREE.CylinderGeometry(0.04, 0.04, 0.24, 8), m, -0.95, 1.46, -1.4, 0, 0, Math.PI / 2);
    batch.toon('#B8623D', new THREE.CylinderGeometry(0.075, 0.06, 0.1, 8), m, -0.76, 1.46, -1.4);
    batch.toon('#57B354', new THREE.SphereGeometry(0.09, 6, 5), m, -0.76, 1.55, -1.4);

    // Glowing Glass Firefly & Crystal Terrarium along right interior wall!
    batch.toon('#7A4C2C', new THREE.BoxGeometry(0.76, 0.54, 0.56), m, 1.55, 0.345, -0.68);
    batch.toon('#D9A76A', new THREE.BoxGeometry(0.84, 0.06, 0.64), m, 1.55, 0.64, -0.68);
    batch.lambert('#5B3E2B', new THREE.BoxGeometry(0.64, 0.035, 0.44), m, 1.55, 0.68, -0.68);
    batch.lambert('#57B354', new THREE.SphereGeometry(0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), m, 1.52, 0.69, -0.68, 0, 0, 0, 1.25, 0.62, 0.95);
    batch.emissive('#F9A8D4', '#F472B6', 0.55, new THREE.OctahedronGeometry(0.08, 0), m, 1.66, 0.81, -0.62);
    batch.emissive('#FEF08A', '#FACC15', 0.78, new THREE.SphereGeometry(0.036, 6, 5), m, 1.44, 0.94, -0.72);
    batch.emissive('#FEF08A', '#FACC15', 0.78, new THREE.SphereGeometry(0.03, 6, 5), m, 1.62, 1.0, -0.76);
    for (const gx of [1.22, 1.88]) {
      for (const gz of [-0.92, -0.44]) {
        batch.toon('#2C757A', new THREE.BoxGeometry(0.045, 0.5, 0.045), m, gx, 0.91, gz);
      }
    }
    batch.toon('#2C757A', new THREE.BoxGeometry(0.72, 0.05, 0.54), m, 1.55, 1.18, -0.68);
    const terrariumGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.46, 0.46),
      createLambertMaterial('#DDF7FF', {
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      }),
    );
    const terrWorld = new THREE.Vector3(1.55, 0.92, -0.68).applyMatrix4(m);
    terrariumGlass.position.copy(terrWorld);
    terrariumGlass.rotation.y = rotY;
    parentGroup.add(terrariumGlass);
    addLocalBoxCollider(upperCircleColliders, eggShopX, eggShopZ, rotY, 1.55, -0.68, 0.84, 0.64);

    // Rune-Lit Stone Incubator Pedestal Left
    batch.toon('#A8A196', new THREE.CylinderGeometry(0.46, 0.54, 0.16, 12), m, -1.35, 0.155, 0.58);
    batch.toon('#C6BEB0', new THREE.CylinderGeometry(0.4, 0.46, 0.52, 12), m, -1.35, 0.48, 0.58);
    batch.toon('#E8C15A', new THREE.TorusGeometry(0.42, 0.025, 6, 16), m, -1.35, 0.74, 0.58, Math.PI / 2, 0, 0);
    batch.emissive('#99F6E4', '#2DD4BF', 0.65, new THREE.CylinderGeometry(0.32, 0.32, 0.025, 14), m, -1.35, 0.755, 0.58);
    addLocalBoxCollider(upperCircleColliders, eggShopX, eggShopZ, rotY, -1.35, 0.58, 0.9, 0.9);

    // Cozy Woven Creature Nest Right Front with Spotted Eggs & Warm Lantern
    batch.toon('#C99252', new THREE.TorusGeometry(0.4, 0.13, 7, 14), m, 1.48, 0.22, 0.72, Math.PI / 2, 0, 0);
    batch.toon('#A67139', new THREE.CylinderGeometry(0.39, 0.31, 0.15, 12), m, 1.48, 0.155, 0.72);
    for (const [ex, ez, baseCol, dotCol] of [
      [1.33, 0.66, '#66D68A', '#38BDF8'],
      [1.63, 0.68, '#7BE09C', '#F472B6'],
      [1.48, 0.86, '#5CCF82', '#FFFDF8'],
    ] as [number, number, string, string][]) {
      batch.toon(baseCol, new THREE.SphereGeometry(0.135, 9, 7), m, ex, 0.33, ez, 0, 0, 0, 0.85, 1.24, 0.85);
      batch.toon(dotCol, new THREE.SphereGeometry(0.038, 6, 5), m, ex + 0.05, 0.37, ez + 0.08);
      batch.toon('#FFFDF8', new THREE.SphereGeometry(0.03, 5, 4), m, ex - 0.06, 0.3, ez + 0.08);
    }
    batch.toon('#474D57', new THREE.CylinderGeometry(0.09, 0.1, 0.04, 8), m, 1.0, 0.095, 1.02);
    batch.emissive('#FFE89C', '#FFCA4B', 0.62, new THREE.CylinderGeometry(0.065, 0.065, 0.14, 6), m, 1.0, 0.18, 1.02);
    addLocalBoxCollider(upperCircleColliders, eggShopX, eggShopZ, rotY, 1.48, 0.72, 0.9, 0.9);

    // Signboard above doorway featuring Green Egg with Blue, Pink & White spots!
    batch.toon('#8A5A3B', new THREE.BoxGeometry(1.12, 0.56, 0.08), m, 0, 2.8, 2.02);
    batch.toon('#66D68A', new THREE.SphereGeometry(0.24, 10, 8), m, 0, 2.82, 2.12, 0, 0, 0, 0.85, 1.25, 0.7);
    batch.toon('#38BDF8', new THREE.SphereGeometry(0.058, 7, 5), m, -0.07, 2.91, 2.27);
    batch.toon('#F472B6', new THREE.SphereGeometry(0.054, 7, 5), m, 0.08, 2.75, 2.26);
    batch.toon('#FFFDF8', new THREE.SphereGeometry(0.046, 6, 5), m, 0.05, 2.94, 2.25);

    // Floating Hero Green Egg with Blue, Pink & White Spots!
    const eggLocal = makeMatrix(eggShopX, y0, eggShopZ, rotY, 1);
    const eggWorld = new THREE.Vector3(-1.35, 1.25, 0.58).applyMatrix4(eggLocal);
    floatingCreatureEgg = new THREE.Group();
    floatingCreatureEgg.position.copy(eggWorld);
    floatingCreatureEgg.userData.baseY = eggWorld.y;

    const eggShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 16, 14),
      createToonMaterial('#66D68A'),
    );
    eggShell.scale.set(0.84, 1.28, 0.84);
    floatingCreatureEgg.add(eggShell);

    const spotPositions: [number, number, number, string, number][] = [
      [0.21, 0.12, 0.15, '#38BDF8', 0.072],
      [-0.19, -0.04, 0.19, '#F472B6', 0.07],
      [0.02, 0.29, 0.18, '#FFFDF8', 0.062],
      [0.15, -0.19, 0.19, '#FFFDF8', 0.058],
      [-0.15, 0.23, -0.15, '#38BDF8', 0.068],
      [0.06, -0.14, -0.23, '#F472B6', 0.07],
      [0.22, 0.04, -0.14, '#FFFDF8', 0.056],
      [-0.25, 0.09, -0.06, '#38BDF8', 0.062],
    ];
    for (const [sx, sy, sz, scol, rad] of spotPositions) {
      const spot = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 8, 6),
        createToonMaterial(scol),
      );
      spot.scale.set(1.0, 0.92, 0.52);
      spot.position.set(sx, sy, sz);
      spot.lookAt(sx * 2, sy * 2, sz * 2);
      floatingCreatureEgg.add(spot);
    }
    parentGroup.add(floatingCreatureEgg);
  }

  // ---------------------------------------------------------------------------
  // 5. VARIED MONDSTADT / GENSHIN ALLEY VIGNETTES BETWEEN HOUSES (BRIDGE CORRIDOR 100% CLEAR!)
  // ---------------------------------------------------------------------------

  // [Alley 2] Blueprint <-> Blacksmith: Timber pergola arch beam & strapped supply crates
  {
    const m = makeMatrix(3.2, y0 + 0.03, -31.0, 0.9, 1);
    for (const sx of [-0.62, 0.62]) {
      batch.toon('#6C4A33', new THREE.BoxGeometry(0.14, 2.15, 0.14), m, sx, 1.07, 0);
    }
    batch.toon('#6C4A33', new THREE.BoxGeometry(1.55, 0.14, 0.18), m, 0, 2.12, 0);
    batch.toon('#C68B53', new THREE.BoxGeometry(0.56, 0.48, 0.56), m, -0.18, 0.24, 0.04, 0, 0.15, 0);
    batch.toon('#B27844', new THREE.BoxGeometry(0.42, 0.38, 0.42), m, 0.34, 0.19, -0.08, 0, -0.2, 0);
    batch.toon('#5E9B72', new THREE.SphereGeometry(0.16, 6, 5), m, -0.5, 2.18, 0.06);
    upperCircleColliders.push({ x: 3.2, z: -31.0, radius: 0.68 });
  }

  // [Alley 3] Mayor <-> Blueprint: Cozy Mondstadt Stone Water Well with Shingle Roof!
  {
    const m = makeMatrix(8.9, y0 + 0.03, -37.0, 0.45, 1);
    batch.toon('#A39C90', new THREE.CylinderGeometry(0.62, 0.68, 0.68, 12), m, 0, 0.34, 0);
    batch.toon('#CFC7B8', new THREE.CylinderGeometry(0.68, 0.68, 0.09, 12), m, 0, 0.71, 0);
    batch.lambert('#4FB6E4', new THREE.CylinderGeometry(0.48, 0.48, 0.04, 12), m, 0, 0.62, 0);
    for (const sx of [-0.52, 0.52]) {
      batch.toon('#6C4A33', new THREE.BoxGeometry(0.1, 1.32, 0.1), m, sx, 1.32, 0);
    }
    const wellRoof = createPitchedRoofPrism(0.95, 0.52, 1.32);
    wellRoof.rotateY(Math.PI / 2);
    batch.toon('#3F6E82', wellRoof, m, 0, 1.94, 0);
    batch.toon('#8A5A3B', new THREE.CylinderGeometry(0.11, 0.09, 0.22, 8), m, 0.06, 1.25, 0);
    upperCircleColliders.push({ x: 8.9, z: -37.0, radius: 0.76 });
  }

  // [Alley 4] Mayor <-> Creatures: Herb Drying Rack, Glazed Water Jars & Lantern Post
  {
    const m = makeMatrix(19.1, y0 + 0.03, -38.0, -0.35, 1);
    batch.toon('#7A4D2E', new THREE.BoxGeometry(1.15, 0.12, 0.5), m, 0, 0.68, 0);
    for (const sx of [-0.5, 0.5]) {
      batch.toon('#6C4A33', new THREE.CylinderGeometry(0.05, 0.05, 0.72, 6), m, sx, 0.36, 0);
    }
    batch.toon('#5EB865', new THREE.SphereGeometry(0.16, 6, 5), m, -0.28, 0.84, 0);
    batch.toon('#A78BFA', new THREE.SphereGeometry(0.14, 6, 5), m, 0.24, 0.83, 0);
    addWaterJar(batch, m, 0.84, 0, 0.12, '#4E8E96', 0.9);
    upperCircleColliders.push({ x: 19.1, z: -38.0, radius: 0.68 });
  }

  // [Alley 5] Creatures <-> Pets: Rustic White Picket Fence & Golden Hay Bale
  {
    const m = makeMatrix(24.2, y0 + 0.03, -33.8, -0.92, 1);
    for (let p = -2; p <= 2; p++) {
      batch.toon('#F3EDE0', new THREE.BoxGeometry(0.11, 0.78, 0.08), m, p * 0.26, 0.39, 0);
    }
    batch.toon('#E6DFCF', new THREE.BoxGeometry(1.24, 0.08, 0.06), m, 0, 0.56, 0.04);
    batch.toon('#E6DFCF', new THREE.BoxGeometry(1.24, 0.08, 0.06), m, 0, 0.28, 0.04);
    batch.toon('#E8C15A', new THREE.CylinderGeometry(0.28, 0.28, 0.56, 10), m, -0.2, 0.28, 0.42, 0, 0, Math.PI / 2);
    upperCircleColliders.push({ x: 24.2, z: -33.8, radius: 0.66, jumpTopY: y0 + 0.74 });
  }

  // [Alley 6] Pets <-> Fashion: Tailor Ribbon / Clothesline Arch & Wicker Basket
  {
    const m = makeMatrix(26.3, y0 + 0.03, -27.7, -1.42, 1);
    for (const sx of [-0.6, 0.6]) {
      batch.toon('#6C4A33', new THREE.CylinderGeometry(0.055, 0.065, 2.05, 7), m, sx, 1.02, 0);
    }
    batch.toon('#D6CEBD', new THREE.CylinderGeometry(0.018, 0.018, 1.24, 6), m, 0, 1.92, 0, 0, 0, Math.PI / 2);
    for (const [px, pcol] of [
      [-0.36, '#F472B6'],
      [-0.12, '#FACC15'],
      [0.12, '#60A5FA'],
      [0.36, '#6EE7B7'],
    ] as [number, string][]) {
      batch.toon(pcol, new THREE.ConeGeometry(0.1, 0.26, 4), m, px, 1.78, 0, Math.PI, 0, 0);
    }
    batch.toon('#C68B53', new THREE.CylinderGeometry(0.26, 0.2, 0.34, 10), m, 0, 0.17, 0.14);
    batch.toon('#F9A8D4', new THREE.SphereGeometry(0.14, 7, 5), m, 0, 0.35, 0.14);
    upperCircleColliders.push({ x: 26.3, z: -27.7, radius: 0.64 });
  }

  // [Alley 7] Fashion <-> Accessories: Vine Trellis Frame & Potted Topiary Shrubs
  {
    const m = makeMatrix(25.2, y0 + 0.03, -21.6, -2.02, 1);
    for (const sx of [-0.54, 0.54]) {
      batch.toon('#6C4A33', new THREE.BoxGeometry(0.12, 2.0, 0.12), m, sx, 1.0, 0);
      batch.toon('#B8623D', new THREE.CylinderGeometry(0.22, 0.16, 0.3, 10), m, sx, 0.15, 0.28);
      batch.toon('#56B254', new THREE.SphereGeometry(0.22, 8, 6), m, sx, 0.44, 0.28);
    }
    batch.toon('#6C4A33', new THREE.BoxGeometry(1.36, 0.12, 0.14), m, 0, 1.96, 0);
    batch.toon('#64C25B', new THREE.SphereGeometry(0.18, 6, 5), m, 0, 2.04, 0.04);
    upperCircleColliders.push({ x: 25.2, z: -21.6, radius: 0.65 });
  }

  // [Alley 8] Accessories <-> Grocery: Harvest Produce Crates, Apples & Cider Barrel
  {
    const m = makeMatrix(21.2, y0 + 0.03, -16.6, -2.4, 1);
    batch.toon('#C68B53', new THREE.BoxGeometry(0.58, 0.42, 0.52), m, -0.32, 0.21, 0);
    batch.toon('#E64840', new THREE.SphereGeometry(0.08, 6, 5), m, -0.4, 0.46, 0.06);
    batch.toon('#F59E0B', new THREE.SphereGeometry(0.08, 6, 5), m, -0.22, 0.46, -0.05);
    addOakBarrel(batch, m, 0.36, 0, 0.06, 0.92);
    upperCircleColliders.push({ x: 21.2, z: -16.6, radius: 0.66, jumpTopY: y0 + 0.58 });
  }

  // ---------------------------------------------------------------------------
  // 5B. BACK-OF-TOWN SCENIC GARDEN BORDERS, ROCKS, MUSHROOMS & WORKSHOP CRATES
  // (Makes looking down from Sakura Hill rich & charming, while keeping Hill Trail clear!)
  // ---------------------------------------------------------------------------
  const backGardenBorders: [number, number, number, number][] = [
    [14.2, -41.85, 2.8, 0.02],
    [10.2, -41.3, 2.2, 0.08],
    [18.2, -41.3, 2.2, -0.08],
    [23.2, -38.8, 2.1, -0.58],
    [4.4, -36.6, 1.85, 0.88],
  ];
  backGardenBorders.forEach(([bx, bz, bw, brot], idx) => {
    addFlowerBox(batch, null, bx, y0 + 0.02, bz, bw, 0.56, 0.32, 'stone', idx + 30, brot);
    upperCircleColliders.push({ x: bx, z: bz, radius: bw * 0.42, jumpTopY: y0 + 0.58 });
  });

  // Backside mossy boulders (individual shakeable groups so every boulder in town is mineable!)
  const backLandscapeRocks: [number, number, number, boolean][] = [
    [6.6, -39.6, 0.72, true],
    [20.6, -40.8, 0.82, true],
    [25.6, -37.2, 0.74, false],
    [27.8, -32.6, 0.68, true],
    [28.5, -24.8, 0.72, false],
    [12.4, -42.4, 0.58, false],
    [16.2, -42.3, 0.62, true],
  ];
  const backRockMat = createToonMaterial('#848990');
  const backMossMat = createToonMaterial('#5EB354');
  backLandscapeRocks.forEach(([rx, rz, rs, hasMoss], idx) => {
    const rGroup = new THREE.Group();
    rGroup.position.set(rx, y0, rz);
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), backRockMat);
    stone.position.set(0, rs * 0.34, 0);
    stone.rotation.set(0.2, rx, 0.1);
    stone.scale.set(1.15, 0.75, 1.0);
    rGroup.add(stone);
    if (hasMoss) {
      const moss = new THREE.Mesh(
        new THREE.SphereGeometry(rs * 0.8, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.5),
        backMossMat,
      );
      moss.position.set(0, rs * 0.62, 0);
      moss.scale.set(1.02, 0.38, 0.96);
      rGroup.add(moss);
    }
    parentGroup.add(rGroup);
    upperCircleColliders.push({ x: rx, z: rz, radius: rs * 0.8, jumpTopY: y0 + rs * 0.85 });
    upperHarvestNodes?.push({
      id: `upper_back_rock_${idx}`,
      kind: 'rock',
      x: rx,
      y: y0,
      z: rz,
      radius: rs * 0.8,
      plateau: 'upper',
      applyShake: (wx, wz) => {
        rGroup.rotation.x = wx;
        rGroup.rotation.z = wz;
      },
    });
  });

  const backMushroomSpots: [number, number][] = [
    [7.5, -40.2],
    [12.9, -42.1],
    [15.6, -42.4],
    [21.4, -40.2],
    [26.2, -36.5],
    [28.2, -31.8],
  ];
  backMushroomSpots.forEach(([mx, mz], idx) => {
    const mm = makeMatrix(mx, y0 + 0.02, mz, idx * 0.9, 1);
    for (const [ox, oz, s] of [
      [0, 0, 1.0],
      [0.18, 0.14, 0.72],
    ] as [number, number, number][]) {
      batch.toon('#F7EFE0', new THREE.CylinderGeometry(0.045 * s, 0.06 * s, 0.18 * s, 7), mm, ox, 0.09 * s, oz);
      batch.toon(idx % 2 === 0 ? '#E25852' : '#E89B4C', new THREE.SphereGeometry(0.14 * s, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), mm, ox, 0.17 * s, oz);
      batch.toon('#FFF9EA', new THREE.SphereGeometry(0.03 * s, 5, 4), mm, ox + 0.05 * s, 0.24 * s, oz + 0.04 * s);
    }
  });

  // Backside workshop crates & oak barrels behind Blueprint & Mayor wings
  addOakBarrel(batch, null, 7.6, y0 + 0.02, -38.8, 0.95);
  addOakBarrel(batch, null, 8.2, y0 + 0.02, -39.2, 0.85);
  batch.toon('#B27844', new THREE.BoxGeometry(0.62, 0.5, 0.56), null, 20.0, y0 + 0.27, -39.8, 0, 0.4, 0);

  // ---------------------------------------------------------------------------
  // 6. 2 SITTABLE PLAZA BENCHES, STREET LAMPS, ROUND GARDEN URNS, JARS, CARTS, BIKES
  // ---------------------------------------------------------------------------
  const bench1SeatIds: number[] = [];
  const bench2SeatIds: number[] = [];
  addSittableBench(
    batch,
    diningSeats,
    bench1SeatIds,
    upperCircleColliders,
    12,
    'Băng 1',
    BENCH_1_CENTER.x,
    y0,
    BENCH_1_CENTER.z,
    0,
  );
  addSittableBench(
    batch,
    diningSeats,
    bench2SeatIds,
    upperCircleColliders,
    14,
    'Băng 2',
    BENCH_2_CENTER.x,
    y0,
    BENCH_2_CENTER.z,
    -Math.PI / 2,
  );

  const lampSpecs: [number, number, number][] = [
    [10.2, -32.2, -0.7],
    [18.8, -32.2, -2.4],
    [19.8, -22.6, 2.3],
    [14.0, -15.6, -1.6],
    [10.4, -14.2, 0.6],
    [6.8, -24.8, 0.2],
  ];
  for (const [lx, lz, lrot] of lampSpecs) {
    addStreetLamp(batch, upperCircleColliders, lx, y0 + 0.03, lz, lrot);
  }

  // Round carved stone flower urns flanking the plaza benches cleanly
  const plazaUrnCoords: [number, number, number][] = [
    [12.3, -31.8, 0.42],
    [16.7, -31.8, 0.42],
    [18.8, -28.9, 0.4],
    [18.8, -24.7, 0.4],
  ];
  plazaUrnCoords.forEach(([fx, fz, rad], idx) => {
    addRoundGardenUrnPlanter(batch, fx, y0 + 0.03, fz, rad, idx + 14);
    upperCircleColliders.push({ x: fx, z: fz, radius: rad + 0.08, jumpTopY: y0 + 0.62 });
  });

  // Water jars verified clear of every building plinth, wing, tower, bike & flower bed!
  const jarCoords: [number, number, string][] = [
    [11.55, -35.85, '#A95638'],
    [16.55, -36.05, '#4E8E96'],
    [15.2, -16.4, '#B8623D'],
    [21.8, -32.2, '#538FA1'],
    [9.0, -34.0, '#A15135'],
  ];
  for (const [jx, jz, col] of jarCoords) {
    addWaterJar(batch, null, jx, y0 + 0.03, jz, col, 1.05);
    upperCircleColliders.push({ x: jx, z: jz, radius: 0.32, jumpTopY: y0 + 0.58 });
  }

  // Handcarts tucked neatly to the side (ZERO doorway obstruction!)
  addHandcart(batch, upperCircleColliders, 15.0, y0 + 0.04, -14.5, -0.25, 'produce');
  addHandcart(batch, upperCircleColliders, 22.6, y0 + 0.04, -22.2, -1.2, 'crates');
  addHandcart(batch, upperCircleColliders, 5.8, y0 + 0.04, -29.8, 1.15, 'ore');

  addBicycle(batch, upperCircleColliders, 11.8, y0 + 0.04, -14.6, 0.35, '#59B4A6');
  addBicycle(batch, upperCircleColliders, 23.6, y0 + 0.04, -28.0, -1.2, '#E47A92');
  addBicycle(batch, upperCircleColliders, 10.4, y0 + 0.04, -33.6, 0.65, '#64B5F6');

  batch.flush(parentGroup);

  return {
    diningSeats,
    tableCenters: [
      { id: 1, x: TABLE_1_CENTER.x, z: TABLE_1_CENTER.z, seatIds: [4, 5, 6, 7] },
      { id: 2, x: TABLE_2_CENTER.x, z: TABLE_2_CENTER.z, seatIds: [8, 9, 10, 11] },
      { id: 3, x: BENCH_1_CENTER.x, z: BENCH_1_CENTER.z, seatIds: bench1SeatIds },
      { id: 4, x: BENCH_2_CENTER.x, z: BENCH_2_CENTER.z, seatIds: bench2SeatIds },
    ],
    questBoardAnchor: {
      x: QUEST_BOARD_POS.x,
      y: y0 + 2.65,
      z: QUEST_BOARD_POS.z,
      groundX: QUEST_BOARD_POS.x,
      groundZ: QUEST_BOARD_POS.z,
    },
    questBoardRayTargets: [questBoardHitBox],
    update: (elapsed: number, activeTownZone = true) => {
      if (!activeTownZone) return;

      fountainCrystal.position.y = y0 + 2.7 + Math.sin(elapsed * 2.1) * 0.07;
      fountainCrystal.rotation.y = elapsed * 0.85;

      const rPulse = (elapsed * 0.65) % 1;
      const rScale = 0.62 + rPulse * 1.15;
      fountainRippleRing.scale.setScalar(rScale);
      (fountainRippleRing.material as THREE.MeshBasicMaterial).opacity =
        (1 - rPulse) * 0.46;

      floatingCreatureEgg.position.y =
        (floatingCreatureEgg.userData.baseY as number) +
        Math.sin(elapsed * 2.0) * 0.08;
      floatingCreatureEgg.rotation.y = elapsed * 0.7;

      const emberScale = 1 + Math.sin(elapsed * 7.5) * 0.1;
      hearthEmberMesh.scale.set(1.25 * emberScale, 0.6 * emberScale, 0.8 * emberScale);
      const flameBob = 1 + Math.sin(elapsed * 11.2 + 0.8) * 0.18;
      hearthFlameMesh.scale.set(0.95 + Math.cos(elapsed * 8.4) * 0.1, flameBob, 0.95);
      hearthFlameMesh.rotation.y = elapsed * 1.4;

      for (let i = 0; i < forgeSmokePuffs.length; i++) {
        const puff = forgeSmokePuffs[i];
        const base = puff.userData.basePos as THREE.Vector3;
        const phase = puff.userData.phase as number;
        const cycle = ((elapsed * 0.45 + phase) % 2.4) / 2.4;
        puff.position.set(
          base.x + Math.sin(elapsed * 1.2 + phase) * 0.18,
          base.y + cycle * 1.55,
          base.z + Math.cos(elapsed * 1.0 + phase) * 0.14,
        );
        const s = (0.7 + cycle * 0.85) * (1 - cycle * 0.3);
        puff.scale.setScalar(Math.max(0.15, s));
      }
    },
  };
}
