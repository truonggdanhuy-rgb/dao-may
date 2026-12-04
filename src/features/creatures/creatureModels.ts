import * as THREE from 'three';
import { createToonMaterial } from '../../engine/materials';
import { CreatureStageIndex } from './creatureCatalog';

export interface CreatureModelHandle {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headPivot: THREE.Group;
  neckPivot: THREE.Group;
  wingLeftPivot: THREE.Group;
  wingRightPivot: THREE.Group;
  armLeftPivot: THREE.Group;
  armRightPivot: THREE.Group;
  legLeftPivot: THREE.Group;
  legRightPivot: THREE.Group;
  tailBasePivot: THREE.Group;
  tailMidPivot: THREE.Group;
  flameGroup: THREE.Group;
  eggPivot: THREE.Group;
  stage: CreatureStageIndex;
}

function makeEmptyHandle(stage: CreatureStageIndex): CreatureModelHandle {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headPivot = new THREE.Group();
  const neckPivot = new THREE.Group();
  const wingLeftPivot = new THREE.Group();
  const wingRightPivot = new THREE.Group();
  const armLeftPivot = new THREE.Group();
  const armRightPivot = new THREE.Group();
  const legLeftPivot = new THREE.Group();
  const legRightPivot = new THREE.Group();
  const tailBasePivot = new THREE.Group();
  const tailMidPivot = new THREE.Group();
  const flameGroup = new THREE.Group();
  const eggPivot = new THREE.Group();
  root.add(bodyGroup);
  return {
    root,
    bodyGroup,
    headPivot,
    neckPivot,
    wingLeftPivot,
    wingRightPivot,
    armLeftPivot,
    armRightPivot,
    legLeftPivot,
    legRightPivot,
    tailBasePivot,
    tailMidPivot,
    flameGroup,
    eggPivot,
    stage,
  };
}

const _tmpTangent = new THREE.Vector3();
const _tmpSide = new THREE.Vector3();
const _tmpUp = new THREE.Vector3();
const _tmpPos = new THREE.Vector3();
const _sideHint = new THREE.Vector3(1, 0, 0);
const _upHint = new THREE.Vector3(0, 1, 0);

/**
 * Generates a twist-free, WebGL1-safe smooth tapered spline tube.
 */
function buildTaperedSplineTubeGeometry(
  controlPoints: THREE.Vector3[],
  radiusAt: (t: number) => number,
  tubularSegments = 28,
  radialSegments = 12,
  ellipseScaleX = 1,
  ellipseScaleY = 1,
  closeEnd = true,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(controlPoints, false, 'centripetal', 0.5);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, _tmpPos);
    curve.getTangentAt(t, _tmpTangent).normalize();

    if (Math.abs(_tmpTangent.x) > 0.92) {
      _tmpSide.crossVectors(_tmpTangent, _upHint).normalize();
      _tmpUp.crossVectors(_tmpSide, _tmpTangent).normalize();
    } else {
      _tmpUp.crossVectors(_sideHint, _tmpTangent).normalize();
      _tmpSide.crossVectors(_tmpTangent, _tmpUp).normalize();
    }

    const r = Math.max(0.001, radiusAt(t));
    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta) * r * ellipseScaleX;
      const sinT = Math.sin(theta) * r * ellipseScaleY;

      positions.push(
        _tmpPos.x + _tmpSide.x * cosT + _tmpUp.x * sinT,
        _tmpPos.y + _tmpSide.y * cosT + _tmpUp.y * sinT,
        _tmpPos.z + _tmpSide.z * cosT + _tmpUp.z * sinT,
      );
      uvs.push(t, v);
    }
  }

  const ringStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (closeEnd) {
    curve.getPointAt(1, _tmpPos);
    const tipIdx = positions.length / 3;
    positions.push(_tmpPos.x, _tmpPos.y, _tmpPos.z);
    uvs.push(1, 0.5);
    const lastRingStart = tubularSegments * ringStride;
    for (let j = 0; j < radialSegments; j++) {
      indices.push(lastRingStart + j, tipIdx, lastRingStart + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved cream belly stripe hugging part of the spline circumference.
 */
function buildCurveBellyStripeGeometry(
  controlPoints: THREE.Vector3[],
  radiusAt: (t: number) => number,
  angleCenter: number,
  angleHalfSpan: number,
  radialOffset = 0.006,
  tubularSegments = 26,
  arcSegments = 8,
  ellipseScaleX = 1,
  ellipseScaleY = 1,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(controlPoints, false, 'centripetal', 0.5);
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, _tmpPos);
    curve.getTangentAt(t, _tmpTangent).normalize();

    _tmpUp.crossVectors(_sideHint, _tmpTangent).normalize();
    _tmpSide.crossVectors(_tmpTangent, _tmpUp).normalize();

    const r = Math.max(0.002, radiusAt(t) + radialOffset);
    for (let j = 0; j <= arcSegments; j++) {
      const frac = j / arcSegments;
      const theta = angleCenter - angleHalfSpan + frac * (angleHalfSpan * 2);
      const cosT = Math.cos(theta) * r * ellipseScaleX;
      const sinT = Math.sin(theta) * r * ellipseScaleY;
      positions.push(
        _tmpPos.x + _tmpSide.x * cosT + _tmpUp.x * sinT,
        _tmpPos.y + _tmpSide.y * cosT + _tmpUp.y * sinT,
        _tmpPos.z + _tmpSide.z * cosT + _tmpUp.z * sinT,
      );
    }
  }

  const ringStride = arcSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < arcSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Clean, crisp anime-style dragon eye matching CritterCharacterRig's MeshBasicMaterial polish.
 * Uses flattened oval discs so eyes sit flush against the skull without popping out or cel-banding.
 */
function addCrispDragonEyes(
  headPivot: THREE.Group,
  x: number,
  y: number,
  z: number,
  yawOffset: number,
  pitchOffset: number,
  eyeScale: number,
  irisColor: string,
  browSlant: number, // > 0 adds sharp angled brow ridge ("\ /")
  browColor?: string,
  upperLashColor = '#4A1F12',
) {
  const scleraMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const irisMat = new THREE.MeshBasicMaterial({ color: irisColor });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#181414' });
  const lashMat = new THREE.MeshBasicMaterial({ color: upperLashColor });
  const browMat = browColor ? createToonMaterial(browColor) : null;

  for (const side of [-1, 1] as const) {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(side * x, y, z);
    eyeGrp.rotation.set(pitchOffset, side * yawOffset, 0);

    // Sleek almond sclera nestled flush into the skull contour
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.034 * eyeScale, 18, 14),
      scleraMat,
    );
    sclera.scale.set(0.68, 1.08, 0.16);
    eyeGrp.add(sclera);

    // Iris shifted toward the inner/nose corner so white sclera shows cleanly on the outer corner
    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(0.025 * eyeScale, 16, 12),
      irisMat,
    );
    iris.scale.set(0.68, 1.06, 0.17);
    iris.position.set(-side * 0.0068 * eyeScale, -0.0015 * eyeScale, 0.0028 * eyeScale);
    eyeGrp.add(iris);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.0165 * eyeScale, 14, 10),
      pupilMat,
    );
    pupil.scale.set(0.64, 1.02, 0.18);
    pupil.position.set(-side * 0.0082 * eyeScale, -0.001 * eyeScale, 0.0046 * eyeScale);
    eyeGrp.add(pupil);

    const sparkle = new THREE.Mesh(
      new THREE.SphereGeometry(0.0075 * eyeScale, 10, 8),
      scleraMat,
    );
    sparkle.scale.set(0.95, 1.05, 0.22);
    sparkle.position.set(-side * 0.003 * eyeScale, 0.012 * eyeScale, 0.0068 * eyeScale);
    eyeGrp.add(sparkle);

    // Crisp upper eyelash rim so eyes look expressive and focused
    const upperLash = new THREE.Mesh(
      new THREE.TorusGeometry(0.025 * eyeScale, 0.0026 * eyeScale, 6, 14, Math.PI * 0.85),
      lashMat,
    );
    upperLash.scale.set(0.92, 1.32, 0.35);
    upperLash.position.set(0, 0.004 * eyeScale, 0.0042 * eyeScale);
    upperLash.rotation.z = Math.PI * 0.075 + side * -0.14;
    eyeGrp.add(upperLash);

    if (browSlant > 0 && browMat) {
      // Sleek tapered brow ridge slanted downward toward the snout ("\ /")
      const brow = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.011 * eyeScale, 0.044 * eyeScale, 6, 10),
        browMat,
      );
      brow.scale.set(1, 1, 0.68);
      brow.position.set(0, 0.03 * eyeScale, 0.0035 * eyeScale);
      brow.rotation.z = side * -(Math.PI * 0.5 - browSlant);
      eyeGrp.add(brow);
    }

    headPivot.add(eyeGrp);
  }
}

function createTailFlame(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const outerMat = createToonMaterial('#FF5A1F', {
    emissive: '#EA580C',
    emissiveIntensity: 0.65,
  });
  const innerMat = createToonMaterial('#FACC15', {
    emissive: '#FDE047',
    emissiveIntensity: 0.85,
  });

  const baseOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.068 * scale, 12, 10),
    outerMat,
  );
  baseOrb.position.y = 0.015 * scale;

  const outer = new THREE.Mesh(
    new THREE.ConeGeometry(0.072 * scale, 0.175 * scale, 10),
    outerMat,
  );
  outer.position.y = 0.078 * scale;

  const inner = new THREE.Mesh(
    new THREE.ConeGeometry(0.042 * scale, 0.115 * scale, 8),
    innerMat,
  );
  inner.position.set(0, 0.052 * scale, 0.01 * scale);

  const lickL = new THREE.Mesh(
    new THREE.ConeGeometry(0.032 * scale, 0.105 * scale, 8),
    outerMat,
  );
  lickL.position.set(0.032 * scale, 0.08 * scale, -0.01 * scale);
  lickL.rotation.z = -0.34;

  const lickR = new THREE.Mesh(
    new THREE.ConeGeometry(0.026 * scale, 0.085 * scale, 8),
    innerMat,
  );
  lickR.position.set(-0.026 * scale, 0.066 * scale, 0.008 * scale);
  lickR.rotation.z = 0.28;

  g.add(baseOrb, outer, inner, lickL, lickR);
  return g;
}

/**
 * Smoothly attached arms whose shoulder joints stay embedded inside the torso wall.
 */
function buildConnectedArm(
  pivot: THREE.Group,
  side: -1 | 1,
  shoulderPos: THREE.Vector3,
  elbowOffset: THREE.Vector3,
  handOffset: THREE.Vector3,
  rShoulder: number,
  rHand: number,
  primaryMat: THREE.Material,
  shadeMat: THREE.Material,
  clawMat: THREE.Material,
  clawRadius: number,
  clawLength: number,
) {
  pivot.position.copy(shoulderPos);

  const shoulderBall = new THREE.Mesh(
    new THREE.SphereGeometry(rShoulder * 1.12, 12, 10),
    primaryMat,
  );
  pivot.add(shoulderBall);

  const armPts = [
    new THREE.Vector3(side * -0.015, 0, -0.01),
    elbowOffset,
    handOffset,
  ];
  const armTube = new THREE.Mesh(
    buildTaperedSplineTubeGeometry(
      armPts,
      (t) => THREE.MathUtils.lerp(rShoulder, rHand, t),
      14,
      10,
      1,
      1,
      true,
    ),
    shadeMat,
  );
  pivot.add(armTube);

  const paw = new THREE.Mesh(
    new THREE.SphereGeometry(rHand * 1.18, 10, 8),
    primaryMat,
  );
  paw.scale.set(0.95, 0.85, 1.15);
  paw.position.copy(handOffset);
  pivot.add(paw);

  for (const c of [-1, 0, 1]) {
    const claw = new THREE.Mesh(
      new THREE.ConeGeometry(clawRadius, clawLength, 6),
      clawMat,
    );
    claw.position.set(
      handOffset.x + c * clawRadius * 1.35,
      handOffset.y - rHand * 0.28,
      handOffset.z + rHand * 1.12,
    );
    claw.rotation.x = Math.PI * 0.56;
    pivot.add(claw);
  }
}

/**
 * Builds the 4 states of Mùa 1: Rồng Poke matching the reference chart faithfully:
 * - Stage 0: Ornamental Sunset Dragon Egg
 * - Stage 1: Charmander — smooth Lathe pear body with built-in neck lift, cute round skull & soft snout, crisp almond eyes, happy smile
 * - Stage 2: Charmeleon — sleek athletic Lathe torso, clear neck, elongated capsule snout, rounded-tip horn crest, sharp hooded eyes
 * - Stage 3: Charizard — BIG (~3.1m) wide-hipped flying dragon mount, compact thick neck, crisp fierce head with dual horns & fangs,
 *            huge curved turquoise wings (~4.8m span), smooth S-tail, high clear saddle so rider sits ON TOP (zero sinking!)
 */
export function buildCreatureStageMesh(
  _creatureId: string,
  stage: CreatureStageIndex,
): CreatureModelHandle {
  const h = makeEmptyHandle(stage);

  // ---------------------------------------------------------------------------
  // STAGE 0: ORNAMENTAL DRAGON EGG
  // ---------------------------------------------------------------------------
  if (stage === 0) {
    h.eggPivot.position.set(0, 0, 0);
    h.bodyGroup.add(h.eggPivot);

    const nestMat = createToonMaterial('#D97706');
    const leafMat = createToonMaterial('#0D9488');
    const shellMat = createToonMaterial('#F97316');
    const shellWarmMat = createToonMaterial('#FDBA74');
    const creamBellyMat = createToonMaterial('#FEF3C7');
    const crestGoldMat = createToonMaterial('#FACC15', {
      emissive: '#EAB308',
      emissiveIntensity: 0.35,
    });
    const gemMat = createToonMaterial('#14B8A6', {
      emissive: '#2DD4BF',
      emissiveIntensity: 0.45,
    });

    const nestRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.042, 10, 22),
      nestMat,
    );
    nestRing.rotation.x = Math.PI / 2;
    nestRing.position.y = 0.055;
    h.eggPivot.add(nestRing);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.078, 10, 8),
        i % 2 === 0 ? leafMat : shellWarmMat,
      );
      petal.scale.set(1.1, 0.42, 0.72);
      petal.position.set(Math.cos(a) * 0.22, 0.068, Math.sin(a) * 0.22);
      petal.rotation.y = -a;
      petal.rotation.z = 0.34;
      h.eggPivot.add(petal);
    }

    const eggPts = [
      new THREE.Vector2(0.001, 0.03),
      new THREE.Vector2(0.135, 0.05),
      new THREE.Vector2(0.215, 0.145),
      new THREE.Vector2(0.23, 0.245),
      new THREE.Vector2(0.205, 0.365),
      new THREE.Vector2(0.148, 0.475),
      new THREE.Vector2(0.074, 0.555),
      new THREE.Vector2(0.001, 0.585),
    ];
    const eggGeo = new THREE.LatheGeometry(eggPts, 24);
    eggGeo.computeVertexNormals();
    const eggShell = new THREE.Mesh(eggGeo, shellMat);
    h.eggPivot.add(eggShell);

    const bellyPatch = new THREE.Mesh(
      new THREE.SphereGeometry(0.185, 16, 14),
      creamBellyMat,
    );
    bellyPatch.scale.set(0.88, 1.24, 0.42);
    bellyPatch.position.set(0, 0.245, 0.155);
    h.eggPivot.add(bellyPatch);

    const collarBelt = new THREE.Mesh(
      new THREE.TorusGeometry(0.226, 0.018, 8, 24),
      crestGoldMat,
    );
    collarBelt.rotation.x = Math.PI * 0.48;
    collarBelt.rotation.y = 0.18;
    collarBelt.position.set(0, 0.26, 0);
    h.eggPivot.add(collarBelt);

    for (const side of [-1, 1]) {
      const wingInlay = new THREE.Mesh(
        new THREE.ConeGeometry(0.068, 0.15, 4),
        gemMat,
      );
      wingInlay.scale.set(0.35, 1.0, 1.15);
      wingInlay.position.set(side * 0.195, 0.3, 0.02);
      wingInlay.rotation.set(-0.22, side * 0.22, side * -0.45);
      h.eggPivot.add(wingInlay);
    }

    const jewelFrame = new THREE.Mesh(
      new THREE.TorusGeometry(0.058, 0.013, 8, 16),
      crestGoldMat,
    );
    jewelFrame.position.set(0, 0.285, 0.228);
    const jewel = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.044, 0),
      gemMat,
    );
    jewel.scale.set(0.85, 1.18, 0.48);
    jewel.position.set(0, 0.285, 0.232);
    h.eggPivot.add(jewelFrame, jewel);

    const crownRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.013, 8, 16),
      crestGoldMat,
    );
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.set(0, 0.545, 0);
    h.eggPivot.add(crownRing);

    h.flameGroup.position.set(0, 0.56, 0);
    h.flameGroup.add(createTailFlame(0.68));
    h.eggPivot.add(h.flameGroup);

    return h;
  }

  // ---------------------------------------------------------------------------
  // STAGE 1: CHARMANDER (Warm Pastel Orange, Clear Neck, Cute Almond Eyes & Smile)
  // ---------------------------------------------------------------------------
  if (stage === 1) {
    const orangeMat = createToonMaterial('#F79454');
    const orangeShadeMat = createToonMaterial('#E87634');
    const creamMat = createToonMaterial('#FDECC0');
    const clawMat = createToonMaterial('#FFFDF7');
    const inkMat = new THREE.MeshBasicMaterial({ color: '#6E2814' });

    // Silky-smooth Lathe pear body with natural neck taper at top!
    const torsoPts1 = [
      new THREE.Vector2(0.001, 0.065),
      new THREE.Vector2(0.11, 0.085),
      new THREE.Vector2(0.148, 0.16),
      new THREE.Vector2(0.145, 0.24),
      new THREE.Vector2(0.118, 0.32),
      new THREE.Vector2(0.078, 0.39),
      new THREE.Vector2(0.064, 0.435),
      new THREE.Vector2(0.001, 0.45),
    ];
    const torsoGeo1 = new THREE.LatheGeometry(torsoPts1, 26);
    torsoGeo1.computeVertexNormals();
    const torso1 = new THREE.Mesh(torsoGeo1, orangeMat);
    torso1.scale.set(1.0, 1.0, 0.96);
    h.bodyGroup.add(torso1);

    // Smooth oval cream belly patch nestled cleanly into torso front
    const belly1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 22, 16),
      creamMat,
    );
    belly1.scale.set(0.88, 1.15, 0.46);
    belly1.position.set(0, 0.215, 0.094);
    h.bodyGroup.add(belly1);

    // Head sitting proudly above neck collar (y = 0.492)
    h.headPivot.position.set(0, 0.492, 0.025);
    h.bodyGroup.add(h.headPivot);

    const cranium1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.124, 24, 18),
      orangeMat,
    );
    cranium1.scale.set(0.96, 0.94, 1.02);
    h.headPivot.add(cranium1);

    // Smooth blended cheeks + rounded dragon muzzle (NOT a narrow pig snout!)
    const muzzleCheek1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.094, 20, 14),
      orangeMat,
    );
    muzzleCheek1.scale.set(1.06, 0.62, 1.06);
    muzzleCheek1.position.set(0, -0.036, 0.046);
    h.headPivot.add(muzzleCheek1);

    const snoutTip1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 18, 14),
      orangeMat,
    );
    snoutTip1.scale.set(0.95, 0.62, 1.02);
    snoutTip1.position.set(0, -0.022, 0.072);
    h.headPivot.add(snoutTip1);

    const chin1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.064, 16, 12),
      orangeMat,
    );
    chin1.scale.set(0.94, 0.44, 1.02);
    chin1.position.set(0, -0.056, 0.068);
    h.headPivot.add(chin1);

    // Clean happy smile tube hugging the exact front muzzle curve (zero floating!)
    const smilePts1 = [
      new THREE.Vector3(-0.048, -0.034, 0.133),
      new THREE.Vector3(-0.024, -0.046, 0.142),
      new THREE.Vector3(0, -0.05, 0.144),
      new THREE.Vector3(0.024, -0.046, 0.142),
      new THREE.Vector3(0.048, -0.034, 0.133),
    ];
    const smileMesh1 = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smilePts1), 16, 0.0034, 6, false),
      inkMat,
    );
    h.headPivot.add(smileMesh1);

    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(
        new THREE.SphereGeometry(0.0046, 6, 6),
        inkMat,
      );
      nostril.position.set(side * 0.015, -0.01, 0.141);
      h.headPivot.add(nostril);
    }

    // Flush adorable almond Charmander eyes nestled cleanly on cranium surface
    addCrispDragonEyes(h.headPivot, 0.056, 0.022, 0.11, 0.48, -0.14, 0.9, '#0E949E', 0, undefined, '#6E2814');

    // Cute chubby arms opening outward slightly like the reference illustration!
    for (const side of [-1, 1] as const) {
      const armPiv = side === -1 ? h.armRightPivot : h.armLeftPivot;
      buildConnectedArm(
        armPiv,
        side,
        new THREE.Vector3(side * 0.095, 0.34, 0.015),
        new THREE.Vector3(side * 0.056, -0.035, 0.022),
        new THREE.Vector3(side * 0.092, -0.072, 0.055),
        0.032,
        0.022,
        orangeMat,
        orangeShadeMat,
        clawMat,
        0.007,
        0.018,
      );
      h.bodyGroup.add(armPiv);
    }

    // Chubby hind legs & 3 claws anchored cleanly on y = 0
    for (const side of [-1, 1]) {
      const legPiv = side === -1 ? h.legRightPivot : h.legLeftPivot;
      legPiv.position.set(side * 0.09, 0.135, 0.005);
      const thigh = new THREE.Mesh(
        new THREE.SphereGeometry(0.066, 14, 12),
        orangeShadeMat,
      );
      thigh.scale.set(0.88, 1.06, 1.04);
      thigh.position.set(0, -0.04, 0);
      const foot = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 14, 10),
        orangeMat,
      );
      foot.scale.set(0.95, 0.54, 1.38);
      foot.position.set(0, -0.108, 0.028);
      legPiv.add(thigh, foot);
      for (const c of [-1, 0, 1]) {
        const claw = new THREE.Mesh(
          new THREE.ConeGeometry(0.01, 0.025, 6),
          clawMat,
        );
        claw.position.set(c * 0.02, -0.118, 0.092);
        claw.rotation.x = Math.PI * 0.5;
        legPiv.add(claw);
      }
      h.bodyGroup.add(legPiv);
    }

    // Smooth S-curved tail curling gracefully upward
    h.tailBasePivot.position.set(0, 0.13, -0.085);
    h.bodyGroup.add(h.tailBasePivot);
    const tailPts1 = [
      new THREE.Vector3(0, 0.01, 0.045),
      new THREE.Vector3(0, -0.035, -0.115),
      new THREE.Vector3(0, 0.01, -0.235),
      new THREE.Vector3(0, 0.145, -0.305),
      new THREE.Vector3(0, 0.305, -0.31),
    ];
    const tailRadius1 = (t: number) => THREE.MathUtils.lerp(0.064, 0.018, Math.pow(t, 0.85));
    const tailMesh1 = new THREE.Mesh(
      buildTaperedSplineTubeGeometry(tailPts1, tailRadius1, 24, 12),
      orangeMat,
    );
    const tailCream1 = new THREE.Mesh(
      buildCurveBellyStripeGeometry(tailPts1, tailRadius1, -Math.PI / 2, 0.85, 0.003, 20, 6),
      creamMat,
    );
    h.tailBasePivot.add(tailMesh1, tailCream1);

    h.tailMidPivot.position.set(0, 0.305, -0.31);
    h.tailBasePivot.add(h.tailMidPivot);
    h.flameGroup.position.set(0, 0, 0);
    h.flameGroup.add(createTailFlame(0.84));
    h.tailMidPivot.add(h.flameGroup);

    return h;
  }

  // ---------------------------------------------------------------------------
  // STAGE 2: CHARMELEON (Coral Crimson, Sleek Capsule Snout, Rounded Crest Horn, Fierce Eyes)
  // ---------------------------------------------------------------------------
  if (stage === 2) {
    const redMat = createToonMaterial('#F05248');
    const redDarkMat = createToonMaterial('#D93B32');
    const creamMat = createToonMaterial('#F8E8C4');
    const clawMat = createToonMaterial('#FFFDF7');
    const inkMat = new THREE.MeshBasicMaterial({ color: '#6E1E19' });

    const torsoPts2 = [
      new THREE.Vector2(0.001, 0.095),
      new THREE.Vector2(0.118, 0.12),
      new THREE.Vector2(0.156, 0.21),
      new THREE.Vector2(0.148, 0.32),
      new THREE.Vector2(0.122, 0.42),
      new THREE.Vector2(0.078, 0.49),
      new THREE.Vector2(0.068, 0.545),
      new THREE.Vector2(0.001, 0.56),
    ];
    const torsoGeo2 = new THREE.LatheGeometry(torsoPts2, 26);
    torsoGeo2.computeVertexNormals();
    const torso2 = new THREE.Mesh(torsoGeo2, redMat);
    torso2.scale.set(1.0, 1.0, 0.94);
    h.bodyGroup.add(torso2);

    const belly2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.124, 22, 16),
      creamMat,
    );
    belly2.scale.set(0.84, 1.24, 0.46);
    belly2.position.set(0, 0.275, 0.096);
    h.bodyGroup.add(belly2);

    // Sleek reptilian head above clear neck
    h.headPivot.position.set(0, 0.6, 0.03);
    h.bodyGroup.add(h.headPivot);

    const cranium2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 22, 16),
      redMat,
    );
    cranium2.scale.set(0.88, 0.88, 1.12);
    h.headPivot.add(cranium2);

    // Tapered capsule snout + firm lower jaw matching Charmeleon profile!
    const snout2 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.058, 0.11, 8, 16),
      redMat,
    );
    snout2.rotation.x = Math.PI * 0.52;
    snout2.scale.set(1.02, 1.0, 0.78);
    snout2.position.set(0, -0.02, 0.122);
    h.headPivot.add(snout2);

    const jaw2 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.044, 0.09, 8, 14),
      redMat,
    );
    jaw2.rotation.x = Math.PI * 0.5;
    jaw2.scale.set(0.95, 1.0, 0.65);
    jaw2.position.set(0, -0.054, 0.105);
    h.headPivot.add(jaw2);

    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(
        new THREE.SphereGeometry(0.006, 6, 6),
        inkMat,
      );
      nostril.position.set(side * 0.02, -0.002, 0.228);
      h.headPivot.add(nostril);
    }

    // Signature thick rounded-tip backward crest horn (matching image_74b3ed15.png!)
    const hornPts2 = [
      new THREE.Vector3(0, 0.052, -0.035),
      new THREE.Vector3(0, 0.105, -0.14),
      new THREE.Vector3(0, 0.145, -0.235),
    ];
    const hornTube2 = new THREE.Mesh(
      buildTaperedSplineTubeGeometry(
        hornPts2,
        (t) => THREE.MathUtils.lerp(0.05, 0.02, t),
        14,
        10,
        1,
        1,
        false,
      ),
      redMat,
    );
    const hornCap2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 10, 8),
      redMat,
    );
    hornCap2.position.set(0, 0.145, -0.235);
    h.headPivot.add(hornTube2, hornCap2);

    // Crisp fierce Charmeleon eyes sitting flush on skull contour with slanted brow!
    addCrispDragonEyes(h.headPivot, 0.054, 0.022, 0.109, 0.56, -0.1, 0.82, '#0E949E', 0.4, '#D93B32', '#6E1E19');

    // Athletic arms with 3 sharp white claws
    for (const side of [-1, 1] as const) {
      const armPiv = side === -1 ? h.armRightPivot : h.armLeftPivot;
      buildConnectedArm(
        armPiv,
        side,
        new THREE.Vector3(side * 0.102, 0.42, 0.02),
        new THREE.Vector3(side * 0.065, -0.055, 0.025),
        new THREE.Vector3(side * 0.088, -0.115, 0.085),
        0.034,
        0.024,
        redMat,
        redDarkMat,
        clawMat,
        0.01,
        0.028,
      );
      h.bodyGroup.add(armPiv);
    }

    for (const side of [-1, 1]) {
      const legPiv = side === -1 ? h.legRightPivot : h.legLeftPivot;
      legPiv.position.set(side * 0.102, 0.165, 0.008);
      const thigh = new THREE.Mesh(
        new THREE.SphereGeometry(0.076, 14, 12),
        redDarkMat,
      );
      thigh.scale.set(0.86, 1.12, 1.05);
      thigh.position.set(0, -0.048, 0);
      const foot = new THREE.Mesh(
        new THREE.SphereGeometry(0.058, 14, 10),
        redMat,
      );
      foot.scale.set(0.95, 0.56, 1.42);
      foot.position.set(0, -0.135, 0.032);
      legPiv.add(thigh, foot);
      for (const c of [-1, 0, 1]) {
        const claw = new THREE.Mesh(
          new THREE.ConeGeometry(0.012, 0.036, 6),
          clawMat,
        );
        claw.position.set(c * 0.024, -0.148, 0.108);
        claw.rotation.x = Math.PI * 0.5;
        legPiv.add(claw);
      }
      h.bodyGroup.add(legPiv);
    }

    h.tailBasePivot.position.set(0, 0.17, -0.09);
    h.bodyGroup.add(h.tailBasePivot);
    const tailPts2 = [
      new THREE.Vector3(0, 0.01, 0.045),
      new THREE.Vector3(0, -0.055, -0.15),
      new THREE.Vector3(0, -0.01, -0.3),
      new THREE.Vector3(0, 0.15, -0.39),
      new THREE.Vector3(0, 0.33, -0.4),
    ];
    const tailRadius2 = (t: number) => THREE.MathUtils.lerp(0.072, 0.02, Math.pow(t, 0.85));
    const tailMesh2 = new THREE.Mesh(
      buildTaperedSplineTubeGeometry(tailPts2, tailRadius2, 26, 12),
      redMat,
    );
    const tailCream2 = new THREE.Mesh(
      buildCurveBellyStripeGeometry(tailPts2, tailRadius2, -Math.PI / 2, 0.85, 0.003, 20, 6),
      creamMat,
    );
    h.tailBasePivot.add(tailMesh2, tailCream2);

    h.tailMidPivot.position.set(0, 0.33, -0.4);
    h.tailBasePivot.add(h.tailMidPivot);
    h.flameGroup.position.set(0, 0, 0);
    h.flameGroup.add(createTailFlame(1.08));
    h.tailMidPivot.add(h.flameGroup);

    return h;
  }

  // ---------------------------------------------------------------------------
  // STAGE 3: CHARIZARD (Sleek Athletic Winged Dragon Mount, Bareback!)
  // ---------------------------------------------------------------------------
  const orangeMat = createToonMaterial('#F1883C');
  const orangeWarmMat = createToonMaterial('#E46E22');
  const creamMat = createToonMaterial('#F9E8BA');
  const wingTealMat = createToonMaterial('#068496', { side: THREE.DoubleSide });
  const clawMat = createToonMaterial('#FFFDF7');
  const inkMat = new THREE.MeshBasicMaterial({ color: '#7C2D12' });

  // 1. Sleek athletic pear torso tilted forward (~25 deg) — NOT fat!
  const torsoTiltGroup = new THREE.Group();
  torsoTiltGroup.position.set(0, 1.08, 0.02);
  torsoTiltGroup.rotation.x = 0.44;
  h.bodyGroup.add(torsoTiltGroup);

  const torsoPts3 = [
    new THREE.Vector2(0.001, -0.64),
    new THREE.Vector2(0.35, -0.54),
    new THREE.Vector2(0.46, -0.26),
    new THREE.Vector2(0.42, 0.02),
    new THREE.Vector2(0.35, 0.3),
    new THREE.Vector2(0.28, 0.5),
    new THREE.Vector2(0.21, 0.64),
    new THREE.Vector2(0.001, 0.68),
  ];
  const torsoGeo3 = new THREE.LatheGeometry(torsoPts3, 30);
  torsoGeo3.computeVertexNormals();
  const torsoMesh3 = new THREE.Mesh(torsoGeo3, orangeMat);
  torsoMesh3.scale.set(0.96, 1.0, 0.94);
  torsoTiltGroup.add(torsoMesh3);

  // Cream ventral belly shield contoured cleanly to the sleek torso
  const belly3 = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 24, 18),
    creamMat,
  );
  belly3.scale.set(0.86, 1.15, 0.5);
  belly3.position.set(0, -0.2, 0.25);
  torsoTiltGroup.add(belly3);

  const chestCream3 = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 20, 14),
    creamMat,
  );
  chestCream3.scale.set(0.84, 1.08, 0.54);
  chestCream3.position.set(0, 0.24, 0.23);
  torsoTiltGroup.add(chestCream3);

  // 2. Sturdy Proportional Charizard Neck rising clearly ahead of the leaning bareback rider
  h.neckPivot.position.set(0, 1.6, 0.35);
  h.bodyGroup.add(h.neckPivot);

  const neckPts3 = [
    new THREE.Vector3(0, -0.1, -0.08),
    new THREE.Vector3(0, 0.2, 0.2),
    new THREE.Vector3(0, 0.48, 0.38),
    new THREE.Vector3(0, 0.74, 0.46),
  ];
  const neckRadius3 = (t: number) =>
    THREE.MathUtils.lerp(0.21, 0.155, Math.pow(t, 0.72));

  const neckMesh3 = new THREE.Mesh(
    buildTaperedSplineTubeGeometry(neckPts3, neckRadius3, 22, 14, 0.96, 1.0, false),
    orangeMat,
  );
  const neckCream3 = new THREE.Mesh(
    buildCurveBellyStripeGeometry(neckPts3, neckRadius3, Math.PI / 2, 0.82, 0.006, 18, 8, 0.96, 1.0),
    creamMat,
  );
  h.neckPivot.add(neckMesh3, neckCream3);

  // 3. Charizard Head — sleek tapered snout, jaw, fangs, dual swept-back horns
  h.headPivot.position.set(0, 0.76, 0.49);
  h.neckPivot.add(h.headPivot);

  const cranium3 = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 24, 18),
    orangeMat,
  );
  cranium3.scale.set(0.92, 0.86, 1.12);
  h.headPivot.add(cranium3);

  const snout3 = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.112, 0.21, 10, 18),
    orangeMat,
  );
  snout3.rotation.x = Math.PI * 0.52;
  snout3.scale.set(1.02, 1.0, 0.72);
  snout3.position.set(0, -0.02, 0.23);
  h.headPivot.add(snout3);

  const jaw3 = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.09, 0.18, 8, 16),
    orangeMat,
  );
  jaw3.rotation.x = Math.PI * 0.5;
  jaw3.scale.set(0.95, 1.0, 0.62);
  jaw3.position.set(0, -0.085, 0.2);
  h.headPivot.add(jaw3);

  const chinCream3 = new THREE.Mesh(
    new THREE.SphereGeometry(0.104, 14, 10),
    creamMat,
  );
  chinCream3.scale.set(0.84, 0.34, 1.25);
  chinCream3.position.set(0, -0.11, 0.19);
  h.headPivot.add(chinCream3);

  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(
      new THREE.SphereGeometry(0.013, 8, 6),
      inkMat,
    );
    nostril.position.set(side * 0.042, 0.015, 0.415);
    h.headPivot.add(nostril);

    const fang = new THREE.Mesh(
      new THREE.ConeGeometry(0.017, 0.05, 6),
      clawMat,
    );
    fang.position.set(side * 0.082, -0.064, 0.32);
    fang.rotation.x = Math.PI;
    h.headPivot.add(fang);

    const hornPts3 = [
      new THREE.Vector3(side * 0.105, 0.095, -0.065),
      new THREE.Vector3(side * 0.148, 0.168, -0.23),
      new THREE.Vector3(side * 0.182, 0.222, -0.39),
    ];
    const hornTube3 = new THREE.Mesh(
      buildTaperedSplineTubeGeometry(
        hornPts3,
        (t) => THREE.MathUtils.lerp(0.055, 0.022, t),
        14,
        10,
        1,
        1,
        false,
      ),
      orangeMat,
    );
    const hornCap3 = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 10, 8),
      orangeMat,
    );
    hornCap3.position.set(side * 0.182, 0.222, -0.39);
    h.headPivot.add(hornTube3, hornCap3);
  }

  addCrispDragonEyes(h.headPivot, 0.118, 0.042, 0.184, 0.6, -0.08, 1.02, '#0E949E', 0.42, '#E46E22', '#6E2814');

  // 4. Giant Sweeping Turquoise Wings cleanly behind rider
  const buildDragonWing = (side: -1 | 1, pivot: THREE.Group) => {
    pivot.position.set(side * 0.24, 1.54, -0.3);
    h.bodyGroup.add(pivot);

    const shoulderPt = new THREE.Vector3(0, 0, 0);
    const midInnerPt = new THREE.Vector3(side * 0.48, 0.56, -0.04);
    const elbowPt = new THREE.Vector3(side * 1.0, 0.98, -0.06);
    const midOuterPt = new THREE.Vector3(side * 1.62, 0.82, -0.15);
    const tipPt = new THREE.Vector3(side * 2.18, 0.46, -0.26);
    const outerLobePt = new THREE.Vector3(side * 1.75, -0.48, -0.22);
    const midLobePt = new THREE.Vector3(side * 1.08, -0.62, -0.16);

    const upperBone = new THREE.Mesh(
      buildTaperedSplineTubeGeometry(
        [shoulderPt, midInnerPt, elbowPt, midOuterPt, tipPt],
        (t) => THREE.MathUtils.lerp(0.082, 0.024, Math.pow(t, 0.8)),
        24,
        10,
      ),
      orangeMat,
    );
    const rib1 = new THREE.Mesh(
      buildTaperedSplineTubeGeometry(
        [elbowPt, new THREE.Vector3(side * 1.42, 0.22, -0.13), outerLobePt],
        (t) => THREE.MathUtils.lerp(0.032, 0.013, t),
        12,
        8,
      ),
      orangeWarmMat,
    );
    const rib2 = new THREE.Mesh(
      buildTaperedSplineTubeGeometry(
        [elbowPt, new THREE.Vector3(side * 1.06, 0.16, -0.11), midLobePt],
        (t) => THREE.MathUtils.lerp(0.032, 0.013, t),
        12,
        8,
      ),
      orangeWarmMat,
    );
    const outerEdgeBone = new THREE.Mesh(
      buildTaperedSplineTubeGeometry(
        [tipPt, new THREE.Vector3(side * 1.98, -0.04, -0.24), outerLobePt],
        (t) => THREE.MathUtils.lerp(0.024, 0.013, t),
        10,
        8,
      ),
      orangeWarmMat,
    );

    const wingHorn = new THREE.Mesh(
      buildTaperedSplineTubeGeometry(
        [
          elbowPt,
          new THREE.Vector3(elbowPt.x - side * 0.04, elbowPt.y + 0.13, elbowPt.z + 0.02),
          new THREE.Vector3(elbowPt.x - side * 0.08, elbowPt.y + 0.27, elbowPt.z + 0.04),
        ],
        (t) => THREE.MathUtils.lerp(0.044, 0.008, t),
        10,
        8,
      ),
      orangeWarmMat,
    );

    pivot.add(upperBone, rib1, rib2, outerEdgeBone, wingHorn);

    const membraneShape = new THREE.Shape();
    membraneShape.moveTo(0, -0.02);
    membraneShape.quadraticCurveTo(0.48, 0.56, 1.0, 0.98);
    membraneShape.quadraticCurveTo(1.62, 0.82, 2.18, 0.46);
    membraneShape.quadraticCurveTo(1.98, -0.04, 1.75, -0.48);
    membraneShape.quadraticCurveTo(1.42, -0.24, 1.08, -0.62);
    membraneShape.quadraticCurveTo(0.72, -0.24, 0.36, -0.5);
    membraneShape.quadraticCurveTo(0.14, -0.3, 0.0, -0.36);
    membraneShape.closePath();

    const memGeo = new THREE.ShapeGeometry(membraneShape, 12);
    if (side === -1) {
      memGeo.scale(-1, 1, 1);
    }
    const memMesh = new THREE.Mesh(memGeo, wingTealMat);
    memMesh.position.set(0, 0, -0.06);
    memMesh.rotation.y = side * 0.1;
    pivot.add(memMesh);
  };
  buildDragonWing(-1, h.wingRightPivot);
  buildDragonWing(1, h.wingLeftPivot);

  // 5. Muscular Curved Forearms embedded smoothly inside chest shoulders
  for (const side of [-1, 1] as const) {
    const armPiv = side === -1 ? h.armRightPivot : h.armLeftPivot;
    buildConnectedArm(
      armPiv,
      side,
      new THREE.Vector3(side * 0.26, 1.4, 0.28),
      new THREE.Vector3(side * 0.16, -0.14, 0.06),
      new THREE.Vector3(side * 0.19, -0.25, 0.28),
      0.088,
      0.06,
      orangeMat,
      orangeWarmMat,
      clawMat,
      0.021,
      0.068,
    );
    h.bodyGroup.add(armPiv);
  }

  // 6. Athletic Tapered Muscular Hind Legs & Wide 3-Clawed Feet (NO bowling-ball hips!)
  for (const side of [-1, 1]) {
    const legPiv = side === -1 ? h.legRightPivot : h.legLeftPivot;
    legPiv.position.set(side * 0.37, 0.86, -0.06);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.19, 0.24, 10, 14),
      orangeWarmMat,
    );
    thigh.scale.set(0.92, 1.0, 1.15);
    thigh.position.set(0, -0.18, 0.01);
    thigh.rotation.set(0.16, 0, side * -0.1);

    const calf = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.135, 0.28, 8, 12),
      orangeMat,
    );
    calf.position.set(side * 0.025, -0.52, 0.04);
    calf.rotation.x = -0.16;

    const foot = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 18, 12),
      orangeMat,
    );
    foot.scale.set(1.0, 0.52, 1.46);
    foot.position.set(side * 0.025, -0.735, 0.15);

    legPiv.add(thigh, calf, foot);

    for (const c of [-1, 0, 1]) {
      const claw = new THREE.Mesh(
        new THREE.ConeGeometry(0.036, 0.13, 8),
        clawMat,
      );
      claw.position.set(side * 0.025 + c * 0.078, -0.78, 0.42);
      claw.rotation.x = Math.PI * 0.48;
      legPiv.add(claw);
    }
    h.bodyGroup.add(legPiv);
  }

  // 7. Sleek Smooth S-Curved Dragon Tail + Cream Underside + Flame!
  h.tailBasePivot.position.set(0, 0.66, -0.34);
  h.bodyGroup.add(h.tailBasePivot);

  const tailPts3 = [
    new THREE.Vector3(0, 0.06, 0.16),
    new THREE.Vector3(0, -0.16, -0.26),
    new THREE.Vector3(0, -0.36, -0.82),
    new THREE.Vector3(0, -0.22, -1.42),
    new THREE.Vector3(0, 0.24, -1.82),
    new THREE.Vector3(0, 0.72, -1.88),
  ];
  const tailRadius3 = (t: number) =>
    THREE.MathUtils.lerp(0.25, 0.045, Math.pow(t, 0.82));

  const tailBodyMesh = new THREE.Mesh(
    buildTaperedSplineTubeGeometry(tailPts3, tailRadius3, 38, 14, 1.0, 0.94, true),
    orangeMat,
  );
  const tailCreamStripe = new THREE.Mesh(
    buildCurveBellyStripeGeometry(tailPts3, tailRadius3, -Math.PI / 2, 0.88, 0.008, 34, 8, 1.0, 0.94),
    creamMat,
  );
  h.tailBasePivot.add(tailBodyMesh, tailCreamStripe);

  h.tailMidPivot.position.set(0, 0.72, -1.88);
  h.tailBasePivot.add(h.tailMidPivot);
  h.flameGroup.position.set(0, 0, 0);
  h.flameGroup.add(createTailFlame(2.15));
  h.tailMidPivot.add(h.flameGroup);

  // Make Stage 3 Charizard genuinely huge & commanding relative to the rider!
  h.root.scale.setScalar(1.38);

  return h;
}

export function animateCreatureModel(
  h: CreatureModelHandle,
  mode: 'idle' | 'walk' | 'joy' | 'fly',
  elapsed: number,
  dt: number,
  speedNorm = 0,
  bankingRoll = 0,
  isAirborne = false,
) {
  if (h.stage === 0) {
    const flamePulse =
      mode === 'joy'
        ? 1.24 + Math.sin(elapsed * 16) * 0.22
        : 1 + Math.sin(elapsed * 12) * 0.12;
    h.flameGroup.scale.setScalar(flamePulse);
    if (mode === 'joy') {
      const jumpArc = Math.abs(Math.sin(elapsed * 10.2));
      h.eggPivot.position.y = jumpArc * 0.3;
      h.eggPivot.rotation.z = Math.sin(elapsed * 14) * 0.22;
      h.eggPivot.rotation.x = Math.cos(elapsed * 12) * 0.12;
    } else if (mode === 'walk') {
      const rollHop = Math.abs(Math.sin(elapsed * 10));
      h.eggPivot.position.y = rollHop * 0.065;
      h.eggPivot.rotation.z = Math.sin(elapsed * 10) * 0.14;
      h.eggPivot.rotation.x = 0.08 + Math.cos(elapsed * 10) * 0.06;
    } else {
      const breath = Math.sin(elapsed * 3.1);
      h.eggPivot.position.y = Math.max(0, breath) * 0.015;
      h.eggPivot.rotation.z = THREE.MathUtils.damp(
        h.eggPivot.rotation.z,
        Math.sin(elapsed * 2.1) * 0.045,
        10,
        dt,
      );
      h.eggPivot.rotation.x = THREE.MathUtils.damp(h.eggPivot.rotation.x, 0, 10, dt);
    }
    return;
  }

  const flameFlicker = 0.92 + Math.sin(elapsed * 15) * 0.12 + Math.cos(elapsed * 23) * 0.07;
  h.flameGroup.scale.set(flameFlicker, 0.95 + Math.sin(elapsed * 18) * 0.16, flameFlicker);
  h.flameGroup.rotation.z = Math.sin(elapsed * 11) * 0.14;

  if (h.stage === 3) {
    const flying = mode === 'fly' || isAirborne;
    const flapFreq = flying ? 6.6 + speedNorm * 2.2 : 2.1;
    const flapAmp = flying ? 0.5 : 0.11;
    const flapBias = flying ? 0.12 : -0.14;
    const flapAngle = flapBias + Math.sin(elapsed * flapFreq) * flapAmp;

    h.wingLeftPivot.rotation.z = THREE.MathUtils.damp(
      h.wingLeftPivot.rotation.z,
      flapAngle,
      16,
      dt,
    );
    h.wingRightPivot.rotation.z = THREE.MathUtils.damp(
      h.wingRightPivot.rotation.z,
      -flapAngle,
      16,
      dt,
    );
    const sweepBack = flying ? 0.44 + Math.cos(elapsed * flapFreq) * 0.12 : 0.54;
    h.wingLeftPivot.rotation.y = THREE.MathUtils.damp(
      h.wingLeftPivot.rotation.y,
      sweepBack,
      12,
      dt,
    );
    h.wingRightPivot.rotation.y = THREE.MathUtils.damp(
      h.wingRightPivot.rotation.y,
      -sweepBack,
      12,
      dt,
    );

    const walkCycle = elapsed * (6.0 + speedNorm * 3.8);
    const stride = flying
      ? 0
      : speedNorm > 0.04
        ? Math.sin(walkCycle) * 0.36
        : 0;
    h.legLeftPivot.rotation.x = THREE.MathUtils.damp(
      h.legLeftPivot.rotation.x,
      flying ? 0.32 : -stride,
      14,
      dt,
    );
    h.legRightPivot.rotation.x = THREE.MathUtils.damp(
      h.legRightPivot.rotation.x,
      flying ? 0.32 : stride,
      14,
      dt,
    );

    h.armLeftPivot.rotation.x = THREE.MathUtils.damp(
      h.armLeftPivot.rotation.x,
      flying ? -0.22 : -stride * 0.32,
      12,
      dt,
    );
    h.armRightPivot.rotation.x = THREE.MathUtils.damp(
      h.armRightPivot.rotation.x,
      flying ? -0.22 : stride * 0.32,
      12,
      dt,
    );

    const bodyBob = flying
      ? -Math.sin(elapsed * flapFreq) * 0.06
      : speedNorm > 0.04
        ? Math.abs(Math.cos(walkCycle)) * 0.045
        : Math.sin(elapsed * 2.4) * 0.016;
    h.bodyGroup.position.y = bodyBob;
    h.bodyGroup.rotation.z = THREE.MathUtils.damp(
      h.bodyGroup.rotation.z,
      bankingRoll,
      10,
      dt,
    );
    h.bodyGroup.rotation.x = THREE.MathUtils.damp(
      h.bodyGroup.rotation.x,
      flying ? 0.12 * speedNorm : 0,
      10,
      dt,
    );

    h.neckPivot.rotation.x = THREE.MathUtils.damp(
      h.neckPivot.rotation.x,
      flying ? -0.05 + Math.sin(elapsed * 3.4) * 0.035 : Math.sin(elapsed * 2.4) * 0.035,
      10,
      dt,
    );
    h.headPivot.rotation.x = THREE.MathUtils.damp(
      h.headPivot.rotation.x,
      flying ? 0.04 : Math.sin(elapsed * 2.1) * 0.045,
      10,
      dt,
    );
    h.headPivot.rotation.y = Math.sin(elapsed * 1.15) * 0.09;

    h.tailBasePivot.rotation.y = Math.sin(elapsed * (flying ? 4.4 : 2.3)) * 0.15;
    h.tailBasePivot.rotation.x = Math.cos(elapsed * (flying ? 4.4 : 2.3)) * 0.04;
    h.tailMidPivot.rotation.z = Math.sin(elapsed * 9) * 0.08;
    return;
  }

  // Stages 1 & 2: Bipedal Baby & Mid Dragon Pet Animation
  if (mode === 'joy') {
    const hop = Math.abs(Math.sin(elapsed * 10.5));
    h.bodyGroup.position.y = hop * 0.22;
    h.bodyGroup.rotation.z = Math.sin(elapsed * 6.0) * 0.1;
    h.armLeftPivot.rotation.x = -0.45 + Math.sin(elapsed * 16) * 0.3;
    h.armRightPivot.rotation.x = -0.45 - Math.sin(elapsed * 16) * 0.3;
    h.legLeftPivot.rotation.x = -hop * 0.35;
    h.legRightPivot.rotation.x = -hop * 0.35;
    h.headPivot.rotation.x = -0.08 + Math.sin(elapsed * 10.5) * 0.08;
    h.tailBasePivot.rotation.y = Math.sin(elapsed * 11) * 0.28;
  } else if (mode === 'walk') {
    const p = elapsed * (9.5 + speedNorm * 4.5);
    const s = Math.sin(p);
    const bounce = Math.abs(Math.cos(p));
    h.bodyGroup.position.y = bounce * 0.045;
    h.bodyGroup.rotation.z = s * 0.065;
    h.legLeftPivot.rotation.x = s * 0.56;
    h.legRightPivot.rotation.x = -s * 0.56;
    h.armLeftPivot.rotation.x = -s * 0.3;
    h.armRightPivot.rotation.x = s * 0.3;
    h.headPivot.rotation.x = 0.04 + bounce * 0.025;
    h.tailBasePivot.rotation.y = Math.sin(p * 0.9) * 0.24;
  } else {
    const breath = Math.sin(elapsed * 2.8);
    h.bodyGroup.position.y = breath * 0.008;
    h.bodyGroup.rotation.z = THREE.MathUtils.damp(h.bodyGroup.rotation.z, 0, 10, dt);
    h.legLeftPivot.rotation.x = THREE.MathUtils.damp(h.legLeftPivot.rotation.x, 0, 12, dt);
    h.legRightPivot.rotation.x = THREE.MathUtils.damp(h.legRightPivot.rotation.x, 0, 12, dt);
    h.armLeftPivot.rotation.x = breath * 0.06;
    h.armRightPivot.rotation.x = -breath * 0.06;
    h.headPivot.rotation.x = breath * 0.03;
    h.headPivot.rotation.y = Math.sin(elapsed * 1.1) * 0.14;
    h.tailBasePivot.rotation.y = Math.sin(elapsed * 3.0) * 0.18;
  }
}
