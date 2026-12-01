import * as THREE from 'three';
import { createToonMaterial } from '../engine/materials';
import {
  configureRendererToneMapping,
  ensureRendererMaterialMode,
  isConstrainedLegacyDevice,
} from '../engine/rendererSetup';
import { ToolId } from '../types/townSystem';
import {
  buildBugNetMesh,
  buildDetailedFishingRodMesh,
  buildFish3DMesh,
} from '../features/fishing/fishingAssets';
import { buildBugStaticMesh } from '../features/bugs/bugAssets';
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
  if (toolId === 'tool_hoe_wood') {
    return buildHoeMesh('wood');
  }
  if (toolId === 'tool_hoe_stone') {
    return buildHoeMesh('stone');
  }

  const g = new THREE.Group();
  const isStone = toolId === 'tool_axe_stone' || toolId === 'tool_pick_stone';
  const isAxe = toolId === 'tool_axe_wood' || toolId === 'tool_axe_stone';

  const handleMat = createToonMaterial(isStone ? '#7B4E2D' : '#C68B56');
  const headMat = createToonMaterial(isStone ? '#8491A0' : '#8C522B');

  // 1. Clean smooth wooden handle
  const shaftLen = 0.74;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.032, shaftLen, 10),
    handleMat,
  );
  shaft.position.y = 0.25;
  g.add(shaft);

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
    itemId === 'tool_axe_wood' ||
    itemId === 'tool_pick_wood' ||
    itemId === 'tool_axe_stone' ||
    itemId === 'tool_pick_stone' ||
    itemId === 'tool_hoe_wood' ||
    itemId === 'tool_hoe_stone'
  ) {
    const tool = buildTool3DMesh(itemId);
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

  if (itemId.startsWith('dish_')) {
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
