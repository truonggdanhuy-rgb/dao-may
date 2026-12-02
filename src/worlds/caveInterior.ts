import * as THREE from 'three';
import { createLambertMaterial, createToonMaterial } from '../engine/materials';
import { CircleCollider, HarvestNodeHandle } from './islandFloraProps';
import { getSouthCliffFaceZ } from './upperTownPlateau';

export const CAVE_PORTAL_X = -5.6;
export const CAVE_FLOOR_Y = -6.0;
export const CAVE_PORTAL_CLIFF_Z = getSouthCliffFaceZ(CAVE_PORTAL_X, 0);
export const CAVE_STAIR_TOP_Z = CAVE_PORTAL_CLIFF_Z + 0.36;
export const CAVE_STAIR_BOT_Z = CAVE_PORTAL_CLIFF_Z - 6.84;
export const CAVE_CENTER_X = CAVE_PORTAL_X;
export const CAVE_CENTER_Z = CAVE_STAIR_BOT_Z - 10.6;
export const CAVE_WALK_RX = 11.4;
export const CAVE_WALK_RZ = 10.4;

// Underground glowing fishing pond coordinates inside cavern
export const CAVE_POND_CENTER_X = CAVE_CENTER_X - 5.2;
export const CAVE_POND_CENTER_Z = CAVE_CENTER_Z + 0.6;
export const CAVE_POND_RX = 2.95;
export const CAVE_POND_RZ = 2.25;
export const CAVE_POND_WATER_Y = CAVE_FLOOR_Y + 0.04;

// Cave mining signpost coordinates near bottom of stairs
export const CAVE_SIGN_X = CAVE_CENTER_X + 2.45;
export const CAVE_SIGN_Z = CAVE_STAIR_BOT_Z - 1.35;

// Cave ore boulder coordinates (6 large crystal-craggy boulders on East/North rim)
export const CAVE_ORE_BOULDER_SPECS: [number, number, number][] = [
  [CAVE_CENTER_X - 6.2, CAVE_CENTER_Z - 6.0, 1.05],
  [CAVE_CENTER_X - 1.2, CAVE_CENTER_Z - 7.8, 1.12],
  [CAVE_CENTER_X + 4.4, CAVE_CENTER_Z - 7.0, 1.08],
  [CAVE_CENTER_X + 7.6, CAVE_CENTER_Z - 2.6, 1.14],
  [CAVE_CENTER_X + 7.8, CAVE_CENTER_Z + 2.4, 1.04],
  [CAVE_CENTER_X + 5.2, CAVE_CENTER_Z + 6.4, 1.06],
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

/**
 * Builds:
 * 1) Exterior Natural Stacked-Boulder Cave Mouth with draping vines, moss,
 *    multi-petal flowers, animated songbird, and shaded rocky threshold.
 * 2) Hidden Standalone Organic Vaulted Cavern Chamber featuring:
 *    - Large craggy faceted cave ore boulders studded with decorative glowing gold & diamonds
 *    - Small clickable mining guide signpost
 *    - Glowing underground pond for catching luminous cave fish
 *    - Wild stone stairs + strictly 2 pooled PointLights for rock-solid FPS on weak hardware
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
  const stairTopZ = portalCliffZ + 0.36; // landing y = portalBaseY (~0.0)
  const stairBotZ = portalCliffZ - 6.84; // 18 * 0.40m = 7.20m long, floor y = -6.0
  const stepRise = (portalBaseY - CAVE_FLOOR_Y) / stepCount;
  const stepDepth = (stairTopZ - stairBotZ) / stepCount;
  const stairWalkHalfW = 1.15;

  // Organic Circular/Oval Cavern Dimensions (14m+ walk radius, 13.5m high vaulted ceiling)
  const cavCenterX = CAVE_PORTAL_X; // -5.6
  const cavCenterZ = stairBotZ - 10.6;
  const cavWalkRx = CAVE_WALK_RX;
  const cavWalkRz = CAVE_WALK_RZ;
  const cavCeilingY = 7.6; // 13.6m above floor -> completely open & free 360° camera rotation

  // Materials
  const extBoulderMatA = createToonMaterial('#767C85');
  const extBoulderMatB = createToonMaterial('#636973');
  const extBoulderMatC = createToonMaterial('#82878F');
  const extBoulderEarth = createToonMaterial('#6D675F');
  const extMossMatA = createToonMaterial('#5AA848');
  const extMossMatB = createToonMaterial('#4B923D');
  const vineStemMat = createToonMaterial('#3F7B36');
  const vineLeafMat = createToonMaterial('#67BA4D');

  const stepStoneMatA = createLambertMaterial('#8A919E');
  const stepStoneMatB = createLambertMaterial('#767E8B');
  const stepStoneMatC = createLambertMaterial('#959CA7');
  const cavFloorMat = createLambertMaterial('#565E70');
  const cavWallMat = createLambertMaterial('#FFFFFF', {
    vertexColors: true,
  });
  const ironMat = createLambertMaterial('#2D3138');
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: '#FFEAA8' });
  const lanternRimMat = createLambertMaterial('#96663B');
  const crystalMat = createLambertMaterial('#7CE3F5', {
    emissive: '#1D6B82',
    emissiveIntensity: 0.45,
  });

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
  // 2. LANTERN POSTS (GROUNDED ON STONE PLINTHS — ZERO FLOATING LAMPS!)
  // ---------------------------------------------------------------------------
  const lanternFlames: THREE.Mesh[] = [];
  const buildStonePostLantern = (x: number, baseY: number, z: number) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(x, baseY, z);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.46, 7), stepStoneMatB);
    plinth.position.y = 0.23;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 2.05, 7), ironMat);
    pole.position.y = 1.44;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.14, 8), ironMat);
    cap.position.y = 2.62;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.24, 8), lanternGlowMat);
    glass.position.y = 2.48;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.06, 8), lanternRimMat);
    base.position.y = 2.34;

    pGrp.add(plinth, pole, cap, glass, base);
    cavernGroup.add(pGrp);
    lanternFlames.push(glass);
  };

  // Strictly 2 pooled PointLights covering stairs + vaulted organic cavern (never add more for GPU perf)
  const stairLight = new THREE.PointLight('#FFCC78', 0, 36, 0.5);
  stairLight.position.set(CAVE_PORTAL_X, 1.4, portalCliffZ - 2.6);
  const cavernLight = new THREE.PointLight('#FFC770', 0, 48, 0.46);
  cavernLight.position.set(cavCenterX, 3.2, cavCenterZ);
  cavernGroup.add(stairLight, cavernLight);

  // ---------------------------------------------------------------------------
  // 3. ORGANIC SCULPTED CAVERN SHELL (NON-BOXY MULTI-FACETED STONE DOME!)
  // ---------------------------------------------------------------------------
  const segs = 22;
  const wallRings = 7;
  const shellRx = cavWalkRx + 2.4;
  const shellRz = cavWalkRz + 4.4;
  const shellCenterZ = cavCenterZ + 1.4;
  const shellPositions: number[] = [];
  const shellColors: number[] = [];
  const shellIndices: number[] = [];

  const cCavBase = new THREE.Color('#474E5E');
  const cCavMid = new THREE.Color('#535A6B');
  const cCavHigh = new THREE.Color('#3B4150');
  const cCavPeak = new THREE.Color('#2E3342');
  const tmpC = new THREE.Color();

  const getCaveWallScale = (angle: number, fracY: number) => {
    const waveA = Math.sin(angle * 3 + 0.7) * 0.085;
    const waveB = Math.cos(angle * 5 - 1.1) * 0.055;
    const strata = Math.sin(fracY * Math.PI * 3.0 + angle * 2.0) * 0.045;
    const domeCurve = Math.sqrt(Math.max(0.06, 1 - Math.pow(fracY, 1.65)));
    return (0.98 + waveA + waveB + strata) * domeCurve;
  };

  for (let r = 0; r < wallRings; r++) {
    const fracY = r / (wallRings - 1);
    const ringY = THREE.MathUtils.lerp(CAVE_FLOOR_Y - 0.5, cavCeilingY, Math.pow(fracY, 0.78));
    for (let s = 0; s < segs; s++) {
      const angle = (s / segs) * Math.PI * 2;
      const scale = getCaveWallScale(angle, fracY * 0.92);
      const px = cavCenterX + Math.cos(angle) * shellRx * scale;
      const pz = shellCenterZ + Math.sin(angle) * shellRz * scale;
      shellPositions.push(px, ringY, pz);

      const tintNoise = 0.5 + 0.5 * Math.sin(angle * 7 + r * 1.4);
      tmpC.copy(cCavBase).lerp(cCavMid, tintNoise);
      if (fracY > 0.45) {
        tmpC.lerp(cCavHigh, smoothstep(0.45, 0.85, fracY));
      }
      if (fracY > 0.8) {
        tmpC.lerp(cCavPeak, smoothstep(0.8, 1.0, fracY));
      }
      shellColors.push(tmpC.r, tmpC.g, tmpC.b);
    }
  }

  const domeApexIdx = shellPositions.length / 3;
  shellPositions.push(cavCenterX, cavCeilingY + 1.4, shellCenterZ);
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

  const floorDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(shellRx * 1.05, shellRx * 1.08, 0.8, 22),
    cavFloorMat,
  );
  floorDisc.scale.set(1, 1, shellRz / shellRx);
  floorDisc.position.set(cavCenterX, CAVE_FLOOR_Y - 0.4, shellCenterZ);
  cavernGroup.add(floorDisc);

  // Perimeter wild rock cliff clusters, stalactites & glowing crystals
  const rockMatA = createLambertMaterial('#4B5263');
  const rockMatB = createLambertMaterial('#586073');
  const stalactiteGeo = new THREE.ConeGeometry(0.42, 2.2, 5);
  const crystalGeo = new THREE.ConeGeometry(0.24, 1.15, 5);
  const boulderClusterGeo = new THREE.DodecahedronGeometry(1.0, 0);

  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + 0.14;
    if (Math.sin(angle) > 0.72) continue;

    const rimDist = 0.92 + (i % 3) * 0.05;
    const rx = cavCenterX + Math.cos(angle) * shellRx * rimDist;
    const rz = shellCenterZ + Math.sin(angle) * shellRz * rimDist;
    const h = 2.6 + (i % 4) * 1.1;

    const ledgeRock = new THREE.Mesh(boulderClusterGeo, i % 2 === 0 ? rockMatA : rockMatB);
    ledgeRock.scale.set(1.6 + (i % 2) * 0.5, h * 0.55, 1.5 + ((i + 1) % 2) * 0.4);
    ledgeRock.rotation.set((i % 3) * 0.18, angle + 0.5, ((i + 1) % 3) * 0.14);
    ledgeRock.position.set(rx, CAVE_FLOOR_Y + h * 0.42, rz);
    cavernGroup.add(ledgeRock);

    if (i % 2 === 0) {
      for (let c = 0; c < 3; c++) {
        const cr = new THREE.Mesh(crystalGeo, crystalMat);
        cr.scale.setScalar(0.65 + c * 0.22);
        cr.position.set(
          rx - Math.cos(angle) * 0.95 + (c - 1) * 0.28,
          CAVE_FLOOR_Y + 0.45 + c * 0.1,
          rz - Math.sin(angle) * 0.95,
        );
        cr.rotation.set(0.25 - c * 0.12, angle, (c - 1) * 0.28);
        cavernGroup.add(cr);
      }
    }
  }

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.3;
    const distFrac = 0.35 + (i % 3) * 0.18;
    const sx = cavCenterX + Math.cos(a) * shellRx * distFrac;
    const sz = shellCenterZ + Math.sin(a) * shellRz * distFrac;
    const st = new THREE.Mesh(stalactiteGeo, i % 2 === 0 ? rockMatA : rockMatB);
    st.rotation.x = Math.PI;
    st.scale.set(0.8 + (i % 3) * 0.35, 0.7 + (i % 2) * 0.5, 0.8 + (i % 3) * 0.35);
    st.position.set(sx, cavCeilingY - 0.55, sz);
    cavernGroup.add(st);
  }

  // Natural mossy rocky arch framing the South exit at the top of the stairs
  const exitArchY = portalBaseY;
  const exitArchZ = stairTopZ + 0.85;
  addBoulder(cavernGroup, CAVE_PORTAL_X - 1.55, exitArchY + 0.9, exitArchZ, 1.3, 1.7, 1.1, 0.1, 0.4, 0, rockMatA);
  addBoulder(cavernGroup, CAVE_PORTAL_X + 1.55, exitArchY + 0.9, exitArchZ, 1.3, 1.7, 1.1, -0.1, -0.4, 0, rockMatA);
  addBoulder(cavernGroup, CAVE_PORTAL_X, exitArchY + 2.45, exitArchZ, 2.2, 0.95, 1.15, 0, 0.2, 0, rockMatB);
  const exitGlowDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.3),
    new THREE.MeshBasicMaterial({ color: '#BCE8FC', side: THREE.DoubleSide }),
  );
  exitGlowDoor.position.set(CAVE_PORTAL_X, exitArchY + 1.15, exitArchZ - 0.12);
  cavernGroup.add(exitGlowDoor);

  const terraceH = portalBaseY - CAVE_FLOOR_Y + 0.08;
  const landingBank = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.9, terraceH, 8),
    rockMatA,
  );
  landingBank.position.set(CAVE_PORTAL_X, CAVE_FLOOR_Y + terraceH * 0.5 - 0.04, stairTopZ + 0.9);
  cavernGroup.add(landingBank);

  // ---------------------------------------------------------------------------
  // 4. WILD STONE STAIRCASE — ZERO Z-FIGHTING & EXACT SURFACE HEIGHT!
  // ---------------------------------------------------------------------------
  const slabMats = [stepStoneMatA, stepStoneMatB, stepStoneMatC];
  const curbRockGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const mossTuftGeo = new THREE.SphereGeometry(0.15, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.5);

  const stepTopAtIndex = (idx: number) => portalBaseY - (idx + 1) * stepRise;

  for (let i = 0; i < stepCount; i++) {
    const exactTopY = stepTopAtIndex(i);
    const sz = stairTopZ - (i + 0.5) * stepDepth;

    const colH = Math.max(0.25, exactTopY - CAVE_FLOOR_Y - 0.12);
    const supportCol = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, colH, stepDepth - 0.02),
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
      curb.scale.set(1.14, 0.75 + (i % 3) * 0.1, 0.94);
      curb.rotation.set(i * 0.4, side * 0.6, i * 0.3);
      curb.position.set(CAVE_PORTAL_X + side * 1.46, exactTopY - 0.02, sz);
      cavernGroup.add(curb);

      if ((i + (side > 0 ? 1 : 0)) % 4 === 0) {
        const stepMoss = new THREE.Mesh(mossTuftGeo, extMossMatB);
        stepMoss.scale.set(1.1, 0.5, 0.9);
        stepMoss.position.set(CAVE_PORTAL_X + side * 1.4, exactTopY + 0.12, sz + 0.04);
        cavernGroup.add(stepMoss);
      }
    }
  }

  const stairPlinthA = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.58, Math.max(0.4, stepTopAtIndex(3) - CAVE_FLOOR_Y), 7),
    rockMatA,
  );
  stairPlinthA.position.set(
    CAVE_PORTAL_X - 1.72,
    (stepTopAtIndex(3) + CAVE_FLOOR_Y) * 0.5,
    stairTopZ - 3.5 * stepDepth,
  );
  cavernGroup.add(stairPlinthA);
  buildStonePostLantern(CAVE_PORTAL_X - 1.72, stepTopAtIndex(3), stairTopZ - 3.5 * stepDepth);

  const stairPlinthB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.58, Math.max(0.4, stepTopAtIndex(11) - CAVE_FLOOR_Y), 7),
    rockMatA,
  );
  stairPlinthB.position.set(
    CAVE_PORTAL_X + 1.72,
    (stepTopAtIndex(11) + CAVE_FLOOR_Y) * 0.5,
    stairTopZ - 11.5 * stepDepth,
  );
  cavernGroup.add(stairPlinthB);
  buildStonePostLantern(CAVE_PORTAL_X + 1.72, stepTopAtIndex(11), stairTopZ - 11.5 * stepDepth);

  const cavernLanternAngles = [2.25, 2.95, 3.7, 5.72, 0.15, 0.85];
  for (const ang of cavernLanternAngles) {
    const lx = cavCenterX + Math.cos(ang) * (cavWalkRx - 0.55);
    const lz = cavCenterZ + Math.sin(ang) * (cavWalkRz - 0.55);
    buildStonePostLantern(lx, CAVE_FLOOR_Y, lz);
  }

  // Subtle flat basalt flagstones across central cavern path
  const tileGeo = new THREE.CylinderGeometry(1.05, 1.15, 0.05, 8);
  const tileMat = createLambertMaterial('#626A7D');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 1.4 - 0.8;
    const d = 2.6 + (i % 2) * 1.9;
    const tx = cavCenterX + 0.6 + Math.cos(a) * d;
    const tz = cavCenterZ + Math.sin(a) * d;
    const tile = new THREE.Mesh(tileGeo, tileMat);
    tile.scale.set(0.85 + (i % 3) * 0.2, 1, 0.75 + (i % 2) * 0.2);
    tile.position.set(tx, CAVE_FLOOR_Y + 0.028, tz);
    tile.rotation.y = i * 0.9;
    cavernGroup.add(tile);
  }

  // ---------------------------------------------------------------------------
  // 5. UNDERGROUND GLOWING FISHING POND (WEST SIDE OF CAVERN)
  // ---------------------------------------------------------------------------
  const pondX = CAVE_POND_CENTER_X;
  const pondZ = CAVE_POND_CENTER_Z;
  const pondRx = CAVE_POND_RX;
  const pondRz = CAVE_POND_RZ;
  const pondGroup = new THREE.Group();
  pondGroup.position.set(pondX, CAVE_FLOOR_Y, pondZ);
  cavernGroup.add(pondGroup);

  // Dark deep stone basin floor slightly below glowing surface
  const pondBasinMat = new THREE.MeshBasicMaterial({ color: '#092B3E' });
  const pondBasin = new THREE.Mesh(new THREE.CircleGeometry(1, 20), pondBasinMat);
  pondBasin.rotation.x = -Math.PI * 0.5;
  pondBasin.scale.set(pondRx, pondRz, 1);
  pondBasin.position.y = 0.015;
  pondGroup.add(pondBasin);

  // Translucent luminous teal water surface
  const pondWaterMat = new THREE.MeshBasicMaterial({
    color: '#2ED3E6',
    transparent: true,
    opacity: 0.78,
  });
  const pondWater = new THREE.Mesh(new THREE.CircleGeometry(0.98, 22), pondWaterMat);
  pondWater.rotation.x = -Math.PI * 0.5;
  pondWater.scale.set(pondRx, pondRz, 1);
  pondWater.position.y = 0.04;
  pondGroup.add(pondWater);

  // Gentle expanding bioluminescent water ripple rings (animated in update)
  const pondRipples: THREE.Mesh[] = [];
  const rippleGeo = new THREE.RingGeometry(0.32, 0.38, 18);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: '#A5F3FC',
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  for (let r = 0; r < 2; r++) {
    const rp = new THREE.Mesh(rippleGeo, rippleMat);
    rp.rotation.x = -Math.PI * 0.5;
    rp.position.set(r === 0 ? -0.45 : 0.65, 0.052, r === 0 ? 0.25 : -0.35);
    pondGroup.add(rp);
    pondRipples.push(rp);
  }

  // Rocky mossy stones & glowing pond crystals rimming the water bank
  const pondRimMatA = createLambertMaterial('#5B657A');
  const pondRimMatB = createLambertMaterial('#495163');
  const pondCrystalGlow = createLambertMaterial('#67E8F9', {
    emissive: '#0891B2',
    emissiveIntensity: 0.65,
  });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rx = Math.cos(a) * (pondRx + 0.18);
    const rz = Math.sin(a) * (pondRz + 0.16);
    const rimRock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.38, 0),
      i % 2 === 0 ? pondRimMatA : pondRimMatB,
    );
    rimRock.scale.set(1.25 + (i % 3) * 0.2, 0.48 + (i % 2) * 0.16, 1.05);
    rimRock.rotation.set(0.1 * i, a, 0.08 * i);
    rimRock.position.set(rx, 0.14, rz);
    pondGroup.add(rimRock);

    if (i % 5 === 1) {
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), pondCrystalGlow);
      cr.scale.set(0.85, 1.85, 0.85);
      cr.position.set(rx * 0.98, 0.28, rz * 0.98);
      cr.rotation.z = Math.cos(a) * -0.25;
      pondGroup.add(cr);
    }
  }

  // ---------------------------------------------------------------------------
  // 6. LARGE CRAGGY CAVERN ORE BOULDERS + DECORATIVE GOLD & DIAMONDS!
  // ---------------------------------------------------------------------------
  const cavBoulderColliders: CircleCollider[] = [];
  const harvestNodes: HarvestNodeHandle[] = [];

  const caveRockBodyMat = createToonMaterial('#3B4254');
  const caveRockEdgeMat = createToonMaterial('#4B5368');
  const caveRockPlateMat = createToonMaterial('#2D3342');
  const goldAccentMat = createToonMaterial('#FACC15', {
    emissive: '#CA8A04',
    emissiveIntensity: 0.68,
  });
  const diamondAccentMat = createToonMaterial('#67E8F9', {
    emissive: '#06B6D4',
    emissiveIntensity: 0.78,
  });

  const sharedOreShardGeo = new THREE.OctahedronGeometry(0.16, 0);
  const sharedGoldNuggetGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const oreShimmerMeshes: { mesh: THREE.Mesh; baseScale: number; phase: number }[] = [];

  CAVE_ORE_BOULDER_SPECS.forEach(([bx, bz, bScale], idx) => {
    const boulderGroup = new THREE.Group();
    boulderGroup.position.set(bx, CAVE_FLOOR_Y, bz);

    const visual = new THREE.Group();
    boulderGroup.add(visual);

    // Distinct angular craggy cave silhouette (tall hexagonal/octagonal mineral monoliths + jagged base, totally unlike rounded outdoor stones!)
    const mainCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62 * bScale, 1.05 * bScale, 1.55 * bScale, 6),
      caveRockBodyMat,
    );
    mainCore.position.y = 0.76 * bScale;
    mainCore.rotation.y = idx * 0.85;
    visual.add(mainCore);

    const peakSpire = new THREE.Mesh(
      new THREE.ConeGeometry(0.64 * bScale, 0.82 * bScale, 6),
      caveRockEdgeMat,
    );
    peakSpire.position.set(0.08 * bScale, 1.88 * bScale, -0.06 * bScale);
    peakSpire.rotation.set(0.16, idx * 0.7, -0.14);
    visual.add(peakSpire);

    // Asymmetric jagged stone side buttresses
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2 + idx * 0.6;
      const flank = new THREE.Mesh(
        new THREE.ConeGeometry(0.58 * bScale, 1.15 * bScale, 5),
        s % 2 === 0 ? caveRockPlateMat : caveRockEdgeMat,
      );
      flank.position.set(
        Math.cos(a) * 0.68 * bScale,
        0.52 * bScale,
        Math.sin(a) * 0.68 * bScale,
      );
      flank.rotation.set(Math.sin(a) * 0.34, a, -Math.cos(a) * 0.34);
      visual.add(flank);
    }

    // Embedded decorative glowing gold nuggets & cyan diamond shards (strictly visual accents!)
    for (let gIdx = 0; gIdx < 3; gIdx++) {
      const ga = idx * 1.1 + gIdx * 2.1;
      const gold = new THREE.Mesh(sharedGoldNuggetGeo, goldAccentMat);
      const gs = (0.78 + (gIdx % 2) * 0.25) * bScale;
      gold.scale.set(gs * 1.15, gs * 0.85, gs);
      gold.position.set(
        Math.cos(ga) * 0.78 * bScale,
        (0.55 + gIdx * 0.34) * bScale,
        Math.sin(ga) * 0.78 * bScale,
      );
      gold.rotation.set(gIdx, ga, 0.4);
      visual.add(gold);
      oreShimmerMeshes.push({ mesh: gold, baseScale: gs, phase: idx + gIdx * 1.3 });
    }

    for (let dIdx = 0; dIdx < 2; dIdx++) {
      const da = idx * 1.5 + dIdx * 3.1 + 0.9;
      const dia = new THREE.Mesh(sharedOreShardGeo, diamondAccentMat);
      const ds = (0.85 + dIdx * 0.22) * bScale;
      dia.scale.set(ds * 0.75, ds * 1.45, ds * 0.75);
      dia.position.set(
        Math.cos(da) * 0.72 * bScale,
        (0.88 + dIdx * 0.42) * bScale,
        Math.sin(da) * 0.72 * bScale,
      );
      dia.rotation.set(Math.sin(da) * 0.55, da, -Math.cos(da) * 0.55);
      visual.add(dia);
      oreShimmerMeshes.push({ mesh: dia, baseScale: ds, phase: idx * 2 + dIdx * 1.7 });
    }

    cavernGroup.add(boulderGroup);
    cavBoulderColliders.push({
      x: bx,
      z: bz,
      radius: 1.02 * bScale,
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
  // 7. SMALL CLICKABLE MINING GUIDE SIGNPOST NEAR STAIR LANDING
  // ---------------------------------------------------------------------------
  const signGroup = new THREE.Group();
  signGroup.position.set(CAVE_SIGN_X, CAVE_FLOOR_Y, CAVE_SIGN_Z);
  signGroup.rotation.y = -0.38;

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

  // Cute decorative mini pickaxe & gem lines on board face + top lantern gem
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
    new THREE.OctahedronGeometry(0.085, 0),
    signCrystalMat,
  );
  signGem.position.set(0, 1.28, 0);

  // Invisible slightly oversized hit proxy for effortless tapping
  const signHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.4, 0.65),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  signHitProxy.position.y = 0.72;

  signGroup.add(signPost, signPlank, signFace, lineA, lineB, signGem, signHitProxy);
  cavernGroup.add(signGroup);

  const signAnchor = new THREE.Vector3(CAVE_SIGN_X, CAVE_FLOOR_Y + 0.95, CAVE_SIGN_Z);
  const signRayTargets: THREE.Object3D[] = [signPlank, signFace, signGem, signHitProxy];

  // ---------------------------------------------------------------------------
  // 8. GROUND HEIGHT, ORGANIC ELLIPTICAL COLLISION & FREE 360° CAMERA CONTAINMENT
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

    if (rz > stairBotZ + 0.05) {
      const minX = CAVE_PORTAL_X - (stairWalkHalfW - actorRadius * 0.2);
      const maxX = CAVE_PORTAL_X + (stairWalkHalfW - actorRadius * 0.2);
      rx = THREE.MathUtils.clamp(rx, minX, maxX);
      rz = Math.min(rz, exitZ + 0.2);
      return { x: rx, z: rz };
    }

    // Organic elliptical walkable perimeter matching sculpted cave rocks
    const nx = (rx - cavCenterX) / (cavWalkRx - actorRadius);
    const nz = (rz - cavCenterZ) / (cavWalkRz - actorRadius);
    const normR = Math.hypot(nx, nz);
    if (normR > 1) {
      rx = cavCenterX + (nx / normR) * (cavWalkRx - actorRadius);
      rz = cavCenterZ + (nz / normR) * (cavWalkRz - actorRadius);
    }

    // Keep south stair flanks outside stair corridor solid
    const inDoorwayX =
      rx >= CAVE_PORTAL_X - (stairWalkHalfW - actorRadius * 0.2) &&
      rx <= CAVE_PORTAL_X + (stairWalkHalfW - actorRadius * 0.2);
    if (!inDoorwayX && rz > stairBotZ - actorRadius * 0.5) {
      rz = stairBotZ - actorRadius * 0.5;
    }

    // Push player cleanly onto the bank of the underground pond
    const pnx = (rx - pondX) / (pondRx + actorRadius * 0.85);
    const pnz = (rz - pondZ) / (pondRz + actorRadius * 0.85);
    const pNorm = Math.hypot(pnx, pnz);
    if (pNorm > 1e-5 && pNorm < 1) {
      rx = pondX + (pnx / pNorm) * (pondRx + actorRadius * 0.85);
      rz = pondZ + (pnz / pNorm) * (pondRz + actorRadius * 0.85);
    }

    // Push around cave ore boulders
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

    // Signpost collision
    const sdx = rx - CAVE_SIGN_X;
    const sdz = rz - CAVE_SIGN_Z;
    const sDist = Math.hypot(sdx, sdz);
    const sMin = 0.42 + actorRadius;
    if (sDist > 1e-5 && sDist < sMin) {
      rx = CAVE_SIGN_X + (sdx / sDist) * sMin;
      rz = CAVE_SIGN_Z + (sdz / sDist) * sMin;
    }

    return { x: rx, z: rz };
  };

  const clampCameraPosition = (camPos: THREE.Vector3) => {
    const camRx = cavWalkRx + 0.8;
    const camRz = cavWalkRz + 2.8;
    const nx = (camPos.x - cavCenterX) / camRx;
    const nz = (camPos.z - shellCenterZ) / camRz;
    const normR = Math.hypot(nx, nz);
    if (normR > 1) {
      camPos.x = cavCenterX + (nx / normR) * camRx;
      camPos.z = shellCenterZ + (nz / normR) * camRz;
    }
    const floorUnderCam =
      camPos.z >= stairBotZ && Math.abs(camPos.x - CAVE_PORTAL_X) <= 1.5
        ? getGroundHeight(camPos.x, camPos.z)
        : CAVE_FLOOR_Y;
    camPos.y = THREE.MathUtils.clamp(
      camPos.y,
      floorUnderCam + 0.65,
      cavCeilingY - 1.2,
    );
  };

  const setLightsEnabled = (enabled: boolean) => {
    stairLight.intensity = enabled ? 14.0 : 0;
    cavernLight.intensity = enabled ? 22.0 : 0;
    cavernGroup.visible = enabled;
    portalGroup.visible = !enabled;
  };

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
    update: (elapsed: number, _delta: number, inCave: boolean) => {
      if (!inCave) {
        birdHead.rotation.y = Math.sin(elapsed * 1.45) * 0.34;
        birdHead.rotation.x = Math.sin(elapsed * 2.2) * 0.08;
        birdTail.rotation.x = Math.sin(elapsed * 3.1) * 0.14;
        return;
      }
      const pulse = 1 + Math.sin(elapsed * 3.1) * 0.045;
      stairLight.intensity = 14.0 * pulse;
      cavernLight.intensity = 22.0 * (1 + Math.cos(elapsed * 2.4) * 0.04);
      for (let i = 0; i < lanternFlames.length; i++) {
        const s = 0.96 + Math.sin(elapsed * 4.2 + i * 1.3) * 0.05;
        lanternFlames[i].scale.set(s, 1, s);
      }

      // Pond gentle shimmer ripples
      for (let r = 0; r < pondRipples.length; r++) {
        const phase = ((elapsed * 0.55 + r * 0.5) % 1);
        const rScale = 0.5 + phase * 1.55;
        pondRipples[r].scale.setScalar(rScale);
      }

      // Signpost top gem bobbing + subtle ore twinkle
      signGem.position.y = 1.28 + Math.sin(elapsed * 2.5) * 0.03;
      signGem.rotation.y = elapsed * 0.9;
      for (let i = 0; i < oreShimmerMeshes.length; i++) {
        const item = oreShimmerMeshes[i];
        const tw = 1 + Math.sin(elapsed * 2.8 + item.phase) * 0.045;
        item.mesh.scale.y = item.baseScale * tw;
      }
    },
    dispose: () => {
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
