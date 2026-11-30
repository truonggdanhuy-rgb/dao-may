import * as THREE from 'three';
import { createToonMaterial, getBlobShadowTexture } from '../engine/materials';
import {
  TOWN_NPC_SPECS,
  TOWN_SHOP_PLACEMENTS,
  TownBuildingId,
  TownNpcSpec,
} from '../types/townSystem';
import { UPPER_PLATEAU_Y } from '../worlds/upperTownPlateau';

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

export interface TownShopNpcInstance {
  spec: TownNpcSpec;
  root: THREE.Group;
  headPivot: THREE.Group;
  armLeftPivot: THREE.Group;
  armRightPivot: THREE.Group;
  openEyes: THREE.Group[];
  happyEyes: THREE.Mesh[];
  baseRotY: number;
  baseY: number;
  radius: number;
  waveTimer: number;
  blinkTimer: number;
  isBlinking: boolean;
  phaseOffset: number;
}

function buildTownNpcMesh(
  spec: TownNpcSpec,
  worldX: number,
  worldY: number,
  worldZ: number,
  rotY: number,
  idx: number,
): { npc: TownShopNpcInstance; rayTargets: THREE.Object3D[] } {
  const root = new THREE.Group();
  root.position.set(worldX, worldY, worldZ);
  root.rotation.y = rotY;

  const furMat = createToonMaterial(spec.furColor);
  const secMat = createToonMaterial(spec.secondaryColor);
  const outfitMat = createToonMaterial(spec.outfitColor);
  const darkMat = createToonMaterial('#2B211A');
  const whiteMat = createToonMaterial('#FFFFFF');
  const cheekMat = createToonMaterial('#F2959B');

  // Soft ground shadow (never added to rayTargets)
  const shadowGeo = new THREE.PlaneGeometry(0.92, 0.92);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getBlobShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.position.y = 0.02;
  shadow.renderOrder = 2;
  root.add(shadow);

  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(1.02);
  root.add(bodyGroup);

  // Cute stubby feet
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), furMat);
    foot.scale.set(0.95, 0.65, 1.25);
    foot.position.set(side * 0.14, 0.06, 0.03);
    bodyGroup.add(foot);
  }

  // Torso & outfit
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.14;
  bodyGroup.add(torsoGroup);

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.27, 0.44, 16),
    outfitMat,
  );
  torso.position.y = 0.22;
  torso.scale.set(1.06, 1, 0.94);
  torsoGroup.add(torso);

  if (spec.apronColor) {
    const apronMat = createToonMaterial(spec.apronColor);
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, 0.05),
      apronMat,
    );
    apron.position.set(0, 0.19, 0.22);
    const bib = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.14, 0.05),
      apronMat,
    );
    bib.position.set(0, 0.37, 0.205);
    torsoGroup.add(apron, bib);
  }

  // Collar / bow tie for Mayor or formal look
  if (spec.id === 'mayor') {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.05), createToonMaterial('#D9534F'));
    tie.position.set(0, 0.42, 0.22);
    torsoGroup.add(tie);
  }

  // Arms
  const armRightPivot = new THREE.Group();
  const armLeftPivot = new THREE.Group();
  const buildArm = (side: -1 | 1, pivot: THREE.Group) => {
    pivot.position.set(side * 0.29, 0.4, 0.01);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.14, 10), outfitMat);
    sleeve.position.y = -0.06;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.12, 5, 8), furMat);
    arm.position.y = -0.17;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 9, 8), secMat);
    paw.position.y = -0.25;
    pivot.add(sleeve, arm, paw);
    pivot.rotation.z = side * 0.28;
    torsoGroup.add(pivot);
  };
  buildArm(-1, armRightPivot);
  buildArm(1, armLeftPivot);

  // Head Pivot & Distinct Animal Features
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.47, 0.02);
  torsoGroup.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 18), furMat);
  head.scale.set(1.05, 0.96, 1.0);
  head.position.y = 0.27;
  headPivot.add(head);

  // Species-specific muzzle / beak / snout / ears
  const openEyes: THREE.Group[] = [];
  const happyEyes: THREE.Mesh[] = [];

  if (spec.species === 'owl') {
    // Owl facial disc + yellow beak + feathery ear tufts
    for (const side of [-1, 1]) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14), secMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(side * 0.13, 0.31, 0.31);
      headPivot.add(disc);
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 5), furMat);
      tuft.position.set(side * 0.26, 0.56, 0.02);
      tuft.rotation.z = side * -0.45;
      headPivot.add(tuft);
    }
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 5), createToonMaterial('#F59E0B'));
    beak.rotation.x = Math.PI * 0.55;
    beak.position.set(0, 0.24, 0.39);
    headPivot.add(beak);
  } else if (spec.species === 'duck') {
    const bill = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), createToonMaterial('#F97316'));
    bill.scale.set(1.25, 0.52, 1.15);
    bill.position.set(0, 0.22, 0.36);
    headPivot.add(bill);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 5), furMat);
    crest.position.set(0, 0.61, 0.02);
    crest.rotation.x = -0.25;
    headPivot.add(crest);
  } else if (spec.species === 'frog') {
    // Big cute frog eye bumps on top of head + wide smile
    for (const side of [-1, 1]) {
      const bump = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), furMat);
      bump.position.set(side * 0.18, 0.54, 0.14);
      headPivot.add(bump);
    }
    const bellyFace = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), secMat);
    bellyFace.scale.set(1.2, 0.72, 0.68);
    bellyFace.position.set(0, 0.19, 0.22);
    headPivot.add(bellyFace);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 14, Math.PI), darkMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, 0.22, 0.34);
    headPivot.add(smile);
  } else {
    // Snout + nose for cat, bear, bunny, deer, fox, dog
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), secMat);
    snout.scale.set(1.16, 0.84, 0.9);
    snout.position.set(0, 0.21, 0.3);
    headPivot.add(snout);

    const noseCol = spec.species === 'bunny' || spec.species === 'cat' ? '#F472B6' : '#2B211A';
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), createToonMaterial(noseCol));
    nose.scale.set(1.2, 0.8, 0.85);
    nose.position.set(0, 0.26, 0.42);
    headPivot.add(nose);

    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 5, 12, Math.PI), darkMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, 0.19, 0.41);
    headPivot.add(smile);

    // Ears by species
    for (const side of [-1, 1]) {
      if (spec.species === 'cat' || spec.species === 'fox') {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 4), furMat);
        ear.position.set(side * 0.23, 0.56, 0.02);
        ear.rotation.z = side * -0.28;
        ear.rotation.y = Math.PI / 4;
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 4), secMat);
        inner.position.set(side * 0.23, 0.55, 0.05);
        inner.rotation.z = side * -0.28;
        inner.rotation.y = Math.PI / 4;
        headPivot.add(ear, inner);
      } else if (spec.species === 'bunny') {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 5, 8), furMat);
        ear.position.set(side * 0.16, 0.68, -0.01);
        ear.rotation.z = side * -0.14;
        const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.2, 4, 6), secMat);
        inner.position.set(side * 0.16, 0.67, 0.032);
        inner.rotation.z = side * -0.14;
        headPivot.add(ear, inner);
      } else if (spec.species === 'bear') {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), furMat);
        ear.scale.set(1, 1, 0.55);
        ear.position.set(side * 0.26, 0.54, 0.01);
        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 8), secMat);
        inner.scale.set(1, 1, 0.5);
        inner.position.set(side * 0.26, 0.54, 0.045);
        headPivot.add(ear, inner);
      } else if (spec.species === 'dog') {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.18, 5, 8), createToonMaterial('#A97142'));
        ear.position.set(side * 0.34, 0.28, 0.03);
        ear.rotation.z = side * -0.35;
        headPivot.add(ear);
      } else if (spec.species === 'deer') {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), furMat);
        ear.scale.set(1.25, 0.65, 0.5);
        ear.position.set(side * 0.34, 0.44, 0);
        ear.rotation.z = side * 0.3;
        const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.18, 6), createToonMaterial('#8B5E3C'));
        antler.position.set(side * 0.14, 0.62, 0.02);
        antler.rotation.z = side * -0.22;
        headPivot.add(ear, antler);
      }
    }
  }

  // Expressive Eyes & Cheeks
  const eyeY = spec.species === 'frog' ? 0.52 : 0.33;
  const eyeZ = spec.species === 'frog' ? 0.23 : 0.32;
  const eyeX = spec.species === 'frog' ? 0.18 : 0.135;

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), cheekMat);
    cheek.scale.set(1.15, 0.72, 0.35);
    cheek.position.set(side * 0.22, 0.22, 0.29);
    cheek.rotation.y = side * 0.45;
    headPivot.add(cheek);

    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * eyeX, eyeY, eyeZ);
    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), darkMat);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), whiteMat);
    glint.position.set(0.012, 0.014, 0.03);
    eyeGroup.add(eyeBall, glint);
    headPivot.add(eyeGroup);
    openEyes.push(eyeGroup);

    const happyArc = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.01, 5, 10, Math.PI), darkMat);
    happyArc.position.set(side * eyeX, eyeY, eyeZ + 0.015);
    happyArc.visible = false;
    headPivot.add(happyArc);
    happyEyes.push(happyArc);
  }

  // Distinctive Hat / Accessory per NPC
  if (spec.hatKind === 'mayor-tophat') {
    const hatMat = createToonMaterial('#1F3F57');
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16), hatMat);
    brim.position.set(0, 0.59, 0.02);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.26, 16), hatMat);
    crown.position.set(0, 0.72, 0.02);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.055, 16), createToonMaterial('#E5BC5B'));
    band.position.set(0, 0.63, 0.02);
    headPivot.add(brim, crown, band);
  } else if (spec.hatKind === 'chef-toque') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14), whiteMat);
    brim.position.set(0, 0.59, 0.04);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), whiteMat);
    puff.scale.set(1.05, 0.82, 1.05);
    puff.position.set(0, 0.72, 0.04);
    headPivot.add(brim, puff);
  } else if (spec.hatKind === 'straw-hat') {
    const strawMat = createToonMaterial('#F2C96B');
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.035, 18), strawMat);
    brim.position.set(0, 0.56, 0.02);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.15, 16), strawMat);
    crown.position.set(0, 0.64, 0.02);
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.04, 16), createToonMaterial('#E05252'));
    ribbon.position.set(0, 0.595, 0.02);
    headPivot.add(brim, crown, ribbon);
  } else if (spec.hatKind === 'beret') {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), createToonMaterial('#C23B68'));
    beret.scale.set(1.15, 0.42, 1.12);
    beret.position.set(0.05, 0.59, 0.01);
    beret.rotation.z = -0.22;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 6), createToonMaterial('#7E2242'));
    stem.position.set(0.08, 0.69, 0.01);
    headPivot.add(beret, stem);
  } else if (spec.hatKind === 'forge-bandana') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.11, 18), createToonMaterial('#B9382C'));
    band.position.set(0, 0.48, 0.02);
    headPivot.add(band);
  } else if (spec.hatKind === 'bow') {
    const bowMat = createToonMaterial('#F472B6');
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 5), bowMat);
      wing.rotation.z = s * Math.PI * 0.5;
      wing.position.set(0.18 + s * 0.07, 0.54, 0.09);
      headPivot.add(wing);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bowMat);
    knot.position.set(0.18, 0.54, 0.1);
    headPivot.add(knot);
  } else if (spec.hatKind === 'glasses') {
    const frameMat = createToonMaterial('#C99A49');
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.011, 6, 14), frameMat);
      rim.position.set(s * eyeX, eyeY, eyeZ + 0.036);
      headPivot.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.016), frameMat);
    bridge.position.set(0, eyeY + 0.01, eyeZ + 0.036);
    headPivot.add(bridge);
  }

  // Register visible meshes for tap raycasting (shadow is outside bodyGroup)
  const rayTargets: THREE.Object3D[] = [];
  bodyGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.userData.townNpcId = spec.id;
      rayTargets.push(obj);
    }
  });

  return {
    npc: {
      spec,
      root,
      headPivot,
      armLeftPivot,
      armRightPivot,
      openEyes,
      happyEyes,
      baseRotY: rotY,
      baseY: worldY,
      radius: 0.4,
      waveTimer: 0,
      blinkTimer: 1.5 + idx * 0.4,
      isBlinking: false,
      phaseOffset: idx * 0.85,
    },
    rayTargets,
  };
}

export class TownNpcManager {
  public readonly root = new THREE.Group();
  public readonly npcs: TownShopNpcInstance[] = [];
  public readonly allRayTargets: THREE.Object3D[] = [];

  constructor() {
    const floorY = UPPER_PLATEAU_Y + 0.075;
    TOWN_NPC_SPECS.forEach((spec, idx) => {
      const place = TOWN_SHOP_PLACEMENTS[spec.id];
      const [wx, wz] = localToWorldXZ(
        place.x,
        place.z,
        place.rotY,
        place.npcLocalX,
        place.npcLocalZ,
      );
      const built = buildTownNpcMesh(spec, wx, floorY, wz, place.rotY, idx);
      this.npcs.push(built.npc);
      this.root.add(built.npc.root);
      this.allRayTargets.push(...built.rayTargets);
    });
  }

  public triggerWave(id: TownBuildingId) {
    const found = this.npcs.find((n) => n.spec.id === id);
    if (found) found.waveTimer = 2.4;
  }

  public getNearestNpc(
    px: number,
    pz: number,
    maxDist = 3.5,
  ): TownShopNpcInstance | null {
    let best: TownShopNpcInstance | null = null;
    let bestDist = maxDist;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const d = Math.hypot(px - n.root.position.x, pz - n.root.position.z);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  public getHeadAnchor(npc: TownShopNpcInstance, out: THREE.Vector3): THREE.Vector3 {
    out.set(npc.root.position.x, npc.root.position.y + 1.48, npc.root.position.z);
    return out;
  }

  public resolvePlayerCollision(
    px: number,
    pz: number,
    playerRadius = 0.36,
  ): { x: number; z: number } {
    let rx = px;
    let rz = pz;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const dx = rx - n.root.position.x;
      const dz = rz - n.root.position.z;
      const minSep = playerRadius + n.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minSep * minSep) {
        const dist = Math.sqrt(distSq) || 0.001;
        rx = n.root.position.x + (dx / dist) * minSep;
        rz = n.root.position.z + (dz / dist) * minSep;
      }
    }
    return { x: rx, z: rz };
  }

  public update(
    delta: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    playerOnTownLevel: boolean,
    activeNpcId: TownBuildingId | null,
  ) {
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.waveTimer > 0) {
        npc.waveTimer = Math.max(0, npc.waveTimer - dt);
      }

      npc.blinkTimer -= dt;
      if (npc.blinkTimer <= 0) {
        if (!npc.isBlinking) {
          npc.isBlinking = true;
          npc.blinkTimer = 0.12;
        } else {
          npc.isBlinking = false;
          npc.blinkTimer = 2.4 + Math.random() * 2.2;
        }
      }

      const pos = npc.root.position;
      const dist = Math.hypot(playerX - pos.x, playerZ - pos.z);
      const lookAtPlayer = playerOnTownLevel && dist < 3.6;
      const targetYaw = lookAtPlayer
        ? Math.atan2(playerX - pos.x, playerZ - pos.z)
        : npc.baseRotY;

      let diff = targetYaw - npc.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.root.rotation.y += diff * Math.min(1, dt * 6.5);

      const isActive = activeNpcId === npc.spec.id;
      const isHappy = npc.waveTimer > 0 || isActive;
      const breath = Math.sin(elapsed * 2.3 + npc.phaseOffset);

      npc.root.position.y = npc.baseY + (isHappy ? Math.abs(Math.sin(elapsed * 4.5)) * 0.035 : breath * 0.01);
      npc.headPivot.rotation.x = breath * 0.035;
      npc.headPivot.rotation.y = lookAtPlayer ? 0 : Math.sin(elapsed * 0.9 + npc.phaseOffset) * 0.15;

      if (npc.waveTimer > 0) {
        npc.armLeftPivot.rotation.z = THREE.MathUtils.damp(
          npc.armLeftPivot.rotation.z,
          2.25 + Math.sin(elapsed * 9) * 0.35,
          14,
          dt,
        );
      } else {
        npc.armLeftPivot.rotation.z = THREE.MathUtils.damp(
          npc.armLeftPivot.rotation.z,
          0.28 + breath * 0.025,
          10,
          dt,
        );
      }
      npc.armRightPivot.rotation.z = -0.28 - breath * 0.025;

      for (let e = 0; e < npc.openEyes.length; e++) {
        npc.openEyes[e].visible = !isHappy;
        npc.happyEyes[e].visible = isHappy;
        if (!isHappy) {
          npc.openEyes[e].scale.y = THREE.MathUtils.damp(
            npc.openEyes[e].scale.y,
            npc.isBlinking ? 0.1 : 1.0,
            24,
            dt,
          );
        }
      }
    }
  }

  public dispose() {
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
  }
}
