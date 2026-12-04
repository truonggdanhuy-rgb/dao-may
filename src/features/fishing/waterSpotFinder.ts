import * as THREE from 'three';
import { brookCenterX } from '../../worlds/skyIslandStage';
import {
  UPPER_BRIDGE_HALF_LEN,
  UPPER_BRIDGE_HALF_WIDTH,
  UPPER_BRIDGE_X,
  UPPER_BRIDGE_Z,
  UPPER_WATER_Y,
  upperStreamCenterX,
} from '../../worlds/upperTownPlateau';
import {
  VALLEY_BRIDGE_HALF_WIDTH,
  VALLEY_BRIDGE_Z,
  VALLEY_WATER_Y,
  valleyBrookCenterX,
} from '../../worlds/valleyStage';
import {
  CAVE_POND_CENTER_X,
  CAVE_POND_CENTER_Z,
  CAVE_POND_RX,
  CAVE_POND_RZ,
  CAVE_POND_WATER_Y,
} from '../../worlds/caveInterior';

export interface WaterFishingSpot {
  waterX: number;
  waterY: number;
  waterZ: number;
  plateau: 'lower' | 'upper' | 'valley' | 'cave' | 'coral';
}

export const CORAL_WATER_Y = 0.0;
const LOWER_WATER_Y = -0.34;

// Obstacles in lower brook/pond where fish shadow & bobber must NOT overlap
const LOWER_WATER_OBSTACLES: [number, number, number][] = [
  // Instream rocks (x, z, clearanceRadius)
  [-2.55, -7.8, 1.15],
  [-4.1, -5.2, 1.05],
  [-2.95, -3.1, 1.0],
  [-4.05, 3.35, 1.1],
  [-5.65, 4.45, 1.05],
  [-3.35, 7.6, 1.15],
  [-4.35, 10.1, 1.05],
  // Lily pads
  [-5.65, 5.4, 0.95],
  [-4.15, 6.75, 0.9],
  [-5.55, 7.5, 0.92],
  // Wooden waterwheel
  [-1.55, -4.1, 1.05],
];

// Upper town instream rocks & upper waterwheel
const UPPER_WATER_OBSTACLES: [number, number, number][] = [
  [-8.95, -37.2, 1.1],
  [-8.35, -32.8, 1.0],
  [-6.6, -27.2, 1.1],
  [-4.65, -18.8, 1.05],
  [-3.15, -15.4, 1.15],
  [-1.45, -13.6, 1.0],
  [-4.9, -20.5, 0.95],
];

function isLowerOpenWater(wx: number, wz: number): boolean {
  // Keep strictly away from waterfall plunge/crest & bridge crossing
  if (wz < -10.4 || wz > 11.2) return false;
  if (Math.abs(wz) < 1.95) return false;

  const cx = brookCenterX(wz);
  const streamDist = Math.abs(wx - cx);
  const pondDist = Math.hypot((wx + 5.22) * 0.72, (wz - 6.2) * 0.85) - 1.35;
  const distFromCenter = Math.min(streamDist, pondDist);

  // Must sit comfortably inside open water so a fish shadow + bobber fit cleanly
  if (distFromCenter > 0.72) return false;

  for (let i = 0; i < LOWER_WATER_OBSTACLES.length; i++) {
    const [ox, oz, rad] = LOWER_WATER_OBSTACLES[i];
    if (Math.hypot(wx - ox, wz - oz) < rad) return false;
  }
  return true;
}

function isUpperOpenWater(wx: number, wz: number): boolean {
  // Valid flat upper stream stretch (avoid upper cliff waterfall & bridge)
  if (wz < -39.5 || wz > -13.4) return false;
  if (
    Math.abs(wx - UPPER_BRIDGE_X) <= UPPER_BRIDGE_HALF_LEN + 0.4 &&
    Math.abs(wz - UPPER_BRIDGE_Z) <= UPPER_BRIDGE_HALF_WIDTH + 1.1
  ) {
    return false;
  }

  const cx = upperStreamCenterX(wz);
  if (Math.abs(wx - cx) > 0.62) return false;

  for (let i = 0; i < UPPER_WATER_OBSTACLES.length; i++) {
    const [ox, oz, rad] = UPPER_WATER_OBSTACLES[i];
    if (Math.hypot(wx - ox, wz - oz) < rad) return false;
  }
  return true;
}

function isValleyOpenWater(wx: number, wz: number): boolean {
  if (wz < -8.6 || wz > 8.2) return false;
  if (Math.abs(wz - VALLEY_BRIDGE_Z) <= VALLEY_BRIDGE_HALF_WIDTH + 1.05) return false;
  const cx = valleyBrookCenterX(wz);
  return Math.abs(wx - cx) <= 0.78;
}

function isCaveOpenWater(wx: number, wz: number): boolean {
  const nx = (wx - CAVE_POND_CENTER_X) / (CAVE_POND_RX - 0.55);
  const nz = (wz - CAVE_POND_CENTER_Z) / (CAVE_POND_RZ - 0.45);
  return nx * nx + nz * nz <= 1.0;
}

function isCoralOpenWater(wx: number, wz: number): boolean {
  const r = Math.hypot(wx, wz);
  // Open lagoon & reef ring outside sandy island shoreline (r ~ 10.2..48.0)
  if (r < 10.2 || r > 48.0) return false;
  // Keep clear of wooden pier deck corridor on the East shore (+X, z ~ 0)
  if (wx >= 7.6 && wx <= 16.4 && Math.abs(wz) <= 1.45) return false;
  // Keep clear of moored Cloud Boat hull near pier end
  if (Math.hypot(wx - 17.8, wz + 2.4) < 2.2) return false;
  return true;
}

/**
 * Finds a clear open-water fishing spot near the player (preferring forward gaze direction)
 * that has enough unobstructed water area to display a swimming fish shadow.
 * Zero allocations — safe to call every frame in tick().
 */
export function findWaterFishingSpot(
  px: number,
  py: number,
  pz: number,
  playerYaw: number,
  mapKind: 'island' | 'valley' | 'coral' = 'island',
  inCave = false,
): WaterFishingSpot | null {
  if (inCave) {
    const roughNx = (px - CAVE_POND_CENTER_X) / (CAVE_POND_RX + 2.7);
    const roughNz = (pz - CAVE_POND_CENTER_Z) / (CAVE_POND_RZ + 2.7);
    if (roughNx * roughNx + roughNz * roughNz > 1.0) return null;

    const angleOffsets = [0, 0.35, -0.35, 0.72, -0.72, 1.1, -1.1, 1.55, -1.55];
    const distSteps = [1.85, 2.25, 1.5, 2.65];
    for (let a = 0; a < angleOffsets.length; a++) {
      const dir = playerYaw + angleOffsets[a];
      const sinD = Math.sin(dir);
      const cosD = Math.cos(dir);
      for (let d = 0; d < distSteps.length; d++) {
        const dist = distSteps[d];
        const wx = px + sinD * dist;
        const wz = pz + cosD * dist;
        if (isCaveOpenWater(wx, wz)) {
          return { waterX: wx, waterY: CAVE_POND_WATER_Y, waterZ: wz, plateau: 'cave' };
        }
      }
    }
    return null;
  }

  if (mapKind === 'coral') {
    // Only cast while standing on shore, shallow edge, or wooden pier (not while diving deep)
    if (py < -0.35 || py > 3.5) return null;
    const onPier = px >= 7.2 && px <= 16.2 && Math.abs(pz) <= 1.5;
    const r = Math.hypot(px, pz);
    if (!onPier && (r < 6.2 || r > 11.2)) return null;

    const angleOffsets = [0, 0.35, -0.35, 0.72, -0.72, 1.15, -1.15, 1.6, -1.6];
    const distSteps = [2.35, 2.95, 1.85, 3.55];
    for (let a = 0; a < angleOffsets.length; a++) {
      const dir = playerYaw + angleOffsets[a];
      const sinD = Math.sin(dir);
      const cosD = Math.cos(dir);
      for (let d = 0; d < distSteps.length; d++) {
        const dist = distSteps[d];
        const wx = px + sinD * dist;
        const wz = pz + cosD * dist;
        if (isCoralOpenWater(wx, wz)) {
          return { waterX: wx, waterY: CORAL_WATER_Y, waterZ: wz, plateau: 'coral' };
        }
      }
    }
    return null;
  }

  if (mapKind === 'valley') {
    const roughDist = Math.abs(px - valleyBrookCenterX(THREE.MathUtils.clamp(pz, -9.2, 9.0)));
    if (roughDist > 4.2 || pz < -9.5 || pz > 9.2) return null;
    const angleOffsets = [0, 0.35, -0.35, 0.72, -0.72, 1.1, -1.1, 1.55, -1.55];
    const distSteps = [2.05, 2.45, 1.75, 2.85];
    for (let a = 0; a < angleOffsets.length; a++) {
      const dir = playerYaw + angleOffsets[a];
      const sinD = Math.sin(dir);
      const cosD = Math.cos(dir);
      for (let d = 0; d < distSteps.length; d++) {
        const dist = distSteps[d];
        const wx = px + sinD * dist;
        const wz = pz + cosD * dist;
        if (isValleyOpenWater(wx, wz)) {
          return { waterX: wx, waterY: VALLEY_WATER_Y, waterZ: wz, plateau: 'valley' };
        }
      }
    }
    return null;
  }

  const isLower = py < 5.5;
  const isUpper = py >= 10.2 && py < 15.8;
  if (!isLower && !isUpper) return null;

  const plateau: 'lower' | 'upper' = isLower ? 'lower' : 'upper';
  const waterY = isLower ? LOWER_WATER_Y : UPPER_WATER_Y;

  // Quick coarse reject when far from water
  if (isLower) {
    const cx = brookCenterX(pz);
    const roughStream = Math.abs(px - cx);
    const roughPond = Math.hypot((px + 5.22) * 0.72, (pz - 6.2) * 0.85) - 1.35;
    if (Math.min(roughStream, roughPond) > 4.2) return null;
  } else {
    if (pz < -42.5 || pz > -11.0) return null;
    if (Math.abs(px - upperStreamCenterX(THREE.MathUtils.clamp(pz, -41.2, -11.4))) > 4.0) {
      return null;
    }
  }

  // Probe forward & nearby bank angles + cast distances
  const angleOffsets = [0, 0.35, -0.35, 0.72, -0.72, 1.1, -1.1, 1.55, -1.55];
  const distSteps = [2.15, 2.55, 1.8, 2.95];

  for (let a = 0; a < angleOffsets.length; a++) {
    const dir = playerYaw + angleOffsets[a];
    const sinD = Math.sin(dir);
    const cosD = Math.cos(dir);
    for (let d = 0; d < distSteps.length; d++) {
      const dist = distSteps[d];
      const wx = px + sinD * dist;
      const wz = pz + cosD * dist;
      const valid = isLower ? isLowerOpenWater(wx, wz) : isUpperOpenWater(wx, wz);
      if (valid) {
        return { waterX: wx, waterY, waterZ: wz, plateau };
      }
    }
  }

  return null;
}

/**
 * Checks whether a given point is clear open water for placing a swimming fish shadow.
 */
export function isOpenWaterPoint(
  wx: number,
  wz: number,
  plateau: 'lower' | 'upper' | 'valley' | 'cave' | 'coral',
): boolean {
  if (plateau === 'coral') return isCoralOpenWater(wx, wz);
  if (plateau === 'cave') return isCaveOpenWater(wx, wz);
  if (plateau === 'valley') return isValleyOpenWater(wx, wz);
  return plateau === 'lower'
    ? isLowerOpenWater(wx, wz)
    : isUpperOpenWater(wx, wz);
}
