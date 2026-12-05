import * as THREE from 'three';
import { createToonMaterial } from '../engine/materials';
import { CircleCollider, HarvestNodeHandle, mergeClean } from './islandFloraProps';
import type { PicnicSeatInfo } from './upperTownPlateau';

export const BAMBOO_PEAK_X = 19.2;
export const BAMBOO_PEAK_Z = -50.2;
export const BAMBOO_PEAK_HEIGHT = 4.0; // Peak Y = 11.4 + 4.0 = 15.4
export const ONSEN_POOL_X = 19.2;
export const ONSEN_POOL_Z = -50.8;
export const ONSEN_SEAT_IDS = [910, 911] as const;

// Gentle ascending trail from Town Square NE edge up onto Bamboo & Onsen Peak
export const BAMBOO_TRAIL: [number, number][] = [
  [14.5, -42.0],
  [16.1, -44.6],
  [17.4, -46.9],
  [18.4, -48.3],
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function getBambooTrailInfo(x: number, z: number): {
  dist: number;
  progress: number;
} {
  let bestDist = 999;
  let bestProg = 0;
  const segCount = BAMBOO_TRAIL.length - 1;
  for (let i = 0; i < segCount; i++) {
    const [ax, az] = BAMBOO_TRAIL[i];
    const [bx, bz] = BAMBOO_TRAIL[i + 1];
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

/**
 * Computes terrain height offset for Bamboo & Onsen Peak including a sunken natural basin
 * for the steaming hot spring pool at (ONSEN_POOL_X, ONSEN_POOL_Z).
 */
export function getBambooOnsenHillOffset(x: number, z: number): number {
  const dPeak = Math.hypot((x - BAMBOO_PEAK_X) * 0.9, (z - BAMBOO_PEAK_Z) * 0.95);
  let h = (1 - smoothstep(4.2, 10.6, dPeak)) * BAMBOO_PEAK_HEIGHT;

  // Grade walkable trail smoothly from Town Plaza up to the terrace
  const trail = getBambooTrailInfo(x, z);
  if (trail.dist < 2.15) {
    const blend = 1 - smoothstep(0.95, 2.15, trail.dist);
    const rampTarget = smoothstep(0.05, 0.92, trail.progress) * BAMBOO_PEAK_HEIGHT;
    h = THREE.MathUtils.lerp(h, rampTarget, blend * 0.82);
  }

  // Natural sunken Onsen pool basin
  const dPool = Math.hypot(x - ONSEN_POOL_X, z - ONSEN_POOL_Z);
  if (dPool < 2.05) {
    h -= (1 - smoothstep(1.25, 2.05, dPool)) * 0.56;
  }
  return Math.max(0, h);
}

export function isInsideBambooOnsenClearZone(px: number, pz: number): boolean {
  if (Math.hypot(px - BAMBOO_PEAK_X, pz - BAMBOO_PEAK_Z) < 10.2) return true;
  if (getBambooTrailInfo(px, pz).dist < 2.4) return true;
  return false;
}

export interface BambooOnsenAreaHandle {
  onsenSeats: PicnicSeatInfo[];
  onsenCenter: { x: number; z: number };
  update: (elapsed: number, activeNear?: boolean) => void;
}

/**
 * Creates a delicate pointed lance-shaped bamboo leaf geometry (elongated kite blade with arched tip)
 * replacing bulky spheres so bamboo canopies look crisp, feathery, and organic.
 */
function buildLanceLeafBladeGeometry(length: number, width: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const positions = new Float32Array([
    0, 0, 0,
    -hw, 0.025, length * 0.34,
    0, 0.045, length * 0.38,
    hw, 0.025, length * 0.34,
    0, -0.022, length,
  ]);
  const indices = [
    0, 1, 2,
    0, 2, 3,
    1, 4, 2,
    2, 4, 3,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildBambooLeafSprayGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const tiers = [
    { y: 2.35, r: 0.14, scale: 0.88, count: 4, yawOff: 0.2 },
    { y: 2.88, r: 0.12, scale: 1.0, count: 5, yawOff: 0.85 },
    { y: 3.38, r: 0.08, scale: 0.94, count: 5, yawOff: 1.55 },
    { y: 3.74, r: 0.04, scale: 0.78, count: 4, yawOff: 2.2 },
  ];
  for (const tier of tiers) {
    for (let i = 0; i < tier.count; i++) {
      const a = tier.yawOff + (i / tier.count) * Math.PI * 2;
      // Each twig bursts into a fan of 3 slender lance leaves
      for (const fan of [-0.42, 0, 0.42]) {
        const blade = buildLanceLeafBladeGeometry(
          (0.46 - Math.abs(fan) * 0.12) * tier.scale,
          0.11 * tier.scale,
        );
        blade.rotateX(0.32 + Math.abs(fan) * 0.14);
        blade.rotateY(a + fan);
        blade.translate(Math.sin(a) * tier.r, tier.y, Math.cos(a) * tier.r);
        parts.push(blade);
      }
    }
  }
  return mergeClean(parts);
}

function buildGentlyCurvedCulmGeometry(height: number, rBot: number, rTop: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(rTop, rBot, height, 8, 8);
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / height;
    // Gentle organic arch near the crown like real swaying mountain bamboo
    pos.setX(i, pos.getX(i) + t * t * 0.19);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildBambooOnsenArea(
  parentGroup: THREE.Group,
  getTerrainHeight: (x: number, z: number) => number,
  colliders: CircleCollider[],
  harvestNodes: HarvestNodeHandle[],
): BambooOnsenAreaHandle {
  const peakGroup = new THREE.Group();
  parentGroup.add(peakGroup);

  // Rich curated Japanese Mountain Onsen palette
  const bambooJadeMat = createToonMaterial('#3B9E4D');
  const bambooDarkMat = createToonMaterial('#2A763B');
  const bambooNodeMat = createToonMaterial('#BCE8A2');
  const bambooLeafMat = createToonMaterial('#FFFFFF', { side: THREE.DoubleSide });
  const fenceBambooMat = createToonMaterial('#739E4D');
  const ropeHempMat = createToonMaterial('#D9B982');
  const shidePaperMat = createToonMaterial('#FFFDF8', { side: THREE.DoubleSide });

  const basaltMat = createToonMaterial('#636B75');
  const basaltDarkMat = createToonMaterial('#464D56');
  const mossCapMat = createToonMaterial('#5AA64E');
  const gravelStoneMat = createToonMaterial('#B5AEA0');

  const cedarWoodMat = createToonMaterial('#C4884E');
  const cedarDarkMat = createToonMaterial('#8F5C32');
  const cedarLightMat = createToonMaterial('#E2B37D');
  const vermilionMat = createToonMaterial('#D9533F');
  const charcoalBronzeMat = createToonMaterial('#322E2B');

  const lanternStoneMat = createToonMaterial('#9BA0A8');
  const lanternMossMat = createToonMaterial('#6AA85C');
  const lanternGlowMat = createToonMaterial('#FDE68A', {
    emissive: '#F59E0B',
    emissiveIntensity: 0.95,
  });
  const chochinRedMat = createToonMaterial('#EF4444', {
    emissive: '#DC2626',
    emissiveIntensity: 0.45,
  });

  // -------------------------------------------------------------------------
  // 1. MULTI-TIERED ROCK WATERFALL & STEAMING CLOUD ONSEN
  // -------------------------------------------------------------------------
  const poolBaseY = getTerrainHeight(ONSEN_POOL_X, ONSEN_POOL_Z);
  const rimGroundY = getTerrainHeight(ONSEN_POOL_X, ONSEN_POOL_Z + 2.15);
  const waterY = rimGroundY + 0.05;

  // Inner slate mineral floor + submerged stone soak bench ring
  const poolFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(1.82, 1.9, 0.14, 24),
    basaltDarkMat,
  );
  poolFloor.position.set(ONSEN_POOL_X, poolBaseY + 0.01, ONSEN_POOL_Z);
  const innerBench = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.18, 6, 22),
    basaltMat,
  );
  innerBench.rotation.x = Math.PI * 0.5;
  innerBench.scale.set(1, 1, 0.52);
  innerBench.position.set(ONSEN_POOL_X, poolBaseY + 0.1, ONSEN_POOL_Z);
  peakGroup.add(poolFloor, innerBench);

  // Shimmering mineral spring water disc + animated concentric ripple ring
  const onsenWaterMat = new THREE.MeshStandardMaterial({
    color: '#4CD6E8',
    emissive: '#0EA5E9',
    emissiveIntensity: 0.24,
    roughness: 0.15,
    metalness: 0.06,
    transparent: true,
    opacity: 0.85,
  });
  const waterDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.76, 1.72, 0.08, 28),
    onsenWaterMat,
  );
  waterDisc.position.set(ONSEN_POOL_X, waterY, ONSEN_POOL_Z);
  peakGroup.add(waterDisc);

  const rippleMat = new THREE.MeshBasicMaterial({
    color: '#D8FAFF',
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.25, 24), rippleMat);
  rippleRing.rotation.x = -Math.PI * 0.5;
  rippleRing.position.set(ONSEN_POOL_X + 0.65, waterY + 0.048, ONSEN_POOL_Z - 0.55);
  const rippleRing2 = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 24), rippleMat);
  rippleRing2.rotation.x = -Math.PI * 0.5;
  rippleRing2.position.set(ONSEN_POOL_X - 0.35, waterY + 0.048, ONSEN_POOL_Z - 0.95);
  peakGroup.add(rippleRing, rippleRing2);

  // Sculpted natural basalt rim rocks with mossy caps around pool
  const rockCount = 18;
  const rockGeo = new THREE.DodecahedronGeometry(0.42, 1);
  const poolRockInst = new THREE.InstancedMesh(rockGeo, basaltMat, rockCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2;
    const rad = 1.84 + ((i % 3) - 1) * 0.1;
    const rx = ONSEN_POOL_X + Math.cos(a) * rad;
    const rz = ONSEN_POOL_Z + Math.sin(a) * rad;
    const gy = getTerrainHeight(rx, rz);
    dummy.position.set(rx, gy + 0.14, rz);
    dummy.rotation.set(i * 0.45, a, i * 0.22);
    dummy.scale.set(1.16 + (i % 2) * 0.22, 0.78 + (i % 3) * 0.15, 1.02);
    dummy.updateMatrix();
    poolRockInst.setMatrixAt(i, dummy.matrix);
  }
  poolRockInst.instanceMatrix.needsUpdate = true;
  poolRockInst.computeBoundingSphere();
  peakGroup.add(poolRockInst);

  // North Cliff Rockery Backdrop + Twin Mountain Waterfall Streams + Double Bamboo Spout
  const cliffRockGroup = new THREE.Group();
  const cliffSpecs: [number, number, number, number, number, number, boolean][] = [
    [-1.25, 0.42, -2.02, 0.72, 0.65, 0.62, true],
    [-0.55, 0.78, -2.22, 0.88, 0.95, 0.78, true],
    [0.25, 0.96, -2.28, 0.98, 1.15, 0.82, true],
    [1.05, 0.64, -2.08, 0.78, 0.82, 0.68, true],
    [1.62, 0.45, -1.65, 0.62, 0.56, 0.58, false],
    [-0.1, 0.36, -1.78, 0.66, 0.42, 0.52, false],
  ];
  for (const [ox, oy, oz, sx, sy, sz, hasMoss] of cliffSpecs) {
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), basaltDarkMat);
    boulder.scale.set(sx, sy, sz);
    boulder.position.set(ONSEN_POOL_X + ox, rimGroundY + oy, ONSEN_POOL_Z + oz);
    cliffRockGroup.add(boulder);
    if (hasMoss) {
      const moss = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5),
        mossCapMat,
      );
      moss.scale.set(sx * 0.95, sy * 0.42, sz * 0.92);
      moss.position.set(ONSEN_POOL_X + ox, rimGroundY + oy + sy * 0.42, ONSEN_POOL_Z + oz);
      cliffRockGroup.add(moss);
    }
  }
  const waterfallMat = createToonMaterial('#8CE8FC', {
    emissive: '#38BDF8',
    emissiveIntensity: 0.28,
    transparent: true,
    opacity: 0.88,
  });
  const wfFoamMat = createToonMaterial('#F0FCFF');
  const waterfallMain = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.95, 0.14),
    waterfallMat,
  );
  waterfallMain.position.set(ONSEN_POOL_X - 0.12, waterY + 0.44, ONSEN_POOL_Z - 1.76);
  waterfallMain.rotation.x = 0.24;
  const waterfallFoam = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 6),
    wfFoamMat,
  );
  waterfallFoam.scale.set(1.45, 0.42, 0.85);
  waterfallFoam.position.set(ONSEN_POOL_X - 0.12, waterY + 0.04, ONSEN_POOL_Z - 1.54);
  cliffRockGroup.add(waterfallMain, waterfallFoam);
  peakGroup.add(cliffRockGroup);

  // Double Bamboo Shishi-odoshi Spout (NE rim) with animated rocking clapper
  const spoutGroup = new THREE.Group();
  const spoutX = ONSEN_POOL_X + 1.48;
  const spoutZ = ONSEN_POOL_Z - 1.08;
  spoutGroup.position.set(spoutX, rimGroundY, spoutZ);
  spoutGroup.rotation.y = Math.atan2(ONSEN_POOL_X - spoutX, ONSEN_POOL_Z - spoutZ);

  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.78, 8), bambooDarkMat);
    post.position.set(s * 0.16, 0.39, 0);
    spoutGroup.add(post);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 6), cedarDarkMat);
  axle.rotation.z = Math.PI * 0.5;
  axle.position.set(0, 0.54, 0.02);

  const clapperPivot = new THREE.Group();
  clapperPivot.position.set(0, 0.54, 0.02);
  const spoutPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.84, 10), bambooJadeMat);
  spoutPipe.rotation.x = Math.PI * 0.42;
  spoutPipe.position.set(0, 0.02, 0.12);
  clapperPivot.add(spoutPipe);

  const feedSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.52, 8), bambooDarkMat);
  feedSpout.rotation.x = Math.PI * 0.45;
  feedSpout.position.set(0, 0.72, -0.18);

  const waterPour = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.046, 0.48, 8),
    waterfallMat,
  );
  waterPour.position.set(0, 0.25, 0.48);
  spoutGroup.add(axle, clapperPivot, feedSpout, waterPour);
  peakGroup.add(spoutGroup);

  colliders.push({ x: ONSEN_POOL_X, z: ONSEN_POOL_Z, radius: 2.02 });

  // Floating Golden Yuzu Fruits, Drifting Sakura Petals & Cedar Sake Tray inside Onsen!
  const yuzuMat = createToonMaterial('#FACC15');
  const yuzuLeafMat = createToonMaterial('#4ADE80');
  const yuzuNodes: { mesh: THREE.Group; baseX: number; baseZ: number; phase: number }[] = [];
  const yuzuOffsets: [number, number][] = [
    [-0.95, 0.42],
    [-0.45, -0.78],
    [0.28, 0.92],
    [0.88, -0.32],
    [0.12, -0.15],
    [-1.12, -0.45],
    [1.08, 0.48],
  ];
  yuzuOffsets.forEach(([ox, oz], idx) => {
    const yg = new THREE.Group();
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), yuzuMat);
    fruit.scale.set(1.06, 0.88, 1.06);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.024), yuzuLeafMat);
    leaf.position.set(0.025, 0.062, 0);
    leaf.rotation.z = -0.35;
    yg.add(fruit, leaf);
    yg.position.set(ONSEN_POOL_X + ox, waterY + 0.025, ONSEN_POOL_Z + oz);
    peakGroup.add(yg);
    yuzuNodes.push({
      mesh: yg,
      baseX: ONSEN_POOL_X + ox,
      baseZ: ONSEN_POOL_Z + oz,
      phase: idx * 1.1,
    });
  });

  // Floating Hinoki Cedar Sake/Tea Tray drifting calmly near center-east
  const floatTray = new THREE.Group();
  const fTrayBase = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.035, 14), cedarWoodMat);
  const fTrayRim = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.018, 6, 16), cedarDarkMat);
  fTrayRim.rotation.x = Math.PI * 0.5;
  fTrayRim.position.y = 0.018;
  const carafe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.056, 0.14, 10), createToonMaterial('#F8FAFC'));
  carafe.position.set(-0.04, 0.085, 0);
  const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.042, 9), createToonMaterial('#BAE6FD'));
  cup1.position.set(0.07, 0.038, 0.045);
  const cup2 = cup1.clone();
  cup2.position.set(0.065, 0.038, -0.05);
  floatTray.add(fTrayBase, fTrayRim, carafe, cup1, cup2);
  floatTray.position.set(ONSEN_POOL_X + 0.56, waterY + 0.032, ONSEN_POOL_Z + 0.36);
  peakGroup.add(floatTray);

  // Floating pink Sakura & Camellia petals
  const petalMat = createToonMaterial('#F9A8D4', { side: THREE.DoubleSide });
  const petalGeo = new THREE.CircleGeometry(0.042, 6);
  petalGeo.rotateX(-Math.PI * 0.5);
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, 18);
  for (let p = 0; p < 18; p++) {
    const a = p * 2.35;
    const rad = 0.35 + (p % 6) * 0.2;
    dummy.position.set(
      ONSEN_POOL_X + Math.cos(a) * rad,
      waterY + 0.045,
      ONSEN_POOL_Z + Math.sin(a) * rad,
    );
    dummy.rotation.set(0, a * 1.4, 0);
    dummy.scale.set(1.2, 1, 0.72);
    dummy.updateMatrix();
    petalInst.setMatrixAt(p, dummy.matrix);
  }
  petalInst.instanceMatrix.needsUpdate = true;
  peakGroup.add(petalInst);

  // Wrap-Around Slatted Hinoki Cedar Viewing Deck + Props (South rim)
  const deckGroup = new THREE.Group();
  deckGroup.position.set(ONSEN_POOL_X, rimGroundY, ONSEN_POOL_Z + 2.24);
  for (let j = -1; j <= 1; j++) {
    const joist = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 1.02), cedarDarkMat);
    joist.position.set(j * 0.95, 0.03, 0);
    deckGroup.add(joist);
  }
  for (let p = 0; p < 4; p++) {
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.05, 0.21),
      p % 2 === 0 ? cedarWoodMat : cedarLightMat,
    );
    plank.position.set(0, 0.075, -0.34 + p * 0.23);
    deckGroup.add(plank);
  }
  // Hinoki wooden bath bucket + bamboo ladle + stacked folded towels + Geta clogs
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.19, 14), cedarLightMat);
  bucket.position.set(-0.92, 0.18, -0.05);
  const bucketBand = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.012, 6, 16), charcoalBronzeMat);
  bucketBand.rotation.x = Math.PI * 0.5;
  bucketBand.position.set(-0.92, 0.19, -0.05);
  const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6), bambooJadeMat);
  ladle.rotation.z = 0.7;
  ladle.position.set(-0.84, 0.27, -0.05);

  const towelWhite = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.19), shidePaperMat);
  towelWhite.position.set(0.86, 0.13, -0.1);
  const towelBlue = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.16), createToonMaterial('#7DD3FC'));
  towelBlue.position.set(0.86, 0.185, -0.1);
  towelBlue.rotation.y = 0.14;

  for (const gx of [-0.52, -0.34, 0.34, 0.52]) {
    const clog = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.24), cedarDarkMat);
    clog.position.set(gx, 0.115, 0.26);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 5, 8, Math.PI), vermilionMat);
    strap.position.set(gx, 0.132, 0.29);
    deckGroup.add(clog, strap);
  }
  deckGroup.add(bucket, bucketBand, ladle, towelWhite, towelBlue);
  peakGroup.add(deckGroup);

  // 16 Rising Soft Steam Clouds (zero GC in update)
  const steamMat = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const steamGeo = new THREE.SphereGeometry(0.2, 8, 6);
  const steamNodes: {
    mesh: THREE.Mesh;
    ox: number;
    oz: number;
    phase: number;
    speed: number;
  }[] = [];
  for (let s = 0; s < 16; s++) {
    const a = (s / 16) * Math.PI * 2 + 0.25;
    const rad = 0.2 + (s % 4) * 0.34;
    const sp = new THREE.Mesh(steamGeo, steamMat);
    const ox = ONSEN_POOL_X + Math.cos(a) * rad;
    const oz = ONSEN_POOL_Z + Math.sin(a) * rad;
    sp.position.set(ox, waterY + 0.15, oz);
    peakGroup.add(sp);
    steamNodes.push({
      mesh: sp,
      ox,
      oz,
      phase: s / 16,
      speed: 0.24 + (s % 4) * 0.04,
    });
  }

  // -------------------------------------------------------------------------
  // 2. GRAND BAMBOO TORII SANCTUARY GATE WITH SHIMENAWA ROPE & STEPPING STONES
  // -------------------------------------------------------------------------
  const archX = 16.95;
  const archZ = -46.1;
  const archY = getTerrainHeight(archX, archZ);
  const archGroup = new THREE.Group();
  archGroup.position.set(archX, archY, archZ);
  archGroup.rotation.y = Math.atan2(BAMBOO_PEAK_X - archX, BAMBOO_PEAK_Z - archZ);

  for (const side of [-1, 1]) {
    const px = side * 1.24;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.28, 10), basaltDarkMat);
    base.position.set(px, 0.14, 0);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.12, 10), charcoalBronzeMat);
    collar.position.set(px, 0.31, 0);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.55, 10), bambooDarkMat);
    pillar.position.set(px, 1.56, 0);
    pillar.rotation.z = side * -0.03;

    // Hanging warm paper chochin lanterns flanking gate
    const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), bambooJadeMat);
    bracket.rotation.x = Math.PI * 0.5;
    bracket.position.set(px * 0.96, 1.92, 0.2);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanternGlowMat);
    lantern.scale.set(0.92, 1.22, 0.92);
    lantern.position.set(px * 0.96, 1.74, 0.34);

    archGroup.add(base, collar, pillar, bracket, lantern);
    colliders.push({
      x: archX + Math.cos(archGroup.rotation.y) * px,
      z: archZ - Math.sin(archGroup.rotation.y) * px,
      radius: 0.32,
    });
  }

  // Sweeping curved Torii top roof beam (Kasagi) + cedar Nuki + plaque + Shimenawa rope
  const kasagiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.72, 2.88, 0),
    new THREE.Vector3(-0.9, 2.74, 0),
    new THREE.Vector3(0, 2.7, 0),
    new THREE.Vector3(0.9, 2.74, 0),
    new THREE.Vector3(1.72, 2.88, 0),
  ]);
  const kasagi = new THREE.Mesh(new THREE.TubeGeometry(kasagiCurve, 18, 0.095, 10, false), charcoalBronzeMat);
  const kasagiSub = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.09, 0.16), vermilionMat);
  kasagiSub.position.set(0, 2.61, 0);

  const lowerLint = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 2.9, 10), cedarWoodMat);
  lowerLint.rotation.z = Math.PI * 0.5;
  lowerLint.position.set(0, 2.24, 0);

  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.12), vermilionMat);
  strut.position.set(0, 2.42, 0);

  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.09), charcoalBronzeMat);
  plaque.position.set(0, 2.42, 0.04);
  const plaqueGold = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.095), cedarLightMat);
  plaqueGold.position.set(0, 2.42, 0.046);

  // Braided Shimenawa hemp rope + 4 white zigzag paper Shide charms
  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, 2.22, 0.09),
    new THREE.Vector3(-0.52, 2.02, 0.11),
    new THREE.Vector3(0, 1.98, 0.11),
    new THREE.Vector3(0.52, 2.02, 0.11),
    new THREE.Vector3(1.12, 2.22, 0.09),
  ]);
  const shimenawa = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 16, 0.042, 8, false), ropeHempMat);

  for (const sx of [-0.72, -0.26, 0.26, 0.72]) {
    const sy = 1.99 + Math.abs(sx) * 0.11;
    const shideA = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.13, 0.012), shidePaperMat);
    shideA.position.set(sx, sy - 0.09, 0.11);
    shideA.rotation.z = 0.24;
    const shideB = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, 0.012), shidePaperMat);
    shideB.position.set(sx + 0.025, sy - 0.19, 0.115);
    shideB.rotation.z = -0.22;
    archGroup.add(shideA, shideB);
  }

  archGroup.add(kasagi, kasagiSub, lowerLint, strut, plaque, plaqueGold, shimenawa);
  peakGroup.add(archGroup);

  // 11 Tobi-ishi Natural Stepping Stones along Bamboo Trail + Low Woven Bamboo Border Fence
  const stoneStepCount = 11;
  const stepInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.36, 0.4, 0.08, 7),
    gravelStoneMat,
    stoneStepCount,
  );
  for (let i = 0; i < stoneStepCount; i++) {
    const u = i / (stoneStepCount - 1);
    const segFloat = u * (BAMBOO_TRAIL.length - 1);
    const segIdx = Math.min(BAMBOO_TRAIL.length - 2, Math.floor(segFloat));
    const localT = segFloat - segIdx;
    const [ax, az] = BAMBOO_TRAIL[segIdx];
    const [bx, bz] = BAMBOO_TRAIL[segIdx + 1];
    const sx = THREE.MathUtils.lerp(ax, bx, localT) + (i % 2 === 0 ? -0.22 : 0.22);
    const sz = THREE.MathUtils.lerp(az, bz, localT) + (i % 2 === 0 ? 0.1 : -0.1);
    const sy = getTerrainHeight(sx, sz);
    dummy.position.set(sx, sy + 0.018, sz);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(1.15 + (i % 3) * 0.12, 1, 0.86);
    dummy.updateMatrix();
    stepInst.setMatrixAt(i, dummy.matrix);
  }
  stepInst.instanceMatrix.needsUpdate = true;
  peakGroup.add(stepInst);

  // Short rustic woven Yotsume-gaki bamboo border fence flanking lower trail entrance
  const buildFenceSegment = (x1: number, z1: number, x2: number, z2: number) => {
    const fg = new THREE.Group();
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const y1 = getTerrainHeight(x1, z1);
    const y2 = getTerrainHeight(x2, z2);
    fg.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
    fg.rotation.y = yaw;
    for (const pz of [-len * 0.45, 0, len * 0.45]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.58, 6), fenceBambooMat);
      p.position.set(0, 0.29, pz);
      fg.add(p);
    }
    for (const ry of [0.22, 0.46]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, len, 6), cedarLightMat);
      rail.rotation.x = Math.PI * 0.5;
      rail.position.set(0, ry, 0);
      fg.add(rail);
    }
    peakGroup.add(fg);
  };
  buildFenceSegment(13.2, -43.0, 14.8, -45.6);
  buildFenceSegment(16.4, -41.4, 18.0, -44.1);

  // -------------------------------------------------------------------------
  // 3. YUKIMI-DORO STONE LANTERNS, TSUKUBAI WATER BASIN, TEA BENCH & STATUES
  // -------------------------------------------------------------------------
  const buildYukimiLantern = (lx: number, lz: number, withMoss = true) => {
    const gy = getTerrainHeight(lx, lz);
    const lg = new THREE.Group();
    lg.position.set(lx, gy, lz);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.16, 6), lanternStoneMat);
    ped.position.y = 0.08;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 6), lanternStoneMat);
    shaft.position.y = 0.36;
    const midTray = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.08, 6), lanternStoneMat);
    midTray.position.y = 0.6;
    const chamber = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 6), lanternGlowMat);
    chamber.position.y = 0.76;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.22, 6), lanternStoneMat);
    roof.position.y = 0.98;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), lanternStoneMat);
    finial.position.y = 1.12;
    lg.add(ped, shaft, midTray, chamber, roof, finial);
    if (withMoss) {
      const mossCap = new THREE.Mesh(
        new THREE.ConeGeometry(0.25, 0.12, 6),
        lanternMossMat,
      );
      mossCap.position.set(0.04, 1.03, 0.02);
      lg.add(mossCap);
    }
    peakGroup.add(lg);
    colliders.push({ x: lx, z: lz, radius: 0.36 });
  };
  buildYukimiLantern(ONSEN_POOL_X - 2.38, ONSEN_POOL_Z + 1.55, true);
  buildYukimiLantern(ONSEN_POOL_X + 2.38, ONSEN_POOL_Z + 1.55, true);
  buildYukimiLantern(15.0, -43.2, true);

  // Carved Stone Tsukubai Basin (West of Onsen)
  const tsuX = ONSEN_POOL_X - 2.65;
  const tsuZ = ONSEN_POOL_Z - 0.38;
  const tsuY = getTerrainHeight(tsuX, tsuZ);
  const tsukubai = new THREE.Group();
  tsukubai.position.set(tsuX, tsuY, tsuZ);
  const tsuBasin = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.42, 12), basaltMat);
  tsuBasin.position.y = 0.21;
  const tsuWater = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 12), waterfallMat);
  tsuWater.position.y = 0.41;
  const tsuStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.68, 8), bambooDarkMat);
  tsuStand.position.set(-0.32, 0.34, -0.18);
  const tsuPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8), bambooJadeMat);
  tsuPipe.rotation.z = Math.PI * 0.42;
  tsuPipe.position.set(-0.16, 0.58, -0.12);
  const tsuLadle = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.44, 6), cedarLightMat);
  tsuLadle.rotation.z = Math.PI * 0.5;
  tsuLadle.rotation.y = 0.5;
  tsuLadle.position.set(0.04, 0.44, 0.06);
  tsukubai.add(tsuBasin, tsuWater, tsuStand, tsuPipe, tsuLadle);
  peakGroup.add(tsukubai);
  colliders.push({ x: tsuX, z: tsuZ, radius: 0.45 });

  // Rest Bench, Matcha Tea Tray & Red Chochin Lantern Stand (East of Onsen)
  const benchX = ONSEN_POOL_X + 2.82;
  const benchZ = ONSEN_POOL_Z - 0.15;
  const benchY = getTerrainHeight(benchX, benchZ);
  const restCorner = new THREE.Group();
  restCorner.position.set(benchX, benchY, benchZ);
  restCorner.rotation.y = -Math.PI * 0.42;

  for (const lx of [-0.52, 0.52]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.38), cedarDarkMat);
    leg.position.set(lx, 0.17, 0);
    restCorner.add(leg);
  }
  const seatTop = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 0.44), cedarWoodMat);
  seatTop.position.set(0, 0.36, 0);
  const redCloth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 0.4), vermilionMat);
  redCloth.position.set(-0.22, 0.405, 0);
  const teaTray = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.28), charcoalBronzeMat);
  teaTray.position.set(0.36, 0.405, 0);
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), charcoalBronzeMat);
  teapot.scale.set(1.1, 0.82, 1.1);
  teapot.position.set(0.32, 0.465, -0.02);
  const teacup = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.042, 8), createToonMaterial('#A7F3D0'));
  teacup.position.set(0.45, 0.44, 0.04);

  // Curved Bamboo Pole with Hanging Red Chochin Paper Lantern
  const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 2.05, 8), bambooDarkMat);
  standPost.position.set(0.76, 1.02, -0.18);
  const standArm = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.58, 7), bambooJadeMat);
  standArm.rotation.z = Math.PI * 0.42;
  standArm.position.set(0.54, 1.98, -0.1);
  const chochin = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), chochinRedMat);
  chochin.scale.set(0.92, 1.28, 0.92);
  chochin.position.set(0.34, 1.72, -0.04);
  const chochinCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.035, 10), charcoalBronzeMat);
  chochinCap.position.set(0.34, 1.9, -0.04);

  restCorner.add(
    seatTop,
    redCloth,
    teaTray,
    teapot,
    teacup,
    standPost,
    standArm,
    chochin,
    chochinCap,
  );
  peakGroup.add(restCorner);
  colliders.push({ x: benchX, z: benchZ, radius: 0.65 });

  // 2 Tiny Moss-Capped Guardian Stone Statues beside the clearing
  ([
    [ONSEN_POOL_X - 1.55, ONSEN_POOL_Z - 1.95, 0.35],
    [ONSEN_POOL_X + 1.95, ONSEN_POOL_Z - 1.68, -0.45],
  ] as [number, number, number][]).forEach(([jx, jz, jYaw]) => {
    const jy = getTerrainHeight(jx, jz);
    const jizo = new THREE.Group();
    jizo.position.set(jx, jy, jz);
    jizo.rotation.y = jYaw;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 8), lanternStoneMat);
    body.position.y = 0.13;
    const bib = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.12, 8), vermilionMat);
    bib.rotation.x = Math.PI;
    bib.position.set(0, 0.22, 0.01);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanternStoneMat);
    head.position.y = 0.34;
    const mossHat = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mossCapMat,
    );
    mossHat.position.y = 0.36;
    jizo.add(body, bib, head, mossHat);
    peakGroup.add(jizo);
  });

  // -------------------------------------------------------------------------
  // 4. LUSH 42-CULM BAMBOO GROVE WITH POINTED LANCE-LEAF SPRAYS + GROUND FLORA
  // -------------------------------------------------------------------------
  const decoBambooCoords: [number, number, number][] = [];
  // Dense organic double amphitheater ring wrapping N/E/W + outer flanks, keeping trail & deck clear
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2 + (i % 3) * 0.08;
    const ringTier = i % 2 === 0 ? 4.8 : 6.7;
    const rad = ringTier + ((i * 7) % 5) * 0.28;
    const bx = BAMBOO_PEAK_X + Math.cos(a) * rad;
    const bz = BAMBOO_PEAK_Z + Math.sin(a) * rad * 0.92;
    // Keep south entrance gate, stepping trail, and central Onsen deck wide open
    if (getBambooTrailInfo(bx, bz).dist < 2.05) continue;
    if (Math.hypot(bx - ONSEN_POOL_X, bz - ONSEN_POOL_Z) < 3.95) continue;
    if (Math.hypot(bx - benchX, bz - benchZ) < 1.25) continue;
    if (Math.hypot(bx - tsuX, bz - tsuZ) < 1.1) continue;
    if (bx > archX - 1.7 && bx < archX + 1.8 && bz > archZ - 1.5 && bz < archZ + 1.8) continue;
    decoBambooCoords.push([bx, bz, 0.92 + ((i * 11) % 6) * 0.075]);
  }

  const culmGeo = buildGentlyCurvedCulmGeometry(4.1, 0.11, 0.072);
  const ringParts: THREE.BufferGeometry[] = [];
  for (let r = 1; r <= 6; r++) {
    const ring = new THREE.TorusGeometry(0.105 - r * 0.005, 0.016, 5, 10);
    ring.rotateX(Math.PI * 0.5);
    ring.translate((r / 6) * (r / 6) * 0.19, r * 0.62, 0);
    ringParts.push(ring);
  }
  const ringsGeo = mergeClean(ringParts);
  const leavesGeo = buildBambooLeafSprayGeometry();

  const culmInst = new THREE.InstancedMesh(culmGeo, createToonMaterial('#FFFFFF'), decoBambooCoords.length);
  const ringInst = new THREE.InstancedMesh(ringsGeo, bambooNodeMat, decoBambooCoords.length);
  const leafInst = new THREE.InstancedMesh(leavesGeo, bambooLeafMat, decoBambooCoords.length);

  const culmPalette = [
    new THREE.Color('#3B9E4D'),
    new THREE.Color('#4EB857'),
    new THREE.Color('#6BBF59'),
    new THREE.Color('#2E8443'),
  ];
  const leafPalette = [
    new THREE.Color('#5BC95E'),
    new THREE.Color('#77DA68'),
    new THREE.Color('#47AD51'),
  ];

  decoBambooCoords.forEach(([bx, bz, bs], idx) => {
    const gy = getTerrainHeight(bx, bz);
    dummy.position.set(bx, gy - 0.06, bz);
    dummy.rotation.set(
      Math.sin(idx * 1.9) * 0.055,
      idx * 1.37,
      Math.cos(idx * 2.3) * 0.055,
    );
    dummy.scale.setScalar(bs);
    dummy.updateMatrix();
    culmInst.setMatrixAt(idx, dummy.matrix);
    culmInst.setColorAt(idx, culmPalette[idx % culmPalette.length]);
    ringInst.setMatrixAt(idx, dummy.matrix);
    leafInst.setMatrixAt(idx, dummy.matrix);
    leafInst.setColorAt(idx, leafPalette[idx % leafPalette.length]);
    colliders.push({ x: bx, z: bz, radius: 0.24 * bs });
  });
  [culmInst, ringInst, leafInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    peakGroup.add(inst);
  });

  // Forest Fern Rosettes + Mountain Anemone Flowers + Moss Boulders
  const fernParts: THREE.BufferGeometry[] = [];
  for (let f = 0; f < 6; f++) {
    const fa = (f / 6) * Math.PI * 2;
    const frond = buildLanceLeafBladeGeometry(0.42, 0.14);
    frond.rotateX(0.55);
    frond.rotateY(fa);
    fernParts.push(frond);
  }
  const fernGeo = mergeClean(fernParts);
  const fernCoords: [number, number][] = [
    [15.4, -47.9],
    [15.9, -51.6],
    [17.2, -53.8],
    [19.8, -54.1],
    [21.9, -52.8],
    [22.8, -49.5],
    [21.6, -46.4],
    [14.7, -44.2],
    [16.2, -48.6],
    [21.2, -48.1],
    [18.1, -52.9],
    [22.6, -51.4],
  ];
  const fernInst = new THREE.InstancedMesh(fernGeo, mossCapMat, fernCoords.length);
  fernCoords.forEach(([fx, fz], idx) => {
    const fy = getTerrainHeight(fx, fz);
    dummy.position.set(fx, fy + 0.02, fz);
    dummy.rotation.set(0, idx * 0.9, 0);
    dummy.scale.setScalar(0.95 + (idx % 3) * 0.18);
    dummy.updateMatrix();
    fernInst.setMatrixAt(idx, dummy.matrix);
  });
  fernInst.instanceMatrix.needsUpdate = true;
  peakGroup.add(fernInst);

  // Delicate white & soft-lavender woodland flowers around boulders & ferns
  const flowerInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.075, 0),
    createToonMaterial('#FFFFFF'),
    20,
  );
  const flColors = [
    new THREE.Color('#FFFDF7'),
    new THREE.Color('#E9D5FF'),
    new THREE.Color('#FBCFE8'),
  ];
  for (let f = 0; f < 20; f++) {
    const fa = f * 1.618;
    const rad = 2.9 + (f % 5) * 0.85;
    const fx = BAMBOO_PEAK_X + Math.cos(fa) * rad;
    const fz = BAMBOO_PEAK_Z + Math.sin(fa) * rad;
    const fy = getTerrainHeight(fx, fz);
    dummy.position.set(fx, fy + 0.07, fz);
    dummy.rotation.set(0.2, fa, 0.2);
    dummy.scale.set(1, 0.55, 1);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(f, dummy.matrix);
    flowerInst.setColorAt(f, flColors[f % flColors.length]);
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  peakGroup.add(flowerInst);

  // Scenic moss accent boulders around the bamboo grove
  const mossSpots: [number, number, number][] = [
    [15.4, -47.9, 0.55],
    [22.4, -46.8, 0.62],
    [20.8, -53.2, 0.58],
    [16.8, -53.6, 0.54],
  ];
  mossSpots.forEach(([mx, mz, ms]) => {
    const gy = getTerrainHeight(mx, mz);
    const boulder = new THREE.Group();
    boulder.position.set(mx, gy, mz);
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46 * ms, 1), basaltMat);
    stone.scale.set(1.22, 0.65, 1.04);
    stone.position.y = 0.14 * ms;
    const moss = new THREE.Mesh(
      new THREE.SphereGeometry(0.38 * ms, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mossCapMat,
    );
    moss.scale.set(1.1, 0.38, 0.95);
    moss.position.y = 0.34 * ms;
    boulder.add(stone, moss);
    peakGroup.add(boulder);
    colliders.push({ x: mx, z: mz, radius: 0.45 * ms });
  });

  // -------------------------------------------------------------------------
  // 5. INTERACTIVE HARVESTABLE TRE XANH (mat_bamboo) & MĂNG TRE (mat_bamboo_shoot)
  // -------------------------------------------------------------------------
  const harvestSprayParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = buildLanceLeafBladeGeometry(0.44, 0.11);
    leaf.rotateX(0.38);
    leaf.rotateY(a);
    leaf.translate(0, i % 2 === 0 ? 0.14 : 0, 0);
    harvestSprayParts.push(leaf);
  }
  const harvestCrownGeo = mergeClean(harvestSprayParts);
  const harvestLeafMat = createToonMaterial('#6CE068', { side: THREE.DoubleSide });
  const ribbonGoldMat = createToonMaterial('#FBBF24');

  const harvestBambooCoords: [number, number][] = [
    [15.5, -49.4],
    [16.6, -52.2],
    [22.4, -50.8],
    [22.2, -47.8],
    [18.8, -53.9],
  ];
  harvestBambooCoords.forEach(([bx, bz], idx) => {
    const gy = getTerrainHeight(bx, bz);
    const clump = new THREE.Group();
    clump.position.set(bx, gy - 0.03, bz);

    // 3 plump harvestable bright-jade bamboo stalks with gold ribbon & crisp lance-leaf sprays
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2 + idx * 0.4;
      const ox = Math.cos(a) * 0.14;
      const oz = Math.sin(a) * 0.14;
      const h = 2.4 + s * 0.28;
      const stalk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.085, h, 8),
        bambooJadeMat,
      );
      stalk.position.set(ox, h * 0.5, oz);
      stalk.rotation.z = Math.sin(a) * 0.04;
      clump.add(stalk);

      for (let k = 1; k <= 3; k++) {
        const kr = new THREE.Mesh(
          new THREE.TorusGeometry(0.082, 0.014, 5, 10),
          bambooNodeMat,
        );
        kr.rotation.x = Math.PI * 0.5;
        kr.position.set(ox, k * 0.64, oz);
        clump.add(kr);
      }

      if (s === 0) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.018, 6, 12), ribbonGoldMat);
        band.rotation.x = Math.PI * 0.5;
        band.position.set(ox, 0.92, oz);
        clump.add(band);
      }

      const crown = new THREE.Mesh(harvestCrownGeo, harvestLeafMat);
      crown.position.set(ox, h - 0.12, oz);
      crown.rotation.y = s * 1.2;
      clump.add(crown);
    }

    peakGroup.add(clump);
    colliders.push({ x: bx, z: bz, radius: 0.42 });
    harvestNodes.push({
      id: `upper_bamboo_${idx}`,
      kind: 'bamboo',
      x: bx,
      y: gy,
      z: bz,
      radius: 0.42,
      plateau: 'upper',
      applyShake: (wx, wz) => {
        clump.rotation.x = wx;
        clump.rotation.z = wz;
      },
    });
  });

  // 6 Sprouting Măng Tre (Bamboo Shoots - hand or tool forageable, regrows every 18s!)
  const shootBodyMat = createToonMaterial('#A1713E');
  const shootSheathMat = createToonMaterial('#EAD095');
  const shootTipMat = createToonMaterial('#86EFAC');
  const shootSoilMat = createToonMaterial('#5B412A');
  const SHOOT_REGROW_MS = 18000;

  const shootCoords: [number, number][] = [
    [15.8, -47.0],
    [16.3, -50.6],
    [21.6, -49.2],
    [21.4, -52.5],
    [17.6, -53.2],
    [20.2, -46.8],
  ];
  shootCoords.forEach(([sx, sz], idx) => {
    const gy = getTerrainHeight(sx, sz);
    const shootGroup = new THREE.Group();
    shootGroup.position.set(sx, gy - 0.02, sz);
    shootGroup.rotation.y = idx * 1.1;

    const soilRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.07, 10),
      shootSoilMat,
    );
    soilRing.position.y = 0.03;

    const mainCone = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.44, 9), shootBodyMat);
    mainCone.position.y = 0.23;
    const innerLayer = new THREE.Mesh(new THREE.ConeGeometry(0.112, 0.37, 9), shootSheathMat);
    innerLayer.position.set(0.015, 0.26, 0.01);
    const greenTip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.19, 8), shootTipMat);
    greenTip.position.y = 0.44;

    const sideShoot = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 8), shootSheathMat);
    sideShoot.position.set(0.13, 0.13, 0.06);
    sideShoot.rotation.z = -0.22;

    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), basaltMat);
    pebble.position.set(-0.16, 0.05, 0.1);

    shootGroup.add(soilRing, mainCone, innerLayer, greenTip, sideShoot, pebble);
    peakGroup.add(shootGroup);

    let regrowAt = 0;
    const handle: HarvestNodeHandle = {
      id: `upper_bamboo_shoot_${idx}`,
      kind: 'bamboo_shoot',
      available: true,
      x: sx,
      y: gy,
      z: sz,
      radius: 0.34,
      plateau: 'upper',
      applyShake: (wx, wz) => {
        shootGroup.rotation.x = wx;
        shootGroup.rotation.z = wz;
      },
      harvestMushroom: (nowMs: number) => {
        if (!handle.available) return false;
        handle.available = false;
        regrowAt = nowMs + SHOOT_REGROW_MS;
        shootGroup.visible = false;
        return true;
      },
      updateRegrow: (nowMs: number) => {
        if (!handle.available && regrowAt > 0 && nowMs >= regrowAt) {
          handle.available = true;
          regrowAt = 0;
          shootGroup.visible = true;
        }
      },
    };
    harvestNodes.push(handle);
  });

  // -------------------------------------------------------------------------
  // 6. 2 INTERACTIVE ONSEN SOAK SEATS (seated comfortably chest-deep in warm pool)
  // -------------------------------------------------------------------------
  const soakY = poolBaseY + 0.06;
  const onsenSeats: PicnicSeatInfo[] = [
    {
      id: ONSEN_SEAT_IDS[0],
      label: 'Ngâm suối nóng 1',
      color: '#38BDF8',
      x: ONSEN_POOL_X - 0.68,
      y: soakY,
      z: ONSEN_POOL_Z - 0.25,
      yaw: Math.atan2(0.68, 0.9),
    },
    {
      id: ONSEN_SEAT_IDS[1],
      label: 'Ngâm suối nóng 2',
      color: '#2DD4BF',
      x: ONSEN_POOL_X + 0.68,
      y: soakY,
      z: ONSEN_POOL_Z - 0.25,
      yaw: Math.atan2(-0.68, 0.9),
    },
  ];

  return {
    onsenSeats,
    onsenCenter: { x: ONSEN_POOL_X, z: ONSEN_POOL_Z },
    update: (elapsed: number, activeNear = true) => {
      if (!activeNear) return;

      // Gentle steam rise
      for (let i = 0; i < steamNodes.length; i++) {
        const sn = steamNodes[i];
        const prog = (elapsed * sn.speed + sn.phase) % 1;
        sn.mesh.position.set(
          sn.ox + Math.sin(elapsed * 1.4 + i) * 0.14,
          waterY + 0.12 + prog * 1.45,
          sn.oz + Math.cos(elapsed * 1.2 + i) * 0.14,
        );
        const puffScale = Math.sin(prog * Math.PI) * (0.65 + prog * 1.22);
        sn.mesh.scale.setScalar(Math.max(0.02, puffScale));
      }

      // Bobbing golden yuzu fruits & floating cedar tray
      for (let i = 0; i < yuzuNodes.length; i++) {
        const yz = yuzuNodes[i];
        yz.mesh.position.y = waterY + 0.026 + Math.sin(elapsed * 2.1 + yz.phase) * 0.012;
        yz.mesh.rotation.y = elapsed * 0.25 + yz.phase;
      }
      floatTray.position.y = waterY + 0.032 + Math.sin(elapsed * 1.65) * 0.01;
      floatTray.rotation.y = 0.28 + Math.sin(elapsed * 0.55) * 0.16;

      // Gentle Shishi-odoshi bamboo clapper tilt
      clapperPivot.rotation.x = Math.sin(elapsed * 1.15) * 0.14;

      // Expanding water ripples under spouts
      const ripProg1 = (elapsed * 0.65) % 1;
      rippleRing.scale.setScalar(0.8 + ripProg1 * 2.2);
      const ripProg2 = (elapsed * 0.55 + 0.5) % 1;
      rippleRing2.scale.setScalar(0.8 + ripProg2 * 2.0);
    },
  };
}
