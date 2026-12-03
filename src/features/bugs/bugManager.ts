import * as THREE from 'three';
import { createToonMaterial } from '../../engine/materials';
import { buildBug3DMesh, BugRigMesh } from './bugAssets';
import {
  BugBehavior,
  BugDef,
  computeBugXuValue,
  pickBugForBehavior,
  rollBugWeight,
} from './bugCatalog';

import {
  CAVE_CENTER_X,
  CAVE_CENTER_Z,
  CAVE_FLORA_SPOTS,
  CAVE_FLOWER_BUSH_SPOTS,
  CAVE_FLOOR_Y,
  CAVE_ORE_BOULDER_SPECS,
  CAVE_POND_CENTER_X,
  CAVE_POND_CENTER_Z,
  CAVE_POND_RX,
  CAVE_POND_RZ,
  CAVE_WALK_RX,
  CAVE_WALK_RZ,
} from '../../worlds/caveInterior';
import {
  WEST_PARK_DAISY_BUSHES,
  WEST_PARK_GOLDEN_TREES,
  WEST_PARK_ROCK_SPOTS,
} from '../../worlds/upperWestPark';

export interface CaughtBugRoll {
  def: BugDef;
  weightKg: number;
  xuValue: number;
}

export interface NetCatchEvalResult {
  caught: CaughtBugRoll | null;
  missedNearBug: boolean;
}

type BugPlateau = 'lower' | 'upper' | 'cave';

interface BugHabitat {
  plateau: BugPlateau;
  behavior: BugBehavior;
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  perchYaw: number;
  perchTiltX: number;
}

type BugSlotState = 'active' | 'scurry' | 'fleeing' | 'cooldown';

interface BugSlot {
  habitatIdx: number;
  plateau: BugPlateau;
  behavior: BugBehavior;
  def: BugDef;
  rig: BugRigMesh | null;
  alertGroup: THREE.Group;
  state: BugSlotState;
  x: number;
  y: number;
  z: number;
  yaw: number;
  anchorAx: number;
  anchorAy: number;
  anchorAz: number;
  anchorBx: number;
  anchorBy: number;
  anchorBz: number;
  moveT: number;
  moveDir: 1 | -1;
  pauseTimer: number;
  speed: number;
  hopPhase: number;
  hopDuration: number;
  hopCooldown: number;
  hopStartX: number;
  hopStartY: number;
  hopStartZ: number;
  hopTargetX: number;
  hopTargetY: number;
  hopTargetZ: number;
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

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mt) => mt.dispose());
      } else {
        m.material?.dispose();
      }
    }
  });
}

/**
 * Clean camera-facing exclamation badge (`!`) hovering over a startled bug — no big text banners needed.
 */
function buildExclamationBadge(): THREE.Group {
  const g = new THREE.Group();
  const bubbleMat = createToonMaterial('#FFFDF7');
  const ringMat = createToonMaterial('#F59E0B');
  const markMat = createToonMaterial('#DC2626');

  const backing = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.036, 14), bubbleMat);
  backing.rotation.x = Math.PI / 2;
  backing.scale.set(0.95, 1.0, 1.18);
  g.add(backing);

  const border = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 6, 18), ringMat);
  border.scale.set(0.95, 1.18, 1.0);
  g.add(border);

  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.09, 4, 6), markMat);
  bar.position.set(0, 0.04, 0.024);
  g.add(bar);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), markMat);
  dot.position.set(0, -0.072, 0.024);
  g.add(dot);

  g.visible = false;
  return g;
}

function buildHabitats(
  getGroundHeight: (x: number, z: number, currentY?: number) => number,
): BugHabitat[] {
  const habitats: BugHabitat[] = [];

  const addFly = (
    plateau: BugPlateau,
    cx: number,
    cz: number,
    dx: number,
    dz: number,
    refY: number,
    hoverExtraY = 0,
  ) => {
    const ax = cx - dx;
    const az = cz - dz;
    const bx = cx + dx;
    const bz = cz + dz;
    const ay =
      (plateau === 'cave' ? CAVE_FLOOR_Y : getGroundHeight(ax, az, refY)) +
      0.72 +
      hoverExtraY;
    const by =
      (plateau === 'cave' ? CAVE_FLOOR_Y : getGroundHeight(bx, bz, refY)) +
      0.78 +
      hoverExtraY;
    habitats.push({
      plateau,
      behavior: 'fly',
      ax,
      ay,
      az,
      bx,
      by,
      bz,
      perchYaw: 0,
      perchTiltX: 0,
    });
  };

  const addTreePerch = (
    plateau: BugPlateau,
    tx: number,
    tz: number,
    scale: number,
    faceAngle: number,
    refY: number,
    trunkRadiusBase = 0.30,
  ) => {
    const gy = plateau === 'cave' ? CAVE_FLOOR_Y : getGroundHeight(tx, tz, refY);
    const trunkOffset = trunkRadiusBase * scale + 0.045;
    const px = tx + Math.sin(faceAngle) * trunkOffset;
    const pz = tz + Math.cos(faceAngle) * trunkOffset;
    const py = gy + 0.92 * scale;
    habitats.push({
      plateau,
      behavior: 'perch_tree',
      ax: px,
      ay: py,
      az: pz,
      bx: px,
      by: py,
      bz: pz,
      perchYaw: faceAngle,
      perchTiltX: -Math.PI * 0.44,
    });
  };

  const addRockPerch = (
    plateau: BugPlateau,
    rx: number,
    rz: number,
    topOffset: number,
    yaw: number,
    refY: number,
  ) => {
    const gy = plateau === 'cave' ? CAVE_FLOOR_Y : getGroundHeight(rx, rz, refY);
    const py = gy + topOffset;
    habitats.push({
      plateau,
      behavior: 'perch_rock',
      ax: rx,
      ay: py,
      az: rz,
      bx: rx,
      by: py,
      bz: rz,
      perchYaw: yaw,
      perchTiltX: 0,
    });
  };

  const addFrogSpot = (
    plateau: 'lower' | 'upper',
    ax: number,
    az: number,
    bx: number,
    bz: number,
    refY: number,
  ) => {
    const ay = getGroundHeight(ax, az, refY);
    const by = getGroundHeight(bx, bz, refY);
    habitats.push({
      plateau,
      behavior: 'hop_frog',
      ax,
      ay,
      az,
      bx,
      by,
      bz,
      perchYaw: Math.atan2(bx - ax, bz - az),
      perchTiltX: 0,
    });
  };

  // --- LOWER ISLAND HABITATS (Bushes, Flowers, Trees, Rocks, Banks) ---
  addFly('lower', 2.8, 2.5, 1.35, 0.85, 0);
  addFly('lower', 6.1, -2.5, 1.4, -0.95, 0);
  addFly('lower', -8.6, -5.8, 1.25, 1.05, 0);
  addFly('lower', -8.2, 10.1, 1.3, 0.8, 0);
  addFly('lower', 8.6, 7.6, -1.2, 1.15, 0);
  addFly('lower', 5.2, -8.2, 1.25, 0.9, 0);
  addFly('lower', -3.6, 9.2, 1.15, -0.9, 0);
  addFly('lower', 3.4, 8.8, -1.1, 0.85, 0);
  addFly('lower', -5.4, -1.2, 1.2, 1.0, 0);

  addTreePerch('lower', -8.5, -7.8, 1.12, 0.65, 0);
  addTreePerch('lower', -9.8, 4.4, 1.15, 0.9, 0);
  addTreePerch('lower', 8.9, -8.5, 1.15, -0.5, 0);
  addTreePerch('lower', 10.8, 1.2, 1.12, -1.2, 0);
  addTreePerch('lower', 4.9, 4.8, 1.04, -0.75, 0);

  addRockPerch('lower', -8.0, 7.1, 1.02, 0.8, 0);
  addRockPerch('lower', 9.5, -7.2, 1.08, -0.6, 0);
  addRockPerch('lower', 8.2, -3.1, 0.44, 1.2, 0);

  addFrogSpot('lower', -2.0, 4.9, -0.95, 4.2, 0);
  addFrogSpot('lower', -7.9, 5.2, -8.6, 6.2, 0);
  addFrogSpot('lower', -1.5, -4.8, -0.4, -5.6, 0);
  addFrogSpot('lower', -6.8, 2.2, -5.8, 3.0, 0);

  // --- UPPER ISLAND HABITATS ---
  // West Park White Daisy Bushes ("Bụi Hoa Cúc Trắng") — butterflies, dragonflies, ladybugs, fireflies
  WEST_PARK_DAISY_BUSHES.forEach((bush, idx) => {
    const dx = idx % 2 === 0 ? 0.85 : -0.78;
    const dz = idx % 3 === 0 ? 0.74 : -0.74;
    addFly('upper', bush.x, bush.z, dx, dz, 11.4, 0.32 * bush.scale);
  });

  // East & North Upper Plateau meadows, bushes & streamside wildflowers
  addFly('upper', -15.2, -56.5, 1.5, 0.8, 11.4);
  addFly('upper', 8.2, -51.5, 1.45, -1.0, 11.4);
  addFly('upper', 24.2, -43.0, -1.35, 1.1, 11.4);
  addFly('upper', 29.6, -21.0, -1.2, 1.25, 11.4);
  addFly('upper', -8.2, -20.5, 1.35, 1.0, 11.4);
  addFly('upper', 16.5, -45.5, 1.4, -1.1, 11.4);
  addFly('upper', -2.2, -48.2, -1.25, 1.15, 11.4);
  addFly('upper', -16.5, -50.2, 1.4, 0.95, 11.4);
  addFly('upper', 14.2, -52.5, 1.35, -1.0, 11.4);
  addFly('upper', 22.5, -48.5, -1.3, 1.05, 11.4);
  addFly('upper', 27.8, -26.5, -1.25, 1.1, 11.4);
  addFly('upper', -5.6, -50.4, 1.35, 0.9, 11.4);
  addFly('upper', 24.5, -16.8, -1.2, 1.1, 11.4);
  addFly('upper', -11.2, -45.2, 1.35, 0.95, 11.4);
  addFly('upper', 11.8, -50.2, 1.35, -1.05, 11.4);

  // West Park Golden Tree trunks — beetles, cicadas & stags cling right onto the bark!
  for (const [tx, tz, sc, faceAng] of WEST_PARK_GOLDEN_TREES) {
    addTreePerch('upper', tx, tz, sc, faceAng, 11.4, 0.245);
  }
  // North & East Woods trees
  addTreePerch('upper', -25.5, -43.5, 1.18, 0.75, 11.4);
  addTreePerch('upper', 10.8, -55.8, 1.22, 0.25, 11.4);
  addTreePerch('upper', 20.6, -49.2, 1.18, -0.7, 11.4);
  addTreePerch('upper', 29.8, -39.2, 1.16, -1.25, 11.4);
  addTreePerch('upper', 3.5, -45.8, 1.08, 0.4, 11.4);

  // West Park Scenic Mossy Boulders + North/East Boulders
  WEST_PARK_ROCK_SPOTS.forEach((rk, idx) => {
    addRockPerch('upper', rk.x, rk.z, rk.topOffset, rk.rotY + idx * 0.4, 11.4);
  });
  addRockPerch('upper', -18.8, -44.2, 1.06, 0.5, 11.4);
  addRockPerch('upper', -17.2, -54.2, 0.98, 1.4, 11.4);
  addRockPerch('upper', 24.5, -44.8, 0.84, -0.8, 11.4);
  addRockPerch('upper', 15.5, -48.2, 0.45, 0.9, 11.4);

  // Upper Stream Frogs
  addFrogSpot('upper', -8.4, -25.6, -9.2, -27.2, 11.4);
  addFrogSpot('upper', -0.9, -18.2, 0.3, -19.4, 11.4);
  addFrogSpot('upper', -8.9, -35.2, -9.5, -36.8, 11.4);
  addFrogSpot('upper', 18.2, -29.0, 19.4, -30.2, 11.4);

  // --- CAVE WONDERLAND BUG HABITATS (Strictly over detailed flower bushes & flora — NEVER over pond!) ---
  const isClearOfCavePond = (x: number, z: number, margin = 1.65) =>
    Math.hypot(
      (x - CAVE_POND_CENTER_X) / (CAVE_POND_RX + margin),
      (z - CAVE_POND_CENTER_Z) / (CAVE_POND_RZ + margin),
    ) >= 1;

  CAVE_FLOWER_BUSH_SPOTS.forEach((bush, idx) => {
    const dx = idx % 2 === 0 ? 0.95 : -0.85;
    const dz = idx % 3 === 0 ? 0.85 : -0.8;
    if (
      isClearOfCavePond(bush.x - dx, bush.z - dz) &&
      isClearOfCavePond(bush.x + dx, bush.z + dz)
    ) {
      addFly('cave', bush.x, bush.z, dx, dz, CAVE_FLOOR_Y);
    }
  });
  CAVE_FLORA_SPOTS.forEach((flora, idx) => {
    if (flora.species === 'tentacle_bush' && idx % 2 === 0) {
      const dx = idx % 4 === 0 ? 0.9 : -0.85;
      const dz = idx % 3 === 0 ? 0.75 : -0.75;
      if (
        isClearOfCavePond(flora.x - dx, flora.z - dz) &&
        isClearOfCavePond(flora.x + dx, flora.z + dz)
      ) {
        addFly('cave', flora.x, flora.z, dx, dz, CAVE_FLOOR_Y);
      }
    }
  });
  CAVE_ORE_BOULDER_SPECS.forEach(([bx, bz, bs], idx) => {
    if (idx % 2 === 0 || idx === 3) {
      addRockPerch('cave', bx - 0.55 * bs, bz + 0.55 * bs, 1.24 * bs, idx * 0.9, CAVE_FLOOR_Y);
    }
  });

  return habitats;
}

export class BugWorldManager {
  public readonly root = new THREE.Group();
  private readonly habitats: BugHabitat[];
  private readonly slots: BugSlot[] = [];
  private readonly getGroundHeight: (x: number, z: number, currentY?: number) => number;
  private readonly resolveCollision?: (
    x: number,
    z: number,
    actorRadius?: number,
    currentY?: number,
    airHeight?: number,
  ) => { x: number; z: number };

  // Richer natural bug population across both islands + glowing cavern bugs
  private readonly maxLowerActive = 8;
  private readonly maxUpperActive = 18;
  private readonly maxCaveActive = 10;

  constructor(
    getGroundHeight: (x: number, z: number, currentY?: number) => number,
    resolveCollision?: (
      x: number,
      z: number,
      actorRadius?: number,
      currentY?: number,
      airHeight?: number,
    ) => { x: number; z: number },
  ) {
    this.getGroundHeight = getGroundHeight;
    this.resolveCollision = resolveCollision;
    this.habitats = buildHabitats(getGroundHeight);

    this.spawnInitialSlots('lower', this.maxLowerActive);
    this.spawnInitialSlots('upper', this.maxUpperActive);
    this.spawnInitialSlots('cave', this.maxCaveActive);
  }

  private getFreeHabitatIndices(plateau: BugPlateau): number[] {
    const used = new Set(
      this.slots.filter((s) => s.state !== 'cooldown').map((s) => s.habitatIdx),
    );
    const candidates: number[] = [];
    for (let i = 0; i < this.habitats.length; i++) {
      if (this.habitats[i].plateau === plateau && !used.has(i)) {
        candidates.push(i);
      }
    }
    return candidates;
  }

  private spawnInitialSlots(plateau: BugPlateau, count: number) {
    const indices = this.getFreeHabitatIndices(plateau);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }

    for (let i = 0; i < count && i < indices.length; i++) {
      const slot = this.createEmptySlot(plateau);
      this.populateSlot(slot, indices[i]);
      this.slots.push(slot);
    }
  }

  private createEmptySlot(plateau: BugPlateau): BugSlot {
    const alertGroup = buildExclamationBadge();
    this.root.add(alertGroup);
    return {
      habitatIdx: -1,
      plateau,
      behavior: 'fly',
      def: pickBugForBehavior('fly', plateau === 'cave' ? 'cave' : 'outdoor'),
      rig: null,
      alertGroup,
      state: 'cooldown',
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      anchorAx: 0,
      anchorAy: 0,
      anchorAz: 0,
      anchorBx: 0,
      anchorBy: 0,
      anchorBz: 0,
      moveT: 0,
      moveDir: 1,
      pauseTimer: 0,
      speed: 0.55,
      hopPhase: -1,
      hopDuration: 0.45,
      hopCooldown: 2.4,
      hopStartX: 0,
      hopStartY: 0,
      hopStartZ: 0,
      hopTargetX: 0,
      hopTargetY: 0,
      hopTargetZ: 0,
      scurryTimer: 0,
      scurryDuration: 0.52,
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
      cooldownTimer: 10,
    };
  }

  private populateSlot(slot: BugSlot, habitatIdx: number) {
    if (slot.rig) {
      this.root.remove(slot.rig.group);
      disposeObject3D(slot.rig.group);
      slot.rig = null;
    }

    const hab = this.habitats[habitatIdx];
    const def = pickBugForBehavior(
      hab.behavior,
      hab.plateau === 'cave' ? 'cave' : 'outdoor',
    );
    const rig = buildBug3DMesh(def.id);
    rig.group.visible = hab.plateau !== 'cave';

    const startT = Math.random();
    const startX = THREE.MathUtils.lerp(hab.ax, hab.bx, startT);
    const startY = THREE.MathUtils.lerp(hab.ay, hab.by, startT);
    const startZ = THREE.MathUtils.lerp(hab.az, hab.bz, startT);

    slot.habitatIdx = habitatIdx;
    slot.plateau = hab.plateau;
    slot.behavior = hab.behavior;
    slot.def = def;
    slot.rig = rig;
    slot.state = 'active';
    slot.x = startX;
    slot.y = startY;
    slot.z = startZ;
    slot.anchorAx = hab.ax;
    slot.anchorAy = hab.ay;
    slot.anchorAz = hab.az;
    slot.anchorBx = hab.bx;
    slot.anchorBy = hab.by;
    slot.anchorBz = hab.bz;
    slot.moveT = startT;
    slot.moveDir = Math.random() > 0.5 ? 1 : -1;
    slot.pauseTimer = Math.random() * 1.4;
    slot.speed = 0.44 + Math.random() * 0.24;
    slot.hopPhase = -1;
    slot.hopCooldown = 1.6 + Math.random() * 2.2;
    slot.startleCount = 0;
    slot.startleGraceTimer = 0;
    slot.alertTimer = 0;
    slot.fleeTimer = 0;

    if (hab.behavior === 'perch_tree' || hab.behavior === 'perch_rock') {
      slot.yaw = hab.perchYaw;
      rig.bodyPivot.rotation.x = hab.perchTiltX;
    } else if (hab.behavior === 'fly') {
      slot.yaw =
        slot.moveDir > 0
          ? Math.atan2(hab.bx - hab.ax, hab.bz - hab.az)
          : Math.atan2(hab.ax - hab.bx, hab.az - hab.bz);
    } else {
      slot.yaw = hab.perchYaw;
    }

    rig.group.position.set(slot.x, slot.y, slot.z);
    rig.group.rotation.y = slot.yaw;
    slot.alertGroup.visible = false;
    this.root.add(rig.group);
  }

  private putSlotOnCooldown(slot: BugSlot) {
    if (slot.rig) {
      this.root.remove(slot.rig.group);
      disposeObject3D(slot.rig.group);
      slot.rig = null;
    }
    slot.alertGroup.visible = false;
    slot.state = 'cooldown';
    // Respawn in 8-14s so bug hunting stays lively without inflation
    slot.cooldownTimer = 8 + Math.random() * 6;
  }

  private computeSafeScurrySpot(
    slot: BugSlot,
    awayFromX: number,
    awayFromZ: number,
  ): { x: number; y: number; z: number } {
    const refY =
      slot.plateau === 'cave'
        ? CAVE_FLOOR_Y
        : slot.plateau === 'upper'
          ? 11.4
          : 0;
    const dx = slot.x - awayFromX;
    const dz = slot.z - awayFromZ;
    const baseAngle =
      Math.hypot(dx, dz) > 0.05
        ? Math.atan2(dx, dz)
        : Math.random() * Math.PI * 2;
    const jumpDist = slot.plateau === 'cave' ? 2.4 + Math.random() * 0.8 : 2.9 + Math.random() * 1.1;

    // Try escaping straight away first, then angled side arcs if blocked by wall/cliff
    const angleOffsets = [0, 0.55, -0.55, 1.15, -1.15, Math.PI * 0.75, -Math.PI * 0.75];
    let bestX = slot.x;
    let bestZ = slot.z;
    let bestDistFromPlayer = -1;

    for (const off of angleOffsets) {
      const a = baseAngle + off;
      let rawX = slot.x + Math.sin(a) * jumpDist;
      let rawZ = slot.z + Math.cos(a) * jumpDist;
      if (slot.plateau === 'cave') {
        const scurryRx = CAVE_WALK_RX - 2.4;
        const scurryRz = CAVE_WALK_RZ - 2.4;
        const cnx = (rawX - CAVE_CENTER_X) / scurryRx;
        const cnz = (rawZ - CAVE_CENTER_Z) / scurryRz;
        const cNorm = Math.hypot(cnx, cnz);
        if (cNorm > 1) {
          rawX = CAVE_CENTER_X + (cnx / cNorm) * scurryRx;
          rawZ = CAVE_CENTER_Z + (cnz / cNorm) * scurryRz;
        }
        // Keep bugs strictly out of the cave pond & shoreline
        const pExRx = CAVE_POND_RX + 1.7;
        const pExRz = CAVE_POND_RZ + 1.7;
        const pnx = (rawX - CAVE_POND_CENTER_X) / pExRx;
        const pnz = (rawZ - CAVE_POND_CENTER_Z) / pExRz;
        const pNorm = Math.hypot(pnx, pnz);
        if (pNorm < 1) {
          if (pNorm > 1e-4) {
            rawX = CAVE_POND_CENTER_X + (pnx / pNorm) * pExRx;
            rawZ = CAVE_POND_CENTER_Z + (pnz / pNorm) * pExRz;
          } else {
            continue;
          }
        }
      }
      const resolved =
        slot.plateau === 'cave'
          ? { x: rawX, z: rawZ }
          : this.resolveCollision
            ? this.resolveCollision(rawX, rawZ, 0.36, refY, 0)
            : { x: rawX, z: rawZ };
      const moved = Math.hypot(resolved.x - slot.x, resolved.z - slot.z);
      const distPlayer = Math.hypot(resolved.x - awayFromX, resolved.z - awayFromZ);
      if (moved >= 1.3 && distPlayer > bestDistFromPlayer) {
        bestDistFromPlayer = distPlayer;
        bestX = resolved.x;
        bestZ = resolved.z;
        if (off === 0 && moved >= 2.0) break;
      }
    }

    const groundY =
      slot.plateau === 'cave'
        ? CAVE_FLOOR_Y
        : this.getGroundHeight(bestX, bestZ, refY);
    const targetY = slot.behavior === 'hop_frog' ? groundY : groundY + 0.72;
    return { x: bestX, y: targetY, z: bestZ };
  }

  /**
   * 1st startle (Play Together style): pops `!`, detaches from perch if perched,
   * and rapidly darts/hops 2.9–4.0m away to a new spot on the island.
   * 2nd startle: pops `!` and flees off-screen to despawn!
   */
  private triggerStartleOrFlee(slot: BugSlot, awayFromX: number, awayFromZ: number) {
    if (slot.startleCount === 0) {
      slot.startleCount = 1;
      slot.startleGraceTimer = 0.9;
      slot.alertTimer = 1.25;

      const dest = this.computeSafeScurrySpot(slot, awayFromX, awayFromZ);

      // Perched bugs take off into nervous hovering flight at the new location
      if (slot.behavior === 'perch_tree' || slot.behavior === 'perch_rock') {
        slot.behavior = 'fly';
      }
      if (slot.rig) {
        slot.rig.bodyPivot.rotation.x = 0;
        slot.rig.bodyPivot.rotation.z = 0;
      }

      slot.state = 'scurry';
      slot.scurryTimer = 0;
      slot.scurryDuration = slot.behavior === 'hop_frog' ? 0.46 : 0.54;
      slot.scurryStartX = slot.x;
      slot.scurryStartY = slot.y;
      slot.scurryStartZ = slot.z;
      slot.scurryTargetX = dest.x;
      slot.scurryTargetY = dest.y;
      slot.scurryTargetZ = dest.z;
      slot.yaw = Math.atan2(dest.x - slot.x, dest.z - slot.z);

      // Update local patrol anchors around the new spot
      const patrolRadius = 1.15;
      const perpAngle = slot.yaw + Math.PI * 0.5;
      slot.anchorAx = dest.x - Math.sin(perpAngle) * patrolRadius;
      slot.anchorAz = dest.z - Math.cos(perpAngle) * patrolRadius;
      slot.anchorBx = dest.x + Math.sin(perpAngle) * patrolRadius;
      slot.anchorBz = dest.z + Math.cos(perpAngle) * patrolRadius;
      const refY =
        slot.plateau === 'cave'
          ? CAVE_FLOOR_Y
          : slot.plateau === 'upper'
            ? 11.4
            : 0;
      if (slot.behavior === 'hop_frog') {
        slot.anchorAy = this.getGroundHeight(slot.anchorAx, slot.anchorAz, refY);
        slot.anchorBy = this.getGroundHeight(slot.anchorBx, slot.anchorBz, refY);
        slot.hopPhase = -1;
        slot.hopCooldown = 1.4;
      } else {
        slot.anchorAy =
          (slot.plateau === 'cave'
            ? CAVE_FLOOR_Y
            : this.getGroundHeight(slot.anchorAx, slot.anchorAz, refY)) + 0.72;
        slot.anchorBy =
          (slot.plateau === 'cave'
            ? CAVE_FLOOR_Y
            : this.getGroundHeight(slot.anchorBx, slot.anchorBz, refY)) + 0.76;
        slot.moveT = 0.5;
        slot.pauseTimer = 0.2;
      }
    } else {
      this.triggerFlee(slot, awayFromX, awayFromZ);
    }
  }

  private triggerFlee(slot: BugSlot, awayFromX: number, awayFromZ: number) {
    slot.state = 'fleeing';
    slot.fleeTimer = 0;
    slot.alertTimer = 0.72;
    const dx = slot.x - awayFromX;
    const dz = slot.z - awayFromZ;
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;
    if (slot.behavior === 'hop_frog') {
      slot.fleeVx = nx * 4.6;
      slot.fleeVy = 3.4;
      slot.fleeVz = nz * 4.6;
    } else {
      slot.fleeVx = nx * 3.0;
      slot.fleeVy = 4.3;
      slot.fleeVz = nz * 3.0;
    }
    slot.yaw = Math.atan2(slot.fleeVx, slot.fleeVz);
    if (slot.rig) {
      slot.rig.bodyPivot.rotation.x = 0;
      slot.rig.bodyPivot.rotation.z = 0;
    }
  }

  public update(
    delta: number,
    elapsed: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    playerSpeed: number,
    camX = playerX,
    camZ = playerZ + 7,
    inCave = false,
  ) {
    const dt = Math.min(delta, 0.05);
    const activePlateau: BugPlateau | null = inCave
      ? 'cave'
      : playerY < 6.5
        ? 'lower'
        : playerY >= 9.0
          ? 'upper'
          : null;

    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];

      if (slot.state === 'cooldown') {
        slot.cooldownTimer -= dt;
        if (slot.cooldownTimer <= 0) {
          const candidates = this.getFreeHabitatIndices(slot.plateau);
          if (candidates.length > 0) {
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            const hab = this.habitats[pick];
            if (Math.hypot(hab.ax - playerX, hab.az - playerZ) > 4.2) {
              this.populateSlot(slot, pick);
            } else {
              slot.cooldownTimer = 2.5;
            }
          } else {
            slot.cooldownTimer = 3.0;
          }
        }
        continue;
      }

      if (!slot.rig) continue;

      const isVisibleHere = inCave
        ? slot.plateau === 'cave'
        : slot.plateau !== 'cave';
      slot.rig.group.visible = isVisibleHere;
      if (!isVisibleHere) {
        slot.alertGroup.visible = false;
        continue;
      }

      if (slot.alertTimer > 0) {
        slot.alertTimer -= dt;
        slot.alertGroup.visible = slot.alertTimer > 0;
        slot.alertGroup.position.set(slot.x, slot.y + 0.46, slot.z);
        slot.alertGroup.rotation.y = Math.atan2(camX - slot.x, camZ - slot.z);
      } else {
        slot.alertGroup.visible = false;
      }

      if (slot.state === 'fleeing') {
        slot.fleeTimer += dt;
        slot.x += slot.fleeVx * dt;
        slot.y += slot.fleeVy * dt;
        slot.z += slot.fleeVz * dt;
        if (slot.behavior === 'hop_frog') {
          slot.fleeVy -= 8.5 * dt;
        } else {
          slot.fleeVy += 1.8 * dt;
        }
        slot.rig.group.position.set(slot.x, slot.y, slot.z);
        slot.rig.group.rotation.y = slot.yaw;
        const flap = Math.sin(elapsed * 34) * 0.92;
        if (slot.rig.wingLeftPivot && slot.rig.wingRightPivot) {
          slot.rig.wingLeftPivot.rotation.z = flap;
          slot.rig.wingRightPivot.rotation.z = -flap;
        }
        const scaleFade = Math.max(0.15, 1 - slot.fleeTimer / 0.85);
        slot.rig.group.scale.setScalar(slot.def.scale * scaleFade);
        if (slot.fleeTimer >= 0.85) {
          this.putSlotOnCooldown(slot);
        }
        continue;
      }

      if (slot.state === 'scurry') {
        slot.scurryTimer += dt;
        const p = Math.min(1, slot.scurryTimer / slot.scurryDuration);
        const ease = 1 - Math.pow(1 - p, 2);
        slot.x = THREE.MathUtils.lerp(slot.scurryStartX, slot.scurryTargetX, ease);
        slot.z = THREE.MathUtils.lerp(slot.scurryStartZ, slot.scurryTargetZ, ease);
        const arcLift = slot.behavior === 'hop_frog' ? 0.65 : 0.42;
        slot.y =
          THREE.MathUtils.lerp(slot.scurryStartY, slot.scurryTargetY, ease) +
          Math.sin(p * Math.PI) * arcLift;

        slot.rig.group.position.set(slot.x, slot.y, slot.z);
        slot.rig.group.rotation.y = slot.yaw;
        const flap = Math.sin(elapsed * 32) * 0.85;
        if (slot.rig.wingLeftPivot && slot.rig.wingRightPivot) {
          slot.rig.wingLeftPivot.rotation.z = flap;
          slot.rig.wingRightPivot.rotation.z = -flap;
        }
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

      // --- ACTIVE MOVEMENT & ANIMATION ---
      if (slot.behavior === 'fly') {
        if (slot.pauseTimer > 0) {
          slot.pauseTimer -= dt;
        } else {
          const spanLen = Math.max(
            0.6,
            Math.hypot(slot.anchorBx - slot.anchorAx, slot.anchorBz - slot.anchorAz),
          );
          slot.moveT += (slot.moveDir * slot.speed * dt) / spanLen;
          if (slot.moveT >= 1) {
            slot.moveT = 1;
            slot.moveDir = -1;
            slot.pauseTimer = 0.9 + Math.random() * 1.1;
          } else if (slot.moveT <= 0) {
            slot.moveT = 0;
            slot.moveDir = 1;
            slot.pauseTimer = 0.9 + Math.random() * 1.1;
          }
        }
        slot.x = THREE.MathUtils.lerp(slot.anchorAx, slot.anchorBx, slot.moveT);
        slot.z = THREE.MathUtils.lerp(slot.anchorAz, slot.anchorBz, slot.moveT);
        const baseY = THREE.MathUtils.lerp(slot.anchorAy, slot.anchorBy, slot.moveT);
        slot.y = baseY + Math.sin(elapsed * 3.1 + i * 1.7) * 0.14;
        const targetYaw =
          slot.moveDir > 0
            ? Math.atan2(slot.anchorBx - slot.anchorAx, slot.anchorBz - slot.anchorAz)
            : Math.atan2(slot.anchorAx - slot.anchorBx, slot.anchorAz - slot.anchorBz);
        slot.yaw = targetYaw;

        const flapRate = slot.def.bodyKind === 'butterfly' ? 12 : 24;
        const flapAmp = slot.def.bodyKind === 'butterfly' ? 0.72 : 0.45;
        const flap = Math.sin(elapsed * flapRate + i) * flapAmp;
        if (slot.rig.wingLeftPivot && slot.rig.wingRightPivot) {
          slot.rig.wingLeftPivot.rotation.z = flap;
          slot.rig.wingRightPivot.rotation.z = -flap;
        }
      } else if (slot.behavior === 'hop_frog') {
        if (slot.hopPhase >= 0) {
          slot.hopPhase += dt / slot.hopDuration;
          const p = Math.min(1, slot.hopPhase);
          slot.x = THREE.MathUtils.lerp(slot.hopStartX, slot.hopTargetX, p);
          slot.z = THREE.MathUtils.lerp(slot.hopStartZ, slot.hopTargetZ, p);
          const baseY = THREE.MathUtils.lerp(slot.hopStartY, slot.hopTargetY, p);
          slot.y = baseY + Math.sin(p * Math.PI) * 0.28;
          if (slot.hopPhase >= 1) {
            slot.hopPhase = -1;
            slot.hopCooldown = 1.9 + Math.random() * 1.6;
            slot.x = slot.hopTargetX;
            slot.y = slot.hopTargetY;
            slot.z = slot.hopTargetZ;
          }
        } else {
          slot.hopCooldown -= dt;
          if (slot.hopCooldown <= 0) {
            slot.moveDir = slot.moveDir === 1 ? -1 : 1;
            slot.hopStartX = slot.x;
            slot.hopStartY = slot.y;
            slot.hopStartZ = slot.z;
            slot.hopTargetX = slot.moveDir === 1 ? slot.anchorBx : slot.anchorAx;
            slot.hopTargetZ = slot.moveDir === 1 ? slot.anchorBz : slot.anchorAz;
            slot.hopTargetY = this.getGroundHeight(
              slot.hopTargetX,
              slot.hopTargetZ,
              slot.y,
            );
            slot.yaw = Math.atan2(
              slot.hopTargetX - slot.hopStartX,
              slot.hopTargetZ - slot.hopStartZ,
            );
            slot.hopDuration = 0.42;
            slot.hopPhase = 0;
          }
        }
      } else {
        // Perched on rock or tree trunk: subtle wiggle
        const wiggle = Math.sin(elapsed * 2.2 + i * 2.3) * 0.04;
        slot.rig.bodyPivot.rotation.z = wiggle;
      }

      slot.rig.group.position.set(slot.x, slot.y, slot.z);
      slot.rig.group.rotation.y = slot.yaw;

      // --- TIGHT PROXIMITY STARTLE DETECTION (Sprint/fast approach within 1.65m) ---
      if (slot.startleGraceTimer > 0) {
        slot.startleGraceTimer -= dt;
      }

      if (activePlateau === slot.plateau && slot.startleGraceTimer <= 0) {
        const dist = Math.hypot(slot.x - playerX, slot.z - playerZ);
        // Normal walking or sneaking stays calm; running straight up (< 1.65m) startles it!
        if (dist < 1.65 && playerSpeed > 2.35) {
          this.triggerStartleOrFlee(slot, playerX, playerZ);
        }
      }
    }
  }

  /**
   * Evaluates a bug net slam directly in front of the player.
   * Strictly frontal cone (side/behind swings miss), while keeping the front net rim fair & crisp.
   * Missing near a bug startles it (1st time -> scurry to new spot with `!`; 2nd time -> flee & despawn).
   */
  public evaluateNetCatch(
    px: number,
    py: number,
    pz: number,
    playerYaw: number,
    inCave = false,
  ): NetCatchEvalResult {
    const activePlateau: BugPlateau | null = inCave
      ? 'cave'
      : py < 6.5
        ? 'lower'
        : py >= 9.0
          ? 'upper'
          : null;
    if (!activePlateau) {
      return { caught: null, missedNearBug: false };
    }

    const sinY = Math.sin(playerYaw);
    const cosY = Math.cos(playerYaw);

    let bestSlot: BugSlot | null = null;
    let bestScore = 999;

    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      if (
        (slot.state !== 'active' && slot.state !== 'scurry') ||
        slot.plateau !== activePlateau
      ) {
        continue;
      }

      const dx = slot.x - px;
      const dz = slot.z - pz;
      const forward = dx * sinY + dz * cosY;
      const lateral = dx * cosY - dz * sinY;
      const dy = Math.abs(slot.y - (py + 0.58));

      // Strictly frontal cone right where the net rim slams
      if (
        forward >= 0.14 &&
        forward <= 2.18 &&
        Math.abs(lateral) <= 0.62 &&
        Math.abs(lateral) <= forward * 0.65 + 0.24 &&
        dy <= 1.75
      ) {
        const score = Math.abs(forward - 1.05) + Math.abs(lateral) * 1.45;
        if (score < bestScore) {
          bestScore = score;
          bestSlot = slot;
        }
      }
    }

    if (bestSlot) {
      const weightKg = rollBugWeight(bestSlot.def);
      const caught: CaughtBugRoll = {
        def: bestSlot.def,
        weightKg,
        xuValue: computeBugXuValue(bestSlot.def, weightKg),
      };
      this.putSlotOnCooldown(bestSlot);

      // Any other nearby bug close to the loud slam gets startled
      for (let i = 0; i < this.slots.length; i++) {
        const other = this.slots[i];
        if (other.state !== 'active' || other.plateau !== activePlateau) continue;
        if (Math.hypot(other.x - px, other.z - pz) < 2.2) {
          this.triggerStartleOrFlee(other, px, pz);
        }
      }

      return { caught, missedNearBug: false };
    }

    // Missed! Nearby active/scurrying bugs get startled: 1st time darts away, 2nd time vanishes!
    let missedNearBug = false;
    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      if (
        (slot.state !== 'active' && slot.state !== 'scurry') ||
        slot.plateau !== activePlateau
      ) {
        continue;
      }
      if (Math.hypot(slot.x - px, slot.z - pz) < 2.55) {
        this.triggerStartleOrFlee(slot, px, pz);
        missedNearBug = true;
      }
    }

    return { caught: null, missedNearBug };
  }

  public dispose() {
    for (const slot of this.slots) {
      if (slot.rig) {
        disposeObject3D(slot.rig.group);
      }
      disposeObject3D(slot.alertGroup);
    }
    this.slots.length = 0;
  }
}
