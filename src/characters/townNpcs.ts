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

export function isPlayerInShopFrontZone(
  place: { id: TownBuildingId; x: number; z: number; rotY: number },
  px: number,
  pz: number,
): boolean {
  const dx = px - place.x;
  const dz = pz - place.z;
  const cos = Math.cos(place.rotY);
  const sin = Math.sin(place.rotY);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;

  const isMayor = place.id === 'mayor';
  const innerHalfW = isMayor ? 2.95 : 2.45;
  const backInnerZ = isMayor ? -1.85 : -1.58;
  const frontWallZ = isMayor ? 1.88 : 1.64;

  // Behind the solid back wall -> never trigger
  if (lz < backInnerZ) return false;

  // Inside the U-shaped shop footprint -> must be strictly within the left/right side walls
  if (lz < frontWallZ) {
    return Math.abs(lx) <= innerHalfW - 0.1;
  }

  // Outside in front of the open doorway -> stay within the front approach corridor
  return Math.abs(lx) <= innerHalfW + 0.72 && lz <= 4.35;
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

interface SharedNpcAssets {
  pantsMat: THREE.Material;
  cuffTrimMat: THREE.Material;
  shoeMat: THREE.Material;
  darkMat: THREE.Material;
  whiteMat: THREE.Material;
  cheekMat: THREE.Material;
  creamShirtMat: THREE.Material;
  leatherMat: THREE.Material;
  brassMat: THREE.Material;
  darkVestMat: THREE.Material;
  shadowGeo: THREE.PlaneGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  shortsBandGeo: THREE.CylinderGeometry;
  pantCuffGeo: THREE.CylinderGeometry;
  cuffTrimGeo: THREE.TorusGeometry;
  legGeo: THREE.CapsuleGeometry;
  bootTopGeo: THREE.CylinderGeometry;
  shoeGeo: THREE.SphereGeometry;
  tailGeo: THREE.SphereGeometry;
  torsoGeo: THREE.LatheGeometry;
  hemRingGeo: THREE.TorusGeometry;
  beltGeo: THREE.CylinderGeometry;
  buckleGeo: THREE.BoxGeometry;
  collarGeo: THREE.TorusGeometry;
  sleeveGeo: THREE.CylinderGeometry;
  armCuffGeo: THREE.TorusGeometry;
  armGeo: THREE.CapsuleGeometry;
  pawGeo: THREE.SphereGeometry;
  headGeo: THREE.SphereGeometry;
  snoutGeo: THREE.SphereGeometry;
  noseGeo: THREE.SphereGeometry;
  smileGeo: THREE.TorusGeometry;
  cheekGeo: THREE.SphereGeometry;
  eyeBallGeo: THREE.SphereGeometry;
  glintGeo: THREE.SphereGeometry;
  happyArcGeo: THREE.TorusGeometry;
}

function createSharedNpcAssets(): SharedNpcAssets {
  const shadowGeo = new THREE.PlaneGeometry(0.96, 0.96);
  shadowGeo.rotateX(-Math.PI / 2);

  const tunicPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.258, 0.02),
    new THREE.Vector2(0.268, 0.12),
    new THREE.Vector2(0.242, 0.27),
    new THREE.Vector2(0.215, 0.42),
    new THREE.Vector2(0.165, 0.465),
    new THREE.Vector2(0.001, 0.465),
  ];

  return {
    pantsMat: createToonMaterial('#5B4536'),
    cuffTrimMat: createToonMaterial('#7D604A'),
    shoeMat: createToonMaterial('#6B4124'),
    darkMat: createToonMaterial('#2B211A'),
    whiteMat: createToonMaterial('#FFFFFF'),
    cheekMat: createToonMaterial('#F2959B'),
    creamShirtMat: createToonMaterial('#FAF2E3'),
    leatherMat: createToonMaterial('#73472B'),
    brassMat: createToonMaterial('#E8C15A'),
    darkVestMat: createToonMaterial('#2A5852'),
    shadowGeo,
    shadowMat: new THREE.MeshBasicMaterial({
      map: getBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
    shortsBandGeo: new THREE.CylinderGeometry(0.23, 0.245, 0.14, 16),
    pantCuffGeo: new THREE.CylinderGeometry(0.088, 0.082, 0.14, 12),
    cuffTrimGeo: new THREE.TorusGeometry(0.08, 0.013, 6, 12),
    legGeo: new THREE.CapsuleGeometry(0.066, 0.12, 5, 8),
    bootTopGeo: new THREE.CylinderGeometry(0.076, 0.072, 0.07, 10),
    shoeGeo: new THREE.SphereGeometry(0.092, 10, 8),
    tailGeo: new THREE.SphereGeometry(0.085, 8, 6),
    torsoGeo: new THREE.LatheGeometry(tunicPts, 18),
    hemRingGeo: new THREE.TorusGeometry(0.252, 0.016, 6, 18),
    beltGeo: new THREE.CylinderGeometry(0.254, 0.258, 0.055, 18),
    buckleGeo: new THREE.BoxGeometry(0.075, 0.062, 0.03),
    collarGeo: new THREE.TorusGeometry(0.165, 0.022, 6, 16),
    sleeveGeo: new THREE.CylinderGeometry(0.074, 0.084, 0.14, 12),
    armCuffGeo: new THREE.TorusGeometry(0.074, 0.016, 6, 12),
    armGeo: new THREE.CapsuleGeometry(0.066, 0.11, 5, 8),
    pawGeo: new THREE.SphereGeometry(0.074, 9, 8),
    headGeo: new THREE.SphereGeometry(0.35, 20, 16),
    snoutGeo: new THREE.SphereGeometry(0.145, 14, 10),
    noseGeo: new THREE.SphereGeometry(0.052, 10, 8),
    smileGeo: new THREE.TorusGeometry(0.045, 0.01, 5, 12, Math.PI),
    cheekGeo: new THREE.SphereGeometry(0.056, 8, 6),
    eyeBallGeo: new THREE.SphereGeometry(0.038, 10, 8),
    glintGeo: new THREE.SphereGeometry(0.013, 6, 5),
    happyArcGeo: new THREE.TorusGeometry(0.036, 0.01, 5, 10, Math.PI),
  };
}

function buildTownNpcMesh(
  spec: TownNpcSpec,
  worldX: number,
  worldY: number,
  worldZ: number,
  rotY: number,
  idx: number,
  shared: SharedNpcAssets,
): { npc: TownShopNpcInstance; rayTargets: THREE.Object3D[] } {
  const root = new THREE.Group();
  root.position.set(worldX, worldY, worldZ);
  root.rotation.y = rotY;

  const furMat = createToonMaterial(spec.furColor);
  const secMat = createToonMaterial(spec.secondaryColor);
  const outfitMat = createToonMaterial(spec.outfitColor);
  const {
    pantsMat,
    cuffTrimMat,
    shoeMat,
    darkMat,
    whiteMat,
    cheekMat,
    creamShirtMat,
    leatherMat,
    brassMat,
    darkVestMat,
  } = shared;

  // Soft ground shadow (never added to rayTargets)
  const shadow = new THREE.Mesh(shared.shadowGeo, shared.shadowMat);
  shadow.position.y = 0.02;
  shadow.renderOrder = 2;
  root.add(shadow);

  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(1.05);
  root.add(bodyGroup);

  // Pelvis & tailored trousers/boots (matches player & Jacob height ~1.52m)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.y = 0.36;
  bodyGroup.add(pelvisGroup);

  const shortsBand = new THREE.Mesh(shared.shortsBandGeo, pantsMat);
  shortsBand.scale.set(1.06, 1, 0.94);
  shortsBand.position.y = 0.01;
  pelvisGroup.add(shortsBand);

  for (const side of [-1, 1]) {
    const legCol = new THREE.Group();
    legCol.position.set(side * 0.135, 0.02, 0);

    const pantCuff = new THREE.Mesh(shared.pantCuffGeo, pantsMat);
    pantCuff.position.y = -0.065;

    const cuffTrim = new THREE.Mesh(shared.cuffTrimGeo, cuffTrimMat);
    cuffTrim.rotation.x = Math.PI / 2;
    cuffTrim.position.y = -0.13;

    const leg = new THREE.Mesh(shared.legGeo, furMat);
    leg.position.y = -0.19;

    const bootTop = new THREE.Mesh(shared.bootTopGeo, shoeMat);
    bootTop.position.y = -0.265;

    const shoe = new THREE.Mesh(shared.shoeGeo, shoeMat);
    shoe.scale.set(0.95, 0.65, 1.3);
    shoe.position.set(0, -0.31, 0.03);

    legCol.add(pantCuff, cuffTrim, leg, bootTop, shoe);
    pelvisGroup.add(legCol);
  }

  // Cute tail at back
  const tail = new THREE.Mesh(
    shared.tailGeo,
    spec.species === 'fox' || spec.species === 'cat' ? furMat : secMat,
  );
  if (spec.species === 'fox' || spec.species === 'cat') {
    tail.scale.set(0.85, 0.85, 2.2);
    tail.position.set(0, 0.08, -0.27);
  } else {
    tail.position.set(0, 0.06, -0.23);
  }
  pelvisGroup.add(tail);

  // Tailored Sculpted Torso & Layered Outfit
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.04;
  pelvisGroup.add(torsoGroup);

  const isMilo = spec.id === 'blueprint';

  const torso = new THREE.Mesh(
    shared.torsoGeo,
    isMilo ? creamShirtMat : outfitMat,
  );
  torso.scale.set(1.06, 1, 0.94);
  torsoGroup.add(torso);

  // Lower tunic hem trim & waist belt with brass buckle
  const hemRing = new THREE.Mesh(
    shared.hemRingGeo,
    isMilo ? outfitMat : secMat,
  );
  hemRing.rotation.x = Math.PI / 2;
  hemRing.scale.set(1.06, 0.94, 1);
  hemRing.position.y = 0.03;
  torsoGroup.add(hemRing);

  const belt = new THREE.Mesh(shared.beltGeo, leatherMat);
  belt.scale.set(1.06, 1, 0.94);
  belt.position.y = 0.145;
  torsoGroup.add(belt);

  const buckle = new THREE.Mesh(shared.buckleGeo, brassMat);
  buckle.position.set(0, 0.145, 0.242);
  torsoGroup.add(buckle);

  if (isMilo) {
    // Tailored Architect Waistcoat / Vest over crisp linen shirt + notched lapels + pocket tools + blueprint tube!
    const vestPts = [
      new THREE.Vector2(0.264, 0.06),
      new THREE.Vector2(0.272, 0.14),
      new THREE.Vector2(0.248, 0.28),
      new THREE.Vector2(0.222, 0.42),
      new THREE.Vector2(0.18, 0.455),
    ];
    // Open-front curved waistcoat wrapping sides & back cleanly (-0.75*PI .. +0.75*PI around back)
    const vestGeo = new THREE.LatheGeometry(
      vestPts,
      18,
      Math.PI * 0.2,
      Math.PI * 1.6,
    );
    const vestMesh = new THREE.Mesh(vestGeo, outfitMat);
    vestMesh.scale.set(1.06, 1, 0.94);
    torsoGroup.add(vestMesh);

    // Notched coat lapels framing Milo's shirt & tie/scarf
    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.24, 0.038),
        darkVestMat,
      );
      lapel.position.set(side * 0.1, 0.31, 0.205);
      lapel.rotation.set(-0.22, side * 0.24, side * -0.18);
      torsoGroup.add(lapel);
    }

    // Folded shirt collar + tiny teal architect cravat
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.165, 0.024, 6, 16),
      creamShirtMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.452, 0.01);
    const cravat = new THREE.Mesh(
      new THREE.ConeGeometry(0.048, 0.13, 6),
      createToonMaterial('#D97736'),
    );
    cravat.rotation.x = Math.PI - 0.18;
    cravat.position.set(0, 0.37, 0.225);
    torsoGroup.add(collar, cravat);

    // Breast pocket + rolled ruler & drafting pencil
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.095, 0.025),
      darkVestMat,
    );
    pocket.position.set(-0.135, 0.285, 0.215);
    pocket.rotation.y = -0.35;
    const pencil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.11, 6),
      createToonMaterial('#F59E0B'),
    );
    pencil.position.set(-0.15, 0.345, 0.218);
    pencil.rotation.z = 0.18;
    const ruler = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.12, 0.01),
      brassMat,
    );
    ruler.position.set(-0.12, 0.345, 0.222);
    ruler.rotation.z = -0.14;
    torsoGroup.add(pocket, pencil, ruler);

    // Side leather tool pouch on belt
    const pouch = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.1, 0.11),
      leatherMat,
    );
    pouch.position.set(0.25, 0.12, 0.06);
    pouch.rotation.z = -0.12;
    torsoGroup.add(pouch);

    // Diagonal leather shoulder strap + rolled cyan Blueprint Tube on Milo's back!
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.265, 0.018, 6, 18),
      leatherMat,
    );
    strap.position.set(0, 0.25, 0.0);
    strap.rotation.set(0.48, 0.15, 0.72);
    torsoGroup.add(strap);

    const scrollGroup = new THREE.Group();
    scrollGroup.position.set(-0.04, 0.25, -0.255);
    scrollGroup.rotation.z = 0.62;
    const caseBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054, 0.054, 0.44, 12),
      leatherMat,
    );
    const paperRoll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.52, 12),
      createToonMaterial('#E0F2FE'),
    );
    const blueCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.54, 10),
      createToonMaterial('#3B82C4'),
    );
    for (const ry of [-0.14, 0.14]) {
      const capBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.056, 0.011, 6, 12),
        brassMat,
      );
      capBand.rotation.x = Math.PI / 2;
      capBand.position.y = ry;
      scrollGroup.add(capBand);
    }
    scrollGroup.add(caseBody, paperRoll, blueCore);
    torsoGroup.add(scrollGroup);
  } else {
    // Crisp collar trim for all other shopkeepers
    const collar = new THREE.Mesh(shared.collarGeo, secMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.452, 0.01);
    torsoGroup.add(collar);

    // Curved wrap apron (CylinderGeometry front arc so it hugs the curved tunic smoothly!)
    if (spec.apronColor) {
      const apronMat = createToonMaterial(spec.apronColor);
      const apronSkirt = new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.258,
          0.276,
          0.25,
          14,
          1,
          false,
          -Math.PI * 0.26,
          Math.PI * 0.52,
        ),
        apronMat,
      );
      apronSkirt.scale.set(1.06, 1, 0.96);
      apronSkirt.position.y = 0.12;

      const apronBib = new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.228,
          0.252,
          0.18,
          12,
          1,
          false,
          -Math.PI * 0.18,
          Math.PI * 0.36,
        ),
        apronMat,
      );
      apronBib.scale.set(1.06, 1, 0.96);
      apronBib.position.y = 0.31;

      const apronPocket = new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.266,
          0.27,
          0.085,
          10,
          1,
          false,
          -Math.PI * 0.14,
          Math.PI * 0.28,
        ),
        createToonMaterial(spec.secondaryColor),
      );
      apronPocket.scale.set(1.06, 1, 0.96);
      apronPocket.position.y = 0.11;

      torsoGroup.add(apronSkirt, apronBib, apronPocket);
    }

    // Bow tie for Mayor Barnaby
    if (spec.id === 'mayor') {
      const tieMat = createToonMaterial('#D9534F');
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(
          new THREE.ConeGeometry(0.036, 0.065, 5),
          tieMat,
        );
        wing.rotation.z = s * Math.PI * 0.5;
        wing.position.set(s * 0.038, 0.425, 0.215);
        torsoGroup.add(wing);
      }
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), tieMat);
      knot.position.set(0, 0.425, 0.222);
      torsoGroup.add(knot);
    }
  }

  // Arms with tailored rolled cuffs
  const armRightPivot = new THREE.Group();
  const armLeftPivot = new THREE.Group();
  const sleeveMat = isMilo ? creamShirtMat : outfitMat;
  const cuffMat = isMilo ? creamShirtMat : secMat;
  const buildArm = (side: -1 | 1, pivot: THREE.Group) => {
    pivot.position.set(side * 0.29, 0.405, 0.01);
    const sleeve = new THREE.Mesh(shared.sleeveGeo, sleeveMat);
    sleeve.position.y = -0.055;
    const cuff = new THREE.Mesh(shared.armCuffGeo, cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.122;
    const arm = new THREE.Mesh(shared.armGeo, furMat);
    arm.position.y = -0.175;
    const paw = new THREE.Mesh(shared.pawGeo, secMat);
    paw.position.y = -0.25;
    pivot.add(sleeve, cuff, arm, paw);
    pivot.rotation.z = side * 0.28;
    torsoGroup.add(pivot);
  };
  buildArm(-1, armRightPivot);
  buildArm(1, armLeftPivot);

  // Head Pivot & Distinct Animal Features
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.48, 0.02);
  torsoGroup.add(headPivot);

  const head = new THREE.Mesh(shared.headGeo, furMat);
  if (spec.species === 'frog') {
    head.scale.set(1.18, 0.84, 0.98);
    head.position.y = 0.24;
  } else {
    head.scale.set(1.05, 0.96, 1.0);
    head.position.y = 0.27;
  }
  headPivot.add(head);

  // Species-specific muzzle / beak / snout / ears
  const openEyes: THREE.Group[] = [];
  const happyEyes: THREE.Mesh[] = [];

  if (spec.species === 'owl') {
    // Owl facial disc + yellow beak + feathery ear tufts
    for (const side of [-1, 1]) {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14),
        secMat,
      );
      disc.rotation.x = Math.PI / 2;
      disc.position.set(side * 0.13, 0.31, 0.31);
      headPivot.add(disc);
      const tuft = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.18, 5),
        furMat,
      );
      tuft.position.set(side * 0.26, 0.56, 0.02);
      tuft.rotation.z = side * -0.45;
      headPivot.add(tuft);
    }
    const beak = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.15, 5),
      createToonMaterial('#F59E0B'),
    );
    beak.rotation.x = Math.PI * 0.55;
    beak.position.set(0, 0.24, 0.39);
    headPivot.add(beak);
  } else if (spec.species === 'duck') {
    const bill = new THREE.Mesh(
      new THREE.SphereGeometry(0.135, 14, 10),
      createToonMaterial('#F97316'),
    );
    bill.scale.set(1.25, 0.52, 1.15);
    bill.position.set(0, 0.22, 0.36);
    headPivot.add(bill);
    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.14, 5),
      furMat,
    );
    crest.position.set(0, 0.61, 0.02);
    crest.rotation.x = -0.25;
    headPivot.add(crest);
  } else if (spec.species === 'frog') {
    // Cute rounded frog eye mounds smoothly seated on upper head + soft cream chin & happy smile
    for (const side of [-1, 1]) {
      const bump = new THREE.Mesh(
        new THREE.SphereGeometry(0.125, 14, 12),
        furMat,
      );
      bump.scale.set(1.04, 1.0, 0.94);
      bump.position.set(side * 0.165, 0.455, 0.115);
      headPivot.add(bump);

      const nostril = new THREE.Mesh(
        new THREE.SphereGeometry(0.012, 6, 5),
        darkMat,
      );
      nostril.position.set(side * 0.036, 0.27, 0.342);
      headPivot.add(nostril);
    }
    const bellyChin = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 16, 12),
      secMat,
    );
    bellyChin.scale.set(1.24, 0.48, 0.72);
    bellyChin.position.set(0, 0.128, 0.165);
    headPivot.add(bellyChin);

    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.011, 6, 14, Math.PI * 0.85),
      darkMat,
    );
    smile.rotation.z = Math.PI + Math.PI * 0.075;
    smile.position.set(0, 0.222, 0.344);
    headPivot.add(smile);
  } else {
    // Snout + nose for cat, bear, bunny, deer, fox, dog
    const snout = new THREE.Mesh(shared.snoutGeo, secMat);
    snout.scale.set(1.16, 0.84, 0.9);
    snout.position.set(0, 0.21, 0.3);
    headPivot.add(snout);

    const noseCol =
      spec.species === 'bunny' || spec.species === 'cat'
        ? '#F472B6'
        : '#2B211A';
    const nose = new THREE.Mesh(shared.noseGeo, createToonMaterial(noseCol));
    nose.scale.set(1.2, 0.8, 0.85);
    nose.position.set(0, 0.26, 0.42);
    headPivot.add(nose);

    const smile = new THREE.Mesh(shared.smileGeo, darkMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, 0.19, 0.41);
    headPivot.add(smile);

    // Ears by species
    for (const side of [-1, 1]) {
      if (spec.species === 'cat' || spec.species === 'fox') {
        const ear = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.22, 4),
          furMat,
        );
        ear.position.set(side * 0.23, 0.56, 0.02);
        ear.rotation.z = side * -0.28;
        ear.rotation.y = Math.PI / 4;
        const inner = new THREE.Mesh(
          new THREE.ConeGeometry(0.065, 0.14, 4),
          secMat,
        );
        inner.position.set(side * 0.23, 0.55, 0.05);
        inner.rotation.z = side * -0.28;
        inner.rotation.y = Math.PI / 4;
        headPivot.add(ear, inner);
      } else if (spec.species === 'bunny') {
        const ear = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.068, 0.28, 5, 8),
          furMat,
        );
        ear.position.set(side * 0.16, 0.68, -0.01);
        ear.rotation.z = side * -0.14;
        const inner = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.04, 0.2, 4, 6),
          secMat,
        );
        inner.position.set(side * 0.16, 0.67, 0.032);
        inner.rotation.z = side * -0.14;
        headPivot.add(ear, inner);
      } else if (spec.species === 'bear') {
        const ear = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 12, 10),
          furMat,
        );
        ear.scale.set(1, 1, 0.55);
        ear.position.set(side * 0.26, 0.54, 0.01);
        const inner = new THREE.Mesh(
          new THREE.SphereGeometry(0.066, 10, 8),
          secMat,
        );
        inner.scale.set(1, 1, 0.5);
        inner.position.set(side * 0.26, 0.54, 0.045);
        headPivot.add(ear, inner);
      } else if (spec.species === 'dog') {
        const ear = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.072, 0.18, 5, 8),
          createToonMaterial('#A97142'),
        );
        ear.position.set(side * 0.34, 0.28, 0.03);
        ear.rotation.z = side * -0.35;
        headPivot.add(ear);
      } else if (spec.species === 'deer') {
        const ear = new THREE.Mesh(
          new THREE.SphereGeometry(0.095, 10, 8),
          furMat,
        );
        ear.scale.set(1.25, 0.65, 0.5);
        ear.position.set(side * 0.34, 0.44, 0);
        ear.rotation.z = side * 0.3;
        const antler = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.022, 0.18, 6),
          createToonMaterial('#8B5E3C'),
        );
        antler.position.set(side * 0.14, 0.62, 0.02);
        antler.rotation.z = side * -0.22;
        headPivot.add(ear, antler);
      }
    }
  }

  // Expressive Eyes & Cheeks
  const isFrog = spec.species === 'frog';
  const eyeY = isFrog ? 0.465 : 0.33;
  const eyeZ = isFrog ? 0.212 : 0.32;
  const eyeX = isFrog ? 0.165 : 0.135;

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(shared.cheekGeo, cheekMat);
    cheek.scale.set(isFrog ? 1.3 : 1.15, 0.75, 0.35);
    cheek.position.set(side * (isFrog ? 0.265 : 0.22), isFrog ? 0.225 : 0.22, isFrog ? 0.265 : 0.29);
    cheek.rotation.y = side * 0.45;
    headPivot.add(cheek);

    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * eyeX, eyeY, eyeZ);
    if (isFrog) {
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 12, 10),
        whiteMat,
      );
      sclera.scale.set(1.0, 1.08, 0.46);
      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.039, 10, 8),
        darkMat,
      );
      pupil.scale.set(1.0, 1.08, 0.52);
      pupil.position.set(0, -0.002, 0.016);
      const glint = new THREE.Mesh(shared.glintGeo, whiteMat);
      glint.position.set(0.014, 0.016, 0.034);
      eyeGroup.add(sclera, pupil, glint);
    } else {
      const eyeBall = new THREE.Mesh(shared.eyeBallGeo, darkMat);
      const glint = new THREE.Mesh(shared.glintGeo, whiteMat);
      glint.position.set(0.012, 0.014, 0.03);
      eyeGroup.add(eyeBall, glint);
    }
    headPivot.add(eyeGroup);
    openEyes.push(eyeGroup);

    const happyArc = new THREE.Mesh(shared.happyArcGeo, darkMat);
    happyArc.position.set(side * eyeX, eyeY, eyeZ + (isFrog ? 0.024 : 0.015));
    happyArc.visible = false;
    headPivot.add(happyArc);
    happyEyes.push(happyArc);
  }

  // Distinctive Hat / Accessory per NPC
  if (spec.hatKind === 'mayor-tophat') {
    const hatMat = createToonMaterial('#1F3F57');
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16),
      hatMat,
    );
    brim.position.set(0, 0.59, 0.02);
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.19, 0.26, 16),
      hatMat,
    );
    crown.position.set(0, 0.72, 0.02);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205, 0.205, 0.055, 16),
      createToonMaterial('#E5BC5B'),
    );
    band.position.set(0, 0.63, 0.02);
    headPivot.add(brim, crown, band);
  } else if (spec.hatKind === 'chef-toque') {
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14),
      whiteMat,
    );
    brim.position.set(0, 0.59, 0.04);
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 14, 12),
      whiteMat,
    );
    puff.scale.set(1.05, 0.82, 1.05);
    puff.position.set(0, 0.72, 0.04);
    headPivot.add(brim, puff);
  } else if (spec.hatKind === 'straw-hat') {
    const strawMat = createToonMaterial('#F2C96B');
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.035, 18),
      strawMat,
    );
    brim.position.set(0, 0.56, 0.02);
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.25, 0.15, 16),
      strawMat,
    );
    crown.position.set(0, 0.64, 0.02);
    const ribbon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.245, 0.04, 16),
      createToonMaterial('#E05252'),
    );
    ribbon.position.set(0, 0.595, 0.02);
    headPivot.add(brim, crown, ribbon);
  } else if (spec.hatKind === 'beret') {
    const beret = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 10),
      createToonMaterial('#C23B68'),
    );
    beret.scale.set(1.15, 0.42, 1.12);
    beret.position.set(0.05, 0.59, 0.01);
    beret.rotation.z = -0.22;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.06, 6),
      createToonMaterial('#7E2242'),
    );
    stem.position.set(0.08, 0.69, 0.01);
    headPivot.add(beret, stem);
  } else if (spec.hatKind === 'forge-bandana') {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.365, 0.365, 0.11, 18),
      createToonMaterial('#B9382C'),
    );
    band.position.set(0, 0.48, 0.02);
    headPivot.add(band);
  } else if (spec.hatKind === 'bow') {
    const bowMat = createToonMaterial('#F472B6');
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.14, 5),
        bowMat,
      );
      wing.rotation.z = s * Math.PI * 0.5;
      wing.position.set(0.18 + s * 0.07, 0.54, 0.09);
      headPivot.add(wing);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bowMat);
    knot.position.set(0.18, 0.54, 0.1);
    headPivot.add(knot);
  } else if (spec.hatKind === 'glasses') {
    const frameMat = createToonMaterial('#C99A49');
    const rimRadius = isFrog ? 0.078 : 0.065;
    const glassZ = eyeZ + (isFrog ? 0.044 : 0.036);
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(rimRadius, 0.011, 8, 16),
        frameMat,
      );
      rim.position.set(s * eyeX, eyeY, glassZ);
      headPivot.add(rim);
    }
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(isFrog ? 0.17 : 0.11, 0.016, 0.016),
      frameMat,
    );
    bridge.position.set(0, eyeY + 0.008, glassZ);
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
  private readonly sharedAssets: SharedNpcAssets;

  constructor() {
    this.sharedAssets = createSharedNpcAssets();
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
      const built = buildTownNpcMesh(
        spec,
        wx,
        floorY,
        wz,
        place.rotY,
        idx,
        this.sharedAssets,
      );
      this.npcs.push(built.npc);
      this.root.add(built.npc.root);
      this.allRayTargets.push(...built.rayTargets);
    });
  }

  public triggerWave(id: TownBuildingId) {
    const found = this.npcs.find((n) => n.spec.id === id);
    if (found) found.waveTimer = 2.4;
  }

  public canPlayerInteractWith(
    id: TownBuildingId,
    px: number,
    pz: number,
    maxDist = 4.3,
  ): boolean {
    const inst = this.npcs.find((n) => n.spec.id === id);
    if (!inst) return false;
    const place = TOWN_SHOP_PLACEMENTS[id];
    if (!isPlayerInShopFrontZone(place, px, pz)) return false;
    return (
      Math.hypot(px - inst.root.position.x, pz - inst.root.position.z) <=
      maxDist
    );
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
      const place = TOWN_SHOP_PLACEMENTS[n.spec.id];
      if (!isPlayerInShopFrontZone(place, px, pz)) continue;
      const d = Math.hypot(px - n.root.position.x, pz - n.root.position.z);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  public getHeadAnchor(npc: TownShopNpcInstance, out: THREE.Vector3): THREE.Vector3 {
    out.set(npc.root.position.x, npc.root.position.y + 1.84, npc.root.position.z);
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
    if (!playerOnTownLevel) {
      return;
    }

    const dt = Math.min(delta, 0.05);
    const maxAnimDistSq = 14 * 14;
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.waveTimer > 0) {
        npc.waveTimer = Math.max(0, npc.waveTimer - dt);
      }

      const pos = npc.root.position;
      const dx = playerX - pos.x;
      const dz = playerZ - pos.z;
      const distSq = dx * dx + dz * dz;
      const isActive = activeNpcId === npc.spec.id;
      if (distSq > maxAnimDistSq && npc.waveTimer <= 0 && !isActive) {
        continue;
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

      const dist = Math.sqrt(distSq);
      const place = TOWN_SHOP_PLACEMENTS[npc.spec.id];
      const lookAtPlayer =
        dist < 3.6 &&
        isPlayerInShopFrontZone(place, playerX, playerZ);
      const targetYaw = lookAtPlayer
        ? Math.atan2(playerX - pos.x, playerZ - pos.z)
        : npc.baseRotY;

      let diff = targetYaw - npc.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.root.rotation.y += diff * Math.min(1, dt * 6.5);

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
