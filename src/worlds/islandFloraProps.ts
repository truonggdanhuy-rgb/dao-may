import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createToonMaterial } from '../engine/materials';

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
  /** World-space top Y of a low obstacle that a jumping player can vault over */
  jumpTopY?: number;
}

export interface HarvestNodeInfo {
  id: string;
  kind: 'tree' | 'rock';
  x: number;
  y: number;
  z: number;
  radius: number;
  plateau: 'lower' | 'upper';
}

export interface HarvestNodeHandle extends HarvestNodeInfo {
  applyShake: (wobbleX: number, wobbleZ: number) => void;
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

      // Extra mid-span collider coverage so player never squeezes through wider rails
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

/**
 * Shared detailed trees, mushrooms, mossy boulders, bushes, 6-petal flowers & grass tufts
 * matching the cohesive Animal Crossing / Lil Gator Island style.
 */
export interface IslandFloraOptions {
  trees: [number, number, number, boolean][]; // [x, z, scale, isAutumnGold]
  heroBoulders: [number, number, number, number][]; // [x, z, scale, rotY]
  medRocks: [number, number, number][]; // [x, z, scale]
  bushes: [number, number, number][]; // [x, z, scale]
  flowers: [number, number, number][]; // [x, z, scale]
  grassTufts: [number, number, number][]; // [x, z, scale]
  seededRandFn: () => number;
  skipMushroom?: (x: number, z: number) => boolean;
  harvestNodes?: HarvestNodeHandle[];
  plateau?: 'lower' | 'upper';
  idPrefix?: string;
}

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

  // 3. Detailed Instanced Trees (Sculpted Root Trunk + Forked Branches + 3-Tier Canopy + Fruit)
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

    const fruitOrb = new THREE.SphereGeometry(0.16, 10, 8);
    const fruitLeaf = new THREE.ConeGeometry(0.065, 0.14, 5);
    fruitLeaf.rotateZ(-0.55);
    fruitLeaf.translate(0.06, 0.16, 0);
    const fruitInst = new THREE.InstancedMesh(
      fruitOrb,
      createToonMaterial('#F48332'),
      treeCount * 3,
    );
    const fruitLeafInst = new THREE.InstancedMesh(
      fruitLeaf,
      createToonMaterial('#4B9E4D'),
      treeCount * 3,
    );

    opts.trees.forEach(([tx, tz, ts, isGold], idx) => {
      const gy = getHeight(tx, tz);
      const rot = idx * 1.15;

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

      for (let f = 0; f < 3; f++) {
        const fa = rot + f * 2.1 + 0.4;
        dummy.position.set(
          tx + Math.cos(fa) * 0.96 * ts,
          gy + (2.05 + (f % 2) * 0.42) * ts,
          tz + Math.sin(fa) * 0.96 * ts,
        );
        dummy.rotation.set(0, fa, 0);
        dummy.scale.setScalar(ts);
        dummy.updateMatrix();
        fruitInst.setMatrixAt(idx * 3 + f, dummy.matrix);
        fruitLeafInst.setMatrixAt(idx * 3 + f, dummy.matrix);
      }

      colliders.push({ x: tx, z: tz, radius: 0.56 * ts });
      opts.harvestNodes?.push({
        id: `${idPrefix}_tr_${idx}`,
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

          for (let f = 0; f < 3; f++) {
            const fa = rot + f * 2.1 + 0.4;
            fruitLocalVec
              .set(Math.cos(fa) * 0.96, 2.09 + (f % 2) * 0.42, Math.sin(fa) * 0.96)
              .multiplyScalar(ts)
              .applyEuler(shakeDummy.rotation);
            fruitShakeDummy.position.set(
              tx + fruitLocalVec.x,
              gy - 0.04 + fruitLocalVec.y,
              tz + fruitLocalVec.z,
            );
            fruitShakeDummy.rotation.set(wx, fa, wz);
            fruitShakeDummy.scale.setScalar(ts);
            fruitShakeDummy.updateMatrix();
            fruitInst.setMatrixAt(idx * 3 + f, fruitShakeDummy.matrix);
            fruitLeafInst.setMatrixAt(idx * 3 + f, fruitShakeDummy.matrix);
          }

          trunkInst.instanceMatrix.needsUpdate = true;
          canopyBaseInst.instanceMatrix.needsUpdate = true;
          canopyMidInst.instanceMatrix.needsUpdate = true;
          canopyTopInst.instanceMatrix.needsUpdate = true;
          fruitInst.instanceMatrix.needsUpdate = true;
          fruitLeafInst.instanceMatrix.needsUpdate = true;
        },
      });
    });

    [
      trunkInst,
      canopyBaseInst,
      canopyMidInst,
      canopyTopInst,
      fruitInst,
      fruitLeafInst,
    ].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });

    // 4. Cute Spotted Mushrooms Near Tree Roots
    const mushroomCoords: [number, number, number][] = [];
    opts.trees.forEach(([tx, tz, ts], idx) => {
      const clusterCount = idx % 2 === 0 ? 3 : 2;
      for (let m = 0; m < clusterCount; m++) {
        const ma = idx * 1.8 + m * 0.65 + 0.4;
        const dist = 0.72 * ts + m * 0.22;
        const mx = tx + Math.cos(ma) * dist;
        const mz = tz + Math.sin(ma) * dist;
        if (opts.skipMushroom?.(mx, mz)) continue;
        mushroomCoords.push([mx, mz, 0.78 + rand() * 0.42]);
      }
    });

    if (mushroomCoords.length > 0) {
      const stalkPts = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.068, 0),
        new THREE.Vector2(0.058, 0.08),
        new THREE.Vector2(0.044, 0.18),
        new THREE.Vector2(0.062, 0.2),
        new THREE.Vector2(0.046, 0.24),
        new THREE.Vector2(0.001, 0.24),
      ];
      const mushroomStalkGeo = new THREE.LatheGeometry(stalkPts, 10);

      const capPts = [
        new THREE.Vector2(0.001, 0.34),
        new THREE.Vector2(0.09, 0.325),
        new THREE.Vector2(0.15, 0.275),
        new THREE.Vector2(0.165, 0.215),
        new THREE.Vector2(0.135, 0.205),
        new THREE.Vector2(0.001, 0.22),
      ];
      const mushroomCapGeo = new THREE.LatheGeometry(capPts, 14);

      const spotParts: THREE.BufferGeometry[] = [];
      const spotOffsets: [number, number, number, number][] = [
        [0.06, 0.315, 0.04, 0.025],
        [-0.08, 0.29, 0.06, 0.022],
        [0.02, 0.285, -0.09, 0.024],
        [-0.05, 0.31, -0.05, 0.018],
        [0.1, 0.26, -0.02, 0.02],
      ];
      for (const [sx, sy, sz, sr] of spotOffsets) {
        const s = new THREE.SphereGeometry(sr, 6, 5);
        s.scale(1, 0.6, 1);
        s.translate(sx, sy, sz);
        spotParts.push(s);
      }
      const mushroomSpotsGeo = mergeClean(spotParts);

      const mushStalkInst = new THREE.InstancedMesh(
        mushroomStalkGeo,
        createToonMaterial('#FBF2E1'),
        mushroomCoords.length,
      );
      const mushCapInst = new THREE.InstancedMesh(
        mushroomCapGeo,
        createToonMaterial('#FFFFFF'),
        mushroomCoords.length,
      );
      const mushSpotInst = new THREE.InstancedMesh(
        mushroomSpotsGeo,
        createToonMaterial('#FFFDF8'),
        mushroomCoords.length,
      );
      const mushColors = [
        new THREE.Color('#E85A48'),
        new THREE.Color('#ECA044'),
        new THREE.Color('#EC7E8B'),
      ];

      mushroomCoords.forEach(([mx, mz, ms], idx) => {
        const gy = getHeight(mx, mz);
        dummy.position.set(mx, gy - 0.015, mz);
        dummy.rotation.set(
          (rand() - 0.5) * 0.14,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 0.14,
        );
        dummy.scale.setScalar(ms);
        dummy.updateMatrix();
        mushStalkInst.setMatrixAt(idx, dummy.matrix);
        mushCapInst.setMatrixAt(idx, dummy.matrix);
        mushSpotInst.setMatrixAt(idx, dummy.matrix);
        mushCapInst.setColorAt(idx, mushColors[idx % mushColors.length]);
      });
      [mushStalkInst, mushCapInst, mushSpotInst].forEach((inst) => {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingSphere();
        group.add(inst);
      });
    }
  }

  // 5. Lush Blossoming Bushes (4-Lobe Base + Highlight Crown + Blossoms)
  if (opts.bushes.length > 0) {
    const bushBaseParts: THREE.BufferGeometry[] = [];
    const bushLobes: [number, number, number, number][] = [
      [0, 0.34, 0, 0.5],
      [-0.36, 0.25, 0.16, 0.36],
      [0.36, 0.26, -0.14, 0.36],
      [0.08, 0.24, 0.34, 0.34],
    ];
    for (const [lx, ly, lz, lr] of bushLobes) {
      const s = new THREE.SphereGeometry(lr, 10, 8);
      s.scale(1.12, 0.86, 1.05);
      s.translate(lx, ly, lz);
      bushBaseParts.push(s);
    }
    const bushBaseGeo = mergeClean(bushBaseParts);

    const topA = new THREE.SphereGeometry(0.32, 9, 7);
    topA.translate(-0.1, 0.56, 0.08);
    const topB = new THREE.SphereGeometry(0.24, 8, 6);
    topB.translate(0.26, 0.45, 0.22);
    const bushTopGeo = mergeClean([topA, topB]);

    const bushBlossomParts: THREE.BufferGeometry[] = [];
    for (const [bx, by, bz] of [
      [-0.34, 0.48, 0.34],
      [0.36, 0.44, 0.24],
      [0.05, 0.68, -0.2],
    ]) {
      const fl = new THREE.SphereGeometry(0.072, 7, 5);
      fl.scale(1.2, 0.7, 1.2);
      fl.translate(bx, by, bz);
      bushBlossomParts.push(fl);
    }
    const bushBlossomGeo = mergeClean(bushBlossomParts);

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
    const bushFlowerInst = new THREE.InstancedMesh(
      bushBlossomGeo,
      createToonMaterial('#FFFFFF'),
      opts.bushes.length,
    );
    const bushBlossomColors = [
      new THREE.Color('#FFF6D0'),
      new THREE.Color('#FFB2C4'),
      new THREE.Color('#FCD34D'),
    ];

    opts.bushes.forEach(([bx, bz, bs], idx) => {
      const gy = getHeight(bx, bz);
      dummy.position.set(bx, gy - 0.02, bz);
      dummy.rotation.set(0, idx * 1.4, 0);
      dummy.scale.setScalar(bs);
      dummy.updateMatrix();
      bushMainInst.setMatrixAt(idx, dummy.matrix);
      bushTopInst.setMatrixAt(idx, dummy.matrix);
      bushFlowerInst.setMatrixAt(idx, dummy.matrix);

      bushMainInst.setColorAt(idx, idx % 2 === 0 ? greenDark : greenMid);
      bushTopInst.setColorAt(idx, greenLight);
      bushFlowerInst.setColorAt(
        idx,
        bushBlossomColors[idx % bushBlossomColors.length],
      );

      colliders.push({
        x: bx,
        z: bz,
        radius: 0.56 * bs,
        jumpTopY: gy + 0.64 * bs,
      });
    });
    [bushMainInst, bushTopInst, bushFlowerInst].forEach((inst) => {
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
