import * as THREE from 'three';
import { createToonMaterial } from '../engine/materials';
import {
  configureRendererToneMapping,
  ensureRendererMaterialMode,
  isConstrainedLegacyDevice,
} from '../engine/rendererSetup';
import {
  ToolId,
  isAxeTool,
  isHoeTool,
  isPickaxeTool,
} from '../types/townSystem';
import {
  buildBugNetMesh,
  buildDetailedFishingRodMesh,
  buildFish3DMesh,
  buildTongsMesh,
} from '../features/fishing/fishingAssets';
import { buildBugStaticMesh } from '../features/bugs/bugAssets';
import { buildSeaStaticMesh } from '../features/sea/seaAssets';
import {
  buildMushroom3DMesh,
  buildMushroomSoup3DMesh,
} from '../features/mushrooms/mushroomAssets';
import {
  buildDish3DMesh,
  buildFarmItem3DMesh,
  buildHoeMesh,
  buildWateringCanMesh,
} from '../features/farming/farmingAssets';

/**
 * Builds a clean, bold low-poly 3D Tool Group anchored at the hand grip (0,0,0),
 * handle extending along +Y and blade/pick head facing +Z (forward).
 */
export function buildTool3DMesh(toolId: ToolId): THREE.Group {
  if (toolId === 'tool_rod_wood') {
    const rodRig = buildDetailedFishingRodMesh('wood');
    return rodRig.group;
  }
  if (toolId === 'tool_net_wood') {
    return buildBugNetMesh('wood');
  }
  if (toolId === 'tool_tongs_wood') {
    const tongs = buildTongsMesh();
    tongs.setOpenAmount(0.42);
    return tongs.group;
  }
  if (isHoeTool(toolId)) {
    const hoeTier = toolId.endsWith('_gold')
      ? 'gold'
      : toolId.endsWith('_iron')
        ? 'iron'
        : toolId.endsWith('_stone')
          ? 'stone'
          : 'wood';
    return buildHoeMesh(hoeTier);
  }

  const g = new THREE.Group();
  const tier = toolId.endsWith('_gold')
    ? 'gold'
    : toolId.endsWith('_iron')
      ? 'iron'
      : toolId.endsWith('_stone')
        ? 'stone'
        : 'wood';
  const isAxe = isAxeTool(toolId);

  const handleMat = createToonMaterial(
    tier === 'gold'
      ? '#5C2E14'
      : tier === 'iron'
        ? '#6B4326'
        : tier === 'stone'
          ? '#7B4E2D'
          : '#C68B56',
  );
  const headMat = createToonMaterial(
    tier === 'gold'
      ? '#EAB308'
      : tier === 'iron'
        ? '#94A3B8'
        : tier === 'stone'
          ? '#8491A0'
          : '#8C522B',
  );
  const collarMat =
    tier === 'gold'
      ? createToonMaterial('#FEF08A')
      : tier === 'iron'
        ? createToonMaterial('#E2E8F0')
        : null;

  // 1. Clean smooth wooden handle
  const shaftLen = 0.74;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.032, shaftLen, 10),
    handleMat,
  );
  shaft.position.y = 0.25;
  g.add(shaft);

  if (collarMat) {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.036, 0.08, 10),
      collarMat,
    );
    collar.position.y = 0.56;
    g.add(collar);
  }

  if (isAxe) {
    // 2. Single-piece smooth flared Axe Head pointing +Z
    const shape = new THREE.Shape();
    shape.moveTo(-0.045, -0.055);
    shape.lineTo(0.145, -0.105);
    shape.quadraticCurveTo(0.185, 0.0, 0.145, 0.105);
    shape.lineTo(-0.045, 0.055);
    shape.closePath();

    const headGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    // Center thickness along Z before rotating so blade lies in YZ plane facing +Z
    headGeo.translate(0, 0, -0.028);
    headGeo.rotateY(-Math.PI / 2);

    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.position.set(0, 0.51, 0.03);
    g.add(headMesh);
  } else {
    // 2. Single-piece smooth crescent Pickaxe Head spanning +Z to -Z
    const shape = new THREE.Shape();
    shape.moveTo(0.25, -0.042);
    shape.quadraticCurveTo(0.0, 0.058, -0.22, -0.035);
    shape.quadraticCurveTo(-0.24, -0.045, -0.2, -0.005);
    shape.quadraticCurveTo(0.0, 0.115, 0.22, 0.005);
    shape.quadraticCurveTo(0.265, -0.022, 0.25, -0.042);
    shape.closePath();

    const headGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.062,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    headGeo.translate(0, 0, -0.031);
    headGeo.rotateY(-Math.PI / 2);

    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.position.set(0, 0.50, 0);
    g.add(headMesh);
  }

  g.scale.setScalar(1.1);
  return g;
}

/**
 * Builds cute low-poly 3D geometry for materials, crops, drops & crafted items.
 * Used both as 3D ground drops and for static 3D UI thumbnails.
 */
export function buildItem3DMesh(itemId: string): THREE.Group {
  if (
    isAxeTool(itemId) ||
    isPickaxeTool(itemId) ||
    isHoeTool(itemId)
  ) {
    const tool = buildTool3DMesh(itemId as ToolId);
    tool.position.set(0, -0.22, -0.02);
    tool.rotation.set(0.28, -0.55, -0.25);
    return tool;
  }

  if (itemId === 'world_watering_can' || itemId === 'tool_watering_can') {
    const can = buildWateringCanMesh();
    can.rotation.set(0.15, -0.58, 0.05);
    return can;
  }

  if (itemId === 'tool_rod_wood') {
    const rod = buildDetailedFishingRodMesh('wood').group;
    rod.rotation.set(0.22, -0.45, -0.42);
    return rod;
  }

  if (itemId === 'tool_net_wood') {
    const net = buildBugNetMesh('wood');
    net.rotation.set(0.24, -0.5, -0.34);
    return net;
  }

  if (itemId === 'tool_tongs_wood') {
    const tongs = buildTongsMesh();
    tongs.setOpenAmount(0.45);
    tongs.group.position.set(0, 0, -0.2);
    tongs.group.rotation.set(0.55, -0.58, 0.25);
    tongs.group.scale.setScalar(1.05);
    return tongs.group;
  }

  if (itemId.startsWith('fish_')) {
    const fish = buildFish3DMesh(itemId);
    fish.rotation.set(0.18, -Math.PI * 0.35, 0.12);
    return fish;
  }

  if (itemId.startsWith('bug_')) {
    const bug = buildBugStaticMesh(itemId);
    bug.rotation.set(0.28, -Math.PI * 0.28, 0.05);
    return bug;
  }

  if (itemId.startsWith('sea_')) {
    const sea = buildSeaStaticMesh(itemId);
    sea.rotation.set(0.24, -Math.PI * 0.26, 0.08);
    return sea;
  }

  if (itemId.startsWith('mushroom_')) {
    const mush = buildMushroom3DMesh(itemId);
    mush.scale.setScalar(1.18);
    mush.rotation.set(0.18, -0.35, 0);
    return mush;
  }

  if (itemId.startsWith('soup_')) {
    const soup = buildMushroomSoup3DMesh(itemId);
    soup.scale.setScalar(1.22);
    soup.rotation.set(0.28, 0.42, 0);
    return soup;
  }

  if (itemId.startsWith('dish_') || itemId.startsWith('meal_')) {
    const dish = buildDish3DMesh(itemId);
    dish.rotation.set(0.22, 0.45, 0);
    return dish;
  }

  const farmMesh = buildFarmItem3DMesh(itemId);
  if (farmMesh) {
    return farmMesh;
  }

  const g = new THREE.Group();

  switch (itemId) {
    case 'mat_wood': {
      const barkMat = createToonMaterial('#9B6239');
      const heartMat = createToonMaterial('#E8C391');
      const logA = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.115, 0.42, 10),
        barkMat,
      );
      logA.rotation.z = Math.PI / 2;
      logA.rotation.y = 0.25;
      logA.position.set(0, 0.08, 0.06);
      const capA1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.43, 10),
        heartMat,
      );
      capA1.rotation.copy(logA.rotation);
      capA1.position.copy(logA.position);

      const logB = logA.clone();
      logB.rotation.y = -0.35;
      logB.position.set(0.02, 0.16, -0.07);
      const capB = capA1.clone();
      capB.rotation.copy(logB.rotation);
      capB.position.copy(logB.position);

      g.add(logA, capA1, logB, capB);
      break;
    }

    case 'mat_stone': {
      const stoneMat = createToonMaterial('#828B96');
      const darkMat = createToonMaterial('#646D78');
      const chunkA = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18, 0),
        stoneMat,
      );
      chunkA.scale.set(1.15, 0.85, 0.95);
      chunkA.position.set(-0.04, 0.12, 0.02);
      const chunkB = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.12, 0),
        darkMat,
      );
      chunkB.position.set(0.13, 0.09, -0.05);
      const glint = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.06, 0),
        createToonMaterial('#CBD5E1'),
      );
      glint.position.set(-0.06, 0.23, 0.06);
      g.add(chunkA, chunkB, glint);
      break;
    }

    case 'mat_iron': {
      const ironMat = createToonMaterial('#94A3B8');
      const shineMat = createToonMaterial('#E2E8F0');
      const ingot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.18, 0.12, 4),
        ironMat,
      );
      ingot.rotation.y = Math.PI / 4;
      ingot.scale.set(1.45, 0.9, 0.85);
      ingot.position.y = 0.08;
      const topHighlight = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.025, 0.09),
        shineMat,
      );
      topHighlight.position.y = 0.145;
      g.add(ingot, topHighlight);
      break;
    }

    case 'ore_iron': {
      const rockMat = createToonMaterial('#5B6470');
      const veinMat = createToonMaterial('#CBD5E1');
      const nuggetMat = createToonMaterial('#94A3B8');
      const baseRock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18, 0),
        rockMat,
      );
      baseRock.scale.set(1.12, 0.88, 1.0);
      baseRock.position.y = 0.13;
      g.add(baseRock);
      for (const [vx, vy, vz, vr] of [
        [-0.08, 0.21, 0.11, 0.068],
        [0.11, 0.16, 0.08, 0.062],
        [0.02, 0.24, -0.07, 0.058],
      ]) {
        const nug = new THREE.Mesh(
          new THREE.DodecahedronGeometry(vr, 0),
          vr > 0.064 ? veinMat : nuggetMat,
        );
        nug.position.set(vx, vy, vz);
        g.add(nug);
      }
      break;
    }

    case 'ore_gold': {
      const rockMat = createToonMaterial('#57534E');
      const goldMat = createToonMaterial('#FACC15', {
        emissive: '#CA8A04',
        emissiveIntensity: 0.28,
      });
      const gleamMat = createToonMaterial('#FEF08A', {
        emissive: '#EAB308',
        emissiveIntensity: 0.35,
      });
      const baseRock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18, 0),
        rockMat,
      );
      baseRock.scale.set(1.1, 0.9, 0.96);
      baseRock.position.y = 0.13;
      g.add(baseRock);
      for (const [vx, vy, vz, vr, bright] of [
        [-0.08, 0.22, 0.11, 0.07, true],
        [0.11, 0.17, 0.09, 0.062, false],
        [0.01, 0.25, -0.06, 0.06, true],
      ] as [number, number, number, number, boolean][]) {
        const nug = new THREE.Mesh(
          new THREE.OctahedronGeometry(vr, 0),
          bright ? gleamMat : goldMat,
        );
        nug.position.set(vx, vy, vz);
        g.add(nug);
      }
      break;
    }

    case 'mat_diamond': {
      const diaMat = createToonMaterial('#38BDF8', {
        emissive: '#0284C7',
        emissiveIntensity: 0.34,
      });
      const crownMat = createToonMaterial('#BAE6FD', {
        emissive: '#38BDF8',
        emissiveIntensity: 0.28,
      });
      const gem = new THREE.Group();
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.17, 0.075, 6),
        crownMat,
      );
      crown.position.y = 0.21;
      const pavilion = new THREE.Mesh(
        new THREE.ConeGeometry(0.17, 0.2, 6),
        diaMat,
      );
      pavilion.rotation.x = Math.PI;
      pavilion.position.y = 0.075;
      gem.add(crown, pavilion);
      gem.rotation.z = -0.18;
      gem.position.y = 0.04;
      g.add(gem);
      break;
    }

    case 'mat_fossil_shell': {
      const slabMat = createToonMaterial('#B5A48B');
      const shellMat = createToonMaterial('#EFE4CF');
      const ridgeMat = createToonMaterial('#C6B395');
      const seamMat = createToonMaterial('#9C8262');
      const slab = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.17, 0),
        slabMat,
      );
      slab.scale.set(1.25, 0.42, 1.08);
      slab.position.y = 0.06;
      const spiral = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.036, 7, 16),
        shellMat,
      );
      spiral.rotation.x = Math.PI / 2;
      spiral.position.set(0, 0.13, 0);
      const innerCoil = new THREE.Mesh(
        new THREE.SphereGeometry(0.056, 8, 7),
        ridgeMat,
      );
      innerCoil.scale.set(1, 0.65, 1);
      innerCoil.position.set(-0.015, 0.145, 0);
      const lip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.036, 0.07, 8),
        seamMat,
      );
      lip.rotation.z = Math.PI / 2;
      lip.position.set(0.095, 0.135, 0.04);
      g.add(slab, spiral, innerCoil, lip);
      break;
    }

    case 'mat_fossil_clam': {
      const slabMat = createToonMaterial('#ADA08D');
      const shellMat = createToonMaterial('#F4E8D3');
      const ribMat = createToonMaterial('#D2BC99');
      const umboMat = createToonMaterial('#AE906A');
      const slab = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.175, 0),
        slabMat,
      );
      slab.scale.set(1.25, 0.4, 1.12);
      slab.position.y = 0.055;

      const fan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.06, 0.045, 12, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
        shellMat,
      );
      fan.position.set(0, 0.125, 0.02);
      fan.rotation.y = Math.PI * 0.5;
      g.add(slab, fan);

      for (let i = -2; i <= 2; i++) {
        const rib = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.014, 0.12, 4, 6),
          i % 2 === 0 ? ribMat : shellMat,
        );
        const a = i * 0.24;
        rib.rotation.x = Math.PI * 0.47;
        rib.rotation.z = -a;
        rib.position.set(Math.sin(a) * 0.075, 0.148, 0.015 - Math.cos(a) * 0.035);
        g.add(rib);
      }
      const hinge = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 6),
        umboMat,
      );
      hinge.scale.set(1.3, 0.72, 0.85);
      hinge.position.set(0, 0.135, 0.085);
      g.add(hinge);
      break;
    }

    case 'mat_crystal': {
      const cryMat = createToonMaterial('#38BDF8', {
        emissive: '#0284C7',
        emissiveIntensity: 0.25,
      });
      const mainC = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        cryMat,
      );
      mainC.scale.set(0.85, 1.45, 0.85);
      mainC.position.set(0, 0.17, 0);
      const sideC = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.1, 0),
        createToonMaterial('#BAE6FD'),
      );
      sideC.scale.set(0.8, 1.35, 0.8);
      sideC.rotation.z = -0.45;
      sideC.position.set(0.12, 0.11, 0.04);
      g.add(mainC, sideC);
      break;
    }

    case 'mat_cloth': {
      const clothMat = createToonMaterial('#EC8FA9');
      const coreMat = createToonMaterial('#B68352');
      const roll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.34, 14),
        clothMat,
      );
      roll.rotation.z = Math.PI / 2;
      roll.rotation.y = 0.3;
      roll.position.y = 0.12;
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.37, 10),
        coreMat,
      );
      core.rotation.copy(roll.rotation);
      core.position.copy(roll.position);
      g.add(roll, core);
      break;
    }

    case 'mat_bamboo': {
      const bamMat = createToonMaterial('#4EB857');
      const ringMat = createToonMaterial('#A7F3D0');
      const leafMat = createToonMaterial('#22C55E');
      const ropeMat = createToonMaterial('#C58B52');
      for (const [bx, by] of [
        [-0.06, 0.08],
        [0.06, 0.08],
        [0, 0.16],
      ]) {
        const stalk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.052, 0.34, 8),
          bamMat,
        );
        stalk.rotation.z = Math.PI * 0.5;
        stalk.rotation.y = 0.25;
        stalk.position.set(bx * 0.35, by, bx * 0.8);
        const knot = new THREE.Mesh(
          new THREE.TorusGeometry(0.052, 0.011, 5, 10),
          ringMat,
        );
        knot.rotation.y = Math.PI * 0.5 + 0.25;
        knot.position.copy(stalk.position);
        g.add(stalk, knot);
      }
      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.015, 6, 12),
        ropeMat,
      );
      tie.rotation.y = Math.PI * 0.5 + 0.25;
      tie.position.y = 0.11;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 5), leafMat);
      leaf.rotation.z = -0.7;
      leaf.position.set(0.14, 0.22, 0);
      g.add(tie, leaf);
      break;
    }

    case 'mat_bamboo_shoot': {
      const bodyMat = createToonMaterial('#B4844A');
      const sheathMat = createToonMaterial('#EBD39A');
      const tipMat = createToonMaterial('#4ADE80');
      const base = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.34, 9), bodyMat);
      base.position.y = 0.17;
      const sheath = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.28, 9), sheathMat);
      sheath.position.set(0.02, 0.2, 0.015);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 8), tipMat);
      tip.position.y = 0.33;
      g.add(base, sheath, tip);
      break;
    }

    case 'ing_flour': {
      const bag = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 10),
        createToonMaterial('#F5E6C8'),
      );
      bag.scale.set(1.0, 1.25, 0.82);
      bag.position.y = 0.15;
      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(0.075, 0.018, 6, 12),
        createToonMaterial('#C58B52'),
      );
      tie.rotation.x = Math.PI / 2;
      tie.position.y = 0.28;
      const rim = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.08, 8),
        createToonMaterial('#F5E6C8'),
      );
      rim.rotation.x = Math.PI;
      rim.position.y = 0.32;
      g.add(bag, tie, rim);
      break;
    }

    case 'ing_apple': {
      const apple = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 14, 12),
        createToonMaterial('#E84B43'),
      );
      apple.scale.set(1.05, 0.96, 1.05);
      apple.position.y = 0.15;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.09, 6),
        createToonMaterial('#7C4B2C'),
      );
      stem.position.y = 0.32;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 6),
        createToonMaterial('#58B458'),
      );
      leaf.scale.set(1.3, 0.35, 0.7);
      leaf.position.set(0.05, 0.33, 0);
      leaf.rotation.z = 0.35;
      g.add(apple, stem, leaf);
      break;
    }

    case 'ing_berry': {
      const berryMatA = createToonMaterial('#5B5CE2');
      const berryMatB = createToonMaterial('#4338CA');
      const leafMat = createToonMaterial('#58B458');
      const bOffsets: [number, number, number, number][] = [
        [-0.075, 0.13, 0.04, 0.105],
        [0.08, 0.12, 0.03, 0.10],
        [0.0, 0.21, -0.05, 0.11],
      ];
      bOffsets.forEach(([bx, by, bz, br], idx) => {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(br, 10, 8),
          idx === 1 ? berryMatB : berryMatA,
        );
        orb.position.set(bx, by, bz);
        g.add(orb);
      });
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 8, 6),
        leafMat,
      );
      leaf.scale.set(1.35, 0.35, 0.72);
      leaf.position.set(0.04, 0.31, 0.02);
      leaf.rotation.z = 0.32;
      g.add(leaf);
      break;
    }

    case 'ing_coconut': {
      const husk = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 14, 10),
        createToonMaterial('#65A30D'),
      );
      husk.scale.set(1.02, 1.12, 1.02);
      husk.position.y = 0.165;
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.135, 12, 9),
        createToonMaterial('#7C4B2C'),
      );
      shell.position.set(0, 0.145, 0.032);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.068, 0.04, 7),
        createToonMaterial('#3F6212'),
      );
      cap.position.y = 0.33;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 6),
        createToonMaterial('#4ADE80'),
      );
      leaf.scale.set(1.35, 0.32, 0.65);
      leaf.position.set(0.055, 0.335, 0);
      leaf.rotation.z = 0.32;
      g.add(husk, shell, cap, leaf);
      break;
    }

    case 'ing_honey': {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.15, 0.25, 12),
        createToonMaterial('#F59E0B'),
      );
      jar.position.y = 0.14;
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.125, 0.125, 0.055, 12),
        createToonMaterial('#FFF3D2'),
      );
      cap.position.y = 0.29;
      g.add(jar, cap);
      break;
    }

    case 'seed_strawberry':
    case 'seed_wheat': {
      const isBerry = itemId === 'seed_strawberry';
      const pouch = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.29, 0.08),
        createToonMaterial(isBerry ? '#FBCFE8' : '#FEF08A'),
      );
      pouch.position.y = 0.15;
      pouch.rotation.x = -0.15;
      const badge = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 8),
        createToonMaterial(isBerry ? '#EC4899' : '#CA8A04'),
      );
      badge.scale.set(1, 1, 0.45);
      badge.position.set(0, 0.16, 0.045);
      badge.rotation.x = -0.15;
      g.add(pouch, badge);
      break;
    }

    case 'item_nectar_bush': {
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18, 1),
        createToonMaterial('#3DA34D'),
      );
      bush.scale.set(1.15, 0.85, 1.15);
      bush.position.y = 0.14;
      g.add(bush);
      const flMatA = createToonMaterial('#FACC15');
      const flMatB = createToonMaterial('#FB923C');
      const flSpots: [number, number, number][] = [
        [0, 0.28, 0.04],
        [-0.11, 0.22, 0.11],
        [0.12, 0.21, 0.09],
        [-0.08, 0.23, -0.1],
      ];
      flSpots.forEach(([fx, fy, fz], idx) => {
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.052, 8, 6),
          idx % 2 === 0 ? flMatA : flMatB,
        );
        fl.position.set(fx, fy, fz);
        g.add(fl);
      });
      break;
    }

    case 'item_pet_food': {
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.2, 0.1, 14),
        createToonMaterial('#EC4899'),
      );
      bowl.position.y = 0.07;
      const kibbleMat = createToonMaterial('#B8763C');
      for (const [kx, ky, kz] of [
        [-0.06, 0.13, 0.04],
        [0.06, 0.13, 0.04],
        [0, 0.15, -0.04],
        [0, 0.17, 0.02],
      ]) {
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 6), kibbleMat);
        k.position.set(kx, ky, kz);
        g.add(k);
      }
      const bone = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.04, 0.055),
        createToonMaterial('#FFFBEB'),
      );
      bone.position.set(0, 0.21, 0.02);
      bone.rotation.y = 0.35;
      g.add(bowl, bone);
      break;
    }

    case 'item_egg_elixir': {
      const flask = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 12),
        createToonMaterial('#10B981', {
          emissive: '#059669',
          emissiveIntensity: 0.35,
        }),
      );
      flask.scale.set(1.0, 0.92, 0.95);
      flask.position.y = 0.13;
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.072, 0.09, 12),
        createToonMaterial('#D1FAE5'),
      );
      neck.position.y = 0.27;
      const cork = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.046, 0.06, 10),
        createToonMaterial('#B45309'),
      );
      cork.position.y = 0.33;
      const goldRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.148, 0.016, 8, 18),
        createToonMaterial('#FACC15', {
          emissive: '#EAB308',
          emissiveIntensity: 0.4,
        }),
      );
      goldRing.rotation.x = Math.PI * 0.44;
      goldRing.position.y = 0.14;
      g.add(flask, neck, cork, goldRing);
      break;
    }

    default: {
      // Cute wrapped parcel / crafted box
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.22, 0.24),
        createToonMaterial('#E8B676'),
      );
      box.position.y = 0.12;
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 0.06, 0.25),
        createToonMaterial('#469B6C'),
      );
      ribbon.position.y = 0.12;
      g.add(box, ribbon);
      break;
    }
  }

  return g;
}

// ---------------------------------------------------------------------------
// SINGLE-SHOT OFFSCREEN STATIC 3D SNAPSHOT CACHE (Zero ongoing WebGL contexts)
// ---------------------------------------------------------------------------
const thumbnailCache = new Map<string, string>();
let offscreenRenderer: THREE.WebGLRenderer | null = null;
let disposeTimer: number | null = null;

function disposeTempGroup(obj: THREE.Object3D) {
  obj.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      const m = node as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mt) => mt.dispose());
      } else {
        m.material?.dispose();
      }
    }
  });
}

function scheduleRendererCleanup() {
  if (typeof window === 'undefined') return;
  if (disposeTimer !== null) window.clearTimeout(disposeTimer);
  disposeTimer = window.setTimeout(() => {
    if (offscreenRenderer) {
      offscreenRenderer.dispose();
      offscreenRenderer = null;
    }
    disposeTimer = null;
  }, 120);
}

export function getItemThumbnailUrl(itemId: string): string | null {
  if (thumbnailCache.has(itemId)) {
    return thumbnailCache.get(itemId)!;
  }
  if (typeof document === 'undefined') return null;

  try {
    if (!offscreenRenderer) {
      const constrained = isConstrainedLegacyDevice();
      offscreenRenderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !constrained,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      });
      offscreenRenderer.setSize(128, 128);
      offscreenRenderer.setPixelRatio(1);
      const isWebGL2 =
        typeof WebGL2RenderingContext !== 'undefined' &&
        offscreenRenderer.getContext() instanceof WebGL2RenderingContext;
      configureRendererToneMapping(offscreenRenderer, isWebGL2, false, 'WebGL');
    }

    ensureRendererMaterialMode(offscreenRenderer);

    const scene = new THREE.Scene();
    const amb = new THREE.AmbientLight('#FFFDF7', 0.55);
    const hemi = new THREE.HemisphereLight('#FFFDF7', '#B8D4E8', 0.95);
    const dir = new THREE.DirectionalLight('#FFF6E3', 1.15);
    dir.position.set(2.5, 4.0, 3.2);
    scene.add(amb, hemi, dir);

    const meshGroup = buildItem3DMesh(itemId);
    scene.add(meshGroup);

    // Auto-frame bounding box nicely
    const box = new THREE.Box3().setFromObject(meshGroup);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    meshGroup.position.sub(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.25);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 20);
    const dist = (maxDim / 2) / Math.tan((32 * Math.PI) / 360) * 1.52;
    cam.position.set(dist * 0.52, dist * 0.42, dist * 0.92);
    cam.lookAt(0, 0, 0);

    offscreenRenderer.render(scene, cam);
    const dataUrl = offscreenRenderer.domElement.toDataURL('image/png');
    thumbnailCache.set(itemId, dataUrl);

    scene.remove(meshGroup);
    disposeTempGroup(meshGroup);
    scheduleRendererCleanup();
    return dataUrl;
  } catch {
    return null;
  }
}

export function buildFossilHold3DMesh(fossilId: string): THREE.Group {
  const g = new THREE.Group();
  const shellMainMat = createToonMaterial('#F5E9D3');
  const shellRidgeMat = createToonMaterial('#D2BC99');
  const shellDarkMat = createToonMaterial('#9C7E59');

  if (fossilId === 'mat_fossil_clam') {
    const fanBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.065, 0.055, 14, 1, false, -Math.PI * 0.44, Math.PI * 0.88),
      shellMainMat,
    );
    fanBody.rotation.x = Math.PI * 0.35;
    fanBody.rotation.y = Math.PI * 0.5;
    g.add(fanBody);

    const upperValve = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      shellRidgeMat,
    );
    upperValve.scale.set(1.22, 0.42, 1.08);
    upperValve.position.set(0, 0.02, -0.02);
    g.add(upperValve);

    for (let i = -3; i <= 3; i++) {
      const a = i * 0.21;
      const rib = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.014, 0.14, 4, 6),
        i % 2 === 0 ? shellMainMat : shellRidgeMat,
      );
      rib.rotation.x = Math.PI * 0.44;
      rib.rotation.z = -a;
      rib.position.set(Math.sin(a) * 0.065, 0.04, -0.01 - Math.cos(a) * 0.04);
      g.add(rib);
    }

    const umbo = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), shellDarkMat);
    umbo.scale.set(1.35, 0.78, 0.85);
    umbo.position.set(0, 0.015, 0.085);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.032), shellRidgeMat);
    earL.position.set(-0.065, 0.005, 0.075);
    const earR = earL.clone();
    earR.position.x = 0.065;
    g.add(umbo, earL, earR);
    return g;
  }

  // Default: Vỏ Ốc Hóa Thạch (coiled spiral ammonite / snail fossil)
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.044, 10, 20),
    shellMainMat,
  );
  outerRing.rotation.x = Math.PI * 0.36;
  g.add(outerRing);

  const midRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.058, 0.03, 8, 16),
    shellRidgeMat,
  );
  midRing.rotation.x = Math.PI * 0.36;
  midRing.position.set(-0.01, 0.012, 0.01);
  g.add(midRing);

  const coreSpiral = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 10, 8),
    shellDarkMat,
  );
  coreSpiral.scale.set(1, 0.72, 1);
  coreSpiral.position.set(-0.018, 0.02, 0.016);
  g.add(coreSpiral);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ridge = new THREE.Mesh(
      new THREE.TorusGeometry(0.045, 0.008, 5, 10),
      shellDarkMat,
    );
    ridge.position.set(Math.cos(a) * 0.105, Math.sin(a) * 0.045, Math.sin(a) * 0.092);
    ridge.rotation.y = a;
    g.add(ridge);
  }

  const aperture = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.04, 0.075, 10),
    shellMainMat,
  );
  aperture.rotation.z = Math.PI * 0.5;
  aperture.position.set(0.11, -0.02, 0.045);
  g.add(aperture);

  return g;
}
