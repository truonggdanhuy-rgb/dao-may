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
 * Builds an unmistakable top-down streamlined underwater fish shadow with forked tail on tailPivot.
 */
export function buildFishShadowMesh(): FishShadowRig {
  const g = new THREE.Group();
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#031826',
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const softHaloMat = new THREE.MeshBasicMaterial({
    color: '#031826',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });

  // Sleek fusiform fish body silhouette (shape +Y becomes world +Z snout after rotateX(PI/2) or -PI/2)
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(0, 0.27); // Nose tip
  bodyShape.bezierCurveTo(0.068, 0.24, 0.105, 0.13, 0.092, 0.01);
  bodyShape.bezierCurveTo(0.078, -0.10, 0.036, -0.19, 0.022, -0.23);
  bodyShape.lineTo(-0.022, -0.23);
  bodyShape.bezierCurveTo(-0.036, -0.19, -0.078, -0.10, -0.092, 0.01);
  bodyShape.bezierCurveTo(-0.105, 0.13, -0.068, 0.24, 0, 0.27);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  });
  bodyGeo.translate(0, 0, -0.012);
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.computeVertexNormals();
  g.add(new THREE.Mesh(bodyGeo, shadowMat));

  // Subtle soft outer halo for readability in bright water shimmer
  const haloMesh = new THREE.Mesh(bodyGeo.clone(), softHaloMat);
  haloMesh.scale.set(1.16, 0.65, 1.08);
  haloMesh.position.y = -0.006;
  g.add(haloMesh);

  // Swept-back pectoral fins on both sides
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0.035);
  pecShape.quadraticCurveTo(0.085, 0.01, 0.11, -0.085);
  pecShape.quadraticCurveTo(0.045, -0.065, 0, -0.025);
  pecShape.closePath();

  const pecGeoRight = new THREE.ExtrudeGeometry(pecShape, {
    depth: 0.014,
    bevelEnabled: false,
    curveSegments: 8,
  });
  pecGeoRight.translate(0, 0, -0.007);
  pecGeoRight.rotateX(Math.PI / 2);

  const pecR = new THREE.Mesh(pecGeoRight, shadowMat);
  pecR.position.set(0.066, -0.004, 0.07);
  g.add(pecR);

  const pecL = new THREE.Mesh(pecGeoRight.clone(), shadowMat);
  pecL.scale.x = -1;
  pecL.position.set(-0.066, -0.004, 0.07);
  g.add(pecL);

  // Small pelvic fins further back
  const pelR = new THREE.Mesh(pecGeoRight.clone(), shadowMat);
  pelR.scale.set(0.55, 0.8, 0.55);
  pelR.position.set(0.042, -0.004, -0.075);
  const pelL = pelR.clone();
  pelL.scale.x = -0.55;
  pelL.position.x = -0.042;
  g.add(pelR, pelL);

  // Animated wagging forked crescent tail fin at caudal peduncle (-Z)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.215);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0.018, 0.01);
  tailShape.quadraticCurveTo(0.095, -0.08, 0.135, -0.175);
  tailShape.quadraticCurveTo(0.055, -0.125, 0.0, -0.095);
  tailShape.quadraticCurveTo(-0.055, -0.125, -0.135, -0.175);
  tailShape.quadraticCurveTo(-0.095, -0.08, -0.018, 0.01);
  tailShape.closePath();

  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 10,
  });
  tailGeo.translate(0, 0, -0.009);
  tailGeo.rotateX(Math.PI / 2);
  tailGeo.computeVertexNormals();

  const tailMesh = new THREE.Mesh(tailGeo, shadowMat);
  tailPivot.add(tailMesh);

  g.add(tailPivot);
  return { group: g, tailPivot };
}

/**
 * Helper to build a sleek contoured fish torso using LatheGeometry oriented along Z (+Z = nose, -Z = tail).
 * Always sorts profilePoints by ascending Z so LatheGeometry normals strictly face outward!
 */
function buildLatheTorsoGeometry(
  profilePoints: [number, number][],
  radialSegments = 22,
): THREE.LatheGeometry {
  const sorted = [...profilePoints].sort((a, b) => a[1] - b[1]);
  const pts = sorted.map(([r, z]) => new THREE.Vector2(Math.max(0.001, r), z));
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  // Lathe revolves around Y; rotating +PI/2 around X puts +Y onto +Z (snout at +Z)
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

const _topCol = new THREE.Color();
const _bellyCol = new THREE.Color();
const _mixCol = new THREE.Color();

/**
 * Builds a single watertight two-tone fish torso mesh with smooth vertex colors
 * separating upper bodyColor and lower bellyColor — completely eliminating z-fighting!
 */
function buildTwoToneTorsoMesh(
  profilePoints: [number, number][],
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  topColor: string,
  bellyColor: string,
  bellyCutoffY = -0.012,
  radialSegments = 24,
  glowColor?: string,
): THREE.Mesh {
  const geo = buildLatheTorsoGeometry(profilePoints, radialSegments);
  geo.scale(scaleX, scaleY, scaleZ);
  geo.computeVertexNormals();

  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  _topCol.set(topColor);
  _bellyCol.set(bellyColor);

  const bandLow = bellyCutoffY - 0.022;
  const bandHigh = bellyCutoffY + 0.016;
  const bandSpan = Math.max(0.001, bandHigh - bandLow);

  for (let i = 0; i < posAttr.count; i++) {
    const vy = posAttr.getY(i);
    const t = THREE.MathUtils.clamp((vy - bandLow) / bandSpan, 0, 1);
    const smoothT = t * t * (3 - 2 * t);
    _mixCol.copy(_bellyCol).lerp(_topCol, smoothT);
    colors[i * 3] = _mixCol.r;
    colors[i * 3 + 1] = _mixCol.g;
    colors[i * 3 + 2] = _mixCol.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = createToonMaterial('#FFFFFF', {
    vertexColors: true,
    ...(glowColor ? { emissive: glowColor, emissiveIntensity: 0.48 } : {}),
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Builds detailed, expressive low-poly 3D Aquatic Creatures for catch showcase & UI thumbnails.
 */
export function buildFish3DMesh(fishId: string): THREE.Group {
  const def = getFishDef(fishId);
  const g = new THREE.Group();

  const glowOpt = def.glowColor
    ? { emissive: def.glowColor, emissiveIntensity: 0.55 }
    : {};
  const bodyMat = createToonMaterial(def.bodyColor, glowOpt);
  const bellyMat = createToonMaterial(def.bellyColor, glowOpt);
  const finMat = createToonMaterial(def.finColor, glowOpt);
  const accentMat = createToonMaterial(def.accentColor ?? def.finColor, glowOpt);
  const whiteMat = createToonMaterial('#FFFFFF');
  const pupilMat = createToonMaterial('#191410');
  const lipMat = createToonMaterial('#FCA5A5');

  const addEyes = (x: number, y: number, z: number, radius = 0.028, tiltY = 0.25) => {
    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * x, y, z);
      eyeGroup.rotation.y = side * tiltY;

      // Subtle brow/orbit socket
      const rim = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.14, 10, 8), bodyMat);
      rim.scale.set(0.7, 1.05, 1.05);
      eyeGroup.add(rim);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), whiteMat);
      sclera.position.x = side * radius * 0.16;
      eyeGroup.add(sclera);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.62, 10, 8), pupilMat);
      pupil.position.set(side * radius * 0.56, 0, radius * 0.22);
      eyeGroup.add(pupil);

      const catchlight = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.25, 6, 6), whiteMat);
      catchlight.position.set(side * radius * 0.88, radius * 0.3, radius * 0.42);
      eyeGroup.add(catchlight);

      g.add(eyeGroup);
    }
  };

  const addGillCovers = (x: number, y: number, z: number, radius = 0.056) => {
    for (const side of [-1, 1]) {
      const gill = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.0085, 6, 12, Math.PI * 0.85),
        accentMat,
      );
      gill.rotation.y = Math.PI / 2 + side * 0.18;
      gill.rotation.x = -Math.PI * 0.42;
      gill.position.set(side * x, y, z);
      g.add(gill);
    }
  };

  switch (def.bodyKind) {
    case 'crab': {
      // Sculpted hexagonal carapace shell
      const shellShape = new THREE.Shape();
      shellShape.moveTo(0, 0.145);
      shellShape.quadraticCurveTo(0.16, 0.14, 0.205, 0.02);
      shellShape.quadraticCurveTo(0.19, -0.11, 0.095, -0.145);
      shellShape.lineTo(-0.095, -0.145);
      shellShape.quadraticCurveTo(-0.19, -0.11, -0.205, 0.02);
      shellShape.quadraticCurveTo(-0.16, 0.14, 0, 0.145);
      shellShape.closePath();

      const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
        depth: 0.068,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.024,
        bevelSegments: 3,
      });
      shellGeo.translate(0, 0, -0.034);
      shellGeo.rotateX(Math.PI / 2);
      shellGeo.computeVertexNormals();
      const shell = new THREE.Mesh(shellGeo, bodyMat);
      shell.position.y = 0.02;
      g.add(shell);

      // Subtle carapace ridge & cream underside apron
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), bodyMat);
      dome.scale.set(1.22, 0.44, 0.92);
      dome.position.y = 0.055;
      g.add(dome);

      const under = new THREE.Mesh(new THREE.SphereGeometry(0.142, 12, 8), bellyMat);
      under.scale.set(1.18, 0.36, 0.88);
      under.position.y = -0.026;
      g.add(under);

      // Cute tiny mouth notches
      for (const side of [-1, 1]) {
        const mouthTab = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), bellyMat);
        mouthTab.position.set(side * 0.024, 0.008, 0.162);
        g.add(mouthTab);
      }

      // Eye stalks + articulated 2-segment legs + 2-jaw pincer claws
      for (const side of [-1, 1]) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.085, 8), accentMat);
        stalk.position.set(side * 0.068, 0.105, 0.105);
        stalk.rotation.z = side * -0.18;
        g.add(stalk);

        // 4 pairs of jointed crab walking legs
        for (let l = 0; l < 4; l++) {
          const zOff = 0.065 - l * 0.052;
          const yawAng = side * (0.34 - l * 0.25);

          const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.075, 4, 6), finMat);
          thigh.position.set(side * 0.20, -0.002, zOff);
          thigh.rotation.z = side * 1.24;
          thigh.rotation.y = yawAng;
          g.add(thigh);

          const knee = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), accentMat);
          knee.position.set(side * 0.252, -0.014, zOff - Math.sin(yawAng) * 0.02 * side);
          g.add(knee);

          const shin = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.095, 6), bodyMat);
          shin.position.set(side * 0.275, -0.056, zOff - Math.sin(yawAng) * 0.032 * side);
          shin.rotation.z = side * 2.65;
          shin.rotation.y = yawAng;
          g.add(shin);
        }

        // Articulated pincer arm + carpus + 2-part openable claw
        const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.08, 5, 8), finMat);
        upperArm.position.set(side * 0.155, 0.01, 0.13);
        upperArm.rotation.x = Math.PI * 0.42;
        upperArm.rotation.z = side * 0.48;
        g.add(upperArm);

        const clawGroup = new THREE.Group();
        clawGroup.position.set(side * 0.155, 0.042, 0.22);
        clawGroup.rotation.y = side * -0.35;

        const palm = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), bodyMat);
        palm.scale.set(0.84, 0.72, 1.24);
        clawGroup.add(palm);

        const fixedFinger = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.075, 8), bodyMat);
        fixedFinger.rotation.x = Math.PI * 0.48;
        fixedFinger.position.set(side * -0.014, -0.012, 0.075);
        clawGroup.add(fixedFinger);

        const dactylThumb = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.068, 8), bellyMat);
        dactylThumb.rotation.x = Math.PI * 0.34;
        dactylThumb.position.set(side * 0.018, 0.022, 0.068);
        clawGroup.add(dactylThumb);

        g.add(clawGroup);
      }
      addEyes(0.076, 0.146, 0.112, 0.026, 0.18);
      break;
    }

    case 'shrimp': {
      const isLobster = def.id === 'fish_royal_lobster';
      const sc = isLobster ? 1.38 : 1.02;

      // Head carapace with pointed rostrum horn (closed watertight rear cap)
      const headCarapace = new THREE.Mesh(
        buildLatheTorsoGeometry([
          [0.001, -0.072],
          [0.082, -0.07],
          [0.088, -0.03],
          [0.076, 0.06],
          [0.032, 0.13],
          [0.001, 0.19],
        ]),
        bodyMat,
      );
      headCarapace.scale.set(0.92, 0.88, 1);
      headCarapace.position.set(0, 0.026, 0.07);
      g.add(headCarapace);

      // 5 distinct overlapping curved tail shell segments
      const segs = [
        { r: 0.078, y: 0.024, z: -0.01, rx: -0.1 },
        { r: 0.068, y: 0.008, z: -0.07, rx: -0.28 },
        { r: 0.058, y: -0.016, z: -0.125, rx: -0.5 },
        { r: 0.048, y: -0.048, z: -0.172, rx: -0.74 },
        { r: 0.038, y: -0.088, z: -0.208, rx: -0.98 },
      ];
      segs.forEach((s, idx) => {
        const seg = new THREE.Mesh(
          new THREE.SphereGeometry(s.r, 12, 10),
          idx % 2 === 0 ? finMat : bodyMat,
        );
        seg.scale.set(0.94, 0.88, 1.18);
        seg.position.set(0, s.y, s.z);
        seg.rotation.x = s.rx;
        g.add(seg);

        // Ridge seam collar on each segment
        const seam = new THREE.Mesh(
          new THREE.TorusGeometry(s.r * 0.88, 0.006, 5, 14),
          bellyMat,
        );
        seam.position.set(0, s.y + 0.002, s.z + 0.012);
        seam.rotation.x = s.rx;
        g.add(seam);
      });

      // Sculpted 5-blade uropod tail fan
      for (const side of [-2, -1, 0, 1, 2]) {
        const fanShape = new THREE.Shape();
        fanShape.moveTo(0, 0);
        fanShape.quadraticCurveTo(0.024, -0.045, 0, -0.095);
        fanShape.quadraticCurveTo(-0.024, -0.045, 0, 0);
        const fanGeo = new THREE.ExtrudeGeometry(fanShape, { depth: 0.009, bevelEnabled: false });
        fanGeo.rotateX(Math.PI * 0.36);
        const fan = new THREE.Mesh(fanGeo, side === 0 ? accentMat : finMat);
        fan.position.set(side * 0.022, -0.115, -0.232);
        fan.rotation.y = side * 0.24;
        g.add(fan);
      }

      // Sweeping curved TubeGeometry antennae + little swimmeret legs + lobster claws
      for (const side of [-1, 1]) {
        const feelerCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.03, 0.048, 0.19),
          new THREE.Vector3(side * 0.095, 0.088, 0.29),
          new THREE.Vector3(side * 0.175, 0.065, 0.22),
          new THREE.Vector3(side * 0.22, 0.025, 0.06),
        ]);
        const feeler = new THREE.Mesh(
          new THREE.TubeGeometry(feelerCurve, 14, 0.0055, 6, false),
          accentMat,
        );
        g.add(feeler);

        // Little walking legs under thorax
        for (let l = 0; l < 3; l++) {
          const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.05, 4, 5), bellyMat);
          leg.position.set(side * 0.056, -0.04, 0.08 - l * 0.042);
          leg.rotation.z = side * 0.52;
          leg.rotation.x = 0.25;
          g.add(leg);
        }

        if (isLobster) {
          const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.085, 4, 6), finMat);
          arm.position.set(side * 0.092, -0.006, 0.145);
          arm.rotation.x = Math.PI * 0.46;
          arm.rotation.z = side * 0.32;
          g.add(arm);

          const claw = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), bodyMat);
          claw.scale.set(0.76, 0.65, 1.48);
          claw.position.set(side * 0.115, -0.012, 0.235);
          claw.rotation.y = side * -0.22;
          g.add(claw);

          const pincer = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 8), finMat);
          pincer.rotation.x = Math.PI * 0.44;
          pincer.position.set(side * 0.098, 0.004, 0.295);
          g.add(pincer);
        }
      }
      addEyes(0.048, 0.058, 0.165, 0.02, 0.22);
      g.scale.setScalar(sc);
      break;
    }

    case 'squid': {
      const isGiant = def.id === 'fish_giant_squid';
      // Torpedo Lathe mantle (watertight closed ends)
      const mantle = new THREE.Mesh(
        buildLatheTorsoGeometry([
          [0.001, -0.24],
          [0.052, -0.16],
          [0.098, -0.04],
          [0.116, 0.08],
          [0.096, 0.13],
          [0.001, 0.134],
        ], 20),
        bodyMat,
      );
      mantle.position.y = 0.012;
      g.add(mantle);

      // Collar ring + cute head base
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.014, 8, 18), finMat);
      collar.position.set(0, 0.012, 0.128);
      g.add(collar);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), bodyMat);
      head.scale.set(0.95, 0.92, 0.85);
      head.position.set(0, 0.01, 0.165);
      g.add(head);

      // Sculpted arrowhead side fins near tip (-Z)
      const finShape = new THREE.Shape();
      finShape.moveTo(0, 0.05);
      finShape.quadraticCurveTo(0.11, -0.01, 0.115, -0.105);
      finShape.quadraticCurveTo(0.045, -0.095, 0, -0.125);
      finShape.closePath();
      const sFinGeo = new THREE.ExtrudeGeometry(finShape, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.004,
        bevelSegments: 1,
      });
      sFinGeo.translate(0, 0, -0.007);
      sFinGeo.rotateX(Math.PI / 2);

      const finR = new THREE.Mesh(sFinGeo, finMat);
      finR.position.set(0.036, 0.018, -0.14);
      const finL = finR.clone();
      finL.scale.x = -1;
      finL.position.x = -0.036;
      g.add(finR, finL);

      // Iridescent mantle spots
      const spotPositions: [number, number, number][] = [
        [0.045, 0.098, 0.02],
        [-0.048, 0.092, -0.04],
        [0.022, 0.088, -0.1],
      ];
      for (const [sx, sy, sz] of spotPositions) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), accentMat);
        spot.scale.set(1, 0.45, 1.3);
        spot.position.set(sx, sy, sz);
        g.add(spot);
      }

      // 8 curled TubeGeometry arms + 2 longer clubbed tentacles
      for (let t = 0; t < 8; t++) {
        const a = (t / 8) * Math.PI * 2;
        const rx = Math.cos(a);
        const ry = Math.sin(a);
        const isClub = t === 2 || t === 6;
        const len = isClub ? 0.28 : 0.18;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(rx * 0.05, 0.01 + ry * 0.045, 0.18),
          new THREE.Vector3(rx * 0.075, 0.01 + ry * 0.07, 0.18 + len * 0.5),
          new THREE.Vector3(rx * 0.045, -0.01 + ry * 0.045, 0.18 + len),
        ]);
        const tent = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 10, isClub ? 0.012 : 0.015, 7, false),
          t % 2 === 0 ? finMat : bellyMat,
        );
        g.add(tent);
        if (isClub) {
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), accentMat);
          tip.scale.set(0.9, 0.85, 1.45);
          tip.position.set(rx * 0.045, -0.01 + ry * 0.045, 0.18 + len);
          g.add(tip);
        }
      }
      addEyes(0.072, 0.032, 0.165, 0.028, 0.3);
      if (isGiant) {
        g.scale.setScalar(1.65);
      }
      break;
    }

    case 'octopus': {
      // Bulbous sculpted cephalopod dome (ordered ascending Y for outward Lathe normals!)
      const headPts: [number, number][] = [
        [0.001, -0.062],
        [0.092, -0.06],
        [0.132, 0.01],
        [0.145, 0.10],
        [0.095, 0.18],
        [0.001, 0.21],
      ];
      const domeGeo = new THREE.LatheGeometry(
        headPts.map(([r, y]) => new THREE.Vector2(r, y)),
        22,
      );
      domeGeo.computeVertexNormals();
      const head = new THREE.Mesh(domeGeo, bodyMat);
      head.scale.set(1.06, 1.0, 1.0);
      g.add(head);

      // Cute funnel siphon tube on cheek
      const siphon = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.055, 8), finMat);
      siphon.rotation.z = -0.8;
      siphon.position.set(0.095, -0.025, 0.06);
      g.add(siphon);

      // Highlight freckles on dome
      for (const [sx, sy, sz] of [
        [-0.075, 0.135, 0.045],
        [0.068, 0.148, -0.025],
      ] as [number, number, number][]) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), bellyMat);
        sp.scale.set(1, 0.55, 1);
        sp.position.set(sx, sy, sz);
        g.add(sp);
      }

      // 8 gracefully curled radial tentacles with pale suction-cup beads
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.075, -0.045, sa * 0.075),
          new THREE.Vector3(ca * 0.165, -0.088, sa * 0.165),
          new THREE.Vector3(ca * 0.225, -0.052, sa * 0.225),
        ]);
        const arm = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 10, 0.024, 8, false),
          i % 2 === 0 ? bodyMat : finMat,
        );
        g.add(arm);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), finMat);
        tip.position.set(ca * 0.225, -0.052, sa * 0.225);
        g.add(tip);

        const sucker = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), bellyMat);
        sucker.position.set(ca * 0.16, -0.106, sa * 0.16);
        g.add(sucker);
      }
      addEyes(0.068, 0.046, 0.118, 0.03, 0.22);
      break;
    }

    case 'jellyfish': {
      const bellMat = createToonMaterial(def.bodyColor, {
        transparent: true,
        opacity: 0.84,
        ...(def.glowColor ? { emissive: def.glowColor, emissiveIntensity: 0.45 } : {}),
      });
      const bell = new THREE.Mesh(
        new THREE.SphereGeometry(0.165, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        bellMat,
      );
      bell.scale.set(1.06, 0.88, 1.06);
      bell.position.y = 0.04;
      g.add(bell);

      const core = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), finMat);
      core.scale.set(1.0, 0.72, 1.0);
      core.position.y = 0.055;
      g.add(core);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.016, 7, 22), finMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.015;
      g.add(rim);

      for (let t = 0; t < 8; t++) {
        const ang = (t / 8) * Math.PI * 2;
        const rad = t % 2 === 0 ? 0.11 : 0.055;
        const cx = Math.cos(ang) * rad;
        const cz = Math.sin(ang) * rad;
        const len = t % 2 === 0 ? 0.24 : 0.30;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(cx, 0.01, cz),
          new THREE.Vector3(cx * 1.18, -len * 0.48, cz * 1.18),
          new THREE.Vector3(cx * 0.76, -len, cz * 0.76),
        ]);
        const arm = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 10, t % 2 === 0 ? 0.011 : 0.016, 6, false),
          t % 2 === 0 ? bellyMat : finMat,
        );
        g.add(arm);
      }
      addEyes(0.056, 0.076, 0.142, 0.022, 0.22);
      break;
    }

    case 'cuttlefish': {
      // Plump striped oval cuttlefish mantle + wavy undulating side-skirt fin
      const mantle = buildTwoToneTorsoMesh(
        [
          [0.001, -0.22],
          [0.075, -0.19],
          [0.125, -0.07],
          [0.132, 0.06],
          [0.088, 0.14],
          [0.001, 0.155],
        ],
        1.05,
        0.72,
        1.0,
        def.bodyColor,
        def.bellyColor,
        -0.018,
        22,
        def.glowColor,
      );
      g.add(mantle);

      // Zebra stripes across dorsal mantle
      for (const sz of [-0.11, -0.04, 0.03, 0.09]) {
        const stripe = new THREE.Mesh(
          new THREE.TorusGeometry(0.086 - Math.abs(sz) * 0.2, 0.011, 6, 16, Math.PI * 0.9),
          accentMat,
        );
        stripe.scale.set(1.06, 0.74, 1);
        stripe.rotation.z = -Math.PI * 0.45;
        stripe.position.set(0, 0.02, sz);
        g.add(stripe);
      }

      // Wavy continuous side-skirt fin ribbon
      const skirt = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.016, 6, 26),
        finMat,
      );
      skirt.rotation.x = Math.PI / 2;
      skirt.scale.set(1.12, 1.38, 0.42);
      skirt.position.set(0, 0.0, -0.03);
      g.add(skirt);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 8), bodyMat);
      head.scale.set(1.02, 0.76, 0.92);
      head.position.set(0, 0.0, 0.165);
      g.add(head);

      // Plump short arms + 2 longer feeding tentacles
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const isLong = i === 1 || i === 4;
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(a) * 0.04, Math.sin(a) * 0.03, 0.19),
          new THREE.Vector3(Math.cos(a) * 0.06, Math.sin(a) * 0.04, isLong ? 0.34 : 0.27),
        ]);
        g.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(armCurve, 8, isLong ? 0.011 : 0.015, 6, false),
            i % 2 === 0 ? finMat : bodyMat,
          ),
        );
      }
      addEyes(0.072, 0.022, 0.165, 0.024, 0.34);
      break;
    }

    case 'puffer': {
      const pufferGeo = new THREE.SphereGeometry(0.158, 22, 16);
      pufferGeo.scale(1.04, 0.96, 1.08);
      pufferGeo.computeVertexNormals();
      const pPos = pufferGeo.attributes.position as THREE.BufferAttribute;
      const pCols = new Float32Array(pPos.count * 3);
      _topCol.set(def.bodyColor);
      _bellyCol.set(def.bellyColor);
      for (let i = 0; i < pPos.count; i++) {
        const t = THREE.MathUtils.clamp((pPos.getY(i) + 0.04) / 0.04, 0, 1);
        _mixCol.copy(_bellyCol).lerp(_topCol, t * t * (3 - 2 * t));
        pCols[i * 3] = _mixCol.r;
        pCols[i * 3 + 1] = _mixCol.g;
        pCols[i * 3 + 2] = _mixCol.b;
      }
      pufferGeo.setAttribute('color', new THREE.BufferAttribute(pCols, 3));
      const body = new THREE.Mesh(
        pufferGeo,
        createToonMaterial('#FFFFFF', { vertexColors: true }),
      );
      g.add(body);

      // Cute pursed O-shaped puffer mouth
      const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.009, 7, 14), lipMat);
      mouth.position.set(0, -0.008, 0.17);
      g.add(mouth);

      // Radial defensive spines over body
      const spineDirs: [number, number, number][] = [
        [0, 1, 0],
        [0.68, 0.72, 0.15],
        [-0.68, 0.72, 0.15],
        [0.95, 0.18, 0.1],
        [-0.95, 0.18, 0.1],
        [0.75, -0.32, 0.25],
        [-0.75, -0.32, 0.25],
        [0.58, 0.45, -0.62],
        [-0.58, 0.45, -0.62],
        [0, 0.68, -0.68],
        [0.45, -0.5, -0.62],
        [-0.45, -0.5, -0.62],
      ];
      for (const [sx, sy, sz] of spineDirs) {
        const len = Math.hypot(sx, sy, sz) || 1;
        const nx = sx / len;
        const ny = sy / len;
        const nz = sz / len;
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.056, 6), accentMat);
        spine.position.set(nx * 0.162, ny * 0.154, nz * 0.168);
        spine.lookAt(nx * 0.6, ny * 0.6, nz * 0.6);
        spine.rotateX(Math.PI * 0.5);
        g.add(spine);
      }

      // Dorsal spots
      for (const [sx, sy, sz] of [
        [0.06, 0.135, 0.04],
        [-0.06, 0.135, 0.04],
        [0, 0.145, -0.05],
      ] as [number, number, number][]) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), accentMat);
        spot.scale.set(1, 0.45, 1);
        spot.position.set(sx, sy, sz);
        g.add(spot);
      }

      // Fan pectoral fins + round paddle tail
      const finShape = new THREE.Shape();
      finShape.moveTo(0, 0);
      finShape.quadraticCurveTo(0.068, 0.045, 0.075, 0.0);
      finShape.quadraticCurveTo(0.068, -0.045, 0, 0);
      const pFinGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.012, bevelEnabled: false });
      pFinGeo.translate(0, 0, -0.006);

      for (const side of [-1, 1]) {
        const pFin = new THREE.Mesh(pFinGeo, finMat);
        pFin.position.set(side * 0.158, -0.012, 0.01);
        pFin.rotation.y = side * -0.95;
        if (side < 0) pFin.scale.x = -1;
        g.add(pFin);
      }

      const tailShape = new THREE.Shape();
      tailShape.moveTo(0, 0.018);
      tailShape.quadraticCurveTo(0.095, 0.068, 0.115, 0);
      tailShape.quadraticCurveTo(0.095, -0.068, 0, -0.018);
      tailShape.closePath();
      const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 1 });
      tailGeo.translate(0, 0, -0.007);
      tailGeo.rotateY(Math.PI / 2);
      const tail = new THREE.Mesh(tailGeo, finMat);
      tail.position.set(0, 0, -0.155);
      g.add(tail);

      addEyes(0.076, 0.044, 0.135, 0.03, 0.28);
      break;
    }

    case 'catfish': {
      // Broad streamlined catfish watertight two-tone Lathe torso
      const torso = buildTwoToneTorsoMesh(
        [
          [0.001, -0.295],
          [0.028, -0.29],
          [0.056, -0.23],
          [0.105, -0.13],
          [0.142, 0.0],
          [0.145, 0.13],
          [0.092, 0.23],
          [0.001, 0.27],
        ],
        0.95,
        0.78,
        1.0,
        def.bodyColor,
        def.bellyColor,
        -0.018,
        24,
        def.glowColor,
      );
      g.add(torso);

      // Wide catfish smiling mouth rim
      const mouth = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.011, 6, 14, Math.PI * 0.9),
        lipMat,
      );
      mouth.rotation.x = Math.PI * 0.56;
      mouth.rotation.z = Math.PI;
      mouth.position.set(0, -0.022, 0.215);
      g.add(mouth);

      // Sculpted dorsal + small adipose fin + notched caudal tail
      const dorsalShape = new THREE.Shape();
      dorsalShape.moveTo(0.05, 0);
      dorsalShape.quadraticCurveTo(0.03, 0.125, -0.055, 0.105);
      dorsalShape.lineTo(-0.075, 0);
      dorsalShape.closePath();
      const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 1 });
      dorsalGeo.translate(0, 0, -0.008);
      dorsalGeo.rotateY(-Math.PI / 2);
      const dorsal = new THREE.Mesh(dorsalGeo, finMat);
      dorsal.position.set(0, 0.102, 0.03);
      g.add(dorsal);

      const adipose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), finMat);
      adipose.scale.set(0.4, 0.9, 1.5);
      adipose.position.set(0, 0.072, -0.175);
      g.add(adipose);

      const tailShape = new THREE.Shape();
      tailShape.moveTo(0, 0.024);
      tailShape.quadraticCurveTo(-0.12, 0.115, -0.155, 0.095);
      tailShape.quadraticCurveTo(-0.1, 0, -0.155, -0.095);
      tailShape.quadraticCurveTo(-0.12, -0.115, 0, -0.024);
      tailShape.closePath();
      const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 1 });
      tailGeo.translate(0, 0, -0.0075);
      tailGeo.rotateY(-Math.PI / 2);
      const tail = new THREE.Mesh(tailGeo, finMat);
      tail.position.set(0, 0, -0.27);
      g.add(tail);

      // Long flowing curved TubeGeometry whiskers (2 pairs!) + pectoral fins
      for (const side of [-1, 1]) {
        const wLong = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.085, -0.015, 0.22),
          new THREE.Vector3(side * 0.175, -0.022, 0.235),
          new THREE.Vector3(side * 0.235, -0.048, 0.17),
        ]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(wLong, 12, 0.0075, 6, false), accentMat));

        const wShort = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.06, -0.032, 0.24),
          new THREE.Vector3(side * 0.11, -0.062, 0.265),
          new THREE.Vector3(side * 0.145, -0.078, 0.235),
        ]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(wShort, 10, 0.0055, 6, false), accentMat));

        const pFin = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), finMat);
        pFin.scale.set(0.32, 0.65, 1.32);
        pFin.position.set(side * 0.135, -0.028, 0.08);
        pFin.rotation.y = side * -0.5;
        pFin.rotation.z = side * 0.3;
        g.add(pFin);
      }
      addEyes(0.082, 0.046, 0.18, 0.025, 0.22);
      g.scale.setScalar(1.36);
      break;
    }

    case 'moonfish': {
      // Sculpted tall discoid Sunfish / Moonfish with clean two-tone vertex colors
      const disc = buildTwoToneTorsoMesh(
        [
          [0.001, -0.195],
          [0.068, -0.17],
          [0.138, -0.09],
          [0.168, 0.0],
          [0.145, 0.08],
          [0.065, 0.17],
          [0.001, 0.20],
        ],
        0.46,
        1.32,
        1.08,
        def.bodyColor,
        def.bellyColor,
        -0.032,
        24,
      );
      g.add(disc);

      // Golden solar rings proud on both outer flanks
      for (const side of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.01, 8, 18), accentMat);
        ring.rotation.y = Math.PI / 2;
        ring.scale.set(1, 1, 0.45);
        ring.position.set(side * 0.078, 0.02, 0.01);
        g.add(ring);
      }

      // Tall sculpted dorsal & ventral blade wings
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0.045, 0);
      wingShape.quadraticCurveTo(0.01, 0.21, -0.045, 0.23);
      wingShape.quadraticCurveTo(-0.075, 0.11, -0.065, 0);
      wingShape.closePath();
      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.004,
        bevelSegments: 2,
      });
      wingGeo.translate(0, 0, -0.009);
      wingGeo.rotateY(-Math.PI / 2);

      const topWing = new THREE.Mesh(wingGeo, finMat);
      topWing.position.set(0, 0.18, -0.04);
      const botWing = new THREE.Mesh(wingGeo.clone(), finMat);
      botWing.scale.y = -1;
      botWing.position.set(0, -0.175, -0.045);
      g.add(topWing, botWing);

      // Ruffled scalloped clavus tail rim
      for (let i = -2; i <= 2; i++) {
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), finMat);
        lobe.scale.set(0.32, 0.85, 1.35);
        lobe.position.set(0, i * 0.052, -0.195 + Math.abs(i) * 0.012);
        g.add(lobe);
      }

      // Pectoral side fins + cute small O-mouth
      for (const side of [-1, 1]) {
        const pFin = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), accentMat);
        pFin.scale.set(0.28, 0.72, 1.12);
        pFin.position.set(side * 0.076, -0.015, 0.05);
        pFin.rotation.y = side * -0.45;
        g.add(pFin);
      }
      const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.008, 6, 12), lipMat);
      mouth.position.set(0, 0.0, 0.21);
      g.add(mouth);

      addEyes(0.062, 0.042, 0.115, 0.028, 0.24);
      g.scale.setScalar(1.42);
      break;
    }

    case 'dolphin': {
      // Sculpted streamlined Pink Dolphin ("Cá Heo Hồng") — watertight two-tone Lathe body
      const torso = buildTwoToneTorsoMesh(
        [
          [0.001, -0.385],
          [0.026, -0.38],
          [0.042, -0.32],
          [0.078, -0.22],
          [0.125, -0.11],
          [0.152, 0.0],
          [0.145, 0.10],
          [0.105, 0.19], // Rounded forehead melon
          [0.042, 0.25], // Rostrum base
          [0.034, 0.30], // Rostrum beak
          [0.001, 0.34], // Snout tip
        ],
        0.84,
        0.92,
        1.0,
        def.bodyColor,
        def.bellyColor,
        -0.026,
        24,
      );
      g.add(torso);

      // Gentle smile crease under melon
      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.038, 0.006, 6, 12, Math.PI * 0.85),
        finMat,
      );
      smile.rotation.x = Math.PI * 0.52;
      smile.rotation.z = Math.PI;
      smile.position.set(0, -0.018, 0.275);
      g.add(smile);

      // Curved falcate dorsal fin
      const dorsalShape = new THREE.Shape();
      dorsalShape.moveTo(0.065, 0);
      dorsalShape.quadraticCurveTo(0.015, 0.145, -0.075, 0.155);
      dorsalShape.quadraticCurveTo(-0.045, 0.065, -0.055, 0);
      dorsalShape.closePath();
      const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 2,
      });
      dorsalGeo.translate(0, 0, -0.011);
      dorsalGeo.rotateY(-Math.PI / 2);
      const dorsal = new THREE.Mesh(dorsalGeo, finMat);
      dorsal.position.set(0, 0.125, -0.02);
      g.add(dorsal);

      // Horizontal crescent dolphin tail flukes
      const flukeShape = new THREE.Shape();
      flukeShape.moveTo(0.022, 0.02);
      flukeShape.quadraticCurveTo(0.14, 0.01, 0.185, -0.085);
      flukeShape.quadraticCurveTo(0.075, -0.055, 0, -0.035);
      flukeShape.quadraticCurveTo(-0.075, -0.055, -0.185, -0.085);
      flukeShape.quadraticCurveTo(-0.14, 0.01, -0.022, 0.02);
      flukeShape.closePath();
      const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 2,
      });
      flukeGeo.translate(0, 0, -0.008);
      flukeGeo.rotateX(Math.PI / 2);
      const flukes = new THREE.Mesh(flukeGeo, finMat);
      flukes.position.set(0, -0.008, -0.37);
      g.add(flukes);

      // Swept pectoral flippers + rosy cheek blush
      const flipShape = new THREE.Shape();
      flipShape.moveTo(0, 0.03);
      flipShape.quadraticCurveTo(0.115, 0.01, 0.155, -0.085);
      flipShape.quadraticCurveTo(0.065, -0.075, 0, -0.025);
      flipShape.closePath();
      const flipGeo = new THREE.ExtrudeGeometry(flipShape, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.004,
        bevelSegments: 2,
      });
      flipGeo.translate(0, 0, -0.008);
      flipGeo.rotateX(Math.PI / 2);

      for (const side of [-1, 1]) {
        const flip = new THREE.Mesh(flipGeo, finMat);
        flip.position.set(side * 0.102, -0.045, 0.085);
        flip.rotation.z = side * -0.46;
        if (side < 0) flip.scale.x = -1;
        g.add(flip);

        const blush = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), accentMat);
        blush.scale.set(0.55, 0.72, 1.15);
        blush.position.set(side * 0.102, 0.005, 0.175);
        g.add(blush);
      }

      addEyes(0.094, 0.042, 0.19, 0.026, 0.28);
      g.scale.setScalar(1.52);
      break;
    }

    default: {
      // Carp, Goldfish, Clownfish & Koi — sculpted Lathe bodies, beveled fins, gill plates & distinctive markings!
      const isGoldfish = def.bodyKind === 'goldfish';
      const isClown = def.bodyKind === 'clownfish';
      const isKoi = def.bodyKind === 'koi';
      const isCarp = def.bodyKind === 'carp';

      const body = buildTwoToneTorsoMesh(
        isGoldfish
          ? [
              [0.001, -0.18],
              [0.044, -0.175],
              [0.104, -0.09],
              [0.138, 0.0],
              [0.125, 0.08],
              [0.068, 0.15],
              [0.001, 0.185],
            ]
          : [
              [0.001, -0.24],
              [0.026, -0.235],
              [0.048, -0.20],
              [0.094, -0.10],
              [0.122, 0.01],
              [0.114, 0.105],
              [0.064, 0.195],
              [0.001, 0.235],
            ],
        isGoldfish ? 0.92 : 0.74,
        isGoldfish ? 1.05 : 0.96,
        1.0,
        def.bodyColor,
        def.bellyColor,
        isGoldfish ? -0.022 : -0.018,
        24,
        def.glowColor,
      );
      g.add(body);

      // Cute pursed fish lips at snout
      const snoutZ = isGoldfish ? 0.182 : 0.232;
      const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0085, 7, 14), lipMat);
      mouth.position.set(0, -0.006, snoutZ);
      g.add(mouth);

      // Gill covers hugging cleanly outside cheeks
      addGillCovers(isGoldfish ? 0.104 : 0.08, 0.005, isGoldfish ? 0.085 : 0.112, 0.046);

      // Species-distinct markings
      if (isClown) {
        for (const [sz, rBand] of [
          [0.085, 0.102],
          [-0.015, 0.12],
          [-0.13, 0.082],
        ] as [number, number][]) {
          const whiteBand = new THREE.Mesh(
            new THREE.TorusGeometry(rBand, 0.016, 8, 22),
            bellyMat,
          );
          whiteBand.scale.set(0.76, 0.98, 0.85);
          whiteBand.position.set(0, 0, sz);
          const darkOutline = new THREE.Mesh(
            new THREE.TorusGeometry(rBand - 0.001, 0.022, 7, 22),
            accentMat,
          );
          darkOutline.scale.set(0.75, 0.97, 0.56);
          darkOutline.position.set(0, 0, sz);
          g.add(darkOutline, whiteBand);
        }
      } else if (isKoi) {
        // Kohaku / Sanke red-orange & dark ink dorsal patches + koi cheek barbels
        const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), accentMat);
        p1.scale.set(0.95, 0.52, 1.28);
        p1.position.set(0.02, 0.085, 0.075);
        const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), finMat);
        p2.scale.set(0.95, 0.52, 1.32);
        p2.position.set(-0.024, 0.078, -0.065);
        const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), pupilMat);
        p3.scale.set(0.9, 0.48, 1.15);
        p3.position.set(0.036, 0.066, -0.01);
        g.add(p1, p2, p3);

        for (const side of [-1, 1]) {
          const barbel = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.032, 3, 5), finMat);
          barbel.position.set(side * 0.034, -0.028, 0.215);
          barbel.rotation.z = side * 0.72;
          barbel.rotation.x = 0.45;
          g.add(barbel);
        }
      } else if (isCarp) {
        // Subtle overlapping flank chevron scale bands + cute carp barbels
        for (const sz of [0.02, -0.045, -0.11]) {
          const scaleBand = new THREE.Mesh(
            new THREE.TorusGeometry(0.086 - Math.abs(sz) * 0.14, 0.0085, 5, 16, Math.PI * 1.1),
            bellyMat,
          );
          scaleBand.scale.set(0.75, 0.94, 1.0);
          scaleBand.rotation.z = -Math.PI * 0.55;
          scaleBand.position.set(0, 0.01, sz);
          g.add(scaleBand);
        }
        for (const side of [-1, 1]) {
          const barbel = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.028, 3, 5), finMat);
          barbel.position.set(side * 0.032, -0.026, 0.215);
          barbel.rotation.z = side * 0.65;
          g.add(barbel);
        }
      }

      // Sculpted beveled dorsal fin
      const dorsalShape = new THREE.Shape();
      dorsalShape.moveTo(0.068, 0);
      dorsalShape.quadraticCurveTo(0.025, 0.115, -0.065, 0.105);
      dorsalShape.quadraticCurveTo(-0.085, 0.055, -0.092, 0);
      dorsalShape.closePath();
      const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.003,
        bevelSegments: 2,
      });
      dorsalGeo.translate(0, 0, -0.007);
      dorsalGeo.rotateY(-Math.PI / 2);
      const dorsal = new THREE.Mesh(dorsalGeo, finMat);
      dorsal.position.set(0, isGoldfish ? 0.128 : 0.105, -0.01);
      g.add(dorsal);

      // Sculpted caudal tail fin (double-veil flowing lobes for goldfish, forked crescent for carp/clown/koi)
      if (isGoldfish) {
        const veilShape = new THREE.Shape();
        veilShape.moveTo(0, 0.02);
        veilShape.quadraticCurveTo(-0.12, 0.14, -0.195, 0.11);
        veilShape.quadraticCurveTo(-0.135, 0.015, -0.165, -0.065);
        veilShape.quadraticCurveTo(-0.09, -0.12, 0, -0.02);
        veilShape.closePath();
        const veilGeo = new THREE.ExtrudeGeometry(veilShape, {
          depth: 0.01,
          bevelEnabled: true,
          bevelThickness: 0.003,
          bevelSize: 0.003,
          bevelSegments: 1,
        });
        veilGeo.translate(0, 0, -0.005);
        veilGeo.rotateY(-Math.PI / 2);
        for (const side of [-1, 1]) {
          const lobe = new THREE.Mesh(veilGeo, finMat);
          lobe.position.set(side * 0.012, 0, -0.17);
          lobe.rotation.y = side * 0.24;
          g.add(lobe);
        }
      } else {
        const tailShape = new THREE.Shape();
        tailShape.moveTo(0, 0.022);
        tailShape.quadraticCurveTo(-0.095, 0.125, -0.15, 0.115);
        tailShape.quadraticCurveTo(-0.095, 0.0, -0.15, -0.115);
        tailShape.quadraticCurveTo(-0.095, -0.125, 0, -0.022);
        tailShape.closePath();
        const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
          depth: 0.015,
          bevelEnabled: true,
          bevelThickness: 0.004,
          bevelSize: 0.003,
          bevelSegments: 2,
        });
        tailGeo.translate(0, 0, -0.0075);
        tailGeo.rotateY(-Math.PI / 2);
        const tail = new THREE.Mesh(tailGeo, finMat);
        tail.position.set(0, 0, -0.22);
        g.add(tail);
      }

      // Sculpted pectoral & pelvic fins
      const pecShape = new THREE.Shape();
      pecShape.moveTo(0, 0.025);
      pecShape.quadraticCurveTo(0.082, 0.015, 0.095, -0.055);
      pecShape.quadraticCurveTo(0.042, -0.052, 0, -0.02);
      pecShape.closePath();
      const pecGeo = new THREE.ExtrudeGeometry(pecShape, {
        depth: 0.011,
        bevelEnabled: false,
      });
      pecGeo.translate(0, 0, -0.0055);
      pecGeo.rotateX(Math.PI / 2);

      for (const side of [-1, 1]) {
        const pFin = new THREE.Mesh(pecGeo, finMat);
        pFin.position.set(side * (isGoldfish ? 0.105 : 0.078), -0.026, 0.045);
        pFin.rotation.z = side * -0.45;
        if (side < 0) pFin.scale.x = -1;
        g.add(pFin);
      }

      // Small ventral/anal fin
      const analFin = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 5), finMat);
      analFin.scale.set(0.32, 1, 1.2);
      analFin.rotation.x = Math.PI + 0.45;
      analFin.position.set(0, -0.092, -0.095);
      g.add(analFin);

      addEyes(isGoldfish ? 0.074 : 0.066, 0.036, isGoldfish ? 0.118 : 0.148, 0.027, 0.25);
      break;
    }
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
    new THREE.Vector2(0.001, -0.38),
    new THREE.Vector2(hoopRadius * 0.36, -0.34),
    new THREE.Vector2(hoopRadius * 0.72, -0.22),
    new THREE.Vector2(hoopRadius * 0.92, -0.09),
    new THREE.Vector2(hoopRadius * 0.96, 0.0),
  ];
  const bagGeo = new THREE.LatheGeometry(bagPts, 20);
  const bag = new THREE.Mesh(bagGeo, bagMat);
  // Slight organic droop toward rear (-Z)
  bag.rotation.x = 0.16;
  headGroup.add(bag);

  g.add(headGroup);
  return g;
}

export interface TongsRigResult {
  group: THREE.Group;
  armLeft: THREE.Group;
  armRight: THREE.Group;
  setOpenAmount: (openAmount: number) => void;
}

/**
 * Builds giant two-handed scissor-tongs ("Kẹp giống kéo nhưng to") anchored between both hands (0,0,0),
 * pivot rivet at z = +0.24, extending to z = +0.86 with serrated brass-tipped jaws.
 */
export function buildTongsMesh(): TongsRigResult {
  const g = new THREE.Group();

  const steelMat = createToonMaterial('#E2E8F0');
  const steelDarkMat = createToonMaterial('#94A3B8');
  const brassMat = createToonMaterial('#F59E0B');
  const gripWoodMat = createToonMaterial('#C68B56');
  const rubberMat = createToonMaterial('#EA580C');

  // Center scissor hinge rivet at (0, 0, 0.24)
  const hingePosZ = 0.24;
  const rivet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.056, 14),
    brassMat,
  );
  rivet.position.set(0, 0, hingePosZ);
  g.add(rivet);

  const rivetCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 10, 8),
    steelDarkMat,
  );
  rivetCap.scale.set(1, 0.45, 1);
  rivetCap.position.set(0, 0.028, hingePosZ);
  g.add(rivetCap);

  const buildCrossedArm = (side: 1 | -1): THREE.Group => {
    // side = 1: handle sits on -X (character right hand), blade crosses to +X
    // side = -1: handle sits on +X (character left hand), blade crosses to -X
    const pivot = new THREE.Group();
    pivot.position.set(0, side * 0.011, hingePosZ);

    // Handle shaft from pivot back to twin finger loop
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-side * 0.072, 0, -0.14),
      new THREE.Vector3(-side * 0.125, 0, -0.27),
    ]);
    const handleShaft = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 12, 0.021, 8, false),
      gripWoodMat,
    );
    pivot.add(handleShaft);

    // Grippable finger-loop ring at end of scissor handle
    const loopRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.017, 10, 18),
      rubberMat,
    );
    loopRing.rotation.x = Math.PI / 2;
    loopRing.position.set(-side * 0.145, 0, -0.325);
    pivot.add(loopRing);

    // Flat metallic scissor blade extending forward along +Z and curving slightly inward at claw tip
    const bladeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.048, 0, 0.21),
      new THREE.Vector3(side * 0.068, 0, 0.42),
      new THREE.Vector3(side * 0.024, 0, 0.59),
    ]);
    const bladeShaft = new THREE.Mesh(
      new THREE.TubeGeometry(bladeCurve, 16, 0.018, 8, false),
      steelMat,
    );
    bladeShaft.scale.set(1.25, 0.62, 1);
    pivot.add(bladeShaft);

    // Cupped serrated pincer tip pad at jaw end for grabbing crabs, shells & coral
    const clawTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 12, 8),
      brassMat,
    );
    clawTip.scale.set(0.85, 0.65, 1.55);
    clawTip.position.set(side * 0.018, 0, 0.61);
    clawTip.rotation.y = -side * 0.28;
    pivot.add(clawTip);

    // Inner grip serrations along front jaw
    for (let i = 0; i < 3; i++) {
      const tooth = new THREE.Mesh(
        new THREE.ConeGeometry(0.011, 0.024, 5),
        steelDarkMat,
      );
      tooth.rotation.z = side * (Math.PI / 2);
      tooth.position.set(side * (0.04 - i * 0.008), 0, 0.43 + i * 0.052);
      pivot.add(tooth);
    }

    return pivot;
  };

  const armLeft = buildCrossedArm(1);
  const armRight = buildCrossedArm(-1);
  g.add(armLeft, armRight);

  const setOpenAmount = (openAmount: number) => {
    const t = THREE.MathUtils.clamp(openAmount, 0, 1);
    const angle = 0.02 + t * 0.42;
    armLeft.rotation.y = angle;
    armRight.rotation.y = -angle;
  };
  setOpenAmount(0.28);

  return {
    group: g,
    armLeft,
    armRight,
    setOpenAmount,
  };
}
