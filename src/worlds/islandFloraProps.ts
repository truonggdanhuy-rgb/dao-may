import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createToonMaterial } from '../engine/materials';
import { buildMushroom3DMesh } from '../features/mushrooms/mushroomAssets';
import { RARE_MUSHROOM_IDS } from '../features/mushrooms/mushroomCatalog';

export type TreeFruitKind = 'none' | 'apple' | 'berry' | 'coconut';

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
  /** World-space top Y of a low obstacle that a jumping player can vault over */
  jumpTopY?: number;
}

export interface HarvestNodeInfo {
  id: string;
  kind: 'tree' | 'rock' | 'mushroom' | 'bamboo' | 'bamboo_shoot';
  x: number;
  y: number;
  z: number;
  radius: number;
  plateau: 'lower' | 'upper' | 'cave';
  mushroomId?: string;
  available?: boolean;
}

export interface HarvestNodeHandle extends HarvestNodeInfo {
  applyShake: (wobbleX: number, wobbleZ: number) => void;
  harvestMushroom?: (nowMs: number) => boolean;
  updateRegrow?: (nowMs: number) => void;
}

export interface FruitTreeInfo {
  id: string;
  fruitKind: 'apple' | 'berry' | 'coconut';
  x: number;
  y: number;
  z: number;
  radius: number;
  plateau: 'lower' | 'upper';
  hasFruit: boolean;
}

export interface FruitTreeHandle extends FruitTreeInfo {
  regrowAt: number;
  harvest: (nowMs: number) => boolean;
  updateRegrow: (nowMs: number) => void;
}

export function prepForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (g.attributes.uv) g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

export function mergeClean(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const prepped = geos.map(prepForMerge);
  const merged = mergeGeometries(prepped, false);
  prepped.forEach((g) => g.dispose());
  geos.forEach((g) => g.dispose());
  if (!merged) return new THREE.BoxGeometry(0.1, 0.1, 0.1);
  return merged;
}

export function createStratifiedRockGeometry(
  seed: number,
  sx: number,
  sy: number,
  sz: number,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ledge = Math.round(vy * 3.5) / 3.5;
    const n1 = Math.sin(vx * 3.4 + seed) * Math.cos(vz * 2.9 - seed * 0.7);
    const n2 = Math.sin(ledge * 5.2 + seed * 1.3);
    const factor = 1 + 0.18 * n1 + 0.09 * n2;
    const flatBottomY = vy < -0.22 ? -0.22 + (vy + 0.22) * 0.22 : vy;
    pos.setXYZ(i, vx * sx * factor, flatBottomY * sy * factor, vz * sz * factor);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared Fence Chain builder (neat posts + golden sphere caps + twin horizontal rails + colliders)
 * Batched into 3 InstancedMeshes per chain for minimal draw calls.
 */
export function buildWoodenFenceChain(
  group: THREE.Group,
  points: [number, number][],
  getHeight: (x: number, z: number) => number,
  colliders: CircleCollider[],
  fenceWoodMat = createToonMaterial('#C58B52'),
  postCapMat = createToonMaterial('#EAD09B'),
) {
  if (points.length === 0) return;

  const postCount = points.length;
  const railSpanCount = Math.max(0, points.length - 1);

  const postGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.76, 8);
  const capGeo = new THREE.SphereGeometry(0.095, 8, 6);
  const postInst = new THREE.InstancedMesh(postGeo, fenceWoodMat, postCount);
  const capInst = new THREE.InstancedMesh(capGeo, postCapMat, postCount);

  const railGeo = new THREE.CylinderGeometry(0.048, 0.048, 1, 8);
  railGeo.rotateZ(Math.PI / 2);
  const railInst =
    railSpanCount > 0
      ? new THREE.InstancedMesh(railGeo, fenceWoodMat, railSpanCount * 2)
      : null;

  const dummy = new THREE.Object3D();
  const railOffset = new THREE.Vector3();
  const heights = points.map(([px, pz]) => getHeight(px, pz));

  for (let i = 0; i < points.length; i++) {
    const [px, pz] = points[i];
    const py = heights[i];

    dummy.position.set(px, py + 0.36, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, py + 0.76, pz);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);

    colliders.push({ x: px, z: pz, radius: 0.28, jumpTopY: py + 0.74 });

    if (railInst && i < points.length - 1) {
      const [nx, nz] = points[i + 1];
      const ny = heights[i + 1];
      const mx = (px + nx) / 2;
      const mz = (pz + nz) / 2;
      const my = (py + ny) / 2;
      const dx = nx - px;
      const dz = nz - pz;
      const dy = ny - py;
      const horizLen = Math.hypot(dx, dz);
      const len3D = Math.hypot(dx, dz, dy);
      const yaw = -Math.atan2(dz, dx);
      const pitch = Math.atan2(dy, horizLen);

      dummy.rotation.set(0, yaw, pitch);
      dummy.scale.set(len3D + 0.06, 1, 1);

      railOffset.set(0, 0.56, 0).applyEuler(dummy.rotation);
      dummy.position.set(mx + railOffset.x, my + railOffset.y, mz + railOffset.z);
      dummy.updateMatrix();
      railInst.setMatrixAt(i * 2, dummy.matrix);

      railOffset.set(0, 0.28, 0).applyEuler(dummy.rotation);
      dummy.position.set(mx + railOffset.x, my + railOffset.y, mz + railOffset.z);
      dummy.updateMatrix();
      railInst.setMatrixAt(i * 2 + 1, dummy.matrix);

      colliders.push({ x: mx, z: mz, radius: 0.42, jumpTopY: my + 0.72 });
      if (horizLen > 1.7) {
        const y28 = THREE.MathUtils.lerp(py, ny, 0.28);
        const y72 = THREE.MathUtils.lerp(py, ny, 0.72);
        colliders.push({
          x: THREE.MathUtils.lerp(px, nx, 0.28),
          z: THREE.MathUtils.lerp(pz, nz, 0.28),
          radius: 0.34,
          jumpTopY: y28 + 0.72,
        });
        colliders.push({
          x: THREE.MathUtils.lerp(px, nx, 0.72),
          z: THREE.MathUtils.lerp(pz, nz, 0.72),
          radius: 0.34,
          jumpTopY: y72 + 0.72,
        });
      }
    }
  }

  postInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  capInst.computeBoundingSphere();
  group.add(postInst, capInst);

  if (railInst) {
    railInst.instanceMatrix.needsUpdate = true;
    railInst.computeBoundingSphere();
    group.add(railInst);
  }
}

export interface IslandFloraOptions {
  trees: [number, number, number, boolean, TreeFruitKind?][]; // [x, z, scale, isGold, fruitKind]
  heroBoulders: [number, number, number, number][]; // [x, z, scale, rotY]
  medRocks: [number, number, number][]; // [x, z, scale]
  bushes: [number, number, number][]; // [x, z, scale]
  flowers: [number, number, number][]; // [x, z, scale]
  grassTufts: [number, number, number][]; // [x, z, scale]
  seededRandFn: () => number;
  skipMushroom?: (x: number, z: number) => boolean;
  harvestNodes?: HarvestNodeHandle[];
  fruitTrees?: FruitTreeHandle[];
  plateau?: 'lower' | 'upper';
  idPrefix?: string;
}

const FRUIT_REGROW_MS = 25000;

export function populateCohesiveIslandFlora(
  group: THREE.Group,
  getHeight: (x: number, z: number) => number,
  colliders: CircleCollider[],
  opts: IslandFloraOptions,
) {
  const dummy = new THREE.Object3D();
  const shakeDummy = new THREE.Object3D();
  const fruitShakeDummy = new THREE.Object3D();
  const fruitLocalVec = new THREE.Vector3();
  const plateau = opts.plateau ?? 'upper';
  const idPrefix = opts.idPrefix ?? plateau;
  const rand = opts.seededRandFn;

  const greenDark = new THREE.Color('#53A050');
  const greenMid = new THREE.Color('#66B558');
  const greenLight = new THREE.Color('#7BCE62');
  const goldDark = new THREE.Color('#DF8834');
  const goldMid = new THREE.Color('#EDA040');
  const goldLight = new THREE.Color('#F7BA4E');

  const boulderStoneMat = createToonMaterial('#8B9095');
  const boulderDarkMat = createToonMaterial('#73787E');
  const mossMat = createToonMaterial('#5EAA4C');
  const mossLightMat = createToonMaterial('#79C85E');

  // 1. Hero Stratified Mossy Boulders
  opts.heroBoulders.forEach(([bx, bz, bs, brot], idx) => {
    const gy = getHeight(bx, bz);
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, gy - 0.1 * bs, bz);
    bGroup.rotation.y = brot;
    bGroup.scale.setScalar(bs);

    const mainRock = new THREE.Mesh(
      createStratifiedRockGeometry(idx * 7 + 1, 1.05, 0.82, 0.94),
      boulderStoneMat,
    );
    mainRock.position.y = 0.45;
    bGroup.add(mainRock);

    const sideLedge = new THREE.Mesh(
      createStratifiedRockGeometry(idx * 13 + 3, 0.68, 0.5, 0.62),
      boulderDarkMat,
    );
    sideLedge.position.set(0.76, 0.25, 0.34);
    bGroup.add(sideLedge);

    const rearChunk = new THREE.Mesh(
      createStratifiedRockGeometry(idx * 19 + 5, 0.56, 0.46, 0.52),
      boulderDarkMat,
    );
    rearChunk.position.set(-0.66, 0.22, -0.45);
    bGroup.add(rearChunk);

    const mossParts: [
      number,
      number,
      number,
      number,
      number,
      number,
      THREE.Material,
    ][] = [
      [-0.08, 0.72, 0.05, 0.72, 0.36, 0.66, mossMat],
      [0.32, 0.64, -0.18, 0.48, 0.28, 0.44, mossLightMat],
      [0.72, 0.44, 0.32, 0.46, 0.24, 0.42, mossMat],
    ];
    for (const [mx, my, mz, rx, ry, rz, mat] of mossParts) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(1, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        mat,
      );
      cap.position.set(mx, my, mz);
      cap.scale.set(rx, ry, rz);
      bGroup.add(cap);
    }

    for (let f = 0; f < 3; f++) {
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.28, 4),
        mossLightMat,
      );
      blade.position.set(-0.18 + f * 0.14, 0.94, 0.08);
      blade.rotation.z = (f - 1) * 0.32;
      bGroup.add(blade);
    }

    group.add(bGroup);
    colliders.push({ x: bx, z: bz, radius: 1.05 * bs });
    opts.harvestNodes?.push({
      id: `${idPrefix}_hb_${idx}`,
      kind: 'rock',
      x: bx,
      y: gy,
      z: bz,
      radius: 1.05 * bs,
      plateau,
      applyShake: (wx, wz) => {
        bGroup.rotation.x = wx;
        bGroup.rotation.z = wz;
      },
    });
  });

  // 2. Instanced Medium Stratified Mossy Rocks
  if (opts.medRocks.length > 0) {
    const medMain = createStratifiedRockGeometry(99, 0.76, 0.52, 0.68);
    const medSub = createStratifiedRockGeometry(142, 0.44, 0.34, 0.42);
    medSub.translate(0.42, -0.1, 0.22);
    const medRockGeo = mergeClean([medMain, medSub]);

    const mossPadA = new THREE.SphereGeometry(
      0.52,
      9,
      7,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.5,
    );
    mossPadA.scale(1.06, 0.38, 0.94);
    mossPadA.translate(-0.04, 0.24, 0);
    const mossPadB = new THREE.SphereGeometry(
      0.32,
      8,
      6,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.5,
    );
    mossPadB.scale(1.0, 0.35, 0.92);
    mossPadB.translate(0.38, 0.09, 0.2);
    const medMossGeo = mergeClean([mossPadA, mossPadB]);

    const medRockInst = new THREE.InstancedMesh(
      medRockGeo,
      createToonMaterial('#FFFFFF'),
      opts.medRocks.length,
    );
    const medMossInst = new THREE.InstancedMesh(
      medMossGeo,
      mossMat,
      opts.medRocks.length,
    );
    const rockTintColors = [
      new THREE.Color('#8E9398'),
      new THREE.Color('#7C8389'),
      new THREE.Color('#9D978C'),
    ];
    opts.medRocks.forEach(([rx, rz, rs], idx) => {
      const gy = getHeight(rx, rz);
      const baseRotY = idx * 1.37;
      const baseRotZ = ((idx % 3) - 1) * 0.08;
      dummy.position.set(rx, gy + 0.14 * rs, rz);
      dummy.rotation.set(0, baseRotY, baseRotZ);
      dummy.scale.setScalar(rs);
      dummy.updateMatrix();
      medRockInst.setMatrixAt(idx, dummy.matrix);
      medMossInst.setMatrixAt(idx, dummy.matrix);
      medRockInst.setColorAt(idx, rockTintColors[idx % rockTintColors.length]);
      if (rs >= 0.58) {
        colliders.push({
          x: rx,
          z: rz,
          radius: 0.58 * rs,
          jumpTopY: gy + 0.58 * rs,
        });
      }
      opts.harvestNodes?.push({
        id: `${idPrefix}_mr_${idx}`,
        kind: 'rock',
        x: rx,
        y: gy,
        z: rz,
        radius: Math.max(0.45, 0.58 * rs),
        plateau,
        applyShake: (wx, wz) => {
          shakeDummy.position.set(rx, gy + 0.14 * rs, rz);
          shakeDummy.rotation.set(wx, baseRotY, baseRotZ + wz);
          shakeDummy.scale.setScalar(rs);
          shakeDummy.updateMatrix();
          medRockInst.setMatrixAt(idx, shakeDummy.matrix);
          medMossInst.setMatrixAt(idx, shakeDummy.matrix);
          medRockInst.instanceMatrix.needsUpdate = true;
          medMossInst.instanceMatrix.needsUpdate = true;
        },
      });
    });
    medRockInst.instanceMatrix.needsUpdate = true;
    if (medRockInst.instanceColor) medRockInst.instanceColor.needsUpdate = true;
    medMossInst.instanceMatrix.needsUpdate = true;
    medRockInst.computeBoundingSphere();
    medMossInst.computeBoundingSphere();
    group.add(medRockInst, medMossInst);
  }

  // 3. Detailed Instanced Trees (Sculpted Root Trunk + Forked Branches + 3-Tier Canopy + Pickable Apples & Berries)
  if (opts.trees.length > 0) {
    const trunkPts = [
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.45, 0.22),
      new THREE.Vector2(0.32, 0.65),
      new THREE.Vector2(0.28, 1.25),
      new THREE.Vector2(0.26, 1.75),
      new THREE.Vector2(0.01, 1.82),
    ];
    const trunkParts: THREE.BufferGeometry[] = [
      new THREE.LatheGeometry(trunkPts, 12),
    ];
    for (let r = 0; r < 3; r++) {
      const ra = (r / 3) * Math.PI * 2 + 0.4;
      const rootButtress = new THREE.CapsuleGeometry(0.11, 0.34, 4, 6);
      rootButtress.rotateZ(0.88);
      rootButtress.rotateY(ra);
      rootButtress.translate(Math.cos(ra) * 0.36, 0.14, -Math.sin(ra) * 0.36);
      trunkParts.push(rootButtress);
    }
    for (let b = 0; b < 2; b++) {
      const ba = b * Math.PI + 0.3;
      const branch = new THREE.CylinderGeometry(0.1, 0.15, 0.68, 7);
      branch.rotateZ(0.65);
      branch.rotateY(ba);
      branch.translate(Math.cos(ba) * 0.32, 1.48, -Math.sin(ba) * 0.32);
      trunkParts.push(branch);
    }
    const detailedTrunkGeo = mergeClean(trunkParts);

    const lowerCanopyParts: THREE.BufferGeometry[] = [];
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2;
      const lobe = new THREE.SphereGeometry(0.88, 12, 10);
      lobe.scale(1.06, 0.88, 1.06);
      lobe.translate(Math.cos(ca) * 0.56, 1.98, Math.sin(ca) * 0.56);
      lowerCanopyParts.push(lobe);
    }
    const coreCrown = new THREE.SphereGeometry(1.02, 14, 12);
    coreCrown.translate(0, 2.24, 0);
    lowerCanopyParts.push(coreCrown);
    const crownBaseGeo = mergeClean(lowerCanopyParts);

    const midCanopyParts: THREE.BufferGeometry[] = [];
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2 + 0.9;
      const lobe = new THREE.SphereGeometry(0.72, 12, 10);
      lobe.translate(Math.cos(ca) * 0.44, 2.48, Math.sin(ca) * 0.44);
      midCanopyParts.push(lobe);
    }
    const crownMidGeo = mergeClean(midCanopyParts);

    const crownTopGeo = new THREE.SphereGeometry(0.76, 12, 10);
    crownTopGeo.scale(1.05, 0.88, 1.05);
    crownTopGeo.translate(0.06, 2.92, 0.05);

    const treeCount = opts.trees.length;
    const trunkInst = new THREE.InstancedMesh(
      detailedTrunkGeo,
      createToonMaterial('#9A6945'),
      treeCount,
    );
    const canopyBaseInst = new THREE.InstancedMesh(
      crownBaseGeo,
      createToonMaterial('#FFFFFF'),
      treeCount,
    );
    const canopyMidInst = new THREE.InstancedMesh(
      crownMidGeo,
      createToonMaterial('#FFFFFF'),
      treeCount,
    );
    const canopyTopInst = new THREE.InstancedMesh(
      crownTopGeo,
      createToonMaterial('#FFFFFF'),
      treeCount,
    );

    // Count exact apple vs berry fruit slots (3 clusters per fruit-bearing green tree)
    let appleTreeSlots = 0;
    let berryTreeSlots = 0;
    const treeFruitKinds: TreeFruitKind[] = opts.trees.map((spec) => {
      const isGold = spec[3];
      if (isGold) return 'none';
      return spec[4] ?? 'none';
    });
    const treeSlotIndex: number[] = [];
    for (let i = 0; i < treeCount; i++) {
      const fk = treeFruitKinds[i];
      if (fk === 'apple') {
        treeSlotIndex.push(appleTreeSlots);
        appleTreeSlots += 3;
      } else if (fk === 'berry') {
        treeSlotIndex.push(berryTreeSlots);
        berryTreeSlots += 3;
      } else {
        treeSlotIndex.push(-1);
      }
    }

    // Apple geometry (bright glossy red apple orb + leaf clearly visible outside canopy)
    const appleOrbGeo = new THREE.SphereGeometry(0.185, 10, 8);
    appleOrbGeo.scale(1.04, 0.94, 1.04);
    const appleLeafGeo = new THREE.ConeGeometry(0.068, 0.15, 5);
    appleLeafGeo.rotateZ(-0.55);
    appleLeafGeo.translate(0.06, 0.175, 0);

    const appleInst =
      appleTreeSlots > 0
        ? new THREE.InstancedMesh(appleOrbGeo, createToonMaterial('#F04438'), appleTreeSlots)
        : null;
    const appleLeafInst =
      appleTreeSlots > 0
        ? new THREE.InstancedMesh(appleLeafGeo, createToonMaterial('#4B9E4D'), appleTreeSlots)
        : null;

    // Berry cluster geometry (3 plump indigo berries nestled together + leaf)
    const berryParts: THREE.BufferGeometry[] = [];
    for (const [bx, by, bz] of [
      [-0.075, -0.025, 0.05],
      [0.075, -0.03, 0.04],
      [0.0, 0.065, -0.045],
    ]) {
      const bOrb = new THREE.SphereGeometry(0.112, 8, 6);
      bOrb.translate(bx, by, bz);
      berryParts.push(bOrb);
    }
    const berryClusterGeo = mergeClean(berryParts);
    const berryLeafGeo = new THREE.ConeGeometry(0.065, 0.14, 5);
    berryLeafGeo.rotateZ(-0.48);
    berryLeafGeo.translate(0.055, 0.16, 0);

    const berryInst =
      berryTreeSlots > 0
        ? new THREE.InstancedMesh(berryClusterGeo, createToonMaterial('#5A5CE8'), berryTreeSlots)
        : null;
    const berryLeafInst =
      berryTreeSlots > 0
        ? new THREE.InstancedMesh(berryLeafGeo, createToonMaterial('#4B9E4D'), berryTreeSlots)
        : null;

    opts.trees.forEach(([tx, tz, ts, isGold], idx) => {
      const gy = getHeight(tx, tz);
      const rot = idx * 1.15;
      const fruitKind = treeFruitKinds[idx];
      const baseSlot = treeSlotIndex[idx];

      dummy.position.set(tx, gy - 0.04, tz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.setScalar(ts);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);
      canopyBaseInst.setMatrixAt(idx, dummy.matrix);
      canopyMidInst.setMatrixAt(idx, dummy.matrix);
      canopyTopInst.setMatrixAt(idx, dummy.matrix);

      canopyBaseInst.setColorAt(idx, isGold ? goldDark : greenDark);
      canopyMidInst.setColorAt(idx, isGold ? goldMid : greenMid);
      canopyTopInst.setColorAt(idx, isGold ? goldLight : greenLight);

      let fruitHandle: FruitTreeHandle | null = null;

      const syncFruitInstances = (wx: number, wz: number) => {
        if (fruitKind === 'none' || baseSlot < 0) return;
        const targetInst = fruitKind === 'apple' ? appleInst : berryInst;
        const targetLeaf = fruitKind === 'apple' ? appleLeafInst : berryLeafInst;
        if (!targetInst || !targetLeaf) return;
        const visibleScale = fruitHandle && !fruitHandle.hasFruit ? 0 : ts;

        shakeDummy.rotation.set(wx, rot, wz);
        for (let f = 0; f < 3; f++) {
          // Place fruit outside the 1.44m canopy outer radius so every apple & berry pops clearly!
          const fa = rot + f * ((Math.PI * 2) / 3) + 0.35;
          const outR = f === 1 ? 1.44 : 1.38;
          const fy = f === 1 ? 2.12 : 1.72 + (f % 2) * 0.14;
          fruitLocalVec
            .set(Math.cos(fa) * outR, fy, Math.sin(fa) * outR)
            .multiplyScalar(ts)
            .applyEuler(shakeDummy.rotation);
          fruitShakeDummy.position.set(
            tx + fruitLocalVec.x,
            gy - 0.04 + fruitLocalVec.y,
            tz + fruitLocalVec.z,
          );
          fruitShakeDummy.rotation.set(wx, fa, wz);
          fruitShakeDummy.scale.setScalar(visibleScale);
          fruitShakeDummy.updateMatrix();
          targetInst.setMatrixAt(baseSlot + f, fruitShakeDummy.matrix);
          targetLeaf.setMatrixAt(baseSlot + f, fruitShakeDummy.matrix);
        }
        targetInst.instanceMatrix.needsUpdate = true;
        targetLeaf.instanceMatrix.needsUpdate = true;
      };

      const nodeId = `${idPrefix}_tr_${idx}`;
      if (fruitKind === 'apple' || fruitKind === 'berry') {
        fruitHandle = {
          id: nodeId,
          fruitKind,
          x: tx,
          y: gy,
          z: tz,
          radius: 0.56 * ts,
          plateau,
          hasFruit: true,
          regrowAt: 0,
          harvest: (nowMs: number) => {
            if (!fruitHandle || !fruitHandle.hasFruit) return false;
            fruitHandle.hasFruit = false;
            fruitHandle.regrowAt = nowMs + FRUIT_REGROW_MS;
            syncFruitInstances(0, 0);
            return true;
          },
          updateRegrow: (nowMs: number) => {
            if (!fruitHandle || fruitHandle.hasFruit) return;
            if (nowMs >= fruitHandle.regrowAt) {
              fruitHandle.hasFruit = true;
              syncFruitInstances(0, 0);
            }
          },
        };
        opts.fruitTrees?.push(fruitHandle);
        syncFruitInstances(0, 0);
      }

      colliders.push({ x: tx, z: tz, radius: 0.56 * ts });
      opts.harvestNodes?.push({
        id: nodeId,
        kind: 'tree',
        x: tx,
        y: gy,
        z: tz,
        radius: 0.56 * ts,
        plateau,
        applyShake: (wx, wz) => {
          shakeDummy.position.set(tx, gy - 0.04, tz);
          shakeDummy.rotation.set(wx, rot, wz);
          shakeDummy.scale.setScalar(ts);
          shakeDummy.updateMatrix();
          trunkInst.setMatrixAt(idx, shakeDummy.matrix);
          canopyBaseInst.setMatrixAt(idx, shakeDummy.matrix);
          canopyMidInst.setMatrixAt(idx, shakeDummy.matrix);
          canopyTopInst.setMatrixAt(idx, shakeDummy.matrix);

          trunkInst.instanceMatrix.needsUpdate = true;
          canopyBaseInst.instanceMatrix.needsUpdate = true;
          canopyMidInst.instanceMatrix.needsUpdate = true;
          canopyTopInst.instanceMatrix.needsUpdate = true;

          syncFruitInstances(wx, wz);
        },
      });
    });

    const treeMeshes: THREE.InstancedMesh[] = [
      trunkInst,
      canopyBaseInst,
      canopyMidInst,
      canopyTopInst,
    ];
    if (appleInst && appleLeafInst) treeMeshes.push(appleInst, appleLeafInst);
    if (berryInst && berryLeafInst) treeMeshes.push(berryInst, berryLeafInst);
    treeMeshes.forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });

    // 4. Interactive Foraging Mushrooms Near Tree Roots
    // Common red/yellow/pink map caps -> all harvest into Nấm Thường (red icon),
    // plus sparser distinct rare mushrooms near select tree trunks.
    const commonCapColors = ['#E85A48', '#ECA044', '#EC7E8B'];
    const MUSHROOM_REGROW_MS = 24000;
    let mushroomSeq = 0;

    const addInteractiveMushroom = (
      mx: number,
      mz: number,
      ms: number,
      mushroomId: string,
      capVariant?: string,
    ) => {
      const gy = getHeight(mx, mz);
      const meshGroup = buildMushroom3DMesh(mushroomId, capVariant);
      meshGroup.position.set(mx, gy - 0.01, mz);
      meshGroup.rotation.set(
        (rand() - 0.5) * 0.1,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 0.1,
      );
      meshGroup.scale.setScalar(ms * 1.15);
      group.add(meshGroup);

      const nodeIdx = mushroomSeq++;
      const handle: HarvestNodeHandle = {
        id: `${idPrefix}_mushroom_${nodeIdx}`,
        kind: 'mushroom',
        mushroomId,
        available: true,
        x: mx,
        y: gy,
        z: mz,
        radius: 0.34,
        plateau,
        applyShake: (wobbleX: number, wobbleZ: number) => {
          meshGroup.rotation.x = wobbleX;
          meshGroup.rotation.z = wobbleZ;
        },
        harvestMushroom: (nowMs: number) => {
          if (!handle.available) return false;
          handle.available = false;
          regrowAt = nowMs + MUSHROOM_REGROW_MS;
          meshGroup.visible = false;
          return true;
        },
        updateRegrow: (nowMs: number) => {
          if (!handle.available && regrowAt > 0 && nowMs >= regrowAt) {
            handle.available = true;
            regrowAt = 0;
            meshGroup.visible = true;
          }
        },
      };
      let regrowAt = 0;
      opts.harvestNodes?.push(handle);
    };

    opts.trees.forEach(([tx, tz, ts], idx) => {
      const clusterCount = idx % 2 === 0 ? 3 : 2;
      for (let m = 0; m < clusterCount; m++) {
        const ma = idx * 1.8 + m * 0.65 + 0.4;
        const dist = 0.72 * ts + m * 0.22;
        const mx = tx + Math.cos(ma) * dist;
        const mz = tz + Math.sin(ma) * dist;
        if (opts.skipMushroom?.(mx, mz)) continue;
        addInteractiveMushroom(
          mx,
          mz,
          0.95 + rand() * 0.35,
          'mushroom_common',
          commonCapColors[(idx + m) % commonCapColors.length],
        );
      }

      // Sparser distinct-shaped rare mushroom near every 3rd tree
      if (idx % 3 === 1 && RARE_MUSHROOM_IDS.length > 0) {
        const rma = idx * 2.35 + 2.45;
        const rDist = 0.88 * ts + 0.32;
        const rmx = tx + Math.cos(rma) * rDist;
        const rmz = tz + Math.sin(rma) * rDist;
        if (!opts.skipMushroom?.(rmx, rmz)) {
          const rareId =
            RARE_MUSHROOM_IDS[Math.floor(idx / 3) % RARE_MUSHROOM_IDS.length];
          addInteractiveMushroom(rmx, rmz, 1.15 + rand() * 0.2, rareId);
        }
      }
    });
  }

  // 5. Neat Animal-Crossing Flowering Shrubs (Cohesive Dome + Surface-Flush 5-Petal Flowers)
  if (opts.bushes.length > 0) {
    const bushBaseParts: THREE.BufferGeometry[] = [];
    const mainDome = new THREE.SphereGeometry(0.42, 12, 9);
    mainDome.scale(1.12, 0.78, 1.08);
    mainDome.translate(0, 0.28, 0);
    bushBaseParts.push(mainDome);

    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2 + 0.3;
      const cushion = new THREE.SphereGeometry(0.27, 10, 7);
      cushion.scale(1.06, 0.8, 1.06);
      cushion.translate(Math.cos(ca) * 0.24, 0.2, Math.sin(ca) * 0.24);
      bushBaseParts.push(cushion);
    }
    const bushBaseGeo = mergeClean(bushBaseParts);

    const topCrown = new THREE.SphereGeometry(0.25, 10, 8);
    topCrown.scale(1.1, 0.74, 1.05);
    topCrown.translate(0.03, 0.49, 0.03);
    const bushTopGeo = topCrown;

    // 4 surface-aligned 5-petal blossoms oriented cleanly outward along dome normals
    const upVec = new THREE.Vector3(0, 1, 0);
    const dirVec = new THREE.Vector3();
    const orientQuat = new THREE.Quaternion();
    const bushPetalParts: THREE.BufferGeometry[] = [];
    const bushCenterParts: THREE.BufferGeometry[] = [];

    const flowerDirs: [number, number, number, number][] = [
      [-0.62, 0.62, 0.48, 0.44],
      [0.64, 0.58, 0.46, 0.43],
      [0.06, 0.56, -0.78, 0.44],
      [0.14, 0.94, 0.26, 0.42],
    ];

    for (const [dx, dy, dz, surfR] of flowerDirs) {
      dirVec.set(dx, dy, dz).normalize();
      orientQuat.setFromUnitVectors(upVec, dirVec);
      const px = dirVec.x * surfR;
      const py = 0.26 + dirVec.y * (surfR * 0.78);
      const pz = dirVec.z * surfR;

      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const petal = new THREE.SphereGeometry(0.04, 6, 4);
        petal.scale(0.84, 0.34, 1.32);
        petal.translate(0, 0, 0.048);
        petal.rotateY(pa);
        petal.applyQuaternion(orientQuat);
        petal.translate(px, py, pz);
        bushPetalParts.push(petal);
      }

      const center = new THREE.SphereGeometry(0.032, 7, 5);
      center.scale(1, 0.72, 1);
      center.translate(0, 0.012, 0);
      center.applyQuaternion(orientQuat);
      center.translate(px, py, pz);
      bushCenterParts.push(center);
    }

    const bushPetalsGeo = mergeClean(bushPetalParts);
    const bushCentersGeo = mergeClean(bushCenterParts);

    const bushMainInst = new THREE.InstancedMesh(
      bushBaseGeo,
      createToonMaterial('#FFFFFF'),
      opts.bushes.length,
    );
    const bushTopInst = new THREE.InstancedMesh(
      bushTopGeo,
      createToonMaterial('#FFFFFF'),
      opts.bushes.length,
    );
    const bushPetalInst = new THREE.InstancedMesh(
      bushPetalsGeo,
      createToonMaterial('#FFFFFF'),
      opts.bushes.length,
    );
    const bushCenterInst = new THREE.InstancedMesh(
      bushCentersGeo,
      createToonMaterial('#F5B82E'),
      opts.bushes.length,
    );

    const bushBlossomColors = [
      new THREE.Color('#FFFDF5'), // Crisp ivory daisy
      new THREE.Color('#FF9EBA'), // Cherry pink
      new THREE.Color('#9AD8FF'), // Sky hydrangea
      new THREE.Color('#FFD28A'), // Apricot peach
    ];

    opts.bushes.forEach(([bx, bz, bs], idx) => {
      const gy = getHeight(bx, bz);
      dummy.position.set(bx, gy - 0.02, bz);
      dummy.rotation.set(0, idx * 1.4, 0);
      dummy.scale.setScalar(bs);
      dummy.updateMatrix();
      bushMainInst.setMatrixAt(idx, dummy.matrix);
      bushTopInst.setMatrixAt(idx, dummy.matrix);
      bushPetalInst.setMatrixAt(idx, dummy.matrix);
      bushCenterInst.setMatrixAt(idx, dummy.matrix);

      bushMainInst.setColorAt(idx, idx % 2 === 0 ? greenDark : greenMid);
      bushTopInst.setColorAt(idx, greenLight);
      bushPetalInst.setColorAt(
        idx,
        bushBlossomColors[idx % bushBlossomColors.length],
      );

      colliders.push({
        x: bx,
        z: bz,
        radius: 0.44 * bs,
        jumpTopY: gy + 0.56 * bs,
      });
    });

    [bushMainInst, bushTopInst, bushPetalInst, bushCenterInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }

  // 6. Detailed 6-Petal Meadow Flowers
  if (opts.flowers.length > 0) {
    const stemCyl = new THREE.CylinderGeometry(0.02, 0.026, 0.28, 6);
    stemCyl.translate(0, 0.14, 0);
    const leafA = new THREE.SphereGeometry(0.065, 6, 5);
    leafA.scale(1.4, 0.35, 0.65);
    leafA.rotateZ(0.42);
    leafA.translate(0.065, 0.08, 0);
    const leafB = new THREE.SphereGeometry(0.06, 6, 5);
    leafB.scale(1.4, 0.35, 0.65);
    leafB.rotateZ(-0.48);
    leafB.rotateY(1.8);
    leafB.translate(-0.055, 0.11, 0.03);
    const fStemLeafGeo = mergeClean([stemCyl, leafA, leafB]);

    const petalParts: THREE.BufferGeometry[] = [];
    for (let p = 0; p < 6; p++) {
      const pa = (p / 6) * Math.PI * 2;
      const petal = new THREE.SphereGeometry(0.068, 7, 5);
      petal.scale(0.85, 0.34, 1.38);
      petal.rotateX(-0.22);
      petal.translate(0, 0, 0.092);
      petal.rotateY(pa);
      petal.translate(0, 0.29, 0);
      petalParts.push(petal);
    }
    const fPetalsGeo = mergeClean(petalParts);

    const fCenterGeo = new THREE.SphereGeometry(0.054, 8, 6);
    fCenterGeo.scale(1, 0.65, 1);
    fCenterGeo.translate(0, 0.305, 0);

    const fStemInst = new THREE.InstancedMesh(
      fStemLeafGeo,
      createToonMaterial('#539B4D'),
      opts.flowers.length,
    );
    const fPetalInst = new THREE.InstancedMesh(
      fPetalsGeo,
      createToonMaterial('#FFFFFF'),
      opts.flowers.length,
    );
    const fCenterInst = new THREE.InstancedMesh(
      fCenterGeo,
      createToonMaterial('#F7B832'),
      opts.flowers.length,
    );

    const flowerPalette = [
      new THREE.Color('#FCE055'),
      new THREE.Color('#FF93A8'),
      new THREE.Color('#FFFBF2'),
      new THREE.Color('#C3A8F7'),
      new THREE.Color('#97D7FA'),
    ];

    opts.flowers.forEach(([fx, fz, fs], idx) => {
      const gy = getHeight(fx, fz);
      dummy.position.set(fx, gy, fz);
      dummy.rotation.set(
        (rand() - 0.5) * 0.12,
        idx * 0.85,
        (rand() - 0.5) * 0.12,
      );
      dummy.scale.setScalar(fs);
      dummy.updateMatrix();
      fStemInst.setMatrixAt(idx, dummy.matrix);
      fPetalInst.setMatrixAt(idx, dummy.matrix);
      fCenterInst.setMatrixAt(idx, dummy.matrix);
      fPetalInst.setColorAt(idx, flowerPalette[idx % flowerPalette.length]);
    });
    [fStemInst, fPetalInst, fCenterInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }

  // 7. Instanced Multi-Blade Grass Tufts
  if (opts.grassTufts.length > 0) {
    const bladeParts: THREE.BufferGeometry[] = [];
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.ConeGeometry(0.055, 0.25, 4);
      blade.rotateZ((b - 1) * 0.34);
      blade.rotateY(b * 1.1);
      blade.translate((b - 1) * 0.04, 0.11, 0);
      bladeParts.push(blade);
    }
    const tuftGeo = mergeClean(bladeParts);
    const tuftInst = new THREE.InstancedMesh(
      tuftGeo,
      createToonMaterial('#FFFFFF'),
      opts.grassTufts.length,
    );
    opts.grassTufts.forEach(([gx, gz, gs], idx) => {
      const gy = getHeight(gx, gz);
      dummy.position.set(gx, gy - 0.02, gz);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(gs);
      dummy.updateMatrix();
      tuftInst.setMatrixAt(idx, dummy.matrix);
      tuftInst.setColorAt(idx, idx % 2 === 0 ? greenMid : greenLight);
    });
    tuftInst.instanceMatrix.needsUpdate = true;
    if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
    tuftInst.computeBoundingSphere();
    group.add(tuftInst);
  }
}

export type VariedBushKind = 'berry' | 'lavender' | 'camellia';

export interface VariedBushSpec {
  x: number;
  z: number;
  scale: number;
  kind: VariedBushKind;
}

/**
 * Adds 3 distinct, instanced botanical bush species (Berry Shrub, Lavender Clump,
 * and Camellia Rose Shrub) for richer bug habitats without heavy draw calls.
 */
export function populateVariedBushes(
  group: THREE.Group,
  getHeight: (x: number, z: number) => number,
  colliders: CircleCollider[],
  specs: VariedBushSpec[],
) {
  if (specs.length === 0) return;

  const berries = specs.filter((s) => s.kind === 'berry');
  const lavenders = specs.filter((s) => s.kind === 'lavender');
  const camellias = specs.filter((s) => s.kind === 'camellia');
  const dummy = new THREE.Object3D();

  // 1) BERRY SHRUB ("Bụi Quả Mọng Rừng")
  if (berries.length > 0) {
    const foliageParts: THREE.BufferGeometry[] = [];
    for (const [ox, oy, oz, r] of [
      [0, 0.27, 0, 0.38],
      [-0.22, 0.21, 0.14, 0.25],
      [0.24, 0.22, -0.1, 0.24],
      [-0.08, 0.24, -0.22, 0.23],
      [0.14, 0.36, 0.16, 0.22],
    ]) {
      const lobe = new THREE.SphereGeometry(r, 9, 7);
      lobe.scale(1.06, 0.84, 1.04);
      lobe.translate(ox, oy, oz);
      foliageParts.push(lobe);
    }
    const baseGeo = mergeClean(foliageParts);

    const berryClusterParts: THREE.BufferGeometry[] = [];
    for (const [bx, by, bz] of [
      [-0.25, 0.32, 0.24],
      [-0.17, 0.36, 0.28],
      [-0.21, 0.26, 0.3],
      [0.26, 0.34, 0.16],
      [0.31, 0.28, 0.1],
      [0.08, 0.44, -0.21],
      [0.14, 0.4, -0.25],
      [-0.04, 0.48, 0.14],
    ]) {
      const bSphere = new THREE.SphereGeometry(0.052, 6, 5);
      bSphere.translate(bx, by, bz);
      berryClusterParts.push(bSphere);
    }
    const berriesGeo = mergeClean(berryClusterParts);

    const foliageInst = new THREE.InstancedMesh(
      baseGeo,
      createToonMaterial('#FFFFFF'),
      berries.length,
    );
    const berryInst = new THREE.InstancedMesh(
      berriesGeo,
      createToonMaterial('#FFFFFF'),
      berries.length,
    );

    const bushGreens = [
      new THREE.Color('#3F8D59'),
      new THREE.Color('#4BA164'),
      new THREE.Color('#357C4F'),
    ];
    const berryPalette = [
      new THREE.Color('#4338CA'), // Blueberry indigo
      new THREE.Color('#E11D48'), // Wild raspberry crimson
      new THREE.Color('#6D28D9'), // Elderberry purple
    ];

    berries.forEach((b, idx) => {
      const gy = getHeight(b.x, b.z);
      dummy.position.set(b.x, gy - 0.02, b.z);
      dummy.rotation.set(0, idx * 1.35, 0);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      foliageInst.setMatrixAt(idx, dummy.matrix);
      berryInst.setMatrixAt(idx, dummy.matrix);
      foliageInst.setColorAt(idx, bushGreens[idx % bushGreens.length]);
      berryInst.setColorAt(idx, berryPalette[idx % berryPalette.length]);
      colliders.push({
        x: b.x,
        z: b.z,
        radius: 0.43 * b.scale,
        jumpTopY: gy + 0.56 * b.scale,
      });
    });

    [foliageInst, berryInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }

  // 2) LAVENDER CLUMP ("Khóm Oải Hương")
  if (lavenders.length > 0) {
    const moundParts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.SphereGeometry(0.16, 7, 5);
      leaf.scale(1.4, 0.58, 0.72);
      leaf.rotateZ(0.28);
      leaf.rotateY(a);
      leaf.translate(Math.cos(a) * 0.16, 0.14, Math.sin(a) * 0.16);
      moundParts.push(leaf);
    }
    const centerCushion = new THREE.SphereGeometry(0.28, 8, 6);
    centerCushion.scale(1.05, 0.56, 1.05);
    centerCushion.translate(0, 0.15, 0);
    moundParts.push(centerCushion);
    const moundGeo = mergeClean(moundParts);

    const spikeParts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.25;
      const r = i === 0 ? 0.04 : 0.15 + (i % 3) * 0.055;
      const h = 0.44 + (i % 3) * 0.08;
      const spike = new THREE.CapsuleGeometry(0.036, 0.16, 4, 6);
      spike.translate(0, h, 0);
      spike.rotateZ((i % 2 === 0 ? 1 : -1) * 0.12);
      spike.rotateY(a);
      spike.translate(Math.cos(a) * r, 0, Math.sin(a) * r);
      spikeParts.push(spike);
    }
    const spikeGeo = mergeClean(spikeParts);

    const moundInst = new THREE.InstancedMesh(
      moundGeo,
      createToonMaterial('#6B9E78'),
      lavenders.length,
    );
    const spikeInst = new THREE.InstancedMesh(
      spikeGeo,
      createToonMaterial('#FFFFFF'),
      lavenders.length,
    );
    const lavPalette = [
      new THREE.Color('#9F7AEA'),
      new THREE.Color('#B794F4'),
      new THREE.Color('#805AD5'),
    ];

    lavenders.forEach((b, idx) => {
      const gy = getHeight(b.x, b.z);
      dummy.position.set(b.x, gy - 0.01, b.z);
      dummy.rotation.set(0, idx * 1.15, 0);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      moundInst.setMatrixAt(idx, dummy.matrix);
      spikeInst.setMatrixAt(idx, dummy.matrix);
      spikeInst.setColorAt(idx, lavPalette[idx % lavPalette.length]);
      colliders.push({
        x: b.x,
        z: b.z,
        radius: 0.38 * b.scale,
        jumpTopY: gy + 0.52 * b.scale,
      });
    });

    [moundInst, spikeInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }

  // 3) CAMELLIA ROSE SHRUB ("Bụi Trà Mi")
  if (camellias.length > 0) {
    const camParts: THREE.BufferGeometry[] = [];
    for (const [ox, oy, oz, r] of [
      [0, 0.3, 0, 0.42],
      [-0.24, 0.25, 0.14, 0.27],
      [0.25, 0.26, -0.1, 0.26],
      [0.06, 0.45, 0.06, 0.25],
    ]) {
      const lobe = new THREE.DodecahedronGeometry(r, 1);
      lobe.scale(1.04, 0.86, 1.04);
      lobe.translate(ox, oy, oz);
      camParts.push(lobe);
    }
    const camLeafGeo = mergeClean(camParts);

    const bloomParts: THREE.BufferGeometry[] = [];
    const coreParts: THREE.BufferGeometry[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    for (const [dx, dy, dz, sr] of [
      [-0.55, 0.65, 0.52, 0.45],
      [0.58, 0.62, 0.48, 0.44],
      [0.12, 0.58, -0.78, 0.43],
      [-0.1, 0.96, 0.22, 0.43],
      [0.42, 0.85, -0.25, 0.42],
    ]) {
      dir.set(dx, dy, dz).normalize();
      quat.setFromUnitVectors(up, dir);
      const px = dir.x * sr;
      const py = 0.28 + dir.y * (sr * 0.8);
      const pz = dir.z * sr;

      const rose = new THREE.DodecahedronGeometry(0.088, 0);
      rose.scale(1.15, 0.65, 1.15);
      rose.applyQuaternion(quat);
      rose.translate(px, py, pz);
      bloomParts.push(rose);

      const bud = new THREE.SphereGeometry(0.042, 6, 5);
      bud.applyQuaternion(quat);
      bud.translate(px + dir.x * 0.025, py + dir.y * 0.025, pz + dir.z * 0.025);
      coreParts.push(bud);
    }
    const camBloomGeo = mergeClean(bloomParts);
    const camCoreGeo = mergeClean(coreParts);

    const camLeafInst = new THREE.InstancedMesh(
      camLeafGeo,
      createToonMaterial('#2F7A4D'),
      camellias.length,
    );
    const camBloomInst = new THREE.InstancedMesh(
      camBloomGeo,
      createToonMaterial('#FFFFFF'),
      camellias.length,
    );
    const camCoreInst = new THREE.InstancedMesh(
      camCoreGeo,
      createToonMaterial('#FDE047'),
      camellias.length,
    );
    const camPalette = [
      new THREE.Color('#FB7185'), // Coral rose
      new THREE.Color('#F43F5E'), // Deep camellia crimson
      new THREE.Color('#FBB6CE'), // Soft sakura rose
    ];

    camellias.forEach((b, idx) => {
      const gy = getHeight(b.x, b.z);
      dummy.position.set(b.x, gy - 0.02, b.z);
      dummy.rotation.set(0, idx * 1.55, 0);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      camLeafInst.setMatrixAt(idx, dummy.matrix);
      camBloomInst.setMatrixAt(idx, dummy.matrix);
      camCoreInst.setMatrixAt(idx, dummy.matrix);
      camBloomInst.setColorAt(idx, camPalette[idx % camPalette.length]);
      colliders.push({
        x: b.x,
        z: b.z,
        radius: 0.45 * b.scale,
        jumpTopY: gy + 0.58 * b.scale,
      });
    });

    [camLeafInst, camBloomInst, camCoreInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }
}
