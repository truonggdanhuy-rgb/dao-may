import * as THREE from 'three';
import { createToonMaterial } from '../../engine/materials';
import { buildSea3DMesh, SeaRigHandle } from './seaAssets';
import {
  computeSeaXuValue,
  pickSeaForOceanSwimmer,
  pickSeaForTongsZone,
  rollSeaWeight,
  SeaCreatureDef,
} from './seaCatalog';

export interface CaughtSeaRoll {
  def: SeaCreatureDef;
  weightKg: number;
  xuValue: number;
}

export interface TongsCatchEvalResult {
  caught: CaughtSeaRoll | null;
  missedNearCrawler: boolean;
  nearSwimmingFish: boolean;
}

interface SwimmerSpawn {
  id: number;
  def: SeaCreatureDef;
  rig: SeaRigHandle;
  position: THREE.Vector3;
  yaw: number;
  baseY: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  speed: number;
  phase: number;
  pauseTimer: number;
}

type CrawlerSlotState = 'active' | 'scurry' | 'fleeing' | 'cooldown';

interface TongsCrawlerSlot {
  id: number;
  zone: 'beach' | 'seabed';
  def: SeaCreatureDef;
  rig: SeaRigHandle | null;
  alertGroup: THREE.Group;
  state: CrawlerSlotState;
  x: number;
  y: number;
  z: number;
  yaw: number;
  anchorAx: number;
  anchorAz: number;
  anchorBx: number;
  anchorBz: number;
  moveT: number;
  moveDir: 1 | -1;
  pauseTimer: number;
  speed: number;
  phase: number;
  scurryTimer: number;
  scurryDuration: number;
  scurryStartX: number;
  scurryStartY: number;
  scurryStartZ: number;
  scurryTargetX: number;
  scurryTargetY: number;
  scurryTargetZ: number;
  startleCount: number;
  startleGraceTimer: number;
  alertTimer: number;
  fleeTimer: number;
  fleeVx: number;
  fleeVy: number;
  fleeVz: number;
  cooldownTimer: number;
}

const DRY_ISLAND_SAFE_R = 12.8;
const OCEAN_MIN_R = 14.2;
const OCEAN_MAX_R = 46.5;
const SEABED_TONGS_MIN_R = 13.6;
const SEABED_TONGS_MAX_R = 44.0;
const BEACH_TONGS_MIN_R = 3.6;
const BEACH_TONGS_MAX_R = 9.15;

// Keep beach crawlers off palm trunks, bushes, picnic mat, and dock corridor
const BEACH_OBSTACLES: ReadonlyArray<readonly [number, number, number]> = [
  [-0.8, -0.6, 2.45], // Picnic mat + cushions
  [-4.3, -3.5, 1.05],
  [-5.5, 2.4, 1.0],
  [2.7, -5.0, 1.05],
  [4.2, 4.3, 1.0],
  [-1.4, 5.6, 1.0],
  [-3.4, -4.5, 1.0],
  [-4.8, 1.4, 0.95],
  [1.8, -5.5, 0.95],
  [3.4, 4.9, 0.95],
  [-2.5, 5.0, 0.95],
  [-6.0, -0.8, 0.95],
];

function disposeGroup(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else {
        mat?.dispose();
      }
    }
  });
}

function segmentMinRadiusSq(ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return ax * ax + az * az;
  const t = THREE.MathUtils.clamp(-(ax * vx + az * vz) / lenSq, 0, 1);
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return cx * cx + cz * cz;
}

function isInsideBeachObstacle(x: number, z: number): boolean {
  if (x > 5.4 && Math.abs(z) < 3.05) return true;
  for (let i = 0; i < BEACH_OBSTACLES.length; i++) {
    const [ox, oz, or] = BEACH_OBSTACLES[i];
    if (Math.hypot(x - ox, z - oz) < or) return true;
  }
  return false;
}

function isInsideSeabedLandmark(x: number, z: number): boolean {
  if (x > 6.8 && x < 18.8 && Math.abs(z) < 3.2) return true;
  if (Math.hypot(x + 18.5, z + 14.5) < 4.4) return true;
  if (Math.hypot(x + 16.0, z - 12.0) < 3.0) return true;
  return false;
}

function buildExclamationBadge(): THREE.Group {
  const g = new THREE.Group();
  const bubbleMat = createToonMaterial('#FFFDF7');
  const ringMat = createToonMaterial('#F59E0B');
  const markMat = createToonMaterial('#DC2626');

  const backing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.036, 14),
    bubbleMat,
  );
  backing.rotation.x = Math.PI / 2;
  backing.scale.set(0.95, 1.0, 1.18);
  g.add(backing);

  const border = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.018, 6, 18),
    ringMat,
  );
  border.scale.set(0.95, 1.18, 1.0);
  g.add(border);

  const bar = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.024, 0.09, 4, 6),
    markMat,
  );
  bar.position.set(0, 0.04, 0.024);
  g.add(bar);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), markMat);
  dot.position.set(0, -0.072, 0.024);
  g.add(dot);

  g.visible = false;
  return g;
}

/**
 * Manages Đảo San Hô wildlife with a strict split:
 * - Ambient ocean swimmers (`catchMethod === 'rod'`): non-interactive for Kẹp; caught with Cần câu.
 * - Interactive beach & seabed crawlers / living corals (`catchMethod === 'tongs'`):
 *   have Play Together-style `!` startle + scurry/burrow-flee mechanics and are caught with Kẹp biển!
 */
export class SeaCreatureManager {
  public readonly group = new THREE.Group();
  private swimmers: SwimmerSpawn[] = [];
  private crawlers: TongsCrawlerSlot[] = [];
  private nextId = 1;
  private swimmerRespawnTimer = 0;
  private maxSwimmers = 20;
  private getSeabedHeight: (x: number, z: number) => number;

  constructor(getSeabedHeight: (x: number, z: number) => number) {
    this.getSeabedHeight = getSeabedHeight;
    this.seedInitialSpawns();
  }

  private pickSafeOceanPoint(
    fromX?: number,
    fromZ?: number,
    minR = OCEAN_MIN_R,
    maxR = OCEAN_MAX_R,
  ): { x: number; z: number; floorY: number } {
    const fromAngle =
      fromX !== undefined && fromZ !== undefined ? Math.atan2(fromZ, fromX) : null;

    for (let attempt = 0; attempt < 28; attempt++) {
      const ang =
        fromAngle !== null
          ? fromAngle + (Math.random() - 0.5) * (Math.PI * 0.88)
          : Math.random() * Math.PI * 2;
      const r = minR + Math.random() * (maxR - minR);
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;

      if (isInsideSeabedLandmark(x, z)) continue;
      if (fromX !== undefined && fromZ !== undefined) {
        if (segmentMinRadiusSq(fromX, fromZ, x, z) < DRY_ISLAND_SAFE_R * DRY_ISLAND_SAFE_R) {
          continue;
        }
      }

      const floorY = this.getSeabedHeight(x, z);
      if (floorY <= -1.9) {
        return { x, z, floorY };
      }
    }

    const baseAng = fromAngle !== null ? fromAngle + 0.55 : Math.PI * 0.85;
    const fx = Math.cos(baseAng) * 21.5;
    const fz = Math.sin(baseAng) * 21.5;
    return { x: fx, z: fz, floorY: Math.min(-2.8, this.getSeabedHeight(fx, fz)) };
  }

  private pickSafeBeachPoint(
    avoidX?: number,
    avoidZ?: number,
  ): { x: number; z: number; floorY: number } {
    let best = { x: -4.2, z: -6.4, floorY: this.getSeabedHeight(-4.2, -6.4) };
    let bestScore = -1;

    for (let attempt = 0; attempt < 36; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const r =
        BEACH_TONGS_MIN_R +
        Math.random() * (BEACH_TONGS_MAX_R - BEACH_TONGS_MIN_R);
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      if (isInsideBeachObstacle(x, z)) continue;

      const floorY = this.getSeabedHeight(x, z);
      if (floorY < -0.02) continue;

      const distAvoid =
        avoidX !== undefined && avoidZ !== undefined
          ? Math.hypot(x - avoidX, z - avoidZ)
          : 10;
      if (distAvoid > bestScore) {
        bestScore = distAvoid;
        best = { x, z, floorY };
        if (distAvoid >= 4.2) break;
      }
    }
    return best;
  }

  private pickSafeCrawlerPoint(
    zone: 'beach' | 'seabed',
    avoidX?: number,
    avoidZ?: number,
  ): { x: number; z: number; floorY: number } {
    if (zone === 'beach') {
      return this.pickSafeBeachPoint(avoidX, avoidZ);
    }
    let best = { x: -8.0, z: 16.5, floorY: this.getSeabedHeight(-8.0, 16.5) };
    let bestScore = -1;
    for (let attempt = 0; attempt < 36; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const r =
        SEABED_TONGS_MIN_R +
        Math.random() * (SEABED_TONGS_MAX_R - SEABED_TONGS_MIN_R);
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      if (isInsideSeabedLandmark(x, z)) continue;
      const floorY = this.getSeabedHeight(x, z);
      if (floorY > -1.9) continue;

      const distAvoid =
        avoidX !== undefined && avoidZ !== undefined
          ? Math.hypot(x - avoidX, z - avoidZ)
          : 12;
      if (distAvoid > bestScore) {
        bestScore = distAvoid;
        best = { x, z, floorY };
        if (distAvoid >= 5.2) break;
      }
    }
    return best;
  }

  private spawnSwimmer() {
    if (this.swimmers.length >= this.maxSwimmers) return;
    const def = pickSeaForOceanSwimmer();
    const isGiantWhale =
      def.id === 'sea_blue_whale' ||
      def.id === 'sea_sperm_whale' ||
      def.id === 'sea_whale_shark';
    const minR = isGiantWhale
      ? 22.0
      : def.behavior === 'glide' || def.rarity === 'rare'
        ? 16.2
        : OCEAN_MIN_R;
    const pt = this.pickSafeOceanPoint(undefined, undefined, minR, OCEAN_MAX_R);

    let spawnY = Math.min(-1.15, pt.floorY + 1.25);
    if (def.behavior === 'glide') {
      const maxCeil = Math.min(-1.25, pt.floorY + 4.4);
      const minFloor = pt.floorY + 1.5;
      spawnY =
        maxCeil > minFloor
          ? minFloor + Math.random() * (maxCeil - minFloor)
          : Math.min(-1.25, pt.floorY + 1.55);
    } else {
      const maxCeil = Math.min(-0.95, pt.floorY + 3.8);
      const minFloor = pt.floorY + 0.9;
      spawnY =
        maxCeil > minFloor
          ? minFloor + Math.random() * (maxCeil - minFloor)
          : Math.min(-0.95, pt.floorY + 0.95);
    }

    const rig = buildSea3DMesh(def.id);
    const scaleBoost = isGiantWhale ? 1.85 : def.carryMode === 'hug' ? 1.28 : 1.12;
    rig.root.scale.setScalar(scaleBoost);
    rig.root.position.set(pt.x, spawnY, pt.z);
    const yaw = Math.random() * Math.PI * 2;
    rig.root.rotation.y = yaw;
    this.group.add(rig.root);

    const nextTarget = this.pickSafeOceanPoint(pt.x, pt.z, minR, OCEAN_MAX_R);
    this.swimmers.push({
      id: this.nextId++,
      def,
      rig,
      position: rig.root.position,
      yaw,
      baseY: spawnY,
      targetX: nextTarget.x,
      targetY: spawnY,
      targetZ: nextTarget.z,
      speed:
        def.behavior === 'glide'
          ? isGiantWhale
            ? 1.5 + Math.random() * 0.45
            : 1.8 + Math.random() * 0.65
          : 1.0 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      pauseTimer: Math.random() * 1.4,
    });
  }

  private buildPatrolEndForCrawler(
    zone: 'beach' | 'seabed',
    ax: number,
    az: number,
  ): { bx: number; bz: number } {
    const span = zone === 'beach' ? 1.55 : 2.35;
    for (let attempt = 0; attempt < 12; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const bx = ax + Math.cos(ang) * span;
      const bz = az + Math.sin(ang) * span;
      const r = Math.hypot(bx, bz);
      if (zone === 'beach') {
        if (
          r >= BEACH_TONGS_MIN_R &&
          r <= BEACH_TONGS_MAX_R &&
          !isInsideBeachObstacle(bx, bz) &&
          this.getSeabedHeight(bx, bz) >= -0.02
        ) {
          return { bx, bz };
        }
      } else {
        if (
          r >= SEABED_TONGS_MIN_R &&
          r <= SEABED_TONGS_MAX_R &&
          !isInsideSeabedLandmark(bx, bz) &&
          this.getSeabedHeight(bx, bz) <= -1.9
        ) {
          return { bx, bz };
        }
      }
    }
    return { bx: ax, bz: az };
  }

  private populateCrawlerSlot(
    slot: TongsCrawlerSlot,
    avoidX?: number,
    avoidZ?: number,
  ) {
    if (slot.rig) {
      this.group.remove(slot.rig.root);
      disposeGroup(slot.rig.root);
      slot.rig = null;
    }

    const def = pickSeaForTongsZone(slot.zone);
    const pt = this.pickSafeCrawlerPoint(slot.zone, avoidX, avoidZ);
    const endPt = this.buildPatrolEndForCrawler(slot.zone, pt.x, pt.z);

    const rig = buildSea3DMesh(def.id);
    const scaleBoost =
      slot.zone === 'beach'
        ? 1.18
        : def.carryMode === 'hug'
          ? 1.24
          : 1.16;
    rig.root.scale.setScalar(scaleBoost);

    const restY =
      slot.zone === 'beach' ? pt.floorY + 0.04 : pt.floorY + 0.09;
    const yaw = Math.atan2(endPt.bx - pt.x, endPt.bz - pt.z);
    rig.root.position.set(pt.x, restY, pt.z);
    rig.root.rotation.y = yaw;
    this.group.add(rig.root);

    slot.def = def;
    slot.rig = rig;
    slot.state = 'active';
    slot.x = pt.x;
    slot.y = restY;
    slot.z = pt.z;
    slot.yaw = yaw;
    slot.anchorAx = pt.x;
    slot.anchorAz = pt.z;
    slot.anchorBx = endPt.bx;
    slot.anchorBz = endPt.bz;
    slot.moveT = Math.random();
    slot.moveDir = Math.random() < 0.5 ? 1 : -1;
    slot.pauseTimer = Math.random() * 1.4;
    slot.speed =
      def.behavior === 'perch_coral'
        ? 0
        : slot.zone === 'beach'
          ? 0.62 + Math.random() * 0.42
          : 0.48 + Math.random() * 0.34;
    slot.startleCount = 0;
    slot.startleGraceTimer = 0.7;
    slot.alertTimer = 0;
    slot.alertGroup.visible = false;
  }

  private createCrawlerSlot(zone: 'beach' | 'seabed'): TongsCrawlerSlot {
    const alertGroup = buildExclamationBadge();
    this.group.add(alertGroup);
    const def = pickSeaForTongsZone(zone);
    const slot: TongsCrawlerSlot = {
      id: this.nextId++,
      zone,
      def,
      rig: null,
      alertGroup,
      state: 'active',
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      anchorAx: 0,
      anchorAz: 0,
      anchorBx: 0,
      anchorBz: 0,
      moveT: 0,
      moveDir: 1,
      pauseTimer: 0,
      speed: 0.5,
      phase: Math.random() * Math.PI * 2,
      scurryTimer: 0,
      scurryDuration: 0.48,
      scurryStartX: 0,
      scurryStartY: 0,
      scurryStartZ: 0,
      scurryTargetX: 0,
      scurryTargetY: 0,
      scurryTargetZ: 0,
      startleCount: 0,
      startleGraceTimer: 0,
      alertTimer: 0,
      fleeTimer: 0,
      fleeVx: 0,
      fleeVy: 0,
      fleeVz: 0,
      cooldownTimer: 0,
    };
    this.populateCrawlerSlot(slot);
    return slot;
  }

  private seedInitialSpawns() {
    for (let i = 0; i < this.maxSwimmers; i++) {
      this.spawnSwimmer();
    }
    for (let i = 0; i < 8; i++) {
      this.crawlers.push(this.createCrawlerSlot('beach'));
    }
    for (let i = 0; i < 14; i++) {
      this.crawlers.push(this.createCrawlerSlot('seabed'));
    }
  }

  private putCrawlerOnCooldown(slot: TongsCrawlerSlot) {
    if (slot.rig) {
      this.group.remove(slot.rig.root);
      disposeGroup(slot.rig.root);
      slot.rig = null;
    }
    slot.alertGroup.visible = false;
    slot.alertTimer = 0;
    slot.state = 'cooldown';
    slot.cooldownTimer = 9 + Math.random() * 5;
  }

  private computeSafeScurrySpot(
    slot: TongsCrawlerSlot,
    awayFromX: number,
    awayFromZ: number,
  ): { x: number; y: number; z: number } {
    let dx = slot.x - awayFromX;
    let dz = slot.z - awayFromZ;
    let len = Math.hypot(dx, dz);
    if (len < 0.05) {
      const ang = Math.random() * Math.PI * 2;
      dx = Math.sin(ang);
      dz = Math.cos(ang);
      len = 1;
    }
    const baseAngle = Math.atan2(dx / len, dz / len);
    const angleOffsets = [0, 0.52, -0.52, 1.05, -1.05, 1.75, -1.75, Math.PI];

    let bestX = slot.x;
    let bestZ = slot.z;
    let bestDist = -1;

    for (let i = 0; i < angleOffsets.length; i++) {
      const ang = baseAngle + angleOffsets[i];
      const dist = 2.4 + Math.random() * 1.1;
      const cx = slot.x + Math.sin(ang) * dist;
      const cz = slot.z + Math.cos(ang) * dist;
      const r = Math.hypot(cx, cz);

      if (slot.zone === 'beach') {
        if (r < BEACH_TONGS_MIN_R || r > BEACH_TONGS_MAX_R) continue;
        if (isInsideBeachObstacle(cx, cz)) continue;
        if (this.getSeabedHeight(cx, cz) < -0.02) continue;
      } else {
        if (r < SEABED_TONGS_MIN_R || r > SEABED_TONGS_MAX_R) continue;
        if (isInsideSeabedLandmark(cx, cz)) continue;
        if (this.getSeabedHeight(cx, cz) > -1.9) continue;
      }

      const dFromPlayer = Math.hypot(cx - awayFromX, cz - awayFromZ);
      if (dFromPlayer > bestDist) {
        bestDist = dFromPlayer;
        bestX = cx;
        bestZ = cz;
        if (i === 0 && dFromPlayer >= 3.0) break;
      }
    }

    const floorY = this.getSeabedHeight(bestX, bestZ);
    const targetY = slot.zone === 'beach' ? floorY + 0.04 : floorY + 0.09;
    return { x: bestX, y: targetY, z: bestZ };
  }

  private triggerStartleOrFlee(
    slot: TongsCrawlerSlot,
    awayFromX: number,
    awayFromZ: number,
  ) {
    if (slot.startleCount === 0) {
      slot.startleCount = 1;
      slot.startleGraceTimer = 0.95;
      slot.alertTimer = 1.25;

      const dest = this.computeSafeScurrySpot(slot, awayFromX, awayFromZ);
      slot.state = 'scurry';
      slot.scurryTimer = 0;
      slot.scurryDuration = 0.48;
      slot.scurryStartX = slot.x;
      slot.scurryStartY = slot.y;
      slot.scurryStartZ = slot.z;
      slot.scurryTargetX = dest.x;
      slot.scurryTargetY = dest.y;
      slot.scurryTargetZ = dest.z;
      slot.yaw = Math.atan2(dest.x - slot.x, dest.z - slot.z);

      const nextEnd = this.buildPatrolEndForCrawler(slot.zone, dest.x, dest.z);
      slot.anchorAx = dest.x;
      slot.anchorAz = dest.z;
      slot.anchorBx = nextEnd.bx;
      slot.anchorBz = nextEnd.bz;
      slot.moveT = 0;
      slot.moveDir = 1;
      slot.pauseTimer = 0.25;
    } else {
      this.triggerFlee(slot, awayFromX, awayFromZ);
    }
  }

  private triggerFlee(
    slot: TongsCrawlerSlot,
    awayFromX: number,
    awayFromZ: number,
  ) {
    slot.state = 'fleeing';
    slot.fleeTimer = 0;
    slot.alertTimer = 0.7;
    const dx = slot.x - awayFromX;
    const dz = slot.z - awayFromZ;
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;
    slot.fleeVx = nx * 3.4;
    slot.fleeVy = -0.55; // Burrow down into sand/seabed as it flees!
    slot.fleeVz = nz * 3.4;
    slot.yaw = Math.atan2(slot.fleeVx, slot.fleeVz);
  }

  private animateSeaRig(
    def: SeaCreatureDef,
    rig: SeaRigHandle,
    elapsed: number,
    phase: number,
    speedMult = 1,
  ) {
    const t = elapsed * 2.8 * speedMult + phase;
    if (rig.leftWing && rig.rightWing) {
      const flap = Math.sin(t * 1.35) * 0.42;
      rig.leftWing.rotation.z = flap;
      rig.rightWing.rotation.z = -flap;
    } else if (rig.leftWing) {
      rig.leftWing.rotation.y = Math.sin(t * 2.5) * 0.35;
    }
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(t * 1.8) * 0.25;
    }
    if (rig.bell) {
      const pulse = Math.sin(t * 1.15);
      rig.bell.scale.set(1 + pulse * 0.09, 1 - pulse * 0.08, 1 + pulse * 0.09);
    }
    if (rig.topShell) {
      rig.topShell.rotation.x =
        -0.35 - (Math.sin(t * 0.42) * 0.5 + 0.5) * 0.38;
    }
    if (rig.tentacles) {
      for (let k = 0; k < rig.tentacles.length; k++) {
        const tn = rig.tentacles[k];
        if (def.id === 'sea_eel') {
          tn.position.x =
            Math.sin(elapsed * 5.2 + phase - k * 0.65) * 0.045;
          tn.rotation.y =
            Math.cos(elapsed * 5.2 + phase - k * 0.65) * 0.22;
        } else {
          tn.rotation.x = Math.sin(t * 1.5 + k * 0.7) * 0.24;
        }
      }
    }
    rig.bodyGroup.rotation.z = Math.sin(t * 0.7) * 0.06;
  }

  public update(
    delta: number,
    elapsed: number,
    playerX = 0,
    playerY = 1,
    playerZ = 0,
    playerSpeed = 0,
    camX = playerX,
    camZ = playerZ + 7,
  ) {
    const dt = Math.min(delta, 0.05);

    this.swimmerRespawnTimer += dt;
    if (this.swimmerRespawnTimer >= 1.5) {
      this.swimmerRespawnTimer = 0;
      if (this.swimmers.length < this.maxSwimmers) {
        this.spawnSwimmer();
      }
    }

    // 1. Update non-interactive Ocean Swimmers (caught ONLY with Cần câu)
    for (let i = 0; i < this.swimmers.length; i++) {
      const item = this.swimmers[i];
      if (item.pauseTimer > 0) {
        item.pauseTimer -= dt;
      } else {
        const dx = item.targetX - item.position.x;
        const dz = item.targetZ - item.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.85) {
          const nextPt = this.pickSafeOceanPoint(item.position.x, item.position.z);
          item.targetX = nextPt.x;
          item.targetZ = nextPt.z;
        } else {
          const step = Math.min(dist, item.speed * dt);
          item.position.x += (dx / dist) * step;
          item.position.z += (dz / dist) * step;
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - item.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          item.yaw += diff * Math.min(1, dt * 4.2);
          item.rig.root.rotation.y = item.yaw;
        }
      }

      const curR = Math.hypot(item.position.x, item.position.z);
      if (curR < DRY_ISLAND_SAFE_R) {
        const scale = DRY_ISLAND_SAFE_R / (curR || 1);
        item.position.x *= scale;
        item.position.z *= scale;
        const nextPt = this.pickSafeOceanPoint(item.position.x, item.position.z);
        item.targetX = nextPt.x;
        item.targetZ = nextPt.z;
      }
      if (
        item.position.x > 6.8 &&
        item.position.x < 17.5 &&
        Math.abs(item.position.z) < 2.2
      ) {
        item.position.z = item.position.z >= 0 ? 2.25 : -2.25;
      }

      const localFloor = this.getSeabedHeight(item.position.x, item.position.z);
      const targetH = THREE.MathUtils.clamp(
        item.baseY + Math.sin(elapsed * 1.3 + item.phase) * 0.34,
        localFloor + 0.68,
        -0.72,
      );
      item.position.y = Math.min(-0.68, THREE.MathUtils.damp(item.position.y, targetH, 4, dt));

      this.animateSeaRig(item.def, item.rig, elapsed, item.phase);
    }

    // 2. Update interactive Beach & Seabed Kẹp Crawlers (with startle `!`, scurry & flee)
    const isPlayerUnderwater = playerY < -0.35;
    for (let i = 0; i < this.crawlers.length; i++) {
      const slot = this.crawlers[i];

      if (slot.state === 'cooldown') {
        slot.cooldownTimer -= dt;
        if (slot.cooldownTimer <= 0) {
          this.populateCrawlerSlot(slot, playerX, playerZ);
        }
        continue;
      }

      if (!slot.rig) continue;

      if (slot.alertTimer > 0) {
        slot.alertTimer -= dt;
        slot.alertGroup.visible = slot.alertTimer > 0;
        slot.alertGroup.position.set(slot.x, slot.y + 0.56, slot.z);
        slot.alertGroup.rotation.y = Math.atan2(camX - slot.x, camZ - slot.z);
      } else {
        slot.alertGroup.visible = false;
      }

      if (slot.state === 'fleeing') {
        slot.fleeTimer += dt;
        slot.x += slot.fleeVx * dt;
        slot.y += slot.fleeVy * dt;
        slot.z += slot.fleeVz * dt;
        slot.rig.root.position.set(slot.x, slot.y, slot.z);
        slot.rig.root.rotation.y = slot.yaw;
        const baseScale = slot.zone === 'beach' ? 1.18 : 1.16;
        const fade = Math.max(0.12, 1 - slot.fleeTimer / 0.68);
        slot.rig.root.scale.setScalar(baseScale * fade);
        this.animateSeaRig(slot.def, slot.rig, elapsed, slot.phase, 2.5);
        if (slot.fleeTimer >= 0.68) {
          this.putCrawlerOnCooldown(slot);
        }
        continue;
      }

      if (slot.state === 'scurry') {
        slot.scurryTimer += dt;
        const p = Math.min(1, slot.scurryTimer / slot.scurryDuration);
        const ease = 1 - Math.pow(1 - p, 2);
        slot.x = THREE.MathUtils.lerp(slot.scurryStartX, slot.scurryTargetX, ease);
        slot.z = THREE.MathUtils.lerp(slot.scurryStartZ, slot.scurryTargetZ, ease);
        const floorY = this.getSeabedHeight(slot.x, slot.z);
        const baseRestY = slot.zone === 'beach' ? floorY + 0.04 : floorY + 0.09;
        slot.y = baseRestY + Math.sin(p * Math.PI) * 0.14;
        slot.rig.root.position.set(slot.x, slot.y, slot.z);
        slot.rig.root.rotation.y = slot.yaw;
        this.animateSeaRig(slot.def, slot.rig, elapsed, slot.phase, 2.2);

        if (p >= 1) {
          slot.state = 'active';
          slot.x = slot.scurryTargetX;
          slot.y = slot.scurryTargetY;
          slot.z = slot.scurryTargetZ;
        }
        if (slot.startleGraceTimer > 0) {
          slot.startleGraceTimer -= dt;
        }
        continue;
      }

      // Active patrol along beach sand or reef floor
      if (slot.speed > 0) {
        if (slot.pauseTimer > 0) {
          slot.pauseTimer -= dt;
        } else {
          const spanLen = Math.max(
            0.5,
            Math.hypot(slot.anchorBx - slot.anchorAx, slot.anchorBz - slot.anchorAz),
          );
          slot.moveT += (slot.moveDir * slot.speed * dt) / spanLen;
          if (slot.moveT >= 1) {
            slot.moveT = 1;
            slot.moveDir = -1;
            slot.pauseTimer = 0.8 + Math.random() * 1.4;
          } else if (slot.moveT <= 0) {
            slot.moveT = 0;
            slot.moveDir = 1;
            slot.pauseTimer = 0.8 + Math.random() * 1.4;
          }
          slot.x = THREE.MathUtils.lerp(slot.anchorAx, slot.anchorBx, slot.moveT);
          slot.z = THREE.MathUtils.lerp(slot.anchorAz, slot.anchorBz, slot.moveT);
          slot.yaw =
            slot.moveDir > 0
              ? Math.atan2(slot.anchorBx - slot.anchorAx, slot.anchorBz - slot.anchorAz)
              : Math.atan2(slot.anchorAx - slot.anchorBx, slot.anchorAz - slot.anchorBz);
        }
      }

      const floorY = this.getSeabedHeight(slot.x, slot.z);
      const targetRestY = slot.zone === 'beach' ? floorY + 0.04 : floorY + 0.09;
      slot.y = THREE.MathUtils.damp(slot.y, targetRestY, 12, dt);
      slot.rig.root.position.set(slot.x, slot.y, slot.z);
      slot.rig.root.rotation.y = slot.yaw;
      this.animateSeaRig(slot.def, slot.rig, elapsed, slot.phase, 1);

      if (slot.startleGraceTimer > 0) {
        slot.startleGraceTimer -= dt;
      } else {
        const distHoriz = Math.hypot(slot.x - playerX, slot.z - playerZ);
        if (slot.zone === 'beach' && !isPlayerUnderwater && playerY > -0.6) {
          if (distHoriz < 1.8 && playerSpeed > 2.35) {
            this.triggerStartleOrFlee(slot, playerX, playerZ);
          }
        } else if (slot.zone === 'seabed' && isPlayerUnderwater) {
          if (
            distHoriz < 1.95 &&
            Math.abs(slot.y - playerY) < 1.7 &&
            playerSpeed > 2.45
          ) {
            this.triggerStartleOrFlee(slot, playerX, playerZ);
          }
        }
      }
    }
  }

  /**
   * Evaluates a 2-handed Kẹp biển snap in front of the player.
   * ONLY catches crawlers/clams/living corals (`catchMethod === 'tongs'`).
   * Swimming ocean fish (`catchMethod === 'rod'`) cannot be caught with Kẹp.
   */
  public evaluateTongsCatch(
    px: number,
    py: number,
    pz: number,
    playerYaw: number,
    isDiving: boolean,
  ): TongsCatchEvalResult {
    const sinY = Math.sin(playerYaw);
    const cosY = Math.cos(playerYaw);

    let bestSlot: TongsCrawlerSlot | null = null;
    let bestScore = 999;

    for (let i = 0; i < this.crawlers.length; i++) {
      const slot = this.crawlers[i];
      if (slot.state !== 'active' && slot.state !== 'scurry') continue;
      if (!isDiving && slot.zone === 'seabed' && py > -0.25) continue;

      const dx = slot.x - px;
      const dz = slot.z - pz;
      const forward = dx * sinY + dz * cosY;
      const lateral = dx * cosY - dz * sinY;
      const dy = Math.abs(slot.y - (py + 0.35));

      if (
        forward >= 0.14 &&
        forward <= 2.12 &&
        Math.abs(lateral) <= 0.72 &&
        Math.abs(lateral) <= forward * 0.68 + 0.28 &&
        dy <= 1.45
      ) {
        const score = Math.abs(forward - 1.0) + Math.abs(lateral) * 1.4;
        if (score < bestScore) {
          bestScore = score;
          bestSlot = slot;
        }
      }
    }

    if (bestSlot) {
      const weightKg = rollSeaWeight(bestSlot.def);
      const caught: CaughtSeaRoll = {
        def: bestSlot.def,
        weightKg,
        xuValue: computeSeaXuValue(bestSlot.def, weightKg),
      };
      this.putCrawlerOnCooldown(bestSlot);

      // Other nearby crawlers get startled by the loud clamp!
      for (let i = 0; i < this.crawlers.length; i++) {
        const other = this.crawlers[i];
        if (other.state !== 'active') continue;
        if (
          Math.hypot(other.x - px, other.z - pz) < 2.25 &&
          Math.abs(other.y - py) < 1.6
        ) {
          this.triggerStartleOrFlee(other, px, pz);
        }
      }

      return { caught, missedNearCrawler: false, nearSwimmingFish: false };
    }

    // Missed! Startle any nearby crawlers within 2.65m
    let missedNearCrawler = false;
    for (let i = 0; i < this.crawlers.length; i++) {
      const slot = this.crawlers[i];
      if (slot.state !== 'active' && slot.state !== 'scurry') continue;
      if (
        Math.hypot(slot.x - px, slot.z - pz) < 2.65 &&
        Math.abs(slot.y - py) < 1.65
      ) {
        this.triggerStartleOrFlee(slot, px, pz);
        missedNearCrawler = true;
      }
    }

    // Check if the player tried snapping Kẹp at a swimming fish / ocean swimmer
    let nearSwimmingFish = false;
    if (!missedNearCrawler) {
      for (let i = 0; i < this.swimmers.length; i++) {
        const sw = this.swimmers[i];
        if (
          Math.hypot(sw.position.x - px, sw.position.z - pz) < 2.85 &&
          Math.abs(sw.position.y - py) < 2.25
        ) {
          nearSwimmingFish = true;
          break;
        }
      }
    }

    return {
      caught: null,
      missedNearCrawler,
      nearSwimmingFish,
    };
  }

  public dispose() {
    for (let i = 0; i < this.swimmers.length; i++) {
      const s = this.swimmers[i];
      this.group.remove(s.rig.root);
      disposeGroup(s.rig.root);
    }
    this.swimmers.length = 0;

    for (let i = 0; i < this.crawlers.length; i++) {
      const c = this.crawlers[i];
      if (c.rig) {
        this.group.remove(c.rig.root);
        disposeGroup(c.rig.root);
      }
      this.group.remove(c.alertGroup);
      disposeGroup(c.alertGroup);
    }
    this.crawlers.length = 0;
  }
}
