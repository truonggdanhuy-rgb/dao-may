import * as THREE from 'three';
import { createToonMaterial } from '../engine/materials';
import { CircleCollider, mergeClean } from './islandFloraProps';

export interface BalloonAnchorInfo {
  x: number;
  y: number;
  z: number;
  groundX: number;
  groundZ: number;
}

/**
 * Refined Animal Crossing-style Hot Air Balloon on the Lower Island NE Hilltop:
 * - Chamfered wooden launch deck with mooring bollards & tidy ropes
 * - Rounded woven wicker gondola with stitched leather rim & brass burner frame
 * - Smooth 40-segment pastel teardrop envelope with crisp gores & scalloped trim
 */
export function buildHotAirBalloon(
  parentGroup: THREE.Group,
  x: number,
  z: number,
  getHeight: (px: number, pz: number) => number,
  colliders: CircleCollider[],
): {
  anchor: BalloonAnchorInfo;
  update: (elapsed: number) => void;
} {
  const gy = getHeight(x, z);
  const root = new THREE.Group();
  root.position.set(x, gy, z);
  root.rotation.y = -Math.PI * 0.22;

  const woodDarkMat = createToonMaterial('#825436');
  const woodDeckMat = createToonMaterial('#C88F56');
  const woodLightMat = createToonMaterial('#E2B57E');
  const wickerMat = createToonMaterial('#C68B50');
  const wickerTrimMat = createToonMaterial('#9B6436');
  const leatherMat = createToonMaterial('#6E4126');
  const ropeMat = createToonMaterial('#EAD5AA');
  const brassMat = createToonMaterial('#E7B746');
  const metalMat = createToonMaterial('#4B5563');
  const sandbagMat = createToonMaterial('#D7BF94');
  const creamMat = createToonMaterial('#FFF8EA');
  const flameMat = createToonMaterial('#FFAF3B', {
    emissive: '#FF7618',
    emissiveIntensity: 0.72,
  });

  // 1. Octagonal Wooden Launch Pad seated smoothly into hill crest
  const padStep = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.68, 0.18, 12),
    woodDarkMat,
  );
  padStep.position.y = -0.02;
  const padDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.44, 0.08, 12),
    woodDeckMat,
  );
  padDeck.position.y = 0.085;
  const padRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.042, 6, 24),
    woodLightMat,
  );
  padRing.rotation.x = Math.PI / 2;
  padRing.position.y = 0.125;
  root.add(padStep, padDeck, padRing);

  // 2. Smooth Rounded-Corner Wicker Gondola Basket
  const basketGroup = new THREE.Group();
  basketGroup.position.y = 0.13;

  // Rounded octagonal wicker tub sculpted via LatheGeometry (clean woven profile!)
  const tubPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.52, 0.08),
    new THREE.Vector2(0.56, 0.42),
    new THREE.Vector2(0.58, 0.66),
    new THREE.Vector2(0.52, 0.66),
    new THREE.Vector2(0.49, 0.11),
    new THREE.Vector2(0.01, 0.11),
  ];
  const basketTub = new THREE.Mesh(new THREE.LatheGeometry(tubPts, 16), wickerMat);
  basketGroup.add(basketTub);

  // Decorative woven belly bands & stitched leather top bolster
  for (const bandY of [0.22, 0.44]) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(bandY < 0.3 ? 0.54 : 0.565, 0.022, 6, 20),
      wickerTrimMat,
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = bandY;
    basketGroup.add(band);
  }
  const leatherRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.055, 8, 20),
    leatherMat,
  );
  leatherRim.rotation.x = Math.PI / 2;
  leatherRim.position.y = 0.68;
  basketGroup.add(leatherRim);

  // Cute wooden boarding step on +Z front
  const stepPlank = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.07, 0.18),
    woodLightMat,
  );
  stepPlank.position.set(0, 0.14, 0.57);
  basketGroup.add(stepPlank);

  // 4 Slender Brushed-Brass & Wood Corner Burner Uprights + Sandbags tucked neatly on rim
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cx = Math.cos(ang) * 0.52;
    const cz = Math.sin(ang) * 0.52;

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.03, 1.38, 8),
      woodDarkMat,
    );
    post.position.set(cx * 0.88, 1.08, cz * 0.88);
    post.lookAt(cx * 0.46, 1.76, cz * 0.46);
    post.rotateX(Math.PI / 2);
    basketGroup.add(post);

    const brassSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.14, 8),
      brassMat,
    );
    brassSleeve.position.set(cx, 0.72, cz);
    basketGroup.add(brassSleeve);

    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.092, 8, 6), sandbagMat);
    bag.scale.set(0.76, 1.24, 0.72);
    bag.position.set(cx * 1.12, 0.48, cz * 1.12);
    const bagTie = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.012, 5, 10),
      ropeMat,
    );
    bagTie.rotation.x = Math.PI / 2;
    bagTie.position.set(cx * 1.12, 0.56, cz * 1.12);
    basketGroup.add(bag, bagTie);
  }

  // Twin-ring brass/iron burner manifold & cozy glowing flame
  const burnerFrame = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.025, 7, 18),
    metalMat,
  );
  burnerFrame.rotation.x = Math.PI / 2;
  burnerFrame.position.y = 1.74;
  const burnerCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.13, 0.12, 12),
    metalMat,
  );
  burnerCore.position.y = 1.78;
  const burnerRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.02, 6, 16),
    brassMat,
  );
  burnerRim.rotation.x = Math.PI / 2;
  burnerRim.position.y = 1.83;
  const flameMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 8),
    flameMat,
  );
  flameMesh.scale.set(0.85, 1.55, 0.85);
  flameMesh.position.y = 1.98;
  basketGroup.add(burnerFrame, burnerCore, burnerRim, flameMesh);
  root.add(basketGroup);

  // Mooring bollards & taut tie ropes on launch pad
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const bx = Math.cos(a) * 1.24;
    const bz = Math.sin(a) * 1.24;
    const bollard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.078, 0.4, 8),
      woodDarkMat,
    );
    bollard.position.set(bx, 0.22, bz);
    const bCap = new THREE.Mesh(new THREE.SphereGeometry(0.074, 8, 6), brassMat);
    bCap.position.set(bx, 0.43, bz);
    root.add(bollard, bCap);

    const start = new THREE.Vector3(bx, 0.34, bz);
    const end = new THREE.Vector3(Math.cos(a) * 0.55, 0.66, Math.sin(a) * 0.55);
    const len = start.distanceTo(end);
    const tie = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, len, 6),
      ropeMat,
    );
    tie.position.copy(start).add(end).multiplyScalar(0.5);
    tie.lookAt(end);
    tie.rotateX(Math.PI / 2);
    root.add(tie);
  }

  // 3. Smooth Sculpted 40-Segment Teardrop Envelope + Harmonious Pastel Gores
  const envelopeGroup = new THREE.Group();
  envelopeGroup.position.set(0, 0.13, 0);

  const envPts = [
    new THREE.Vector2(0.5, 2.48),
    new THREE.Vector2(0.68, 2.72),
    new THREE.Vector2(1.06, 3.16),
    new THREE.Vector2(1.54, 3.74),
    new THREE.Vector2(1.96, 4.38),
    new THREE.Vector2(2.18, 5.02),
    new THREE.Vector2(2.14, 5.66),
    new THREE.Vector2(1.86, 6.24),
    new THREE.Vector2(1.36, 6.72),
    new THREE.Vector2(0.74, 7.06),
    new THREE.Vector2(0.01, 7.22),
  ];
  const radialSegs = 40;
  const envGeo = new THREE.LatheGeometry(envPts, radialSegs);
  const posAttr = envGeo.attributes.position;
  const vertColors = new Float32Array(posAttr.count * 3);

  const gorePalette = [
    new THREE.Color('#FF8474'), // Warm coral peach
    new THREE.Color('#FFF7E8'), // Soft cream
    new THREE.Color('#6AC6EA'), // Sky blue
    new THREE.Color('#FFE082'), // Warm pastel butter
  ];
  const skirtColor = new THREE.Color('#F5A623');
  const tmpC = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const ang = (Math.atan2(vz, vx) + Math.PI * 2) % (Math.PI * 2);
    const goreIdx = Math.floor((ang / (Math.PI * 2)) * 8 + 0.001) % gorePalette.length;
    tmpC.copy(gorePalette[goreIdx]);
    if (vy < 2.74) {
      tmpC.copy(skirtColor);
    }
    vertColors[i * 3] = tmpC.r;
    vertColors[i * 3 + 1] = tmpC.g;
    vertColors[i * 3 + 2] = tmpC.b;
  }
  envGeo.setAttribute('color', new THREE.BufferAttribute(vertColors, 3));
  envGeo.computeVertexNormals();

  const envelopeMesh = new THREE.Mesh(
    envGeo,
    createToonMaterial('#FFFFFF', { vertexColors: true }),
  );
  envelopeGroup.add(envelopeMesh);

  // Smooth Equator Decorative Belt & Garland Bunting + Throat Skirt Ring + Crown Finial
  const beltTorus = new THREE.Mesh(
    new THREE.TorusGeometry(2.19, 0.055, 8, 40),
    brassMat,
  );
  beltTorus.rotation.x = Math.PI / 2;
  beltTorus.position.y = 5.04;
  envelopeGroup.add(beltTorus);

  // Cute festive bunting pennants tucked cleanly around the equator belt
  const pennantColors = ['#FF7B72', '#FFF8EA', '#58B6EA', '#FFD15C'];
  for (let b = 0; b < 16; b++) {
    const ba = (b / 16) * Math.PI * 2;
    const pen = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.24, 4),
      createToonMaterial(pennantColors[b % pennantColors.length]),
    );
    pen.position.set(Math.cos(ba) * 2.18, 4.9, Math.sin(ba) * 2.18);
    pen.rotation.x = Math.PI;
    pen.rotation.y = -ba;
    envelopeGroup.add(pen);
  }

  const mouthRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.51, 0.048, 8, 28),
    brassMat,
  );
  mouthRing.rotation.x = Math.PI / 2;
  mouthRing.position.y = 2.49;

  const crownCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    brassMat,
  );
  crownCap.position.y = 7.08;
  const crownFinial = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 8),
    creamMat,
  );
  crownFinial.position.y = 7.42;
  envelopeGroup.add(mouthRing, crownCap, crownFinial);

  // 8 taut suspension cables running cleanly from burner ring to balloon throat ring
  for (let r = 0; r < 8; r++) {
    const ra = (r / 8) * Math.PI * 2;
    const start = new THREE.Vector3(Math.cos(ra) * 0.28, 1.74, Math.sin(ra) * 0.28);
    const end = new THREE.Vector3(Math.cos(ra) * 0.51, 2.49, Math.sin(ra) * 0.51);
    const len = start.distanceTo(end);
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, len, 6),
      ropeMat,
    );
    cable.position.copy(start).add(end).multiplyScalar(0.5);
    cable.lookAt(end);
    cable.rotateX(Math.PI / 2);
    envelopeGroup.add(cable);
  }

  root.add(envelopeGroup);
  parentGroup.add(root);

  colliders.push({ x, z, radius: 1.08 });

  return {
    anchor: {
      x,
      y: gy + 2.28,
      z,
      groundX: x,
      groundZ: z,
    },
    update: (elapsed: number) => {
      envelopeGroup.position.y = 0.13 + Math.sin(elapsed * 1.45) * 0.045;
      envelopeGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.02;
      envelopeGroup.rotation.x = Math.cos(elapsed * 0.72) * 0.014;
      const f =
        0.9 + Math.sin(elapsed * 14.0) * 0.13 + Math.cos(elapsed * 9.3) * 0.07;
      flameMesh.scale.set(
        0.82 + (f - 0.9) * 0.3,
        1.45 * f,
        0.82 + (f - 0.9) * 0.3,
      );
    },
  };
}

/**
 * Physically Logical Wooden Undershot River Waterwheel ("Guồng nước bệ gỗ"):
 * - Built on a sturdy timber dock/platform (`bệ gỗ`) anchored by 4 wooden pilings
 * - Horizontal oak axle spans between two real A-frame wooden bearing stands
 *   straddling the wheel (inner bank stand + outer shallow-water piling stand)
 * - Bottom paddles dip cleanly into the flowing river current (no floating parts!)
 */
export function buildWaterwheel(
  parentGroup: THREE.Group,
  bankX: number,
  z: number,
  waterY: number,
  facingWaterSign: -1 | 1, // -1 if water is West (-X), +1 if water is East (+X)
  getHeight: (px: number, pz: number) => number,
  colliders: CircleCollider[],
): {
  update: (elapsed: number) => void;
} {
  const gy = Math.max(waterY + 0.16, getHeight(bankX, z));
  const root = new THREE.Group();
  root.position.set(bankX, gy, z);
  if (facingWaterSign > 0) {
    root.rotation.y = Math.PI;
  }
  // In local coords: -X points into the water, +X rests solidly on the grassy bank!

  const woodDarkMat = createToonMaterial('#7D4F30');
  const woodMidMat = createToonMaterial('#A96F41');
  const woodLightMat = createToonMaterial('#D29A61');
  const ironMat = createToonMaterial('#4B5563');
  const ropeMat = createToonMaterial('#E4CFA2');
  const foamMat = createToonMaterial('#E8F9FF', {
    transparent: true,
    opacity: 0.86,
  });

  // Relative heights from root Y (`gy`):
  const waterLocalY = waterY - gy; // Water surface in local Y
  const deckY = Math.max(0.14, waterLocalY + 0.36);
  const wheelRadius = 0.72;
  // Center axle so bottom paddles dip ~0.18m cleanly into the flowing water
  const axleY = waterLocalY + wheelRadius - 0.18;
  const wheelX = -0.52;
  const innerStandX = 0.08;
  const outerStandX = -0.96;

  // 1. Sturdy Wooden Timber Platform ("Bệ gỗ") + Pilings
  const bankDeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.09, 1.48),
    woodMidMat,
  );
  bankDeck.position.set(0.24, deckY, 0);
  root.add(bankDeck);

  // Individual cross planks across the wooden base for crisp Animal Crossing craft look
  for (let i = 0; i < 6; i++) {
    const pz = -0.62 + i * 0.248;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.045, 0.21),
      i % 2 === 0 ? woodLightMat : woodMidMat,
    );
    plank.position.set(0.24, deckY + 0.05, pz);
    root.add(plank);
  }

  // Heavy under-deck timber sill beams reaching out to the outer wheel pier
  for (const bz of [-0.52, 0.52]) {
    const sill = new THREE.Mesh(
      new THREE.BoxGeometry(1.76, 0.11, 0.11),
      woodDarkMat,
    );
    sill.position.set(-0.18, deckY - 0.09, bz);
    root.add(sill);
  }

  // 4 deep corner pilings + 2 outer stream pilings supporting the outer A-frame bearing
  const pilings: [number, number][] = [
    [0.6, -0.56],
    [0.6, 0.56],
    [-0.1, -0.56],
    [-0.1, 0.56],
    [outerStandX, -0.34],
    [outerStandX, 0.34],
  ];
  for (const [px, pz] of pilings) {
    const postH = deckY + 0.95;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.084, postH, 8),
      woodDarkMat,
    );
    post.position.set(px, deckY - postH * 0.5 + 0.04, pz);
    root.add(post);
  }

  // Cross-tie beam connecting the two outer stream pilings just above water
  const outerTie = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.11, 0.86),
    woodDarkMat,
  );
  outerTie.position.set(outerStandX, deckY - 0.04, 0);
  root.add(outerTie);

  // 2. Two True Wooden A-Frame Bearing Stands Supporting BOTH Ends of the Axle
  const buildBearingStand = (sx: number) => {
    const standBaseY = sx < 0 ? deckY + 0.02 : deckY + 0.07;
    const standH = axleY - standBaseY;
    for (const sideZ of [-1, 1]) {
      const start = new THREE.Vector3(sx, standBaseY, sideZ * 0.32);
      const end = new THREE.Vector3(sx, axleY - 0.03, 0);
      const len = start.distanceTo(end);
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.09, len),
        woodDarkMat,
      );
      leg.position.copy(start).add(end).multiplyScalar(0.5);
      leg.lookAt(end);
      root.add(leg);
    }
    // Horizontal cross-brace on A-frame
    const midTie = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.07, 0.44),
      woodMidMat,
    );
    midTie.position.set(sx, standBaseY + standH * 0.38, 0);
    // Notched wooden pillow block + iron bearing strap right under the axle!
    const pillowBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.14, 0.2),
      woodMidMat,
    );
    pillowBlock.position.set(sx, axleY - 0.03, 0);
    const ironStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.016, 6, 12, Math.PI),
      ironMat,
    );
    ironStrap.rotation.y = Math.PI / 2;
    ironStrap.position.set(sx, axleY, 0);
    root.add(midTie, pillowBlock, ironStrap);
  };

  buildBearingStand(innerStandX);
  buildBearingStand(outerStandX);

  // Solid horizontal oak axle spanning cleanly from inner pillow block to outer pillow block
  const axleLen = innerStandX - outerStandX + 0.24;
  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, axleLen, 10),
    woodDarkMat,
  );
  axle.rotation.z = Math.PI / 2;
  axle.position.set((innerStandX + outerStandX) * 0.5, axleY, 0);
  root.add(axle);

  // Cute riverside mill props resting on the bank wooden deck (barrel + bucket)
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.14, 0.34, 10),
    woodMidMat,
  );
  barrel.position.set(0.45, deckY + 0.24, 0.42);
  const barrelBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.15, 0.015, 6, 14),
    ironMat,
  );
  barrelBand.rotation.x = Math.PI / 2;
  barrelBand.position.set(0.45, deckY + 0.3, 0.42);
  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.08, 0.18, 8),
    woodLightMat,
  );
  bucket.position.set(0.42, deckY + 0.16, -0.44);
  const ropeCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.028, 6, 14),
    ropeMat,
  );
  ropeCoil.rotation.x = Math.PI / 2;
  ropeCoil.position.set(0.44, deckY + 0.09, -0.15);
  root.add(barrel, barrelBand, bucket, ropeCoil);

  // 3. Rotating Undershot Wooden Paddle Wheel (centered cleanly on the axle at wheelX!)
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(wheelX, axleY, 0);

  const rimWidth = 0.42;
  const wheelPartsWood: THREE.BufferGeometry[] = [];
  const wheelPartsDark: THREE.BufferGeometry[] = [];

  for (const ox of [-rimWidth * 0.5, rimWidth * 0.5]) {
    const rim = new THREE.TorusGeometry(wheelRadius, 0.052, 7, 22);
    rim.rotateY(Math.PI / 2);
    rim.translate(ox, 0, 0);
    wheelPartsWood.push(rim);

    const hub = new THREE.CylinderGeometry(0.13, 0.13, 0.09, 10);
    hub.rotateZ(Math.PI / 2);
    hub.translate(ox, 0, 0);
    wheelPartsDark.push(hub);

    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.CylinderGeometry(0.03, 0.03, wheelRadius * 2, 6);
      spoke.rotateX((s / 4) * Math.PI);
      spoke.translate(ox, 0, 0);
      wheelPartsDark.push(spoke);
    }
  }

  // 10 Sturdy Wooden Paddles around circumference dipping into the stream
  const paddleCount = 10;
  for (let p = 0; p < paddleCount; p++) {
    const a = (p / paddleCount) * Math.PI * 2;
    const paddle = new THREE.BoxGeometry(rimWidth + 0.08, 0.22, 0.048);
    paddle.rotateX(a);
    paddle.translate(0, Math.cos(a) * wheelRadius, Math.sin(a) * wheelRadius);
    wheelPartsWood.push(paddle);
  }

  const wheelWoodMesh = new THREE.Mesh(mergeClean(wheelPartsWood), woodLightMat);
  const wheelDarkMesh = new THREE.Mesh(mergeClean(wheelPartsDark), woodDarkMat);
  wheelGroup.add(wheelWoodMesh, wheelDarkMesh);
  root.add(wheelGroup);

  // 4. Animated River Splash Foam where bottom paddles push through the stream
  const splashPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 6), foamMat);
    puff.position.set(
      wheelX + (i % 2 === 0 ? -0.14 : 0.14),
      waterLocalY + 0.025,
      -0.28 + i * 0.2,
    );
    root.add(puff);
    splashPuffs.push(puff);
  }

  parentGroup.add(root);
  colliders.push({
    x: bankX + (facingWaterSign < 0 ? 0.22 : -0.22),
    z,
    radius: 0.94,
  });

  return {
    update: (elapsed: number) => {
      // River flows South (+Z), pushing bottom paddles toward +Z -> negative X rotation!
      wheelGroup.rotation.x = -elapsed * 1.18 * facingWaterSign;
      for (let i = 0; i < splashPuffs.length; i++) {
        const s = 0.78 + Math.sin(elapsed * 5.2 + i * 1.5) * 0.28;
        splashPuffs[i].scale.set(1.25 * s, 0.55 * s, 1.15 * s);
      }
    },
  };
}

/**
 * Animal Crossing-style natural scenery props:
 * - Mossy fallen logs with bracket fungi
 * - Stacked river pebble cairns
 * - Instanced clover clusters & golden dandelions (low RAM, minimal draw calls)
 */
export interface NatureSceneryOptions {
  fallenLogs: [number, number, number, number][]; // [x, z, rotY, scale]
  cairns: [number, number, number][]; // [x, z, scale]
  clovers: [number, number, number][]; // [x, z, scale]
  dandelions: [number, number, number][]; // [x, z, scale]
}

export function buildNatureSceneryProps(
  parentGroup: THREE.Group,
  getHeight: (px: number, pz: number) => number,
  colliders: CircleCollider[],
  opts: NatureSceneryOptions,
) {
  const barkMat = createToonMaterial('#7C5236');
  const heartwoodMat = createToonMaterial('#D2A773');
  const mossMat = createToonMaterial('#5EAA4C');
  const fungiMat = createToonMaterial('#F29E4C');
  const dummy = new THREE.Object3D();

  // 1. Mossy Fallen Logs with Tiny Shelf Mushrooms
  if (opts.fallenLogs.length > 0) {
    const logBodyGeo = new THREE.CylinderGeometry(0.24, 0.27, 1.75, 10);
    logBodyGeo.rotateZ(Math.PI / 2);
    const stubGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.34, 7);
    stubGeo.rotateZ(-0.55);
    stubGeo.translate(0.28, 0.22, 0.14);
    const mergedLogGeo = mergeClean([logBodyGeo, stubGeo]);

    const capLeft = new THREE.CircleGeometry(0.22, 10);
    capLeft.rotateY(-Math.PI / 2);
    capLeft.translate(-0.878, 0, 0);
    const capRight = new THREE.CircleGeometry(0.22, 10);
    capRight.rotateY(Math.PI / 2);
    capRight.translate(0.878, 0, 0);
    const capsGeo = mergeClean([capLeft, capRight]);

    const mossBlanket = new THREE.SphereGeometry(0.32, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
    mossBlanket.scale(1.85, 0.38, 0.85);
    mossBlanket.translate(-0.15, 0.18, 0);

    const fungiParts: THREE.BufferGeometry[] = [];
    for (const [fx, fy, fz, fr] of [
      [0.35, 0.14, 0.22, 0.1],
      [0.48, 0.08, 0.23, 0.075],
      [-0.45, 0.12, -0.22, 0.085],
    ]) {
      const shelf = new THREE.SphereGeometry(fr, 7, 5);
      shelf.scale(1.1, 0.36, 1.0);
      shelf.translate(fx, fy, fz);
      fungiParts.push(shelf);
    }
    const fungiGeo = mergeClean(fungiParts);

    const logInst = new THREE.InstancedMesh(mergedLogGeo, barkMat, opts.fallenLogs.length);
    const capInst = new THREE.InstancedMesh(capsGeo, heartwoodMat, opts.fallenLogs.length);
    const mossInst = new THREE.InstancedMesh(mossBlanket, mossMat, opts.fallenLogs.length);
    const fungiInst = new THREE.InstancedMesh(fungiGeo, fungiMat, opts.fallenLogs.length);

    opts.fallenLogs.forEach(([lx, lz, lrot, ls], idx) => {
      const gy = getHeight(lx, lz);
      dummy.position.set(lx, gy + 0.17 * ls, lz);
      dummy.rotation.set(0, lrot, 0);
      dummy.scale.setScalar(ls);
      dummy.updateMatrix();
      logInst.setMatrixAt(idx, dummy.matrix);
      capInst.setMatrixAt(idx, dummy.matrix);
      mossInst.setMatrixAt(idx, dummy.matrix);
      fungiInst.setMatrixAt(idx, dummy.matrix);

      // Two overlapping colliders along the log span so player steps around or jumps over cleanly
      const dx = Math.cos(lrot) * 0.42 * ls;
      const dz = -Math.sin(lrot) * 0.42 * ls;
      colliders.push(
        { x: lx - dx, z: lz - dz, radius: 0.36 * ls, jumpTopY: gy + 0.44 * ls },
        { x: lx + dx, z: lz + dz, radius: 0.36 * ls, jumpTopY: gy + 0.44 * ls },
      );
    });

    [logInst, capInst, mossInst, fungiInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      parentGroup.add(inst);
    });
  }

  // 2. Stacked Zen River Pebble Cairns
  if (opts.cairns.length > 0) {
    const cairnParts: THREE.BufferGeometry[] = [];
    const stackSpecs: [number, number, number][] = [
      [0.24, 0.08, 0.22],
      [0.18, 0.2, 0.17],
      [0.13, 0.3, 0.12],
      [0.08, 0.37, 0.08],
    ];
    for (const [rx, py, rz] of stackSpecs) {
      const stone = new THREE.SphereGeometry(rx, 8, 6);
      stone.scale(1.12, 0.48, 0.94);
      stone.translate(0, py, 0);
      cairnParts.push(stone);
    }
    const cairnGeo = mergeClean(cairnParts);
    const cairnInst = new THREE.InstancedMesh(
      cairnGeo,
      createToonMaterial('#B8B2A6'),
      opts.cairns.length,
    );
    opts.cairns.forEach(([cx, cz, cs], idx) => {
      const gy = getHeight(cx, cz);
      dummy.position.set(cx, gy - 0.01, cz);
      dummy.rotation.set(0, idx * 1.1, 0);
      dummy.scale.setScalar(cs);
      dummy.updateMatrix();
      cairnInst.setMatrixAt(idx, dummy.matrix);
      colliders.push({ x: cx, z: cz, radius: 0.28 * cs, jumpTopY: gy + 0.42 * cs });
    });
    cairnInst.instanceMatrix.needsUpdate = true;
    cairnInst.computeBoundingSphere();
    parentGroup.add(cairnInst);
  }

  // 3. Instanced Clover Patches (1 draw call!)
  if (opts.clovers.length > 0) {
    const cloverParts: THREE.BufferGeometry[] = [];
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2;
      const leaf = new THREE.SphereGeometry(0.065, 6, 4);
      leaf.scale(1.1, 0.24, 1.1);
      leaf.translate(Math.cos(ca) * 0.055, 0.032, Math.sin(ca) * 0.055);
      cloverParts.push(leaf);
    }
    const cloverGeo = mergeClean(cloverParts);
    const cloverInst = new THREE.InstancedMesh(
      cloverGeo,
      createToonMaterial('#56AE52'),
      opts.clovers.length,
    );
    opts.clovers.forEach(([cx, cz, cs], idx) => {
      const gy = getHeight(cx, cz);
      dummy.position.set(cx, gy, cz);
      dummy.rotation.set(0, idx * 1.7, 0);
      dummy.scale.setScalar(cs);
      dummy.updateMatrix();
      cloverInst.setMatrixAt(idx, dummy.matrix);
    });
    cloverInst.instanceMatrix.needsUpdate = true;
    cloverInst.computeBoundingSphere();
    parentGroup.add(cloverInst);
  }

  // 4. Instanced Golden Dandelions (2 draw calls total!)
  if (opts.dandelions.length > 0) {
    const dStem = new THREE.CylinderGeometry(0.014, 0.018, 0.22, 5);
    dStem.translate(0, 0.11, 0);
    const dHead = new THREE.SphereGeometry(0.064, 7, 5);
    dHead.scale(1.1, 0.72, 1.1);
    dHead.translate(0, 0.23, 0);

    const dStemInst = new THREE.InstancedMesh(
      dStem,
      createToonMaterial('#56A44C'),
      opts.dandelions.length,
    );
    const dHeadInst = new THREE.InstancedMesh(
      dHead,
      createToonMaterial('#FACC15'),
      opts.dandelions.length,
    );
    opts.dandelions.forEach(([dx, dz, ds], idx) => {
      const gy = getHeight(dx, dz);
      dummy.position.set(dx, gy, dz);
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.scale.setScalar(ds);
      dummy.updateMatrix();
      dStemInst.setMatrixAt(idx, dummy.matrix);
      dHeadInst.setMatrixAt(idx, dummy.matrix);
    });
    dStemInst.instanceMatrix.needsUpdate = true;
    dHeadInst.instanceMatrix.needsUpdate = true;
    dStemInst.computeBoundingSphere();
    dHeadInst.computeBoundingSphere();
    parentGroup.add(dStemInst, dHeadInst);
  }
}

export interface CloudBoatAnchorInfo {
  x: number;
  y: number;
  z: number;
  groundX: number;
  groundZ: number;
}

/**
 * Exquisite Hovering Cloud Boat ("Thuyền Mây Bồng Bềnh"):
 * - Sleek crescent-curved cloud gondola hull with sculpted billowing cloud flanks,
 *   golden filigree hull scrollwork, swept translucent cloud-wing tail fins,
 *   and a delicate golden Star-Arch canopy at the stern draped with sky ribbons.
 * - Planked teak floorboards, plush sky-teal velvet bench with cloud/moon pillows,
 *   mini brass compass pedestal, swaying starlight lantern on a curled bowsprit,
 *   and two ornate hand-crafted oars with beveled leaf blades, gold-tube rims & gems.
 * - Multi-harmonic gentle hovering (`lấp lửng nhẹ`), stepping cloudlets, drifting
 *   under-keel vapor puffs, and twinkling orbiting starlight motes.
 */
export function buildCloudBoat(
  parentGroup: THREE.Group,
  x: number,
  z: number,
  groundX: number,
  groundZ: number,
  getHeight: (px: number, pz: number) => number,
): {
  anchor: CloudBoatAnchorInfo;
  rayTargets: THREE.Object3D[];
  update: (elapsed: number) => void;
} {
  const gy = getHeight(groundX, groundZ);
  const root = new THREE.Group();
  root.position.set(x, gy + 0.36, z);
  root.scale.setScalar(1.06);
  // Graceful 3/4 silhouette facing out along the South-West sky rim
  root.rotation.y = Math.atan2(x - groundX, z - groundZ) + Math.PI * 0.42;

  const cloudTopMat = createToonMaterial('#FFFFFF');
  const cloudMidMat = createToonMaterial('#F0F9FF');
  const cloudShadeMat = createToonMaterial('#D4ECFC');
  const cloudWingMat = createToonMaterial('#F4FBFF', {
    transparent: true,
    opacity: 0.88,
  });
  const goldMat = createToonMaterial('#F2C95D');
  const brassMat = createToonMaterial('#C58B2E');
  const velvetMat = createToonMaterial('#2EA7C4');
  const velvetDeepMat = createToonMaterial('#1E7E9C');
  const velvetTrimMat = createToonMaterial('#FFF8E3');
  const teakMat = createToonMaterial('#B57644');
  const teakDarkMat = createToonMaterial('#8B552D');
  const ivoryMat = createToonMaterial('#FFFDF7');
  const oarWoodMat = createToonMaterial('#9C5C32');
  const tealEnamelMat = createToonMaterial('#35C2DA');
  const ribbonMat = createToonMaterial('#8CE0F8');
  const lanternGlowMat = createToonMaterial('#FFF0A6', {
    emissive: '#FFC942',
    emissiveIntensity: 0.98,
  });
  const starMoteMat = createToonMaterial('#FFF6B8', {
    emissive: '#FFE066',
    emissiveIntensity: 0.95,
  });
  const vaporMat = createToonMaterial('#F4FAFF', {
    transparent: true,
    opacity: 0.72,
  });

  const rayTargets: THREE.Object3D[] = [];

  // 1. Drifting Soft Cloud Vapor Puffs floating below the keel (sells weightless levitation)
  const vaporPuffs: {
    mesh: THREE.Mesh;
    bx: number;
    by: number;
    bz: number;
    baseScale: [number, number, number];
    phase: number;
  }[] = [];
  const vaporSpecs: [number, number, number, number, number, number][] = [
    [0, -0.35, 0.84, 0.62, 0.23, 0.56],
    [-0.5, -0.37, 0.14, 0.5, 0.2, 0.5],
    [0.5, -0.36, -0.06, 0.52, 0.21, 0.5],
    [0, -0.34, -0.86, 0.54, 0.22, 0.54],
    [0.14, -0.46, 0.38, 0.36, 0.15, 0.36],
  ];
  vaporSpecs.forEach(([vx, vy, vz, sx, sy, sz], idx) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), vaporMat);
    puff.position.set(vx, vy, vz);
    puff.scale.set(sx, sy, sz);
    root.add(puff);
    vaporPuffs.push({
      mesh: puff,
      bx: vx,
      by: vy,
      bz: vz,
      baseScale: [sx, sy, sz],
      phase: idx * 1.35,
    });
  });

  // Two cute tiny cloud stepping puffs bridging visually from the island rim toward the boat
  const invRot = -root.rotation.y;
  const toRimX = groundX - x;
  const toRimZ = groundZ - z;
  const localRimX = toRimX * Math.cos(invRot) + toRimZ * Math.sin(invRot);
  const localRimZ = -toRimX * Math.sin(invRot) + toRimZ * Math.cos(invRot);
  for (const [frac, sc] of [
    [0.5, 0.32],
    [0.74, 0.24],
  ] as [number, number][]) {
    const stepCloud = new THREE.Group();
    stepCloud.position.set(localRimX * frac, -0.22 + frac * 0.04, localRimZ * frac);
    for (const [ox, oy, oz, r] of [
      [0, 0, 0, sc],
      [-sc * 0.65, -sc * 0.12, 0.04, sc * 0.72],
      [sc * 0.65, -sc * 0.1, -0.04, sc * 0.72],
    ] as [number, number, number, number][]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMidMat);
      p.scale.set(1.25, 0.62, 1.15);
      p.position.set(ox, oy, oz);
      stepCloud.add(p);
    }
    root.add(stepCloud);
  }

  // 2. Floating Boat Pivot ("lấp lửng nhẹ")
  const boatPivot = new THREE.Group();
  root.add(boatPivot);

  // Sculpted Sleek Crescent Gondola Spine Hull (continuous curved boat silhouette!)
  const hullProfile = new THREE.Shape();
  hullProfile.moveTo(-1.38, 0.48);
  hullProfile.bezierCurveTo(-1.12, 0.04, -0.58, -0.14, 0.0, -0.14);
  hullProfile.bezierCurveTo(0.62, -0.14, 1.18, 0.06, 1.5, 0.62);
  hullProfile.bezierCurveTo(1.56, 0.74, 1.48, 0.84, 1.38, 0.76);
  hullProfile.bezierCurveTo(1.28, 0.66, 1.06, 0.26, 0.65, 0.2);
  hullProfile.lineTo(-0.62, 0.2);
  hullProfile.bezierCurveTo(-1.02, 0.24, -1.2, 0.5, -1.28, 0.56);
  hullProfile.bezierCurveTo(-1.35, 0.62, -1.42, 0.56, -1.38, 0.48);

  const hullSpineGeo = new THREE.ExtrudeGeometry(hullProfile, {
    depth: 0.76,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 3,
    curveSegments: 18,
  });
  hullSpineGeo.center();
  // Rotate so profile length runs along Z (+Z = upturned prow, -Z = stern)
  hullSpineGeo.rotateY(-Math.PI / 2);
  const hullSpineMesh = new THREE.Mesh(hullSpineGeo, cloudMidMat);
  hullSpineMesh.position.set(0, 0.22, 0.04);
  hullSpineMesh.scale.set(1.06, 0.96, 1.02);
  boatPivot.add(hullSpineMesh);
  rayTargets.push(hullSpineMesh);

  // Soft Billowing Cloud Trim & Scalloped Bulwarks hugging the sleek crescent hull
  const cloudScallops: [number, number, number, number, number, number, THREE.Material][] = [
    // Under-keel soft sky shadow pillows
    [0, -0.1, 0.02, 0.56, 0.2, 1.18, cloudShadeMat],
    // Swan-curl prow puffs (+Z)
    [0, 0.34, 1.34, 0.24, 0.2, 0.28, cloudTopMat],
    [0, 0.58, 1.54, 0.17, 0.2, 0.18, cloudTopMat],
    [0, 0.74, 1.47, 0.12, 0.12, 0.13, cloudTopMat],
    // Curled stern puffs (-Z)
    [0, 0.28, -1.16, 0.28, 0.2, 0.28, cloudTopMat],
    [0, 0.47, -1.32, 0.19, 0.18, 0.19, cloudTopMat],
    // Left & Right scalloped cloud gunwale puffs
    [-0.5, 0.24, 0.82, 0.24, 0.18, 0.32, cloudTopMat],
    [-0.6, 0.23, 0.34, 0.27, 0.19, 0.36, cloudTopMat],
    [-0.6, 0.23, -0.18, 0.27, 0.19, 0.36, cloudTopMat],
    [-0.5, 0.24, -0.7, 0.24, 0.18, 0.32, cloudTopMat],
    [0.5, 0.24, 0.82, 0.24, 0.18, 0.32, cloudTopMat],
    [0.6, 0.23, 0.34, 0.27, 0.19, 0.36, cloudTopMat],
    [0.6, 0.23, -0.18, 0.27, 0.19, 0.36, cloudTopMat],
    [0.5, 0.24, -0.7, 0.24, 0.18, 0.32, cloudTopMat],
  ];
  for (const [lx, ly, lz, sx, sy, sz, mat] of cloudScallops) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), mat);
    puff.position.set(lx, ly, lz);
    puff.scale.set(sx, sy, sz);
    boatPivot.add(puff);
    rayTargets.push(puff);
  }

  // Swept Cloud-Wing Tail Fins ("Cánh Mây Lướt Gió") flanking the stern
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.28, 0.08, 0.56, 0.22, 0.72, 0.42);
  wingShape.bezierCurveTo(0.56, 0.36, 0.4, 0.28, 0.26, 0.22);
  wingShape.bezierCurveTo(0.42, 0.2, 0.54, 0.18, 0.6, 0.14);
  wingShape.bezierCurveTo(0.38, 0.1, 0.22, 0.04, 0, -0.06);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 12,
  });
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(wingGeo, cloudWingMat);
    wing.position.set(side * 0.42, 0.26, -0.78);
    if (side > 0) {
      wing.rotation.set(0.18, 0.72, 0.12);
    } else {
      wing.rotation.set(-0.18, Math.PI - 0.72, -0.12);
    }
    boatPivot.add(wing);
  }

  // Graceful Double Golden Gunwale Trim Rails + Decorative Hull Filigree Wave
  for (const side of [-1, 1]) {
    const topRailPts = [
      new THREE.Vector3(side * 0.14, 0.52, -1.32),
      new THREE.Vector3(side * 0.48, 0.41, -0.78),
      new THREE.Vector3(side * 0.62, 0.39, 0.04),
      new THREE.Vector3(side * 0.5, 0.41, 0.84),
      new THREE.Vector3(side * 0.16, 0.72, 1.48),
    ];
    const topRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topRailPts), 24, 0.03, 8, false),
      goldMat,
    );
    const waveRailPts = [
      new THREE.Vector3(side * 0.32, 0.22, -0.98),
      new THREE.Vector3(side * 0.58, 0.14, -0.4),
      new THREE.Vector3(side * 0.62, 0.2, 0.22),
      new THREE.Vector3(side * 0.5, 0.16, 0.82),
      new THREE.Vector3(side * 0.2, 0.36, 1.32),
    ];
    const waveRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(waveRailPts), 22, 0.018, 7, false),
      brassMat,
    );
    boatPivot.add(topRail, waveRail);
  }

  // 3. Cozy Interior: Curved Teak Floorboards + Plush Velvet Bench + Cloud & Moon Pillows
  const cockpitDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.38, 0.06, 16),
    teakDarkMat,
  );
  cockpitDeck.scale.set(0.96, 1, 2.05);
  cockpitDeck.position.set(0, 0.19, 0.02);
  boatPivot.add(cockpitDeck);

  // Visible warm teak deck slats
  for (let p = 0; p < 5; p++) {
    const px = -0.22 + p * 0.11;
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.024, 1.44 - Math.abs(px) * 1.1),
      p % 2 === 0 ? teakMat : teakDarkMat,
    );
    slat.position.set(px, 0.225, 0.05);
    boatPivot.add(slat);
  }

  // Velvet cockpit bench + piped trim + plush pillows
  const seatBench = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 14, 10),
    velvetMat,
  );
  seatBench.scale.set(1.0, 0.25, 1.38);
  seatBench.position.set(0, 0.27, -0.18);
  boatPivot.add(seatBench);
  rayTargets.push(seatBench);

  const seatPiping = new THREE.Mesh(
    new THREE.TorusGeometry(0.355, 0.02, 6, 20),
    velvetTrimMat,
  );
  seatPiping.rotation.x = Math.PI / 2;
  seatPiping.scale.set(0.98, 1.35, 1);
  seatPiping.position.set(0, 0.29, -0.18);
  boatPivot.add(seatPiping);

  const backrest = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 0.38, 6, 10),
    velvetDeepMat,
  );
  backrest.rotation.z = Math.PI / 2;
  backrest.position.set(0, 0.39, -0.68);
  boatPivot.add(backrest);

  // Cute decorative mini throw pillows
  const leftPillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.14, 0.1),
    velvetTrimMat,
  );
  leftPillow.position.set(-0.2, 0.38, -0.56);
  leftPillow.rotation.set(-0.32, 0.28, 0.15);
  const rightPillow = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 10, 8),
    goldMat,
  );
  rightPillow.scale.set(1.1, 0.85, 0.65);
  rightPillow.position.set(0.18, 0.37, -0.55);
  boatPivot.add(leftPillow, rightPillow);

  // Miniature Brass Compass Pedestal & Coiled Rope at Bow Floor
  const compassStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.068, 0.24, 10),
    brassMat,
  );
  compassStand.position.set(0, 0.34, 0.66);
  const compassRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.014, 6, 14),
    goldMat,
  );
  compassRim.rotation.x = Math.PI / 2 - 0.35;
  compassRim.position.set(0, 0.47, 0.66);
  const compassDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.062, 0.018, 12),
    ivoryMat,
  );
  compassDial.rotation.x = -0.35;
  compassDial.position.set(0, 0.47, 0.66);
  const compassJewel = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.022, 0),
    tealEnamelMat,
  );
  compassJewel.position.set(0, 0.485, 0.66);
  boatPivot.add(compassStand, compassRim, compassDial, compassJewel);

  const ropeCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.024, 6, 14),
    goldMat,
  );
  ropeCoil.rotation.x = Math.PI / 2;
  ropeCoil.position.set(0.22, 0.25, 0.72);
  boatPivot.add(ropeCoil);

  // 4. Delicate Golden Star-Arch Over the Stern Draped with Sky Ribbons & Star Crest
  const archPts = [
    new THREE.Vector3(-0.46, 0.38, -0.78),
    new THREE.Vector3(-0.44, 0.92, -0.82),
    new THREE.Vector3(0.0, 1.16, -0.84),
    new THREE.Vector3(0.44, 0.92, -0.82),
    new THREE.Vector3(0.46, 0.38, -0.78),
  ];
  const sternArch = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 24, 0.024, 8, false),
    goldMat,
  );
  boatPivot.add(sternArch);

  // Star Crest medallion at apex of the Stern Arch
  const archCrestRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.013, 6, 16),
    brassMat,
  );
  archCrestRing.position.set(0, 1.16, -0.84);
  const archStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.048, 0),
    lanternGlowMat,
  );
  archStar.position.set(0, 1.16, -0.84);
  boatPivot.add(archCrestRing, archStar);

  // Draped pastel sky ribbons along the Stern Arch
  for (const side of [-1, 1]) {
    const ribPts = [
      new THREE.Vector3(0, 1.12, -0.84),
      new THREE.Vector3(side * 0.24, 0.95, -0.83),
      new THREE.Vector3(side * 0.44, 0.84, -0.82),
    ];
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 12, 0.018, 6, false),
      ribbonMat,
    );
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), lanternGlowMat);
    orb.position.set(side * 0.43, 0.78, -0.82);
    boatPivot.add(rib, orb);
  }

  // 5. Sweeping Swan-Neck Golden Bowsprit + Swaying Star-Glass Sky Lantern at Prow
  const bowspritPts = [
    new THREE.Vector3(0, 0.62, 1.42),
    new THREE.Vector3(0, 0.88, 1.66),
    new THREE.Vector3(0, 1.06, 1.88),
    new THREE.Vector3(0, 0.98, 2.02),
  ];
  const bowsprit = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bowspritPts), 18, 0.026, 8, false),
    brassMat,
  );
  const bowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.014, 6, 14),
    goldMat,
  );
  bowRing.position.set(0, 0.96, 2.02);
  boatPivot.add(bowsprit, bowRing);

  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0, 0.94, 2.02);
  const lChain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.007, 0.007, 0.14, 6),
    goldMat,
  );
  lChain.position.y = -0.07;
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.098, 0.085, 8), brassMat);
  lCap.position.y = -0.15;
  const lGlass = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.096, 1),
    lanternGlowMat,
  );
  lGlass.scale.set(0.9, 1.24, 0.9);
  lGlass.position.y = -0.26;
  const lCage = new THREE.Mesh(
    new THREE.TorusGeometry(0.092, 0.009, 6, 16),
    goldMat,
  );
  lCage.rotation.x = Math.PI / 2;
  lCage.position.y = -0.26;
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.028, 0.055, 8), brassMat);
  lBase.position.y = -0.36;
  lanternPivot.add(lChain, lCap, lGlass, lCage, lBase);
  boatPivot.add(lanternPivot);

  // 6. Exquisite Hand-Crafted Oars ("Mái Chèo Tinh Xảo") with Seamless Leaf Blades & Gold Rim
  // Blade shape originates at (0, 0) neck and sweeps down to (0, -0.68) tip — zero gap!
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.bezierCurveTo(0.055, -0.05, 0.155, -0.2, 0.145, -0.4);
  bladeShape.bezierCurveTo(0.135, -0.56, 0.055, -0.66, 0, -0.68);
  bladeShape.bezierCurveTo(-0.055, -0.66, -0.135, -0.56, -0.145, -0.4);
  bladeShape.bezierCurveTo(-0.155, -0.2, -0.055, -0.05, 0, 0);

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 16,
  });
  // Center only Z thickness so local y = 0 sits cleanly inside the neck ferrule
  bladeGeo.translate(0, 0, -0.01);

  // Inner enamel inset leaf shape
  const enamelShape = new THREE.Shape();
  enamelShape.moveTo(0, -0.16);
  enamelShape.bezierCurveTo(0.045, -0.22, 0.105, -0.34, 0.095, -0.46);
  enamelShape.bezierCurveTo(0.085, -0.56, 0.035, -0.61, 0, -0.625);
  enamelShape.bezierCurveTo(-0.035, -0.61, -0.085, -0.56, -0.095, -0.46);
  enamelShape.bezierCurveTo(-0.105, -0.34, -0.045, -0.22, 0, -0.16);
  const enamelGeo = new THREE.ExtrudeGeometry(enamelShape, {
    depth: 0.03,
    bevelEnabled: false,
    curveSegments: 14,
  });
  enamelGeo.translate(0, 0, -0.015);

  // Fine golden filigree edge trim tracing the outer leaf contour cleanly
  const trimPts = [
    new THREE.Vector3(0, -0.02, 0.015),
    new THREE.Vector3(0.09, -0.16, 0.015),
    new THREE.Vector3(0.142, -0.38, 0.015),
    new THREE.Vector3(0.085, -0.58, 0.015),
    new THREE.Vector3(0, -0.67, 0.015),
    new THREE.Vector3(-0.085, -0.58, 0.015),
    new THREE.Vector3(-0.142, -0.38, 0.015),
    new THREE.Vector3(-0.09, -0.16, 0.015),
    new THREE.Vector3(0, -0.02, 0.015),
  ];
  const bladeRimGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(trimPts, true),
    28,
    0.0085,
    6,
    true,
  );

  const buildExquisiteOar = (side: -1 | 1): THREE.Group => {
    // Swan-neck Brass Oarlock pedestal anchored cleanly on gunwale
    const lockGroup = new THREE.Group();
    lockGroup.position.set(side * 0.62, 0.4, 0.14);

    const lockBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.048, 0.04, 10),
      goldMat,
    );
    const lockPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.028, 0.09, 8),
      brassMat,
    );
    lockPin.position.y = 0.05;
    const lockU = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.014, 6, 12, Math.PI),
      goldMat,
    );
    lockU.position.y = 0.1;
    lockU.rotation.z = Math.PI;
    lockU.rotation.y = Math.PI / 2;
    lockGroup.add(lockBase, lockPin, lockU);
    boatPivot.add(lockGroup);

    // Animated Oar Pivot centered in the oarlock cradle
    const oarPivot = new THREE.Group();
    oarPivot.position.set(side * 0.62, 0.49, 0.14);
    oarPivot.rotation.set(0.28, side * 0.18, side * 0.94);

    const oarStick = new THREE.Group();

    // Long slender mahogany-amber shaft (local Y: +0.58 grip -> -0.78 blade neck)
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.025, 1.38, 12),
      oarWoodMat,
    );
    shaft.position.y = -0.09;
    oarStick.add(shaft);

    // Ergonomic Ivory T-Handle & Brass Pommel Gem
    const gripCross = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.023, 0.13, 6, 8),
      ivoryMat,
    );
    gripCross.rotation.z = Math.PI / 2;
    gripCross.position.y = 0.61;
    const gripEndLeft = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), goldMat);
    gripEndLeft.position.set(-0.085, 0.61, 0);
    const gripEndRight = gripEndLeft.clone();
    gripEndRight.position.x = 0.085;
    const pommelRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.028, 0.008, 6, 12),
      goldMat,
    );
    pommelRing.rotation.x = Math.PI / 2;
    pommelRing.position.y = 0.53;
    oarStick.add(gripCross, gripEndLeft, gripEndRight, pommelRing);

    // Delicate gold & turquoise ornamental sleeve rings around oarlock & blade neck
    for (const [ry, rMat] of [
      [0.06, goldMat],
      [0.0, tealEnamelMat],
      [-0.06, goldMat],
      [-0.72, goldMat],
      [-0.765, tealEnamelMat],
      [-0.81, goldMat],
    ] as [number, THREE.Material][]) {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.029, 0.0085, 6, 14),
        rMat,
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = ry;
      oarStick.add(collar);
    }

    // Seamless Sculpted Leaf Blade seated directly into the neck collar (y = -0.78)
    const bladeGroup = new THREE.Group();
    bladeGroup.position.set(0, -0.78, 0);
    oarStick.add(bladeGroup);

    const bladeMesh = new THREE.Mesh(bladeGeo, ivoryMat);
    const enamelMesh = new THREE.Mesh(enamelGeo, tealEnamelMat);
    const frontRim = new THREE.Mesh(bladeRimGeo, goldMat);
    const backRim = new THREE.Mesh(bladeRimGeo, goldMat);
    backRim.position.z = -0.03;

    const bladeRib = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.011, 0.5, 5, 8),
      goldMat,
    );
    bladeRib.position.set(0, -0.28, 0);

    // Golden crescent filigree & luminous star gem centered on both sides of blade
    for (const faceZ of [0.022, -0.022]) {
      const crest = new THREE.Mesh(
        new THREE.TorusGeometry(0.046, 0.0075, 6, 14, Math.PI * 1.4),
        goldMat,
      );
      crest.position.set(0, -0.44, faceZ);
      crest.rotation.z = -Math.PI * 0.2;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.019, 0),
        lanternGlowMat,
      );
      gem.position.set(0, -0.44, faceZ + (faceZ > 0 ? 0.004 : -0.004));
      bladeGroup.add(crest, gem);
    }

    bladeGroup.add(bladeMesh, enamelMesh, frontRim, backRim, bladeRib);
    rayTargets.push(bladeMesh, enamelMesh);

    oarPivot.add(oarStick);
    boatPivot.add(oarPivot);
    return oarPivot;
  };

  const leftOarPivot = buildExquisiteOar(-1);
  const rightOarPivot = buildExquisiteOar(1);

  // 7. Twinkling Golden Star Sparkles gently orbiting the Cloud Boat
  const starMotes: {
    mesh: THREE.Mesh;
    radius: number;
    baseY: number;
    speed: number;
    phase: number;
  }[] = [];
  for (let i = 0; i < 6; i++) {
    const mote = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.036, 0),
      starMoteMat,
    );
    boatPivot.add(mote);
    starMotes.push({
      mesh: mote,
      radius: 0.92 + (i % 3) * 0.22,
      baseY: 0.28 + (i % 2) * 0.42,
      speed: 0.55 + (i % 3) * 0.16,
      phase: (i / 6) * Math.PI * 2,
    });
  }

  // 8. Invisible Generous Tap Hitbox for reliable clicking anywhere on the boat/oars
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.8, 3.4),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.45;
  boatPivot.add(hitProxy);
  rayTargets.push(hitProxy);

  parentGroup.add(root);

  return {
    anchor: {
      x,
      y: gy + 2.18,
      z,
      groundX,
      groundZ,
    },
    rayTargets,
    update: (elapsed: number) => {
      // Gentle multi-harmonic hovering ("lấp lửng nhẹ")
      boatPivot.position.y =
        Math.sin(elapsed * 1.6) * 0.11 + Math.cos(elapsed * 0.9) * 0.032;
      boatPivot.rotation.z = Math.sin(elapsed * 1.15) * 0.038;
      boatPivot.rotation.x = Math.cos(elapsed * 1.32) * 0.024;

      // Peaceful slow sky-rowing cadence on both ornate oars
      const sweep = Math.sin(elapsed * 1.35);
      const lift = Math.cos(elapsed * 1.35);
      leftOarPivot.rotation.x = 0.28 + sweep * 0.14;
      leftOarPivot.rotation.z = -0.94 - lift * 0.09;
      rightOarPivot.rotation.x = 0.28 + sweep * 0.14;
      rightOarPivot.rotation.z = 0.94 + lift * 0.09;

      // Gentle lantern pendulum swing
      lanternPivot.rotation.z = Math.sin(elapsed * 1.9) * 0.09;
      lanternPivot.rotation.x = Math.cos(elapsed * 1.45) * 0.06;

      // Twinkling orbiting starlight motes
      for (let i = 0; i < starMotes.length; i++) {
        const sm = starMotes[i];
        const ang = elapsed * sm.speed + sm.phase;
        sm.mesh.position.set(
          Math.cos(ang) * sm.radius * 0.85,
          sm.baseY + Math.sin(elapsed * 2.2 + sm.phase) * 0.1,
          Math.sin(ang) * sm.radius * 1.35,
        );
        sm.mesh.rotation.y = elapsed * 2.4 + sm.phase;
        const twinkle = 0.72 + Math.sin(elapsed * 4.5 + sm.phase * 2) * 0.36;
        sm.mesh.scale.setScalar(twinkle);
      }

      // Subtle breathing drift on underside vapor puffs
      for (let i = 0; i < vaporPuffs.length; i++) {
        const vp = vaporPuffs[i];
        const bob = Math.sin(elapsed * 1.85 + vp.phase);
        vp.mesh.position.set(
          vp.bx + Math.cos(elapsed * 0.9 + vp.phase) * 0.04,
          vp.by + bob * 0.045,
          vp.bz + Math.sin(elapsed * 0.8 + vp.phase) * 0.04,
        );
        const s = 1 + bob * 0.07;
        vp.mesh.scale.set(
          vp.baseScale[0] * s,
          vp.baseScale[1] * (1 - bob * 0.05),
          vp.baseScale[2] * s,
        );
      }
    },
  };
}


