import * as THREE from 'three';
import { createToonMaterial, getBlobShadowTexture } from '../engine/materials';
import {
  VILLAGER_CATALOG,
  VillagerSpec,
} from '../features/villagers/villagerCatalog';

export interface VillagerInstance {
  spec: VillagerSpec;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  armLeftPivot: THREE.Group;
  armRightPivot: THREE.Group;
  legLeftPivot: THREE.Group;
  legRightPivot: THREE.Group;
  tailPivot: THREE.Group | null;
  openEyes: THREE.Group[];
  happyEyes: THREE.Mesh[];
  hitMesh: THREE.Mesh;
  x: number;
  z: number;
  yaw: number;
  waypointIdx: number;
  pauseTimer: number;
  isMoving: boolean;
  walkPhase: number;
  waveTimer: number;
  blinkTimer: number;
  isBlinking: boolean;
  phaseOffset: number;
}

export interface VillagerManager {
  group: THREE.Group;
  allRayTargets: THREE.Object3D[];
  getVillagers: () => VillagerInstance[];
  triggerWave: (villagerId: string) => void;
  getNearestVillager: (
    px: number,
    pz: number,
    py: number,
    maxDist?: number,
  ) => VillagerInstance | null;
  getHeadAnchor: (villager: VillagerInstance, out: THREE.Vector3) => THREE.Vector3;
  update: (
    delta: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    playerY: number,
    activeVillagerId: string | null,
    getGroundHeight: (x: number, z: number, curY?: number) => number,
    resolveCollision: (
      x: number,
      z: number,
      radius?: number,
      curY?: number,
    ) => { x: number; z: number },
  ) => void;
  dispose: () => void;
}

interface SharedVillagerAssets {
  pantsMat: THREE.Material;
  shoeMat: THREE.Material;
  darkMat: THREE.Material;
  whiteMat: THREE.Material;
  cheekMat: THREE.Material;
  creamMat: THREE.Material;
  goldMat: THREE.Material;
  hatWoodMat: THREE.Material;
  leafMat: THREE.Material;
  shadowGeo: THREE.PlaneGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  torsoGeo: THREE.LatheGeometry;
  shortsGeo: THREE.CylinderGeometry;
  legGeo: THREE.CapsuleGeometry;
  shoeGeo: THREE.SphereGeometry;
  armGeo: THREE.CapsuleGeometry;
  pawGeo: THREE.SphereGeometry;
  headGeo: THREE.SphereGeometry;
  snoutGeo: THREE.SphereGeometry;
  noseGeo: THREE.SphereGeometry;
  cheekGeo: THREE.SphereGeometry;
  eyeBallGeo: THREE.SphereGeometry;
  glintGeo: THREE.SphereGeometry;
  happyArcGeo: THREE.TorusGeometry;
  hitGeo: THREE.CylinderGeometry;
  hitMat: THREE.MeshBasicMaterial;
}

function createSharedVillagerAssets(): SharedVillagerAssets {
  const shadowGeo = new THREE.PlaneGeometry(0.92, 0.92);
  shadowGeo.rotateX(-Math.PI / 2);

  const tunicPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.245, 0.02),
    new THREE.Vector2(0.258, 0.12),
    new THREE.Vector2(0.232, 0.27),
    new THREE.Vector2(0.205, 0.41),
    new THREE.Vector2(0.155, 0.45),
    new THREE.Vector2(0.001, 0.45),
  ];

  return {
    pantsMat: createToonMaterial('#534134'),
    shoeMat: createToonMaterial('#6B4124'),
    darkMat: createToonMaterial('#231C17'),
    whiteMat: createToonMaterial('#FFFFFF'),
    cheekMat: createToonMaterial('#F2959B'),
    creamMat: createToonMaterial('#FAF2E3'),
    goldMat: createToonMaterial('#E8C15A'),
    hatWoodMat: createToonMaterial('#D2A463'),
    leafMat: createToonMaterial('#56A84C'),
    shadowGeo,
    shadowMat: new THREE.MeshBasicMaterial({
      map: getBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
    torsoGeo: new THREE.LatheGeometry(tunicPts, 16),
    shortsGeo: new THREE.CylinderGeometry(0.215, 0.23, 0.13, 14),
    legGeo: new THREE.CapsuleGeometry(0.062, 0.12, 5, 8),
    shoeGeo: new THREE.SphereGeometry(0.088, 9, 7),
    armGeo: new THREE.CapsuleGeometry(0.058, 0.11, 5, 8),
    pawGeo: new THREE.SphereGeometry(0.068, 8, 7),
    headGeo: new THREE.SphereGeometry(0.335, 18, 14),
    snoutGeo: new THREE.SphereGeometry(0.138, 12, 9),
    noseGeo: new THREE.SphereGeometry(0.048, 8, 6),
    cheekGeo: new THREE.SphereGeometry(0.052, 7, 5),
    eyeBallGeo: new THREE.SphereGeometry(0.036, 9, 7),
    glintGeo: new THREE.SphereGeometry(0.012, 5, 4),
    happyArcGeo: new THREE.TorusGeometry(0.034, 0.009, 5, 10, Math.PI),
    hitGeo: new THREE.CylinderGeometry(0.45, 0.45, 1.55, 8),
    hitMat: new THREE.MeshBasicMaterial({ visible: false }),
  };
}

function addSpeciesDetails(
  spec: VillagerSpec,
  headPivot: THREE.Group,
  pelvisPivot: THREE.Group,
  furMat: THREE.Material,
  secMat: THREE.Material,
  outfitMat: THREE.Material,
  shared: SharedVillagerAssets,
): THREE.Group | null {
  const { darkMat, goldMat, hatWoodMat, leafMat } = shared;
  let tailPivot: THREE.Group | null = null;

  // Tail pivot mounted at back of pelvis
  tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.07, -0.22);
  pelvisPivot.add(tailPivot);

  switch (spec.species) {
    case 'cat': {
      // Pointy striped cat ears + curved cat tail
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 4), furMat);
        ear.position.set(side * 0.21, 0.29, 0.02);
        ear.rotation.set(0.12, side * 0.18, -side * 0.34);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.15, 4), shared.cheekMat);
        inner.position.set(side * 0.21, 0.27, 0.055);
        inner.rotation.copy(ear.rotation);
        headPivot.add(ear, inner);
      }
      // Tabby forehead stripes
      for (const sx of [-0.055, 0, 0.055]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.08, 0.04), darkMat);
        stripe.position.set(sx, 0.24, 0.25);
        headPivot.add(stripe);
      }
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.26, 4, 7), furMat);
      tail.position.set(0, 0.1, -0.14);
      tail.rotation.x = -0.82;
      tailPivot.add(tail);
      break;
    }
    case 'fox': {
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 4), furMat);
        ear.position.set(side * 0.21, 0.31, 0.02);
        ear.rotation.set(0.1, side * 0.2, -side * 0.36);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.12, 4), darkMat);
        tip.position.set(side * 0.24, 0.39, 0.02);
        tip.rotation.copy(ear.rotation);
        headPivot.add(ear, tip);
      }
      const bushTail = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), furMat);
      bushTail.scale.set(0.9, 0.9, 1.7);
      bushTail.position.set(0, 0.07, -0.18);
      const bushTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), secMat);
      bushTip.position.set(0, 0.08, -0.35);
      tailPivot.add(bushTail, bushTip);
      break;
    }
    case 'panda': {
      // Round black panda ears & eye patches
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), secMat);
        ear.position.set(side * 0.25, 0.29, 0);
        const patch = new THREE.Mesh(new THREE.SphereGeometry(0.082, 9, 7), secMat);
        patch.scale.set(1.15, 1.25, 0.45);
        patch.position.set(side * 0.12, 0.03, 0.28);
        patch.rotation.z = side * -0.22;
        headPivot.add(ear, patch);
      }
      const pTail = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), secMat);
      pTail.position.set(0, 0.02, -0.04);
      tailPivot.add(pTail);
      break;
    }
    case 'squirrel': {
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.2, 6), furMat);
        ear.position.set(side * 0.19, 0.3, 0.02);
        ear.rotation.z = -side * 0.26;
        headPivot.add(ear);
      }
      // Big curled bushy squirrel tail
      const tailLower = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), furMat);
      tailLower.scale.set(0.95, 1.35, 1.15);
      tailLower.position.set(0, 0.14, -0.13);
      const tailUpper = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), furMat);
      tailUpper.scale.set(0.95, 1.2, 1.1);
      tailUpper.position.set(0, 0.34, -0.18);
      tailPivot.add(tailLower, tailUpper);
      break;
    }
    case 'beaver': {
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), furMat);
        ear.position.set(side * 0.25, 0.24, 0);
        headPivot.add(ear);
      }
      // Cute buck teeth under snout
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.03), shared.whiteMat);
      tooth.position.set(0, -0.115, 0.39);
      headPivot.add(tooth);
      // Flat paddle beaver tail
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.36), darkMat);
      paddle.position.set(0, 0.01, -0.18);
      paddle.rotation.x = 0.28;
      tailPivot.add(paddle);
      break;
    }
    case 'duck': {
      // Top tuft + orange duck bill & webbed tail
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), furMat);
      tuft.position.set(0, 0.36, 0.02);
      tuft.rotation.x = -0.25;
      const bill = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), secMat);
      bill.scale.set(1.25, 0.45, 1.2);
      bill.position.set(0, -0.055, 0.36);
      headPivot.add(tuft, bill);
      const duckTail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 6), furMat);
      duckTail.rotation.x = -Math.PI * 0.45;
      duckTail.position.set(0, 0.04, -0.08);
      tailPivot.add(duckTail);
      break;
    }
    case 'bunny': {
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.3, 5, 8), furMat);
        ear.position.set(side * 0.15, 0.42, 0.01);
        ear.rotation.z = -side * 0.14;
        const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.22, 4, 6), secMat);
        inner.position.set(side * 0.15, 0.41, 0.045);
        inner.rotation.copy(ear.rotation);
        headPivot.add(ear, inner);
      }
      const cotton = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 7), shared.whiteMat);
      cotton.position.set(0, 0.04, -0.05);
      tailPivot.add(cotton);
      break;
    }
    case 'deer': {
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 4, 7), furMat);
        ear.position.set(side * 0.26, 0.22, 0.01);
        ear.rotation.z = -side * 0.85;
        const antlerMain = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.026, 0.28, 6),
          hatWoodMat,
        );
        antlerMain.position.set(side * 0.14, 0.4, 0);
        antlerMain.rotation.z = -side * 0.24;
        const branch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.018, 0.14, 5),
          hatWoodMat,
        );
        branch.position.set(side * 0.21, 0.44, 0.03);
        branch.rotation.z = -side * 0.72;
        headPivot.add(ear, antlerMain, branch);
      }
      // Cute cream spotted back
      const dTail = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 6), secMat);
      dTail.rotation.x = -0.8;
      dTail.position.set(0, 0.06, -0.08);
      tailPivot.add(dTail);
      break;
    }
    case 'otter': {
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), furMat);
        ear.position.set(side * 0.25, 0.22, 0);
        headPivot.add(ear);
      }
      const oTail = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.42, 8), furMat);
      oTail.rotation.x = -Math.PI * 0.42;
      oTail.position.set(0, 0.02, -0.16);
      tailPivot.add(oTail);
      break;
    }
    case 'red_panda': {
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 5), furMat);
        ear.position.set(side * 0.21, 0.28, 0.02);
        ear.rotation.z = -side * 0.34;
        const rim = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 5), secMat);
        rim.position.set(side * 0.21, 0.27, 0.05);
        rim.rotation.copy(ear.rotation);
        const brow = new THREE.Mesh(new THREE.SphereGeometry(0.052, 7, 5), secMat);
        brow.position.set(side * 0.11, 0.11, 0.29);
        headPivot.add(ear, rim, brow);
      }
      const rTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 5, 8), furMat);
      rTail.rotation.x = -0.95;
      rTail.position.set(0, 0.08, -0.18);
      const rStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 8), darkMat);
      rStripe.rotation.x = -0.95;
      rStripe.position.set(0, 0.11, -0.22);
      tailPivot.add(rTail, rStripe);
      break;
    }
  }

  // Headwear / signature accessories
  switch (spec.headwear) {
    case 'beret': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 9), outfitMat);
      cap.scale.set(1.15, 0.42, 1.15);
      cap.position.set(-0.04, 0.32, -0.02);
      cap.rotation.z = 0.18;
      headPivot.add(cap);
      break;
    }
    case 'bamboo_hat': {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.2, 14), hatWoodMat);
      cone.position.set(0, 0.34, 0);
      headPivot.add(cone);
      break;
    }
    case 'leaf_cap': {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), leafMat);
      leaf.scale.set(1.4, 0.25, 0.9);
      leaf.position.set(0.03, 0.35, 0.05);
      leaf.rotation.z = -0.22;
      headPivot.add(leaf);
      break;
    }
    case 'flower_clip': {
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), goldMat);
      center.position.set(0.18, 0.26, 0.21);
      headPivot.add(center);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 5), outfitMat);
        p.position.set(0.18 + Math.cos(a) * 0.052, 0.26 + Math.sin(a) * 0.052, 0.22);
        headPivot.add(p);
      }
      break;
    }
    case 'sailor_hat': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.06, 12), shared.whiteMat);
      brim.position.set(0, 0.33, 0.02);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.12, 12), shared.whiteMat);
      top.position.set(0, 0.39, 0.02);
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.04, 12), outfitMat);
      ribbon.position.set(0, 0.35, 0.02);
      headPivot.add(brim, top, ribbon);
      break;
    }
    case 'glasses': {
      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.011, 6, 14), goldMat);
        rim.position.set(side * 0.11, 0.03, 0.345);
        headPivot.add(rim);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.015, 0.015), goldMat);
      bridge.position.set(0, 0.03, 0.345);
      headPivot.add(bridge);
      break;
    }
    case 'straw_ribbon': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 14), hatWoodMat);
      brim.position.set(0, 0.29, 0);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.14, 12), hatWoodMat);
      crown.position.set(0, 0.36, 0);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.045, 12), outfitMat);
      band.position.set(0, 0.33, 0);
      headPivot.add(brim, crown, band);
      break;
    }
    case 'scarf': {
      const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.045, 7, 14), outfitMat);
      scarfRing.rotation.x = Math.PI / 2;
      scarfRing.position.set(0, -0.27, 0.02);
      headPivot.add(scarfRing);
      break;
    }
  }

  return tailPivot;
}

export function createVillagerManager(
  sceneGroup: THREE.Object3D,
  getGroundHeight: (x: number, z: number, curY?: number) => number,
): VillagerManager {
  const shared = createSharedVillagerAssets();
  const group = new THREE.Group();
  const instances: VillagerInstance[] = [];
  const allRayTargets: THREE.Object3D[] = [];

  VILLAGER_CATALOG.forEach((spec, idx) => {
    const startWp = spec.plot.patrolWaypoints[0] ?? [spec.plot.houseX, spec.plot.houseZ + 1.8];
    const startX = startWp[0];
    const startZ = startWp[1];
    const startY = getGroundHeight(startX, startZ, spec.plot.plateau === 'upper' ? 11.4 : 0);

    const root = new THREE.Group();
    root.position.set(startX, startY, startZ);

    const shadow = new THREE.Mesh(shared.shadowGeo, shared.shadowMat);
    shadow.position.y = 0.02;
    shadow.renderOrder = 2;
    root.add(shadow);

    const bodyPivot = new THREE.Group();
    bodyPivot.scale.setScalar(0.98);
    root.add(bodyPivot);

    const furMat = createToonMaterial(spec.furColor);
    const secMat = createToonMaterial(spec.secondaryColor);
    const outfitMat = createToonMaterial(spec.outfitColor);

    const pelvisPivot = new THREE.Group();
    pelvisPivot.position.y = 0.36;
    bodyPivot.add(pelvisPivot);

    const shorts = new THREE.Mesh(shared.shortsGeo, shared.pantsMat);
    shorts.position.y = 0.01;
    pelvisPivot.add(shorts);

    const legPivots: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.12, 0.02, 0);
      const leg = new THREE.Mesh(shared.legGeo, furMat);
      leg.position.y = -0.15;
      const shoe = new THREE.Mesh(shared.shoeGeo, shared.shoeMat);
      shoe.scale.set(0.95, 0.65, 1.25);
      shoe.position.set(0, -0.29, 0.03);
      legPivot.add(leg, shoe);
      pelvisPivot.add(legPivot);
      legPivots.push(legPivot);
    }

    const torso = new THREE.Mesh(shared.torsoGeo, outfitMat);
    torso.position.y = 0.04;
    pelvisPivot.add(torso);

    const shirtBib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.05), shared.creamMat);
    shirtBib.position.set(0, 0.28, 0.21);
    pelvisPivot.add(shirtBib);

    const armPivots: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.225, 0.42, 0);
      const arm = new THREE.Mesh(shared.armGeo, outfitMat);
      arm.position.y = -0.11;
      const paw = new THREE.Mesh(shared.pawGeo, furMat);
      paw.position.y = -0.23;
      armPivot.add(arm, paw);
      pelvisPivot.add(armPivot);
      armPivots.push(armPivot);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.77, 0);
    pelvisPivot.add(headPivot);

    const headMesh = new THREE.Mesh(shared.headGeo, furMat);
    headPivot.add(headMesh);

    if (spec.species !== 'duck') {
      const snout = new THREE.Mesh(shared.snoutGeo, secMat);
      snout.scale.set(1.12, 0.85, 0.85);
      snout.position.set(0, -0.065, 0.27);
      const nose = new THREE.Mesh(shared.noseGeo, shared.darkMat);
      nose.scale.set(1.1, 0.8, 0.8);
      nose.position.set(0, -0.02, 0.375);
      headPivot.add(snout, nose);
    }

    const openEyes: THREE.Group[] = [];
    const happyEyes: THREE.Mesh[] = [];
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(shared.cheekGeo, shared.cheekMat);
      cheek.scale.set(1.2, 0.7, 0.4);
      cheek.position.set(side * 0.19, -0.07, 0.28);
      headPivot.add(cheek);

      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.115, 0.03, 0.305);
      const ball = new THREE.Mesh(shared.eyeBallGeo, shared.darkMat);
      const glint = new THREE.Mesh(shared.glintGeo, shared.whiteMat);
      glint.position.set(0.011, 0.013, 0.028);
      eyeGroup.add(ball, glint);
      headPivot.add(eyeGroup);
      openEyes.push(eyeGroup);

      const happyArc = new THREE.Mesh(shared.happyArcGeo, shared.darkMat);
      happyArc.position.set(side * 0.115, 0.025, 0.315);
      happyArc.visible = false;
      headPivot.add(happyArc);
      happyEyes.push(happyArc);
    }

    const tailPivot = addSpeciesDetails(
      spec,
      headPivot,
      pelvisPivot,
      furMat,
      secMat,
      outfitMat,
      shared,
    );

    const hitMesh = new THREE.Mesh(shared.hitGeo, shared.hitMat);
    hitMesh.position.y = 0.78;
    hitMesh.userData.villagerId = spec.id;
    root.add(hitMesh);
    allRayTargets.push(hitMesh);

    group.add(root);

    instances.push({
      spec,
      root,
      bodyPivot,
      headPivot,
      armLeftPivot: armPivots[0],
      armRightPivot: armPivots[1],
      legLeftPivot: legPivots[0],
      legRightPivot: legPivots[1],
      tailPivot,
      openEyes,
      happyEyes,
      hitMesh,
      x: startX,
      z: startZ,
      yaw: 0,
      waypointIdx: 1 % spec.plot.patrolWaypoints.length,
      pauseTimer: 0.8 + (idx % 3) * 0.9,
      isMoving: false,
      walkPhase: idx * 1.1,
      waveTimer: 0,
      blinkTimer: 1.4 + idx * 0.45,
      isBlinking: false,
      phaseOffset: idx * 0.85,
    });
  });

  sceneGroup.add(group);

  const normalizeAngleDiff = (a: number, b: number) => {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  };

  return {
    group,
    allRayTargets,
    getVillagers: () => instances,
    triggerWave: (villagerId: string) => {
      const target = instances.find((v) => v.spec.id === villagerId);
      if (target) {
        target.waveTimer = 2.4;
        target.pauseTimer = Math.max(target.pauseTimer, 2.4);
      }
    },
    getNearestVillager: (px: number, pz: number, py: number, maxDist = 3.2) => {
      let best: VillagerInstance | null = null;
      let bestD = maxDist;
      for (let i = 0; i < instances.length; i++) {
        const v = instances[i];
        const vy = v.root.position.y;
        if (Math.abs(vy - py) > 4.2) continue;
        const d = Math.hypot(px - v.x, pz - v.z);
        if (d < bestD) {
          bestD = d;
          best = v;
        }
      }
      return best;
    },
    getHeadAnchor: (villager: VillagerInstance, out: THREE.Vector3) => {
      out.set(villager.x, villager.root.position.y + 1.82, villager.z);
      return out;
    },
    update: (
      delta,
      elapsed,
      playerX,
      playerZ,
      playerY,
      activeVillagerId,
      getGroundY,
      resolveCollision,
    ) => {
      const dt = Math.min(delta, 0.05);
      for (let i = 0; i < instances.length; i++) {
        const v = instances[i];
        const isTalking = activeVillagerId === v.spec.id;
        const distPlayer = Math.hypot(playerX - v.x, playerZ - v.z);
        const sameTier = Math.abs(playerY - v.root.position.y) < 4.2;

        if (v.waveTimer > 0) {
          v.waveTimer = Math.max(0, v.waveTimer - dt);
        }

        // Autonomous patrol vs friendly pause to greet nearby player
        if (isTalking || (sameTier && distPlayer < 2.25)) {
          v.isMoving = false;
          const lookYaw = Math.atan2(playerX - v.x, playerZ - v.z);
          v.yaw += normalizeAngleDiff(lookYaw, v.yaw) * Math.min(1, dt * 6.5);
          if (isTalking && v.waveTimer <= 0) {
            v.waveTimer = 0.6;
          }
        } else if (v.pauseTimer > 0) {
          v.pauseTimer -= dt;
          v.isMoving = false;
          if (v.pauseTimer <= 0) {
            v.waypointIdx = (v.waypointIdx + 1) % v.spec.plot.patrolWaypoints.length;
          }
        } else {
          const wp = v.spec.plot.patrolWaypoints[v.waypointIdx];
          const dx = wp[0] - v.x;
          const dz = wp[1] - v.z;
          const dist = Math.hypot(dx, dz);

          if (dist < 0.25) {
            v.pauseTimer = 1.8 + ((i * 7) % 5) * 0.45;
            v.isMoving = false;
          } else {
            v.isMoving = true;
            const speed = 1.08;
            const desiredYaw = Math.atan2(dx, dz);
            v.yaw += normalizeAngleDiff(desiredYaw, v.yaw) * Math.min(1, dt * 5.2);
            const step = Math.min(dist, speed * dt);
            const rawX = v.x + (dx / dist) * step;
            const rawZ = v.z + (dz / dist) * step;
            const resolved = resolveCollision(
              rawX,
              rawZ,
              0.34,
              v.spec.plot.plateau === 'upper' ? 11.4 : 0,
            );
            v.x = resolved.x;
            v.z = resolved.z;

            // If blocked from moving meaningfully, move to next waypoint
            if (Math.hypot(resolved.x - rawX, resolved.z - rawZ) > 0.14) {
              v.pauseTimer = 1.1;
              v.isMoving = false;
            }
          }
        }

        // Gentle villager-to-villager separation so neighbors never clip each other
        for (let j = i + 1; j < instances.length; j++) {
          const other = instances[j];
          if (other.spec.plot.plateau !== v.spec.plot.plateau) continue;
          const sepX = v.x - other.x;
          const sepZ = v.z - other.z;
          const sepD = Math.hypot(sepX, sepZ);
          if (sepD > 0.001 && sepD < 0.92) {
            const push = (0.92 - sepD) * 0.35;
            v.x += (sepX / sepD) * push;
            v.z += (sepZ / sepD) * push;
            other.x -= (sepX / sepD) * push;
            other.z -= (sepZ / sepD) * push;
          }
        }

        const gy = getGroundY(v.x, v.z, v.spec.plot.plateau === 'upper' ? 11.4 : 0);
        v.root.position.set(v.x, gy, v.z);
        v.root.rotation.y = v.yaw;

        // Articulated walk & idle wave animations (zero allocations)
        if (v.isMoving) {
          v.walkPhase += dt * 7.2;
          const swing = Math.sin(v.walkPhase);
          v.legLeftPivot.rotation.x = swing * 0.55;
          v.legRightPivot.rotation.x = -swing * 0.55;
          v.armLeftPivot.rotation.x = -swing * 0.45;
          v.armRightPivot.rotation.x = swing * 0.45;
          v.armRightPivot.rotation.z = 0.08;
          v.bodyPivot.position.y = Math.abs(Math.cos(v.walkPhase)) * 0.045;
          v.headPivot.rotation.z = Math.sin(v.walkPhase * 0.5) * 0.04;
        } else {
          v.legLeftPivot.rotation.x *= 0.82;
          v.legRightPivot.rotation.x *= 0.82;
          v.armLeftPivot.rotation.x *= 0.82;
          v.bodyPivot.position.y = Math.sin(elapsed * 2.2 + v.phaseOffset) * 0.015;
          v.headPivot.rotation.z = Math.sin(elapsed * 1.4 + v.phaseOffset) * 0.045;
          if (v.waveTimer > 0) {
            v.armRightPivot.rotation.x = -0.35;
            v.armRightPivot.rotation.z = 1.9 + Math.sin(elapsed * 12.0) * 0.35;
          } else {
            v.armRightPivot.rotation.x *= 0.82;
            v.armRightPivot.rotation.z += (0.08 - v.armRightPivot.rotation.z) * 0.16;
          }
        }

        if (v.tailPivot) {
          v.tailPivot.rotation.y =
            Math.sin(elapsed * (v.isMoving ? 6.5 : 3.2) + v.phaseOffset) * 0.24;
        }

        // Natural blinking & happy smile eyes when waving/chatting
        v.blinkTimer -= dt;
        if (v.blinkTimer <= 0) {
          if (v.isBlinking) {
            v.isBlinking = false;
            v.blinkTimer = 2.5 + ((i * 3) % 4) * 0.6;
          } else {
            v.isBlinking = true;
            v.blinkTimer = 0.13;
          }
        }

        const showHappy = v.waveTimer > 0 || isTalking;
        for (let k = 0; k < v.openEyes.length; k++) {
          v.openEyes[k].visible = !showHappy;
          v.openEyes[k].scale.y = v.isBlinking ? 0.14 : 1;
          v.happyEyes[k].visible = showHappy;
        }
      }
    },
    dispose: () => {
      group.traverse((obj) => {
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
      sceneGroup.remove(group);
    },
  };
}
