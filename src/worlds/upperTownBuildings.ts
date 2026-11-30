import * as THREE from 'three';
import { createToonMaterial } from '../engine/materials';
import { CircleCollider, mergeClean } from './islandFloraProps';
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
  update: (elapsed: number) => void;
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
        mat = new THREE.MeshLambertMaterial({ color: b.color });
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
      colliders.push({ x: wx, z: wz, radius: rad });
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
) {
  const [wx, wz] = localToWorldXZ(cx, cz, rotY, lx, lz);
  addRotatedBoxColliders(colliders, wx, wz, rotY, width, depth);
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
  const pts: [number, number][] = [
    [2.2, 14.4],
    [4.4, 15.8],
    [4.8, 17.8],
    [3.4, 21.0],
    [-1.2, 22.0],
    [-1.2, 24.4],
    [3.2, 25.0],
    [4.8, 34.4],
    [10.4, 38.2],
    [19.8, 38.0],
    [26.2, 32.4],
    [27.2, 24.8],
    [25.0, 18.4],
    [19.2, 14.8],
    [12.0, 15.6],
    [6.6, 13.8],
    [2.6, 13.2],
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

  // Planter body + projecting rim + recessed soil (-0.025m inside rim -> zero Z-fighting)
  batch.toon(frameColor, new THREE.BoxGeometry(w, h, d), localMat, 0, h * 0.5, 0);
  batch.toon(rimColor, new THREE.BoxGeometry(w + 0.09, 0.08, d + 0.09), localMat, 0, h + 0.02, 0);
  batch.lambert(
    '#5E3F2C',
    new THREE.BoxGeometry(Math.max(0.18, w - 0.12), 0.05, Math.max(0.16, d - 0.12)),
    localMat,
    0,
    h + 0.01,
    0,
  );
  // Corner trim posts for crisp craftsmanship
  for (const cx of [-w * 0.46, w * 0.46]) {
    for (const cz of [-d * 0.46, d * 0.46]) {
      batch.toon(rimColor, new THREE.BoxGeometry(0.08, h + 0.04, 0.08), localMat, cx, h * 0.5, cz);
    }
  }

  const cols = Math.max(2, Math.round(w / 0.34));
  const rows = Math.max(1, Math.round(d / 0.36));

  for (let ix = 0; ix < cols; ix++) {
    const fx = -w * 0.36 + (cols === 1 ? 0 : (ix / (cols - 1)) * w * 0.72);
    for (let iz = 0; iz < rows; iz++) {
      const fz = -d * 0.22 + (rows === 1 ? 0 : (iz / (rows - 1)) * d * 0.44);
      const idx = seed + ix * 3 + iz * 5;
      const baseTop = h + 0.03;

      // 1) Crisp radiating pointed grass / fern leaf blades
      for (let b = 0; b < 5; b++) {
        const ba = (b / 5) * Math.PI * 2 + idx * 0.45;
        const bladeH = 0.19 + (b % 2) * 0.06;
        const leafCol = b % 2 === 0 ? '#50A94E' : '#6CC862';
        batch.toon(
          leafCol,
          new THREE.ConeGeometry(0.032, bladeH, 4),
          localMat,
          fx + Math.cos(ba) * 0.055,
          baseTop + bladeH * 0.36,
          fz + Math.sin(ba) * 0.055,
          Math.sin(ba) * 0.55,
          ba,
          -Math.cos(ba) * 0.55,
        );
      }

      // 2) Detailed Floral Variety: 5-petal Cosmos, Tulip Cup, or Lavender Spike
      const kind = idx % 3;
      const bloomCol = FLOWER_BLOOM_COLORS[idx % FLOWER_BLOOM_COLORS.length];
      if (kind === 0) {
        // 5-Petal Daisy / Cosmos Blossom on slender green stem
        const stemH = 0.22 + (ix % 2) * 0.05;
        batch.toon('#479448', new THREE.CylinderGeometry(0.011, 0.014, stemH, 5), localMat, fx, baseTop + stemH * 0.5, fz);
        const headY = baseTop + stemH + 0.015;
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2 + idx * 0.3;
          batch.toon(
            bloomCol,
            new THREE.SphereGeometry(0.042, 6, 4),
            localMat,
            fx + Math.cos(pa) * 0.052,
            headY,
            fz + Math.sin(pa) * 0.052,
            0,
            -pa,
            0,
            1.28,
            0.38,
            0.76,
          );
        }
        batch.toon('#FACC15', new THREE.SphereGeometry(0.03, 6, 5), localMat, fx, headY + 0.012, fz);
      } else if (kind === 1) {
        // 3-Petal Tulip Cup on tall stem
        const stemH = 0.25;
        batch.toon('#479448', new THREE.CylinderGeometry(0.012, 0.015, stemH, 5), localMat, fx, baseTop + stemH * 0.5, fz);
        for (let p = 0; p < 3; p++) {
          const pa = (p / 3) * Math.PI * 2;
          batch.toon(
            bloomCol,
            new THREE.SphereGeometry(0.045, 6, 5),
            localMat,
            fx + Math.cos(pa) * 0.022,
            baseTop + stemH + 0.035,
            fz + Math.sin(pa) * 0.022,
            Math.sin(pa) * 0.22,
            pa,
            -Math.cos(pa) * 0.22,
            0.85,
            1.35,
            0.75,
          );
        }
      } else {
        // Lavender / Delphinium Floret Spike
        const stemH = 0.28;
        batch.toon('#479448', new THREE.CylinderGeometry(0.011, 0.014, stemH, 5), localMat, fx, baseTop + stemH * 0.5, fz);
        const spikeCol = idx % 2 === 0 ? '#A78BFA' : '#F472B6';
        for (let k = 0; k < 4; k++) {
          const ka = k * 1.65;
          batch.toon(
            spikeCol,
            new THREE.SphereGeometry(0.032, 6, 4),
            localMat,
            fx + Math.cos(ka) * 0.024,
            baseTop + 0.16 + k * 0.042,
            fz + Math.sin(ka) * 0.024,
          );
        }
      }
    }

    // Trailing Ivy Vines spilling delicately over the front rim
    if (ix % 2 === 0) {
      batch.toon(
        '#57B554',
        new THREE.ConeGeometry(0.038, 0.14, 4),
        localMat,
        fx,
        h - 0.03,
        d * 0.5 + 0.055,
        Math.PI * 0.85,
        0,
        0,
      );
      batch.toon(
        '#6CD165',
        new THREE.ConeGeometry(0.03, 0.11, 4),
        localMat,
        fx + 0.06,
        h - 0.08,
        d * 0.5 + 0.065,
        Math.PI * 0.9,
        0,
        0.18,
      );
    }
  }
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

  colliders.push({ x, z, radius: 0.76 });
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

  colliders.push({ x, z, radius: 0.54 });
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
  addRotatedBoxColliders(colliders, backX, backZ, rotY, 1.65, 0.28);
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
  batch.toon(bodyCol, new THREE.BoxGeometry(cw, 0.78, cd), m, lx, 0.45, lz);
  batch.toon(topCol, new THREE.BoxGeometry(cw + 0.1, 0.08, cd + 0.12), m, lx, 0.87, lz);
  batch.toon('#6E472B', new THREE.BoxGeometry(cw - 0.16, 0.56, 0.04), m, lx, 0.46, lz + cd * 0.5 + 0.01);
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
  batch.toon(timber, new THREE.BoxGeometry(w2 + 0.14, topCollarH, d2 + 0.14), m, 0, h - topCollarH * 0.5, 0);

  // 4. DETAILED RECESSED WINDOWS ON 2ND STORY FRONT & SIDES
  const winY = upperBase + upperBodyH * 0.5;
  for (const wx of [-w2 * 0.28, w2 * 0.28]) {
    addDetailedWindow(batch, m, wx, winY, d2 * 0.5, 0, shutterColor, true, Math.round(cx + wx * 7));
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

  const vinePromenadeStones: [number, number, number][] = [
    [2.6, -13.7, 0.65],
    [4.4, -14.5, 0.72],
    [6.1, -15.4, 0.68],
    [7.5, -16.6, 0.64],
    [0.2, -23.1, 0.65],
    [2.2, -23.2, 0.68],
    [4.2, -23.4, 0.66],
  ];
  for (const [sx, sz, sr] of vinePromenadeStones) {
    batch.lambert('#CEC6B6', new THREE.CylinderGeometry(sr, sr * 1.05, 0.06, 7), null, sx, y0 + 0.026, sz, 0, sx * 0.7, 0);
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

  // 4 Fountain Corner Stone Planters with detailed botanical flowers
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fx = TOWN_CENTER_X + Math.cos(a) * 3.15;
    const fz = TOWN_CENTER_Z + Math.sin(a) * 3.15;
    addFlowerBox(batch, null, fx, y0 + 0.04, fz, 1.28, 0.5, 0.34, 'stone', i * 3, -a + Math.PI / 2);
    upperCircleColliders.push({ x: fx, z: fz, radius: 0.65 });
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
    batch.lambert('#FAF0D7', new THREE.BoxGeometry(0.42, 0.04, 0.3), m, -0.35, 0.93, -0.45, 0, 0.15, 0);
    batch.toon('#E5B84B', new THREE.CylinderGeometry(0.08, 0.1, 0.24, 8), m, 0.55, 1.03, -0.45);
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
    batch.lambert('#2F74B5', new THREE.BoxGeometry(1.12, 0.04, 0.56), m, 0.45, 0.93, -0.35, 0.08, 0, 0);
    batch.lambert('#E0F2FE', new THREE.BoxGeometry(0.7, 0.05, 0.06), m, 0.45, 0.96, -0.35, 0.08, 0.25, 0);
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

  // [3] XƯỞNG RÈN (Open Blacksmith Forge — Walk-in Blast Furnace, Anvil, Counter & Weapon Rack)
  const forgeSpec = TOWN_SHOP_PLACEMENTS.blacksmith;
  const forgeX = forgeSpec.x;
  const forgeZ = forgeSpec.z;
  let hearthEmberMesh: THREE.Mesh;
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
    // Heavy Stone Blast Furnace & Tall Brick Chimney cleanly tucked inside Left-Back Corner
    batch.toon('#767A82', new THREE.BoxGeometry(1.32, 2.1, 1.22), m, -1.5, 1.1, -0.95);
    batch.toon('#5E6269', new THREE.BoxGeometry(0.95, 3.4, 0.95), m, -2.55, 3.4, -0.95);
    batch.toon('#474B52', new THREE.BoxGeometry(1.12, 0.18, 1.12), m, -2.55, 5.1, -0.95);
    addLocalBoxCollider(upperCircleColliders, forgeX, forgeZ, rotY, -1.5, -0.95, 1.32, 1.22);

    // Forge Counter cleanly in front of Bruno (0.65, -0.92)
    addInteriorCounter(batch, upperCircleColliders, forgeX, forgeZ, rotY, m, 0.65, -0.34, 1.55, 0.58, '#525862', '#8D95A2');
    batch.toon('#CBD5E1', new THREE.BoxGeometry(0.28, 0.08, 0.14), m, 0.4, 0.95, -0.34);
    batch.toon('#38BDF8', new THREE.OctahedronGeometry(0.11, 0), m, 0.92, 0.99, -0.34);

    // Heavy Iron Anvil on Oak Block cleanly inside Front-Left/Center
    batch.toon('#7D5132', new THREE.CylinderGeometry(0.3, 0.34, 0.52, 10), m, -0.75, 0.32, 0.55);
    batch.toon('#3F454F', new THREE.BoxGeometry(0.58, 0.24, 0.3), m, -0.75, 0.7, 0.55);
    batch.toon('#3F454F', new THREE.ConeGeometry(0.13, 0.3, 6), m, -0.38, 0.72, 0.55, 0, 0, -Math.PI / 2);
    batch.toon('#8A5A3B', new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), m, -0.84, 0.86, 0.55, 0, 0.3, Math.PI / 2);
    batch.toon('#94A3B8', new THREE.BoxGeometry(0.14, 0.1, 0.18), m, -0.68, 0.87, 0.5, 0, 0.3, 0);
    addLocalBoxCollider(upperCircleColliders, forgeX, forgeZ, rotY, -0.75, 0.55, 0.8, 0.65);

    // Weapon & Pickaxe Rack along Right Interior Wall + Oak Quench Barrel
    batch.toon('#6C4A33', new THREE.BoxGeometry(0.18, 1.4, 1.2), m, 2.02, 0.76, -0.25);
    batch.toon('#CBD5E1', new THREE.BoxGeometry(0.06, 0.96, 0.1), m, 1.88, 0.92, -0.48);
    batch.toon('#CBD5E1', new THREE.BoxGeometry(0.06, 0.96, 0.1), m, 1.88, 0.92, 0.02);
    addOakBarrel(batch, m, 1.65, 0.075, 0.88, 0.9);
    addLocalBoxCollider(upperCircleColliders, forgeX, forgeZ, rotY, 1.65, 0.88, 0.54, 0.54);

    // Crossed Hammer Signboard proud of 2nd-story beam (z = 2.02)
    batch.toon('#525862', new THREE.BoxGeometry(1.12, 0.56, 0.08), m, 0, 2.8, 2.02);
    batch.toon('#F59E0B', new THREE.BoxGeometry(0.42, 0.12, 0.05), m, 0, 2.8, 2.08, 0, 0, 0.65);
    batch.toon('#F59E0B', new THREE.BoxGeometry(0.42, 0.12, 0.05), m, 0, 2.8, 2.08, 0, 0, -0.65);

    const fm = makeMatrix(forgeX, y0, forgeZ, rotY, 1);
    const emberPos = new THREE.Vector3(-1.5, 0.75, -0.3).applyMatrix4(fm);
    hearthEmberMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 6),
      createToonMaterial('#FFA226', { emissive: '#FF5412', emissiveIntensity: 0.8 }),
    );
    hearthEmberMesh.scale.set(1.2, 0.65, 0.85);
    hearthEmberMesh.position.copy(emberPos);
    parentGroup.add(hearthEmberMesh);

    const smokeOrigin = new THREE.Vector3(-2.55, 5.25, -0.95).applyMatrix4(fm);
    const smokeMat = createToonMaterial('#E2E8F0', { transparent: true, opacity: 0.65 });
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22 + i * 0.04, 7, 5), smokeMat);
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
    });
    addInteriorCounter(batch, upperCircleColliders, x, z, rotY, m, 0.62, -0.45, 2.2, 0.68, '#8A522E', '#DFAD72');
    batch.toon('#474D57', new THREE.CylinderGeometry(0.2, 0.22, 0.22, 10), m, 0.1, 1.02, -0.45);
    batch.toon('#FFFDF8', new THREE.CylinderGeometry(0.16, 0.12, 0.05, 10), m, 0.95, 0.94, -0.45);
    batch.toon('#E68A3E', new THREE.SphereGeometry(0.11, 7, 5), m, 0.95, 1.0, -0.45, 0, 0, 0, 1.2, 0.7, 0.9);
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
    upperCircleColliders.push({ x: tbl.x, z: tbl.z, radius: 0.6 });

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
    batch.toon('#F6D58E', new THREE.CylinderGeometry(0.26, 0.26, 0.04, 12), m, -0.8, 0.93, -0.45);
    batch.toon('#F6D58E', new THREE.CylinderGeometry(0.13, 0.14, 0.12, 10), m, -0.8, 0.99, -0.45);
    batch.toon('#EC4899', new THREE.CylinderGeometry(0.145, 0.145, 0.04, 10), m, -0.8, 0.96, -0.45);
    batch.toon('#9E5B3A', new THREE.BoxGeometry(0.28, 0.24, 0.16), m, 0.15, 1.03, -0.45);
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
    batch.toon('#E11D48', new THREE.CylinderGeometry(0.09, 0.09, 0.54, 8), m, 1.75, 0.72, 0.4, Math.PI / 2, 0, 0);
    batch.toon('#38BDF8', new THREE.CylinderGeometry(0.09, 0.09, 0.54, 8), m, 1.75, 0.88, 0.55, Math.PI / 2, 0, 0);
    batch.toon('#FBBF24', new THREE.CylinderGeometry(0.09, 0.09, 0.54, 8), m, 1.75, 0.72, 0.7, Math.PI / 2, 0, 0);
    addLocalBoxCollider(upperCircleColliders, x, z, rotY, 1.75, 0.55, 0.55, 0.85);
    batch.toon('#8A5A3B', new THREE.BoxGeometry(1.14, 0.56, 0.08), m, 0, 2.84, 2.02);
    batch.toon('#F9A8D4', new THREE.ConeGeometry(0.18, 0.34, 8), m, 0, 2.8, 2.08);
  }

  // [8] CỬA HÀNG THÚ CƯNG (Open Pet Shop — Facing WSW toward Fountain!)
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
    addInteriorCounter(batch, upperCircleColliders, x, z, rotY, m, -0.45, -0.5, 1.9, 0.65);
    batch.toon('#C68B53', new THREE.BoxGeometry(0.84, 0.58, 0.76), m, -1.45, 0.36, 0.62);
    const dogRoof = createPitchedRoofPrism(1.02, 0.44, 0.92);
    batch.toon('#D95D5D', dogRoof, m, -1.45, 0.65, 0.62);
    batch.lambert('#3B2A1E', new THREE.CylinderGeometry(0.17, 0.17, 0.06, 10), m, -1.45, 0.3, 0.99, Math.PI / 2, 0, 0);
    addLocalBoxCollider(upperCircleColliders, x, z, rotY, -1.45, 0.62, 0.9, 0.8);
    batch.toon('#38BDF8', new THREE.CylinderGeometry(0.14, 0.16, 0.1, 10), m, 1.38, 0.12, 0.75);
    batch.toon('#FB923C', new THREE.CylinderGeometry(0.14, 0.16, 0.1, 10), m, 1.74, 0.12, 0.75);
    batch.toon('#F43F5E', new THREE.SphereGeometry(0.12, 8, 6), m, 1.56, 0.19, 1.05);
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
    });
    batch.toon('#979084', new THREE.CylinderGeometry(1.02, 1.06, 0.52, 14), m, 2.68, 0.26, -0.2);
    batch.toon('#F6ECD7', new THREE.CylinderGeometry(0.92, 0.98, 3.35, 14), m, 2.68, 2.18, -0.2);
    batch.toon('#26767B', new THREE.ConeGeometry(1.2, 1.85, 14), m, 2.68, 4.74, -0.2);
    batch.toon('#F6C953', new THREE.SphereGeometry(0.14, 8, 6), m, 2.68, 5.72, -0.2);
    const [txW, tzW] = localToWorldXZ(eggShopX, eggShopZ, rotY, 2.68, -0.2);
    upperCircleColliders.push({ x: txW, z: tzW, radius: 1.08 });

    addInteriorCounter(batch, upperCircleColliders, eggShopX, eggShopZ, rotY, m, -0.35, -0.5, 1.85, 0.65);
    batch.toon('#C6BEB0', new THREE.CylinderGeometry(0.42, 0.5, 0.66, 12), m, -1.35, 0.4, 0.58);
    addLocalBoxCollider(upperCircleColliders, eggShopX, eggShopZ, rotY, -1.35, 0.58, 0.85, 0.85);
    batch.toon('#C99252', new THREE.TorusGeometry(0.38, 0.12, 7, 14), m, 1.48, 0.21, 0.72, Math.PI / 2, 0, 0);
    batch.toon('#A67139', new THREE.CylinderGeometry(0.38, 0.3, 0.14, 12), m, 1.48, 0.15, 0.72);
    for (const [ex, ez, col] of [
      [1.34, 0.66, '#FFB3C6'],
      [1.62, 0.68, '#A0E7E5'],
      [1.48, 0.86, '#FDE68A'],
    ] as [number, number, string][]) {
      batch.toon(col, new THREE.SphereGeometry(0.135, 9, 7), m, ex, 0.32, ez, 0, 0, 0, 0.85, 1.24, 0.85);
    }
    addLocalBoxCollider(upperCircleColliders, eggShopX, eggShopZ, rotY, 1.48, 0.72, 0.85, 0.85);

    batch.toon('#8A5A3B', new THREE.BoxGeometry(1.12, 0.56, 0.08), m, 0, 2.8, 2.02);
    batch.toon('#FFF7E2', new THREE.SphereGeometry(0.24, 10, 8), m, 0, 2.82, 2.12, 0, 0, 0, 0.85, 1.25, 0.7);
    batch.toon('#4ECDC4', new THREE.SphereGeometry(0.06, 7, 5), m, -0.07, 2.9, 2.27);
    batch.toon('#FF94B2', new THREE.SphereGeometry(0.055, 7, 5), m, 0.08, 2.74, 2.26);

    const eggLocal = makeMatrix(eggShopX, y0, eggShopZ, rotY, 1);
    const eggWorld = new THREE.Vector3(-1.35, 1.22, 0.58).applyMatrix4(eggLocal);
    floatingCreatureEgg = new THREE.Group();
    floatingCreatureEgg.position.copy(eggWorld);
    floatingCreatureEgg.userData.baseY = eggWorld.y;

    const eggShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 14, 12),
      createToonMaterial('#FFF8E7'),
    );
    eggShell.scale.set(0.84, 1.28, 0.84);
    floatingCreatureEgg.add(eggShell);

    const spotPositions: [number, number, number, string][] = [
      [0.2, 0.12, 0.14, '#7DD3FC'],
      [-0.18, -0.05, 0.18, '#F9A8D4'],
      [0.05, -0.15, -0.22, '#6EE7B7'],
      [-0.15, 0.22, -0.12, '#FCD34D'],
      [0.02, 0.28, 0.15, '#A78BFA'],
    ];
    for (const [sx, sy, sz, scol] of spotPositions) {
      const spot = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 7, 6),
        createToonMaterial(scol),
      );
      spot.scale.set(1.0, 0.9, 0.55);
      spot.position.set(sx, sy, sz);
      spot.lookAt(sx * 2, sy * 2, sz * 2);
      floatingCreatureEgg.add(spot);
    }
    parentGroup.add(floatingCreatureEgg);
  }

  // ---------------------------------------------------------------------------
  // 5. CONNECTING STONE GARDEN WALLS & BOTANICAL FLOWER BEDS BETWEEN SHOPS
  // ---------------------------------------------------------------------------
  const connectorWalls: [number, number, number, number, number][] = [
    [2.4, -22.8, 2.2, -24.2, 1],
    [2.8, -30.2, 3.6, -31.8, 2],
    [8.4, -36.4, 9.6, -37.6, 3],
    [18.6, -38.4, 19.6, -37.8, 4],
    [23.8, -34.4, 24.6, -33.4, 5],
    [26.4, -28.2, 26.6, -27.2, 6],
    [25.8, -22.2, 25.2, -21.2, 7],
    [21.6, -16.8, 20.8, -16.2, 8],
  ];
  for (const [x1, z1, x2, z2, seed] of connectorWalls) {
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const len = Math.max(1.1, Math.hypot(x2 - x1, z2 - z1));
    const yaw = -Math.atan2(z2 - z1, x2 - x1);
    const wm = makeMatrix(mx, y0 + 0.03, mz, yaw, 1);
    batch.toon('#A39C90', new THREE.BoxGeometry(len, 0.85, 0.36), wm, 0, 0.425, 0);
    batch.toon('#C6BEB0', new THREE.BoxGeometry(len + 0.1, 0.1, 0.44), wm, 0, 0.88, 0);
    addFlowerBox(batch, wm, 0, 0, 0.36, len * 0.86, 0.36, 0.32, 'stone', seed);
    upperCircleColliders.push({ x: mx, z: mz, radius: 0.6 });
  }

  // ---------------------------------------------------------------------------
  // 6. 2 SITTABLE PLAZA BENCHES, STREET LAMPS, BOTANICAL PLANTERS, JARS, CARTS, BIKES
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
    [5.8, -15.4, 0.8],
    [7.2, -24.2, 0.2],
  ];
  for (const [lx, lz, lrot] of lampSpecs) {
    addStreetLamp(batch, upperCircleColliders, lx, y0 + 0.03, lz, lrot);
  }

  const extraPlanters: [number, number, number, number, 'stone' | 'wood'][] = [
    [12.0, -33.2, 1.4, 0, 'stone'],
    [17.0, -33.2, 1.4, 0, 'stone'],
    [20.8, -28.0, 1.15, -1.1, 'wood'],
    [19.4, -21.0, 1.15, -0.9, 'stone'],
  ];
  extraPlanters.forEach(([fx, fz, w, rot, st], idx) => {
    addFlowerBox(batch, null, fx, y0 + 0.03, fz, w, 0.48, 0.34, st, idx + 14, rot);
    upperCircleColliders.push({ x: fx, z: fz, radius: w * 0.46 });
  });

  const jarCoords: [number, number, string][] = [
    [11.2, -36.6, '#A95638'],
    [17.2, -36.6, '#4E8E96'],
    [14.2, -16.6, '#B8623D'],
    [23.8, -33.2, '#538FA1'],
    [9.8, -35.4, '#A15135'],
  ];
  for (const [jx, jz, col] of jarCoords) {
    addWaterJar(batch, null, jx, y0 + 0.03, jz, col, 1.05);
    upperCircleColliders.push({ x: jx, z: jz, radius: 0.32 });
  }

  addHandcart(batch, upperCircleColliders, 15.2, y0 + 0.04, -15.6, -0.4, 'produce');
  addHandcart(batch, upperCircleColliders, 20.8, y0 + 0.04, -23.6, -1.1, 'crates');
  addHandcart(batch, upperCircleColliders, 8.2, y0 + 0.04, -31.0, 0.9, 'ore');

  addBicycle(batch, upperCircleColliders, 7.6, y0 + 0.04, -16.6, 0.5, '#59B4A6');
  addBicycle(batch, upperCircleColliders, 23.6, y0 + 0.04, -28.0, -1.2, '#E47A92');
  addBicycle(batch, upperCircleColliders, 17.2, y0 + 0.04, -35.8, -0.5, '#64B5F6');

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
    update: (elapsed: number) => {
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
      hearthEmberMesh.scale.set(1.2 * emberScale, 0.65 * emberScale, 0.85 * emberScale);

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
