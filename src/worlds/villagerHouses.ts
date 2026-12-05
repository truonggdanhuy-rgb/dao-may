import * as THREE from 'three';
import { createToonMaterial } from '../engine/materials';
import { BridgeStyleId, getBridgeStyleSpec } from '../features/terraforming/terraformingCatalog';
import { VILLAGER_CATALOG, VillagerPlotSpec } from '../features/villagers/villagerCatalog';
import type { CircleCollider } from './islandFloraProps';

export interface StyledBridgeOptions {
  centerX: number;
  centerZ: number;
  halfLen: number;
  halfWidth: number;
  baseY: number;
  archLift: number;
  plankCount: number;
  style: BridgeStyleId;
  addAprons?: boolean;
  addStringers?: boolean;
  centerPostLanterns?: boolean;
}

/**
 * Shared 4-style swappable arched bridge builder used across Valley & Sky Island.
 * Supports:
 * - 'classic': Warm oak arched bridge with brass-cream finials
 * - 'sakura_torii': Japanese vermilion bridge with golden giboshi caps & arched gate crest
 * - 'bamboo': Green bamboo pole bridge with natural lashings & bamboo lanterns
 * - 'pastel_blossom': Soft cream-pink sakura timber bridge with floral side planter boxes
 */
export function buildStyledArchedBridge(opts: StyledBridgeOptions): {
  group: THREE.Group;
  rayTargets: THREE.Object3D[];
} {
  const {
    centerX,
    centerZ,
    halfLen,
    halfWidth,
    baseY,
    archLift,
    plankCount,
    style,
    addAprons = false,
    addStringers = false,
    centerPostLanterns = false,
  } = opts;

  const spec = getBridgeStyleSpec(style);
  const group = new THREE.Group();
  const rayTargets: THREE.Object3D[] = [];

  const plankMat = createToonMaterial(spec.plankPrimary);
  const plankAltMat = createToonMaterial(spec.plankSecondary);
  const railMat = createToonMaterial(spec.railColor);
  const capMat = createToonMaterial(spec.capColor);
  const glowMat = createToonMaterial('#FFE694', {
    emissive: '#FFD05B',
    emissiveIntensity: 0.45,
  });

  if (addAprons) {
    for (const [idx, endX] of [
      centerX - halfLen - 0.1,
      centerX + halfLen + 0.1,
    ].entries()) {
      const apron = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.048, halfWidth * 2 + 0.16),
        railMat,
      );
      apron.position.set(endX, baseY - 0.032, centerZ);
      apron.rotation.z = idx === 0 ? 0.12 : -0.12;
      apron.userData.valleyBridge = true;
      group.add(apron);
      rayTargets.push(apron);
    }
  }

  for (let i = 0; i < plankCount; i++) {
    const u = i / Math.max(1, plankCount - 1);
    const px = THREE.MathUtils.lerp(
      centerX - halfLen + 0.14,
      centerX + halfLen - 0.14,
      u,
    );
    const t = (px - centerX) / halfLen;
    const py = baseY + Math.cos(t * (Math.PI / 2)) * archLift;
    const slope = (-Math.sin(t * (Math.PI / 2)) * (Math.PI / 2) * archLift) / halfLen;

    const plankGeo =
      style === 'bamboo'
        ? new THREE.CylinderGeometry(0.068, 0.068, halfWidth * 2 + 0.12, 8)
        : new THREE.BoxGeometry(0.24, 0.09, halfWidth * 2 + 0.08);
    if (style === 'bamboo') {
      plankGeo.rotateX(Math.PI / 2);
    }
    const plank = new THREE.Mesh(plankGeo, i % 2 === 0 ? plankMat : plankAltMat);
    plank.position.set(px, py - 0.04, centerZ);
    plank.rotation.z = Math.atan(slope);
    plank.userData.valleyBridge = true;
    group.add(plank);
    if (i % 2 === 0) rayTargets.push(plank);
  }

  const lashingMat =
    style === 'bamboo' ? createToonMaterial('#C99A5B') : createToonMaterial(spec.accentColor);
  const blossomMat = createToonMaterial('#F9A8D4');
  const blossomCenterMat = createToonMaterial('#FEF08A');
  const leafMat = createToonMaterial('#5DB55E');

  for (const sideSign of [-1, 1]) {
    const sideZ = centerZ + sideSign * (halfWidth + 0.04);
    const beamPts: THREE.Vector3[] = [];
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = -1 + (i / 10) * 2;
      const bx = centerX + t * halfLen;
      const by = baseY + Math.cos(t * (Math.PI / 2)) * archLift;
      beamPts.push(new THREE.Vector3(bx, by - 0.07, sideZ));
      railPts.push(new THREE.Vector3(bx, by + 0.6, sideZ));
    }

    if (addStringers || style === 'bamboo') {
      const stringer = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beamPts), 16, 0.072, 8, false),
        railMat,
      );
      stringer.userData.valleyBridge = true;
      group.add(stringer);
    }

    const handrail = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(railPts),
        16,
        style === 'sakura_torii' ? 0.056 : 0.05,
        8,
        false,
      ),
      railMat,
    );
    handrail.userData.valleyBridge = true;
    group.add(handrail);
    rayTargets.push(handrail);

    // Optional mid rail for bamboo style
    if (style === 'bamboo') {
      const midPts = railPts.map((p) => new THREE.Vector3(p.x, p.y - 0.28, p.z));
      const midRail = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), 14, 0.036, 7, false),
        plankMat,
      );
      group.add(midRail);
    }

    for (const pt of [-0.95, 0, 0.95]) {
      const px = centerX + pt * halfLen;
      const py = baseY + Math.cos(pt * (Math.PI / 2)) * archLift;
      const isCenter = pt === 0;
      const postHeight =
        style === 'sakura_torii' && isCenter ? 1.55 : style === 'bamboo' ? 0.82 : 0.74;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(
          style === 'bamboo' ? 0.062 : 0.064,
          style === 'bamboo' ? 0.068 : 0.074,
          postHeight,
          8,
        ),
        railMat,
      );
      post.position.set(px, py + postHeight * 0.5 - 0.04, sideZ);
      post.userData.valleyBridge = true;
      group.add(post);

      if (style === 'bamboo') {
        const nodeRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.068, 0.015, 6, 10),
          lashingMat,
        );
        nodeRing.rotation.x = Math.PI / 2;
        nodeRing.position.set(px, py + 0.56, sideZ);
        group.add(nodeRing);
      }

      if (style === 'sakura_torii') {
        // Golden Japanese Giboshi finial on deck posts
        const giboshi = new THREE.Mesh(
          new THREE.ConeGeometry(0.082, 0.14, 10),
          capMat,
        );
        giboshi.position.set(
          px,
          py + (isCenter ? postHeight : 0.74),
          sideZ,
        );
        group.add(giboshi);
      } else {
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.084, 8, 6),
          centerPostLanterns && isCenter ? glowMat : capMat,
        );
        cap.position.set(px, py + postHeight - 0.02, sideZ);
        group.add(cap);
      }

      // Pastel blossom planter clusters on bridge corners & center
      if (style === 'pastel_blossom') {
        const planter = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.14, 0.16),
          plankAltMat,
        );
        planter.position.set(px, py + 0.14, sideZ + sideSign * 0.09);
        const foliage = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), leafMat);
        foliage.scale.set(1.3, 0.75, 0.8);
        foliage.position.set(px, py + 0.24, sideZ + sideSign * 0.09);
        group.add(planter, foliage);
        for (const fx of [-0.07, 0.0, 0.07]) {
          const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), blossomMat);
          bloom.position.set(px + fx, py + 0.29, sideZ + sideSign * 0.1);
          const center = new THREE.Mesh(
            new THREE.SphereGeometry(0.022, 5, 4),
            blossomCenterMat,
          );
          center.position.set(px + fx, py + 0.32, sideZ + sideSign * 0.11);
          group.add(bloom, center);
        }
      }
    }
  }

  // Signature overhead Torii arch beam for 'sakura_torii' style
  if (style === 'sakura_torii') {
    const peakY = baseY + archLift;
    const beamWidth = (halfWidth + 0.28) * 2;
    const topKasagi = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.12, beamWidth + 0.36),
      createToonMaterial('#2A2628'),
    );
    topKasagi.position.set(centerX, peakY + 1.56, centerZ);
    const subKasagi = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.1, beamWidth + 0.22),
      railMat,
    );
    subKasagi.position.set(centerX, peakY + 1.46, centerZ);
    const nukiBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.09, beamWidth + 0.08),
      railMat,
    );
    nukiBeam.position.set(centerX, peakY + 1.24, centerZ);
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.18, 0.22),
      capMat,
    );
    plaque.position.set(centerX, peakY + 1.36, centerZ);
    group.add(topKasagi, subKasagi, nukiBeam, plaque);
    rayTargets.push(topKasagi, subKasagi);
  }

  // Bamboo overhead rope & hanging twin bamboo lanterns for 'bamboo' style
  if (style === 'bamboo') {
    const peakY = baseY + archLift;
    const crossPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, (halfWidth + 0.18) * 2, 8),
      railMat,
    );
    crossPole.rotation.x = Math.PI / 2;
    crossPole.position.set(centerX, peakY + 0.78, centerZ);
    group.add(crossPole);
    for (const s of [-1, 1]) {
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.17, 8),
        glowMat,
      );
      lantern.position.set(centerX, peakY + 0.65, centerZ + s * (halfWidth + 0.04));
      group.add(lantern);
    }
  }

  return { group, rayTargets };
}

/**
 * Checks whether world (x, z) is within the yard/footprint of any villager cottage
 * on the given plateau so generated wildflowers & grass never grow through house floors.
 */
export function isNearVillagerHouse(
  x: number,
  z: number,
  plateau: 'lower' | 'upper',
  radiusMargin = 2.05,
): boolean {
  for (let i = 0; i < VILLAGER_CATALOG.length; i++) {
    const plot = VILLAGER_CATALOG[i].plot;
    if (plot.plateau !== plateau) continue;
    if (Math.hypot(x - plot.houseX, z - plot.houseZ) < radiusMargin) {
      return true;
    }
  }
  return false;
}

function buildSingleVillagerCottage(
  plot: VillagerPlotSpec,
  villagerName: string,
  groundY: number,
  circleColliders: CircleCollider[],
): THREE.Group {
  const cottage = new THREE.Group();
  cottage.position.set(plot.houseX, groundY, plot.houseZ);
  cottage.rotation.y = plot.houseRotY;
  cottage.userData.villagerHouse = villagerName;

  const wallMat = createToonMaterial(plot.wallColor);
  const roofMat = createToonMaterial(plot.roofColor);
  const trimMat = createToonMaterial(plot.trimColor);
  const doorMat = createToonMaterial(plot.doorColor);
  const flowerMat = createToonMaterial(plot.flowerColor);
  const stoneMat = createToonMaterial('#A9A59B');
  const glassMat = createToonMaterial('#FFF3B0', {
    emissive: '#FFE082',
    emissiveIntensity: 0.38,
  });
  const leafMat = createToonMaterial('#58A852');
  const goldMat = createToonMaterial('#FBBF24');

  // Stone foundation plinth
  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 1.9), stoneMat);
  basePlinth.position.y = 0.08;
  cottage.add(basePlinth);

  // Front doorstep stone
  const porchStep = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.44), stoneMat);
  porchStep.position.set(0, 0.06, 1.06);
  cottage.add(porchStep);

  // Main cozy cottage body (1.92m wide x 1.24m tall x 1.66m deep)
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.24, 1.66), wallMat);
  body.position.y = 0.78;
  cottage.add(body);

  // Vertical corner timber posts (distinct thickness outside wall -> zero Z-fighting)
  for (const sx of [-0.94, 0.94]) {
    for (const sz of [-0.81, 0.81]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.26, 0.12), trimMat);
      post.position.set(sx, 0.78, sz);
      cottage.add(post);
    }
  }

  // Pitched A-frame Roof + Ridge Beam
  const roofPitch = 0.62;
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.11, 1.18), roofMat);
    slope.position.set(0, 1.68, side * 0.44);
    slope.rotation.x = side * roofPitch;
    cottage.add(slope);
  }
  const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.34, 8), trimMat);
  ridgeBeam.rotation.z = Math.PI / 2;
  ridgeBeam.position.set(0, 2.02, 0);
  cottage.add(ridgeBeam);

  // Gable triangle filler walls under roof
  const gableGeo = new THREE.ConeGeometry(0.86, 0.64, 4);
  gableGeo.rotateY(Math.PI / 4);
  for (const side of [-1, 1]) {
    const gable = new THREE.Mesh(gableGeo, wallMat);
    gable.scale.set(0.18, 1.0, 1.15);
    gable.position.set(side * 0.88, 1.65, 0);
    cottage.add(gable);
  }

  // Brick Chimney + Cute Smoke Cap
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.32), trimMat);
  chimney.position.set(0.62, 1.98, -0.36);
  const chimneyRim = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.4), stoneMat);
  chimneyRim.position.set(0.62, 2.34, -0.36);
  cottage.add(chimney, chimneyRim);

  // Front Door + Brass Doorknob + Little Porch Awning
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.86, 0.08), trimMat);
  doorFrame.position.set(-0.24, 0.62, 0.84);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.78, 0.1), doorMat);
  door.position.set(-0.24, 0.59, 0.86);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), goldMat);
  knob.position.set(-0.1, 0.58, 0.92);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.34), roofMat);
  awning.position.set(-0.24, 1.12, 0.98);
  awning.rotation.x = 0.28;
  cottage.add(doorFrame, door, knob, awning);

  // Front Glowing Window + Flower Planter Box
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.08), trimMat);
  winFrame.position.set(0.44, 0.84, 0.84);
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.1), glassMat);
  winGlass.position.set(0.44, 0.84, 0.86);
  const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.18), trimMat);
  flowerBox.position.set(0.44, 0.56, 0.92);
  cottage.add(winFrame, winGlass, flowerBox);
  for (const fx of [-0.14, 0, 0.14]) {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 5), leafMat);
    bush.position.set(0.44 + fx, 0.65, 0.94);
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), flowerMat);
    petal.position.set(0.44 + fx, 0.71, 0.95);
    cottage.add(bush, petal);
  }

  // Side Glowing Round Window
  for (const sx of [-0.97, 0.97]) {
    const sRing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10), trimMat);
    sRing.rotation.z = Math.PI / 2;
    sRing.position.set(sx, 0.86, 0);
    const sGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10), glassMat);
    sGlass.rotation.z = Math.PI / 2;
    sGlass.position.set(sx, 0.86, 0);
    cottage.add(sRing, sGlass);
  }

  // Tiny Wooden Mailbox beside Doorstep
  const mbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.52, 6), trimMat);
  mbPost.position.set(0.84, 0.26, 1.02);
  const mbBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.28), doorMat);
  mbBox.position.set(0.84, 0.56, 1.02);
  const mbFlag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), goldMat);
  mbFlag.position.set(0.96, 0.62, 1.0);
  cottage.add(mbPost, mbBox, mbFlag);

  // Add physical collision radius so players walk smoothly around cottages
  circleColliders.push({
    x: plot.houseX,
    z: plot.houseZ,
    radius: 1.38,
  });

  return cottage;
}

export function buildVillagerCottagesForPlateau(
  parentGroup: THREE.Group,
  plateau: 'lower' | 'upper',
  getTerrainHeight: (x: number, z: number) => number,
  circleColliders: CircleCollider[],
) {
  for (const villager of VILLAGER_CATALOG) {
    if (villager.plot.plateau !== plateau) continue;
    const gy = getTerrainHeight(villager.plot.houseX, villager.plot.houseZ);
    const cottage = buildSingleVillagerCottage(
      villager.plot,
      villager.name,
      gy,
      circleColliders,
    );
    parentGroup.add(cottage);
  }
}
