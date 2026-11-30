import * as THREE from 'three';
import { createToonMaterial } from '../../engine/materials';
import {
  BobberSkinId,
  BugNetSkinId,
  getFishDef,
  RodSkinId,
} from './fishingCatalog';

export interface FishingRodRigResult {
  group: THREE.Group;
  segments: THREE.Group[]; // segments[0] is base, segments[1..4] flex smoothly when pulling
  tipAnchor: THREE.Object3D;
  idleBobberGroup: THREE.Group;
  setBend: (bendAmount: number) => void;
  setIdleLineVisible: (visible: boolean) => void;
}

/**
 * Builds a detailed, skin-ready 3D Fishing Rod anchored at hand grip (0,0,0),
 * extending along +Y with 5 articulated blank segments so it bends naturally under fish tension.
 */
export function buildDetailedFishingRodMesh(
  skinId: RodSkinId = 'wood',
): FishingRodRigResult {
  const root = new THREE.Group();

  // Palette per skin (ready for future skins!)
  const gripCorkColor = skinId === 'wood' ? '#D6B17E' : '#C89B62';
  const blankBaseColor = skinId === 'wood' ? '#7E4D2B' : '#7E4D2B';
  const blankTipColor = skinId === 'wood' ? '#C79258' : '#C79258';
  const metalColor = '#E2B44F';
  const reelBodyColor = '#C7953C';
  const reelDarkColor = '#3E332B';
  const ringColor = '#CBD5E1';

  const corkMat = createToonMaterial(gripCorkColor);
  const darkWrapMat = createToonMaterial('#54341F');
  const blankBaseMat = createToonMaterial(blankBaseColor);
  const blankTipMat = createToonMaterial(blankTipColor);
  const brassMat = createToonMaterial(metalColor);
  const reelMat = createToonMaterial(reelBodyColor);
  const reelDarkMat = createToonMaterial(reelDarkColor);
  const ringMat = createToonMaterial(ringColor);
  const lineMat = createToonMaterial('#F1F5F9');

  // Butt end cap & ergonomic cork grip centered at hand (0, 0, 0)
  const buttCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 10, 8),
    brassMat,
  );
  buttCap.position.y = -0.17;
  root.add(buttCap);

  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.023, 0.25, 12),
    corkMat,
  );
  grip.position.y = -0.04;
  root.add(grip);

  const gripCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.027, 0.027, 0.028, 12),
    darkWrapMat,
  );
  gripCollar.position.y = 0.088;
  root.add(gripCollar);

  // Brass Reel Seat & Detailed Spinning Reel (mounted underneath/side in front of hand)
  const reelSeat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.07, 12),
    brassMat,
  );
  reelSeat.position.y = 0.135;
  root.add(reelSeat);

  const reelGroup = new THREE.Group();
  reelGroup.position.set(0, 0.145, 0.044);

  const reelStem = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.024, 0.05),
    reelDarkMat,
  );
  reelStem.position.set(0, 0, -0.022);
  reelGroup.add(reelStem);

  const reelDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.042, 14),
    reelMat,
  );
  reelDrum.rotation.z = Math.PI / 2;
  reelGroup.add(reelDrum);

  const reelSpoolLine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.031, 0.031, 0.046, 12),
    reelDarkMat,
  );
  reelSpoolLine.rotation.z = Math.PI / 2;
  reelGroup.add(reelSpoolLine);

  const reelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.041, 0.007, 8, 16),
    brassMat,
  );
  reelRim.rotation.y = Math.PI / 2;
  reelRim.position.x = -0.022;
  reelGroup.add(reelRim);

  // Cute reel crank arm + wooden knob on right side
  const crankArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.046, 0.012),
    ringMat,
  );
  crankArm.position.set(-0.032, -0.016, 0.012);
  crankArm.rotation.x = 0.55;
  reelGroup.add(crankArm);

  const crankKnob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.022, 8),
    darkWrapMat,
  );
  crankKnob.rotation.z = Math.PI / 2;
  crankKnob.position.set(-0.044, -0.032, 0.024);
  reelGroup.add(crankKnob);

  root.add(reelGroup);

  // 5 Articulated Tapered Rod Blank Segments (child-chained for smooth flex)
  const segSpecs = [
    { len: 0.28, rBot: 0.021, rTop: 0.0175, mat: blankBaseMat, hasGuide: true, hasFerrule: false },
    { len: 0.27, rBot: 0.0175, rTop: 0.014, mat: blankBaseMat, hasGuide: true, hasFerrule: true },
    { len: 0.26, rBot: 0.014, rTop: 0.0108, mat: blankTipMat, hasGuide: true, hasFerrule: false },
    { len: 0.24, rBot: 0.0108, rTop: 0.0076, mat: blankTipMat, hasGuide: true, hasFerrule: false },
    { len: 0.22, rBot: 0.0076, rTop: 0.0046, mat: blankTipMat, hasGuide: false, hasFerrule: false },
  ];

  const segments: THREE.Group[] = [];
  let parentNode: THREE.Group = root;
  let attachY = 0.165;

  segSpecs.forEach((spec, idx) => {
    const segGroup = new THREE.Group();
    segGroup.position.set(0, attachY, 0);

    const rodMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.rTop, spec.rBot, spec.len, 10),
      spec.mat,
    );
    rodMesh.position.y = spec.len * 0.5;
    segGroup.add(rodMesh);

    if (spec.hasFerrule) {
      const ferrule = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.rBot + 0.003, spec.rBot + 0.003, 0.036, 10),
        brassMat,
      );
      ferrule.position.y = 0.01;
      segGroup.add(ferrule);
    }

    if (spec.hasGuide) {
      const guideRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.014 - idx * 0.0018, 0.0032, 6, 12),
        ringMat,
      );
      guideRing.rotation.y = Math.PI / 2;
      guideRing.position.set(0, spec.len * 0.88, spec.rTop + 0.013);
      segGroup.add(guideRing);
    }

    parentNode.add(segGroup);
    segments.push(segGroup);
    parentNode = segGroup;
    attachY = spec.len;
  });

  // Tip Eyelet + Tip Anchor
  const tipEyelet = new THREE.Mesh(
    new THREE.TorusGeometry(0.01, 0.0032, 6, 12),
    brassMat,
  );
  tipEyelet.rotation.y = Math.PI / 2;
  tipEyelet.position.set(0, attachY + 0.006, 0.006);
  parentNode.add(tipEyelet);

  const tipAnchor = new THREE.Object3D();
  tipAnchor.position.set(0, attachY + 0.008, 0.012);
  parentNode.add(tipAnchor);

  // Hanging Idle Line + Cute Small Bobber (visible when idle/walking, hidden during water cast)
  const idleBobberGroup = new THREE.Group();
  tipAnchor.add(idleBobberGroup);

  const hangLine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0024, 0.0024, 0.29, 6),
    lineMat,
  );
  hangLine.position.y = -0.145;
  idleBobberGroup.add(hangLine);

  const miniBobber = buildBobberMesh('wood_classic');
  miniBobber.scale.setScalar(0.32);
  miniBobber.position.y = -0.31;
  idleBobberGroup.add(miniBobber);

  const setBend = (bendAmount: number) => {
    const b = THREE.MathUtils.clamp(bendAmount, 0, 1.25);
    const weights = [0.04, 0.14, 0.24, 0.34, 0.42];
    for (let i = 0; i < segments.length; i++) {
      segments[i].rotation.x = b * weights[i];
    }
  };

  const setIdleLineVisible = (visible: boolean) => {
    idleBobberGroup.visible = visible;
  };

  return {
    group: root,
    segments,
    tipAnchor,
    idleBobberGroup,
    setBend,
    setIdleLineVisible,
  };
}

/**
 * Builds a prominent, detailed Bobber ("phao to") modular for future bobber skins.
 * Anchored near water line (y = 0 is water contact midpoint).
 */
export function buildBobberMesh(skinId: BobberSkinId = 'wood_classic'): THREE.Group {
  const g = new THREE.Group();

  const topColor = skinId === 'wood_classic' ? '#E84840' : '#E84840';
  const bottomColor = '#FFFDF5';
  const bandColor = '#D99B38';
  const stickColor = '#FDE68A';

  const topMat = createToonMaterial(topColor);
  const bottomMat = createToonMaterial(bottomColor);
  const bandMat = createToonMaterial(bandColor);
  const stickMat = createToonMaterial(stickColor);
  const darkMat = createToonMaterial('#3B2A1E');

  // Plump lower cream hemisphere
  const lower = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 16, 10, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
    bottomMat,
  );
  g.add(lower);

  // Bright red upper hemisphere
  const upper = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    topMat,
  );
  g.add(upper);

  // Decorative gold waist ring
  const waistBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.114, 0.012, 8, 20),
    bandMat,
  );
  waistBand.rotation.x = Math.PI / 2;
  g.add(waistBand);

  // Tall visible antenna stick + bright bead on top
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.015, 0.16, 8),
    stickMat,
  );
  antenna.position.y = 0.165;
  g.add(antenna);

  const topBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 10, 8),
    bandMat,
  );
  topBead.position.y = 0.25;
  g.add(topBead);

  // Bottom keel stem + tie eyelet
  const keel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.008, 0.075, 8),
    darkMat,
  );
  keel.position.y = -0.135;
  g.add(keel);

  return g;
}

export interface FishShadowRig {
  group: THREE.Group;
  tailPivot: THREE.Group;
}

/**
 * Builds an animated translucent underwater fish shadow with wagging tailPivot.
 */
export function buildFishShadowMesh(): FishShadowRig {
  const g = new THREE.Group();
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#0D2F44',
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });

  // Plump silhouette body (head faces +Z)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), shadowMat);
  body.scale.set(0.62, 0.34, 1.48);
  body.position.z = 0.04;
  g.add(body);

  // Side pectoral fins
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), shadowMat);
    fin.scale.set(1.15, 0.18, 0.62);
    fin.position.set(side * 0.11, -0.01, 0.05);
    fin.rotation.y = side * -0.45;
    g.add(fin);
  }

  // Animated wagging tail pivot at rear (-Z)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.18);

  const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), shadowMat);
  tailFin.scale.set(0.28, 1.0, 1.05);
  tailFin.rotation.x = -Math.PI / 2;
  tailFin.position.z = -0.09;
  tailPivot.add(tailFin);

  g.add(tailPivot);
  return { group: g, tailPivot };
}

/**
 * Builds a cute, colorful 3D Fish mesh for caught showcase & UI thumbnails.
 */
export function buildFish3DMesh(fishId: string): THREE.Group {
  const def = getFishDef(fishId);
  const g = new THREE.Group();

  const bodyMat = createToonMaterial(def.bodyColor);
  const bellyMat = createToonMaterial(def.bellyColor);
  const finMat = createToonMaterial(def.finColor);
  const whiteMat = createToonMaterial('#FFFFFF');
  const pupilMat = createToonMaterial('#1E1612');

  // Plump rounded carp body (snout +Z, tail -Z)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), bodyMat);
  body.scale.set(0.72, 0.92, 1.48);
  g.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), bellyMat);
  belly.scale.set(0.68, 0.62, 1.28);
  belly.position.set(0, -0.048, 0.01);
  g.add(belly);

  // Cute dorsal fin ridge
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 6), finMat);
  dorsal.scale.set(0.28, 1.0, 1.35);
  dorsal.rotation.x = -0.42;
  dorsal.position.set(0, 0.135, -0.02);
  g.add(dorsal);

  // Fan-shaped tail fin
  const tailTop = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 6), finMat);
  tailTop.scale.set(0.26, 1.0, 0.95);
  tailTop.rotation.x = -Math.PI * 0.62;
  tailTop.position.set(0, 0.032, -0.22);
  const tailBot = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 6), finMat);
  tailBot.scale.set(0.26, 1.0, 0.95);
  tailBot.rotation.x = -Math.PI * 0.36;
  tailBot.position.set(0, -0.028, -0.22);
  g.add(tailTop, tailBot);

  // Side pectoral fins & cute eyes
  for (const side of [-1, 1]) {
    const pFin = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), finMat);
    pFin.scale.set(0.32, 0.72, 1.2);
    pFin.position.set(side * 0.095, -0.02, 0.03);
    pFin.rotation.y = side * -0.42;
    pFin.rotation.z = side * 0.35;
    g.add(pFin);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), whiteMat);
    sclera.position.set(side * 0.068, 0.035, 0.125);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), pupilMat);
    pupil.position.set(side * 0.078, 0.035, 0.138);
    g.add(sclera, pupil);
  }

  return g;
}

/**
 * Builds a compact, crisp 3D Bug Net ("vợt bắt bọ") anchored at grip (0,0,0),
 * handle extending along +Y (kept compact ~0.78m so resting over shoulder looks neat and never clips head/hats).
 */
export function buildBugNetMesh(skinId: BugNetSkinId = 'wood'): THREE.Group {
  const g = new THREE.Group();

  const woodColor = skinId === 'wood' ? '#B97C45' : '#B97C45';
  const hoopColor = skinId === 'wood' ? '#8C5229' : '#8C5229';
  const gripColor = '#6B4022';
  const twineColor = '#E7CCA0';
  const meshColor = '#F4F7F9';

  const woodMat = createToonMaterial(woodColor);
  const hoopMat = createToonMaterial(hoopColor);
  const gripMat = createToonMaterial(gripColor);
  const twineMat = createToonMaterial(twineColor);
  const bagMat = createToonMaterial(meshColor, {
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });

  // Compact rounded pommel cap & leather grip anchored cleanly inside paw (0,0,0)
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), gripMat);
  pommel.position.y = -0.075;
  g.add(pommel);

  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.024, 0.14, 10),
    gripMat,
  );
  grip.position.y = -0.005;
  g.add(grip);

  const twineRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.036, 10),
    twineMat,
  );
  twineRing.position.y = 0.075;
  g.add(twineRing);

  // Compact wooden shaft extending to hoop collar at y = 0.64
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.022, 0.56, 10),
    woodMat,
  );
  shaft.position.y = 0.36;
  g.add(shaft);

  // Brass/wood Y-joint collar where hoop meets shaft
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.023, 0.045, 10),
    hoopMat,
  );
  collar.position.y = 0.64;
  g.add(collar);

  // Net hoop group angled cleanly so opening faces +Z/-Z side naturally when shouldered & slammed
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.85, 0.0);
  headGroup.rotation.x = Math.PI * 0.44;

  const hoopRadius = 0.21;
  const hoop = new THREE.Mesh(
    new THREE.TorusGeometry(hoopRadius, 0.021, 10, 24),
    hoopMat,
  );
  hoop.rotation.x = Math.PI / 2;
  headGroup.add(hoop);

  // Sculpted open-top tapered fabric mesh pouch hanging cleanly below hoop (-Y in headGroup space)
  const bagPts = [
    new THREE.Vector2(hoopRadius * 0.96, 0.0),
    new THREE.Vector2(hoopRadius * 0.92, -0.09),
    new THREE.Vector2(hoopRadius * 0.72, -0.22),
    new THREE.Vector2(hoopRadius * 0.36, -0.34),
    new THREE.Vector2(0.001, -0.38),
  ];
  const bagGeo = new THREE.LatheGeometry(bagPts, 20);
  const bag = new THREE.Mesh(bagGeo, bagMat);
  // Slight organic droop toward rear (-Z)
  bag.rotation.x = 0.16;
  headGroup.add(bag);

  g.add(headGroup);
  return g;
}
