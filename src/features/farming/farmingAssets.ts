import * as THREE from 'three';
import { createToonMaterial } from '../../engine/materials';
import { CropMutationVariant, getCropById } from './farmingCatalog';

/**
 * Garden Hoe (wood or stone tier) anchored at grip (0,0,0), shaft extending +Y, blade +Z.
 * Sculpted ash-wood handle, leather grip wrap, pinned ferrule collar & beveled weeding blade.
 */
export function buildHoeMesh(
  tier: 'wood' | 'stone' | 'iron' | 'gold' = 'wood',
): THREE.Group {
  const g = new THREE.Group();
  const isStone = tier === 'stone';
  const isIron = tier === 'iron';
  const isGold = tier === 'gold';

  const shaftMat = createToonMaterial(
    isGold ? '#6B3418' : isIron ? '#6E4629' : isStone ? '#845431' : '#C88D55',
  );
  const gripMat = createToonMaterial(
    isGold ? '#4A2210' : isIron ? '#4E311D' : isStone ? '#5C3A21' : '#9E6639',
  );
  const collarMat = createToonMaterial(
    isGold ? '#FDE047' : isIron ? '#E2E8F0' : isStone ? '#CBD5E1' : '#D4A045',
  );
  const bladeMat = createToonMaterial(
    isGold ? '#EAB308' : isIron ? '#94A3B8' : isStone ? '#7B8998' : '#8A522B',
  );
  const edgeMat = createToonMaterial(
    isGold ? '#FEF08A' : isIron ? '#E2E8F0' : isStone ? '#CBD5E1' : '#C78A52',
  );
  const rivetMat = createToonMaterial(isGold ? '#FFFBEB' : '#FACC15');

  // Tapered main ash handle + stitched grip sleeve
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.031, 0.78, 12),
    shaftMat,
  );
  shaft.position.y = 0.27;
  g.add(shaft);

  const gripSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.033, 0.24, 12),
    gripMat,
  );
  gripSleeve.position.y = 0.02;
  g.add(gripSleeve);

  for (const ry of [-0.07, 0.02, 0.11]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.032, 0.005, 6, 12),
      collarMat,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    g.add(ring);
  }

  const pommel = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 10, 8),
    collarMat,
  );
  pommel.scale.set(1, 0.8, 1);
  pommel.position.y = -0.125;
  g.add(pommel);

  // Flanged socket collar + side rivets
  const socketCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.095, 12),
    collarMat,
  );
  socketCollar.position.y = 0.635;
  g.add(socketCollar);

  for (const sx of [-0.042, 0.042]) {
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), rivetMat);
    rivet.position.set(sx, 0.635, 0);
    g.add(rivet);
  }

  // Swan-neck curved tang extending forward to blade
  const tang = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.036, 0.13),
    collarMat,
  );
  tang.position.set(0, 0.648, 0.068);
  tang.rotation.x = 0.14;
  g.add(tang);

  // Beveled trapezoidal garden weeding blade + sharp honed edge tip
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.015, 0.02);
  bladeShape.lineTo(0.11, 0.015);
  bladeShape.quadraticCurveTo(0.165, -0.005, 0.155, -0.165);
  bladeShape.lineTo(0.078, -0.15);
  bladeShape.quadraticCurveTo(0.085, -0.045, -0.015, -0.024);
  bladeShape.closePath();

  const bladeWidth = isGold ? 0.175 : isIron ? 0.168 : isStone ? 0.16 : 0.14;
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: bladeWidth,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -bladeWidth * 0.5);
  bladeGeo.rotateY(-Math.PI / 2);

  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.position.set(0, 0.64, 0.09);
  g.add(blade);

  // Crisp honed cutting tip strip along bottom edge
  const edgeStrip = new THREE.Mesh(
    new THREE.BoxGeometry(bladeWidth + 0.014, 0.032, 0.026),
    edgeMat,
  );
  edgeStrip.position.set(0, 0.488, 0.212);
  edgeStrip.rotation.x = 0.25;
  g.add(edgeStrip);

  g.scale.setScalar(1.08);
  return g;
}

/**
 * Cute Animal Crossing-style Enamel Watering Can anchored at top/rear handle grip (0,0,0),
 * spout pointing +Z.
 */
export function buildWateringCanMesh(): THREE.Group {
  const g = new THREE.Group();
  const canMat = createToonMaterial('#5BC0BE');
  const trimMat = createToonMaterial('#FFF7E8');
  const brassMat = createToonMaterial('#F5B841');

  // Container group offset forward-down so character's hand grips the arched handle cleanly
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, -0.13, 0.08);

  // Rounded Lathe watering can body (strictly ascending Y)
  const canPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.125, 0.005),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.115, 0.25),
    new THREE.Vector2(0.085, 0.27),
    new THREE.Vector2(0.001, 0.27),
  ];
  const canMesh = new THREE.Mesh(new THREE.LatheGeometry(canPts, 16), canMat);
  bodyGroup.add(canMesh);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.098, 0.014, 6, 16),
    trimMat,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.265;
  bodyGroup.add(rim);

  // Arched carry handle wrapping over top & back
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.23, 0.04),
    new THREE.Vector3(0, 0.34, -0.02),
    new THREE.Vector3(0, 0.25, -0.14),
    new THREE.Vector3(0, 0.08, -0.125),
  ]);
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 14, 0.016, 8, false),
    trimMat,
  );
  bodyGroup.add(handle);

  // Long angled spout pointing +Z
  const spout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.034, 0.24, 10),
    canMat,
  );
  spout.position.set(0, 0.15, 0.17);
  spout.rotation.x = Math.PI * 0.31;
  bodyGroup.add(spout);

  // Brass rose sprinkler head at spout tip
  const rose = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.022, 0.045, 10),
    brassMat,
  );
  rose.position.set(0, 0.225, 0.28);
  rose.rotation.x = Math.PI * 0.31;
  bodyGroup.add(rose);

  // Cute leaf emblem on side
  const emblem = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 8, 6),
    brassMat,
  );
  emblem.scale.set(0.35, 1.1, 0.8);
  emblem.position.set(0.132, 0.13, 0);
  bodyGroup.add(emblem);

  g.add(bodyGroup);
  return g;
}

function applyMutationVisual(
  group: THREE.Group,
  mutation: CropMutationVariant,
  cropId = '',
) {
  if (mutation === 'normal') return;
  if (mutation === 'giant') {
    const giantMult =
      cropId === 'pumpkin'
        ? 2.15
        : cropId === 'strawberry' || cropId === 'carrot'
          ? 2.02
          : cropId === 'corn' || cropId === 'wheat' || cropId === 'tomato'
            ? 1.72
            : 1.85;
    group.scale.multiplyScalar(giantMult);
    return;
  }
  const rainbowColors = [0xff7eb3, 0xffd166, 0x7ae582, 0x64dfdf, 0xb388eb];
  let idx = 0;
  group.traverse((node) => {
    const m = node as THREE.Mesh;
    if (!m.isMesh) return;
    const mat = m.material as THREE.MeshToonMaterial;
    if (!mat || !mat.color) return;
    if (mutation === 'gold') {
      mat.color.lerp(new THREE.Color('#FACC15'), 0.65);
      if ('emissive' in mat) {
        mat.emissive.set('#CA8A04');
        mat.emissiveIntensity = 0.25;
      }
    } else if (mutation === 'rainbow') {
      const hex = rainbowColors[idx % rainbowColors.length];
      idx++;
      mat.color.lerp(new THREE.Color(hex), 0.72);
      if ('emissive' in mat) {
        mat.emissive.setHex(hex);
        mat.emissiveIntensity = 0.2;
      }
    }
  });
}

function buildFlowerHeadMesh(
  species: 'tulip' | 'rose',
  petalHex: string,
  stemHeight = 0.34,
): THREE.Group {
  const g = new THREE.Group();
  const stemMat = createToonMaterial('#4D9B46');
  const petalMat = createToonMaterial(petalHex);
  const darkCenter = createToonMaterial('#FACC15');

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.024, stemHeight, 7),
    stemMat,
  );
  stem.position.y = stemHeight * 0.5;
  g.add(stem);

  for (const s of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), stemMat);
    leaf.scale.set(1.35, 0.28, 0.7);
    leaf.position.set(s * 0.068, stemHeight * 0.42, 0);
    leaf.rotation.z = -s * 0.55;
    g.add(leaf);
  }

  const headY = stemHeight + 0.035;
  if (species === 'tulip') {
    const cup = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 12, 9),
      petalMat,
    );
    cup.scale.set(0.95, 1.32, 0.95);
    cup.position.y = headY;
    g.add(cup);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.086, 6), petalMat);
      tip.position.set(Math.cos(a) * 0.044, headY + 0.068, Math.sin(a) * 0.044);
      tip.rotation.z = -Math.cos(a) * 0.22;
      tip.rotation.x = Math.sin(a) * 0.22;
      g.add(tip);
    }
  } else {
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 9), petalMat);
    core.position.y = headY;
    g.add(core);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.06, 9, 7), petalMat);
      petal.scale.set(1.08, 0.96, 0.56);
      petal.position.set(Math.cos(a) * 0.058, headY - 0.006, Math.sin(a) * 0.058);
      petal.rotation.y = -a + Math.PI / 2;
      g.add(petal);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 6), darkCenter);
    center.position.y = headY + 0.055;
    g.add(center);
  }
  return g;
}

/**
 * Builds lush, oversized & immediately recognizable 3D crops across all growth stages.
 */
export function buildCropStageMesh(
  cropId: string,
  stageIndex: 0 | 1 | 2,
  mutation: CropMutationVariant = 'normal',
): THREE.Group {
  const g = new THREE.Group();
  const stemMat = createToonMaterial('#5DBB63');
  const leafDarkMat = createToonMaterial('#3B9447');
  const whiteMat = createToonMaterial('#FFFDF7');

  if (stageIndex === 0) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.16, 7), stemMat);
    stem.position.y = 0.08;
    g.add(stem);
    for (const s of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.075, 9, 7), stemMat);
      leaf.scale.set(1.3, 0.36, 0.78);
      leaf.position.set(s * 0.072, 0.15, 0);
      leaf.rotation.z = -s * 0.36;
      g.add(leaf);
    }
    return g;
  }

  if (stageIndex === 1) {
    const count = 6;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 9, 7),
        i % 2 === 0 ? stemMat : leafDarkMat,
      );
      leaf.scale.set(1.38, 0.42, 0.84);
      leaf.position.set(Math.cos(a) * 0.12, 0.16 + (i % 2) * 0.05, Math.sin(a) * 0.12);
      leaf.rotation.y = -a;
      leaf.rotation.z = 0.44;
      g.add(leaf);
    }
    if (cropId === 'strawberry') {
      for (const [fx, fz] of [
        [-0.08, 0.1],
        [0.09, -0.07],
      ]) {
        const bl = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), whiteMat);
        bl.position.set(fx, 0.25, fz);
        g.add(bl);
      }
    } else if (cropId === 'tomato') {
      const stake = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.026, 0.44, 7),
        createToonMaterial('#8B5A3C'),
      );
      stake.position.y = 0.22;
      g.add(stake);
    } else if (cropId === 'corn' || cropId === 'wheat') {
      for (const ox of [-0.08, 0.08]) {
        const stalk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.042, 0.44, 8),
          stemMat,
        );
        stalk.position.set(ox, 0.22, 0);
        g.add(stalk);
      }
    } else if (cropId === 'carrot') {
      for (const cx of [-0.08, 0.08]) {
        const tip = new THREE.Mesh(
          new THREE.ConeGeometry(0.055, 0.1, 8),
          createToonMaterial('#F97316'),
        );
        tip.rotation.x = Math.PI;
        tip.position.set(cx, 0.045, 0);
        g.add(tip);
      }
    } else if (cropId === 'pumpkin') {
      const bud = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 10, 8),
        createToonMaterial('#65A30D'),
      );
      bud.scale.set(1.15, 0.85, 1.15);
      bud.position.set(0, 0.11, 0);
      g.add(bud);
    } else {
      const def = getCropById(cropId);
      if (def?.isFlower) {
        const bud = new THREE.Mesh(
          new THREE.SphereGeometry(0.068, 8, 6),
          createToonMaterial(def.color),
        );
        bud.position.y = 0.28;
        g.add(bud);
      }
    }
    return g;
  }

  // Stage 2: Rich, unmistakable, lush ripe 3D crops!
  switch (cropId) {
    case 'strawberry': {
      // Rich strawberry cluster ("chùm dâu") with bright red berries, yellow seed dots & calyx crowns
      const berryMat = createToonMaterial('#EF4444');
      const seedMat = createToonMaterial('#FEF08A');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 9, 7),
          i % 2 === 0 ? leafDarkMat : stemMat,
        );
        leaf.scale.set(1.35, 0.36, 0.9);
        leaf.position.set(Math.cos(a) * 0.20, 0.11, Math.sin(a) * 0.20);
        leaf.rotation.y = -a;
        leaf.rotation.z = 0.24;
        g.add(leaf);
      }
      const centerStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.035, 0.28, 7),
        leafDarkMat,
      );
      centerStem.position.y = 0.14;
      g.add(centerStem);

      const berrySpots: [number, number, number, number][] = [
        [-0.17, 0.19, 0.16, 1.15],
        [0.18, 0.20, 0.14, 1.18],
        [0.02, 0.22, -0.19, 1.12],
        [-0.14, 0.24, -0.11, 0.98],
        [0.08, 0.30, 0.05, 1.24],
      ];
      for (const [bx, by, bz, sc] of berrySpots) {
        const bGroup = new THREE.Group();
        bGroup.position.set(bx, by, bz);
        bGroup.scale.setScalar(sc);
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), berryMat);
        berry.scale.set(0.92, 1.16, 0.92);
        const crown = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.055, 6), stemMat);
        crown.rotation.x = Math.PI;
        crown.position.y = 0.11;
        bGroup.add(berry, crown);
        for (let si = 0; si < 4; si++) {
          const sa = (si / 4) * Math.PI * 2 + 0.3;
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.016, 5, 5), seedMat);
          dot.position.set(Math.cos(sa) * 0.085, -0.01 + (si % 2) * 0.035, Math.sin(sa) * 0.085);
          bGroup.add(dot);
        }
        g.add(bGroup);
      }
      for (const [fx, fy, fz] of [
        [-0.08, 0.33, 0.09],
        [0.14, 0.29, -0.09],
      ]) {
        const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), whiteMat);
        blossom.scale.set(1.15, 0.55, 1.15);
        blossom.position.set(fx, fy, fz);
        const centerDot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), seedMat);
        centerDot.position.set(fx, fy + 0.022, fz);
        g.add(blossom, centerDot);
      }
      break;
    }

    case 'wheat': {
      // Dense 11-stalk golden wheat bundle with plump grain spikes
      const goldMat = createToonMaterial('#FACC15');
      const amberMat = createToonMaterial('#EAB308');
      const stalkMat = createToonMaterial('#D9A441');
      for (let i = 0; i < 11; i++) {
        const ring = i === 0 ? 0 : i <= 5 ? 0.12 : 0.22;
        const angle = i <= 5 ? ((i - 1) / 5) * Math.PI * 2 : ((i - 6) / 5) * Math.PI * 2 + 0.35;
        const px = Math.cos(angle) * ring;
        const pz = Math.sin(angle) * ring;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.025, 0.54, 7),
          stalkMat,
        );
        stem.position.set(px, 0.27, pz);
        stem.rotation.z = -px * 0.55;
        stem.rotation.x = pz * 0.55;
        g.add(stem);

        const ear = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.048, 0.18, 5, 8),
          i % 2 === 0 ? goldMat : amberMat,
        );
        ear.position.set(px * 1.3, 0.58, pz * 1.3);
        ear.rotation.z = -px * 0.68;
        ear.rotation.x = pz * 0.68;
        g.add(ear);
      }
      break;
    }

    case 'carrot': {
      // 4 plump orange carrots protruding proudly out of soil under rich feathery foliage
      const carrotMat = createToonMaterial('#F97316');
      const spots: [number, number, number][] = [
        [-0.16, 0.14, 1.15],
        [0.16, 0.12, 1.1],
        [-0.12, -0.16, 1.05],
        [0.14, -0.15, 1.2],
      ];
      for (const [cx, cz, cScale] of spots) {
        const cGroup = new THREE.Group();
        cGroup.position.set(cx, 0, cz);
        cGroup.scale.setScalar(cScale);
        const rootBody = new THREE.Mesh(
          new THREE.ConeGeometry(0.105, 0.24, 12),
          carrotMat,
        );
        rootBody.rotation.x = Math.PI;
        rootBody.position.y = 0.085;
        const crownDome = new THREE.Mesh(
          new THREE.SphereGeometry(0.102, 10, 8),
          carrotMat,
        );
        crownDome.scale.set(1, 0.58, 1);
        crownDome.position.y = 0.185;
        cGroup.add(rootBody, crownDome);

        for (let k = 0; k < 4; k++) {
          const ka = (k / 4) * Math.PI * 2 + 0.4;
          const frond = new THREE.Mesh(
            new THREE.ConeGeometry(0.056, 0.30, 6),
            k % 2 === 0 ? stemMat : leafDarkMat,
          );
          frond.position.set(Math.cos(ka) * 0.045, 0.33, Math.sin(ka) * 0.045);
          frond.rotation.z = -Math.cos(ka) * 0.32;
          frond.rotation.x = Math.sin(ka) * 0.32;
          cGroup.add(frond);
        }
        g.add(cGroup);
      }
      break;
    }

    case 'tomato': {
      // Wooden trellis post + lush bush + 6 shiny red cherry tomatoes
      const stakeMat = createToonMaterial('#8B5A3C');
      const redMat = createToonMaterial('#EF4444');
      for (const sx of [-0.14, 0.14]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.026, 0.68, 7),
          stakeMat,
        );
        post.position.set(sx, 0.34, 0);
        g.add(post);
      }
      const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.036, 0.036), stakeMat);
      crossBar.position.set(0, 0.52, 0);
      g.add(crossBar);

      for (const [bx, by, bz, br] of [
        [0, 0.34, 0, 0.25],
        [-0.14, 0.26, 0.08, 0.18],
        [0.14, 0.3, -0.06, 0.18],
      ]) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), leafDarkMat);
        bush.position.set(bx, by, bz);
        g.add(bush);
      }

      const tSpots: [number, number, number, number][] = [
        [-0.20, 0.30, 0.18, 0.095],
        [0.19, 0.38, 0.16, 0.10],
        [0.04, 0.24, -0.22, 0.095],
        [-0.12, 0.48, -0.10, 0.09],
        [0.18, 0.21, -0.16, 0.088],
        [0.0, 0.46, 0.20, 0.095],
      ];
      for (const [tx, ty, tz, tr] of tSpots) {
        const tom = new THREE.Mesh(new THREE.SphereGeometry(tr, 11, 9), redMat);
        tom.position.set(tx, ty, tz);
        const calyx = new THREE.Mesh(new THREE.ConeGeometry(tr * 0.45, 0.04, 5), stemMat);
        calyx.position.set(tx, ty + tr * 0.9, tz);
        g.add(tom, calyx);
      }
      break;
    }

    case 'corn': {
      // 3 tall sturdy corn stalks with golden tassels & 4 plump open-husk yellow cobs
      const cobMat = createToonMaterial('#FACC15');
      const huskMat = createToonMaterial('#84CC16');
      const tasselMat = createToonMaterial('#EAB308');
      const stalks: [number, number, number][] = [
        [-0.13, 0.08, 0.78],
        [0.14, 0.04, 0.84],
        [0.0, -0.14, 0.80],
      ];
      stalks.forEach(([ox, oz, h], idx) => {
        const stalk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.052, h, 8),
          stemMat,
        );
        stalk.position.set(ox, h * 0.5, oz);
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), tasselMat);
        tassel.position.set(ox, h + 0.05, oz);
        g.add(stalk, tassel);

        for (const side of [-1, 1]) {
          const leafBlade = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), leafDarkMat);
          leafBlade.scale.set(1.5, 0.22, 0.55);
          leafBlade.position.set(ox + side * 0.12, h * 0.55, oz);
          leafBlade.rotation.z = -side * 0.5;
          g.add(leafBlade);
        }

        const dirX = idx === 0 ? -1 : idx === 1 ? 1 : 0.6;
        const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.18, 5, 10), cobMat);
        cob.position.set(ox + dirX * 0.09, h * 0.52, oz + 0.075);
        cob.rotation.z = -dirX * 0.42;
        const husk = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.20, 7), huskMat);
        husk.position.set(ox + dirX * 0.07, h * 0.44, oz + 0.06);
        husk.rotation.z = -dirX * 0.42;
        g.add(cob, husk);
      });
      break;
    }

    case 'tulip_red':
    case 'tulip_white':
    case 'tulip_yellow':
    case 'tulip_pink':
    case 'tulip_purple':
    case 'tulip_black':
    case 'rose_red':
    case 'rose_white':
    case 'rose_blue': {
      const def = getCropById(cropId);
      const col = def?.color ?? '#EF4444';
      const species = def?.flowerSpecies ?? 'tulip';
      const spots: [number, number, number][] = [
        [-0.17, 0.12, 1.05],
        [0.18, -0.04, 1.0],
        [-0.03, -0.18, 1.15],
        [0.09, 0.17, 0.96],
      ];
      for (const [fx, fz, fScale] of spots) {
        const fl = buildFlowerHeadMesh(species, col, 0.34 * fScale);
        fl.position.set(fx, 0, fz);
        fl.rotation.y = fx * 2.5;
        g.add(fl);
      }
      break;
    }

    case 'pumpkin':
    default: {
      // Plump 8-lobed main pumpkin + baby pumpkin + lush trailing vine leaves
      const pumpkinMat = createToonMaterial('#EA580C');
      const babyMat = createToonMaterial('#F97316');
      const peduncleMat = createToonMaterial('#4D7C0F');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const lobe = new THREE.Mesh(
          new THREE.SphereGeometry(0.185, 11, 9),
          pumpkinMat,
        );
        lobe.scale.set(0.84, 0.94, 0.78);
        lobe.position.set(-0.04 + Math.cos(a) * 0.09, 0.19, Math.sin(a) * 0.09);
        g.add(lobe);
      }
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.046, 0.14, 7),
        peduncleMat,
      );
      stem.position.set(-0.04, 0.38, 0);
      stem.rotation.z = 0.25;
      g.add(stem);

      // Cute side baby pumpkin
      const baby = new THREE.Mesh(new THREE.SphereGeometry(0.125, 11, 9), babyMat);
      baby.scale.set(1.12, 0.85, 1.12);
      baby.position.set(0.24, 0.11, 0.18);
      const babyStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.07, 6), peduncleMat);
      babyStem.position.set(0.24, 0.22, 0.18);
      g.add(baby, babyStem);

      for (const [lx, lz] of [
        [-0.28, 0.16],
        [0.26, -0.18],
        [-0.22, -0.24],
      ]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), leafDarkMat);
        leaf.scale.set(1.3, 0.28, 0.95);
        leaf.position.set(lx, 0.06, lz);
        g.add(leaf);
      }
      break;
    }
  }

  applyMutationVisual(g, mutation, cropId);
  return g;
}

/**
 * Builds a harvested crop or flower 3D model for holding in hand or hugging!
 */
export function buildCropHold3DMesh(
  cropId: string,
  mutation: CropMutationVariant = 'normal',
): THREE.Group {
  const def = getCropById(cropId);
  if (def) {
    const item = buildFarmItem3DMesh(def.harvestItemId);
    if (item) {
      applyMutationVisual(item, mutation);
      return item;
    }
  }
  const fallback = buildCropStageMesh(cropId, 2, mutation);
  return fallback;
}

/**
 * Builds cute 3D meshes for farm crops, milk, eggs, and seed packets.
 */
export function buildFarmItem3DMesh(itemId: string): THREE.Group | null {
  const g = new THREE.Group();

  switch (itemId) {
    case 'ing_strawberry': {
      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 14, 12),
        createToonMaterial('#EF4444'),
      );
      berry.scale.set(0.94, 1.15, 0.94);
      berry.position.y = 0.15;
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.06, 6),
        createToonMaterial('#4ADE80'),
      );
      crown.rotation.x = Math.PI;
      crown.position.y = 0.30;
      g.add(berry, crown);
      return g;
    }

    case 'ing_carrot': {
      const carrot = new THREE.Mesh(
        new THREE.ConeGeometry(0.095, 0.34, 12),
        createToonMaterial('#F97316'),
      );
      carrot.rotation.x = Math.PI * 0.62;
      carrot.position.set(0, 0.13, 0.03);
      const top = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 8, 6),
        createToonMaterial('#22C55E'),
      );
      top.scale.set(1.2, 0.85, 1.2);
      top.position.set(0, 0.22, -0.13);
      g.add(carrot, top);
      return g;
    }

    case 'ing_tomato': {
      const tom = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 14, 12),
        createToonMaterial('#EF4444'),
      );
      tom.scale.set(1.06, 0.9, 1.06);
      tom.position.y = 0.145;
      const calyx = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.02, 0.04, 5),
        createToonMaterial('#4ADE80'),
      );
      calyx.position.y = 0.29;
      g.add(tom, calyx);
      return g;
    }

    case 'ing_corn': {
      const cob = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.085, 0.22, 6, 12),
        createToonMaterial('#FACC15'),
      );
      cob.rotation.z = 0.35;
      cob.position.y = 0.18;
      const husk = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.22, 8),
        createToonMaterial('#65A30D'),
      );
      husk.rotation.z = 0.35;
      husk.position.set(0.04, 0.12, 0);
      g.add(cob, husk);
      return g;
    }

    case 'ing_pumpkin': {
      const pMat = createToonMaterial('#EA580C');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), pMat);
        lobe.scale.set(0.86, 0.92, 0.78);
        lobe.position.set(Math.cos(a) * 0.055, 0.13, Math.sin(a) * 0.055);
        g.add(lobe);
      }
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.032, 0.09, 6),
        createToonMaterial('#4D7C0F'),
      );
      stem.position.y = 0.25;
      stem.rotation.z = 0.18;
      g.add(stem);
      return g;
    }

    case 'ing_milk': {
      // Classic rounded dairy milk bottle (Lathe ascending Y!)
      const bottlePts = [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.105, 0.005),
        new THREE.Vector2(0.112, 0.16),
        new THREE.Vector2(0.068, 0.24),
        new THREE.Vector2(0.058, 0.31),
        new THREE.Vector2(0.072, 0.325),
        new THREE.Vector2(0.001, 0.325),
      ];
      const bottle = new THREE.Mesh(
        new THREE.LatheGeometry(bottlePts, 16),
        createToonMaterial('#FFFDF9'),
      );
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(0.114, 0.112, 0.095, 16),
        createToonMaterial('#60A5FA'),
      );
      label.position.y = 0.11;
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.064, 0.068, 0.04, 14),
        createToonMaterial('#F43F5E'),
      );
      cap.position.y = 0.34;
      g.add(bottle, label, cap);
      return g;
    }

    case 'ing_egg': {
      // Smooth warm egg resting on a cozy straw nest ring
      const nest = new THREE.Mesh(
        new THREE.TorusGeometry(0.125, 0.036, 7, 16),
        createToonMaterial('#EAB308'),
      );
      nest.rotation.x = Math.PI / 2;
      nest.position.y = 0.04;
      const egg = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 14, 12),
        createToonMaterial('#FFF8E7'),
      );
      egg.scale.set(0.86, 1.18, 0.86);
      egg.position.y = 0.125;
      g.add(nest, egg);
      return g;
    }

    case 'ing_wool': {
      // Fluffy tied sheep wool cloud bundle
      const woolMat = createToonMaterial('#FFFDF8');
      const ribbonMat = createToonMaterial('#F472B6');
      const puffs: [number, number, number, number][] = [
        [0, 0.14, 0, 0.13],
        [-0.08, 0.11, 0.04, 0.09],
        [0.08, 0.12, -0.04, 0.09],
        [0, 0.19, 0.05, 0.085],
      ];
      for (const [px, py, pz, pr] of puffs) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), woolMat);
        p.position.set(px, py, pz);
        g.add(p);
      }
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 14), ribbonMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.12;
      g.add(band);
      return g;
    }

    case 'art_strawberry_jam': {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.13, 0.22, 14),
        createToonMaterial('#E11D48'),
      );
      jar.position.y = 0.12;
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.05, 14),
        createToonMaterial('#FFF1F2'),
      );
      lid.position.y = 0.25;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.126, 0.126, 0.075, 14),
        createToonMaterial('#FFFDF7'),
      );
      band.position.y = 0.12;
      g.add(jar, lid, band);
      return g;
    }

    case 'art_cheese': {
      // Golden wedge of valley cheese
      const cheeseMat = createToonMaterial('#FACC15');
      const holeMat = createToonMaterial('#CA8A04');
      const shape = new THREE.Shape();
      shape.moveTo(-0.14, -0.08);
      shape.lineTo(0.16, 0);
      shape.lineTo(-0.1, 0.13);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.01,
        bevelSegments: 2,
      });
      geo.translate(0, 0, -0.06);
      const wedge = new THREE.Mesh(geo, cheeseMat);
      wedge.rotation.x = -Math.PI / 2;
      wedge.position.y = 0.08;
      const hole = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), holeMat);
      hole.position.set(0.02, 0.14, 0.02);
      g.add(wedge, hole);
      return g;
    }

    case 'art_apple_juice': {
      const bottlePts = [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.1, 0.005),
        new THREE.Vector2(0.105, 0.14),
        new THREE.Vector2(0.048, 0.24),
        new THREE.Vector2(0.048, 0.31),
        new THREE.Vector2(0.001, 0.31),
      ];
      const bottle = new THREE.Mesh(
        new THREE.LatheGeometry(bottlePts, 14),
        createToonMaterial('#F59E0B'),
      );
      const cork = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.036, 0.05, 10),
        createToonMaterial('#B87B49'),
      );
      cork.position.y = 0.32;
      const appleBadge = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 6),
        createToonMaterial('#EF4444'),
      );
      appleBadge.position.set(0, 0.1, 0.095);
      g.add(bottle, cork, appleBadge);
      return g;
    }

    case 'art_flower_tea': {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.135, 0.085, 0.14, 14),
        createToonMaterial('#FAF5FF'),
      );
      cup.position.y = 0.08;
      const tea = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.02, 14),
        createToonMaterial('#D946EF'),
      );
      tea.position.y = 0.142;
      const saucer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.13, 0.025, 16),
        createToonMaterial('#E9D5FF'),
      );
      saucer.position.y = 0.012;
      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 8, 6),
        createToonMaterial('#F472B6'),
      );
      petal.scale.set(1.1, 0.4, 1.1);
      petal.position.y = 0.158;
      g.add(cup, tea, saucer, petal);
      return g;
    }

    case 'art_butter_bread': {
      const crust = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.095, 0.18, 8, 12),
        createToonMaterial('#D98A3C'),
      );
      crust.rotation.z = Math.PI / 2;
      crust.scale.set(0.85, 1, 1.05);
      crust.position.y = 0.1;
      const butter = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.032, 0.07),
        createToonMaterial('#FEF08A'),
      );
      butter.position.set(0, 0.18, 0);
      butter.rotation.y = 0.25;
      g.add(crust, butter);
      return g;
    }

    case 'ing_tulip_red':
    case 'ing_tulip_white':
    case 'ing_tulip_yellow':
    case 'ing_tulip_pink':
    case 'ing_tulip_purple':
    case 'ing_tulip_black':
    case 'ing_rose_red':
    case 'ing_rose_white':
    case 'ing_rose_blue': {
      const flowerColors: Record<string, { species: 'tulip' | 'rose'; hex: string }> = {
        ing_tulip_red: { species: 'tulip', hex: '#EF4444' },
        ing_tulip_white: { species: 'tulip', hex: '#F8FAFC' },
        ing_tulip_yellow: { species: 'tulip', hex: '#FACC15' },
        ing_tulip_pink: { species: 'tulip', hex: '#F472B6' },
        ing_tulip_purple: { species: 'tulip', hex: '#A855F7' },
        ing_tulip_black: { species: 'tulip', hex: '#1E1B24' },
        ing_rose_red: { species: 'rose', hex: '#E11D48' },
        ing_rose_white: { species: 'rose', hex: '#FFFDF7' },
        ing_rose_blue: { species: 'rose', hex: '#3B82F6' },
      };
      const spec = flowerColors[itemId];
      const fl = buildFlowerHeadMesh(spec.species, spec.hex, 0.26);
      const wrap = new THREE.Mesh(
        new THREE.ConeGeometry(0.085, 0.16, 10),
        createToonMaterial('#FDE68A'),
      );
      wrap.rotation.x = Math.PI;
      wrap.position.y = 0.11;
      g.add(wrap, fl);
      return g;
    }

    case 'seed_carrot':
    case 'seed_tomato':
    case 'seed_corn':
    case 'seed_pumpkin':
    case 'seed_tulip_red':
    case 'seed_tulip_white':
    case 'seed_tulip_yellow':
    case 'seed_tulip_pink':
    case 'seed_tulip_purple':
    case 'seed_tulip_black':
    case 'seed_rose_red':
    case 'seed_rose_white':
    case 'seed_rose_blue': {
      const palette: Record<string, { bg: string; badge: string }> = {
        seed_carrot: { bg: '#FFEDD5', badge: '#F97316' },
        seed_tomato: { bg: '#FEE2E2', badge: '#EF4444' },
        seed_corn: { bg: '#FEF9C3', badge: '#EAB308' },
        seed_pumpkin: { bg: '#FED7AA', badge: '#EA580C' },
        seed_tulip_red: { bg: '#FFE4E6', badge: '#EF4444' },
        seed_tulip_white: { bg: '#F1F5F9', badge: '#FFFFFF' },
        seed_tulip_yellow: { bg: '#FEF9C3', badge: '#FACC15' },
        seed_tulip_pink: { bg: '#FCE7F3', badge: '#F472B6' },
        seed_tulip_purple: { bg: '#F3E8FF', badge: '#A855F7' },
        seed_tulip_black: { bg: '#E2E8F0', badge: '#1E1B24' },
        seed_rose_red: { bg: '#FFE4E6', badge: '#E11D48' },
        seed_rose_white: { bg: '#F8FAFC', badge: '#FFFFFF' },
        seed_rose_blue: { bg: '#DBEAFE', badge: '#3B82F6' },
      };
      const pal = palette[itemId] ?? { bg: '#FEF3C7', badge: '#D97706' };
      const pouch = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.29, 0.08),
        createToonMaterial(pal.bg),
      );
      pouch.position.y = 0.15;
      pouch.rotation.x = -0.15;
      const badge = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 10, 8),
        createToonMaterial(pal.badge),
      );
      badge.scale.set(1, 1, 0.45);
      badge.position.set(0, 0.16, 0.045);
      badge.rotation.x = -0.15;
      g.add(pouch, badge);
      return g;
    }

    case 'item_fertilizer': {
      const sack = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 12, 10),
        createToonMaterial('#A3E635'),
      );
      sack.scale.set(1.0, 1.25, 0.78);
      sack.position.y = 0.14;
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.016, 6, 12),
        createToonMaterial('#65A30D'),
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.27;
      const top = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.07, 8),
        createToonMaterial('#BEF264'),
      );
      top.rotation.x = Math.PI;
      top.position.y = 0.305;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 8, 6),
        createToonMaterial('#15803D'),
      );
      leaf.scale.set(1.3, 0.5, 0.6);
      leaf.position.set(0, 0.14, 0.115);
      g.add(sack, collar, top, leaf);
      return g;
    }

    case 'item_animal_feed': {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.26, 0.13),
        createToonMaterial('#FDE68A'),
      );
      bag.position.y = 0.14;
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.07, 0.15),
        createToonMaterial('#D97706'),
      );
      band.position.y = 0.14;
      const hay = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.095, 0.07, 10),
        createToonMaterial('#EAB308'),
      );
      hay.position.y = 0.295;
      g.add(bag, band, hay);
      return g;
    }

    case 'item_animal_med': {
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.105, 0.22, 12),
        createToonMaterial('#FFFDF9'),
      );
      bottle.position.y = 0.12;
      const liquid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.098, 0.12, 12),
        createToonMaterial('#FB7185'),
      );
      liquid.position.y = 0.085;
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.058, 0.055, 10),
        createToonMaterial('#E11D48'),
      );
      cap.position.y = 0.255;
      const crossV = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.09, 0.03),
        createToonMaterial('#E11D48'),
      );
      crossV.position.set(0, 0.15, 0.098);
      const crossH = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.032, 0.03),
        createToonMaterial('#E11D48'),
      );
      crossH.position.set(0, 0.15, 0.098);
      g.add(bottle, liquid, cap, crossV, crossH);
      return g;
    }

    default:
      return null;
  }
}

/**
 * Builds appetizing 3D plates/bowls/skillets for all 8 Valley Kitchen recipes.
 * Grounded at y = 0, ~0.42m across so it looks crisp in UI icons AND held in hand!
 */
export function buildDish3DMesh(dishId: string): THREE.Group {
  const g = new THREE.Group();
  const plateMat = createToonMaterial('#FFFDF8');
  const rimMat = createToonMaterial('#E2D6C3');

  const addCeramicPlate = (radius = 0.21, tint = '#FFFDF8') => {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.72, 0.042, 20),
      tint === '#FFFDF8' ? plateMat : createToonMaterial(tint),
    );
    plate.position.y = 0.021;
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, 0.014, 20),
      rimMat,
    );
    inner.position.y = 0.045;
    g.add(plate, inner);
  };

  switch (dishId) {
    case 'dish_tomato_egg': {
      // Cozy cream ceramic plate with sunny-side-up egg, bright tomato wedges, toast & herb garnish (no protruding handle!)
      addCeramicPlate(0.22, '#FFFDF8');
      const white = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.118, 0.02, 16),
        createToonMaterial('#FFFFFF'),
      );
      white.position.set(-0.035, 0.056, 0.02);
      const yolk = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 12, 10),
        createToonMaterial('#FACC15'),
      );
      yolk.scale.set(1, 0.56, 1);
      yolk.position.set(-0.035, 0.068, 0.02);
      const tomMat = createToonMaterial('#EF4444');
      for (const [tx, tz] of [
        [0.09, -0.045],
        [0.095, 0.055],
        [0.035, 0.095],
      ]) {
        const tom = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), tomMat);
        tom.scale.set(1.1, 0.72, 0.9);
        tom.position.set(tx, 0.066, tz);
        g.add(tom);
      }
      const toast = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.024, 0.085),
        createToonMaterial('#E29D49'),
      );
      toast.position.set(0.025, 0.06, -0.095);
      toast.rotation.y = 0.32;
      const herb = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 8, 6),
        createToonMaterial('#22C55E'),
      );
      herb.scale.set(1.2, 0.45, 0.85);
      herb.position.set(0.03, 0.082, 0.015);
      g.add(white, yolk, toast, herb);
      break;
    }

    case 'dish_strawberry_cake': {
      addCeramicPlate(0.22, '#FFF1F2');
      const sponge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.15, 0.11, 18),
        createToonMaterial('#FDE68A'),
      );
      sponge.position.y = 0.095;
      const cream = new THREE.Mesh(
        new THREE.CylinderGeometry(0.152, 0.152, 0.045, 18),
        createToonMaterial('#FFFDF9'),
      );
      cream.position.y = 0.15;
      g.add(sponge, cream);
      const berryMat = createToonMaterial('#EF4444');
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), berryMat);
        b.scale.set(0.95, 1.15, 0.95);
        b.position.set(Math.cos(a) * 0.075, 0.195, Math.sin(a) * 0.075);
        g.add(b);
      }
      const centerBerry = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 10, 8),
        berryMat,
      );
      centerBerry.position.y = 0.205;
      g.add(centerBerry);
      break;
    }

    case 'dish_honey_pancake': {
      addCeramicPlate(0.22, '#FFFBEB');
      const cakeMat = createToonMaterial('#E8A852');
      const edgeMat = createToonMaterial('#FDE68A');
      for (let layer = 0; layer < 3; layer++) {
        const r = 0.135 - layer * 0.01;
        const y = 0.062 + layer * 0.032;
        const cake = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r, 0.028, 16),
          layer === 1 ? edgeMat : cakeMat,
        );
        cake.position.y = y;
        g.add(cake);
      }
      const syrup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.098, 0.112, 0.016, 14),
        createToonMaterial('#F59E0B'),
      );
      syrup.position.y = 0.146;
      const butter = new THREE.Mesh(
        new THREE.BoxGeometry(0.052, 0.024, 0.052),
        createToonMaterial('#FEF08A'),
      );
      butter.position.set(0, 0.164, 0);
      butter.rotation.y = 0.4;
      const berryMat = createToonMaterial('#E11D48');
      for (const [bx, bz] of [
        [-0.08, 0.07],
        [0.085, 0.05],
      ]) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), berryMat);
        b.position.set(bx, 0.068, bz);
        g.add(b);
      }
      g.add(syrup, butter);
      break;
    }

    case 'dish_berry_crepe': {
      addCeramicPlate(0.22, '#EEF2FF');
      const crepeMat = createToonMaterial('#F3C677');
      for (const [cx, cz, ry] of [
        [-0.045, 0.02, 0.35],
        [0.05, -0.02, -0.45],
      ]) {
        const fold = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.105, 0.032, 3),
          crepeMat,
        );
        fold.scale.set(1.25, 0.85, 1.15);
        fold.position.set(cx, 0.062, cz);
        fold.rotation.y = ry;
        g.add(fold);
      }
      const cream = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 10, 8),
        createToonMaterial('#FFFDF9'),
      );
      cream.scale.set(1.1, 0.85, 1.1);
      cream.position.set(0.01, 0.095, 0.01);
      const blueMat = createToonMaterial('#4F46E5');
      for (const [bx, bz] of [
        [-0.03, 0.06],
        [0.045, 0.055],
        [-0.02, -0.05],
      ]) {
        const bb = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), blueMat);
        bb.position.set(bx, 0.098, bz);
        g.add(bb);
      }
      const straw = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 8, 6),
        createToonMaterial('#EF4444'),
      );
      straw.position.set(0.01, 0.138, 0.01);
      g.add(cream, straw);
      break;
    }

    case 'dish_strawberry_parfait': {
      addCeramicPlate(0.20, '#FDF2F8');
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.06, 0.055, 12),
        createToonMaterial('#FCE7F3'),
      );
      stem.position.y = 0.072;
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.108, 0.062, 0.125, 16),
        createToonMaterial('#FBCFE8'),
      );
      cup.position.y = 0.155;
      const mousse = new THREE.Mesh(
        new THREE.CylinderGeometry(0.102, 0.102, 0.024, 16),
        createToonMaterial('#F472B6'),
      );
      mousse.position.y = 0.215;
      const whip = new THREE.Mesh(
        new THREE.ConeGeometry(0.078, 0.095, 12),
        createToonMaterial('#FFFDF9'),
      );
      whip.position.y = 0.265;
      const wafer = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.11, 0.022),
        createToonMaterial('#E29D49'),
      );
      wafer.position.set(0.055, 0.275, -0.02);
      wafer.rotation.z = -0.35;
      const topBerry = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 10, 8),
        createToonMaterial('#E11D48'),
      );
      topBerry.position.set(-0.01, 0.312, 0.01);
      g.add(stem, cup, mousse, whip, wafer, topBerry);
      break;
    }

    case 'dish_floral_macaron': {
      addCeramicPlate(0.22, '#FFFDF9');
      const pastelPairs: [string, string, number, number, number][] = [
        ['#F472B6', '#FCE7F3', -0.07, 0.065, 0.05],
        ['#C084FC', '#F3E8FF', 0.07, 0.065, 0.045],
        ['#6EE7B7', '#ECFDF5', -0.055, 0.065, -0.065],
        ['#FDE047', '#FEF9C3', 0.06, 0.065, -0.06],
      ];
      for (const [shellCol, creamCol, mx, my, mz] of pastelPairs) {
        const shellMat = createToonMaterial(shellCol);
        const botShell = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.044, 0.016, 12),
          shellMat,
        );
        botShell.position.set(mx, my, mz);
        const filling = new THREE.Mesh(
          new THREE.CylinderGeometry(0.044, 0.044, 0.014, 12),
          createToonMaterial(creamCol),
        );
        filling.position.set(mx, my + 0.014, mz);
        const topShell = new THREE.Mesh(
          new THREE.SphereGeometry(0.046, 12, 8),
          shellMat,
        );
        topShell.scale.set(1, 0.48, 1);
        topShell.position.set(mx, my + 0.025, mz);
        g.add(botShell, filling, topShell);
      }
      const centerCream = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 8, 6),
        createToonMaterial('#FFFDF8'),
      );
      centerCream.position.set(0, 0.088, 0);
      const centerPetal = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 8, 6),
        createToonMaterial('#FB7185'),
      );
      centerPetal.position.set(0, 0.118, 0);
      g.add(centerCream, centerPetal);
      break;
    }

    case 'dish_pumpkin_soup': {
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.11, 0.13, 18),
        createToonMaterial('#FFF7ED'),
      );
      bowl.position.y = 0.065;
      const soup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.168, 0.168, 0.02, 18),
        createToonMaterial('#F97316'),
      );
      soup.position.y = 0.118;
      const creamSwirl = new THREE.Mesh(
        new THREE.TorusGeometry(0.065, 0.015, 6, 14),
        createToonMaterial('#FFFDF8'),
      );
      creamSwirl.rotation.x = Math.PI / 2;
      creamSwirl.position.y = 0.132;
      const herb = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 8, 6),
        createToonMaterial('#22C55E'),
      );
      herb.scale.set(1.2, 0.45, 0.8);
      herb.position.y = 0.138;
      g.add(bowl, soup, creamSwirl, herb);
      break;
    }

    case 'dish_butter_corn': {
      addCeramicPlate(0.22, '#FEF9C3');
      const cob = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.072, 0.19, 6, 12),
        createToonMaterial('#FACC15'),
      );
      cob.rotation.z = Math.PI / 2;
      cob.rotation.y = 0.25;
      cob.position.y = 0.108;
      const butter = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.032, 0.065),
        createToonMaterial('#FEF08A'),
      );
      butter.position.set(0, 0.175, 0);
      butter.rotation.y = 0.35;
      g.add(cob, butter);
      break;
    }

    case 'dish_carrot_cookies': {
      addCeramicPlate(0.21, '#EFF6FF');
      const cookieMat = createToonMaterial('#EA9343');
      const icingMat = createToonMaterial('#FFF7ED');
      const spots: [number, number, number][] = [
        [-0.06, 0.06, 0.04],
        [0.065, 0.06, 0.03],
        [0, 0.095, -0.05],
      ];
      for (const [cx, cy, cz] of spots) {
        const cookie = new THREE.Mesh(
          new THREE.CylinderGeometry(0.072, 0.074, 0.026, 12),
          cookieMat,
        );
        cookie.position.set(cx, cy, cz);
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.024, 8, 6),
          icingMat,
        );
        dot.scale.set(1, 0.45, 1);
        dot.position.set(cx, cy + 0.016, cz);
        g.add(cookie, dot);
      }
      break;
    }

    case 'dish_custard_pudding': {
      addCeramicPlate(0.2, '#FEF2F2');
      const custard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.092, 0.128, 0.12, 18),
        createToonMaterial('#FDE047'),
      );
      custard.position.y = 0.10;
      const caramel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.105, 0.032, 18),
        createToonMaterial('#92400E'),
      );
      caramel.position.y = 0.155;
      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 8, 8),
        createToonMaterial('#EF4444'),
      );
      berry.position.y = 0.185;
      g.add(custard, caramel, berry);
      break;
    }

    case 'dish_farm_salad': {
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.12, 0.11, 18),
        createToonMaterial('#ECFDF5'),
      );
      bowl.position.y = 0.055;
      const greens = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 12, 10),
        createToonMaterial('#4ADE80'),
      );
      greens.scale.set(1.05, 0.55, 1.05);
      greens.position.y = 0.105;
      g.add(bowl, greens);
      const toppings: [string, number, number][] = [
        ['#EF4444', -0.07, 0.05],
        ['#F97316', 0.07, 0.04],
        ['#EC4899', 0.0, -0.07],
      ];
      for (const [col, tx, tz] of toppings) {
        const bit = new THREE.Mesh(
          new THREE.SphereGeometry(0.042, 8, 6),
          createToonMaterial(col),
        );
        bit.position.set(tx, 0.155, tz);
        g.add(bit);
      }
      break;
    }

    case 'dish_cheese_toast': {
      addCeramicPlate(0.22, '#FEF9C3');
      const slice = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.045, 0.18),
        createToonMaterial('#D98A3C'),
      );
      slice.position.y = 0.065;
      const cheese = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.025, 0.14),
        createToonMaterial('#FACC15'),
      );
      cheese.position.y = 0.098;
      const herb = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 6, 6),
        createToonMaterial('#22C55E'),
      );
      herb.scale.set(1.2, 0.5, 1);
      herb.position.y = 0.115;
      g.add(slice, cheese, herb);
      break;
    }

    case 'dish_jam_tea_set': {
      const tray = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.21, 0.025, 18),
        createToonMaterial('#C68B56'),
      );
      tray.position.y = 0.015;
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.055, 0.1, 14),
        createToonMaterial('#FAF5FF'),
      );
      cup.position.set(-0.07, 0.075, 0.02);
      const tea = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.018, 14),
        createToonMaterial('#D946EF'),
      );
      tea.position.set(-0.07, 0.12, 0.02);
      const jamPot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.075, 0.11, 12),
        createToonMaterial('#E11D48'),
      );
      jamPot.position.set(0.08, 0.08, -0.02);
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.072, 0.025, 12),
        createToonMaterial('#FFFDF7'),
      );
      lid.position.set(0.08, 0.142, -0.02);
      g.add(tray, cup, tea, jamPot, lid);
      break;
    }

    case 'meal_cloud_croissant': {
      addCeramicPlate(0.21, '#FFFBEB');
      const pastryMat = createToonMaterial('#E59838');
      const glazeMat = createToonMaterial('#FDE68A');
      for (let i = -2; i <= 2; i++) {
        const seg = new THREE.Mesh(
          new THREE.SphereGeometry(0.062 - Math.abs(i) * 0.011, 10, 8),
          pastryMat,
        );
        const angle = i * 0.36;
        seg.scale.set(0.95, 0.85, 1.15);
        seg.position.set(
          Math.sin(angle) * 0.088,
          0.085,
          Math.cos(angle) * 0.042 - 0.02,
        );
        g.add(seg);
      }
      const sugar = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 8, 6),
        glazeMat,
      );
      sugar.scale.set(1.5, 0.3, 0.9);
      sugar.position.set(0, 0.128, 0.01);
      g.add(sugar);
      break;
    }

    case 'meal_mushroom_ramen': {
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.195, 0.11, 0.145, 18),
        createToonMaterial('#DC2626'),
      );
      bowl.position.y = 0.072;
      const broth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.175, 0.175, 0.02, 18),
        createToonMaterial('#F59E0B'),
      );
      broth.position.y = 0.132;
      const noodle = new THREE.Mesh(
        new THREE.TorusGeometry(0.085, 0.026, 7, 16),
        createToonMaterial('#FDE047'),
      );
      noodle.rotation.x = Math.PI / 2;
      noodle.position.y = 0.142;
      const eggHalf = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 10, 8),
        createToonMaterial('#FFFDF8'),
      );
      eggHalf.scale.set(1.0, 0.55, 1.25);
      eggHalf.position.set(0.06, 0.155, 0.03);
      const yolk = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 8, 6),
        createToonMaterial('#F97316'),
      );
      yolk.position.set(0.06, 0.168, 0.03);
      const mushroomCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.046, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        createToonMaterial('#92400E'),
      );
      mushroomCap.position.set(-0.065, 0.155, -0.02);
      const greenOnion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8),
        createToonMaterial('#22C55E'),
      );
      greenOnion.position.set(0, 0.155, -0.07);
      g.add(bowl, broth, noodle, eggHalf, yolk, mushroomCap, greenOnion);
      break;
    }

    case 'meal_matcha_float': {
      addCeramicPlate(0.18, '#ECFDF5');
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.072, 0.18, 16),
        createToonMaterial('#D1FAE5'),
      );
      cup.position.y = 0.135;
      const tea = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.088, 0.025, 16),
        createToonMaterial('#16A34A'),
      );
      tea.position.y = 0.215;
      const iceCream = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 12, 10),
        createToonMaterial('#FFFDF9'),
      );
      iceCream.position.y = 0.258;
      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.15, 8),
        createToonMaterial('#EC4899'),
      );
      straw.position.set(0.048, 0.285, -0.02);
      straw.rotation.z = -0.25;
      const matchaDust = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 8, 6),
        createToonMaterial('#22C55E'),
      );
      matchaDust.scale.set(1.2, 0.5, 1.2);
      matchaDust.position.y = 0.318;
      g.add(cup, tea, iceCream, straw, matchaDust);
      break;
    }

    case 'meal_berry_waffle': {
      addCeramicPlate(0.22, '#FFF1F2');
      const waffleMat = createToonMaterial('#E59E42');
      const waffle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.148, 0.036, 18),
        waffleMat,
      );
      waffle.position.y = 0.068;
      const honey = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105, 0.118, 0.014, 14),
        createToonMaterial('#F59E0B'),
      );
      honey.position.y = 0.092;
      const cream = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 10, 8),
        createToonMaterial('#FFFDF9'),
      );
      cream.position.y = 0.125;
      const redBerry = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 8, 8),
        createToonMaterial('#EF4444'),
      );
      redBerry.position.set(-0.048, 0.115, 0.035);
      const blueBerry = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 8, 8),
        createToonMaterial('#4F46E5'),
      );
      blueBerry.position.set(0.052, 0.112, 0.025);
      g.add(waffle, honey, cream, redBerry, blueBerry);
      break;
    }

    case 'dish_coconut_jelly': {
      addCeramicPlate(0.21, '#ECFEFF');
      const husk = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 12, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.56),
        createToonMaterial('#65A30D'),
      );
      husk.position.y = 0.14;
      const jelly = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.115, 0.035, 16),
        createToonMaterial('#F8FAFC'),
      );
      jelly.position.y = 0.135;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 8, 6),
        createToonMaterial('#22C55E'),
      );
      leaf.scale.set(1.4, 0.35, 0.7);
      leaf.position.set(0.05, 0.16, 0.03);
      leaf.rotation.z = 0.3;
      g.add(husk, jelly, leaf);
      break;
    }

    case 'dish_coconut_ice_cream': {
      addCeramicPlate(0.215, '#F0FDFA');
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 12, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.56),
        createToonMaterial('#7C4B2C'),
      );
      shell.position.y = 0.135;
      const scoopA = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 12, 10),
        createToonMaterial('#FFFDF9'),
      );
      scoopA.position.set(-0.04, 0.17, 0.02);
      const scoopB = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 12, 10),
        createToonMaterial('#FEF3C7'),
      );
      scoopB.position.set(0.045, 0.175, -0.015);
      const cherry = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 8, 8),
        createToonMaterial('#F43F5E'),
      );
      cherry.position.set(0, 0.24, 0);
      const wafer = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.12, 0.016),
        createToonMaterial('#E59E42'),
      );
      wafer.position.set(0.065, 0.22, -0.02);
      wafer.rotation.z = -0.35;
      g.add(shell, scoopA, scoopB, cherry, wafer);
      break;
    }

    case 'dish_coconut_flan': {
      addCeramicPlate(0.215, '#FFF8EE');
      const flan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.13, 0.088, 18),
        createToonMaterial('#FDE68A'),
      );
      flan.position.y = 0.088;
      const caramel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.098, 0.105, 0.02, 18),
        createToonMaterial('#B45309'),
      );
      caramel.position.y = 0.135;
      const cocoShaving = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 8, 6),
        createToonMaterial('#FFFFFF'),
      );
      cocoShaving.scale.set(1.25, 0.55, 1.25);
      cocoShaving.position.set(0, 0.155, 0);
      g.add(flan, caramel, cocoShaving);
      break;
    }

    case 'dish_apple_pie':
    default: {
      addCeramicPlate(0.225, '#FFF8EE');
      const crust = new THREE.Mesh(
        new THREE.CylinderGeometry(0.165, 0.155, 0.052, 18),
        createToonMaterial('#E29D49'),
      );
      crust.position.y = 0.072;
      const filling = new THREE.Mesh(
        new THREE.CylinderGeometry(0.138, 0.138, 0.022, 16),
        createToonMaterial('#E11D48'),
      );
      filling.position.y = 0.095;
      const stripMat = createToonMaterial('#F3C178');
      for (const offset of [-0.05, 0.05]) {
        const sA = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.028), stripMat);
        sA.position.set(0, 0.108, offset);
        const sB = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, 0.24), stripMat);
        sB.position.set(offset, 0.108, 0);
        g.add(sA, sB);
      }
      g.add(crust, filling);
      break;
    }
  }

  return g;
}

export interface FarmAnimalRig {
  root: THREE.Group;
  rayTargets: THREE.Object3D[];
  update: (
    elapsed: number,
    delta: number,
    isReady?: boolean,
    isMoving?: boolean,
  ) => void;
}

/**
 * Cute Animal Crossing-style Dairy Cow with grazing animation, swishing tail & collar bell.
 */
export function buildDairyCowRig(variant: 'spotted' | 'caramel'): FarmAnimalRig {
  const root = new THREE.Group();
  const rayTargets: THREE.Object3D[] = [];

  const bodyColor = variant === 'spotted' ? '#FFFDF8' : '#E7A86A';
  const patchColor = variant === 'spotted' ? '#3B2F2F' : '#FFF4E6';

  const coatMat = createToonMaterial(bodyColor);
  const patchMat = createToonMaterial(patchColor);
  const snoutMat = createToonMaterial('#FBCFE8');
  const hoofMat = createToonMaterial('#4B3D37');
  const hornMat = createToonMaterial('#FEF3C7');
  const collarMat = createToonMaterial('#EF4444');
  const bellMat = createToonMaterial('#FACC15');
  const eyeMat = createToonMaterial('#1E1B18');

  // Plump rounded barrel torso grounded neatly on 4 legs
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.42, 8, 16), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.54, 0);
  root.add(body);
  rayTargets.push(body);

  // Dairy spots
  const spotCoords: [number, number, number, number][] = [
    [0.24, 0.62, 0.08, 0.14],
    [-0.25, 0.58, -0.1, 0.15],
    [0.08, 0.78, -0.14, 0.13],
  ];
  for (const [sx, sy, sz, sr] of spotCoords) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(sr, 10, 8), patchMat);
    sp.scale.set(0.75, 0.9, 1.0);
    sp.position.set(sx, sy, sz);
    root.add(sp);
  }

  // Pink udder underneath rear belly
  const udder = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), snoutMat);
  udder.scale.set(1.0, 0.72, 1.05);
  udder.position.set(0, 0.25, -0.14);
  root.add(udder);

  // 4 articulated legs with hip/shoulder pivots for natural walking stride
  const cowLegConfigs: { lx: number; lz: number; diag: 1 | -1 }[] = [
    { lx: -0.17, lz: 0.21, diag: 1 },
    { lx: 0.17, lz: 0.21, diag: -1 },
    { lx: -0.17, lz: -0.22, diag: -1 },
    { lx: 0.17, lz: -0.22, diag: 1 },
  ];
  const cowLegPivots: { pivot: THREE.Group; diag: 1 | -1 }[] = [];
  for (const cfg of cowLegConfigs) {
    const pivot = new THREE.Group();
    pivot.position.set(cfg.lx, 0.34, cfg.lz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.30, 10), coatMat);
    leg.position.set(0, -0.15, 0);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.072, 0.08, 10), hoofMat);
    hoof.position.set(0, -0.30, 0);
    pivot.add(leg, hoof);
    root.add(pivot);
    cowLegPivots.push({ pivot, diag: cfg.diag });
  }

  // Articulated Head Pivot for gentle grazing bob
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.68, 0.42);
  root.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), coatMat);
  head.scale.set(1.02, 0.96, 1.08);
  head.position.set(0, 0.06, 0.08);
  headPivot.add(head);
  rayTargets.push(head);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 10), snoutMat);
  muzzle.scale.set(1.12, 0.72, 0.85);
  muzzle.position.set(0, -0.04, 0.25);
  headPivot.add(muzzle);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eye.position.set(s * 0.14, 0.11, 0.26);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), patchMat);
    ear.scale.set(1.4, 0.55, 0.7);
    ear.position.set(s * 0.26, 0.11, 0.04);
    ear.rotation.z = -s * 0.35;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 8), hornMat);
    horn.position.set(s * 0.13, 0.26, 0.04);
    horn.rotation.z = -s * 0.42;
    headPivot.add(eye, ear, horn);
  }

  // Collar + golden bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 7, 16), collarMat);
  collar.rotation.x = Math.PI * 0.38;
  collar.position.set(0, 0.60, 0.33);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), bellMat);
  bell.position.set(0, 0.44, 0.47);
  root.add(collar, bell);

  // Tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.62, -0.44);
  const tailShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.3, 6), coatMat);
  tailShaft.position.set(0, -0.14, -0.04);
  tailShaft.rotation.x = 0.28;
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), patchMat);
  tailTuft.position.set(0, -0.28, -0.08);
  tailPivot.add(tailShaft, tailTuft);
  root.add(tailPivot);

  root.scale.setScalar(0.62);

  return {
    root,
    rayTargets,
    update: (elapsed, delta, isReady = false, isMoving = false) => {
      const phase = variant === 'spotted' ? 0 : 1.9;
      const walkSwing = isMoving ? Math.sin(elapsed * 7.8 + phase) * 0.44 : 0;
      const damp = Math.min(1, Math.max(0.05, delta * 12));
      for (const lp of cowLegPivots) {
        const targetRot = walkSwing * lp.diag;
        lp.pivot.rotation.x += (targetRot - lp.pivot.rotation.x) * damp;
      }
      headPivot.rotation.x = isMoving
        ? 0.04 + Math.sin(elapsed * 7.8 + phase) * 0.05
        : 0.14 + Math.sin(elapsed * 1.4 + phase) * 0.16;
      headPivot.rotation.y = Math.sin(elapsed * 0.7 + phase) * 0.16;
      tailPivot.rotation.z = Math.sin(elapsed * 4.2 + phase) * 0.28;
      if (isReady) {
        bell.position.x = Math.sin(elapsed * 8) * 0.018;
      } else {
        bell.position.x = 0;
      }
    },
  };
}

/**
 * Cute Animal Crossing-style Farm Hen with articulated walking legs, pecking bob & fluttering wing.
 */
export function buildFarmHenRig(variant: 'white' | 'gold' | 'brown'): FarmAnimalRig {
  const root = new THREE.Group();
  const rayTargets: THREE.Object3D[] = [];

  const bodyHex =
    variant === 'white' ? '#FFFDF7' : variant === 'gold' ? '#FCD34D' : '#C68652';
  const wingHex =
    variant === 'white' ? '#F3EDE0' : variant === 'gold' ? '#F59E0B' : '#A16236';

  const bodyMat = createToonMaterial(bodyHex);
  const wingMat = createToonMaterial(wingHex);
  const combMat = createToonMaterial('#EF4444');
  const beakMat = createToonMaterial('#F97316');
  const eyeMat = createToonMaterial('#1E1B18');

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.14, 0);
  root.add(bodyPivot);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), bodyMat);
  body.scale.set(0.95, 0.92, 1.18);
  body.position.set(0, 0.13, 0);
  bodyPivot.add(body);
  rayTargets.push(body);

  const head = new THREE.Group();
  head.position.set(0, 0.28, 0.14);
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), bodyMat);
  head.add(headSphere);
  rayTargets.push(headSphere);

  const comb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), combMat);
  comb.scale.set(0.55, 1.05, 1.35);
  comb.position.set(0, 0.115, 0.01);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.085, 8), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.01, 0.125);
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), combMat);
  wattle.position.set(0, -0.055, 0.095);
  head.add(comb, beak, wattle);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
    eye.position.set(s * 0.078, 0.025, 0.075);
    head.add(eye);
  }
  bodyPivot.add(head);

  const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), wingMat);
  wingL.scale.set(0.45, 0.78, 1.25);
  wingL.position.set(0.155, 0.14, -0.01);
  const wingR = wingL.clone();
  wingR.position.x = -0.155;
  bodyPivot.add(wingL, wingR);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 7), wingMat);
  tail.rotation.x = -0.75;
  tail.position.set(0, 0.23, -0.2);
  bodyPivot.add(tail);

  const henLegPivots: { pivot: THREE.Group; side: 1 | -1 }[] = [];
  for (const [lx, side] of [
    [-0.065, -1],
    [0.065, 1],
  ] as [number, 1 | -1][]) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.13, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 6), beakMat);
    leg.position.set(0, -0.06, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.02, 0.075), beakMat);
    foot.position.set(0, -0.12, 0.02);
    legPivot.add(leg, foot);
    root.add(legPivot);
    henLegPivots.push({ pivot: legPivot, side });
  }

  const phase = variant === 'white' ? 0 : variant === 'gold' ? 2.1 : 4.2;
  root.scale.setScalar(0.68);

  return {
    root,
    rayTargets,
    update: (elapsed, delta, _isReady = false, isMoving = false) => {
      const stride = isMoving ? Math.sin(elapsed * 11.5 + phase) * 0.48 : 0;
      const damp = Math.min(1, Math.max(0.05, delta * 14));
      for (const lp of henLegPivots) {
        const target = stride * lp.side;
        lp.pivot.rotation.x += (target - lp.pivot.rotation.x) * damp;
      }
      const peck = isMoving ? 0 : Math.max(0, Math.sin(elapsed * 2.8 + phase));
      bodyPivot.rotation.x = isMoving
        ? 0.06 + Math.sin(elapsed * 11.5 + phase) * 0.05
        : Math.pow(peck, 6) * 0.42;
      bodyPivot.position.y =
        0.14 + (isMoving ? Math.abs(Math.sin(elapsed * 11.5 + phase)) * 0.012 : Math.abs(Math.sin(elapsed * 2.2 + phase)) * 0.01);
      wingL.rotation.z = -0.15 - Math.abs(Math.sin(elapsed * (isMoving ? 10 : 4.5) + phase)) * 0.14;
      wingR.rotation.z = 0.15 + Math.abs(Math.sin(elapsed * (isMoving ? 10 : 4.5) + phase)) * 0.14;
    },
  };
}

/**
 * Cute Animal Crossing-style Fluffy Sheep with articulated legs, wool coat puffs & gentle head bob.
 */
export function buildFluffySheepRig(variant: 'cream' | 'cotton'): FarmAnimalRig {
  const root = new THREE.Group();
  const rayTargets: THREE.Object3D[] = [];

  const woolHex = variant === 'cream' ? '#FFFBEB' : '#FFF1F2';
  const woolMat = createToonMaterial(woolHex);
  const faceMat = createToonMaterial('#3B2E2A');
  const earMat = createToonMaterial('#57443E');
  const hoofMat = createToonMaterial('#29201D');
  const scarfMat = createToonMaterial(variant === 'cream' ? '#60A5FA' : '#F472B6');
  const eyeMat = createToonMaterial('#FFFFFF');

  const woolGroup = new THREE.Group();
  const puffs: [number, number, number, number][] = [
    [0, 0.52, 0, 0.34],
    [0, 0.54, 0.18, 0.27],
    [0, 0.53, -0.2, 0.27],
    [0.2, 0.51, 0.03, 0.23],
    [-0.2, 0.51, 0.03, 0.23],
    [0, 0.72, 0.02, 0.24],
  ];
  for (const [px, py, pz, pr] of puffs) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), woolMat);
    puff.position.set(px, py, pz);
    woolGroup.add(puff);
    rayTargets.push(puff);
  }
  root.add(woolGroup);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 7, 16), scarfMat);
  scarf.rotation.x = Math.PI * 0.36;
  scarf.position.set(0, 0.54, 0.26);
  root.add(scarf);

  const sheepLegPivots: { pivot: THREE.Group; diag: 1 | -1 }[] = [];
  for (const cfg of [
    { lx: -0.14, lz: 0.16, diag: 1 as const },
    { lx: 0.14, lz: 0.16, diag: -1 as const },
    { lx: -0.14, lz: -0.16, diag: -1 as const },
    { lx: 0.14, lz: -0.16, diag: 1 as const },
  ]) {
    const pivot = new THREE.Group();
    pivot.position.set(cfg.lx, 0.28, cfg.lz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.25, 8), faceMat);
    leg.position.set(0, -0.125, 0);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.06, 8), hoofMat);
    hoof.position.set(0, -0.25, 0);
    pivot.add(leg, hoof);
    root.add(pivot);
    sheepLegPivots.push({ pivot, diag: cfg.diag });
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.62, 0.34);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), faceMat);
  head.scale.set(0.95, 0.92, 1.1);
  head.position.set(0, 0.02, 0.06);
  const crownPuff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), woolMat);
  crownPuff.scale.set(1.15, 0.65, 1.0);
  crownPuff.position.set(0, 0.16, 0.02);
  headPivot.add(head, crownPuff);
  rayTargets.push(head);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), earMat);
    ear.scale.set(1.45, 0.55, 0.7);
    ear.position.set(s * 0.21, 0.04, 0.02);
    ear.rotation.z = -s * 0.38;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
    eye.position.set(s * 0.09, 0.06, 0.23);
    headPivot.add(ear, eye);
  }
  root.add(headPivot);

  const phase = variant === 'cream' ? 0.8 : 3.2;
  root.scale.setScalar(0.58);

  return {
    root,
    rayTargets,
    update: (elapsed, delta, isReady = false, isMoving = false) => {
      const walkSwing = isMoving ? Math.sin(elapsed * 8.4 + phase) * 0.45 : 0;
      const damp = Math.min(1, Math.max(0.05, delta * 12));
      for (const lp of sheepLegPivots) {
        const target = walkSwing * lp.diag;
        lp.pivot.rotation.x += (target - lp.pivot.rotation.x) * damp;
      }
      headPivot.rotation.x = isMoving
        ? 0.04 + Math.sin(elapsed * 8.4 + phase) * 0.05
        : 0.08 + Math.sin(elapsed * 1.6 + phase) * 0.14;
      headPivot.rotation.y = Math.sin(elapsed * 0.8 + phase) * 0.18;
      woolGroup.scale.setScalar(isReady ? 1.06 + Math.sin(elapsed * 3.5) * 0.02 : 0.92);
    },
  };
}

/**
 * Flowering Apiary Tree with hanging Golden Beehive, Wooden Bee Box, Honey Jars, Wildflowers & buzzing 3D bees!
 */
export function buildBeehiveTreeProp(): {
  root: THREE.Group;
  rayTargets: THREE.Object3D[];
  update: (elapsed: number, ready: boolean) => void;
} {
  const root = new THREE.Group();
  const rayTargets: THREE.Object3D[] = [];

  const trunkMat = createToonMaterial('#8B5A3C');
  const darkBarkMat = createToonMaterial('#6B4128');
  const canopyMat = createToonMaterial('#7AC75E');
  const canopyAltMat = createToonMaterial('#8FD86E');
  const hiveMat = createToonMaterial('#F59E0B');
  const stripeMat = createToonMaterial('#D97706');
  const dripMat = createToonMaterial('#FBBF24', { emissive: '#D97706', emissiveIntensity: 0.2 });
  const boxMat = createToonMaterial('#FDE68A');
  const boxAltMat = createToonMaterial('#FEF3C7');
  const woodTrimMat = createToonMaterial('#B4753E');
  const roofMat = createToonMaterial('#C26D3B');
  const blossomMat = createToonMaterial('#F9A8D4');
  const flowerGoldMat = createToonMaterial('#FACC15');
  const flowerWhiteMat = createToonMaterial('#FFFDF7');

  // Stone & grass base collar mound so tree roots sit cleanly
  const mound = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.68, 0.10, 12),
    createToonMaterial('#6FB856'),
  );
  mound.position.y = 0.05;
  root.add(mound);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.27, 1.85, 10), trunkMat);
  trunk.position.y = 0.92;
  root.add(trunk);
  rayTargets.push(trunk);

  // Flared roots around base
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const rt = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.36), darkBarkMat);
    rt.position.set(Math.sin(a) * 0.24, 0.09, Math.cos(a) * 0.24);
    rt.rotation.y = a;
    root.add(rt);
  }

  // Main horizontal branch holding hanging golden hive (facing +Z/right cleanly)
  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.095, 0.96, 8), trunkMat);
  branch.position.set(0.42, 1.56, 0.06);
  branch.rotation.z = -0.95;
  const secondaryBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.68, 8), trunkMat);
  secondaryBranch.position.set(-0.34, 1.62, -0.08);
  secondaryBranch.rotation.z = 0.85;
  root.add(branch, secondaryBranch);

  const canopies: [number, number, number, number, boolean][] = [
    [0, 2.22, 0, 0.92, false],
    [-0.48, 1.98, 0.24, 0.64, true],
    [0.52, 2.04, -0.14, 0.68, false],
    [-0.12, 2.68, -0.12, 0.6, true],
    [0.14, 2.38, 0.38, 0.52, false],
  ];
  for (const [cx, cy, cz, cr, alt] of canopies) {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(cr, 1),
      alt ? canopyAltMat : canopyMat,
    );
    puff.position.set(cx, cy, cz);
    root.add(puff);
    rayTargets.push(puff);
  }

  // Abundant pink & cream cherry-blossoms across canopy
  for (const [fx, fy, fz] of [
    [-0.58, 2.12, 0.62],
    [0.36, 2.42, 0.56],
    [0.68, 2.05, 0.32],
    [-0.24, 2.66, 0.34],
    [0.06, 2.14, 0.82],
    [-0.45, 2.38, -0.32],
  ]) {
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), blossomMat);
    bl.position.set(fx, fy, fz);
    root.add(bl);
  }

  // Hanging Golden Honeycomb Skep Hive + Wax Drip + Vine Cord
  const hiveGroup = new THREE.Group();
  hiveGroup.position.set(0.76, 1.38, 0.16);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 6), darkBarkMat);
  cord.position.y = 0.12;
  hiveGroup.add(cord);

  const tierRadii = [0.13, 0.19, 0.21, 0.17, 0.11];
  for (let i = 0; i < tierRadii.length; i++) {
    const tier = new THREE.Mesh(
      new THREE.TorusGeometry(tierRadii[i], 0.056, 8, 16),
      i % 2 === 0 ? hiveMat : stripeMat,
    );
    tier.rotation.x = Math.PI / 2;
    tier.position.y = -i * 0.075;
    hiveGroup.add(tier);
    rayTargets.push(tier);
  }
  // Recessed dark entrance notch + golden rim
  const holeRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.016, 6, 12),
    dripMat,
  );
  holeRim.position.set(0, -0.15, 0.22);
  const hole = new THREE.Mesh(
    new THREE.SphereGeometry(0.054, 8, 6),
    createToonMaterial('#451A03'),
  );
  hole.position.set(0, -0.15, 0.21);
  // Golden honey drop hanging at bottom tip
  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), dripMat);
  drip.scale.set(0.85, 1.35, 0.85);
  drip.position.set(0.04, -0.36, 0.06);
  hiveGroup.add(holeRim, hole, drip);
  root.add(hiveGroup);

  // Detailed Two-Tier Langstroth Bee Box on Timber Stand + Pitched Gable Roof + Honey Jar
  const boxGroup = new THREE.Group();
  boxGroup.position.set(-0.62, 0, 0.34);

  const legOffsets: [number, number][] = [
    [-0.24, -0.16],
    [0.24, -0.16],
    [-0.24, 0.16],
    [0.24, 0.16],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.07), darkBarkMat);
    leg.position.set(lx, 0.09, lz);
    boxGroup.add(leg);
  }
  const boxPlatform = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.46), woodTrimMat);
  boxPlatform.position.y = 0.19;
  const apiaryLower = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.42), boxMat);
  apiaryLower.position.y = 0.35;
  const dividerBand = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.04, 0.45), woodTrimMat);
  dividerBand.position.y = 0.49;
  const apiaryUpper = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.42), boxAltMat);
  apiaryUpper.position.y = 0.63;
  // Slanted landing ramp + dark hive slot on front (+Z)
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.04), createToonMaterial('#451A03'));
  slot.position.set(0, 0.26, 0.21);
  const landingLedge = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.14), woodTrimMat);
  landingLedge.position.set(0, 0.22, 0.27);
  landingLedge.rotation.x = 0.22;
  // Pitched roof overhang
  const roofBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.54), roofMat);
  roofBase.position.y = 0.78;
  const roofCap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.38, 0.16, 4), roofMat);
  roofCap.rotation.y = Math.PI / 4;
  roofCap.scale.set(1.25, 1, 0.95);
  roofCap.position.y = 0.87;
  // Tiny golden honey jar sitting on top of stand edge
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.13, 10), dripMat);
  jar.position.set(0.44, 0.065, 0.16);
  const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 10), flowerWhiteMat);
  jarLid.position.set(0.44, 0.14, 0.16);

  boxGroup.add(
    boxPlatform,
    apiaryLower,
    dividerBand,
    apiaryUpper,
    slot,
    landingLedge,
    roofBase,
    roofCap,
    jar,
    jarLid,
  );
  root.add(boxGroup);
  rayTargets.push(apiaryLower, apiaryUpper, roofBase);

  // Wildflower cluster around tree base
  const flSpots: [number, number, boolean][] = [
    [0.52, 0.42, true],
    [0.68, 0.28, false],
    [-0.18, 0.62, true],
    [0.24, 0.58, false],
  ];
  for (const [fx, fz, gold] of flSpots) {
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 7, 6),
      gold ? flowerGoldMat : flowerWhiteMat,
    );
    fl.scale.set(1.15, 0.5, 1.15);
    fl.position.set(fx, 0.06, fz);
    root.add(fl);
  }

  // 3 Tiny buzzing 3D bees
  const bees: THREE.Group[] = [];
  const beeBodyMat = createToonMaterial('#FACC15');
  const beeWingMat = createToonMaterial('#FFFFFF', { transparent: true, opacity: 0.88 });
  for (let i = 0; i < 3; i++) {
    const bee = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), beeBodyMat);
    b.scale.set(0.85, 0.85, 1.25);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.045), beeWingMat);
    w.position.y = 0.045;
    bee.add(b, w);
    root.add(bee);
    bees.push(bee);
  }

  return {
    root,
    rayTargets,
    update: (elapsed, ready) => {
      hiveGroup.rotation.z = Math.sin(elapsed * 1.8) * 0.04;
      const speed = ready ? 3.2 : 1.9;
      bees.forEach((bee, idx) => {
        const a = elapsed * speed + idx * 2.1;
        bee.position.set(
          0.76 + Math.cos(a) * 0.42,
          1.22 + Math.sin(a * 1.7) * 0.16,
          0.16 + Math.sin(a) * 0.42,
        );
        bee.rotation.y = -a;
      });
    },
  };
}

/**
 * Cozy Artisan Workshop Station: Stone Windmill Tower, Copper Jam Cauldron & Oak Juice Press.
 */
export function buildArtisanStationProp(): {
  root: THREE.Group;
  rayTargets: THREE.Object3D[];
  update: (elapsed: number, active: boolean) => void;
} {
  const root = new THREE.Group();
  const rayTargets: THREE.Object3D[] = [];

  const stoneMat = createToonMaterial('#94A3B8');
  const stoneTrimMat = createToonMaterial('#64748B');
  const woodMat = createToonMaterial('#A96E42');
  const darkWoodMat = createToonMaterial('#7C4D2B');
  const copperMat = createToonMaterial('#E07A42');
  const brassMat = createToonMaterial('#FACC15');
  const roofMat = createToonMaterial('#4B89C8');

  // Stone foundation plinth + raised timber deck (well separated, zero Z-fighting)
  const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.14, 1.65), stoneTrimMat);
  stonePlinth.position.y = 0.07;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.30, 0.12, 1.50), woodMat);
  deck.position.y = 0.20;
  root.add(stonePlinth, deck);
  rayTargets.push(stonePlinth, deck);

  // Stone Mill Tower with timber doorway, collar trim, conical roof & finial
  const millPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.22, 12), stoneTrimMat);
  millPlinth.position.set(-0.56, 0.37, -0.08);
  const millBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 1.32, 12), stoneMat);
  millBase.position.set(-0.56, 1.14, -0.08);
  const millCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.10, 12), darkWoodMat);
  millCollar.position.set(-0.56, 1.82, -0.08);
  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.62, 12), roofMat);
  millRoof.position.set(-0.56, 2.18, -0.08);
  const millFinial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), brassMat);
  millFinial.position.set(-0.56, 2.52, -0.08);
  const millDoor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.12), darkWoodMat);
  millDoor.position.set(-0.56, 0.54, 0.46);
  root.add(millPlinth, millBase, millCollar, millRoof, millFinial, millDoor);
  rayTargets.push(millBase, millRoof, millDoor);

  // Rotor Hub & 4 Offset Wooden Sails (sail offset cleanly along +Z past spar!)
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10), darkWoodMat);
  hub.rotation.x = Math.PI / 2;
  hub.position.set(-0.56, 1.50, 0.44);
  root.add(hub);

  const rotor = new THREE.Group();
  rotor.position.set(-0.56, 1.50, 0.52);
  const sailMat = createToonMaterial('#FFFDF7');
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.72, 0.045), darkWoodMat);
    spar.position.y = 0.36;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.032), sailMat);
    sail.position.set(0.11, 0.46, 0.042);
    arm.add(spar, sail);
    rotor.add(arm);
  }
  root.add(rotor);

  // Copper Jam Cauldron + Brick Hearth + Juice Press on the right side
  const hearth = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.24, 12), stoneTrimMat);
  hearth.position.set(0.55, 0.38, 0.06);
  const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.27, 0.44, 14), copperMat);
  vat.position.set(0.55, 0.72, 0.06);
  const vatRim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.035, 7, 16), brassMat);
  vatRim.rotation.x = Math.PI / 2;
  vatRim.position.set(0.55, 0.94, 0.06);
  const berryGlaze = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.06, 14),
    createToonMaterial('#EC4899'),
  );
  berryGlaze.position.set(0.55, 0.93, 0.06);
  const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.48, 8), darkWoodMat);
  crank.position.set(0.55, 1.15, 0.06);
  const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.055, 0.055), darkWoodMat);
  handleBar.position.set(0.55, 1.38, 0.06);

  // Oak aging barrel beside the press
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 12), woodMat);
  barrel.position.set(0.04, 0.44, 0.42);
  const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.045, 12), stoneTrimMat);
  hoop.position.set(0.04, 0.52, 0.42);

  root.add(hearth, vat, vatRim, berryGlaze, crank, handleBar, barrel, hoop);
  rayTargets.push(vat, handleBar, barrel);

  return {
    root,
    rayTargets,
    update: (elapsed, active) => {
      rotor.rotation.z = -elapsed * (active ? 2.1 : 0.75);
      handleBar.rotation.y = active ? elapsed * 2.6 : 0.35;
    },
  };
}

/**
 * Standalone Valley Feed Mill Machine ("Máy Làm Thức Ăn Chăn Nuôi"):
 * Stone plinth, oak timber crusher frame, grain-filled wooden hopper,
 * spinning paddle flywheel, chute into feed trough & tied grain sacks.
 */
export function buildFeedMillProp(): {
  root: THREE.Group;
  rayTargets: THREE.Object3D[];
  update: (elapsed: number, active: boolean) => void;
} {
  const root = new THREE.Group();
  const rayTargets: THREE.Object3D[] = [];

  const stoneMat = createToonMaterial('#8E9DAD');
  const darkStoneMat = createToonMaterial('#64748B');
  const woodMat = createToonMaterial('#B67642');
  const darkWoodMat = createToonMaterial('#7C4D2B');
  const hopperMat = createToonMaterial('#65A30D');
  const trimMat = createToonMaterial('#FACC15');
  const grainMat = createToonMaterial('#FDE047');
  const sackMat = createToonMaterial('#F5E6C8');
  const bandMat = createToonMaterial('#D97706');
  const ironMat = createToonMaterial('#475569');

  // Elevated stone plinth & timber deck
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.16, 1.48), darkStoneMat);
  plinth.position.y = 0.08;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.1, 1.32), woodMat);
  deck.position.y = 0.21;
  root.add(plinth, deck);
  rayTargets.push(plinth, deck);

  // Heavy Timber Crusher Frame (4 corner posts + crossbeams)
  for (const px of [-0.54, 0.14]) {
    for (const pz of [-0.36, 0.36]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.05, 0.11), darkWoodMat);
      post.position.set(px, 0.76, pz);
      root.add(post);
    }
  }
  const millDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.64, 14),
    stoneMat,
  );
  millDrum.rotation.x = Math.PI / 2;
  millDrum.position.set(-0.2, 0.68, 0);
  root.add(millDrum);
  rayTargets.push(millDrum);

  // Tapered Green Timber Hopper above crusher drum filled with golden grain
  const hopper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.22, 0.44, 4),
    hopperMat,
  );
  hopper.rotation.y = Math.PI / 4;
  hopper.position.set(-0.2, 1.24, 0);
  const hopperRim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.7), darkWoodMat);
  hopperRim.position.set(-0.2, 1.46, 0);
  const grainMound = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), grainMat);
  grainMound.scale.set(1.05, 0.48, 1.05);
  grainMound.position.set(-0.2, 1.44, 0);
  root.add(hopper, hopperRim, grainMound);
  rayTargets.push(hopper, hopperRim);

  // Front rotating crusher wheel & crank shaft (+Z facing!)
  const flywheelPivot = new THREE.Group();
  flywheelPivot.position.set(-0.2, 0.68, 0.38);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16), ironMat);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 10), trimMat);
  wheelHub.rotation.x = Math.PI / 2;
  flywheelPivot.add(wheelRim, wheelHub);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.03), darkWoodMat);
    spoke.rotation.z = (i * Math.PI) / 4;
    flywheelPivot.add(spoke);
  }
  root.add(flywheelPivot);
  rayTargets.push(wheelRim);

  // Slanted feed chute pouring pellets into wooden feed trough on +X side
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.28), ironMat);
  chute.position.set(0.32, 0.56, 0);
  chute.rotation.z = -0.38;
  const trough = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.52), darkWoodMat);
  trough.position.set(0.58, 0.38, 0.02);
  const pellets = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), trimMat);
  pellets.scale.set(1.15, 0.48, 1.05);
  pellets.position.set(0.58, 0.48, 0.02);
  root.add(chute, trough, pellets);
  rayTargets.push(trough, chute);

  // Two cozy stitched feed sacks sitting beside the machine
  for (const [sx, sz, h] of [
    [-0.72, 0.32, 0.28],
    [-0.64, -0.3, 0.24],
  ]) {
    const sack = new THREE.Mesh(new THREE.BoxGeometry(0.24, h, 0.18), sackMat);
    sack.position.set(sx, 0.26 + h * 0.5, sz);
    sack.rotation.y = sx * 0.5;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.2), bandMat);
    band.position.set(sx, 0.26 + h * 0.5, sz);
    band.rotation.y = sx * 0.5;
    root.add(sack, band);
    rayTargets.push(sack);
  }

  return {
    root,
    rayTargets,
    update: (elapsed, active) => {
      const speed = active ? 3.2 : 0.45;
      flywheelPivot.rotation.z = -elapsed * speed;
      grainMound.position.y = 1.44 + (active ? Math.sin(elapsed * 9) * 0.015 : 0);
    },
  };
}

export function buildNectarBushMesh(hasNectar: boolean): {
  root: THREE.Group;
  rayTargets: THREE.Object3D[];
} {
  const root = new THREE.Group();
  const rayTargets: THREE.Object3D[] = [];

  const leafMat = createToonMaterial(hasNectar ? '#3DA34D' : '#9E8E6A');
  const leafDarkMat = createToonMaterial(hasNectar ? '#2F823D' : '#7D6F51');

  const clumps: [number, number, number, number][] = [
    [0, 0.24, 0, 0.28],
    [-0.17, 0.19, 0.1, 0.2],
    [0.18, 0.18, 0.08, 0.19],
    [-0.08, 0.2, -0.15, 0.19],
    [0.14, 0.2, -0.12, 0.18],
  ];
  clumps.forEach(([x, y, z, r], idx) => {
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      idx % 2 === 0 ? leafMat : leafDarkMat,
    );
    m.scale.set(1.12, 0.85, 1.12);
    m.position.set(x, y, z);
    root.add(m);
    rayTargets.push(m);
  });

  if (hasNectar) {
    const petalMats = [
      createToonMaterial('#FACC15'),
      createToonMaterial('#FDE047'),
      createToonMaterial('#FB923C'),
    ];
    const centerMat = createToonMaterial('#B45309');
    const blooms: [number, number, number][] = [
      [0, 0.45, 0.04],
      [-0.18, 0.36, 0.16],
      [0.2, 0.35, 0.12],
      [-0.12, 0.38, -0.16],
      [0.15, 0.37, -0.15],
      [0.02, 0.31, 0.24],
    ];
    blooms.forEach(([bx, by, bz], idx) => {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 8, 6),
        petalMats[idx % petalMats.length],
      );
      fl.scale.set(1.2, 0.65, 1.2);
      fl.position.set(bx, by, bz);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 5), centerMat);
      core.position.set(bx, by + 0.032, bz);
      root.add(fl, core);
      rayTargets.push(fl);
    });
  } else {
    const twigMat = createToonMaterial('#6B5842');
    for (const [tx, tz, rz] of [
      [-0.1, 0.06, 0.35],
      [0.12, -0.05, -0.32],
      [0.02, 0.1, 0.15],
    ]) {
      const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.24, 5), twigMat);
      twig.position.set(tx, 0.36, tz);
      twig.rotation.z = rz;
      root.add(twig);
    }
  }

  return { root, rayTargets };
}
