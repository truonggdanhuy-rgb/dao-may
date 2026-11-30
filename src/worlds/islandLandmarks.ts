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
